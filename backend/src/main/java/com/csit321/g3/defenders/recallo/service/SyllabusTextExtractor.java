package com.csit321.g3.defenders.recallo.service;

import org.apache.tika.exception.TikaException;
import org.apache.tika.metadata.Metadata;
import org.apache.tika.parser.AutoDetectParser;
import org.apache.tika.parser.ParseContext;
import org.apache.tika.sax.BodyContentHandler;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.xml.sax.SAXException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.PAYLOAD_TOO_LARGE;

@Service
public class SyllabusTextExtractor {
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final int MAX_EXTRACTED_CHARACTERS = 100_000;
    private static final int MAX_PREVIEW_CHARACTERS = 12_000;
    private static final int MAX_SUGGESTED_TOPICS = 100;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".pdf", ".doc", ".docx", ".txt");
    private static final Pattern LABELED_TOPIC = Pattern.compile(
            "(?i)^\\s*(?:week|wk|module|unit|chapter|lesson|topic)\\s*\\d{0,2}\\s*(?:(?::|[-–—.)])\\s*|\\s+)(.{3,140})\\s*$");
    private static final Pattern STANDALONE_SCHEDULE_LABEL = Pattern.compile(
            "(?i)^\\s*(?:week|wk|module|unit|chapter|lesson|topic)\\s*\\d{1,2}\\s*$");
    private static final Pattern STANDALONE_NUMBERED_LABEL = Pattern.compile(
            "^\\s*\\d{1,2}(?:\\.\\d+)*[.)]?\\s*$");
    private static final Pattern LISTED_TOPIC = Pattern.compile(
            "^\\s*(?:[-*•]|\\d{1,2}(?:\\.\\d+)*[.)]?)\\s+(.{3,255})\\s*$");
    private static final Pattern TABLE_ROW_TOPIC = Pattern.compile(
            "(?:^|\\s)\\d{1,2}\\.\\s+(.{3,140})\\s*$");
    private static final Pattern NUMBERED_SUBTOPIC = Pattern.compile(
            "^\\s*\\d{1,2}\\.\\d+\\s+.*$");
    private static final Pattern CONTENT_TABLE_HEADER = Pattern.compile(
            "(?i).*\\bcontent\\s+teaching\\s+learning\\b.*");
    private static final Pattern CONTENT_TABLE_END = Pattern.compile(
            "(?i)^\\s*legend\\s*:.*$");
    private static final Pattern LEARNING_OUTCOME = Pattern.compile(
            "(?i)^\\s*(?:ILO|CLO)\\d*[:.].*$");
    private static final Pattern OUTLINE_SECTION = Pattern.compile(
            "(?i).*(course outline|course content|course schedule|weekly schedule|learning units|course topics|coverage|content\\s+teaching\\s+learning).*");

    public SyllabusAnalysis analyze(MultipartFile file) {
        SyllabusDetails details = extractDetails(file);
        return toAnalysis(details);
    }

    public SyllabusAnalysis analyze(String fileName, byte[] contents) {
        SyllabusDetails details = extractDetails(fileName, contents);
        return toAnalysis(details);
    }

    public SyllabusDetails extractDetails(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Choose a non-empty syllabus file");
        }
        validateFile(file.getOriginalFilename(), file.getSize());
        try (InputStream input = file.getInputStream()) {
            return extractText(input);
        } catch (SAXException exception) {
            throw extractionFailure(exception);
        } catch (IOException | TikaException exception) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Could not read text from this syllabus. Check that it is a valid, unprotected document.",
                    exception);
        }
    }

    public SyllabusDetails extractDetails(String fileName, byte[] contents) {
        if (contents == null || contents.length == 0) {
            throw new ResponseStatusException(BAD_REQUEST, "Choose a non-empty syllabus file");
        }
        validateFile(fileName, contents.length);
        try (InputStream input = new ByteArrayInputStream(contents)) {
            return extractText(input);
        } catch (SAXException exception) {
            throw extractionFailure(exception);
        } catch (IOException | TikaException exception) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "Could not read text from this syllabus. Check that it is a valid, unprotected document.",
                    exception);
        }
    }

    private static SyllabusAnalysis toAnalysis(SyllabusDetails details) {
        String fullText = details.fullText();
        String preview = fullText.substring(0, Math.min(fullText.length(), MAX_PREVIEW_CHARACTERS));
        return new SyllabusAnalysis(details.suggestedTopics(), preview, details.textExtracted());
    }

    private static SyllabusDetails extractText(InputStream input) throws IOException, TikaException, SAXException {
        BodyContentHandler handler = new BodyContentHandler(MAX_EXTRACTED_CHARACTERS);
        new AutoDetectParser().parse(input, handler, new Metadata(), new ParseContext());
        String extractedText = handler.toString().replace('\u0000', ' ').trim();
        List<String> suggestedTopics = suggestTopics(extractedText);
        Map<String, List<String>> topicDetails = extractTopicDetails(extractedText, suggestedTopics);
        return new SyllabusDetails(suggestedTopics, extractedText, topicDetails, !extractedText.isBlank());
    }

    private static void validateFile(String fileName, long fileSize) {
        if (fileSize > MAX_FILE_SIZE) {
            throw new ResponseStatusException(PAYLOAD_TOO_LARGE, "Syllabus files must be 20 MB or smaller");
        }
        if (!StringUtils.hasText(fileName)) {
            throw new ResponseStatusException(BAD_REQUEST, "The syllabus file must have a name");
        }
        String normalized = fileName.replace('\\', '/');
        String safeName = normalized.substring(normalized.lastIndexOf('/') + 1);
        int extensionIndex = safeName.lastIndexOf('.');
        String extension = extensionIndex < 0 ? "" : safeName.substring(extensionIndex).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(BAD_REQUEST, "Upload a PDF, DOC, DOCX, or TXT syllabus");
        }
    }

    private static ResponseStatusException extractionFailure(SAXException exception) {
        return new ResponseStatusException(
                BAD_REQUEST,
                "Could not extract the syllabus text. The document may be too large or damaged.",
                exception);
    }

    private static List<String> suggestTopics(String extractedText) {
        Map<String, String> uniqueTopics = new LinkedHashMap<>();
        boolean insideOutline = false;
        boolean insideContentTable = false;
        boolean expectTopicAfterScheduleLabel = false;
        boolean expectTopicAfterNumberedLabel = false;
        String pendingTableTopicKey = null;

        for (String rawLine : extractedText.split("\\R")) {
            String line = rawLine.replaceAll("\\s+", " ").trim();
            if (line.isBlank()) continue;
            if (insideContentTable && CONTENT_TABLE_END.matcher(line).matches()) {
                insideOutline = false;
                insideContentTable = false;
                expectTopicAfterNumberedLabel = false;
                pendingTableTopicKey = null;
                continue;
            }
            if (insideContentTable && pendingTableTopicKey != null) {
                if (TABLE_ROW_TOPIC.matcher(line).find()
                        || LISTED_TOPIC.matcher(line).matches()
                        || NUMBERED_SUBTOPIC.matcher(line).matches()
                        || LEARNING_OUTCOME.matcher(line).matches()) {
                    pendingTableTopicKey = null;
                } else {
                    String previousTopic = uniqueTopics.get(pendingTableTopicKey);
                    String continuation = line.replaceAll("\\)(?=\\p{L})", ") ");
                    if (previousTopic != null && previousTopic.length() + continuation.length() < 140) {
                        uniqueTopics.put(pendingTableTopicKey, previousTopic + " " + continuation);
                    }
                    pendingTableTopicKey = null;
                }
            }
            Matcher listedTopic = LISTED_TOPIC.matcher(line);

            if (OUTLINE_SECTION.matcher(line).matches()) {
                insideOutline = true;
            }
            if (CONTENT_TABLE_HEADER.matcher(line).matches()) {
                insideOutline = true;
                insideContentTable = true;
            }

            Matcher labeledTopic = LABELED_TOPIC.matcher(line);
            Matcher tableRowTopic = TABLE_ROW_TOPIC.matcher(line);
            if (labeledTopic.matches()) {
                addTopic(uniqueTopics, labeledTopic.group(1));
                expectTopicAfterScheduleLabel = false;
                expectTopicAfterNumberedLabel = false;
            } else if (STANDALONE_SCHEDULE_LABEL.matcher(line).matches()) {
                expectTopicAfterScheduleLabel = true;
                expectTopicAfterNumberedLabel = false;
            } else if (expectTopicAfterScheduleLabel) {
                addTopic(uniqueTopics, line);
                expectTopicAfterScheduleLabel = false;
            } else if (insideOutline && tableRowTopic.find()) {
                pendingTableTopicKey = addTopic(uniqueTopics, tableRowTopic.group(1));
                expectTopicAfterNumberedLabel = false;
            } else if (insideOutline && listedTopic.matches()
                    && !(insideContentTable && NUMBERED_SUBTOPIC.matcher(line).matches())) {
                addTopic(uniqueTopics, listedTopic.group(1));
                expectTopicAfterNumberedLabel = false;
            } else if (insideOutline && STANDALONE_NUMBERED_LABEL.matcher(line).matches()) {
                expectTopicAfterNumberedLabel = true;
            } else if (insideOutline && expectTopicAfterNumberedLabel) {
                addTopic(uniqueTopics, line);
                expectTopicAfterNumberedLabel = false;
            }

            if (uniqueTopics.size() >= MAX_SUGGESTED_TOPICS) break;
        }
        return new ArrayList<>(uniqueTopics.values());
    }

    private static String addTopic(Map<String, String> topics, String candidate) {
        String cleaned = candidate
                .replaceAll("^[\\s:;,.–—-]+", "")
                .replaceAll("[\\s:;,.–—-]+$", "")
                .replaceAll("\\)(?=\\p{L})", ") ")
                .replaceAll("\\s+", " ")
                .trim();
        if (cleaned.length() < 3 || cleaned.length() > 140) return null;
        String key = cleaned.toLowerCase(Locale.ROOT);
        topics.putIfAbsent(key, cleaned);
        return key;
    }

    private static Map<String, List<String>> extractTopicDetails(
            String extractedText,
            List<String> suggestedTopics) {
        Map<String, List<String>> detailsByTopic = new LinkedHashMap<>();
        if (suggestedTopics.isEmpty() || extractedText.isBlank()) {
            return detailsByTopic;
        }
        for (String topic : suggestedTopics) {
            detailsByTopic.put(topic, new ArrayList<>());
        }

        String currentTopic = null;
        for (String rawLine : extractedText.split("\\R")) {
            String line = rawLine.replaceAll("\\s+", " ").trim();
            if (line.isBlank() || CONTENT_TABLE_END.matcher(line).matches()) {
                if (CONTENT_TABLE_END.matcher(line).matches()) {
                    currentTopic = null;
                }
                continue;
            }
            if (CONTENT_TABLE_HEADER.matcher(line).matches()) {
                continue;
            }

            String matchedTopic = findMatchedTopic(line, suggestedTopics);
            if (matchedTopic != null) {
                currentTopic = matchedTopic;
                continue;
            }

            if (currentTopic == null) {
                continue;
            }

            if (LEARNING_OUTCOME.matcher(line).matches()) {
                continue;
            }

            String cleanedDetail = cleanDetailLine(line);
            if (cleanedDetail != null && !cleanedDetail.equalsIgnoreCase(currentTopic)) {
                List<String> list = detailsByTopic.get(currentTopic);
                if (list != null && !list.contains(cleanedDetail) && list.size() < 8) {
                    list.add(cleanedDetail);
                }
            }
        }
        return detailsByTopic;
    }

    private static String findMatchedTopic(String line, List<String> suggestedTopics) {
        String normalizedLine = line.toLowerCase(Locale.ROOT);
        for (String topic : suggestedTopics) {
            String normalizedTopic = topic.toLowerCase(Locale.ROOT);
            if (normalizedLine.equals(normalizedTopic) || normalizedLine.endsWith(normalizedTopic)) {
                return topic;
            }
            if (normalizedTopic.length() >= 10 && normalizedLine.contains(normalizedTopic)) {
                return topic;
            }
        }
        return null;
    }

    private static String cleanDetailLine(String line) {
        String stripped = line
                .replaceFirst("^\\d{1,2}(?:\\.\\d+)+\\s+", "")
                .replaceFirst("^[-*•]\\s+", "")
                .replaceAll("\\)(?=\\p{L})", ") ")
                .replaceAll("\\s+", " ")
                .trim();
        if (stripped.length() < 6 || stripped.length() > 180) {
            return null;
        }
        if (stripped.matches("^[\\d\\s.?]+$")) {
            return null;
        }
        return stripped;
    }

    public record SyllabusAnalysis(List<String> suggestedTopics, String textPreview, boolean textExtracted) {
    }

    public record SyllabusDetails(
            List<String> suggestedTopics,
            String fullText,
            Map<String, List<String>> topicDetails,
            boolean textExtracted) {
    }
}
