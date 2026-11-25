package com.csit321.g3.defenders.recallo.repository;
 
import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Student;

import java.util.Optional;
 
public interface StudentRepository extends JpaRepository<Student, Long> {
 
    Optional<Student> findByEmailIgnoreCase(String email);
 
    boolean existsByEmailIgnoreCase(String email);
}
 