package com.documentsummary;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.documentsummary.service.DocumentAnalysisService;
import com.documentsummary.service.TextSummarizerService;

class DocumentServiceTest {

    private TextSummarizerService summarizerService;
    private DocumentAnalysisService analysisService;

    private static final String SAMPLE_DOCUMENT = 
            "The Document Summary Assistant is a high-performance software application designed for automated text extraction. " +
            "It processes PDF documents and scanned images using advanced Optical Character Recognition algorithms. " +
            "Text summarization is performed using term-frequency sentence scoring to produce accurate summaries. " +
            "Users can choose between short, medium, and long summary lengths depending on their requirements. " +
            "All document summaries are stored persistently in a SQL database through direct JDBC database connections. " +
            "The application provides readability analysis including Flesch Reading Ease scores and improvement suggestions. " +
            "Clean architecture ensures production-quality code, low latency, and high scalability across devices.";

    @BeforeEach
    void setUp() {
        summarizerService = new TextSummarizerService();
        analysisService = new DocumentAnalysisService();
    }

    @Test
    @DisplayName("Test Short Summary Generation")
    void testShortSummaryGeneration() {
        String summary = summarizerService.generateSummary(SAMPLE_DOCUMENT, "SHORT");
        assertNotNull(summary);
        assertFalse(summary.isEmpty());
        assertTrue(summary.length() < SAMPLE_DOCUMENT.length());
    }

    @Test
    @DisplayName("Different summary lengths should produce different outputs for short documents")
    void testSummaryLengthsDifferForShortDocument() {
        String text = "The project launched last quarter. The team improved deployment speed. Customer feedback was positive.";

        String shortSummary = summarizerService.generateSummary(text, "SHORT");
        String mediumSummary = summarizerService.generateSummary(text, "MEDIUM");
        String longSummary = summarizerService.generateSummary(text, "LONG");

        assertNotNull(shortSummary);
        assertNotNull(mediumSummary);
        assertNotNull(longSummary);
        assertNotEquals(shortSummary, mediumSummary);
        assertNotEquals(mediumSummary, longSummary);
    }

    @Test
    @DisplayName("Test Key Points Extraction")
    void testKeyPointsExtraction() {
        String keyPoints = summarizerService.extractKeyPoints(SAMPLE_DOCUMENT);
        assertNotNull(keyPoints);
        assertTrue(keyPoints.contains("•"));
    }

    @Test
    @DisplayName("Test Readability Score Calculation")
    void testReadabilityScore() {
        int wordCount = analysisService.countWords(SAMPLE_DOCUMENT);
        int sentenceCount = analysisService.countSentences(SAMPLE_DOCUMENT);
        double score = analysisService.calculateReadabilityScore(SAMPLE_DOCUMENT, wordCount, sentenceCount);

        assertTrue(wordCount > 50);
        assertTrue(sentenceCount >= 5);
        assertTrue(score >= 0.0 && score <= 100.0);
    }

    @Test
    @DisplayName("Test Improvement Suggestions Generation")
    void testImprovementSuggestions() {
        int wordCount = analysisService.countWords(SAMPLE_DOCUMENT);
        int sentenceCount = analysisService.countSentences(SAMPLE_DOCUMENT);
        double score = analysisService.calculateReadabilityScore(SAMPLE_DOCUMENT, wordCount, sentenceCount);

        String suggestions = analysisService.generateImprovementSuggestions(SAMPLE_DOCUMENT, wordCount, sentenceCount, score);
        assertNotNull(suggestions);
        assertTrue(suggestions.startsWith("•"));
    }
}
