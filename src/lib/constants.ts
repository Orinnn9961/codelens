import type { DimensionKey, Grade } from '@/types/evaluation';

// ============================================================
// Dimension weights (must sum to 1.0)
// ============================================================
export const DIMENSION_WEIGHTS: Record<DimensionKey, number> = {
  naming: 0.25,
  comments: 0.15,
  function_length: 0.15,
  complexity: 0.15,
  structure: 0.15,
  format: 0.1,
  error_handling: 0.05,
};

export const DIMENSION_NAMES: Record<DimensionKey, string> = {
  naming: '命名规范性',
  comments: '注释质量',
  function_length: '函数长度',
  complexity: '圈复杂度',
  structure: '代码结构',
  format: '格式一致性',
  error_handling: '错误处理',
};

// ============================================================
// Grade thresholds
// ============================================================
export const GRADE_THRESHOLDS: { grade: Grade; min: number }[] = [
  { grade: 'A+', min: 95 },
  { grade: 'A', min: 90 },
  { grade: 'B', min: 80 },
  { grade: 'C', min: 70 },
  { grade: 'D', min: 60 },
  { grade: 'F', min: 0 },
];

export const GRADE_COLORS: Record<Grade, string> = {
  'A+': '#22C55E',
  'A': '#4ADE80',
  'B': '#60A5FA',
  'C': '#FACC15',
  'D': '#FB923C',
  'F': '#EF4444',
};

// ============================================================
// Analysis method per dimension
// ============================================================
export const ANALYSIS_METHOD: Record<DimensionKey, 'static' | 'ai' | 'hybrid'> = {
  naming: 'hybrid',
  comments: 'ai',
  function_length: 'static',
  complexity: 'static',
  structure: 'ai',
  format: 'static',
  error_handling: 'hybrid',
};

/** Hybrid blend ratio: AI gets this weight, static gets (1 - this) */
export const HYBRID_AI_WEIGHT = 0.6;

// ============================================================
// Branch node types for McCabe complexity (by language)
// ============================================================
export const BRANCH_NODES: Record<string, string[]> = {
  python: [
    'if_statement', 'elif_clause', 'else_clause',
    'for_statement', 'while_statement',
    'except_clause', 'with_statement',
  ],
  javascript: [
    'if_statement', 'else_clause',
    'for_statement', 'for_in_statement',
    'while_statement', 'do_statement',
    'catch_clause', 'switch_case',
    'ternary_expression', 'binary_expression',
  ],
  typescript: [
    'if_statement', 'else_clause',
    'for_statement', 'for_in_statement',
    'while_statement', 'do_statement',
    'catch_clause', 'switch_case',
    'ternary_expression', 'binary_expression',
  ],
  java: [
    'if_statement', 'else_clause',
    'for_statement', 'while_statement', 'do_statement',
    'catch_clause', 'switch_label',
    'ternary_expression', 'binary_expression',
  ],
  go: [
    'if_statement', 'else_clause',
    'for_statement',
    'expression_switch_statement', 'type_switch_statement',
    'expression_case', 'type_case',
    'binary_expression',
  ],
};

// ============================================================
// Function node types for AST traversal (by language)
// ============================================================
export const FUNCTION_NODES: Record<string, string[]> = {
  python: ['function_definition'],
  javascript: ['function_declaration', 'arrow_function', 'method_definition', 'function_expression'],
  typescript: ['function_declaration', 'arrow_function', 'method_definition', 'function_expression'],
  java: ['method_declaration', 'constructor_declaration'],
  go: ['function_declaration', 'method_declaration'],
};

// ============================================================
// Naming rules
// ============================================================
export const NAMING_BLACKLIST = [
  'tmp', 'temp', 'data', 'info', 'item', 'obj', 'thing',
  'stuff', 'val', 'ret', 'res', 'x', 'y', 'z',
  'foo', 'bar', 'baz', 'test',
];

export const NAMING_MIN_LENGTH = 3;
export const NAMING_MAX_LENGTH = 40;

// ============================================================
// Scoring formulas
// ============================================================
/** Function length: max(0, 100 - max(0, lines - 20) * 5) */
export const FN_LENGTH_IDEAL = 20;
export const FN_LENGTH_PENALTY = 5;

/** Complexity: max(0, 100 - (complexity - 1) * 2.5) */
export const COMPLEXITY_PENALTY = 2.5;

// ============================================================
// Limits
// ============================================================
export const MAX_CODE_LINES = 1000;
export const MAX_CODE_CHARS = 100_000;
export const AI_MAX_TOKENS = 4096;

// ============================================================
// Supported languages (in order of detection priority)
// ============================================================
export const SUPPORTED_LANGUAGES = ['python', 'javascript', 'typescript', 'java', 'go'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
