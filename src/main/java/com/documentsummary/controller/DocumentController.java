package com.documentsummary.controller;

import com.documentsummary.entity.Document;
import com.documentsummary.repository.DocumentRepository;
import com.documentsummary.service.DocumentAnalysisService;
import com.documentsummary.service.OcrExtractionService;
import com.documentsummary.service.PdfExtractionService;
import com.documentsummary.service.TextSummarizerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Controller for Document Summary Assistant.
 * Handles document upload (PDF/Image), text extraction, smart summarization,
 * and saving records using Spring Data JPA.
 */
@RestController
@RequestMapping("/api/documents")
@CrossOrigin(origins = "*")
public class DocumentController {

    private final PdfExtractionService pdfExtractionService;
    private final OcrExtractionService ocrExtractionService;
    private final TextSummarizerService textSummarizerService;
    private final DocumentAnalysisService documentAnalysisService;
    private final DocumentRepository documentRepository;

    public DocumentController(PdfExtractionService pdfExtractionService,
                              OcrExtractionService ocrExtractionService,
                              TextSummarizerService textSummarizerService,
                              DocumentAnalysisService documentAnalysisService,
                              DocumentRepository documentRepository) {
        this.pdfExtractionService = pdfExtractionService;
        this.ocrExtractionService = ocrExtractionService;
        this.textSummarizerService = textSummarizerService;
        this.documentAnalysisService = documentAnalysisService;
        this.documentRepository = documentRepository;
    }

    /**
     * Upload document (PDF or Image), extract text, generate summary, and save using Spring Data JPA.
     */
    @PostMapping("/upload")
    public ResponseEntity<?> uploadAndProcessDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "length", defaultValue = "MEDIUM") String lengthTier) {

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(createErrorMap("Please select a valid non-empty file to upload."));
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null) {
            originalFilename = "uploaded_document";
        }
        String lowerFilename = originalFilename.toLowerCase();

        try {
            String extractedText;
            String fileType;

            if (lowerFilename.endsWith(".pdf")) {
                fileType = "PDF";
                extractedText = pdfExtractionService.extractTextFromPdf(file);
            } else if (lowerFilename.endsWith(".png") || lowerFilename.endsWith(".jpg") ||
                    lowerFilename.endsWith(".jpeg") || lowerFilename.endsWith(".webp") ||
                    lowerFilename.endsWith(".bmp")) {
                fileType = "IMAGE";
                extractedText = ocrExtractionService.extractTextFromImage(file);
            } else {
                return ResponseEntity.badRequest().body(createErrorMap("Unsupported file format. Please upload PDF or image files."));
            }

            Document savedDoc = processAndSaveDocument(
                    originalFilename,
                    fileType,
                    file.getSize(),
                    extractedText,
                    lengthTier
            );

            return ResponseEntity.ok(savedDoc);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(createErrorMap(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorMap("Error processing document: " + e.getMessage()));
        }
    }

    /**
     * Process raw text input directly.
     */
    @PostMapping("/summarize-text")
    public ResponseEntity<?> processRawText(@RequestBody Map<String, String> request) {
        String text = request.get("text");
        String filename = request.getOrDefault("filename", "Pasted_Text_Document.txt");
        String lengthTier = request.getOrDefault("length", "MEDIUM");

        if (text == null || text.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(createErrorMap("Text content cannot be empty."));
        }

        try {
            Document savedDoc = processAndSaveDocument(
                    filename,
                    "TEXT",
                    (long) text.getBytes(StandardCharsets.UTF_8).length,
                    text,
                    lengthTier
            );

            return ResponseEntity.ok(savedDoc);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(createErrorMap("Failed to process text: " + e.getMessage()));
        }
    }

    /**
     * Get all document summaries from SQL database using Spring Data JPA.
     */
    @GetMapping
    public ResponseEntity<List<Document>> getAllDocuments() {
        return ResponseEntity.ok(documentRepository.findAllByOrderByUploadTimeDesc());
    }

    /**
     * Get single document by ID using Spring Data JPA.
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getDocumentById(@PathVariable Long id) {
        Optional<Document> doc = documentRepository.findById(id);
        if (doc.isPresent()) {
            return ResponseEntity.ok(doc.get());
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(createErrorMap("Document not found with ID: " + id));
    }

    /**
     * Delete document by ID using Spring Data JPA.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDocument(@PathVariable Long id) {
        if (documentRepository.existsById(id)) {
            documentRepository.deleteById(id);
            Map<String, Object> resp = new HashMap<>();
            resp.put("success", true);
            resp.put("message", "Document deleted successfully.");
            return ResponseEntity.ok(resp);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(createErrorMap("Document not found to delete."));
    }

    private Document processAndSaveDocument(String filename, String fileType, Long fileSize,
                                            String text, String lengthTier) {
        int wordCount = documentAnalysisService.countWords(text);
        int sentenceCount = documentAnalysisService.countSentences(text);
        double readabilityScore = documentAnalysisService.calculateReadabilityScore(text, wordCount, sentenceCount);

        String summaryShort = textSummarizerService.generateSummary(text, "SHORT");
        String summaryMedium = textSummarizerService.generateSummary(text, "MEDIUM");
        String summaryLong = textSummarizerService.generateSummary(text, "LONG");
        String keyPoints = textSummarizerService.extractKeyPoints(text);
        String suggestions = documentAnalysisService.generateImprovementSuggestions(text, wordCount, sentenceCount, readabilityScore);

        Document doc = new Document(
                filename,
                fileType,
                fileSize,
                LocalDateTime.now(),
                text,
                summaryShort,
                summaryMedium,
                summaryLong,
                keyPoints,
                suggestions
        );

        // Save entity to database using Spring Data JPA
        return documentRepository.save(doc);
    }

    private Map<String, String> createErrorMap(String message) {
        Map<String, String> err = new HashMap<>();
        err.put("error", message);
        return err;
    }
}
