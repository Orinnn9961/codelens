import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/lib/constants';

/**
 * Detects programming language from source code content.
 * Uses heuristic pattern matching — no heavy ML needed.
 * Priority order: Python > TypeScript > JavaScript > Java > Go
 */
export function detectLanguage(code: string, hint?: string): SupportedLanguage {
  if (hint && isValidLanguage(hint)) {
    return hint;
  }

  const sample = code.slice(0, 5000);

  // Python: def/class at line start, 'import ' without semicolons
  if (/\bdef\s+\w+\s*\(/.test(sample) && !/;\s*$/.test(sample.split('\n').filter(l => l.trim())[0] || '')) {
    return 'python';
  }

  // TypeScript: type annotations, interfaces, generics
  if (/\binterface\s+\w+/.test(sample) || /:\s*(string|number|boolean|void)\b/.test(sample)) {
    return 'typescript';
  }

  // JavaScript: 'function', 'const', 'let' with curly braces
  if (/\b(function|const|let|var)\s+\w/.test(sample)) {
    return 'javascript';
  }

  // Go: 'package main', 'func ', ':=' operator
  if (/\bpackage\s+\w+/.test(sample) && /\bfunc\s+\w+/.test(sample)) {
    return 'go';
  }

  // Java: 'public class', '@Override'
  if (/\bpublic\s+(class|void|static)\b/.test(sample) || /@Override/.test(sample)) {
    return 'java';
  }

  // Fallback: try Python again with looser heuristics
  if (/^\s*(def|class|import)\s/.test(sample)) {
    return 'python';
  }

  // Final fallback
  return 'python';
}

export function isValidLanguage(lang: string): lang is SupportedLanguage {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(lang);
}

/**
 * Extract language from file extension in GitHub URL
 */
export function languageFromPath(path: string): SupportedLanguage | null {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'py':
      return 'python';
    case 'js':
      return 'javascript';
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'java':
      return 'java';
    case 'go':
      return 'go';
    default:
      return null;
  }
}
