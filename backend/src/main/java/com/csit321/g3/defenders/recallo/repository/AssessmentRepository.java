package com.csit321.g3.defenders.recallo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Assessment;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    List<Assessment> findByTopicId(Long topicId);
}
