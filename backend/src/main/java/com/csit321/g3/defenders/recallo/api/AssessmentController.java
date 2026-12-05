package com.csit321.g3.defenders.recallo.api;

import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.model.Question;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;
import com.csit321.g3.defenders.recallo.service.QuizGenerator;
import com.csit321.g3.defenders.recallo.service.QuizService;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/assessments")
public class AssessmentController extends CrudController<Assessment> {

    private final QuizService quizService;
    private final QuizGenerator quizGenerator;

    public AssessmentController(
            AssessmentRepository repository,
            QuizService quizService,
            QuizGenerator quizGenerator) {
        super(repository);
        this.quizService = quizService;
        this.quizGenerator = quizGenerator;
    }

    @GetMapping("/{assessmentId}/questions")
    public List<QuizService.QuizQuestionView> getQuestions(@PathVariable Long assessmentId) {
        return quizService.getQuizQuestions(assessmentId);
    }

    @PostMapping("/{assessmentId}/submit")
    public QuizService.SubmitQuizResponse submitQuiz(
            @PathVariable Long assessmentId,
            @RequestBody QuizService.SubmitQuizRequest request) {
        return quizService.submitQuiz(assessmentId, request);
    }

    @PostMapping("/{assessmentId}/generate-from-syllabus")
    public List<Question> generateFromSyllabus(
            @PathVariable Long assessmentId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(defaultValue = "5") int count) {
        return quizGenerator.generateFromSyllabus(assessmentId, studentId, count);
    }
}