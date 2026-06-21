/**
 * Naming conventions analyzer — regex-based checks.
 * Checks: blacklist words, length, case conventions by language.
 */

import type { Issue, PartialDimensionResult } from '@/types/evaluation';
import type { ParseResult } from '@/engine/parser';
import { NAMING_BLACKLIST, NAMING_MIN_LENGTH, NAMING_MAX_LENGTH } from '@/lib/constants';

export function analyzeNaming(code: string, parseResult: ParseResult): PartialDimensionResult {
  const issues: Issue[] = [];
  const { language } = parseResult;

  // 1. Check for blacklisted variable names
  const varPatterns = getVariablePatterns(language);
  for (const [pattern, _type] of varPatterns) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(code)) !== null) {
      const name = match[1];
      if (!name) continue;

      const line = code.slice(0, match.index).split('\n').length;

      // Check blacklist
      if (NAMING_BLACKLIST.includes(name.toLowerCase())) {
        // Skip single-char loop variables (i, j, k are acceptable in loops)
        if (name.length === 1 && isLoopVariable(code, line)) continue;

        issues.push({
          severity: 'medium',
          location: `line ${line}`,
          description: `变量 "${name}" 命名不语义化，无法表达其含义。`,
          before: `${name} = ...`,
          after: `// 使用描述性名称, 如: user_profile, parsed_response, customer_list`,
          rule_ref: 'Clean Code: Use intention-revealing names',
        });
      }

      // Check length
      if (name.length < NAMING_MIN_LENGTH && !isLoopVariable(code, line)) {
        issues.push({
          severity: 'optimization',
          location: `line ${line}`,
          description: `变量 "${name}" 过短（${name.length} 字符），建议使用更具描述性的名称。`,
          before: `${name} = ...`,
          after: `meaningful_name = ...`,
          rule_ref: 'Clean Code: Use meaningful names (≥3 characters)',
        });
      }

      if (name.length > NAMING_MAX_LENGTH) {
        issues.push({
          severity: 'optimization',
          location: `line ${line}`,
          description: `变量 "${name}" 过长（${name.length} 字符），考虑简化。`,
          before: `${name} = ...`,
          after: `shorter_but_descriptive_name = ...`,
          rule_ref: 'Name length should be 3-40 characters',
        });
      }
    }
  }

  // 2. Check Python naming conventions specifically
  if (language === 'python') {
    checkPythonNaming(code, issues);
  }

  // 3. Check TypeScript/JavaScript naming
  if (language === 'typescript' || language === 'javascript') {
    checkJsNaming(code, issues);
  }

  // Deduplicate issues by location
  const seen = new Set<string>();
  const uniqueIssues = issues.filter(i => {
    const key = `${i.location}-${i.description.slice(0, 40)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Calculate score: start at 100, deduct per issue
  const deduction = uniqueIssues.reduce((sum, i) => {
    return sum + (i.severity === 'critical' ? 10 : i.severity === 'medium' ? 5 : 2);
  }, 0);
  const score = Math.max(0, 100 - deduction);

  return { key: 'naming', score, issues: uniqueIssues.slice(0, 15) };
}

function getVariablePatterns(language: string): [RegExp, string][] {
  switch (language) {
    case 'python':
      return [
        [/\b(\w+)\s*=\s*(?![=])/g, 'assignment'],
        [/\bfor\s+(\w+)\s+in\b/g, 'loop_var'],
        [/\b(\w+)\s*:\s*(?:int|str|float|bool|list|dict)\b/g, 'type_annotated'],
      ];
    case 'javascript':
    case 'typescript':
      return [
        [/\b(?:const|let|var)\s+(\w+)\s*[=;]/g, 'declaration'],
        [/\bfor\s*\(\s*(?:const|let|var)?\s*(\w+)\s+(?:of|in)\b/g, 'loop_var'],
        [/\bfunction\s+\w+\s*\([^)]*\)\s*\{?/g, 'param'],
      ];
    case 'java':
      return [
        [/\b(\w+)\s+\w+\s*=/g, 'declaration'],
        [/\bfor\s*\(\s*\w+\s+(\w+)\s*:/g, 'loop_var'],
      ];
    case 'go':
      return [
        [/\b(\w+)\s*:=\s*/g, 'short_declaration'],
        [/\bvar\s+(\w+)\s+/g, 'var_declaration'],
      ];
    default:
      return [[/(\w+)\s*=\s*/g, 'assignment']];
  }
}

function isLoopVariable(code: string, line: number): boolean {
  const lines = code.split('\n');
  const currentLine = lines[line - 1] || '';
  return /\b(for|while)\b/.test(currentLine);
}

function checkPythonNaming(code: string, issues: Issue[]): void {
  // Check for camelCase in Python (should be snake_case)
  const camelCaseVar = /^\s*(\w+[a-z][A-Z]\w*)\s*=/gm;
  let match: RegExpExecArray | null;
  while ((match = camelCaseVar.exec(code)) !== null) {
    const line = code.slice(0, match.index).split('\n').length;
    // Skip if it's inside a string or comment
    if (isInStringOrComment(code, match.index)) continue;
    issues.push({
      severity: 'optimization',
      location: `line ${line}`,
      description: `变量 "${match[1]}" 使用了 camelCase，Python 建议使用 snake_case。`,
      before: `${match[1]} = ...`,
      after: `${toSnakeCase(match[1])} = ...`,
      rule_ref: 'PEP 8: Function and variable names should be snake_case',
    });
  }

  // Check for class names not in PascalCase
  const classMatch = /^\s*class\s+([a-z]\w*)\s*[:(]/gm;
  while ((match = classMatch.exec(code)) !== null) {
    const line = code.slice(0, match.index).split('\n').length;
    issues.push({
      severity: 'optimization',
      location: `line ${line}`,
      description: `类名 "${match[1]}" 应该使用 PascalCase。`,
      before: `class ${match[1]}:`,
      after: `class ${toPascalCase(match[1])}:`,
      rule_ref: 'PEP 8: Class names should be PascalCase',
    });
  }
}

function checkJsNaming(code: string, issues: Issue[]): void {
  // Check for snake_case in JS/TS (should be camelCase)
  const snakeCaseVar = /^\s*(?:const|let|var)\s+(\w+_[a-z])/gm;
  let match: RegExpExecArray | null;
  while ((match = snakeCaseVar.exec(code)) !== null) {
    const line = code.slice(0, match.index).split('\n').length;
    if (isInStringOrComment(code, match.index)) continue;
    issues.push({
      severity: 'optimization',
      location: `line ${line}`,
      description: `变量 "${match[1]}" 使用了 snake_case，JavaScript/TypeScript 建议使用 camelCase。`,
      before: `${match[1]} = ...`,
      after: `${toCamelCase(match[1])} = ...`,
      rule_ref: 'Google JS Style Guide: Use camelCase for variables',
    });
  }

  // Check for non-PascalCase constructors
  const constructorMatch = /^\s*class\s+([a-z])/gm;
  while ((match = constructorMatch.exec(code)) !== null) {
    const line = code.slice(0, match.index).split('\n').length;
    issues.push({
      severity: 'optimization',
      location: `line ${line}`,
      description: '类名应以大写字母开头（PascalCase）。',
      before: `class ${match[1]}...`,
      after: `class ${match[1].toUpperCase()}...`,
      rule_ref: 'Google JS Style Guide: Class names should be PascalCase',
    });
  }
}

function isInStringOrComment(code: string, index: number): boolean {
  const lineStart = code.lastIndexOf('\n', index) + 1;
  const line = code.slice(lineStart, code.indexOf('\n', index));
  const trimmed = line.trimStart();
  return trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('/*');
}

function toSnakeCase(s: string): string {
  return s.replace(/[A-Z]/g, m => '_' + m.toLowerCase()).replace(/^_/, '');
}

function toPascalCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function toCamelCase(s: string): string {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
