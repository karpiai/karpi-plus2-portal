import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../data');

const SUBJECT_CONFIG = {
  MATH_12: {
    labelEn: 'Class 12 Mathematics',
    labelTa: 'கணிதம்',
    chapters: 12,
    prefixes: ['math_'],
    defaultOut: 'booklet_maths.html',
  },
  CS_12: {
    labelEn: 'Class 12 Computer Science',
    labelTa: 'கணினி அறிவியல்',
    chapters: 16,
    prefixes: ['cs_'],
    defaultOut: 'booklet_cs.html',
  },
  COMM_12: {
    labelEn: 'Class 12 Commerce',
    labelTa: 'வணிகவியல்',
    chapters: 28,
    prefixes: ['comm_'],
    defaultOut: 'booklet_commerce.html',
  },
  CHEM_12: {
    labelEn: 'Class 12 Chemistry',
    labelTa: 'வேதியியல்',
    chapters: 15,
    prefixes: ['chem_'],
    defaultOut: 'booklet_chem.html',
  },
  PHY_12: {
    labelEn: 'Class 12 Physics',
    labelTa: 'இயற்பியல்',
    chapters: 11,
    prefixes: ['phy_'],
    defaultOut: 'booklet_phy.html',
  },
};

function parseArgs() {
  const args = process.argv.slice(2);
  let subject = 'MATH_12';
  let mode = 'unit-mixed'; // 'unit-mixed' | 'end-section'
  let outFile = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--subject' && args[i + 1]) {
      subject = args[i + 1].toUpperCase();
      i++;
    } else if (args[i] === '--mode' && args[i + 1]) {
      mode = args[i + 1].toLowerCase();
      i++;
    } else if (args[i] === '--out' && args[i + 1]) {
      outFile = args[i + 1];
      i++;
    }
  }

  const cfg = SUBJECT_CONFIG[subject] || SUBJECT_CONFIG.MATH_12;
  const outputPath = outFile
    ? path.resolve(process.cwd(), outFile)
    : path.resolve(__dirname, `../../${cfg.defaultOut}`);

  return { subject, mode, cfg, outputPath };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getQuestionKind(q) {
  const src = String(q.source_type || '').trim().toUpperCase();
  const year = String(q.exam_year || '').trim();

  if (src === 'PREDICTED' || /predict|expect/i.test(year)) {
    return 'PREDICTED';
  }

  const hasValidExamYear =
    year.length > 0 && !/^(n\/a|none|null|undefined|book-?back|practice|textbook|pyq)$/i.test(year);

  if ((src === 'PYQ' || !src) && hasValidExamYear) {
    return 'PYQ';
  }

  return 'OTHER';
}

function formatSourceBracket(q) {
  const kind = getQuestionKind(q);

  if (kind === 'PREDICTED') {
    return '(Predicted 2027)';
  }

  if (kind === 'PYQ') {
    const rawYear = String(q.exam_year || '').trim();
    // Normalize e.g. "April 2020" -> "(2020 April)" or "2020 April" -> "(2020 April)"
    const parts = rawYear.split(/\s+/);
    if (parts.length === 2 && /^\d{4}$/.test(parts[1]) && !/^\d{4}$/.test(parts[0])) {
      return `(${parts[1]} ${parts[0]})`;
    }
    return `(${rawYear})`;
  }

  // Leave other questions empty with no tag
  return '';
}

function formatMathAndCode(str) {
  if (!str || typeof str !== 'string') return '';

  const codeBlocks = [];
  let res = str.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_m, _lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(
      `<pre class="code-block"><code>${escapeHtml(String(code).trimEnd())}</code></pre>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  const inlineCodes = [];
  res = res.replace(/`([^`\n]+)`/g, (_m, inner) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code class="inline-code">${escapeHtml(inner)}</code>`);
    return `@@INLINECODE_${idx}@@`;
  });

  let prev;
  do {
    prev = res;
    res = res.replace(
      /\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
      '<span class="frac"><span class="num">$1</span><span class="den">$2</span></span>'
    );
  } while (res !== prev);

  res = res
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/\\mathrm\{([^{}]+)\}/g, '$1')
    .replace(/\\mathbf\{([^{}]+)\}/g, '<strong>$1</strong>')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\mu/g, 'μ')
    .replace(/\\sigma/g, 'σ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\delta/g, 'δ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\phi/g, 'φ')
    .replace(/\\pi/g, 'π')
    .replace(/\\infty/g, '∞')
    .replace(/\\int/g, '∫')
    .replace(/\\sum/g, '∑')
    .replace(/\\lim/g, 'lim')
    .replace(/\\propto/g, '∝')
    .replace(/\\le|\\leq/g, '≤')
    .replace(/\\ge|\\geq/g, '≥')
    .replace(/\\ne|\\neq/g, '≠')
    .replace(/\\pm/g, '±')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\circ/g, '°')
    .replace(/\\rightarrow|\\to/g, '→')
    .replace(/\\Rightarrow/g, '⇒')
    .replace(/\\equiv/g, '≡')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\\sqrt/g, '√')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\!/g, '');

  res = res.replace(
    /∫_\{?([^\^}\s]+)\}?\^\{?([^}\s]+)\}?/g,
    '∫<sub>$1</sub><sup>$2</sup> '
  );

  res = res
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/(?<![a-zA-Z0-9"=])\^([0-9a-zA-Z+-]+)/g, '<sup>$1</sup>')
    .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
    .replace(/_\(([^)]+)\)/g, '<sub>$1</sub>')
    .replace(/(?<![a-zA-Z0-9"=])_([0-9a-zA-Z+-]+)/g, '<sub>$1</sub>');

  res = res.replace(/\$([^$\n]+)\$/g, '$1');
  res = res.replace(/\n/g, '<br />');

  inlineCodes.forEach((snippet, idx) => {
    res = res.replace(`@@INLINECODE_${idx}@@`, snippet);
  });

  codeBlocks.forEach((block, idx) => {
    res = res.replace(new RegExp(`(?:<br \\/>)?@@CODEBLOCK_${idx}@@(?:<br \\/>)?`, 'g'), block);
  });

  return res;
}

function formatExplanationSteps(text) {
  if (!text) return '';
  const formatted = formatMathAndCode(text);
  const arrowRegex = /\s*(?:⇒|=>|\\implies)\s*/g;

  if (arrowRegex.test(formatted)) {
    const parts = formatted.split(arrowRegex);
    if (parts.length > 1) {
      let html = `<div class="step-premise">${parts[0].trim()}</div><div class="steps-flow">`;
      for (let i = 1; i < parts.length; i++) {
        if (parts[i].trim()) {
          html += `<div class="step-line"><span class="step-arrow">↳</span> ${parts[i].trim()}</div>`;
        }
      }
      html += `</div>`;
      return html;
    }
  }

  return formatted;
}

function loadSubjectQuestions(subject, cfg) {
  const byChapter = new Map();
  for (let u = 1; u <= cfg.chapters; u++) {
    byChapter.set(u, []);
  }

  if (!fs.existsSync(DATA_DIR)) {
    return [];
  }

  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  const subjectFiles = files.filter((f) => {
    const lower = f.toLowerCase();
    return cfg.prefixes.some((prefix) => lower.startsWith(prefix));
  });

  for (const file of subjectFiles) {
    const fullPath = path.join(DATA_DIR, file);
    try {
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const list = Array.isArray(parsed) ? parsed : [];
      for (const item of list) {
        const ch = Number(item.chapter_no);
        if (byChapter.has(ch)) {
          byChapter.get(ch).push(item);
        }
      }
    } catch (err) {
      console.warn(`[WARN] Failed to parse ${file}:`, err.message);
    }
  }

  // Sort within each unit: Standard unit questions (0) -> PYQs chronologically (1) -> Predicted 2027 (2)
  const rankMap = { OTHER: 0, PYQ: 1, PREDICTED: 2 };

  return Array.from(byChapter.entries())
    .filter(([, qs]) => qs.length > 0)
    .map(([unitNo, questions]) => {
      const sorted = [...questions].sort((a, b) => {
        const kindA = getQuestionKind(a);
        const kindB = getQuestionKind(b);
        if (rankMap[kindA] !== rankMap[kindB]) {
          return rankMap[kindA] - rankMap[kindB];
        }
        if (kindA === 'PYQ') {
          return formatSourceBracket(a).localeCompare(formatSourceBracket(b));
        }
        return 0;
      });
      return { unitNo, questions: sorted };
    });
}

function renderUnitBlock(unitNo, questions) {
  const chapterNameEn = questions[0].chapter_name || `Unit ${unitNo}`;

  return `
    <div class="chapter-container">
      <div class="chapter-header">
        <span class="chapter-tag">UNIT ${unitNo}</span>
        <h2 class="chapter-title">${escapeHtml(chapterNameEn)}</h2>
      </div>

      <div class="questions-grid">
        ${questions
          .map((q, idx) => {
            const qNo = idx + 1;
            const kind = getQuestionKind(q);
            const bracketTag = formatSourceBracket(q);
            const bracketHtml = bracketTag
              ? `<span class="src-bracket ${kind === 'PREDICTED' ? 'pred' : 'pyq'}">${escapeHtml(bracketTag)}</span>`
              : '';

            return `
            <div class="question-card">
              <div class="q-header">
                <span class="q-num">${qNo}.</span>
                <div class="q-text">
                  <div class="en">
                    ${formatMathAndCode(q.question_text_en)}
                    ${bracketHtml}
                  </div>
                  ${q.question_text_ta ? `<div class="ta">${formatMathAndCode(q.question_text_ta)}</div>` : ''}
                </div>
              </div>
              <div class="options-grid">
                ${(q.options || [])
                  .map(
                    (opt) => `
                  <div class="option-item">
                    <span class="opt-key">[${escapeHtml(opt.key)}]</span>
                    <span class="opt-val">${formatMathAndCode(opt.text)}</span>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>`;
          })
          .join('')}
      </div>

      <div class="answers-wrapper">
        <div class="answers-title">Answers & Step-by-Step Rationales (விடைகளும் படிமுறை விளக்கங்களும்) - Unit ${unitNo}</div>
        <div class="answers-grid">
          ${questions
            .map((q, idx) => {
              const bracketTag = formatSourceBracket(q);
              const badgeSuffix = bracketTag ? ` ${escapeHtml(bracketTag)}` : '';
              return `
            <div class="answer-row">
              <span class="ans-badge">Q${idx + 1}: [${escapeHtml(q.correct_option)}]${badgeSuffix}</span>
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
            </div>`;
            })
            .join('')}
        </div>
      </div>
    </div>
    <div class="page-break"></div>
  `;
}

function generateHTML(cfg, chapters) {
  const bodyHTML = chapters.map((ch) => renderUnitBlock(ch.unitNo, ch.questions)).join('\n');

  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(cfg.labelEn)} - Question Bank & Solution Guide</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 16mm 14mm 18mm 14mm;
      @top-left {
        content: "${cfg.labelEn} (${cfg.labelTa}) • Unit-Wise PYQ & 2027 Guide";
        font-family: 'Inter', sans-serif;
        font-size: 8pt;
        color: #64748B;
      }
      @top-right {
        content: "Brilliant College of Arts & Science, Thiruthuraipoondi";
        font-family: 'Inter', sans-serif;
        font-size: 8pt;
        font-weight: 600;
        color: #0F2537;
      }
      @bottom-center {
        content: "Class 12 Samacheer Kalvi Question Bank • Page " counter(page);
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

    sup, sub {
      font-size: 75%;
      line-height: 0;
      position: relative;
      vertical-align: baseline;
    }
    sup { top: -0.45em; }
    sub { bottom: -0.25em; }

    .frac {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      vertical-align: middle;
      margin: 0 2px;
      line-height: 1.05;
      font-size: 0.85em;
    }
    .frac .num {
      border-bottom: 1px solid currentColor;
      padding: 0 2px 1px 2px;
    }
    .frac .den {
      padding: 1px 2px 0 2px;
    }

    code.inline-code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.9em;
      background: #F1F5F9;
      padding: 0.5px 4px;
      border-radius: 3px;
      border: 1px solid #E2E8F0;
    }

    pre.code-block {
      font-family: 'JetBrains Mono', monospace;
      font-size: 7.5pt;
      background: #0F172A;
      color: #F8FAFC;
      padding: 6px 8px;
      border-radius: 4px;
      margin: 4px 0;
      overflow-x: auto;
      line-height: 1.3;
    }

    .src-bracket {
      display: inline-block;
      font-size: 7pt;
      font-weight: 700;
      padding: 0.5px 5px;
      border-radius: 3px;
      margin-left: 4px;
      vertical-align: middle;
    }
    .src-bracket.pyq { background: #DCFCE7; color: #166534; }
    .src-bracket.pred { background: #FEF3C7; color: #92400E; }

    .chapter-container { margin-bottom: 12px; }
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
    }
    .chapter-title { margin: 0; font-size: 11pt; font-weight: 700; }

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
      overflow-wrap: break-word;
      word-break: break-word;
    }
    .q-header { display: flex; gap: 6px; margin-bottom: 4px; }
    .q-num { font-weight: 700; color: #0F2537; font-size: 9pt; min-width: 18px; flex-shrink: 0; }
    .q-text { min-width: 0; flex: 1; }
    .q-text .en { font-weight: 600; color: #0F172A; margin-bottom: 2px; }
    .q-text .ta { font-family: 'Noto Sans Tamil', sans-serif; color: #334155; font-size: 8pt; }

    .options-grid { display: flex; flex-direction: column; gap: 2.5px; margin-left: 20px; margin-top: 4px; }
    .option-item { display: flex; gap: 5px; font-size: 8pt; min-width: 0; }
    .opt-key { font-weight: 700; color: #475569; min-width: 20px; flex-shrink: 0; }
    .opt-val { min-width: 0; flex: 1; overflow-wrap: break-word; word-break: break-word; }

    .answers-wrapper {
      margin-top: 14px;
      padding: 10px 12px;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 4px;
    }
    .answers-title {
      font-weight: 700;
      font-size: 9pt;
      color: #0F2537;
      border-bottom: 1.5px solid #F2A900;
      padding-bottom: 4px;
      margin-bottom: 8px;
    }
    .answers-grid { column-count: 2; column-gap: 16px; }
    .answer-row {
      break-inside: avoid;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px dotted #CBD5E1;
      font-size: 7.5pt;
      overflow-wrap: break-word;
      word-break: break-word;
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
    .ans-label { font-weight: 700; color: #0F2537; }
    .ans-ta {
      font-family: 'Noto Sans Tamil', sans-serif;
      color: #475569;
      border-top: 1px dashed #E2E8F0;
      padding-top: 3px;
      margin-top: 4px;
    }
    .steps-flow { margin-left: 6px; margin-top: 2px; padding-left: 6px; border-left: 2px solid #E2E8F0; }
    .step-line { display: block; margin: 2px 0; color: #0F172A; }
    .step-arrow { color: #F2A900; font-weight: 700; margin-right: 3px; }
    .page-break { page-break-after: always; break-after: page; }
  </style>
</head>
<body>
  ${bodyHTML}
</body>
</html>`;
}

function run() {
  const { subject, cfg, outputPath } = parseArgs();
  console.log(`Loading ${subject} questions (unit-mixed) from:`, DATA_DIR);
  const chapters = loadSubjectQuestions(subject, cfg);
  console.log(`Loaded ${chapters.length} active chapters for ${subject}.`);

  const html = generateHTML(cfg, chapters);
  fs.writeFileSync(outputPath, html, 'utf8');
  console.log(`[SUCCESS] Generated printable HTML: ${outputPath}`);
}

run();