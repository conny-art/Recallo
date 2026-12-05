package com.csit321.g3.defenders.recallo.service;

import com.csit321.g3.defenders.recallo.model.Question;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SyllabusQuizGeneratorService {

    private final QuizGenerator quizGenerator;

    public SyllabusQuizGeneratorService(QuizGenerator quizGenerator) {
        this.quizGenerator = quizGenerator;
    }

    public List<Question> generateAndSaveQuestions(Long assessmentId, Long studentId, int requestedCount) {
        return quizGenerator.generateFromSyllabus(assessmentId, studentId, requestedCount);
    }
}
