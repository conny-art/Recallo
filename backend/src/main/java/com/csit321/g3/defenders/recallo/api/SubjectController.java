package com.csit321.g3.defenders.recallo.api;

import com.csit321.g3.defenders.recallo.model.Subject;
import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;
import com.csit321.g3.defenders.recallo.service.SupabaseStorageService;
import com.csit321.g3.defenders.recallo.service.SyllabusTextExtractor;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import static org.springframework.http.HttpStatus.NOT_FOUND;

@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/subjects")
public class SubjectController extends CrudController<Subject> {
    private final SubjectRepository repository;
    private final SupabaseStorageService storageService;
    private final SyllabusTextExtractor textExtractor;
    private final TopicRepository topicRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public SubjectController(
            SubjectRepository repository,
            SupabaseStorageService storageService,
            SyllabusTextExtractor textExtractor,
            TopicRepository topicRepository) {
        super(repository);
        this.repository = repository;
        this.storageService = storageService;
        this.textExtractor = textExtractor;
        this.topicRepository = topicRepository;
    }

    @Override
    protected void deleteEntity(Subject subject, Long studentId) {
        if (studentId == null || !studentId.equals(subject.getStudentId())) {
            throw new ResponseStatusException(NOT_FOUND, "Subject not found");
        }

        Long subjectId = subject.getId();
        String topicIds = "select topic.id from Topic topic where topic.subjectId = :subjectId";
        String assessmentIds = "select assessment.id from Assessment assessment "
                + "where assessment.topicId in (" + topicIds + ")";

        List<String> materialPaths = entityManager.createQuery(
                        "select material.filePath from Material material "
                                + "where material.topicId in (" + topicIds + ")",
                        String.class)
                .setParameter("subjectId", subjectId)
                .getResultList();
        if (subject.getSyllabusFile() != null && !subject.getSyllabusFile().isBlank()) {
            storageService.deleteFile(subject.getSyllabusFile());
        }
        materialPaths.stream().distinct().forEach(storageService::deleteFile);

        entityManager.createQuery(
                        "delete from Answer answer where answer.resultId in "
                                + "(select result.id from Result result "
                                + "where result.assessmentId in (" + assessmentIds + ")) "
                                + "or answer.questionId in (select question.id from Question question "
                                + "where question.assessmentId in (" + assessmentIds + "))")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.createQuery(
                        "delete from Result result where result.assessmentId in (" + assessmentIds + ")")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.createQuery(
                        "delete from Question question where question.assessmentId in (" + assessmentIds + ")")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.createQuery(
                        "delete from Assessment assessment where assessment.topicId in (" + topicIds + ")")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.createQuery(
                        "delete from Material material where material.topicId in (" + topicIds + ")")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.createQuery(
                        "delete from Progress progress where progress.topicId in (" + topicIds + ")")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.createQuery("delete from Topic topic where topic.subjectId = :subjectId")
                .setParameter("subjectId", subjectId)
                .executeUpdate();
        entityManager.remove(subject);
    }

    @GetMapping("/by-student/{studentId}")
    public List<Subject> findByStudentId(@PathVariable Long studentId) {
        return repository.findByStudentIdOrderByDateCreatedDesc(studentId);
    }

    @PostMapping(value = "/{subjectId}/syllabus", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Subject uploadSyllabus(
            @PathVariable Long subjectId,
            @RequestParam Long studentId,
            @RequestPart("file") MultipartFile file) {
        Subject subject = findOwnedSubject(subjectId, studentId);
        String previousSyllabusFile = subject.getSyllabusFile();
        SupabaseStorageService.StoredFile stored = storageService.uploadSyllabus(studentId, subjectId, file);
        subject.setSyllabusFile(stored.objectPath());
        subject.setSyllabusName(stored.fileName());
        Subject savedSubject = repository.save(subject);
        if (previousSyllabusFile != null
                && !previousSyllabusFile.isBlank()
                && !previousSyllabusFile.equals(stored.objectPath())) {
            try {
                storageService.deleteFile(previousSyllabusFile);
            } catch (RuntimeException ignored) {
                // The replacement is already saved; leave the old object as an orphan rather than
                // reporting a failed upload and losing the confirmed new syllabus reference.
            }
        }
        return savedSubject;
    }

    @PostMapping(value = "/{subjectId}/syllabus/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SyllabusTextExtractor.SyllabusAnalysis analyzeSyllabus(
            @PathVariable Long subjectId,
            @RequestParam Long studentId,
            @RequestPart("file") MultipartFile file) {
        findOwnedSubject(subjectId, studentId);
        return textExtractor.analyze(file);
    }

    @GetMapping("/{subjectId}/syllabus/analyze")
    public SyllabusTextExtractor.SyllabusAnalysis analyzeStoredSyllabus(
            @PathVariable Long subjectId,
            @RequestParam Long studentId) {
        Subject subject = findOwnedSubject(subjectId, studentId);
        if (subject.getSyllabusFile() == null || subject.getSyllabusFile().isBlank()) {
            throw new ResponseStatusException(NOT_FOUND, "No syllabus has been uploaded for this subject");
        }
        byte[] contents = storageService.downloadFile(subject.getSyllabusFile());
        return textExtractor.analyze(subject.getSyllabusName(), contents);
    }

    @Transactional
    @PostMapping("/{subjectId}/syllabus/topics")
    public List<Topic> saveSyllabusTopics(
            @PathVariable Long subjectId,
            @RequestParam Long studentId,
            @Valid @RequestBody SyllabusTopicsRequest request) {
        findOwnedSubject(subjectId, studentId);

        List<Topic> existingTopics = topicRepository.findBySubjectIdOrderByTopicOrderAsc(subjectId);
        Set<String> existingNames = existingTopics.stream()
                .map(Topic::getTopicName)
                .map(name -> name.toLowerCase(Locale.ROOT))
                .collect(java.util.stream.Collectors.toSet());
        Map<String, String> uniqueNames = new LinkedHashMap<>();
        for (String candidate : request.topics()) {
            String topicName = candidate.trim();
            String normalizedName = topicName.toLowerCase(Locale.ROOT);
            if (!existingNames.contains(normalizedName)) {
                uniqueNames.putIfAbsent(normalizedName, topicName);
            }
        }

        int nextOrder = existingTopics.stream()
                .mapToInt(Topic::getTopicOrder)
                .max()
                .orElse(0) + 1;
        List<Topic> topics = new ArrayList<>();
        for (String topicName : uniqueNames.values()) {
            Topic topic = new Topic();
            topic.setSubjectId(subjectId);
            topic.setTopicName(topicName);
            topic.setTopicOrder(nextOrder++);
            topics.add(topic);
        }
        return topicRepository.saveAll(topics);
    }

    @GetMapping("/{subjectId}/syllabus")
    public ResponseEntity<Void> openSyllabus(
            @PathVariable Long subjectId,
            @RequestParam Long studentId) {
        Subject subject = findOwnedSubject(subjectId, studentId);
        requireStoredSyllabus(subject);
        URI signedUrl = URI.create(storageService.createSignedUrl(subject.getSyllabusFile()));
        return ResponseEntity.status(HttpStatus.FOUND).location(signedUrl).build();
    }

    @GetMapping("/{subjectId}/syllabus/download")
    public ResponseEntity<byte[]> downloadSyllabus(
            @PathVariable Long subjectId,
            @RequestParam Long studentId) {
        Subject subject = findOwnedSubject(subjectId, studentId);
        requireStoredSyllabus(subject);
        byte[] content = storageService.downloadFile(subject.getSyllabusFile());
        String fileName = subject.getSyllabusName() == null || subject.getSyllabusName().isBlank()
                ? "syllabus"
                : subject.getSyllabusName();
        MediaType contentType = contentTypeForFileName(fileName);
        return ResponseEntity.ok()
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(fileName, StandardCharsets.UTF_8).build().toString())
                .body(content);
    }

    private static void requireStoredSyllabus(Subject subject) {
        if (subject.getSyllabusFile() == null || subject.getSyllabusFile().isBlank()) {
            throw new ResponseStatusException(NOT_FOUND, "No syllabus has been uploaded for this subject");
        }
    }

    private static MediaType contentTypeForFileName(String fileName) {
        String lowerName = fileName.toLowerCase(Locale.ROOT);
        if (lowerName.endsWith(".pdf")) {
            return MediaType.APPLICATION_PDF;
        }
        if (lowerName.endsWith(".doc")) {
            return MediaType.parseMediaType("application/msword");
        }
        if (lowerName.endsWith(".docx")) {
            return MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
        }
        if (lowerName.endsWith(".txt")) {
            return MediaType.TEXT_PLAIN;
        }
        return MediaType.APPLICATION_OCTET_STREAM;
    }

    private Subject findOwnedSubject(Long subjectId, Long studentId) {
        return repository.findById(subjectId)
                .filter(subject -> studentId.equals(subject.getStudentId()))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Subject not found"));
    }
}
