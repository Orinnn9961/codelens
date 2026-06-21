/**
 * Response parser for Claude AI output.
 * Handles: markdown JSON fences, trailing commas, truncated responses.
 */

import type { AIAnalysisOutput, Issue, IssueSeverity } from '@/types/evaluation';

/**
 * Parse the raw text response from Claude into a structured AIAnalysisOutput.
 * Returns null if parsing fails completely.
 */
export function parseAIResponse(text: string): AIAnalysisOutput | null {
  // 1. Extract JSON from potential markdown fences
  let json = text.trim();

  // Remove markdown code fences
  const fenceMatch = json.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    json = fenceMatch[1].trim();
  }

  // 2. Try to parse, with increasingly aggressive fixes
  let parsed: Record<string, unknown> | null = null;

  // Attempt 1: direct parse
  parsed = tryParse(json);
  if (parsed) return validateAndBuild(parsed);

  // Attempt 2: remove trailing commas
  const noTrailingCommas = json.replace(/,(\s*[}\]])/g, '$1');
  parsed = tryParse(noTrailingCommas);
  if (parsed) return validateAndBuild(parsed);

  // Attempt 3: find outermost JSON object
  const objMatch = json.match(/\{[\s\S]*\}/);
  if (objMatch && objMatch[0] !== json) {
    parsed = tryParse(objMatch[0]);
    if (parsed) return validateAndBuild(parsed);
  }

  // Attempt 4: truncate to last complete issue and close brackets
  const lastComplete = truncateToLastComplete(json);
  if (lastComplete) {
    parsed = tryParse(lastComplete);
    if (parsed) return validateAndBuild(parsed);
  }

  console.error('Failed to parse AI response:', text.slice(0, 500));
  return null;
}

function tryParse(json: string): Record<string, unknown> | null {
  try {
    const result = JSON.parse(json);
    if (typeof result === 'object' && result !== null && !Array.isArray(result)) {
      return result as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function validateAndBuild(raw: Record<string, unknown>): AIAnalysisOutput {
  return {
    naming: validateDimension(raw.naming as Record<string, unknown> | undefined),
    comments: validateDimension(raw.comments as Record<string, unknown> | undefined),
    structure: validateDimension(raw.structure as Record<string, unknown> | undefined),
    error_handling: validateDimension(raw.error_handling as Record<string, unknown> | undefined),
    overall_comment: typeof raw.overall_comment === 'string'
      ? raw.overall_comment
      : '分析完成，详见各维度评分。',
  };
}

function validateDimension(raw: Record<string, unknown> | undefined): {
  score: number;
  issues: Issue[];
} {
  if (!raw || typeof raw !== 'object') {
    return { score: 70, issues: [] };
  }

  const score = clamp(
    typeof raw.score === 'number' ? Math.round(raw.score) : 70,
    0,
    100
  );

  const issues: Issue[] = [];
  const rawIssues = Array.isArray(raw.issues) ? raw.issues : [];

  for (const item of rawIssues) {
    if (typeof item !== 'object' || item === null) continue;
    const i = item as Record<string, unknown>;

    const severity = validateSeverity(i.severity);
    const location = typeof i.location === 'string' ? i.location : 'unknown';
    const description =
      typeof i.description === 'string' ? i.description : 'No description provided';
    const before = typeof i.before === 'string' ? i.before : '';
    const after = typeof i.after === 'string' ? i.after : '';
    const rule_ref = typeof i.rule_ref === 'string' ? i.rule_ref : undefined;

    if (description === 'No description provided' && !before) continue;

    issues.push({
      severity,
      location,
      description,
      before,
      after,
      rule_ref,
    });
  }

  return { score, issues };
}

function validateSeverity(value: unknown): IssueSeverity {
  if (
    typeof value === 'string' &&
    ['critical', 'medium', 'optimization'].includes(value)
  ) {
    return value as IssueSeverity;
  }
  return 'medium';
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Truncate JSON to the last complete object/array before a cutoff.
 */
function truncateToLastComplete(json: string): string | null {
  // Find the last complete issue object by looking for "}"
  const lastCompleteBrace = json.lastIndexOf('"}');
  if (lastCompleteBrace === -1) return null;

  // Close all open structures
  let truncated = json.slice(0, lastCompleteBrace + 2);

  // Count open/close brackets and add missing closers
  let braceCount = 0;
  let bracketCount = 0;
  let inString = false;
  for (let i = 0; i < truncated.length; i++) {
    const ch = truncated[i];
    if (ch === '"' && (i === 0 || truncated[i - 1] !== '\\')) {
      inString = !inString;
    }
    if (inString) continue;
    if (ch === '{') braceCount++;
    if (ch === '}') braceCount--;
    if (ch === '[') bracketCount++;
    if (ch === ']') bracketCount--;
  }

  truncated += ']'.repeat(Math.max(0, bracketCount));
  truncated += '}'.repeat(Math.max(0, braceCount));

  return truncated;
}
