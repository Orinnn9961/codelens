/**
 * AI prompt templates for code readability analysis.
 * Uses a single structured prompt to evaluate all semantic dimensions at once.
 */

import type { SupportedLanguage } from '@/lib/constants';
import type { StaticAnalysisOutput } from '@/types/evaluation';

export const SYSTEM_PROMPT = `You are an expert code reviewer specializing in code readability analysis.
Your job is to evaluate source code on SEMANTIC dimensions that require understanding intent and meaning.

You will evaluate these dimensions:
1. **NAMING SEMANTICS** — Are names expressive, domain-appropriate, and follow conventions?
2. **COMMENT QUALITY** — Do comments explain WHY (not WHAT)? Are docstrings present on public APIs?
3. **CODE STRUCTURE** — Single responsibility? Consistent abstraction levels? DRY violations?
4. **ERROR HANDLING** — Are error messages meaningful? Are the right exception types caught?

For each issue you find, you MUST provide:
- severity: "critical" | "medium" | "optimization"
- location: e.g., "line 42" or "function: process_data"
- description: clear explanation of the problem
- before: the EXACT problematic code snippet from the input
- after: a concrete, compilable improvement
- rule_ref: reference to style guide or best practice

Scoring guidelines:
- 90-100: Excellent, nearly flawless
- 75-89: Good, minor improvements possible
- 60-74: Acceptable, notable issues
- 40-59: Needs improvement, multiple issues
- 0-39: Poor, significant problems

IMPORTANT: Return ONLY valid JSON. No markdown fences, no explanatory text outside the JSON.`;

export function buildUserPrompt(
  code: string,
  language: SupportedLanguage,
  staticResults: StaticAnalysisOutput
): string {
  return `Analyze the following ${language} code for readability.

**Pre-computed static analysis results:**
- Total lines: ${staticResults.summary.total_lines}
- Total functions: ${staticResults.summary.total_functions}
- Average function length: ${staticResults.summary.avg_function_length} lines
- Average cyclomatic complexity: ${staticResults.summary.avg_complexity}
- Format issues detected:\n${staticResults.format_issues_text}

**Code to analyze:**
\`\`\`${language}
${code}
\`\`\`

Return a JSON object with this EXACT structure:
{
  "naming": { "score": 0-100, "issues": [...] },
  "comments": { "score": 0-100, "issues": [...] },
  "structure": { "score": 0-100, "issues": [...] },
  "error_handling": { "score": 0-100, "issues": [...] },
  "overall_comment": "1-2 sentence summary in Chinese (中文)"
}

Each issue in the issues arrays:
{
  "severity": "critical" | "medium" | "optimization",
  "location": "line N" or "function: name",
  "description": "clear explanation in Chinese",
  "before": "exact problematic code from input",
  "after": "concrete improved code",
  "rule_ref": "relevant style guide or best practice reference"
}

Focus on SEMANTIC issues that the static analysis cannot detect:
- For naming: is the name meaningful in context? (skip names already flagged by static analysis)
- For comments: do comments add value? are public APIs documented?
- For structure: single responsibility? mixed abstraction levels? DRY violations?
- For error_handling: are error messages useful? are correct exception types caught?

Return ONLY the JSON object, nothing else.`;
}
