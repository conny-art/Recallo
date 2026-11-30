package com.csit321.g3.defenders.recallo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Progress;

public interface ProgressRepository extends JpaRepository<Progress, Long> {
    Optional<Progress> findByTopicIdAndStudentId(Long topicId, Long studentId);
    List<Progress> findByStudentId(Long studentId);
}