package com.csit321.g3.defenders.recallo.service;

import com.csit321.g3.defenders.recallo.model.Assessment;
import com.csit321.g3.defenders.recallo.model.Material;
import com.csit321.g3.defenders.recallo.model.Question;
import com.csit321.g3.defenders.recallo.model.Subject;
import com.csit321.g3.defenders.recallo.model.Topic;
import com.csit321.g3.defenders.recallo.repository.AssessmentRepository;
import com.csit321.g3.defenders.recallo.repository.MaterialRepository;
import com.csit321.g3.defenders.recallo.repository.QuestionRepository;
import com.csit321.g3.defenders.recallo.repository.SubjectRepository;
import com.csit321.g3.defenders.recallo.repository.TopicRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import static org.springframework.http.HttpStatus.PAYLOAD_TOO_LARGE;

@Service
public class QuizGenerator {
    private static final List<String> LETTERS = List.of("A", "B", "C", "D");
    private static final int MAX_OPTION_LENGTH = 220;
    private static final int MAX_TOPIC_MATERIAL_CHARACTERS = 100_000;
    private static final String TOPIC_MATERIALS_ASSESSMENT_PREFIX = "[topic-materials-quiz]";
    private static final List<String> OUT_OF_SCOPE_BANK = List.of(
            "Macroeconomic Monetary Policy",
            "Organic Chemistry Nomenclature",
            "Renaissance Art History",
            "Thermodynamics and Entropy",
            "Constitutional Law Foundations",
            "Cellular Respiration Pathways",
            "Quantum Mechanics Wave Functions",
            "Ancient Mediterranean Civilizations",
            "Linear Differential Equations",
            "Financial Accounting Ledgers",
            "Evolutionary Genetics and Speciation",
            "Sociological Research Methods",
            "Environmental Ecology and Biomes",
            "Classical Literary Criticism");

    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final MaterialRepository materialRepository;
    private final AssessmentRepository assessmentRepository;
    private final QuestionRepository questionRepository;
    private final SupabaseStorageService storageService;
    private final SyllabusTextExtractor textExtractor;

    public QuizGenerator(
            SubjectRepository subjectRepository,
            TopicRepository topicRepository,
            MaterialRepository materialRepository,
            AssessmentRepository assessmentRepository,
            QuestionRepository questionRepository,
            SupabaseStorageService storageService,
            SyllabusTextExtractor textExtractor) {
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.materialRepository = materialRepository;
        this.assessmentRepository = assessmentRepository;
        this.questionRepository = questionRepository;
        this.storageService = storageService;
        this.textExtractor = textExtractor;
    }

    public record GeneratedQuizResult(Assessment assessment, List<Question> questions) {}

    private record QuestionBlueprint(String prompt, String correctText, List<String> distractors) {}

    @Transactional
    public List<Question> generateFromSyllabus(Long assessmentId, Long studentId, int requestedCount) {
        int count = clampCount(requestedCount);

        Assessment assessment = assessmentRepository.findById(assessmentId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Assessment not found"));

        Topic topic = topicRepository.findById(assessment.getTopicId())
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Topic not found"));

        Subject subject = subjectRepository.findById(topic.getSubjectId())
                .filter(s -> studentId == null || studentId.equals(s.getStudentId()))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Subject not found"));

        List<Topic> subjectTopics = topicRepository.findBySubjectIdOrderByTopicOrderAsc(subject.getId());
        if (subject.getSyllabusFile() != null && !subject.getSyllabusFile().isBlank()) {
            byte[] contents = storageService.downloadFile(subject.getSyllabusFile());
            SyllabusTextExtractor.SyllabusDetails details =
                    textExtractor.extractDetails(subject.getSyllabusName(), contents);
            if (!details.textExtracted()) {
                throw new ResponseStatusException(
                        BAD_REQUEST,
                        "Could not extract readable text from this syllabus. Upload a text-based PDF, DOCX, DOC, or TXT syllabus.");
            }
            return createAndSaveQuestions(assessment, subject, subjectTopics, details, count);
        }

        if (subjectTopics.size() >= 2) {
            return createAndSaveTopicQuestions(assessment, subject, subjectTopics, count);
        }

        throw new ResponseStatusException(BAD_REQUEST, "No syllabus has been uploaded for this subject");
    }

    @Transactional
    public Optional<GeneratedQuizResult> tryAutoGenerateOnSyllabusUpload(
            Subject subject,
            String fileName,
            byte[] fileBytes) {
        Optional<GeneratedQuizResult> existing = findExistingQuizForSubject(subject.getId());
        if (existing.isPresent()) {
            return existing;
        }

        try {
            SyllabusTextExtractor.SyllabusDetails details = textExtractor.extractDetails(fileName, fileBytes);
            if (!details.textExtracted()) {
                return Optional.empty();
            }
            List<Topic> topics = ensureTopicsExist(subject, details.suggestedTopics());
            if (topics.isEmpty()) {
                return Optional.empty();
            }
            Assessment assessment = findOrCreateSubjectAssessment(subject, topics.get(0));
            List<Question> questions = createAndSaveQuestions(assessment, subject, topics, details, 5);
            return Optional.of(new GeneratedQuizResult(assessment, questions));
        } catch (RuntimeException ignored) {
            // Syllabus upload should still succeed even if a file (e.g. scanned PDF) cannot be auto-parsed.
            return Optional.empty();
        }
    }

    @Transactional
    public GeneratedQuizResult generateQuizForSubject(Long subjectId, Long studentId, int requestedCount) {
        int count = clampCount(requestedCount);
        Subject subject = subjectRepository.findById(subjectId)
                .filter(s -> studentId == null || studentId.equals(s.getStudentId()))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Subject not found"));

        Optional<GeneratedQuizResult> existing = findExistingQuizForSubject(subjectId);
        if (existing.isPresent()) {
            return existing.get();
        }

        List<Topic> existingTopics = topicRepository.findBySubjectIdOrderByTopicOrderAsc(subjectId);
        if (subject.getSyllabusFile() != null && !subject.getSyllabusFile().isBlank()) {
            byte[] contents = storageService.downloadFile(subject.getSyllabusFile());
            SyllabusTextExtractor.SyllabusDetails details =
                    textExtractor.extractDetails(subject.getSyllabusName(), contents);
            if (!details.textExtracted()) {
                throw new ResponseStatusException(
                        BAD_REQUEST,
                        "Could not extract readable text from this syllabus. Upload a text-based PDF, DOCX, DOC, or TXT syllabus.");
            }
            List<Topic> topics = ensureTopicsExist(subject, details.suggestedTopics());
            Assessment assessment = findOrCreateSubjectAssessment(subject, topics.get(0));
            List<Question> questions = createAndSaveQuestions(assessment, subject, topics, details, count);
            return new GeneratedQuizResult(assessment, questions);
        }

        if (existingTopics.size() >= 2) {
            Assessment assessment = findOrCreateSubjectAssessment(subject, existingTopics.get(0));
            List<Question> questions = createAndSaveTopicQuestions(assessment, subject, existingTopics, count);
            return new GeneratedQuizResult(assessment, questions);
        }

        throw new ResponseStatusException(
                BAD_REQUEST,
                "Upload a syllabus for this subject first so Recallo can automatically generate a quiz.");
    }

    @Transactional
    public GeneratedQuizResult generateQuizForTopicFromMaterials(
            Long topicId,
            Long studentId,
            int requestedCount) {
        int count = clampCount(requestedCount);
        Topic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Topic not found"));
        Subject subject = subjectRepository.findById(topic.getSubjectId())
                .filter(s -> studentId != null && studentId.equals(s.getStudentId()))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Topic not found"));

        List<Material> topicMaterials = materialRepository.findByTopicIdOrderByUploadedAtDescIdDesc(topicId);
        if (topicMaterials.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Upload a material to this topic before starting a quiz.");
        }

        Optional<Assessment> existingAssessment = findTopicMaterialsAssessment(topicId);
        if (existingAssessment.isPresent()) {
            List<Question> existingQuestions = questionRepository
                    .findByAssessmentIdOrderByIdAsc(existingAssessment.get().getId());
            if (!existingQuestions.isEmpty()) {
                return new GeneratedQuizResult(existingAssessment.get(), existingQuestions);
            }
        }

        List<Material> materials = topicMaterials;
        SyllabusTextExtractor.SyllabusDetails details = extractTopicMaterialDetails(topic, materials);
        Assessment assessment = existingAssessment
                .orElseGet(() -> createTopicMaterialsAssessment(subject, topic));
        List<Question> questions = createAndSaveQuestions(assessment, subject, List.of(topic), details, count);
        return new GeneratedQuizResult(assessment, questions);
    }

    private Optional<GeneratedQuizResult> findExistingQuizForSubject(Long subjectId) {
        List<Topic> topics = topicRepository.findBySubjectIdOrderByTopicOrderAsc(subjectId);
        for (Topic topic : topics) {
            List<Assessment> assessments = assessmentRepository.findByTopicId(topic.getId());
            for (Assessment assessment : assessments) {
                if (isTopicMaterialsAssessment(assessment)) {
                    continue;
                }
                List<Question> questions = questionRepository.findByAssessmentIdOrderByIdAsc(assessment.getId());
                if (!questions.isEmpty()) {
                    return Optional.of(new GeneratedQuizResult(assessment, questions));
                }
            }
        }
        return Optional.empty();
    }

    private Optional<Assessment> findTopicMaterialsAssessment(Long topicId) {
        return assessmentRepository.findByTopicId(topicId).stream()
                .filter(this::isTopicMaterialsAssessment)
                .findFirst();
    }

    private Assessment createTopicMaterialsAssessment(Subject subject, Topic topic) {
        Assessment assessment = new Assessment();
        assessment.setTopicId(topic.getId());
        assessment.setTitle(truncate(topic.getTopicName() + " Materials Quiz", 255));
        assessment.setDescription(truncate(
                TOPIC_MATERIALS_ASSESSMENT_PREFIX + " Generated from materials for "
                        + topic.getTopicName() + " in " + subject.getSubjectName() + ".",
                2000));
        return assessmentRepository.save(assessment);
    }

    private boolean isTopicMaterialsAssessment(Assessment assessment) {
        return assessment.getDescription() != null
                && assessment.getDescription().startsWith(TOPIC_MATERIALS_ASSESSMENT_PREFIX);
    }

    private SyllabusTextExtractor.SyllabusDetails extractTopicMaterialDetails(
            Topic topic,
            List<Material> materials) {
        StringBuilder fullText = new StringBuilder();
        List<String> suggestedTopics = new ArrayList<>();
        suggestedTopics.add(topic.getTopicName());
        Map<String, List<String>> topicDetails = new LinkedHashMap<>();

        for (Material material : materials) {
            SyllabusTextExtractor.SyllabusDetails extracted = textExtractor.extractDetails(
                    material.getTitle(),
                    storageService.downloadFile(material.getFilePath()));
            if (!extracted.textExtracted()) {
                throw new ResponseStatusException(
                        BAD_REQUEST,
                        "Could not extract readable text from topic material \""
                                + material.getTitle()
                                + "\". Upload a text-based PDF, DOCX, DOC, or TXT file.");
            }
            if (fullText.length() + extracted.fullText().length() > MAX_TOPIC_MATERIAL_CHARACTERS) {
                throw new ResponseStatusException(
                        PAYLOAD_TOO_LARGE,
                        "The combined text in this topic's materials exceeds the 100,000-character quiz limit.");
            }
            if (!fullText.isEmpty()) {
                fullText.append('\n');
            }
            fullText.append(extracted.fullText());
            for (String suggestedTopic : extracted.suggestedTopics()) {
                if (suggestedTopic != null && suggestedTopics.stream()
                        .noneMatch(existing -> existing.equalsIgnoreCase(suggestedTopic))) {
                    suggestedTopics.add(suggestedTopic);
                }
            }
            extracted.topicDetails().forEach((name, details) ->
                    topicDetails.computeIfAbsent(name, ignored -> new ArrayList<>()).addAll(details));
        }

        if (fullText.isEmpty()) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Could not extract readable text from this topic's material. Upload a text-based PDF, DOCX, DOC, or TXT file.");
        }
        return new SyllabusTextExtractor.SyllabusDetails(
                suggestedTopics,
                fullText.toString(),
                topicDetails,
                true);
    }

    private List<Topic> ensureTopicsExist(Subject subject, List<String> suggestedTopics) {
        List<Topic> existing = topicRepository.findBySubjectIdOrderByTopicOrderAsc(subject.getId());
        if (!existing.isEmpty()) {
            return existing;
        }

        List<String> namesToCreate = new ArrayList<>();
        if (suggestedTopics != null) {
            for (String candidate : suggestedTopics) {
                String trimmed = candidate == null ? "" : candidate.trim();
                if (!trimmed.isBlank() && namesToCreate.stream().noneMatch(n -> n.equalsIgnoreCase(trimmed))) {
                    namesToCreate.add(trimmed);
                }
            }
        }
        if (namesToCreate.isEmpty()) {
            namesToCreate.add(subject.getSubjectName() + " Overview");
        }

        List<Topic> created = new ArrayList<>();
        int order = 1;
        for (String name : namesToCreate) {
            Topic topic = new Topic();
            topic.setSubjectId(subject.getId());
            topic.setTopicName(truncate(name, 255));
            topic.setTopicOrder(order++);
            created.add(topic);
        }
        return topicRepository.saveAll(created);
    }

    private Assessment findOrCreateSubjectAssessment(Subject subject, Topic primaryTopic) {
        List<Topic> topics = topicRepository.findBySubjectIdOrderByTopicOrderAsc(subject.getId());
        for (Topic topic : topics) {
            List<Assessment> existing = assessmentRepository.findByTopicId(topic.getId());
            for (Assessment assessment : existing) {
                if (!isTopicMaterialsAssessment(assessment)) {
                    return assessment;
                }
            }
        }

        Assessment assessment = new Assessment();
        assessment.setTopicId(primaryTopic.getId());
        assessment.setTitle(truncate(subject.getSubjectName() + " Quiz", 255));
        String source = (subject.getSyllabusName() != null && !subject.getSyllabusName().isBlank())
                ? subject.getSyllabusName()
                : "subject topics";
        assessment.setDescription(truncate(
                "Auto-generated quiz from " + source + ".",
                2000));
        return assessmentRepository.save(assessment);
    }

    private List<Question> createAndSaveQuestions(
            Assessment assessment,
            Subject subject,
            List<Topic> topics,
            SyllabusTextExtractor.SyllabusDetails details,
            int count) {
        List<QuestionBlueprint> blueprints = buildBlueprints(subject, topics, details, count);
        if (blueprints.isEmpty()) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Not enough syllabus content to generate quiz questions. Add more details to the syllabus first.");
        }

        List<Question> created = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            QuestionBlueprint blueprint = blueprints.get(i % blueprints.size());
            created.add(toQuestionEntity(assessment.getId(), blueprint));
        }
        return questionRepository.saveAll(created);
    }

    private List<Question> createAndSaveTopicQuestions(
            Assessment assessment,
            Subject subject,
            List<Topic> topics,
            int count) {
        String topicCorpus = topics.stream()
                .map(t -> t.getTopicName() + " " + (t.getDescription() == null ? "" : t.getDescription()))
                .reduce("", (a, b) -> a + " " + b);
        SyllabusTextExtractor.SyllabusDetails syntheticDetails = new SyllabusTextExtractor.SyllabusDetails(
                topics.stream().map(Topic::getTopicName).toList(),
                topicCorpus,
                Map.of(),
                true);
        return createAndSaveQuestions(assessment, subject, topics, syntheticDetails, count);
    }

    private List<QuestionBlueprint> buildBlueprints(
            Subject subject,
            List<Topic> topics,
            SyllabusTextExtractor.SyllabusDetails details,
            int targetCount) {
        List<QuestionBlueprint> blueprints = new ArrayList<>();
        Set<String> usedPrompts = new HashSet<>();

        List<String> topicNames = new ArrayList<>();
        for (Topic topic : topics) {
            if (topic.getTopicName() != null && !topic.getTopicName().isBlank()) {
                topicNames.add(truncate(topic.getTopicName().trim(), MAX_OPTION_LENGTH));
            }
        }
        for (String suggested : details.suggestedTopics()) {
            String clean = truncate(suggested.trim(), MAX_OPTION_LENGTH);
            if (!clean.isBlank() && topicNames.stream().noneMatch(name -> name.equalsIgnoreCase(clean))) {
                topicNames.add(clean);
            }
        }
        String lowerFullText = (subject.getSubjectName() + " " + details.fullText()).toLowerCase(Locale.ROOT);
        List<String> outOfScopePool = filterOutOfScopeDistractors(lowerFullText);

        List<String> allDetails = new ArrayList<>();
        for (List<String> topicDetails : details.topicDetails().values()) {
            for (String item : topicDetails) {
                String clean = truncate(item, MAX_OPTION_LENGTH);
                if (!clean.isBlank()
                        && allDetails.stream().noneMatch(existing -> existing.equalsIgnoreCase(clean))) {
                    allDetails.add(clean);
                }
            }
        }

        for (Map.Entry<String, List<String>> entry : details.topicDetails().entrySet()) {
            if (blueprints.size() >= targetCount * 2) break;
            String topicName = entry.getKey();
            for (String detail : entry.getValue()) {
                String correct = truncate(detail, MAX_OPTION_LENGTH);
                if (correct.isBlank()) continue;
                List<String> otherDetails = new ArrayList<>();
                for (Map.Entry<String, List<String>> otherEntry : details.topicDetails().entrySet()) {
                    if (otherEntry.getKey().equalsIgnoreCase(topicName)) {
                        continue;
                    }
                    for (String candidate : otherEntry.getValue()) {
                        String clean = truncate(candidate, MAX_OPTION_LENGTH);
                        if (!clean.equalsIgnoreCase(correct) && !entry.getValue().contains(candidate)) {
                            otherDetails.add(clean);
                        }
                    }
                }
                List<String> distractors = pickThreeDistinct(correct, otherDetails, outOfScopePool);
                if (distractors.size() == 3) {
                    String prompt = "Which subtopic or concept falls under \"" + topicName + "\" in "
                            + subject.getSubjectName() + "?";
                    addBlueprint(blueprints, usedPrompts, prompt, correct, distractors);
                    break;
                }
            }
        }

        if (topicNames.size() >= 4) {
            for (int i = 0; i < topicNames.size() - 1 && blueprints.size() < targetCount * 2; i++) {
                String current = topicNames.get(i);
                String next = topicNames.get(i + 1);
                List<String> distractors = pickThreeDistinct(next, topicNames, outOfScopePool);
                if (distractors.size() == 3) {
                    String prompt = "In the " + subject.getSubjectName()
                            + ", which topic directly follows \"" + current + "\"?";
                    addBlueprint(blueprints, usedPrompts, prompt, next, distractors);
                }
            }
            for (int i = 0; i < topicNames.size() && blueprints.size() < targetCount * 2; i++) {
                String correct = topicNames.get(i);
                List<String> distractors = pickThreeDistinct(correct, topicNames, outOfScopePool);
                if (distractors.size() == 3) {
                    String prompt = "Which topic is scheduled as Lesson " + (i + 1)
                            + " in " + subject.getSubjectName() + "?";
                    addBlueprint(blueprints, usedPrompts, prompt, correct, distractors);
                }
            }
        }

        List<String> syllabusItems = new ArrayList<>(topicNames);
        for (String detail : allDetails) {
            if (syllabusItems.stream().noneMatch(existing -> existing.equalsIgnoreCase(detail))) {
                syllabusItems.add(detail);
            }
        }
        for (String rawLine : details.fullText().split("\\R")) {
            String line = truncate(rawLine.replaceAll("\\s+", " ").trim(), MAX_OPTION_LENGTH);
            if (line.length() >= 14
                    && !line.equalsIgnoreCase(subject.getSubjectName())
                    && !line.matches("(?i)^\\s*legend\\s*:.*")
                    && !line.matches("^[\\d\\s.?]+$")
                    && syllabusItems.stream().noneMatch(existing -> existing.equalsIgnoreCase(line))) {
                syllabusItems.add(line);
            }
            if (syllabusItems.size() >= 30) break;
        }

        for (int i = 0; i < syllabusItems.size() && blueprints.size() < targetCount * 2; i++) {
            String correct = syllabusItems.get(i);
            List<String> distractors = pickThreeDistinct(correct, outOfScopePool, List.of());
            if (distractors.size() == 3) {
                String prompt = i % 2 == 0
                        ? "Which of the following topics is covered in the " + subject.getSubjectName() + " syllabus?"
                        : "Which item is part of the " + subject.getSubjectName() + " course scope?";
                if (usedPrompts.contains(prompt)) {
                    prompt = "Which of these is included in " + subject.getSubjectName()
                            + " (Item " + (i + 1) + ")?";
                }
                addBlueprint(blueprints, usedPrompts, prompt, correct, distractors);
            }
        }

        return blueprints;
    }

    private List<String> filterOutOfScopeDistractors(String lowerSyllabusText) {
        List<String> filtered = new ArrayList<>();
        for (String candidate : OUT_OF_SCOPE_BANK) {
            String[] words = candidate.toLowerCase(Locale.ROOT).split("\\s+");
            boolean overlaps = false;
            for (String word : words) {
                if (word.length() >= 5 && lowerSyllabusText.contains(word)) {
                    overlaps = true;
                    break;
                }
            }
            if (!overlaps) {
                filtered.add(candidate);
            }
        }
        if (filtered.size() < 3) {
            for (String candidate : OUT_OF_SCOPE_BANK) {
                if (!filtered.contains(candidate)) {
                    filtered.add(candidate);
                }
                if (filtered.size() >= 6) break;
            }
        }
        return filtered;
    }

    private void addBlueprint(
            List<QuestionBlueprint> blueprints,
            Set<String> usedPrompts,
            String prompt,
            String correct,
            List<String> distractors) {
        String normalizedPrompt = prompt.trim();
        if (usedPrompts.add(normalizedPrompt)) {
            blueprints.add(new QuestionBlueprint(truncate(normalizedPrompt, 2000), correct, distractors));
        }
    }

    private List<String> pickThreeDistinct(
            String correctText,
            List<String> primaryPool,
            List<String> fallbackPool) {
        Set<String> seen = new LinkedHashSet<>();
        seen.add(correctText.toLowerCase(Locale.ROOT));

        List<String> distractors = new ArrayList<>(3);
        List<String> primaryShuffled = new ArrayList<>(primaryPool);
        Collections.shuffle(primaryShuffled);
        for (String candidate : primaryShuffled) {
            String clean = truncate(candidate == null ? "" : candidate.trim(), MAX_OPTION_LENGTH);
            if (!clean.isBlank() && seen.add(clean.toLowerCase(Locale.ROOT))) {
                distractors.add(clean);
                if (distractors.size() == 3) return distractors;
            }
        }

        List<String> fallbackShuffled = new ArrayList<>(fallbackPool);
        Collections.shuffle(fallbackShuffled);
        for (String candidate : fallbackShuffled) {
            String clean = truncate(candidate == null ? "" : candidate.trim(), MAX_OPTION_LENGTH);
            if (!clean.isBlank() && seen.add(clean.toLowerCase(Locale.ROOT))) {
                distractors.add(clean);
                if (distractors.size() == 3) return distractors;
            }
        }
        return distractors;
    }

    private Question toQuestionEntity(Long assessmentId, QuestionBlueprint bp) {
        List<String> choices = new ArrayList<>(4);
        choices.add(bp.correctText());
        choices.addAll(bp.distractors());
        Collections.shuffle(choices);

        int correctIndex = choices.indexOf(bp.correctText());
        Question q = new Question();
        q.setAssessmentId(assessmentId);
        q.setQuestionText(bp.prompt());
        q.setOptionA(choices.get(0));
        q.setOptionB(choices.get(1));
        q.setOptionC(choices.get(2));
        q.setOptionD(choices.get(3));
        q.setCorrectAnswer(LETTERS.get(correctIndex));
        return q;
    }

    private static int clampCount(int requestedCount) {
        return Math.max(1, Math.min(requestedCount, 20));
    }

    private static String truncate(String value, int maxLength) {
        if (value == null) return "";
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength).trim();
    }
}
