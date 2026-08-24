package com.documentsummary.repository;

import com.documentsummary.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA Repository interface for Document entity.
 * Provides out-of-the-box CRUD methods (save, findAll, findById, deleteById).
 */
@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {

    /**
     * Find all documents ordered by upload time descending.
     */
    List<Document> findAllByOrderByUploadTimeDesc();
}
