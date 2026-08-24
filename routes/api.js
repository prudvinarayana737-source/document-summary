import express from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { run, query, get } from '../database.js';
import { parseResumeData } from '../services/resumeParser.js';
import { evaluateResumeMatch } from '../services/llmService.js';

const router = express.Router();

// Memory storage for multer file upload
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

/**
 * 1. Create or Save a Job Description
 */
router.post('/jobs', async (req, res) => {
  try {
    const { title, department, description, requiredSkills, experienceLevel } = req.body;
    if (!description) {
      return res.status(400).json({ error: 'Job description text is required' });
    }

    const id = uuidv4();
    const skillsJson = JSON.stringify(requiredSkills || []);
    
    await run(
      `INSERT INTO job_descriptions (id, title, department, description, required_skills, experience_level)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, title || 'Software Engineer', department || 'Engineering', description, skillsJson, experienceLevel || 'Mid-Senior']
    );

    const createdJob = await get(`SELECT * FROM job_descriptions WHERE id = ?`, [id]);
    res.status(201).json(createdJob);
  } catch (err) {
    console.error('Error creating job description:', err);
    res.status(500).json({ error: 'Failed to save job description' });
  }
});

/**
 * 2. Get All Job Descriptions
 */
router.get('/jobs', async (req, res) => {
  try {
    const jobs = await query(`SELECT * FROM job_descriptions ORDER BY created_at DESC`);
    res.json(jobs);
  } catch (err) {
    console.error('Error fetching jobs:', err);
    res.status(500).json({ error: 'Failed to fetch job descriptions' });
  }
});

/**
 * 3. Upload & Parse Resumes (PDF / TXT)
 */
router.post('/upload-resumes', upload.array('resumes', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No resume files were uploaded.' });
    }

    const parsedResumes = [];

    for (const file of req.files) {
      const parsedData = await parseResumeData(file.buffer, file.mimetype, file.originalname);
      const resumeId = uuidv4();

      await run(
        `INSERT INTO resumes (id, filename, candidate_name, email, phone, skills, experience, education, years_of_experience, raw_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          resumeId,
          file.originalname,
          parsedData.candidateName,
          parsedData.email,
          parsedData.phone,
          JSON.stringify(parsedData.skills),
          JSON.stringify(parsedData.experience || []),
          JSON.stringify(parsedData.education),
          parsedData.yearsOfExperience,
          parsedData.rawText
        ]
      );

      parsedResumes.push({
        id: resumeId,
        filename: file.originalname,
        ...parsedData
      });
    }

    res.status(201).json({
      message: `Successfully uploaded and parsed ${parsedResumes.length} resume(s)`,
      resumes: parsedResumes
    });
  } catch (err) {
    console.error('Error uploading resumes:', err);
    res.status(500).json({ error: 'Failed to parse and store uploaded resumes.' });
  }
});

/**
 * 4. Evaluate Candidates against a Job Description using LLM / Semantic Matcher
 */
router.post('/evaluate', async (req, res) => {
  try {
    const { jobId, resumeIds } = req.body;

    if (!jobId) {
      return res.status(400).json({ error: 'jobId is required for evaluation' });
    }

    const job = await get(`SELECT * FROM job_descriptions WHERE id = ?`, [jobId]);
    if (!job) {
      return res.status(404).json({ error: 'Job description not found' });
    }

    let targetResumes = [];
    if (resumeIds && resumeIds.length > 0) {
      const placeholders = resumeIds.map(() => '?').join(',');
      targetResumes = await query(`SELECT * FROM resumes WHERE id IN (${placeholders})`, resumeIds);
    } else {
      // Evaluate all available stored resumes
      targetResumes = await query(`SELECT * FROM resumes ORDER BY created_at DESC`);
    }

    if (targetResumes.length === 0) {
      return res.status(400).json({ error: 'No resumes available for evaluation. Please upload resumes first.' });
    }

    const evaluationResults = [];

    for (const resumeRow of targetResumes) {
      const candidateProfile = {
        candidateName: resumeRow.candidate_name,
        email: resumeRow.email,
        phone: resumeRow.phone,
        skills: JSON.parse(resumeRow.skills || '[]'),
        yearsOfExperience: resumeRow.years_of_experience,
        education: JSON.parse(resumeRow.education || '[]'),
        rawText: resumeRow.raw_text
      };

      const evalData = await evaluateResumeMatch(job, candidateProfile);
      const evalId = uuidv4();

      // Check if previous evaluation exists for this job & resume
      const existingEval = await get(`SELECT id FROM evaluations WHERE resume_id = ? AND job_id = ?`, [resumeRow.id, job.id]);

      if (existingEval) {
        await run(
          `UPDATE evaluations 
           SET match_score = ?, fit_status = ?, justification = ?, key_strengths = ?, skill_gaps = ?, evaluator_type = ?
           WHERE id = ?`,
          [
            evalData.matchScore,
            evalData.fitStatus,
            evalData.justification,
            JSON.stringify(evalData.keyStrengths),
            JSON.stringify(evalData.skillGaps),
            evalData.evaluatorType,
            existingEval.id
          ]
        );
      } else {
        await run(
          `INSERT INTO evaluations (id, resume_id, job_id, match_score, fit_status, justification, key_strengths, skill_gaps, evaluator_type)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evalId,
            resumeRow.id,
            job.id,
            evalData.matchScore,
            evalData.fitStatus,
            evalData.justification,
            JSON.stringify(evalData.keyStrengths),
            JSON.stringify(evalData.skillGaps),
            evalData.evaluatorType
          ]
        );
      }

      evaluationResults.push({
        resumeId: resumeRow.id,
        candidateName: resumeRow.candidate_name,
        filename: resumeRow.filename,
        skills: candidateProfile.skills,
        yearsOfExperience: candidateProfile.yearsOfExperience,
        ...evalData
      });
    }

    // Sort candidates by matchScore descending
    evaluationResults.sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      jobId: job.id,
      jobTitle: job.title,
      totalEvaluated: evaluationResults.length,
      candidates: evaluationResults
    });
  } catch (err) {
    console.error('Error evaluating resumes:', err);
    res.status(500).json({ error: 'Failed to compute candidate evaluations' });
  }
});

/**
 * 5. Get Candidates Leaderboard (Filtered by Job ID or Minimum Score)
 */
router.get('/candidates', async (req, res) => {
  try {
    const { jobId, minScore, status } = req.query;

    let sql = `
      SELECT 
        r.id as resume_id,
        r.filename,
        r.candidate_name,
        r.email,
        r.phone,
        r.skills,
        r.education,
        r.years_of_experience,
        r.created_at as uploaded_at,
        e.id as evaluation_id,
        e.job_id,
        e.match_score,
        e.fit_status,
        e.justification,
        e.key_strengths,
        e.skill_gaps,
        e.evaluator_type,
        j.title as job_title
      FROM resumes r
      LEFT JOIN evaluations e ON r.id = e.resume_id
      LEFT JOIN job_descriptions j ON e.job_id = j.id
      WHERE 1=1
    `;

    const params = [];

    if (jobId) {
      sql += ` AND e.job_id = ?`;
      params.push(jobId);
    }
    if (minScore) {
      sql += ` AND e.match_score >= ?`;
      params.push(parseFloat(minScore));
    }
    if (status) {
      sql += ` AND e.fit_status = ?`;
      params.push(status);
    }

    sql += ` ORDER BY e.match_score DESC NULLS LAST, r.created_at DESC`;

    const rows = await query(sql, params);

    const candidates = rows.map(r => ({
      resumeId: r.resume_id,
      filename: r.filename,
      candidateName: r.candidate_name,
      email: r.email,
      phone: r.phone,
      skills: JSON.parse(r.skills || '[]'),
      education: JSON.parse(r.education || '[]'),
      yearsOfExperience: r.years_of_experience,
      uploadedAt: r.uploaded_at,
      evaluation: r.match_score ? {
        evaluationId: r.evaluation_id,
        jobId: r.job_id,
        jobTitle: r.job_title,
        matchScore: r.match_score,
        fitStatus: r.fit_status,
        justification: r.justification,
        keyStrengths: JSON.parse(r.key_strengths || '[]'),
        skillGaps: JSON.parse(r.skill_gaps || '[]'),
        evaluatorType: r.evaluator_type
      } : null
    }));

    res.json(candidates);
  } catch (err) {
    console.error('Error getting candidates:', err);
    res.status(500).json({ error: 'Failed to fetch candidate records' });
  }
});

/**
 * 6. Get Single Candidate Details
 */
router.get('/candidates/:id', async (req, res) => {
  try {
    const resume = await get(`SELECT * FROM resumes WHERE id = ?`, [req.params.id]);
    if (!resume) {
      return res.status(404).json({ error: 'Candidate resume not found' });
    }

    const evaluations = await query(`
      SELECT e.*, j.title as job_title 
      FROM evaluations e
      JOIN job_descriptions j ON e.job_id = j.id
      WHERE e.resume_id = ?
    `, [req.params.id]);

    res.json({
      id: resume.id,
      filename: resume.filename,
      candidateName: resume.candidate_name,
      email: resume.email,
      phone: resume.phone,
      skills: JSON.parse(resume.skills || '[]'),
      experience: JSON.parse(resume.experience || '[]'),
      education: JSON.parse(resume.education || '[]'),
      yearsOfExperience: resume.years_of_experience,
      rawText: resume.raw_text,
      evaluations: evaluations.map(e => ({
        id: e.id,
        jobId: e.job_id,
        jobTitle: e.job_title,
        matchScore: e.match_score,
        fitStatus: e.fit_status,
        justification: e.justification,
        keyStrengths: JSON.parse(e.key_strengths || '[]'),
        skillGaps: JSON.parse(e.skill_gaps || '[]'),
        evaluatorType: e.evaluator_type,
        createdAt: e.created_at
      }))
    });
  } catch (err) {
    console.error('Error fetching candidate detail:', err);
    res.status(500).json({ error: 'Failed to fetch candidate detail' });
  }
});

/**
 * 7. Delete Candidate Record
 */
router.delete('/candidates/:id', async (req, res) => {
  try {
    await run(`DELETE FROM resumes WHERE id = ?`, [req.params.id]);
    res.json({ message: 'Candidate record deleted successfully' });
  } catch (err) {
    console.error('Error deleting candidate:', err);
    res.status(500).json({ error: 'Failed to delete candidate' });
  }
});

/**
 * 8. Dynamic API Key update
 */
router.post('/settings/apikey', (req, res) => {
  const { apiKey } = req.body;
  if (apiKey) {
    process.env.GEMINI_API_KEY = apiKey;
    res.json({ message: 'Gemini API key updated successfully for current session.', activeKey: true });
  } else {
    process.env.GEMINI_API_KEY = '';
    res.json({ message: 'API key cleared. System switched to Local Semantic Evaluator.', activeKey: false });
  }
});

export default router;
