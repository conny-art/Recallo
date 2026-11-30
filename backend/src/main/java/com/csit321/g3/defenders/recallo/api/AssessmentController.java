package com.csit321.g3.defenders.recallo.api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;
import com.csit321.g3.defenders.recallo.service.QuizService;
import com.csit321.g3.defenders.recallo.service.QuizService.QuizQuestionView;
import com.csit321.g3.defenders.recallo.service.QuizService.SubmitQuizRequest;
import com.csit321.g3.defenders.recallo.service.QuizService.SubmitQuizResponse;

@RestController
@RequestMapping("/api/assessments")
public class AssessmentController extends CrudController<Assessment> {

    private final QuizService quizService;

    public AssessmentController(AssessmentRepository repository, QuizService quizService) {
        super(repository);
        this.quizService = quizService;
    }

    @GetMapping("/{id}/questions")
    public List<QuizQuestionView> getQuizQuestions(@PathVariable Long id) {
        return quizService.getQuizQuestions(id);
    }

    @PostMapping("/{id}/submit")
    public SubmitQuizResponse submitQuiz(
            @PathVariable Long id,
            @RequestBody SubmitQuizRequest request) {
        return quizService.submitQuiz(id, request);
    }
}