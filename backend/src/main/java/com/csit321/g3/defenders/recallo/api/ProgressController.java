package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Progress;
import com.csit321.g3.defenders.recallo.repository.ProgressRepository;

@RestController
@RequestMapping("/api/progress")
public class ProgressController extends CrudController<Progress> {
    public ProgressController(ProgressRepository repository) {
        super(repository);
    }
}
