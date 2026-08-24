import pdfParse from 'pdf-parse';

// Dictionary of standard tech & professional skills for taxonomy extraction
const SKILL_TAXONOMY = [
  // Programming Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Golang', 'Rust', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'SQL', 'HTML', 'CSS', 'Bash', 'Shell',
  // Web & Frameworks
  'React', 'React.js', 'Next.js', 'Vue', 'Vue.js', 'Angular', 'Node.js', 'Express', 'Express.js', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'Spring', 'ASP.NET', 'Laravel', 'Tailwind CSS', 'Bootstrap',
  // Databases & Storage
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite', 'Oracle', 'Cassandra', 'DynamoDB', 'Elasticsearch', 'Firebase', 'Prisma', 'Hibernate',
  // Cloud & DevOps
  'AWS', 'Amazon Web Services', 'Azure', 'GCP', 'Google Cloud', 'Docker', 'Kubernetes', 'CI/CD', 'Jenkins', 'GitHub Actions', 'Terraform', 'Ansible', 'Nginx', 'Linux',
  // Data Science & AI / ML
  'Machine Learning', 'Deep Learning', 'Artificial Intelligence', 'TensorFlow', 'PyTorch', 'Scikit-Learn', 'Pandas', 'NumPy', 'OpenCV', 'NLP', 'Natural Language Processing', 'LLM', 'LangChain', 'Data Analysis',
  // Tools & Methodologies
  'Git', 'GitHub', 'GitLab', 'Jira', 'Agile', 'Scrum', 'REST API', 'GraphQL', 'Microservices', 'System Design', 'Unit Testing', 'Jest', 'JUnit', 'Webpack', 'Vite'
];

/**
 * Extract raw text from file buffer based on mimetype or filename.
 */
export const extractTextFromFile = async (fileBuffer, mimeType, originalName) => {
  if (mimeType === 'application/pdf' || originalName.toLowerCase().endsWith('.pdf')) {
    try {
      const parsed = await pdfParse(fileBuffer);
      return parsed.text || '';
    } catch (err) {
      console.error('Error parsing PDF file:', err);
      return fileBuffer.toString('utf-8');
    }
  } else {
    return fileBuffer.toString('utf-8');
  }
};

/**
 * Extract candidate name using clean heuristics from top lines or filename
 */
const extractName = (text, filename) => {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const line = lines[i];
    // Ignore headers like RESUME, CURRICULUM VITAE, Contact Info
    if (/resume|curriculum|cv|contact|email|phone|profile|summary|address/i.test(line)) continue;
    // Check if line looks like a person's name (2 to 4 capitalized words, no numbers/symbols)
    if (/^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/.test(line)) {
      return line;
    }
  }
  
  // Fallback to filename without extension
  if (filename) {
    const cleanFilename = filename.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
    return cleanFilename.replace(/\b\w/g, c => c.toUpperCase());
  }
  
  return 'Unknown Candidate';
};

/**
 * Extract Email Address
 */
const extractEmail = (text) => {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : '';
};

/**
 * Extract Phone Number
 */
const extractPhone = (text) => {
  const match = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  return match ? match[0] : '';
};

/**
 * Extract Skills matching taxonomy & keywords
 */
const extractSkills = (text) => {
  const textUpper = text.toUpperCase();
  const matchedSkills = new Set();

  SKILL_TAXONOMY.forEach(skill => {
    // Regex boundary check for clean word matching
    const escaped = skill.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(text)) {
      matchedSkills.add(skill);
    }
  });

  return Array.from(matchedSkills);
};

/**
 * Estimate Total Years of Experience
 */
const extractYearsOfExperience = (text) => {
  // Check explicit mention like "5+ years of experience" or "3 years experience"
  const expMatch = text.match(/(\d+)\+?\s*years?\s*(?:of)?\s*experience/i);
  if (expMatch) {
    return parseFloat(expMatch[1]);
  }

  // Look for date ranges (e.g. 2018 - 2022, 2020 - Present)
  const dateRanges = [...text.matchAll(/\b(20\d{2}|19\d{2})\s*[-–—to]+\s*(20\d{2}|Present|Current)\b/gi)];
  let totalYears = 0;
  const currentYear = new Date().getFullYear();

  dateRanges.forEach(match => {
    const startYear = parseInt(match[1]);
    const endYear = /present|current/i.test(match[2]) ? currentYear : parseInt(match[2]);
    if (endYear >= startYear && (endYear - startYear) < 40) {
      totalYears += (endYear - startYear);
    }
  });

  return totalYears > 0 ? totalYears : 1.5; // Default sensible fallback
};

/**
 * Extract Education details
 */
const extractEducation = (text) => {
  const eduKeywords = [
    'Bachelor', 'B.Tech', 'B.E.', 'B.S.', 'B.Sc', 'Master', 'M.Tech', 'M.S.', 'M.Sc', 'Ph.D.',
    'Computer Science', 'Information Technology', 'Software Engineering', 'University', 'College', 'Institute'
  ];
  
  const lines = text.split('\n');
  const foundEdu = [];
  
  lines.forEach(line => {
    if (eduKeywords.some(kw => line.toLowerCase().includes(kw.toLowerCase())) && line.length < 150) {
      foundEdu.push(line.trim());
    }
  });

  return foundEdu.length > 0 ? foundEdu.slice(0, 3) : ['Degree / Education listed in resume'];
};

/**
 * Main parser function to return structured candidate data
 */
export const parseResumeData = async (fileBuffer, mimeType, filename) => {
  const rawText = await extractTextFromFile(fileBuffer, mimeType, filename);
  
  const candidateName = extractName(rawText, filename);
  const email = extractEmail(rawText);
  const phone = extractPhone(rawText);
  const skills = extractSkills(rawText);
  const yearsOfExperience = extractYearsOfExperience(rawText);
  const education = extractEducation(rawText);

  return {
    candidateName,
    email,
    phone,
    skills,
    yearsOfExperience,
    education,
    rawText
  };
};
