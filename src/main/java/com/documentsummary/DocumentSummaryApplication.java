package com.documentsummary;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Document Summary Assistant - Main Application Entry Point.
 * High-performance Java backend providing text extraction (PDF & OCR),
 * automated summarization, readability analysis, and JDBC database storage.
 */
@SpringBootApplication
public class DocumentSummaryApplication {

    public static void main(String[] args) {
        SpringApplication.run(DocumentSummaryApplication.class, args);
        System.out.println("=================================================");
        System.out.println("  Document Summary Assistant Started Successfully");
        System.out.println("  Web UI: http://localhost:8080");
        System.out.println("  H2 DB:  http://localhost:8080/h2-console");
        System.out.println("=================================================");
    }
}
