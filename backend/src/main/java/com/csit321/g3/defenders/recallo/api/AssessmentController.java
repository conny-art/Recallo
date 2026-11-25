package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;

@RestController
@RequestMapping("/api/assessments")
public class AssessmentController extends CrudController<Assessment> {
    public AssessmentController(AssessmentRepository repository) {
        super(repository);
    }
}
