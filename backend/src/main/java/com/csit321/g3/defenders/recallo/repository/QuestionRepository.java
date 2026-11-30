package com.csit321.g3.defenders.recallo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Question;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByAssessmentIdOrderByIdAsc(Long assessmentId);
}