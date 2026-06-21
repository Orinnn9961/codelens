/**
 * Function length analyzer — scores code based on how long functions are.
 * Ideal: ≤20 lines. Penalty: -5 per line above 20.
 */

import type { Issue, PartialDimensionResult } from '@/types/evaluation';
import type { ParseResult } from '@/engine/parser';
import { FN_LENGTH_IDEAL, FN_LENGTH_PENALTY } from '@/lib/constants';

export function analyzeFunctionLength(parseResult: ParseResult): PartialDimensionResult {
  const issues: Issue[] = [];
  const { functions, totalFunctions } = parseResult;

  if (totalFunctions === 0) {
    return {
      key: 'function_length',
      score: 100, // No functions = no violations
      issues: [],
    };
  }

  // Score each function and collect issues
  const scores: number[] = [];
  for (const fn of functions) {
    const score = Math.max(0, 100 - Math.max(0, fn.lineCount - FN_LENGTH_IDEAL) * FN_LENGTH_PENALTY);
    scores.push(score);

    if (fn.lineCount > 150) {
      issues.push({
        severity: 'critical',
        location: `line ${fn.startLine}`,
        description: `函数 "${fn.name}" 长达 ${fn.lineCount} 行，严重超标（建议 ≤ 20 行）。请拆分为多个单一职责的小函数。`,
        before: `function ${fn.name}(...) { ... ${fn.lineCount} lines ... }`,
        after: `// 建议拆分为:\n// validate${capitalize(fn.name)}() — 输入验证\n// transform${capitalize(fn.name)}() — 数据转换\n// render${capitalize(fn.name)}() — 结果输出`,
        rule_ref: 'Clean Code: Functions should be small (<20 lines)',
      });
    } else if (fn.lineCount > 80) {
      issues.push({
        severity: 'medium',
        location: `line ${fn.startLine}`,
        description: `函数 "${fn.name}" 有 ${fn.lineCount} 行，过长。考虑提取子函数以提高可读性。`,
        before: `function ${fn.name}(...) { ... ${fn.lineCount} lines ... }`,
        after: `// 考虑提取内部逻辑为独立函数`,
        rule_ref: 'Clean Code: Prefer small functions',
      });
    } else if (fn.lineCount > 40) {
      issues.push({
        severity: 'optimization',
        location: `line ${fn.startLine}`,
        description: `函数 "${fn.name}" 有 ${fn.lineCount} 行，偏长。如果包含多个逻辑块，可考虑拆分。`,
        before: `function ${fn.name}(...) { ... ${fn.lineCount} lines ... }`,
        after: `// 如存在多个逻辑块，考虑提取为独立函数`,
        rule_ref: 'Clean Code: Functions should do one thing',
      });
    }
  }

  const avgScore = scores.reduce((s, v) => s + v, 0) / scores.length;
  return {
    key: 'function_length',
    score: Math.round(avgScore),
    issues,
  };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
