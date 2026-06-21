/**
 * Error handling analyzer — regex-based checks.
 * Detects: empty except/catch blocks, bare except, missing try/catch for risky operations.
 */

import type { Issue, PartialDimensionResult } from '@/types/evaluation';
import type { SupportedLanguage } from '@/lib/constants';

export function analyzeErrorHandling(
  code: string,
  language: SupportedLanguage
): PartialDimensionResult {
  const issues: Issue[] = [];
  let score = 100;

  // 1. Empty except / catch blocks
  const emptyExceptPatterns: Record<string, RegExp> = {
    python: /^\s*except\s*.*?:\s*$/gm,
    javascript: /^\s*catch\s*\([^)]*\)\s*\{\s*\}/gm,
    typescript: /^\s*catch\s*\([^)]*\)\s*\{\s*\}/gm,
    java: /^\s*catch\s*\([^)]*\)\s*\{\s*\}/gm,
    go: /^\s*if\s+err\s*!=\s*nil\s*\{[^}]*\}/gm, // Go's error pattern
  };

  const pattern = emptyExceptPatterns[language];
  if (pattern) {
    const lines = code.split('\n');
    let emptyCount = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*except\s*.*:\s*$/.test(line) && language === 'python') {
        // Check if the next non-empty line is NOT indented further
        const nextLine = lines[i + 1]?.trim() || '';
        if (nextLine === '' || !nextLine.startsWith('    ') && !nextLine.startsWith('\t')) {
          // Actually let's check for 'pass' specifically
          if (lines[i + 1]?.trim() === 'pass' || lines[i + 1]?.trim() === '...') {
            emptyCount++;
            issues.push({
              severity: 'critical',
              location: `line ${i + 1}`,
              description: '空的 except 块（只写了 pass），静默吞掉异常。应至少记录日志或给出有意义的错误信息。',
              before: `except Exception:\n    pass`,
              after: `except Exception as e:\n    logger.error(f"Operation failed: {e}")\n    raise`,
              rule_ref: 'Never use bare except:pass — always handle or re-raise',
            });
          }
        }
      }
    }
    score -= emptyCount * 15;
  }

  // 2. Bare except (Python only)
  if (language === 'python') {
    const bareExcept = (code.match(/^\s*except\s*:/gm) || []).length;
    if (bareExcept > 0) {
      score -= bareExcept * 10;
      issues.push({
        severity: 'critical',
        location: 'various lines',
        description: `存在 ${bareExcept} 处裸 except（未指定异常类型）。这会捕获 KeyboardInterrupt 和 SystemExit，应指定具体异常类型。`,
        before: `except:\n    ...`,
        after: `except (ValueError, IOError) as e:\n    ...`,
        rule_ref: 'PEP 8: Always specify exception types',
      });
    }
  }

  // 3. Risky operations without try/catch
  const riskyPatterns: Record<string, RegExp[]> = {
    python: [
      /\bopen\s*\(/g,
      /\brequests?\.(get|post|put|delete)\s*\(/g,
      /\bjson\.loads?\s*\(/g,
      /\b(?!\w*\.)os\.\w+\s*\(/g,
    ],
    javascript: [
      /\bfetch\s*\(/g,
      /\bJSON\.parse\s*\(/g,
      /\bfs\.\w+\s*\(/g,
    ],
    typescript: [
      /\bfetch\s*\(/g,
      /\bJSON\.parse\s*\(/g,
    ],
    java: [
      /\bnew\s+FileInputStream/g,
      /\bnew\s+FileReader/g,
      /\bDriverManager\.getConnection/g,
    ],
    go: [
      /\bos\.Open\s*\(/g,
      /\bhttp\.Get\s*\(/g,
      /\bjson\.Unmarshal\s*\(/g,
    ],
  };

  const riskyForLang = riskyPatterns[language] || [];
  const hasTryBlock = /^\s*try\s*[:{]/gm.test(code);

  let riskyCalls = 0;
  for (const pattern of riskyForLang) {
    const matches = (code.match(pattern) || []).length;
    riskyCalls += matches;
  }

  if (riskyCalls > 0 && !hasTryBlock) {
    score -= 15;
    issues.push({
      severity: 'medium',
      location: 'entire file',
      description: `代码中存在 ${riskyCalls} 处可能抛出异常的操作（文件读写、网络请求等），但没有任何 try-catch 保护。`,
      before: `data = open(path).read()`,
      after: `try:\n    with open(path, 'r') as f:\n        data = f.read()\nexcept FileNotFoundError:\n    logger.error(f"File not found: {path}")\n    raise`,
      rule_ref: 'Always handle potential exceptions for I/O operations',
    });
  }

  // 4. Resource cleanup check (Python: missing 'with' statement for file ops)
  if (language === 'python') {
    const openCalls = (code.match(/\bopen\s*\(/g) || []).length;
    const withCalls = (code.match(/\bwith\s+.*\bopen\s*\(/g) || []).length;
    if (openCalls > withCalls) {
      score -= 10;
      issues.push({
        severity: 'medium',
        location: 'entire file',
        description: '文件操作未使用 `with` 上下文管理器，可能导致文件句柄泄漏。',
        before: `f = open('file.txt', 'r')\ndata = f.read()\nf.close()`,
        after: `with open('file.txt', 'r') as f:\n    data = f.read()`,
        rule_ref: 'Use context managers for resource cleanup',
      });
    }
  }

  return { key: 'error_handling', score: Math.max(0, score), issues };
}
