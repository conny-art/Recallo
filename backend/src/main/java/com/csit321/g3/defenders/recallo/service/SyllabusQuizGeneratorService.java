package com.csit321.g3.defenders.recallo.service;

import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.model.Question;
import com.csit321.g3.defenders.recallo.model.Subject;
import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;
import com.csit321.g3.defenders.recallo.repository.QuestionRepository;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@Service
public class SyllabusQuizGeneratorService {
    private static final List<String> LETTERS = List.of("A", "B", "C", "D");

    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final AssessmentRepository assessmentRepository;
    private final QuestionRepository questionRepository;
    private final SupabaseStorageService storageService;
    private final SyllabusTextExtractor textExtractor;

    public SyllabusQuizGeneratorService(
            SubjectRepository subjectRepository,
            TopicRepository topicRepository,
            AssessmentRepository assessmentRepository,
            QuestionRepository questionRepository,
            SupabaseStorageService storageService,
            SyllabusTextExtractor textExtractor) {
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.assessmentRepository = assessmentRepository;
        this.questionRepository = questionRepository;
        this.storageService = storageService;
        this.textExtractor = textExtractor;
    }

    @Transactional
    public List<Question> generateAndSaveQuestions(Long assessmentId, Long studentId, int requestedCount) {
        int count = Math.max(1, Math.min(requestedCount, 20));

        Assessment assessment = assessmentRepository.findById(assessmentId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Assessment not found"));

        Topic topic = topicRepository.findById(assessment.getTopicId())
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Topic not found"));

        Subject subject = subjectRepository.findById(topic.getSubjectId())
                .filter(s -> studentId == null || studentId.equals(s.getStudentId()))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Subject not found"));

        if (subject.getSyllabusFile() == null || subject.getSyllabusFile().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "No syllabus has been uploaded for this subject");
        }

        byte[] contents = storageService.downloadFile(subject.getSyllabusFile());
        SyllabusTextExtractor.SyllabusAnalysis analysis =
                textExtractor.analyze(subject.getSyllabusName(), contents);

        List<String> pool = buildOptionPool(analysis, subject, topic);
        if (pool.size() < 4) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Not enough syllabus content to generate 4 distinct choices. Add more details to the syllabus first.");
        }

        List<Question> created = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            String correctText = pool.get(i % pool.size());
            List<String> distractors = pickDistractors(pool, correctText, i);

            List<String> choices = new ArrayList<>(4);
            choices.add(correctText);
            choices.addAll(distractors);
            Collections.shuffle(choices);

            int correctIndex = choices.indexOf(correctText);
            String prompt = (i % 2 == 0)
                    ? "Which of the following is covered in the " + subject.getSubjectName() + " syllabus?"
                    : "According to the syllabus for " + topic.getTopicName() + ", which item is part of the course scope?";

            Question q = new Question();
            q.setAssessmentId(assessment.getId());
            q.setQuestionText(prompt);
            q.setOptionA(choices.get(0));
            q.setOptionB(choices.get(1));
            q.setOptionC(choices.get(2));
            q.setOptionD(choices.get(3));
            q.setCorrectAnswer(LETTERS.get(correctIndex));
            created.add(q);
        }

        return questionRepository.saveAll(created);
    }

    private List<String> buildOptionPool(
            SyllabusTextExtractor.SyllabusAnalysis analysis,
            Subject subject,
            Topic topic) {
        Set<String> unique = new LinkedHashSet<>();

        for (String t : analysis.suggestedTopics()) {
            String clean = t.trim();
            if (clean.length() >= 4 && clean.length() <= 140) {
                unique.add(clean);
            }
        }

        for (String rawLine : analysis.textPreview().split("\\R")) {
            String line = rawLine.replaceAll("\\s+", " ").trim();
            if (line.length() >= 12 && line.length() <= 140 && !line.equalsIgnoreCase(subject.getSubjectName())) {
                unique.add(line);
            }
            if (unique.size() >= 40) break;
        }

        if (topic.getTopicName() != null && !topic.getTopicName().isBlank()) {
            unique.add(topic.getTopicName().trim());
        }

        return new ArrayList<>(unique);
    }

    private List<String> pickDistractors(List<String> pool, String correctText, int seed) {
        List<String> candidates = new ArrayList<>();
        for (String item : pool) {
            if (!item.equals(correctText)) {
                candidates.add(item);
            }
        }
        List<String> distractors = new ArrayList<>(3);
        int start = Math.abs(seed * 3) % candidates.size();
        for (int offset = 0; offset < candidates.size() && distractors.size() < 3; offset++) {
            distractors.add(candidates.get((start + offset) % candidates.size()));
        }
        return distractors;
    }
}