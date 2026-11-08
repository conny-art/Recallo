package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Topic;
import com.csit321.g3.defenders.adaptilearn.repository.TopicRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/topics")
public class TopicController extends CrudController<Topic> {
    public TopicController(TopicRepository repository) {
        super(repository);
    }
}
