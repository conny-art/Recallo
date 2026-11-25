package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Result;
import com.csit321.g3.defenders.recallo.repository.ResultRepository;

@RestController
@RequestMapping("/api/results")
public class ResultController extends CrudController<Result> {
    public ResultController(ResultRepository repository) {
        super(repository);
    }
}
