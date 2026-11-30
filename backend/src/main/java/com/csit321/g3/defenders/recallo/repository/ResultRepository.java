package com.csit321.g3.defenders.recallo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Result;

public interface ResultRepository extends JpaRepository<Result, Long> {
    List<Result> findByStudentIdOrderByTakenAtDesc(Long studentId);
    List<Result> findByStudentIdAndAssessmentIdIn(Long studentId, List<Long> assessmentIds);
}
