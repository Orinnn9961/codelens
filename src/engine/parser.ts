/**
 * Code parser — extracts structural information from source code.
 * Uses regex-based heuristics for broad language support.
 * Avoids tree-sitter WASM loading complexity in Next.js server runtime.
 */

import type { SupportedLanguage } from '@/lib/constants';

// ============================================================
// Function/class detection patterns by language
// ============================================================
const FUNCTION_PATTERNS: Record<string, RegExp[]> = {
  python: [
    /^\s*def\s+(\w+)\s*\(/gm,
    /^\s*async\s+def\s+(\w+)\s*\(/gm,
  ],
  javascript: [
    /^\s*function\s+(\w+)\s*\(/gm,
    /^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/gm,
    /^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?function/gm,
    /^\s*(?!if\b|for\b|while\b|switch\b|catch\b|with\b|else\b)(\w+)\s*\([^)]*\)\s*\{/gm,
  ],
  typescript: [
    /^\s*function\s+(\w+)\s*\(/gm,
    /^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/gm,
    /^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?function/gm,
    /^\s*(?!if\b|for\b|while\b|switch\b|catch\b|with\b|else\b)(\w+)\s*\([^)]*\)\s*\{/gm,
    /^\s*(?:public|private|protected)?\s*(?:static)?\s*(?:async)?\s*(\w+)\s*\(/gm,
  ],
  java: [
    /^\s*(?:public|private|protected)\s+(?:static\s+)?(?:\w+(?:<[^>]+>)?\s+)?(\w+)\s*\(/gm,
    /^\s*(?:public|private|protected)\s+(\w+)\s*\(/gm,
  ],
  go: [
    /^\s*func\s+(?:\(\w+\s+\*?\w+\)\s+)?(\w+)\s*\(/gm,
  ],
};

const CLASS_PATTERNS: Record<string, RegExp[]> = {
  python: [/^\s*class\s+(\w+)/gm],
  javascript: [/^\s*class\s+(\w+)/gm],
  typescript: [/^\s*class\s+(\w+)/gm],
  java: [/^\s*(?:public\s+)?class\s+(\w+)/gm],
  go: [], // Go doesn't have classes
};

/**
 * A parsed function/method in the code.
 */
export interface ParsedFunction {
  name: string;
  startLine: number;
  endLine: number;
  lineCount: number;
  complexity: number;
}

/**
 * Full parse result.
 */
export interface ParseResult {
  functions: ParsedFunction[];
  totalLines: number;
  totalFunctions: number;
  avgFunctionLength: number;
  avgComplexity: number;
  lines: string[];
  language: SupportedLanguage;
}

/**
 * Parse source code and extract all function definitions with metadata.
 */
export function parseCode(code: string, language: SupportedLanguage): ParseResult {
  const lines = code.split('\n');
  const totalLines = lines.length;
  const funcPatterns = FUNCTION_PATTERNS[language] || FUNCTION_PATTERNS.python;
  const classPatterns = CLASS_PATTERNS[language] || CLASS_PATTERNS.python;

  // Find all function and class start lines
  const fnStarts: { name: string; line: number }[] = [];

  for (const pattern of funcPatterns) {
    let match: RegExpExecArray | null;
    const regex = new RegExp(pattern.source, pattern.flags);
    while ((match = regex.exec(code)) !== null) {
      const line = code.slice(0, match.index).split('\n').length;
      // Avoid duplicates at same line
      if (!fnStarts.some(f => f.line === line)) {
        fnStarts.push({ name: match[1], line });
      }
    }
  }

  // Also find class starts
  for (const pattern of classPatterns) {
    let match: RegExpExecArray | null;
    const regex = new RegExp(pattern.source, pattern.flags);
    while ((match = regex.exec(code)) !== null) {
      const line = code.slice(0, match.index).split('\n').length;
      if (!fnStarts.some(f => f.line === line)) {
        fnStarts.push({ name: match[1], line });
      }
    }
  }

  // Sort by line number
  fnStarts.sort((a, b) => a.line - b.line);

  // Estimate end lines for each function
  const functions: ParsedFunction[] = [];
  for (let i = 0; i < fnStarts.length; i++) {
    const start = fnStarts[i].line;
    const indent = (lines[start - 1]?.match(/^(\s*)/)?.[1]?.length) || 0;

    // Find where this function ends: next top-level declaration or end of file
    let end = totalLines;
    for (let j = i + 1; j < fnStarts.length; j++) {
      const nextIndent = (lines[fnStarts[j].line - 1]?.match(/^(\s*)/)?.[1]?.length) || 0;
      // If next function is at same or lesser indent, it's a sibling
      if (nextIndent <= indent) {
        end = fnStarts[j].line - 1;
        break;
      }
    }

    const lineCount = end - start + 1;
    const complexity = computeFunctionComplexity(
      lines.slice(start - 1, end),
      language
    );

    functions.push({
      name: fnStarts[i].name,
      startLine: start,
      endLine: end,
      lineCount,
      complexity,
    });
  }

  const totalFunctions = functions.length;
  const avgFunctionLength =
    totalFunctions > 0
      ? round(functions.reduce((s, f) => s + f.lineCount, 0) / totalFunctions, 1)
      : 0;
  const avgComplexity =
    totalFunctions > 0
      ? round(functions.reduce((s, f) => s + f.complexity, 0) / totalFunctions, 1)
      : 0;

  return { functions, totalLines, totalFunctions, avgFunctionLength, avgComplexity, lines, language };
}

/**
 * Compute McCabe cyclomatic complexity for a code block.
 * Base = 1, +1 for each branch point.
 */
function computeFunctionComplexity(
  fnLines: string[],
  language: SupportedLanguage
): number {
  const code = fnLines.join('\n');
  let complexity = 1; // base linear path

  // Language-agnostic branch patterns (most languages share these)
  // if/elif/else
  const ifCount = (code.match(/^\s*if\s+/gm) || []).length;
  const elifCount = (code.match(/^\s*elif\s+/gm) || []).length;
  // for/while
  const forCount = (code.match(/^\s*for\s+/gm) || []).length;
  const whileCount = (code.match(/^\s*while\s+/gm) || []).length;
  // except/catch
  const exceptCount = (code.match(/^\s*except\b/gm) || []).length;
  const catchCount = (code.match(/^\s*catch\s*\(/gm) || []).length;
  // case (switch)
  const caseCount = (code.match(/^\s*case\s+/gm) || []).length;
  // && / ||
  const logicalCount = (code.match(/&&|\|\|/g) || []).length;
  // ternary
  const ternaryCount = (code.match(/\?\s*[^\s:]+(\s*:)/g) || []).length;
  // do-while
  const doCount = (code.match(/^\s*do\s*\{/gm) || []).length;

  complexity += ifCount + elifCount + forCount + whileCount +
    exceptCount + catchCount + caseCount +
    Math.floor(logicalCount / 2) + ternaryCount + doCount;

  return complexity;
}

function round(n: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(n * factor) / factor;
}

export { round };
