// ============================================================
// Core type definitions for the AI Code Readability Evaluator
// ============================================================

/** Input request to POST /api/evaluate */
export interface EvaluationRequest {
  input_type: 'paste' | 'github_url';
  code: string;
  url?: string;
  language?: string;
  context?: 'production' | 'learning';
}

/** Full evaluation response */
export interface EvaluationResponse {
  total_score: number;
  grade: Grade;
  overall_comment: string;
  dimensions: DimensionResult[];
  summary: EvaluationSummary;
  error?: string;
}

export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';

export type DimensionKey =
  | 'naming'
  | 'comments'
  | 'function_length'
  | 'complexity'
  | 'structure'
  | 'format'
  | 'error_handling';

export type AnalysisMethod = 'static' | 'ai' | 'hybrid';

export interface DimensionResult {
  key: DimensionKey;
  name: string;
  score: number;
  weight: number;
  weighted: number;
  analysis_method: AnalysisMethod;
  issues: Issue[];
}

export type IssueSeverity = 'critical' | 'medium' | 'optimization';

export interface Issue {
  severity: IssueSeverity;
  location: string;
  description: string;
  before: string;
  after: string;
  rule_ref?: string;
}

export interface EvaluationSummary {
  total_lines: number;
  total_functions: number;
  avg_function_length: number;
  avg_complexity: number;
  language: string;
}

/** Internal: partial dimension result before scoring */
export interface PartialDimensionResult {
  key: DimensionKey;
  score: number;
  issues: Issue[];
}

/** Internal: static analysis aggregate output */
export interface StaticAnalysisOutput {
  dimensions: PartialDimensionResult[];
  summary: Omit<EvaluationSummary, 'language'>;
  format_issues_text: string;
}

/** Internal: AI analysis structured output */
export interface AIAnalysisOutput {
  naming?: { score: number; issues: Issue[] };
  comments?: { score: number; issues: Issue[] };
  structure?: { score: number; issues: Issue[] };
  error_handling?: { score: number; issues: Issue[] };
  overall_comment: string;
}

/** API error response */
export interface ErrorResponse {
  error: string;
  code: 'EMPTY_CODE' | 'UNSUPPORTED_LANGUAGE' | 'INVALID_URL' | 'INTERNAL_ERROR';
  detail?: string;
}
