package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;

@RestController
@RequestMapping("/api/topics")
public class TopicController extends CrudController<Topic> {
    public TopicController(TopicRepository repository) {
        super(repository);
    }
}
