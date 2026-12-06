import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../data');
const OUTPUT_HTML = path.resolve(__dirname, '../../booklet_content.html');

const CHAPTER_COUNT = 15; // Set to 12 for Maths, or 28 for Commerce

/**
 * Enhanced Math & Notation Formatter:
 * 1. Converts superscripts, subscripts, roots, Greek letters, and integrals
 * 2. Cleans up common raw LaTeX tags
 */
function formatMathNotation(str) {
  if (!str || typeof str !== 'string') return '';

  let res = str;

  // 1. Greek letters & common math symbols
  res = res
    .replace(/\\lambda/g, 'λ')
    .replace(/\\mu/g, 'μ')
    .replace(/\\sigma/g, 'σ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\theta/g, 'θ')
    .replace(/\\pi/g, 'π')
    .replace(/\\infty/g, '∞')
    .replace(/\\int/g, '∫')
    .replace(/\\propto/g, '∝')
    .replace(/\\le|\\leq/g, '≤')
    .replace(/\\ge|\\geq/g, '≥')
    .replace(/\\ne|\\neq/g, '≠')
    .replace(/\\pm/g, '±')
    .replace(/\\times/g, '×')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\sqrt/g, '√');

  // 2. Integrals with limits: \int_0^\infty or ∫_a^b
  res = res.replace(/∫_\{?([^\^}\s]+)\}?\^\{?([^}\s]+)\}?/g, '∫<sub>$1</sub><sup>$2</sup> ');

  // 3. Superscripts: ^{...}, ^(...), ^x, or ^2
  res = res
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^([0-9a-zA-Z+-]+)/g, '<sup>$1</sup>');

  // 4. Subscripts: _{...}, _(...), or _x
  res = res
    .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
    .replace(/_\(([^)]+)\)/g, '<sub>$1</sub>')
    .replace(/_([0-9a-zA-Z+-]+)/g, '<sub>$1</sub>');

  // 5. Clean standalone dollar math delimiters if any left
  res = res.replace(/\$/g, '');

  return res;
}

/**
 * Splits multi-step derivations (separated by =>, ⇒, or \implies)
 * into nicely indented, structured lines.
 */
function formatExplanationSteps(text) {
  if (!text) return '';

  // Clean math symbols first
  const formatted = formatMathNotation(text);

  // Check if text has multiple sequential steps separated by ⇒, =>, or \implies
  const arrowRegex = /\s*(?:⇒|=>|\\implies)\s*/g;

  if (arrowRegex.test(formatted)) {
    const parts = formatted.split(arrowRegex);
    if (parts.length > 1) {
      // First part is the starting premise, subsequent parts are indented steps
      let html = `<div class="step-premise">${parts[0].trim()}</div>`;
      html += `<div class="steps-flow">`;
      for (let i = 1; i < parts.length; i++) {
        if (parts[i].trim()) {
          html += `<div class="step-line"><span class="step-arrow">↳</span> ${parts[i].trim()}</div>`;
        }
      }
      html += `</div>`;
      return html;
    }
  }

  // If no arrows, return normal formatted text
  return formatted;
}

function loadChapters() {
  const chapters = [];
  for (let i = 1; i <= CHAPTER_COUNT; i++) {
    const filePath = path.join(DATA_DIR, `chem_unit${i}.json`);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const data = JSON.parse(raw);
      chapters.push({ unitNo: i, questions: data });
    } else {
      console.warn(`[WARN] File not found: chem_unit${i}.json (skipping)`);
    }
  }
  return chapters;
}

function generateHTML(chapters) {
  let chaptersHTML = '';

  for (const chapter of chapters) {
    const questions = chapter.questions;
    if (!questions || questions.length === 0) continue;

    const chapterNameEn = questions[0].chapter_name || `Unit ${chapter.unitNo}`;

    chaptersHTML += `
    <div class="chapter-container">
      <div class="chapter-header">
        <span class="chapter-tag">UNIT ${chapter.unitNo}</span>
        <h2 class="chapter-title">${chapterNameEn}</h2>
      </div>

      <!-- 2-Column Questions Section -->
      <div class="questions-grid">
        ${questions
          .map((q, idx) => {
            const qNo = idx + 1;
            return `
            <div class="question-card">
              <div class="q-header">
                <span class="q-num">${qNo}.</span>
                <div class="q-text">
                  <div class="en">${formatMathNotation(q.question_text_en)}</div>
                  <div class="ta">${formatMathNotation(q.question_text_ta || '')}</div>
                </div>
              </div>
              <div class="options-grid">
                ${q.options
                  .map(
                    (opt) => `
                  <div class="option-item">
                    <span class="opt-key">[${opt.key}]</span>
                    <span class="opt-val">${formatMathNotation(opt.text)}</span>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>`;
          })
          .join('')}
      </div>

      <!-- Answers & Explanations Key -->
      <div class="answers-wrapper">
        <div class="answers-title">Answers & Step-by-Step Rationales (விடைகளும் படிமுறை விளக்கங்களும்) - Unit ${chapter.unitNo}</div>
        <div class="answers-grid">
          ${questions
            .map(
              (q, idx) => `
            <div class="answer-row">
              <span class="ans-badge">Q${idx + 1}: [${q.correct_option}]</span>
              <div class="ans-exp">
                <div class="ans-en">
                  <span class="ans-label">Ans:</span>
                  ${formatExplanationSteps(q.explanation_en || '')}
                </div>
                ${
                  q.explanation_ta
                    ? `<div class="ans-ta">
                         <span class="ans-label">விளக்கம்:</span>
                         ${formatExplanationSteps(q.explanation_ta)}
                       </div>`
                    : ''
                }
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
    <div class="page-break"></div>
    `;
  }

  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <title>Class 12 Chemistry - Question Bank & Solution Guide</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 16mm 14mm 18mm 14mm;
      @top-left {
        content: "Class 12 Chemistry (வேதியியல்) • Question Bank";
        font-family: 'Inter', sans-serif;
        font-size: 8pt;
        color: #64748B;
      }
      @top-right {
        content: "Brilliant College of Arts & Science";
        font-family: 'Inter', sans-serif;
        font-size: 8pt;
        font-weight: 600;
        color: #0F2537;
      }
      @bottom-center {
        content: "Free Class 12 Mock Test Portal • Helpline: 8489030407 • Page " counter(page);
        font-family: 'Inter', sans-serif;
        font-size: 8pt;
        color: #64748B;
      }
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: 'Inter', 'Noto Sans Tamil', sans-serif;
      margin: 0;
      padding: 0;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 8.5pt;
      line-height: 1.35;
    }

    sup {
      font-size: 78%;
      line-height: 0;
      position: relative;
      vertical-align: baseline;
      top: -0.45em;
    }

    sub {
      font-size: 78%;
      line-height: 0;
      position: relative;
      vertical-align: baseline;
      bottom: -0.25em;
    }

    .chapter-container {
      margin-bottom: 12px;
    }

    .chapter-header {
      background: #0F2537;
      color: #FFFFFF;
      padding: 8px 14px;
      border-radius: 4px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .chapter-tag {
      background: #F2A900;
      color: #0F2537;
      font-weight: 800;
      font-size: 8pt;
      padding: 3px 8px;
      border-radius: 3px;
      letter-spacing: 0.5px;
    }

    .chapter-title {
      margin: 0;
      font-size: 11pt;
      font-weight: 700;
      letter-spacing: 0.2px;
    }

    /* 2-Column Questions Section */
    .questions-grid {
      column-count: 2;
      column-gap: 16px;
      column-rule: 1px solid #E2E8F0;
    }

    .question-card {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px dashed #E2E8F0;
    }

    .q-header {
      display: flex;
      gap: 6px;
      margin-bottom: 4px;
    }

    .q-num {
      font-weight: 700;
      color: #0F2537;
      font-size: 9pt;
      min-width: 18px;
    }

    .q-text .en {
      font-weight: 600;
      color: #0F172A;
      margin-bottom: 2px;
    }

    .q-text .ta {
      font-family: 'Noto Sans Tamil', sans-serif;
      color: #334155;
      font-size: 8pt;
      line-height: 1.3;
    }

    .options-grid {
      display: flex;
      flex-direction: column;
      gap: 2.5px;
      margin-left: 20px;
      margin-top: 4px;
    }

    .option-item {
      display: flex;
      gap: 5px;
      font-size: 8pt;
    }

    .opt-key {
      font-weight: 700;
      color: #475569;
      min-width: 20px;
    }

    .opt-val {
      color: #1E293B;
    }

    /* Answers Section */
    .answers-wrapper {
      margin-top: 14px;
      padding: 10px 12px;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 4px;
      break-inside: avoid;
    }

    .answers-title {
      font-weight: 700;
      font-size: 9pt;
      color: #0F2537;
      border-bottom: 1.5px solid #F2A900;
      padding-bottom: 4px;
      margin-bottom: 8px;
    }

    .answers-grid {
      column-count: 2;
      column-gap: 16px;
    }

    .answer-row {
      break-inside: avoid;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px dotted #CBD5E1;
      font-size: 7.5pt;
    }

    .ans-badge {
      display: inline-block;
      background: #0F2537;
      color: #FFFFFF;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 3px;
      margin-bottom: 3px;
    }

    .ans-exp {
      color: #334155;
      margin-top: 2px;
    }

    .ans-label {
      font-weight: 700;
      color: #0F2537;
    }

    .ans-en, .ans-ta {
      margin-top: 2px;
      line-height: 1.35;
    }

    .ans-ta {
      font-family: 'Noto Sans Tamil', sans-serif;
      color: #475569;
      border-top: 1px dashed #E2E8F0;
      padding-top: 3px;
      margin-top: 4px;
    }

    /* Structured Step-by-Step Layout */
    .step-premise {
      font-weight: 500;
      color: #1E293B;
    }

    .steps-flow {
      margin-left: 6px;
      margin-top: 2px;
      padding-left: 6px;
      border-left: 2px solid #E2E8F0;
    }

    .step-line {
      display: block;
      margin: 2px 0;
      color: #0F172A;
      font-family: 'Inter', 'Noto Sans Tamil', sans-serif;
    }

    .step-arrow {
      color: #F2A900;
      font-weight: 700;
      margin-right: 3px;
    }

    .page-break {
      page-break-after: always;
      break-after: page;
    }
  </style>
</head>
<body>
  ${chaptersHTML}
</body>
</html>`;
}

function run() {
  console.log('Loading chapters from:', DATA_DIR);
  const chapters = loadChapters();
  console.log(`Loaded ${chapters.length} chapters.`);

  const html = generateHTML(chapters);
  fs.writeFileSync(OUTPUT_HTML, html, 'utf8');
  console.log(`[SUCCESS] Generated printable HTML: ${OUTPUT_HTML}`);
}

run();