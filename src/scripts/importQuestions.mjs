// scripts/importQuestions.mjs
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// 1. Set your project URL and SERVICE ROLE key (from Supabase Dashboard > Settings > API)
const SUPABASE_URL = "https://sdtacblaxhwrbiuuwycs.supabase.co";
const SUPABASE_SERVICE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkdGFjYmxheGh3cmJpdXV3eWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MTgyMDc5OSwiZXhwIjoyMTA3Mzk2Nzk5fQ.Y48-vLieWh-HDl8KWhBCE9h9wXVOZUZyifkQb9h9EJA";

if (!SUPABASE_SERVICE_KEY || SUPABASE_SERVICE_KEY.includes('<YOUR')) {
  console.error('Please provide a valid SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function run() {
  const args = process.argv.slice(2);
  const subjectCode = args[0]; // e.g. CS_12, PHY_12, COMM_12
  const filePath = args[1];    // e.g. ./data/comm_predicted_2027.json

  if (!subjectCode || !filePath) {
    console.log('Usage: node scripts/importQuestions.mjs <SUBJECT_CODE> <PATH_TO_JSON>');
    console.log('Example: node scripts/importQuestions.mjs COMM_12 ./data/comm_predicted_2027.json');
    process.exit(1);
  }

  // Find the subject id
  const { data: subject, error: subErr } = await supabase
    .from('subjects')
    .select('id, name_en')
    .eq('code', subjectCode)
    .single();

  if (subErr || !subject) {
    console.error(`Subject code "${subjectCode}" not found in database:`, subErr?.message);
    process.exit(1);
  }

  console.log(`Found Subject: ${subject.name_en} (${subject.id})`);

  // Read the JSON file
  const resolvedPath = path.resolve(filePath);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`File not found: ${resolvedPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(resolvedPath, 'utf-8');
  let questions = [];
  try {
    questions = JSON.parse(raw);
  } catch (err) {
    console.error('Invalid JSON file format:', err.message);
    process.exit(1);
  }

  // Format payload (supports TEXTBOOK, PYQ, and PREDICTED JSONs)
  const formatted = questions.map((q) => ({
    subject_id: subject.id,
    chapter_no: q.chapter_no || 1,
    chapter_name: q.chapter_name || 'General',
    source_type: q.source_type || 'TEXTBOOK',
    exam_year: q.exam_year || null,
    pattern_note: q.pattern_note || null,
    question_text_en: q.question_text_en,
    question_text_ta: q.question_text_ta || null,
    options: q.options,
    correct_option: q.correct_option,
    explanation_en: q.explanation_en || null,
    explanation_ta: q.explanation_ta || null,
    difficulty: q.difficulty || 'medium',
    is_active: true
  }));

  const { data, error } = await supabase.from('questions').insert(formatted).select('id');

  if (error) {
    console.error('Failed to insert questions:', error.message);
  } else {
    console.log(`Successfully imported ${data.length} questions (${formatted[0]?.source_type || 'TEXTBOOK'}) for ${subjectCode}!`);
  }
}

run();