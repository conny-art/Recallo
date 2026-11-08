package com.csit321.g3.defenders.adaptilearn.api;

import com.csit321.g3.defenders.adaptilearn.model.Material;
import com.csit321.g3.defenders.adaptilearn.repository.MaterialRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/materials")
public class MaterialController extends CrudController<Material> {
    public MaterialController(MaterialRepository repository) {
        super(repository);
    }
}
