/**
 * Format consistency analyzer — regex-based checks.
 * Checks: mixed indentation, line width, trailing whitespace, import order, final newline.
 */

import type { Issue, PartialDimensionResult } from '@/types/evaluation';

export function analyzeFormat(code: string): PartialDimensionResult {
  const issues: Issue[] = [];
  const lines = code.split('\n');
  let score = 100;

  // 1. Mixed tabs and spaces
  const hasTabs = lines.some(l => l.startsWith('\t'));
  const hasSpaces = lines.some(l => /^    /.test(l) || /^  /.test(l));
  if (hasTabs && hasSpaces) {
    score -= 20;
    issues.push({
      severity: 'critical',
      location: 'entire file',
      description: '代码混用了 Tab 和空格缩进，应统一为一种。',
      before: '    def foo():\n\treturn 1',
      after: '    def foo():\n        return 1',
      rule_ref: 'PEP 8: Use 4 spaces per indentation level',
    });
  }

  // 2. Line width > 120
  const longLines = lines
    .map((l, i) => ({ line: l, num: i + 1 }))
    .filter(({ line }) => line.length > 120);

  if (longLines.length > 0) {
    const deduction = Math.min(20, longLines.length * 2);
    score -= deduction;
    if (longLines.length <= 3) {
      for (const { line, num } of longLines) {
        issues.push({
          severity: 'optimization',
          location: `line ${num}`,
          description: `行宽 ${line.length} 字符，超过 120 字符建议上限。考虑换行。`,
          before: line.slice(0, 80) + '...',
          after: '// 在合适位置换行, 保持可读性',
          rule_ref: 'PEP 8: Limit lines to 79 characters (120 for teams)',
        });
      }
    } else {
      issues.push({
        severity: 'medium',
        location: 'multiple lines',
        description: `${longLines.length} 行超过 120 字符宽限。大量超长行降低可读性。`,
        before: '...',
        after: '// 在逻辑断点处换行',
        rule_ref: 'Limit line width to 120 characters',
      });
    }
  }

  // 3. Trailing whitespace
  const trailingLines: number[] = [];
  lines.forEach((l, i) => {
    if (l !== l.trimEnd() && l.trimEnd().length > 0) {
      trailingLines.push(i + 1);
    }
  });

  if (trailingLines.length > 0) {
    const deduction = Math.min(10, trailingLines.length);
    score -= deduction;
    if (trailingLines.length <= 5) {
      for (const num of trailingLines) {
        issues.push({
          severity: 'optimization',
          location: `line ${num}`,
          description: '行尾存在多余空格。',
          before: `line with spaces   `,
          after: `line without spaces`,
          rule_ref: 'Remove trailing whitespace',
        });
      }
    } else {
      issues.push({
        severity: 'optimization',
        location: 'multiple lines',
        description: `${trailingLines.length} 行存在尾随空格，建议配置编辑器自动删除。`,
        before: '...',
        after: '// Configure editor: trim trailing whitespace on save',
        rule_ref: 'Remove trailing whitespace',
      });
    }
  }

  // 4. Missing final newline
  if (code.length > 0 && !code.endsWith('\n')) {
    score -= 5;
    issues.push({
      severity: 'optimization',
      location: 'end of file',
      description: '文件末尾缺少换行符。',
      before: '// last line without newline',
      after: '// last line\n',
      rule_ref: 'POSIX: Files should end with a newline',
    });
  }

  // 5. Import order check (basic)
  const importIssues = checkImportOrder(lines);
  score -= importIssues.deduction;
  issues.push(...importIssues.found);

  return { key: 'format', score: Math.max(0, score), issues };
}

function checkImportOrder(lines: string[]): { deduction: number; found: Issue[] } {
  const issues: Issue[] = [];
  const imports: { line: number; type: 'stdlib' | 'third_party' | 'local'; text: string }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^(import|from)\s/.test(line) && !line.startsWith('#')) {
      let type: 'stdlib' | 'third_party' | 'local' = 'third_party';
      const module = line.replace(/^(import|from)\s+/, '').split(/\s+|\./)[0];

      // Very rough heuristic for stdlib
      const stdlibModules = [
        'os', 'sys', 're', 'json', 'math', 'time', 'datetime', 'collections',
        'itertools', 'functools', 'pathlib', 'typing', 'io', 'csv', 'hashlib',
        'logging', 'argparse', 'subprocess', 'unittest', 'tempfile', 'shutil',
        'random', 'string', 'enum', 'abc', 'copy', 'dataclasses', 'asyncio',
        'http', 'urllib', 'xml', 'sqlite3', 'email', 'socket', 'threading',
      ];
      if (stdlibModules.includes(module)) {
        type = 'stdlib';
      } else if (module.startsWith('.') || module.startsWith('src') || module.startsWith('app')) {
        type = 'local';
      }

      imports.push({ line: i + 1, type, text: line });
    }
  }

  if (imports.length < 2) return { deduction: 0, found: issues };

  // Check ordering: stdlib → third_party → local
  const order = { stdlib: 0, third_party: 1, local: 2 };
  let lastOrder = -1;
  let orderViolated = false;

  for (const imp of imports) {
    const current = order[imp.type];
    if (current < lastOrder) {
      orderViolated = true;
      break;
    }
    lastOrder = current;
  }

  if (orderViolated && imports.length >= 2) {
    issues.push({
      severity: 'optimization',
      location: `line ${imports[0].line}`,
      description: 'Import 语句排序不规范。建议：标准库 → 第三方库 → 本地模块。',
      before: imports.map(i => i.text).join('\n'),
      after: '// 排序:\n// import os, sys, ...       (标准库)\n// import requests, numpy  (第三方)\n// from .utils import ...   (本地)',
      rule_ref: 'PEP 8: Imports should be grouped: stdlib, third-party, local',
    });
    return { deduction: 5, found: issues };
  }

  return { deduction: 0, found: issues };
}
