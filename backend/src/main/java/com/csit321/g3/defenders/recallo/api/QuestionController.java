package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Question;
import com.csit321.g3.defenders.recallo.repository.QuestionRepository;

@RestController
@RequestMapping("/api/questions")
public class QuestionController extends CrudController<Question> {
    public QuestionController(QuestionRepository repository) {
        super(repository);
    }
}
