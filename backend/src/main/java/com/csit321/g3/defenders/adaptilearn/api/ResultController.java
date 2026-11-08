package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Result;
import com.csit321.g3.defenders.adaptilearn.repository.ResultRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/results")
public class ResultController extends CrudController<Result> {
    public ResultController(ResultRepository repository) {
        super(repository);
    }
}
