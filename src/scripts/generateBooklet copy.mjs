import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust this path to where your JSON files are saved
const DATA_DIR = path.resolve(__dirname, '../../data');
const OUTPUT_HTML = path.resolve(__dirname, '../../booklet_content.html');

// Class 12 Physics curriculum has 11 chapters (Volumes 1 & 2)
const CHAPTER_COUNT = 11;

/**
 * Method 1: Converts plain-text caret power notation (e.g., |A|^(n - 2), x^2, e^(-x))
 * into clean, textbook-standard HTML superscript <sup> tags.
 */
function formatMathNotation(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>') // handles e.g. x^{n-2}
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>') // handles e.g. |A|^(n - 2) or e^(-x)
    .replace(/\^([0-9a-zA-Z+-]+)/g, '<sup>$1</sup>'); // handles e.g. x^2, A^T, |A|^n
}

function loadChapters() {
  const chapters = [];
  for (let i = 1; i <= CHAPTER_COUNT; i++) {
    const filePath = path.join(DATA_DIR, `phy_unit${i}.json`);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const data = JSON.parse(raw);
      chapters.push({ unitNo: i, questions: data });
    } else {
      console.warn(`[WARN] File not found: phy_unit${i}.json (skipping)`);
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
        <div class="answers-title">Answers & Rationales (விடைக்குறிப்புகளும் விளக்கங்களும்) - Unit ${chapter.unitNo}</div>
        <div class="answers-grid">
          ${questions
        .map(
          (q, idx) => `
            <div class="answer-row">
              <span class="ans-badge">Q${idx + 1}: [${q.correct_option}]</span>
              <div class="ans-exp">
                <p class="ans-en"><strong>Ans:</strong> ${formatMathNotation(q.explanation_en || '')}</p>
                ${q.explanation_ta ? `<p class="ans-ta"><strong>விளக்கம்:</strong> ${formatMathNotation(q.explanation_ta)}</p>` : ''}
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
  <title>Class 12 Physics - Question Bank & Solution Guide</title>
  <!-- Standard Fonts for print and Tamil script -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Noto+Sans+Tamil:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 16mm 14mm 18mm 14mm;
      @top-left {
        content: "Class 12 Physics (இயற்பியல்) • Question Bank";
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
      font-size: 75%;
      line-height: 0;
      position: relative;
      vertical-align: baseline;
      top: -0.5em;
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

    /* 2-Column Questions Layout */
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

    /* Answer Key Box at Chapter End */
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
      margin-bottom: 6px;
      font-size: 7.5pt;
    }

    .ans-badge {
      display: inline-block;
      background: #0F2537;
      color: #FFFFFF;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 3px;
      margin-bottom: 2px;
    }

    .ans-exp {
      color: #334155;
      margin-top: 2px;
    }

    .ans-exp p {
      margin: 1px 0;
    }

    .ans-ta {
      font-family: 'Noto Sans Tamil', sans-serif;
      color: #475569;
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