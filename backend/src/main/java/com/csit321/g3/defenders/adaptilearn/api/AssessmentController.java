package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Assessment;
import com.csit321.g3.defenders.adaptilearn.repository.AssessmentRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assessments")
public class AssessmentController extends CrudController<Assessment> {
    public AssessmentController(AssessmentRepository repository) {
        super(repository);
    }
}
