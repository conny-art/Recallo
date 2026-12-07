package com.csit321.g3.defenders.recallo.crud;

import com.csit321.g3.defenders.recallo.RecalloApplication;
import com.csit321.g3.defenders.recallo.service.SupabaseStorageService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = RecalloApplication.class, properties = {
        "spring.datasource.url=jdbc:h2:mem:adaptilearn-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.open-in-view=false"
})
@AutoConfigureMockMvc
class CrudApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private SupabaseStorageService storageService;

    @Test
    void createsRecordsAcrossTheErDAndDoesNotReturnStudentPassword() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Alex Student\",\"email\":\"alex@example.com\",\"password\":\"secret123\"}");
        assertFalse(student.has("password"));
        assertFalse(student.has("passwordHash"));

        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Biology\",\"description\":\"Introductory biology\"}");
        JsonNode topic = create("/api/topics",
                "{\"subjectId\":" + subject.get("id").asLong()
                        + ",\"topicName\":\"Cells\",\"topicOrder\":1}");
        create("/api/materials",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"title\":\"Cell notes\",\"filePath\":\"/uploads/cells.pdf\"}");
        JsonNode assessment = create("/api/assessments",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"title\":\"Cell quiz\",\"description\":\"Basic concepts\"}");
        JsonNode question = create("/api/questions",
                "{\"assessmentId\":" + assessment.get("id").asLong()
                        + ",\"questionText\":\"What is the basic unit of life?\",\"optionA\":\"Cell\","
                        + "\"optionB\":\"Atom\",\"optionC\":\"Organ\",\"optionD\":\"Tissue\","
                        + "\"correctAnswer\":\"A\"}");
        JsonNode result = create("/api/results",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"assessmentId\":" + assessment.get("id").asLong()
                        + ",\"score\":1,\"totalItems\":1}");
        create("/api/answers",
                "{\"resultId\":" + result.get("id").asLong()
                        + ",\"questionId\":" + question.get("id").asLong()
                        + ",\"selectedAnswer\":\"A\",\"isCorrect\":true}");
        create("/api/progress",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"studentId\":" + student.get("id").asLong()
                        + ",\"status\":\"in_progress\",\"masteryScore\":0.75}");

        mockMvc.perform(get("/api/progress"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void subjectsAndSyllabusEndpointsUseTheRequestedStudentAndReturnAWorkingLink() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Subject Owner\",\"email\":\"subjects@example.com\",\"password\":\"secret123\"}");
        JsonNode otherStudent = create("/api/students",
                "{\"name\":\"Another Student\",\"email\":\"another-subjects@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Biology 101\",\"description\":\"Introductory biology\"}");
        create("/api/topics",
                "{\"subjectId\":" + subject.get("id").asLong()
                        + ",\"topicName\":\"Cells\",\"topicOrder\":1}");
        create("/api/subjects",
                "{\"studentId\":" + otherStudent.get("id").asLong()
                        + ",\"subjectName\":\"Chemistry\",\"description\":\"Chemistry basics\"}");

        mockMvc.perform(get("/api/subjects/by-student/" + student.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].subjectName").value("Biology 101"));
        mockMvc.perform(get("/api/topics/by-subject/" + subject.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].topicName").value("Cells"));

        String objectPath = student.get("id").asLong() + "/" + subject.get("id").asLong() + "/syllabus.pdf";
        when(storageService.uploadSyllabus(eq(student.get("id").asLong()), eq(subject.get("id").asLong()), any()))
                .thenReturn(new SupabaseStorageService.StoredFile(objectPath, "Biology_101.pdf"));
        mockMvc.perform(multipart("/api/subjects/" + subject.get("id").asLong() + "/syllabus")
                        .file(new MockMultipartFile("file", "Biology_101.pdf", "application/pdf", new byte[]{1, 2, 3}))
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.syllabusFile").value(objectPath))
                .andExpect(jsonPath("$.syllabusName").value("Biology_101.pdf"));

        String signedUrl = "https://example.supabase.co/storage/v1/object/sign/syllabi/" + objectPath + "?token=test";
        when(storageService.createSignedUrl(objectPath)).thenReturn(signedUrl);
        mockMvc.perform(get("/api/subjects/" + subject.get("id").asLong() + "/syllabus")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", signedUrl));

        mockMvc.perform(get("/api/subjects/" + subject.get("id").asLong() + "/syllabus")
                        .param("studentId", String.valueOf(otherStudent.get("id").asLong())))
                .andExpect(status().isNotFound());

        String storageConfigError = "File storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and use a valid bucket name.";
        when(storageService.uploadSyllabus(eq(student.get("id").asLong()), eq(subject.get("id").asLong()), any()))
                .thenThrow(new ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, storageConfigError));
        mockMvc.perform(multipart("/api/subjects/" + subject.get("id").asLong() + "/syllabus")
                        .file(new MockMultipartFile("file", "Biology_101.pdf", "application/pdf", new byte[]{1, 2, 3}))
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value(storageConfigError));
    }

    @Test
    void deletingASubjectRequiresItsOwnerAndRemovesItsLearningRecords() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Delete Owner\",\"email\":\"delete-owner@example.com\",\"password\":\"secret123\"}");
        JsonNode otherStudent = create("/api/students",
                "{\"name\":\"Other Delete User\",\"email\":\"other-delete@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Temporary subject\"}");
        JsonNode topic = create("/api/topics",
                "{\"subjectId\":" + subject.get("id").asLong()
                        + ",\"topicName\":\"Temporary topic\",\"topicOrder\":1}");
        JsonNode material = create("/api/materials",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"title\":\"Notes\",\"filePath\":\"uploads/notes.pdf\"}");
        JsonNode assessment = create("/api/assessments",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"title\":\"Quiz\"}");
        JsonNode question = create("/api/questions",
                "{\"assessmentId\":" + assessment.get("id").asLong()
                        + ",\"questionText\":\"Question?\",\"optionA\":\"A\",\"optionB\":\"B\","
                        + "\"optionC\":\"C\",\"optionD\":\"D\",\"correctAnswer\":\"A\"}");
        JsonNode result = create("/api/results",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"assessmentId\":" + assessment.get("id").asLong()
                        + ",\"score\":1,\"totalItems\":1}");
        JsonNode answer = create("/api/answers",
                "{\"resultId\":" + result.get("id").asLong()
                        + ",\"questionId\":" + question.get("id").asLong()
                        + ",\"selectedAnswer\":\"A\",\"isCorrect\":true}");
        JsonNode progress = create("/api/progress",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"studentId\":" + student.get("id").asLong()
                        + ",\"status\":\"in_progress\",\"masteryScore\":0.5}");

        mockMvc.perform(delete("/api/subjects/" + subject.get("id").asLong())
                        .param("studentId", String.valueOf(otherStudent.get("id").asLong())))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/subjects/" + subject.get("id").asLong()))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/subjects/" + subject.get("id").asLong())
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/subjects/" + subject.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/topics/" + topic.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/materials/" + material.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/assessments/" + assessment.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/questions/" + question.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/results/" + result.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/answers/" + answer.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/progress/" + progress.get("id").asLong()))
                .andExpect(status().isNotFound());
    }

    @Test
    void learningMaterialsUploadListAndOpenUnderTheirOwningTopic() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Material Owner\",\"email\":\"materials@example.com\",\"password\":\"secret123\"}");
        JsonNode otherStudent = create("/api/students",
                "{\"name\":\"Other Owner\",\"email\":\"other-materials@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Biology\",\"description\":\"Biology basics\"}");
        JsonNode topic = create("/api/topics",
                "{\"subjectId\":" + subject.get("id").asLong()
                        + ",\"topicName\":\"Cells\",\"topicOrder\":1}");
        JsonNode otherSubject = create("/api/subjects",
                "{\"studentId\":" + otherStudent.get("id").asLong()
                        + ",\"subjectName\":\"Chemistry\",\"description\":\"Chemistry basics\"}");
        JsonNode otherTopic = create("/api/topics",
                "{\"subjectId\":" + otherSubject.get("id").asLong()
                        + ",\"topicName\":\"Atoms\",\"topicOrder\":1}");

        String objectPath = student.get("id").asLong() + "/materials/"
                + topic.get("id").asLong() + "/cell-notes.pdf";
        when(storageService.uploadMaterial(eq(student.get("id").asLong()), eq(topic.get("id").asLong()), any()))
                .thenReturn(new SupabaseStorageService.StoredFile(objectPath, "cell-notes.pdf"));

        MvcResult uploadResult = mockMvc.perform(multipart("/api/materials/upload")
                        .file(new MockMultipartFile("file", "cell-notes.pdf", "application/pdf", new byte[]{1, 2, 3}))
                        .param("studentId", String.valueOf(student.get("id").asLong()))
                        .param("topicId", String.valueOf(topic.get("id").asLong())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.topicId").value(topic.get("id").asLong()))
                .andExpect(jsonPath("$.title").value("cell-notes.pdf"))
                .andExpect(jsonPath("$.filePath").value(objectPath))
                .andReturn();
        JsonNode material = objectMapper.readTree(uploadResult.getResponse().getContentAsString());

        mockMvc.perform(get("/api/materials/by-student/" + student.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].topicId").value(topic.get("id").asLong()));
        mockMvc.perform(get("/api/materials/by-student/" + otherStudent.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        String signedUrl = "https://example.supabase.co/storage/v1/object/sign/syllabi/"
                + objectPath + "?token=material";
        when(storageService.createSignedUrl(objectPath)).thenReturn(signedUrl);
        mockMvc.perform(get("/api/materials/" + material.get("id").asLong() + "/file")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", signedUrl));
        mockMvc.perform(get("/api/materials/" + material.get("id").asLong() + "/file")
                        .param("studentId", String.valueOf(otherStudent.get("id").asLong())))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/materials/" + material.get("id").asLong())
                        .param("studentId", String.valueOf(otherStudent.get("id").asLong())))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/materials/" + material.get("id").asLong())
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/materials/" + material.get("id").asLong()))
                .andExpect(status().isNotFound());
        verify(storageService).deleteFile(objectPath);
        mockMvc.perform(multipart("/api/materials/upload")
                        .file(new MockMultipartFile("file", "wrong-topic.pdf", "application/pdf", new byte[]{1}))
                        .param("studentId", String.valueOf(student.get("id").asLong()))
                        .param("topicId", String.valueOf(otherTopic.get("id").asLong())))
                .andExpect(status().isNotFound());
    }

    @Test
    void topicQuizUsesOnlyItsOwnersUploadedMaterialsAndStaysSeparateFromSubjectQuiz() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Topic Quiz Owner\",\"email\":\"topic-quiz@example.com\",\"password\":\"secret123\"}");
        JsonNode otherStudent = create("/api/students",
                "{\"name\":\"Other Topic Quiz Owner\",\"email\":\"other-topic-quiz@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Biology\",\"description\":\"Biology basics\"}");
        JsonNode topic = create("/api/topics",
                "{\"subjectId\":" + subject.get("id").asLong()
                        + ",\"topicName\":\"Cells\",\"topicOrder\":1}");
        String objectPath = "materials/cell-notes.txt";
        create("/api/materials",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"title\":\"cell-notes.txt\",\"filePath\":\"" + objectPath + "\"}");
        String sourceText = """
                Cells organize life at the microscopic level.
                The plasma membrane regulates which substances can enter a cell.
                Mitochondria convert energy from nutrients into ATP during cellular respiration.
                Ribosomes assemble proteins by translating messenger RNA sequences.
                """;
        byte[] materialText = sourceText.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        when(storageService.downloadFile(objectPath)).thenReturn(materialText);

        mockMvc.perform(post("/api/topics/" + topic.get("id").asLong() + "/generate-quiz-from-materials")
                        .param("studentId", String.valueOf(otherStudent.get("id").asLong())))
                .andExpect(status().isNotFound());

        MvcResult firstQuizResult = mockMvc.perform(post(
                                "/api/topics/" + topic.get("id").asLong() + "/generate-quiz-from-materials")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assessment.title").value("Cells Materials Quiz"))
                .andExpect(jsonPath("$.questions.length()").value(5))
                .andReturn();
        long assessmentId = objectMapper.readTree(firstQuizResult.getResponse().getContentAsString())
                .get("assessment").get("id").asLong();

        MvcResult repeatedQuizResult = mockMvc.perform(post(
                                "/api/topics/" + topic.get("id").asLong() + "/generate-quiz-from-materials")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions.length()").value(5))
                .andReturn();
        long repeatedAssessmentId = objectMapper.readTree(repeatedQuizResult.getResponse().getContentAsString())
                .get("assessment").get("id").asLong();
        assertEquals(assessmentId, repeatedAssessmentId);

        mockMvc.perform(post("/api/subjects/" + subject.get("id").asLong() + "/generate-quiz")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isBadRequest());
        verify(storageService).downloadFile(objectPath);
    }

    @Test
    void deletingQuizRemovesItsQuestionsAndResultsOnlyForItsOwner() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Quiz Delete Owner\",\"email\":\"quiz-delete@example.com\",\"password\":\"secret123\"}");
        JsonNode otherStudent = create("/api/students",
                "{\"name\":\"Other Quiz Owner\",\"email\":\"other-quiz-delete@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"History\",\"description\":\"History basics\"}");
        JsonNode topic = create("/api/topics",
                "{\"subjectId\":" + subject.get("id").asLong()
                        + ",\"topicName\":\"Ancient History\",\"topicOrder\":1}");
        JsonNode assessment = create("/api/assessments",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"title\":\"Ancient History Quiz 1\",\"description\":\"Test quiz deletion\"}");
        JsonNode question = create("/api/questions",
                "{\"assessmentId\":" + assessment.get("id").asLong()
                        + ",\"questionText\":\"Which city was in ancient Greece?\",\"optionA\":\"Athens\","
                        + "\"optionB\":\"Rome\",\"optionC\":\"Cairo\",\"optionD\":\"Paris\","
                        + "\"correctAnswer\":\"A\"}");
        JsonNode result = create("/api/results",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"assessmentId\":" + assessment.get("id").asLong()
                        + ",\"score\":1,\"totalItems\":1}");
        JsonNode answer = create("/api/answers",
                "{\"resultId\":" + result.get("id").asLong()
                        + ",\"questionId\":" + question.get("id").asLong()
                        + ",\"selectedAnswer\":\"A\",\"isCorrect\":true}");
        JsonNode progress = create("/api/progress",
                "{\"topicId\":" + topic.get("id").asLong()
                        + ",\"studentId\":" + student.get("id").asLong()
                        + ",\"status\":\"IN_PROGRESS\",\"masteryScore\":70}");

        mockMvc.perform(delete("/api/assessments/" + assessment.get("id").asLong())
                        .param("studentId", String.valueOf(otherStudent.get("id").asLong())))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/assessments/" + assessment.get("id").asLong()))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/assessments/" + assessment.get("id").asLong())
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/assessments/" + assessment.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/questions/" + question.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/results/" + result.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/answers/" + answer.get("id").asLong()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/progress/" + progress.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NOT_STARTED"))
                .andExpect(jsonPath("$.masteryScore").value(0.0));
    }

    @Test
    void syllabusTextIsExtractedAndReviewedTopicsCanBeSavedToTheSubject() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Syllabus Owner\",\"email\":\"syllabus@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Biology\",\"description\":\"Biology basics\"}");
        byte[] syllabusText = "COURSE SCHEDULE\nWeek 1: Cell structure\nWeek 2: Membrane transport\n"
                .getBytes(java.nio.charset.StandardCharsets.UTF_8);

        mockMvc.perform(multipart("/api/subjects/" + subject.get("id").asLong() + "/syllabus/analyze")
                        .file(new MockMultipartFile(
                                "file",
                                "biology-syllabus.txt",
                                "text/plain",
                                syllabusText))
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.textExtracted").value(true))
                .andExpect(jsonPath("$.suggestedTopics.length()").value(2))
                .andExpect(jsonPath("$.suggestedTopics[0]").value("Cell structure"))
                .andExpect(jsonPath("$.suggestedTopics[1]").value("Membrane transport"));

        mockMvc.perform(post("/api/subjects/" + subject.get("id").asLong() + "/syllabus/topics")
                        .param("studentId", String.valueOf(student.get("id").asLong()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topics\":[\"Cell structure\",\"Membrane transport\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].topicOrder").value(1))
                .andExpect(jsonPath("$[1].topicName").value("Membrane transport"));

        mockMvc.perform(get("/api/topics/by-subject/" + subject.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        String objectPath = student.get("id").asLong() + "/" + subject.get("id").asLong() + "/biology.txt";
        when(storageService.uploadSyllabus(eq(student.get("id").asLong()), eq(subject.get("id").asLong()), any()))
                .thenReturn(new SupabaseStorageService.StoredFile(objectPath, "biology-syllabus.txt"));
        mockMvc.perform(multipart("/api/subjects/" + subject.get("id").asLong() + "/syllabus")
                        .file(new MockMultipartFile("file", "biology-syllabus.txt", "text/plain", syllabusText))
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk());
        when(storageService.downloadFile(objectPath)).thenReturn(syllabusText);
        mockMvc.perform(get("/api/subjects/" + subject.get("id").asLong() + "/syllabus/analyze")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedTopics.length()").value(2))
                .andExpect(jsonPath("$.suggestedTopics[0]").value("Cell structure"));
    }

    @Test
    void uploadingASyllabusAutoGeneratesTopicsAssessmentAndQuizQuestions() throws Exception {
        JsonNode student = create("/api/students",
                "{\"name\":\"Quiz Owner\",\"email\":\"autoquiz@example.com\",\"password\":\"secret123\"}");
        JsonNode subject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Computer Systems\",\"description\":\"Digital logic\"}");
        JsonNode emptySubject = create("/api/subjects",
                "{\"studentId\":" + student.get("id").asLong()
                        + ",\"subjectName\":\"Empty Subject\"}");

        byte[] syllabusText = ("""
                COURSE OUTLINE
                1. Course Introduction
                1.1 VMGO Overview
                2. Switching Operations
                2.1 Logic Gates
                3. Simplification of Boolean Expressions
                3.1 Boolean Algebra
                4. Combinational Logic Circuits
                4.1 Design and analysis
                """).getBytes(java.nio.charset.StandardCharsets.UTF_8);

        String objectPath = student.get("id").asLong() + "/" + subject.get("id").asLong() + "/systems.txt";
        when(storageService.uploadSyllabus(eq(student.get("id").asLong()), eq(subject.get("id").asLong()), any()))
                .thenReturn(new SupabaseStorageService.StoredFile(objectPath, "systems.txt"));
        when(storageService.downloadFile(objectPath)).thenReturn(syllabusText);

        mockMvc.perform(multipart("/api/subjects/" + subject.get("id").asLong() + "/syllabus")
                        .file(new MockMultipartFile("file", "systems.txt", "text/plain", syllabusText))
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/topics/by-subject/" + subject.get("id").asLong()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8))
                .andReturn();

        mockMvc.perform(get("/api/assessments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title=='Computer Systems Quiz')]").isNotEmpty());

        MvcResult generateResult = mockMvc.perform(post("/api/subjects/" + subject.get("id").asLong() + "/generate-quiz")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assessment.id").isNumber())
                .andExpect(jsonPath("$.questions.length()").value(5))
                .andReturn();
        JsonNode generated = objectMapper.readTree(generateResult.getResponse().getContentAsString());
        long assessmentId = generated.get("assessment").get("id").asLong();

        MvcResult questionsResult = mockMvc.perform(get("/api/assessments/" + assessmentId + "/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[0].optionA").isNotEmpty())
                .andExpect(jsonPath("$[0].optionB").isNotEmpty())
                .andExpect(jsonPath("$[0].optionC").isNotEmpty())
                .andExpect(jsonPath("$[0].optionD").isNotEmpty())
                .andReturn();
        mockMvc.perform(post("/api/subjects/" + emptySubject.get("id").asLong() + "/generate-quiz")
                        .param("studentId", String.valueOf(student.get("id").asLong())))
                .andExpect(status().isBadRequest());
    }

    private JsonNode create(String path, String json) throws Exception {
        MvcResult result = mockMvc.perform(post(path)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
