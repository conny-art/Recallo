package com.csit321.g3.defenders.adaptilearn;

import com.csit321.g3.defenders.recallo.RecalloApplication;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = RecalloApplication.class, properties = {
        "spring.datasource.url=jdbc:h2:mem:adaptilearn-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.open-in-view=false"
})
@AutoConfigureMockMvc
class CrudApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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

    private JsonNode create(String path, String json) throws Exception {
        MvcResult result = mockMvc.perform(post(path)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
