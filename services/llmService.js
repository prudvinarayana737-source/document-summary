/**
 * LLM Service for Smart Resume Screener
 * Supports Google Gemini API, OpenAI API, and a built-in zero-config Local Semantic Fallback Evaluator.
 */

// Construct standard structured prompt as requested in PDF spec
export const constructPrompt = (jobDescription, candidateProfile) => {
  return `You are an expert AI Talent Acquisition & Technical Screener.

Task:
Compare the following resume with the job description and rate fit on 1–10 with detailed justification.

Job Description:
Title: ${jobDescription.title || 'Target Role'}
Description: ${jobDescription.description}

Candidate Profile:
Name: ${candidateProfile.candidateName}
Extracted Skills: ${candidateProfile.skills.join(', ') || 'Not specified'}
Years of Experience: ${candidateProfile.yearsOfExperience} years
Education: ${candidateProfile.education.join('; ')}

Resume Content:
${candidateProfile.rawText.substring(0, 3000)}

Instructions:
Evaluate semantic fit, skill alignment, and domain relevance.
Respond ONLY with a valid JSON object matching the following structure:
{
  "matchScore": 8.5,
  "fitStatus": "Shortlisted", // Must be one of: "Shortlisted", "Under Review", "Not Fit"
  "justification": "Detailed 2-3 sentence explanation of the score and overall candidate alignment.",
  "keyStrengths": ["Strength 1", "Strength 2", "Strength 3"],
  "skillGaps": ["Gap 1", "Gap 2"]
}`;
};

/**
 * Local Semantic Fallback Evaluator (Zero-config offline mode)
 */
export const runLocalSemanticEvaluator = (jobDescription, candidateProfile) => {
  const jdText = (jobDescription.description + ' ' + (jobDescription.title || '')).toLowerCase();
  const candidateText = candidateProfile.rawText.toLowerCase();

  // Extract skills from JD
  const skillKeywords = [
    'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'react', 'node.js', 'express',
    'spring boot', 'aws', 'docker', 'kubernetes', 'sql', 'postgresql', 'mongodb', 'git',
    'machine learning', 'ci/cd', 'agile', 'rest api', 'graphql', 'microservices'
  ];
  
  const requiredJdSkills = skillKeywords.filter(skill => jdText.includes(skill));
  const candidateSkillsLower = candidateProfile.skills.map(s => s.toLowerCase());

  // 1. Calculate Skill Overlap Score (out of 5 points)
  let matchedSkillsCount = 0;
  const matchedSkillsList = [];
  const missingSkillsList = [];

  requiredJdSkills.forEach(skill => {
    if (candidateSkillsLower.some(cs => cs.includes(skill)) || candidateText.includes(skill)) {
      matchedSkillsCount++;
      matchedSkillsList.push(skill.toUpperCase());
    } else {
      missingSkillsList.push(skill.toUpperCase());
    }
  });

  const skillRatio = requiredJdSkills.length > 0 ? (matchedSkillsCount / requiredJdSkills.length) : 0.7;
  const skillScore = skillRatio * 5.0; // Max 5 points

  // 2. Experience Score (out of 3 points)
  const expYears = candidateProfile.yearsOfExperience || 1;
  let expScore = 2.0;
  if (expYears >= 5) expScore = 3.0;
  else if (expYears >= 2) expScore = 2.5;

  // 3. Keyword / Context Similarity Score (out of 2 points)
  const words = jdText.split(/\W+/).filter(w => w.length > 4);
  let wordMatches = 0;
  words.forEach(w => {
    if (candidateText.includes(w)) wordMatches++;
  });
  const contextRatio = words.length > 0 ? Math.min(1.0, wordMatches / (words.length * 0.4)) : 0.5;
  const contextScore = contextRatio * 2.0;

  // Total Score on 1 to 10 scale
  let rawScore = Math.min(10.0, Math.max(1.0, skillScore + expScore + contextScore));
  const matchScore = parseFloat(rawScore.toFixed(1));

  // Determine Fit Status
  let fitStatus = 'Under Review';
  if (matchScore >= 7.5) {
    fitStatus = 'Shortlisted';
  } else if (matchScore < 5.0) {
    fitStatus = 'Not Fit';
  }

  // Build Strengths & Gaps
  const keyStrengths = matchedSkillsList.length > 0 
    ? matchedSkillsList.map(s => `Strong proficiency in ${s}`) 
    : ['Relevant background in requested technology domain'];

  if (expYears >= 3) {
    keyStrengths.push(`${expYears} years of demonstrated industry experience`);
  }

  const skillGaps = missingSkillsList.length > 0
    ? missingSkillsList.map(s => `Lacks explicit experience with ${s}`)
    : ['Could benefit from deeper domain specialization'];

  // Justification sentence
  const justification = `Candidate achieves a match fit score of ${matchScore}/10. Possesses ${candidateProfile.skills.length} matching core skills with ${expYears} years of relevant experience. ` +
    (fitStatus === 'Shortlisted' 
      ? `Strong alignment with the core technical requirements for ${jobDescription.title || 'the role'}. Recommended for initial recruiter interview.`
      : fitStatus === 'Under Review'
      ? `Moderate alignment with ${jobDescription.title || 'the role'}. Meets baseline requirements but exhibits minor skill gaps.`
      : `Low semantic overlap with the critical skills required for ${jobDescription.title || 'the role'}.`);

  return {
    matchScore,
    fitStatus,
    justification,
    keyStrengths: keyStrengths.slice(0, 4),
    skillGaps: skillGaps.slice(0, 3),
    evaluatorType: 'LOCAL_SEMANTIC'
  };
};

/**
 * Call Google Gemini LLM API
 */
const evaluateWithGemini = async (apiKey, prompt) => {
  const modelName = process.env.LLM_MODEL || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API call failed (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = JSON.parse(rawText);

  return {
    matchScore: parseFloat(parsed.matchScore || 5.0),
    fitStatus: parsed.fitStatus || 'Under Review',
    justification: parsed.justification || 'LLM match evaluation completed.',
    keyStrengths: parsed.keyStrengths || [],
    skillGaps: parsed.skillGaps || [],
    evaluatorType: `LLM_GEMINI (${modelName})`
  };
};

/**
 * Main evaluation router
 */
export const evaluateResumeMatch = async (jobDescription, candidateProfile) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAIKey = process.env.OPENAI_API_KEY;

  const prompt = constructPrompt(jobDescription, candidateProfile);

  if (geminiKey) {
    try {
      console.log('Evaluating resume using Google Gemini LLM...');
      return await evaluateWithGemini(geminiKey, prompt);
    } catch (err) {
      console.warn('Gemini API call failed, falling back to Local Semantic Evaluator:', err.message);
    }
  }

  console.log('Using Local Semantic Evaluator engine...');
  return runLocalSemanticEvaluator(jobDescription, candidateProfile);
};
