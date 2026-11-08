package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Answer;
import com.csit321.g3.defenders.adaptilearn.repository.AnswerRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/answers")
public class AnswerController extends CrudController<Answer> {
    public AnswerController(AnswerRepository repository) {
        super(repository);
    }
}
