/**
 * Cyclomatic complexity analyzer — McCabe metric.
 * Base complexity = 1. Each branch point adds 1.
 * Score: max(0, 100 - (complexity - 1) * 2.5)
 */

import type { Issue, PartialDimensionResult } from '@/types/evaluation';
import type { ParseResult } from '@/engine/parser';
import { COMPLEXITY_PENALTY } from '@/lib/constants';

export function analyzeComplexity(parseResult: ParseResult): PartialDimensionResult {
  const issues: Issue[] = [];
  const { functions, totalFunctions } = parseResult;

  if (totalFunctions === 0) {
    return { key: 'complexity', score: 100, issues: [] };
  }

  const scores: number[] = [];
  for (const fn of functions) {
    const score = Math.max(0, 100 - (fn.complexity - 1) * COMPLEXITY_PENALTY);
    scores.push(Math.round(score));

    if (fn.complexity > 40) {
      issues.push({
        severity: 'critical',
        location: `line ${fn.startLine}`,
        description: `函数 "${fn.name}" 圈复杂度为 ${fn.complexity}，严重超标（建议 ≤5）。存在大量嵌套分支，极易出错且难以测试。`,
        before: `// ${fn.name}: complexity ${fn.complexity}`,
        after: `// 建议: 提取条件判断为独立函数, 使用 early return 减少嵌套, 使用策略模式替代大量 if-else`,
        rule_ref: 'McCabe: Cyclomatic complexity should be ≤10 (ideal ≤5)',
      });
    } else if (fn.complexity > 20) {
      issues.push({
        severity: 'medium',
        location: `line ${fn.startLine}`,
        description: `函数 "${fn.name}" 圈复杂度为 ${fn.complexity}，偏高。建议使用 early return、提取子函数或策略模式简化。`,
        before: `// ${fn.name}: complexity ${fn.complexity}`,
        after: `// 使用 guard clauses 提前返回, 减少 else 嵌套`,
        rule_ref: 'McCabe: Keep complexity manageable',
      });
    } else if (fn.complexity > 10) {
      issues.push({
        severity: 'optimization',
        location: `line ${fn.startLine}`,
        description: `函数 "${fn.name}" 圈复杂度为 ${fn.complexity}，略高。如有多个 if-else 分支，考虑使用 map/switch 或策略模式。`,
        before: `// ${fn.name}: complexity ${fn.complexity}`,
        after: `// 考虑用字典映射替代 if-else 链`,
        rule_ref: 'Refactoring: Replace conditional with polymorphism',
      });
    }
  }

  const avgScore = scores.reduce((s, v) => s + v, 0) / scores.length;
  return {
    key: 'complexity',
    score: Math.round(avgScore),
    issues,
  };
}
