package com.csit321.g3.defenders.adaptilearn.repository;
 
import com.csit321.g3.defenders.adaptilearn.model.Student;
import org.springframework.data.jpa.repository.JpaRepository;
 
import java.util.Optional;
 
public interface StudentRepository extends JpaRepository<Student, Long> {
 
    Optional<Student> findByEmailIgnoreCase(String email);
 
    boolean existsByEmailIgnoreCase(String email);
}
 