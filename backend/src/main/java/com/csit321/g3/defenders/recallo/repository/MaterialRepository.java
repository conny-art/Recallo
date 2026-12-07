package com.csit321.g3.defenders.recallo.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.csit321.g3.defenders.recallo.model.Material;

import java.util.List;

public interface MaterialRepository extends JpaRepository<Material, Long> {
    List<Material> findByTopicIdOrderByUploadedAtDescIdDesc(Long topicId);

    @Query("""
            select material
            from Material material
            join material.topic topic
            join topic.subject subject
            where subject.studentId = :studentId
            order by material.uploadedAt desc
            """)
    List<Material> findByStudentId(@Param("studentId") Long studentId);
}
