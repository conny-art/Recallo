package com.csit321.g3.defenders.adaptilearn.repository;

import com.csit321.g3.defenders.adaptilearn.model.Student;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentRepository extends JpaRepository<Student, Long> {
}
