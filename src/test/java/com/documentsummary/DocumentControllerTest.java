package com.documentsummary;

import com.documentsummary.entity.Document;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class DocumentControllerTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    @DisplayName("Test Raw Text Summarization Endpoint with Spring Data JPA")
    void testSummarizeRawText() {
        String baseUrl = "http://localhost:" + port + "/api/documents/summarize-text";

        Map<String, String> requestPayload = new HashMap<>();
        requestPayload.put("filename", "Test_Specification.txt");
        requestPayload.put("text", "Software architecture defines high-level structure. Spring Data JPA connects Java to SQL databases easily. PDFBox parses PDF files cleanly.");
        requestPayload.put("length", "SHORT");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, String>> entity = new HttpEntity<>(requestPayload, headers);

        ResponseEntity<Document> response = restTemplate.postForEntity(baseUrl, entity, Document.class);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertNotNull(response.getBody().getId());
        assertEquals("Test_Specification.txt", response.getBody().getFilename());
        assertEquals("TEXT", response.getBody().getFileType());
        assertNotNull(response.getBody().getSummaryShort());
        assertNotNull(response.getBody().getKeyPoints());
    }

    @Test
    @DisplayName("Test Fetching All Documents from SQL DB via Spring Data JPA")
    void testGetAllDocuments() {
        String baseUrl = "http://localhost:" + port + "/api/documents";
        ResponseEntity<Document[]> response = restTemplate.getForEntity(baseUrl, Document[].class);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
    }
}
