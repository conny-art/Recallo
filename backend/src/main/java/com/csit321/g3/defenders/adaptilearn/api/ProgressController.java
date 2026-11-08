package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Progress;
import com.csit321.g3.defenders.adaptilearn.repository.ProgressRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/progress")
public class ProgressController extends CrudController<Progress> {
    public ProgressController(ProgressRepository repository) {
        super(repository);
    }
}
