package com.csit321.g3.defenders.recallo.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SyllabusTopicsRequest(
        @NotEmpty
        @Size(max = 100)
        List<@NotBlank @Size(max = 255) String> topics) {
}
