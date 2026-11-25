package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Subject;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;

@RestController
@RequestMapping("/api/subjects")
public class SubjectController extends CrudController<Subject> {
    public SubjectController(SubjectRepository repository) {
        super(repository);
    }
}
