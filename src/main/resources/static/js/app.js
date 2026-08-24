/**
 * DOCUMENT SUMMARY ASSISTANT - FRONTEND JAVASCRIPT
 * Handles File Drag & Drop, API Requests, Dynamic UI Rendering,
 * Summary Length Switching, and Document History.
 */

// API Base URL (Supports opening index.html via file:// or http://localhost:8080)
const API_BASE_URL = window.location.origin.startsWith('http') ? '' : 'http://localhost:8080';

// Global State
let selectedFile = null;
let currentSummaryLength = 'MEDIUM';
let currentDocumentData = null;
let activeSummaryLengthView = 'MEDIUM';

document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.remove('light-mode');
    fetchDocumentHistory();
});

// View Navigation Switcher
function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.main-tab-btn').forEach(btn => btn.classList.remove('active'));

    const targetSection = document.getElementById(viewId);
    if (targetSection) {
        targetSection.classList.remove('hidden');
        targetSection.classList.add('active');
    }

    document.querySelectorAll(`[data-view="${viewId}"]`).forEach(el => {
        el.classList.add('active');
    });

    if (viewId === 'history-view') {
        fetchDocumentHistory();
    }
}

// Summary Length Selector
function selectLength(lengthTier, context) {
    currentSummaryLength = lengthTier;
    const container = document.getElementById(`${context}-length-pills`);
    if (container) {
        container.querySelectorAll('.pill-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-length') === lengthTier);
        });
    }
}

// File Drag & Drop Handlers
function triggerFileSelect() {
    document.getElementById('file-input').click();
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('drop-zone').classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('drop-zone').classList.remove('dragover');
}

function handleFileDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    document.getElementById('drop-zone').classList.remove('dragover');

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        setFile(e.dataTransfer.files[0]);
    }
}

function handleFileSelected(e) {
    if (e.target.files && e.target.files.length > 0) {
        setFile(e.target.files[0]);
    }
}

function setFile(file) {
    const validExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.bmp'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some(ext => fileName.endsWith(ext));

    if (!isValid) {
        showToast('Please upload a PDF or image file (PNG, JPG, WEBP).', 'error');
        return;
    }

    selectedFile = file;

    // Show preview box
    document.querySelector('.drop-zone-content').classList.add('hidden');
    const previewBox = document.getElementById('file-preview-box');
    previewBox.classList.remove('hidden');

    document.getElementById('preview-filename').textContent = file.name;
    document.getElementById('preview-filesize').textContent = formatBytes(file.size);

    const icon = document.getElementById('preview-file-icon');
    if (fileName.endsWith('.pdf')) {
        icon.className = 'fa-solid fa-file-pdf preview-icon text-danger';
    } else {
        icon.className = 'fa-solid fa-file-image preview-icon text-info';
    }
}

function clearSelectedFile(e) {
    if (e) e.stopPropagation();
    selectedFile = null;
    document.getElementById('file-input').value = '';
    document.getElementById('file-preview-box').classList.add('hidden');
    document.querySelector('.drop-zone-content').classList.remove('hidden');
}

// Upload & Process Document API Request
async function processDocumentUpload() {
    if (!selectedFile) {
        showToast('Please select or drop a file first.', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('length', currentSummaryLength);

    showLoadingState(true, 'Extracting text and generating summary...');

    try {
        const response = await fetch(`${API_BASE_URL}/api/documents/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to process document.');
        }

        currentDocumentData = data;
        renderResults(data);
        showToast('Document summarized successfully!', 'success');

    } catch (err) {
        handleApiError(err);
    } finally {
        showLoadingState(false);
    }
}

// Process Raw Text Direct Input API Request
async function processRawTextSubmit() {
    const title = document.getElementById('text-doc-title').value.trim() || 'My Document Note';
    const textContent = document.getElementById('raw-text-input').value.trim();

    if (!textContent) {
        showToast('Please enter text content to summarize.', 'error');
        return;
    }

    showLoadingState(true, 'Generating summary...');

    try {
        const response = await fetch(`${API_BASE_URL}/api/documents/summarize-text`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                filename: title.endsWith('.txt') ? title : title + '.txt',
                text: textContent,
                length: currentSummaryLength
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to summarize text.');
        }

        currentDocumentData = data;
        renderResults(data);
        showToast('Text summarized successfully!', 'success');

    } catch (err) {
        handleApiError(err);
    } finally {
        showLoadingState(false);
    }
}

// Render Results Card
function renderResults(data) {
    document.getElementById('results-section').classList.remove('hidden');

    document.getElementById('res-filename').textContent = data.filename;
    document.getElementById('res-file-type').textContent = data.fileType;
    document.getElementById('res-upload-time').textContent = 'Processed at ' + new Date(data.uploadTime).toLocaleTimeString();
    
    // Count words & sentences simply
    const words = data.rawText ? data.rawText.trim().split(/\s+/).length : 0;
    const sentences = data.rawText ? data.rawText.split(/[.!?]+/).filter(s => s.trim().length > 0).length : 0;
    
    document.getElementById('res-words').textContent = words;
    document.getElementById('res-sentences').textContent = sentences;

    // Render content boxes
    activeSummaryLengthView = currentSummaryLength || 'MEDIUM';
    updateSummaryViewContent(data);

    document.getElementById('res-keypoints-content').textContent = data.keyPoints;
    document.getElementById('res-suggestions-content').textContent = data.improvementSuggestions;
    document.getElementById('res-rawtext-content').textContent = data.rawText;

    // Scroll smoothly to results
    document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });
}

function updateSummaryViewContent(data) {
    const summaryBox = document.getElementById('res-summary-content');
    if (!data) return;

    if (activeSummaryLengthView === 'SHORT') {
        summaryBox.textContent = data.summaryShort;
    } else if (activeSummaryLengthView === 'LONG') {
        summaryBox.textContent = data.summaryLong;
    } else {
        summaryBox.textContent = data.summaryMedium;
    }

    // Update sub-pills active state
    document.querySelectorAll('.sub-pill-btn').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.toUpperCase().includes(activeSummaryLengthView));
    });
}

function toggleResultSummaryLength(tier) {
    activeSummaryLengthView = tier;
    if (currentDocumentData) {
        updateSummaryViewContent(currentDocumentData);
    }
}

// Result Tab Switcher
function switchResultTab(tabId) {
    document.querySelectorAll('.result-pane').forEach(p => p.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));

    document.getElementById(tabId).classList.remove('hidden');
    
    const activeBtn = Array.from(document.querySelectorAll('.tab-btn')).find(b => b.getAttribute('onclick').includes(tabId));
    if (activeBtn) activeBtn.classList.add('active');
}

// Copy to Clipboard
function copyActiveSummary() {
    const text = document.getElementById('res-summary-content').textContent;
    copyToClipboard(text, 'Summary copied to clipboard!');
}

function copyContent(elementId) {
    const text = document.getElementById(elementId).textContent;
    copyToClipboard(text, 'Copied to clipboard!');
}

function copyToClipboard(text, successMsg) {
    navigator.clipboard.writeText(text).then(() => {
        showToast(successMsg, 'success');
    }).catch(() => {
        showToast('Failed to copy text.', 'error');
    });
}

// Saved Document History Table API & Actions
async function fetchDocumentHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/documents`);
        const documents = await response.json();

        const tbody = document.getElementById('history-tbody');
        if (!tbody) return;
        tbody.innerHTML = '';

        if (!documents || documents.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="padding: 2rem; color: var(--text-muted);">No saved document summaries yet.</td></tr>`;
            return;
        }

        documents.forEach(doc => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${doc.id}</strong></td>
                <td><i class="fa-solid ${doc.fileType === 'PDF' ? 'fa-file-pdf text-danger' : 'fa-file-lines text-info'}"></i> <strong>${escapeHtml(doc.filename)}</strong></td>
                <td><span class="file-badge">${doc.fileType}</span></td>
                <td>${formatBytes(doc.fileSize)}</td>
                <td>${new Date(doc.uploadTime).toLocaleDateString()}</td>
                <td class="text-right">
                    <button class="btn btn-sm btn-primary" onclick="viewSavedDocument(${doc.id})" title="View Summary"><i class="fa-solid fa-eye"></i> View</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteDocumentRecord(${doc.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Failed to load history:', err);
    }
}

async function viewSavedDocument(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/documents/${id}`);
        const data = await response.json();
        if (response.ok) {
            currentDocumentData = data;
            renderResults(data);
            switchView('upload-view');
        } else {
            showToast('Document not found.', 'error');
        }
    } catch (err) {
        handleApiError(err);
    }
}

async function deleteDocumentRecord(id) {
    if (!confirm('Are you sure you want to delete this summary?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/documents/${id}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Document deleted.', 'success');
            fetchDocumentHistory();
            if (currentDocumentData && currentDocumentData.id === id) {
                document.getElementById('results-section').classList.add('hidden');
                currentDocumentData = null;
            }
        } else {
            showToast('Failed to delete document.', 'error');
        }
    } catch (err) {
        handleApiError(err);
    }
}

function handleApiError(err) {
    if (err.message && err.message.includes('Failed to fetch')) {
        showToast('Server not reachable. Please make sure Spring Boot is running and open http://localhost:8080.', 'error');
    } else {
        showToast(err.message || 'An error occurred.', 'error');
    }
}

// Helpers & Utilities
function showLoadingState(show, message = 'Processing...') {
    const loadingCard = document.getElementById('loading-card');
    const loadingText = document.getElementById('loading-status-text');
    if (loadingCard) {
        if (show) {
            if (loadingText) loadingText.textContent = message;
            loadingCard.classList.remove('hidden');
            document.getElementById('results-section').classList.add('hidden');
        } else {
            loadingCard.classList.add('hidden');
        }
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'fa-check-circle text-success' : 'fa-circle-exclamation text-danger';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 4000);
}

function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
