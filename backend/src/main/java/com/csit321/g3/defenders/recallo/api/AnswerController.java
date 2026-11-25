package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Answer;
import com.csit321.g3.defenders.recallo.repository.AnswerRepository;

@RestController
@RequestMapping("/api/answers")
public class AnswerController extends CrudController<Answer> {
    public AnswerController(AnswerRepository repository) {
        super(repository);
    }
}
