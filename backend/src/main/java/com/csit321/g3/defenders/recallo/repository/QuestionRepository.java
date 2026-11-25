package com.csit321.g3.defenders.recallo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Question;

public interface QuestionRepository extends JpaRepository<Question, Long> {
}
