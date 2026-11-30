package com.csit321.g3.defenders.recallo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Subject;

import java.util.List;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
    List<Subject> findByStudentIdOrderByDateCreatedDesc(Long studentId);
}
