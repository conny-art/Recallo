package com.csit321.g3.defenders.recallo.api;

import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.model.Question;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;
import com.csit321.g3.defenders.recallo.service.QuizGenerator;
import com.csit321.g3.defenders.recallo.service.QuizService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

import static org.springframework.http.HttpStatus.NOT_FOUND;

@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
@RestController
@RequestMapping("/api/assessments")
public class AssessmentController extends CrudController<Assessment> {
    private final AssessmentRepository assessmentRepository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final QuizService quizService;
    private final QuizGenerator quizGenerator;

    @PersistenceContext
    private EntityManager entityManager;

    public AssessmentController(
            AssessmentRepository repository,
            SubjectRepository subjectRepository,
            TopicRepository topicRepository,
            QuizService quizService,
            QuizGenerator quizGenerator) {
        super(repository);
        this.assessmentRepository = repository;
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.quizService = quizService;
        this.quizGenerator = quizGenerator;
    }

    @Override
    protected void deleteEntity(Assessment assessment, Long studentId) {
        boolean ownedByStudent = studentId != null
                && topicRepository.findById(assessment.getTopicId())
                        .map(topic -> topic.getSubjectId())
                        .flatMap(subjectRepository::findById)
                        .map(subject -> studentId.equals(subject.getStudentId()))
                        .orElse(false);
        if (!ownedByStudent) {
            throw new ResponseStatusException(NOT_FOUND, "Assessment not found");
        }

        Long assessmentId = assessment.getId();
        Long topicId = assessment.getTopicId();
        List<Long> affectedStudentIds = new ArrayList<>(entityManager.createQuery(
                        "select distinct result.studentId from Result result "
                                + "where result.assessmentId = :assessmentId",
                        Long.class)
                .setParameter("assessmentId", assessmentId)
                .getResultList());
        if (!affectedStudentIds.contains(studentId)) {
            affectedStudentIds.add(studentId);
        }

        entityManager.createQuery(
                        "delete from Answer answer where answer.resultId in "
                                + "(select result.id from Result result where result.assessmentId = :assessmentId) "
                                + "or answer.questionId in "
                                + "(select question.id from Question question "
                                + "where question.assessmentId = :assessmentId)")
                .setParameter("assessmentId", assessmentId)
                .executeUpdate();
        entityManager.createQuery("delete from Result result where result.assessmentId = :assessmentId")
                .setParameter("assessmentId", assessmentId)
                .executeUpdate();
        entityManager.createQuery("delete from Question question where question.assessmentId = :assessmentId")
                .setParameter("assessmentId", assessmentId)
                .executeUpdate();
        assessmentRepository.delete(assessment);
        affectedStudentIds.forEach(affectedStudentId ->
                quizService.recalculateProgressForTopic(affectedStudentId, topicId));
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