package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Subject;
import com.csit321.g3.defenders.adaptilearn.repository.SubjectRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/subjects")
public class SubjectController extends CrudController<Subject> {
    public SubjectController(SubjectRepository repository) {
        super(repository);
    }
}
