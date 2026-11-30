package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;

import java.util.List;

@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/topics")
public class TopicController extends CrudController<Topic> {
    private final TopicRepository repository;

    public TopicController(TopicRepository repository) {
        super(repository);
        this.repository = repository;
    }

    @GetMapping("/by-subject/{subjectId}")
    public List<Topic> findBySubjectId(@PathVariable Long subjectId) {
        return repository.findBySubjectIdOrderByTopicOrderAsc(subjectId);
    }
}
