/**
 * Static analysis aggregator — runs all rule-based analyzers and returns combined results.
 */

import type { PartialDimensionResult, StaticAnalysisOutput } from '@/types/evaluation';
import type { SupportedLanguage } from '@/lib/constants';
import { parseCode } from '@/engine/parser';
import { analyzeFunctionLength } from './function-length';
import { analyzeComplexity } from './complexity';
import { analyzeNaming } from './naming';
import { analyzeFormat } from './format';
import { analyzeErrorHandling } from './error-handling';

/**
 * Run all static analyzers on the given code.
 * These are deterministic, zero-cost, and run in milliseconds.
 */
export function runStaticAnalysis(
  code: string,
  language: SupportedLanguage
): StaticAnalysisOutput {
  const parseResult = parseCode(code, language);

  const dimensions: PartialDimensionResult[] = [
    analyzeNaming(code, parseResult),
    analyzeFunctionLength(parseResult),
    analyzeComplexity(parseResult),
    analyzeFormat(code),
    analyzeErrorHandling(code, language),
  ];

  // Build format issues summary for AI context
  const formatIssues = dimensions
    .flatMap(d => d.issues)
    .map(i => `[${i.severity}] ${i.location}: ${i.description}`)
    .join('\n');

  return {
    dimensions,
    summary: {
      total_lines: parseResult.totalLines,
      total_functions: parseResult.totalFunctions,
      avg_function_length: parseResult.avgFunctionLength,
      avg_complexity: parseResult.avgComplexity,
    },
    format_issues_text: formatIssues || 'No format issues detected.',
  };
}
