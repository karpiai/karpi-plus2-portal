function convertFractions(input: string): string {
  let out = input;
  let prev: string;
  // Iteratively resolve innermost \frac{num}{den} first so nested fractions work
  do {
    prev = out;
    out = out.replace(
      /\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
      '<span class="inline-flex flex-col items-center align-middle mx-0.5 leading-none text-[0.82em]"><span class="border-b border-current px-1 pb-0.5">$1</span><span class="px-1 pt-0.5">$2</span></span>'
    );
  } while (out !== prev);
  return out;
}

export function formatMathHtml(str?: string | null): string {
  if (!str) return '';

  let res = String(str);

  // 1. Convert \frac{a}{b} into clean stacked inline fraction HTML
  res = convertFractions(res);

  // 2. Replace common LaTeX text wrappers and mathematical symbols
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

  // 3. Format integral limits (both Unicode ∫ and \int)
  res = res.replace(
    /∫_\{?([^\^}\s]+)\}?\^\{?([^}\s]+)\}?/g,
    '∫<sub class="text-[0.72em]">$1</sub><sup class="text-[0.72em]">$2</sup> '
  );

  // 4. Superscripts: ^{...}, ^(...), or ^token (avoiding HTML tag attributes)
  res = res
    .replace(/\^\{([^}]+)\}/g, '<sup class="text-[0.72em] leading-none">$1</sup>')
    .replace(/\^\(([^)]+)\)/g, '<sup class="text-[0.72em] leading-none">$1</sup>')
    .replace(/(?<![a-zA-Z0-9"=])\^([0-9a-zA-Z+-]+)/g, '<sup class="text-[0.72em] leading-none">$1</sup>');

  // 5. Subscripts: _{...}, _(...), or _token
  res = res
    .replace(/_\{([^}]+)\}/g, '<sub class="text-[0.72em] leading-none">$1</sub>')
    .replace(/_\(([^)]+)\)/g, '<sub class="text-[0.72em] leading-none">$1</sub>')
    .replace(/(?<![a-zA-Z0-9"=])_([0-9a-zA-Z+-]+)/g, '<sub class="text-[0.72em] leading-none">$1</sub>');

  // 6. Remove inline math $...$ delimiters while preserving standalone $ tokens
  res = res.replace(/\$([^$\n]+)\$/g, '$1');

  return res;
}

export function formatExplanationStepsHtml(text?: string | null): string {
  if (!text) return '';
  const formatted = formatMathHtml(text);
  const arrowRegex = /\s*(?:⇒|=>|\\implies)\s*/g;

  if (arrowRegex.test(formatted)) {
    const parts = formatted.split(arrowRegex);
    if (parts.length > 1) {
      const premise = `<div class="font-medium text-slate-800">${parts[0].trim()}</div>`;
      const steps = parts
        .slice(1)
        .filter((p) => p.trim())
        .map(
          (step) =>
            `<div class="pl-3 border-l-2 border-amber-400 my-1 text-slate-900"><span class="text-amber-500 font-bold mr-1">↳</span>${step.trim()}</div>`
        )
        .join('');
      return `${premise}<div class="mt-1">${steps}</div>`;
    }
  }
  return formatted;
}