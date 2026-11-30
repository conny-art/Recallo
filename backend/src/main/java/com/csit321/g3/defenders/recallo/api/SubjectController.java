package com.csit321.g3.defenders.recallo.api;

import com.csit321.g3.defenders.recallo.model.Subject;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;
import com.csit321.g3.defenders.recallo.service.SupabaseStorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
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

@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/subjects")
public class SubjectController extends CrudController<Subject> {
    private final SubjectRepository repository;
    private final SupabaseStorageService storageService;

    public SubjectController(SubjectRepository repository, SupabaseStorageService storageService) {
        super(repository);
        this.repository = repository;
        this.storageService = storageService;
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
        SupabaseStorageService.StoredFile stored = storageService.uploadSyllabus(studentId, subjectId, file);
        subject.setSyllabusFile(stored.objectPath());
        subject.setSyllabusName(stored.fileName());
        return repository.save(subject);
    }

    @GetMapping("/{subjectId}/syllabus")
    public ResponseEntity<Void> openSyllabus(
            @PathVariable Long subjectId,
            @RequestParam Long studentId) {
        Subject subject = findOwnedSubject(subjectId, studentId);
        if (subject.getSyllabusFile() == null || subject.getSyllabusFile().isBlank()) {
            throw new ResponseStatusException(NOT_FOUND, "No syllabus has been uploaded for this subject");
        }
        URI signedUrl = URI.create(storageService.createSignedUrl(subject.getSyllabusFile()));
        return ResponseEntity.status(HttpStatus.FOUND).location(signedUrl).build();
    }

    private Subject findOwnedSubject(Long subjectId, Long studentId) {
        return repository.findById(subjectId)
                .filter(subject -> studentId.equals(subject.getStudentId()))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Subject not found"));
    }
}
