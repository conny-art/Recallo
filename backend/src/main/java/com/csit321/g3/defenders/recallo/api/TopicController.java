package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;
import com.csit321.g3.defenders.recallo.service.QuizGenerator;

import java.util.List;

@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/topics")
public class TopicController extends CrudController<Topic> {
    private final TopicRepository repository;
    private final QuizGenerator quizGenerator;

    public TopicController(TopicRepository repository, QuizGenerator quizGenerator) {
        super(repository);
        this.repository = repository;
        this.quizGenerator = quizGenerator;
    }

    @GetMapping("/by-subject/{subjectId}")
    public List<Topic> findBySubjectId(@PathVariable Long subjectId) {
        return repository.findBySubjectIdOrderByTopicOrderAsc(subjectId);
    }

    @PostMapping("/{topicId}/generate-quiz-from-materials")
    public QuizGenerator.GeneratedQuizResult generateQuizFromMaterials(
            @PathVariable Long topicId,
            @RequestParam Long studentId,
            @RequestParam(defaultValue = "5") int count) {
        return quizGenerator.generateQuizForTopicFromMaterials(topicId, studentId, count);
    }
}
