import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDB } from './database.js';
import apiRouter from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Mount API Routes
app.use('/api', apiRouter);

// Fallback index.html for SPA single-page routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Initialize DB and start server
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`  Smart Resume Screener Backend Operational`);
    console.log(`  Dashboard URL: http://localhost:${PORT}`);
    console.log(`  API Base URL:  http://localhost:${PORT}/api`);
    console.log(`  LLM Engine:    ${process.env.GEMINI_API_KEY ? 'Google Gemini API' : 'Local Semantic Evaluator'}`);
    console.log(`=================================================`);
  });
}).catch(err => {
  console.error('Failed to initialize application database:', err);
});
