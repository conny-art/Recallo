package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Question;
import com.csit321.g3.defenders.adaptilearn.repository.QuestionRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/questions")
public class QuestionController extends CrudController<Question> {
    public QuestionController(QuestionRepository repository) {
        super(repository);
    }
}
