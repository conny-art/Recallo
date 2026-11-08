package com.csit321.g3.defenders.adaptilearn.repository;

import com.csit321.g3.defenders.adaptilearn.model.Question;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestionRepository extends JpaRepository<Question, Long> {
}
