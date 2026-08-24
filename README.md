# Document Summary Assistant

**Fresher Technical Assessment Project Submission**  
**Role**: Software Engineer (6 LPA)  
**Candidate**: B.Tech 4th Year Student  
**Project**: Document Summary Assistant  

---

## Technical Approach Write-Up (200 Words Max)

> **Approach Write-Up**:
> The Document Summary Assistant is a Java Spring Boot web application designed to extract text from PDF files and images, generate smart summaries, highlight key points, and suggest document improvements.
>
> For text extraction, Apache PDFBox is used to parse digital PDF documents, while Tess4J (Tesseract OCR) handles image text extraction for scanned files. Summary generation uses an extractive text processing algorithm in Java that calculates sentence importance based on word frequency and sentence positioning, supporting Short (~20%), Medium (~35%), and Long (~50%) summary lengths without relying on external paid APIs.
>
> Data persistence is handled using **Spring Data JPA** with an embedded **H2 SQL database**, storing uploaded document details, extracted raw text, generated summaries, key takeaways, and improvement suggestions. The frontend is built using HTML5, CSS3, and JavaScript, providing a simple drag-and-drop file upload interface, responsive layout, and history table for viewing saved summaries.

---

## Required Features Implemented

1. **Document Upload**:
   - Supports PDF files and Image files (PNG, JPG, WEBP).
   - Drag-and-drop zone and file picker interface.
2. **Text Extraction**:
   - PDF Parsing: Extracts text from PDFs using Apache PDFBox.
   - OCR (Optical Character Recognition): Extracts text from scanned image files using Tesseract OCR.
3. **Summary Generation**:
   - Automatically generates smart summaries with options for **Short**, **Medium**, and **Long** summary lengths.
   - Highlights key points and main ideas in bullet point format.
4. **Improvement Suggestions**:
   - Provides readability analysis, sentence length feedback, and structural improvement suggestions.
5. **UI / UX**:
   - Simple, intuitive interface for uploading documents and viewing generated summaries.
   - Mobile-responsive design.
6. **Database Persistence**:
   - Uses **Spring Data JPA** (`JpaRepository`) and **H2 SQL database** to save and retrieve processed document summaries.

---

## Tech Stack

- **Backend**: Java 17, Spring Boot 3.2.5, Spring Data JPA, Hibernate
- **Text Extraction & OCR**: Apache PDFBox 2.0.30, Tess4J 5.8.0
- **Database**: H2 SQL Database (In-Memory)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Build Tool**: Apache Maven

---

## How to Run the Project

1. Clone the repository and navigate to the project directory:
   ```bash
   cd document-summary-assistant
   ```

2. Run unit and integration tests:
   ```bash
   mvn clean test
   ```

3. Start the Spring Boot application:
   ```bash
   mvn spring-boot:run
   ```

4. Open in browser:
   - **Application URL**: [http://localhost:8080](http://localhost:8080)
   - **H2 Database Console**: [http://localhost:8080/h2-console](http://localhost:8080/h2-console) (JDBC URL: `jdbc:h2:mem:docdb`, Username: `sa`)

---

## REST API Endpoints

- `POST /api/documents/upload` - Upload PDF/Image, extract text, generate summary, save with Spring Data JPA.
- `POST /api/documents/summarize-text` - Summarize raw text input directly.
- `GET /api/documents` - Fetch all saved document summaries from SQL DB.
- `GET /api/documents/{id}` - Fetch details of a specific document by ID.
- `DELETE /api/documents/{id}` - Delete a document record.
