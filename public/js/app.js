/**
 * Smart Resume Screener - Recruiter Dashboard Application JS
 */

// Application State
const state = {
  currentJobId: null,
  uploadedFiles: [],
  candidates: [],
  parsedResumes: [],
  selectedCandidateId: null
};

// Preset Job Templates
const JOB_TEMPLATES = {
  fullstack: {
    title: "Senior Full Stack Engineer (React & Node.js)",
    description: `We are looking for a Senior Full Stack Engineer to lead web application development.
Key Responsibilities:
- Design and build responsive frontend web applications using React.js, TypeScript, and modern CSS.
- Architect backend REST APIs and microservices using Node.js, Express, and PostgreSQL/SQLite.
- Integrate cloud infrastructure (AWS/Docker) and CI/CD pipelines.

Required Skills:
JavaScript, TypeScript, React.js, Node.js, Express.js, REST API, PostgreSQL, SQL, Docker, AWS, Git, System Design.

Experience:
Minimum 3-5+ years of full-stack web software engineering experience.`
  },
  backend: {
    title: "Senior Backend Java Engineer",
    description: `Seeking an experienced Senior Backend Software Engineer to build robust enterprise microservices.
Key Responsibilities:
- Design scalable backend microservices using Java 17+, Spring Boot, Spring Data JPA, and Hibernate.
- Manage relational database schema designs and SQL optimization (MySQL/PostgreSQL).
- Implement unit and integration testing frameworks (JUnit, Mockito).

Required Skills:
Java, Spring Boot, Spring Data JPA, Microservices, REST API, SQL, Hibernate, MySQL, Docker, Kubernetes, Git, JUnit.

Experience:
4+ years of professional backend software development experience.`
  },
  aiml: {
    title: "AI / ML & LLM Application Engineer",
    description: `Looking for an AI / Machine Learning Engineer to build state-of-the-art LLM-powered applications.
Key Responsibilities:
- Fine-tune and evaluate Large Language Models (LLM) using Python, PyTorch, and HuggingFace.
- Implement RAG (Retrieval-Augmented Generation) pipelines, embeddings, and vector databases.
- Develop API endpoints using FastAPI/Flask to serve AI models.

Required Skills:
Python, Machine Learning, Deep Learning, PyTorch, TensorFlow, LLM, LangChain, NLP, FastAPI, Pandas, NumPy, Docker, Git.

Experience:
2-4+ years of hands-on machine learning and AI production experience.`
  }
};

// Sample Candidates for Quick Demo Setup
const SAMPLE_CANDIDATES = [
  {
    name: "Alex Rivera",
    filename: "Alex_Rivera_Resume.pdf",
    text: `ALEX RIVERA
Email: alex.rivera@email.com | Phone: (555) 234-5678 | San Francisco, CA

SUMMARY
Senior Full Stack Engineer with 6+ years of experience engineering scalable web applications. Proficient in React, Node.js, TypeScript, and AWS cloud infrastructure.

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, SQL, HTML, CSS
Frontend: React.js, Next.js, Redux, Tailwind CSS
Backend: Node.js, Express.js, REST API, GraphQL, PostgreSQL, MongoDB, Redis
DevOps & Cloud: AWS, Docker, Kubernetes, CI/CD, Git

EXPERIENCE
Senior Software Engineer | TechCorp Inc. (2021 - Present)
- Architected microservices serving 500k+ active users using Node.js and Express.
- Developed responsive UI dashboards in React and TypeScript.

Full Stack Engineer | WebDev Solutions (2018 - 2021)
- Built RESTful APIs and PostgreSQL databases for e-commerce platforms.

EDUCATION
B.S. in Computer Science | University of California, Berkeley (2014 - 2018)`
  },
  {
    name: "Sarah Chen",
    filename: "Sarah_Chen_Backend_Resume.pdf",
    text: `SARAH CHEN
Email: sarah.chen@tech.org | Phone: (555) 987-6543 | Seattle, WA

PROFILE
Backend Java Developer with 4 years of experience building resilient cloud microservices using Spring Boot and SQL.

SKILLS
Core Java, Spring Boot, Spring Data JPA, Hibernate, MySQL, PostgreSQL, REST API, Docker, JUnit, Git, Microservices.

WORK EXPERIENCE
Backend Engineer | CloudSystems Inc (2020 - Present)
- Designed high-throughput REST APIs with Java 17 and Spring Boot.
- Managed database queries and Hibernate ORM mappings for PostgreSQL.

EDUCATION
B.Tech in Computer Science & Engineering | University of Washington (2016 - 2020)`
  },
  {
    name: "David Miller",
    filename: "David_Miller_Junior_Resume.txt",
    text: `DAVID MILLER
Email: david.m@gmail.com | Phone: (555) 345-6789

OBJECTIVE
Junior Developer looking for entry-level opportunities.

SKILLS
HTML, CSS, JavaScript, Python, Git.

EDUCATION
B.A. in Graphic Design | Community College (2019 - 2023)`
  }
];

// Initialize DOM Events
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupJobTemplates();
  setupFileUpload();
  setupModalEvents();
  setupFilterEvents();

  // Load existing database candidates on launch
  fetchCandidatesLeaderboard();
  fetchParsedResumesDatabase();

  // Settings button
  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.add('active');
  });

  // Save Settings button
  document.getElementById('saveApiKeyBtn').addEventListener('click', saveApiKeySetting);

  // Quick Sample Data button
  document.getElementById('btnQuickSample').addEventListener('click', loadQuickSampleData);

  // Save Job Description button
  document.getElementById('btnSaveJob').addEventListener('click', saveJobDescription);

  // Run Screening Evaluation CTA
  document.getElementById('btnRunScreening').addEventListener('click', runScreeningEvaluation);
});

/* --- Navigation & Tabs --- */
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const tab = item.getAttribute('data-tab');
      switchTab(tab);
    });
  });

  // Switch tab links in table empty states
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('switch-tab-link')) {
      e.preventDefault();
      switchTab(e.target.getAttribute('data-tab'));
    }
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

  const navItem = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
  const pane = document.getElementById(`pane-${tabName}`);

  if (navItem) navItem.classList.add('active');
  if (pane) pane.classList.add('active');

  const titles = {
    studio: { title: "Screening Studio", sub: "Upload resumes, define job descriptions, and generate LLM match scores with justification." },
    leaderboard: { title: "Shortlist Leaderboard", sub: "Ranked candidates by LLM match score (1–10) with detailed evaluation breakdown." },
    database: { title: "Parsed Resumes Repository", sub: "Explore structured candidate data extracted from stored resumes." }
  };

  if (titles[tabName]) {
    document.getElementById('pageTitle').textContent = titles[tabName].title;
    document.getElementById('pageSubtitle').textContent = titles[tabName].sub;
  }

  if (tabName === 'leaderboard') fetchCandidatesLeaderboard();
  if (tabName === 'database') fetchParsedResumesDatabase();
}

/* --- Job Description Preset Setup --- */
function setupJobTemplates() {
  const select = document.getElementById('templateSelect');
  select.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val && JOB_TEMPLATES[val]) {
      document.getElementById('jobTitle').value = JOB_TEMPLATES[val].title;
      document.getElementById('jobDescription').value = JOB_TEMPLATES[val].description;
    }
  });
}

/* --- File Upload (Drag & Drop + File Picker) --- */
function setupFileUpload() {
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('resumeFileInput');
  const browseBtn = document.getElementById('browseFilesBtn');

  browseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  dropZone.addEventListener('click', () => fileInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleSelectedFiles(e.dataTransfer.files);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleSelectedFiles(e.target.files);
    }
  });
}

function handleSelectedFiles(files) {
  for (let file of files) {
    state.uploadedFiles.push(file);
  }
  renderUploadedFilesList();
}

function renderUploadedFilesList() {
  const container = document.getElementById('uploadedFilesContainer');
  const fileList = document.getElementById('fileList');
  const countSpan = document.getElementById('fileCount');

  if (state.uploadedFiles.length === 0) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  countSpan.textContent = state.uploadedFiles.length;
  fileList.innerHTML = '';

  state.uploadedFiles.forEach((file, index) => {
    const li = document.createElement('li');
    li.className = 'file-item';
    li.innerHTML = `
      <div class="file-name">
        <i class="fa-regular fa-file-pdf text-amber"></i>
        <span>${file.name}</span>
        <small class="text-muted">(${Math.round(file.size / 1024)} KB)</small>
      </div>
      <button class="btn btn-sm btn-secondary" onclick="removeUploadedFile(${index})">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    fileList.appendChild(li);
  });
}

window.removeUploadedFile = function(index) {
  state.uploadedFiles.splice(index, 1);
  renderUploadedFilesList();
};

/* --- API Actions --- */

// Save Job Description
async function saveJobDescription() {
  const title = document.getElementById('jobTitle').value.trim();
  const description = document.getElementById('jobDescription').value.trim();

  if (!description) {
    alert('Please enter a job description first.');
    return null;
  }

  try {
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title || 'Target Job Role', description })
    });
    const data = await res.json();
    state.currentJobId = data.id;
    return data.id;
  } catch (err) {
    console.error('Failed to save job description:', err);
    alert('Error saving job description');
    return null;
  }
}

// Primary Screening CTA Action
async function runScreeningEvaluation() {
  const btn = document.getElementById('btnRunScreening');
  const originalText = btn.innerHTML;

  try {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Parsing & Evaluating with LLM...`;

    // 1. Ensure Job Description is saved
    let jobId = state.currentJobId;
    if (!jobId) {
      jobId = await saveJobDescription();
      if (!jobId) return;
    }

    // 2. Upload files if any selected
    if (state.uploadedFiles.length > 0) {
      const formData = new FormData();
      state.uploadedFiles.forEach(file => formData.append('resumes', file));

      const uploadRes = await fetch('/api/upload-resumes', {
        method: 'POST',
        body: formData
      });
      if (!uploadRes.ok) throw new Error('File upload failed');
    }

    // 3. Trigger LLM match evaluation
    const evalRes = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId })
    });
    const evalData = await evalRes.json();

    if (evalRes.ok) {
      state.uploadedFiles = [];
      renderUploadedFilesList();
      switchTab('leaderboard');
    } else {
      alert(evalData.error || 'Evaluation failed.');
    }
  } catch (err) {
    console.error('Screening failed:', err);
    alert('Failed to evaluate resumes: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

// Fetch Candidates Leaderboard
async function fetchCandidatesLeaderboard() {
  try {
    const statusFilter = document.getElementById('filterStatus').value;
    const minScore = document.getElementById('filterMinScore').value;

    let url = `/api/candidates?minScore=${minScore}`;
    if (statusFilter) url += `&status=${encodeURIComponent(statusFilter)}`;

    const res = await fetch(url);
    const candidates = await res.json();
    state.candidates = candidates;

    renderLeaderboardTable(candidates);
    updateStatsGrid(candidates);
  } catch (err) {
    console.error('Failed to fetch leaderboard:', err);
  }
}

// Render Leaderboard Table
function renderLeaderboardTable(candidates) {
  const tbody = document.getElementById('leaderboardTbody');
  tbody.innerHTML = '';

  const evaluated = candidates.filter(c => c.evaluation);

  if (evaluated.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center empty-msg">No candidate evaluations found matching criteria. Go to <a href="#" class="switch-tab-link" data-tab="studio">Screening Studio</a> to evaluate resumes.</td>
      </tr>
    `;
    return;
  }

  evaluated.forEach((c, idx) => {
    const ev = c.evaluation;
    const rank = idx + 1;
    let rankClass = '';
    if (rank === 1) rankClass = 'top1';
    else if (rank === 2) rankClass = 'top2';
    else if (rank === 3) rankClass = 'top3';

    let scoreClass = 'score-mid';
    let badgeClass = 'badge-warning';
    if (ev.matchScore >= 7.5) {
      scoreClass = 'score-high';
      badgeClass = 'badge-success';
    } else if (ev.matchScore < 5.0) {
      scoreClass = 'score-low';
      badgeClass = 'badge-danger';
    }

    const skillsBadges = c.skills.slice(0, 4).map(s => `<span class="skill-tag">${s}</span>`).join('');

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="rank-badge ${rankClass}">#${rank}</span></td>
      <td>
        <div class="candidate-name-box">${c.candidateName}</div>
        <div class="candidate-file"><i class="fa-regular fa-file"></i> ${c.filename}</div>
      </td>
      <td>
        <span class="score-pill ${scoreClass}">
          <i class="fa-solid fa-star"></i> ${ev.matchScore} / 10
        </span>
      </td>
      <td><span class="badge ${badgeClass}">${ev.fitStatus}</span></td>
      <td>
        <small><strong>${c.yearsOfExperience} yrs exp</strong></small><br>
        ${skillsBadges}
      </td>
      <td style="max-width: 280px; font-size: 0.8rem; color: #cbd5e1;">
        ${ev.justification.substring(0, 110)}...
      </td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="openCandidateModal('${c.resumeId}')">
          <i class="fa-solid fa-eye"></i> Details
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Update Summary Statistics Cards
function updateStatsGrid(candidates) {
  const evaluated = candidates.filter(c => c.evaluation);
  const total = evaluated.length;
  const shortlisted = evaluated.filter(c => c.evaluation.fitStatus === 'Shortlisted').length;

  let totalScore = 0;
  evaluated.forEach(c => totalScore += c.evaluation.matchScore);
  const avg = total > 0 ? (totalScore / total).toFixed(1) : '0.0';

  document.getElementById('statTotalEvaluated').textContent = total;
  document.getElementById('statShortlisted').textContent = shortlisted;
  document.getElementById('statAvgScore').textContent = avg;
}

// Fetch Parsed Resumes Database
async function fetchParsedResumesDatabase() {
  try {
    const res = await fetch('/api/candidates');
    const resumes = await res.json();
    state.parsedResumes = resumes;
    renderDatabaseTable(resumes);
  } catch (err) {
    console.error('Failed to fetch resumes database:', err);
  }
}

function renderDatabaseTable(resumes) {
  const tbody = document.getElementById('databaseTbody');
  tbody.innerHTML = '';

  if (resumes.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center empty-msg">No parsed resumes stored in database yet.</td>
      </tr>
    `;
    return;
  }

  resumes.forEach(r => {
    const skillsBadges = r.skills.slice(0, 5).map(s => `<span class="skill-tag">${s}</span>`).join('');
    const eduText = r.education && r.education.length > 0 ? r.education[0] : 'N/A';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <strong>${r.candidateName}</strong><br>
        <small class="text-muted">${r.filename}</small>
      </td>
      <td>
        <small><i class="fa-solid fa-envelope"></i> ${r.email || 'N/A'}</small><br>
        <small><i class="fa-solid fa-phone"></i> ${r.phone || 'N/A'}</small>
      </td>
      <td>${skillsBadges}</td>
      <td>${r.yearsOfExperience} years</td>
      <td><small>${eduText}</small></td>
      <td><small>${new Date(r.uploadedAt).toLocaleDateString()}</small></td>
      <td>
        <button class="btn btn-sm btn-secondary" onclick="openCandidateModal('${r.resumeId}')">
          <i class="fa-solid fa-eye"></i>
        </button>
        <button class="btn btn-sm btn-secondary text-amber" onclick="deleteCandidateRecord('${r.resumeId}')">
          <i class="fa-solid fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Open Candidate Detail Modal
window.openCandidateModal = async function(resumeId) {
  try {
    const res = await fetch(`/api/candidates/${resumeId}`);
    const data = await res.json();

    document.getElementById('modalCandidateName').textContent = data.candidateName;
    document.getElementById('modalEmail').textContent = data.email || 'Not provided';
    document.getElementById('modalPhone').textContent = data.phone || 'Not provided';
    document.getElementById('modalExpYears').textContent = data.yearsOfExperience;
    document.getElementById('modalRawText').textContent = data.rawText || '';

    // Skills
    const skillsWrap = document.getElementById('modalSkillsWrap');
    skillsWrap.innerHTML = data.skills.map(s => `<span class="skill-tag">${s}</span>`).join('');

    // Education
    const eduList = document.getElementById('modalEducationList');
    eduList.innerHTML = data.education.map(e => `<li>${e}</li>`).join('');

    // Evaluation Data
    if (data.evaluations && data.evaluations.length > 0) {
      const ev = data.evaluations[0]; // Latest evaluation
      document.getElementById('modalMatchScore').textContent = ev.matchScore;
      document.getElementById('modalJobTitle').textContent = ev.jobTitle;
      document.getElementById('modalEvaluatorType').textContent = ev.evaluatorType;
      document.getElementById('modalJustification').textContent = ev.justification;

      const fitBadge = document.getElementById('modalFitBadge');
      fitBadge.textContent = ev.fitStatus;
      fitBadge.className = 'badge ' + (ev.fitStatus === 'Shortlisted' ? 'badge-success' : ev.fitStatus === 'Not Fit' ? 'badge-danger' : 'badge-warning');

      document.getElementById('modalStrengths').innerHTML = ev.keyStrengths.map(s => `<li>${s}</li>`).join('');
      document.getElementById('modalGaps').innerHTML = ev.skillGaps.map(g => `<li>${g}</li>`).join('');
    } else {
      document.getElementById('modalMatchScore').textContent = 'N/A';
      document.getElementById('modalJustification').textContent = 'No LLM evaluation run for this candidate yet.';
      document.getElementById('modalStrengths').innerHTML = '<li>Upload and evaluate candidate in Screening Studio</li>';
      document.getElementById('modalGaps').innerHTML = '';
    }

    document.getElementById('candidateModal').classList.add('active');
  } catch (err) {
    console.error('Failed to load candidate details:', err);
  }
};

// Delete candidate record
window.deleteCandidateRecord = async function(resumeId) {
  if (!confirm('Are you sure you want to delete this candidate record?')) return;
  try {
    await fetch(`/api/candidates/${resumeId}`, { method: 'DELETE' });
    fetchCandidatesLeaderboard();
    fetchParsedResumesDatabase();
  } catch (err) {
    console.error('Failed to delete candidate:', err);
  }
};

/* --- Quick Sample Data Loader --- */
async function loadQuickSampleData() {
  try {
    // 1. Fill Job Description template
    const template = JOB_TEMPLATES.fullstack;
    document.getElementById('jobTitle').value = template.title;
    document.getElementById('jobDescription').value = template.description;

    const jobId = await saveJobDescription();

    // 2. Upload sample candidates via raw text simulation
    for (const sample of SAMPLE_CANDIDATES) {
      const blob = new Blob([sample.text], { type: 'text/plain' });
      const formData = new FormData();
      formData.append('resumes', blob, sample.filename);

      await fetch('/api/upload-resumes', {
        method: 'POST',
        body: formData
      });
    }

    // 3. Trigger evaluation
    await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId })
    });

    switchTab('leaderboard');
  } catch (err) {
    console.error('Failed to load sample data:', err);
    alert('Error loading sample data.');
  }
}

/* --- Filter & Settings Events --- */
function setupFilterEvents() {
  document.getElementById('filterStatus').addEventListener('change', fetchCandidatesLeaderboard);
  const minScoreInput = document.getElementById('filterMinScore');
  minScoreInput.addEventListener('input', (e) => {
    document.getElementById('minScoreVal').textContent = parseFloat(e.target.value).toFixed(1);
    fetchCandidatesLeaderboard();
  });
}

function setupModalEvents() {
  document.getElementById('closeModalBtn').addEventListener('click', () => {
    document.getElementById('candidateModal').classList.remove('active');
  });
  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.remove('active');
  });
}

async function saveApiKeySetting() {
  const key = document.getElementById('geminiApiKeyInput').value.trim();
  try {
    const res = await fetch('/api/settings/apikey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: key })
    });
    const data = await res.json();
    document.getElementById('activeModelLabel').textContent = data.activeKey ? 'Google Gemini 1.5 API' : 'Local Semantic Engine';
    document.getElementById('settingsModal').classList.remove('active');
    alert(data.message);
  } catch (err) {
    console.error('Failed to save API key:', err);
  }
}
