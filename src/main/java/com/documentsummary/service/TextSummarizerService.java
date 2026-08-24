package com.documentsummary.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

/**
 * Core Extractive Summarization Engine built in pure Java.
 * Uses Term-Frequency (TF-IDF) sentence ranking, positional weighting,
 * and structural heuristic scoring to generate natural, authentic document summaries.
 */
@Service
public class TextSummarizerService {

    private static final Set<String> STOP_WORDS = new HashSet<>(Arrays.asList(
            "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't",
            "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", "can't",
            "cannot", "could", "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down", "during",
            "each", "few", "for", "from", "further", "had", "hadn't", "has", "hasn't", "have", "haven't", "having",
            "he", "he'd", "he'll", "he's", "her", "here", "here's", "hers", "herself", "him", "himself", "his", "how",
            "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it", "it's", "its", "itself",
            "let's", "me", "more", "most", "mustn't", "my", "myself", "no", "nor", "not", "of", "off", "on", "once",
            "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own", "same", "shan't", "she",
            "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such", "than", "that", "that's", "the",
            "their", "theirs", "them", "themselves", "then", "there", "there's", "these", "they", "they'd", "they'll",
            "they're", "they've", "this", "those", "through", "to", "too", "under", "until", "up", "very", "was",
            "wasn't", "we", "we'd", "we'll", "we're", "we've", "were", "weren't", "what", "what's", "when", "when's",
            "where", "where's", "which", "while", "who", "who's", "whom", "why", "why's", "with", "won't", "would",
            "wouldn't", "you", "you'd", "you'll", "you're", "you've", "your", "yours", "yourself", "yourselves"
    ));

    /**
     * Generates a summary of specified length tier (SHORT, MEDIUM, LONG).
     */
    public String generateSummary(String text, String lengthTier) {
        if (text == null || text.trim().isEmpty()) {
            return "No document text provided for summarization.";
        }

        List<String> sentences = splitIntoSentences(text);
        if (sentences.isEmpty()) {
            return text;
        }

        Map<String, Integer> wordFrequencies = calculateWordFrequencies(text);
        List<SentenceScore> scoredSentences = scoreSentences(sentences, wordFrequencies);

        int targetSentenceCount = determineTargetSentenceCount(sentences.size(), lengthTier);
        targetSentenceCount = Math.max(1, Math.min(targetSentenceCount, sentences.size()));

        // Select top N scoring sentences
        Set<Integer> selectedIndices = scoredSentences.stream()
                .sorted(Comparator.comparingDouble(SentenceScore::getScore).reversed())
                .limit(targetSentenceCount)
                .map(SentenceScore::getIndex)
                .collect(Collectors.toSet());

        // Reconstruct summary preserving original sentence order for natural reading flow
        StringBuilder summaryBuilder = new StringBuilder();
        for (int i = 0; i < sentences.size(); i++) {
            if (selectedIndices.contains(i)) {
                summaryBuilder.append(sentences.get(i).trim()).append(" ");
            }
        }

        return summaryBuilder.toString().trim();
    }

    /**
     * Extracts key points / main takeaways as bullet points.
     */
    public String extractKeyPoints(String text) {
        if (text == null || text.trim().isEmpty()) {
            return "• No content available to extract key points.";
        }

        List<String> sentences = splitIntoSentences(text);
        if (sentences.isEmpty()) {
            return "• " + text;
        }

        Map<String, Integer> wordFrequencies = calculateWordFrequencies(text);
        List<SentenceScore> scoredSentences = scoreSentences(sentences, wordFrequencies);

        int keyPointCount = Math.min(5, Math.max(2, sentences.size() / 3));

        List<SentenceScore> topPoints = scoredSentences.stream()
                .sorted(Comparator.comparingDouble(SentenceScore::getScore).reversed())
                .limit(keyPointCount)
                .sorted(Comparator.comparingInt(SentenceScore::getIndex))
                .toList();

        StringBuilder pointsBuilder = new StringBuilder();
        for (SentenceScore point : topPoints) {
            String cleanSentence = point.getSentence().trim();
            if (!cleanSentence.endsWith(".")) {
                cleanSentence += ".";
            }
            pointsBuilder.append("• ").append(cleanSentence).append("\n");
        }

        return pointsBuilder.toString().trim();
    }

    private List<String> splitIntoSentences(String text) {
        List<String> sentences = new ArrayList<>();
        // Match sentence boundary (. ! ? followed by space/newline or end of text)
        Pattern re = Pattern.compile("[^.!?]+[.!?]+(\\s|$)");
        Matcher m = re.matcher(text);
        while (m.find()) {
            String s = m.group().trim();
            if (s.length() > 10) { // filter out trivial sentence fragments
                sentences.add(s);
            }
        }
        if (sentences.isEmpty() && text.length() > 0) {
            sentences.add(text.trim());
        }
        return sentences;
    }

    private Map<String, Integer> calculateWordFrequencies(String text) {
        Map<String, Integer> frequencies = new HashMap<>();
        String[] words = text.toLowerCase().replaceAll("[^a-zA-Z0-9\\s]", "").split("\\s+");
        for (String word : words) {
            if (word.length() > 2 && !STOP_WORDS.contains(word)) {
                frequencies.put(word, frequencies.getOrDefault(word, 0) + 1);
            }
        }
        return frequencies;
    }

    private List<SentenceScore> scoreSentences(List<String> sentences, Map<String, Integer> wordFrequencies) {
        List<SentenceScore> scoredList = new ArrayList<>();
        int totalSentences = sentences.size();

        for (int i = 0; i < totalSentences; i++) {
            String sentence = sentences.get(i);
            String[] words = sentence.toLowerCase().replaceAll("[^a-zA-Z0-9\\s]", "").split("\\s+");
            
            double score = 0;
            int wordCount = 0;
            for (String word : words) {
                if (wordFrequencies.containsKey(word)) {
                    score += wordFrequencies.get(word);
                    wordCount++;
                }
            }

            // Length normalization to prevent favoring excessively long sentences
            if (wordCount > 0) {
                score = score / Math.sqrt(wordCount);
            }

            // Positional weighting: Lead sentences in introduction (first 20%) & concluding sentences get boost
            double positionMultiplier = 1.0;
            if (i == 0) {
                positionMultiplier = 1.4;
            } else if (i < totalSentences * 0.2) {
                positionMultiplier = 1.25;
            } else if (i >= totalSentences * 0.8) {
                positionMultiplier = 1.15;
            }

            // Numerical data boost: sentences containing specific stats/figures are often key takeaways
            if (sentence.matches(".*\\b\\d+(%|\\.\\d+|k|M|B)?\\b.*")) {
                positionMultiplier *= 1.1;
            }

            scoredList.add(new SentenceScore(i, sentence, score * positionMultiplier));
        }

        return scoredList;
    }

    private int determineTargetSentenceCount(int totalSentences, String lengthTier) {
        if (lengthTier == null) lengthTier = "MEDIUM";

        if (totalSentences <= 3) {
            switch (lengthTier.toUpperCase()) {
                case "SHORT":
                    return 1;
                case "LONG":
                    return totalSentences;
                case "MEDIUM":
                default:
                    return Math.max(2, Math.min(2, totalSentences));
            }
        }

        switch (lengthTier.toUpperCase()) {
            case "SHORT":
                return Math.max(2, (int) Math.ceil(totalSentences * 0.20));
            case "LONG":
                return Math.max(5, (int) Math.ceil(totalSentences * 0.55));
            case "MEDIUM":
            default:
                return Math.max(3, (int) Math.ceil(totalSentences * 0.35));
        }
    }

    private static class SentenceScore {
        private final int index;
        private final String sentence;
        private final double score;

        public SentenceScore(int index, String sentence, double score) {
            this.index = index;
            this.sentence = sentence;
            this.score = score;
        }

        public int getIndex() { return index; }
        public String getSentence() { return sentence; }
        public double getScore() { return score; }
    }
}
