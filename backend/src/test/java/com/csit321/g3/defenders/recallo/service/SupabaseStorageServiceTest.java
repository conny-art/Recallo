package com.csit321.g3.defenders.recallo.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class SupabaseStorageServiceTest {

    @Test
    void deletesObjectWithSupabaseStorageRemoveRequest() {
        String supabaseUrl = "https://example.supabase.co";
        String objectPath = "1/materials/2/notes.pdf";
        RestClient.Builder restClientBuilder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(restClientBuilder).build();
        SupabaseStorageService storageService =
                new SupabaseStorageService(supabaseUrl, "syllabi", "service-role-key", restClientBuilder);

        server.expect(requestTo(supabaseUrl + "/storage/v1/object/syllabi"))
                .andExpect(method(HttpMethod.DELETE))
                .andExpect(header("Authorization", "Bearer service-role-key"))
                .andExpect(content().json("{\"prefixes\":[\"" + objectPath + "\"]}"))
                .andRespond(withSuccess());

        storageService.deleteFile(objectPath);

        server.verify();
    }
}
