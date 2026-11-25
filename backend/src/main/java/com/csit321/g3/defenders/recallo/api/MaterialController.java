package com.csit321.g3.defenders.recallo.api;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Material;
import com.csit321.g3.defenders.recallo.repository.MaterialRepository;

@RestController
@RequestMapping("/api/materials")
public class MaterialController extends CrudController<Material> {
    public MaterialController(MaterialRepository repository) {
        super(repository);
    }
}
