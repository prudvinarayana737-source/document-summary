package com.documentsummary.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Entity class for storing document summary details in SQL database using Spring Data JPA.
 */
@Entity
@Table(name = "documents")
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String filename;
    private String fileType;
    private Long fileSize;
    private LocalDateTime uploadTime;

    @Column(columnDefinition = "TEXT")
    private String rawText;

    @Column(columnDefinition = "TEXT")
    private String summaryShort;

    @Column(columnDefinition = "TEXT")
    private String summaryMedium;

    @Column(columnDefinition = "TEXT")
    private String summaryLong;

    @Column(columnDefinition = "TEXT")
    private String keyPoints;

    @Column(columnDefinition = "TEXT")
    private String improvementSuggestions;

    public Document() {
    }

    public Document(String filename, String fileType, Long fileSize, LocalDateTime uploadTime, 
                    String rawText, String summaryShort, String summaryMedium, String summaryLong, 
                    String keyPoints, String improvementSuggestions) {
        this.filename = filename;
        this.fileType = fileType;
        this.fileSize = fileSize;
        this.uploadTime = uploadTime;
        this.rawText = rawText;
        this.summaryShort = summaryShort;
        this.summaryMedium = summaryMedium;
        this.summaryLong = summaryLong;
        this.keyPoints = keyPoints;
        this.improvementSuggestions = improvementSuggestions;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFilename() {
        return filename;
    }

    public void setFilename(String filename) {
        this.filename = filename;
    }

    public String getFileType() {
        return fileType;
    }

    public void setFileType(String fileType) {
        this.fileType = fileType;
    }

    public Long getFileSize() {
        return fileSize;
    }

    public void setFileSize(Long fileSize) {
        this.fileSize = fileSize;
    }

    public LocalDateTime getUploadTime() {
        return uploadTime;
    }

    public void setUploadTime(LocalDateTime uploadTime) {
        this.uploadTime = uploadTime;
    }

    public String getRawText() {
        return rawText;
    }

    public void setRawText(String rawText) {
        this.rawText = rawText;
    }

    public String getSummaryShort() {
        return summaryShort;
    }

    public void setSummaryShort(String summaryShort) {
        this.summaryShort = summaryShort;
    }

    public String getSummaryMedium() {
        return summaryMedium;
    }

    public void setSummaryMedium(String summaryMedium) {
        this.summaryMedium = summaryMedium;
    }

    public String getSummaryLong() {
        return summaryLong;
    }

    public void setSummaryLong(String summaryLong) {
        this.summaryLong = summaryLong;
    }

    public String getKeyPoints() {
        return keyPoints;
    }

    public void setKeyPoints(String keyPoints) {
        this.keyPoints = keyPoints;
    }

    public String getImprovementSuggestions() {
        return improvementSuggestions;
    }

    public void setImprovementSuggestions(String improvementSuggestions) {
        this.improvementSuggestions = improvementSuggestions;
    }
}
