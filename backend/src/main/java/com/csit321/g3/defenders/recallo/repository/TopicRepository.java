package com.csit321.g3.defenders.recallo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.csit321.g3.defenders.recallo.model.Topic;

import java.util.List;

public interface TopicRepository extends JpaRepository<Topic, Long> {
    List<Topic> findBySubjectIdOrderByTopicOrderAsc(Long subjectId);
}
