package com.documentsummary.service;

import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service for calculating readability statistics (Flesch Reading Ease score)
 * and generating actionable document improvement suggestions.
 */
@Service
public class DocumentAnalysisService {

    /**
     * Calculates Flesch Reading Ease score.
     * Formula: 206.835 - 1.015 * (total words / total sentences) - 84.6 * (total syllables / total words)
     */
    public double calculateReadabilityScore(String text, int wordCount, int sentenceCount) {
        if (wordCount <= 0 || sentenceCount <= 0 || text == null || text.trim().isEmpty()) {
            return 0.0;
        }

        int syllableCount = countSyllablesInText(text);
        double wordsPerSentence = (double) wordCount / sentenceCount;
        double syllablesPerWord = (double) syllableCount / wordCount;

        double score = 206.835 - (1.015 * wordsPerSentence) - (84.6 * syllablesPerWord);

        // Clamp between 0 and 100
        return Math.max(0.0, Math.min(100.0, Math.round(score * 10.0) / 10.0));
    }

    /**
     * Generates practical, human-like document improvement suggestions.
     */
    public String generateImprovementSuggestions(String text, int wordCount, int sentenceCount, double readabilityScore) {
        if (text == null || text.trim().isEmpty()) {
            return "• Provide text content to receive readability and structure suggestions.";
        }

        List<String> suggestions = new ArrayList<>();

        // 1. Sentence length analysis
        double avgSentenceLength = (double) wordCount / Math.max(1, sentenceCount);
        if (avgSentenceLength > 25) {
            suggestions.add("• Long Average Sentences: Your average sentence length is " + String.format("%.1f", avgSentenceLength) + 
                    " words. Break long complex sentences into shorter statements to improve readability.");
        } else if (avgSentenceLength < 10 && sentenceCount > 3) {
            suggestions.add("• Short Staccato Sentences: Sentences average " + String.format("%.1f", avgSentenceLength) + 
                    " words. Vary sentence structure to create better flow.");
        }

        // 2. Readability score context
        if (readabilityScore < 50.0) {
            suggestions.add("• High Complexity: Readability score is " + readabilityScore + "/100 (difficult to read). Consider using simpler vocabulary and bullet points.");
        } else if (readabilityScore >= 70.0) {
            suggestions.add("• Good Readability: Score is " + readabilityScore + "/100 (easy to comprehend for general audiences).");
        }

        // 3. Passive voice detection
        long passiveVoiceCount = countPassiveVoice(text);
        if (passiveVoiceCount > 2) {
            suggestions.add("• Passive Voice Usage: Detected " + passiveVoiceCount + " instances of passive voice (e.g., 'was completed by'). Rephrase into active voice for stronger engagement.");
        }

        // 4. Formatting and structure advice
        if (!text.contains("\n") && wordCount > 200) {
            suggestions.add("• Missing Paragraph Breaks: The text appears as a single wall of text. Divide into distinct paragraphs under clear subheadings.");
        }

        if (!text.matches(".*[•\\-*\\d+\\.]\\s.*") && wordCount > 150) {
            suggestions.add("• Use Bullet Points: Presenting key statistics or lists with bullet points will make the document easier to scan.");
        }

        if (suggestions.isEmpty()) {
            suggestions.add("• Document is well-structured with balanced sentence length and good readability.");
        }

        return String.join("\n", suggestions);
    }

    public int countWords(String text) {
        if (text == null || text.trim().isEmpty()) return 0;
        return text.trim().split("\\s+").length;
    }

    public int countSentences(String text) {
        if (text == null || text.trim().isEmpty()) return 0;
        String[] sentences = text.split("[.!?]+");
        int count = 0;
        for (String s : sentences) {
            if (s.trim().length() > 3) {
                count++;
            }
        }
        return Math.max(1, count);
    }

    private int countSyllablesInText(String text) {
        String[] words = text.toLowerCase().replaceAll("[^a-z\\s]", "").split("\\s+");
        int totalSyllables = 0;
        for (String word : words) {
            totalSyllables += countSyllablesInWord(word);
        }
        return Math.max(1, totalSyllables);
    }

    private int countSyllablesInWord(String word) {
        if (word.length() <= 3) return 1;
        word = word.toLowerCase().replaceAll("(?:[^laeiouy]|ed|es|e)$", "");
        word = word.replaceAll("^e", "");
        Matcher m = Pattern.compile("[aeiouy]{1,2}").matcher(word);
        int count = 0;
        while (m.find()) {
            count++;
        }
        return Math.max(1, count);
    }

    private long countPassiveVoice(String text) {
        Pattern pattern = Pattern.compile("\\b(am|is|are|was|were|be|been|being)\\s+(\\w+ed|done|made|given|taken|written|seen|found)\\b", Pattern.CASE_INSENSITIVE);
        Matcher matcher = pattern.matcher(text);
        long count = 0;
        while (matcher.find()) {
            count++;
        }
        return count;
    }
}
