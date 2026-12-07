package com.csit321.g3.defenders.recallo.api;

import com.csit321.g3.defenders.recallo.model.Material;
import com.csit321.g3.defenders.recallo.model.Subject;
import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.MaterialRepository;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;
import com.csit321.g3.defenders.recallo.service.SupabaseStorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.List;

import static org.springframework.http.HttpStatus.NOT_FOUND;

@RestController
@RequestMapping("/api/materials")
public class MaterialController extends CrudController<Material> {
    private final MaterialRepository repository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final SupabaseStorageService storageService;

    public MaterialController(
            MaterialRepository repository,
            SubjectRepository subjectRepository,
            TopicRepository topicRepository,
            SupabaseStorageService storageService) {
        super(repository);
        this.repository = repository;
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.storageService = storageService;
    }

    @GetMapping("/by-student/{studentId}")
    public List<Material> findByStudentId(@PathVariable Long studentId) {
        return repository.findByStudentId(studentId);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Material> upload(
            @RequestParam Long studentId,
            @RequestParam Long topicId,
            @RequestPart("file") MultipartFile file) {
        findOwnedTopic(topicId, studentId);
        SupabaseStorageService.StoredFile stored = storageService.uploadMaterial(studentId, topicId, file);

        Material material = new Material();
        material.setTopicId(topicId);
        material.setTitle(stored.fileName());
        material.setFilePath(stored.objectPath());
        Material saved = repository.save(material);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @Override
    protected void deleteEntity(Material material, Long studentId) {
        if (studentId == null || !belongsToStudent(material.getTopicId(), studentId)) {
            throw new ResponseStatusException(NOT_FOUND, "Material not found");
        }
        storageService.deleteFile(material.getFilePath());
        repository.delete(material);
    }

    @GetMapping("/{materialId}/file")
    public ResponseEntity<Void> openFile(
            @PathVariable Long materialId,
            @RequestParam Long studentId) {
        Material material = repository.findById(materialId)
                .filter(item -> belongsToStudent(item.getTopicId(), studentId))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Material not found"));
        URI signedUrl = URI.create(storageService.createSignedUrl(material.getFilePath()));
        return ResponseEntity.status(HttpStatus.FOUND).location(signedUrl).build();
    }

    private Topic findOwnedTopic(Long topicId, Long studentId) {
        Topic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Topic not found"));
        if (!belongsToStudent(topic.getId(), studentId)) {
            throw new ResponseStatusException(NOT_FOUND, "Topic not found");
        }
        return topic;
    }

    private boolean belongsToStudent(Long topicId, Long studentId) {
        return topicRepository.findById(topicId)
                .map(Topic::getSubjectId)
                .flatMap(subjectRepository::findById)
                .map(Subject::getStudentId)
                .filter(studentId::equals)
                .isPresent();
    }
}
