package com.csit321.g3.defenders.recallo.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.csit321.g3.defenders.recallo.model.Answer;
import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.model.Progress;
import com.csit321.g3.defenders.recallo.model.Question;
import com.csit321.g3.defenders.recallo.model.Result;
import com.csit321.g3.defenders.recallo.repository.AnswerRepository;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;
import com.csit321.g3.defenders.recallo.repository.ProgressRepository;
import com.csit321.g3.defenders.recallo.repository.QuestionRepository;
import com.csit321.g3.defenders.recallo.repository.ResultRepository;

@Service
public class QuizService {

    private final AssessmentRepository assessmentRepository;
    private final QuestionRepository questionRepository;
    private final ResultRepository resultRepository;
    private final AnswerRepository answerRepository;
    private final ProgressRepository progressRepository;

    public QuizService(
            AssessmentRepository assessmentRepository,
            QuestionRepository questionRepository,
            ResultRepository resultRepository,
            AnswerRepository answerRepository,
            ProgressRepository progressRepository) {
        this.assessmentRepository = assessmentRepository;
        this.questionRepository = questionRepository;
        this.resultRepository = resultRepository;
        this.answerRepository = answerRepository;
        this.progressRepository = progressRepository;
    }

    public record QuizQuestionView(
            Long id,
            Long assessmentId,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD) {}

    public record SubmittedChoice(Long questionId, String selectedAnswer) {}

    public record SubmitQuizRequest(Long studentId, List<SubmittedChoice> answers) {}

    public record GradedQuestionView(
            Long questionId,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String selectedAnswer,
            String correctAnswer,
            boolean isCorrect) {}

    public record SubmitQuizResponse(
            Long resultId,
            Long assessmentId,
            Long topicId,
            int correctCount,
            int totalItems,
            double scorePercentage,
            double topicMasteryScore,
            String topicStatus,
            List<GradedQuestionView> breakdown) {}

    @Transactional(readOnly = true)
    public List<QuizQuestionView> getQuizQuestions(Long assessmentId) {
        if (!assessmentRepository.existsById(assessmentId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Assessment not found");
        }
        return questionRepository.findByAssessmentIdOrderByIdAsc(assessmentId).stream()
                .map(q -> new QuizQuestionView(
                        q.getId(),
                        q.getAssessmentId(),
                        q.getQuestionText(),
                        q.getOptionA(),
                        q.getOptionB(),
                        q.getOptionC(),
                        q.getOptionD()))
                .toList();
    }

    @Transactional
    public SubmitQuizResponse submitQuiz(Long assessmentId, SubmitQuizRequest request) {
        if (request == null || request.studentId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "studentId is required");
        }

        Assessment assessment = assessmentRepository.findById(assessmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assessment not found"));

        List<Question> questions = questionRepository.findByAssessmentIdOrderByIdAsc(assessmentId);
        if (questions.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assessment has no questions");
        }

        Map<Long, String> submittedMap = (request.answers() == null ? List.<SubmittedChoice>of() : request.answers())
                .stream()
                .filter(a -> a.questionId() != null && a.selectedAnswer() != null)
                .collect(Collectors.toMap(
                        SubmittedChoice::questionId,
                        a -> a.selectedAnswer().trim().toUpperCase(),
                        (first, second) -> second));

        int totalItems = questions.size();
        int correctCount = 0;

        Result result = new Result();
        result.setStudentId(request.studentId());
        result.setAssessmentId(assessmentId);
        result.setScore(0.0);
        result.setTotalItems(totalItems);
        result = resultRepository.save(result);

        List<Answer> savedAnswers = new ArrayList<>();
        List<GradedQuestionView> breakdown = new ArrayList<>();

        for (Question q : questions) {
            String selected = submittedMap.getOrDefault(q.getId(), "");
            String expected = q.getCorrectAnswer().trim().toUpperCase();
            boolean isCorrect = !selected.isEmpty() && selected.equals(expected);
            if (isCorrect) {
                correctCount++;
            }

            Answer answer = new Answer();
            answer.setResultId(result.getId());
            answer.setQuestionId(q.getId());
            answer.setSelectedAnswer(selected.isEmpty() ? "NONE" : selected);
            answer.setIsCorrect(isCorrect);
            savedAnswers.add(answer);

            breakdown.add(new GradedQuestionView(
                    q.getId(),
                    q.getQuestionText(),
                    q.getOptionA(),
                    q.getOptionB(),
                    q.getOptionC(),
                    q.getOptionD(),
                    selected,
                    expected,
                    isCorrect));
        }

        answerRepository.saveAll(savedAnswers);

        double scorePercentage = Math.round(((double) correctCount / totalItems) * 10000.0) / 100.0;
        result.setScore(scorePercentage);
        resultRepository.save(result);

        Progress progress = recalculateTopicProgress(request.studentId(), assessment.getTopicId());

        return new SubmitQuizResponse(
                result.getId(),
                assessmentId,
                assessment.getTopicId(),
                correctCount,
                totalItems,
                scorePercentage,
                progress.getMasteryScore(),
                progress.getStatus(),
                breakdown);
    }

    private Progress recalculateTopicProgress(Long studentId, Long topicId) {
        List<Long> topicAssessmentIds = assessmentRepository.findByTopicId(topicId).stream()
                .map(Assessment::getId)
                .toList();

        List<Result> topicResults = topicAssessmentIds.isEmpty()
                ? List.of()
                : resultRepository.findByStudentIdAndAssessmentIdIn(studentId, topicAssessmentIds);

        double averageScore = topicResults.isEmpty()
                ? 0.0
                : topicResults.stream().mapToDouble(Result::getScore).average().orElse(0.0);
        double roundedMastery = Math.round(averageScore * 100.0) / 100.0;

        String status;
        if (topicResults.isEmpty()) {
            status = "NOT_STARTED";
        } else if (roundedMastery >= 80.0) {
            status = "MASTERED";
        } else if (roundedMastery >= 50.0) {
            status = "IN_PROGRESS";
        } else {
            status = "NEEDS_REVIEW";
        }

        Progress progress = progressRepository.findByTopicIdAndStudentId(topicId, studentId)
                .orElseGet(() -> {
                    Progress p = new Progress();
                    p.setTopicId(topicId);
                    p.setStudentId(studentId);
                    return p;
                });

        progress.setMasteryScore(roundedMastery);
        progress.setStatus(status);
        return progressRepository.save(progress);
    }

    @Transactional
    public void recalculateProgressForTopic(Long studentId, Long topicId) {
        recalculateTopicProgress(studentId, topicId);
    }
}