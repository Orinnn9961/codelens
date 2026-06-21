/**
 * POST /api/evaluate — Code readability evaluation endpoint.
 *
 * Pipeline: validate → detect language → static analysis → AI analysis → scoring → response
 * Heavy lifting: static analysis is always available; AI analysis fails gracefully.
 */

import { NextResponse } from 'next/server';
import type { EvaluationRequest, EvaluationResponse, AIAnalysisOutput } from '@/types/evaluation';
import { detectLanguage, isValidLanguage } from '@/lib/language-detector';
import { MAX_CODE_LINES, MAX_CODE_CHARS } from '@/lib/constants';
import { runStaticAnalysis } from '@/engine/analyzers';
import { analyzeCodeWithAI, buildFallbackAIResult } from '@/engine/ai/client';
import { computeFinalScores } from '@/engine/scorer';
import { scoreToGrade } from '@/engine/grader';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30; // 30 seconds max for AI call

export async function POST(request: Request) {
  try {
    const body = await parseBody(request);
    if (!body) {
      return NextResponse.json(
        { error: 'Invalid request body', code: 'INTERNAL_ERROR' },
        { status: 400 }
      );
    }

    // Validate
    const validation = validateInput(body);
    if (validation) {
      return NextResponse.json(validation, { status: 400 });
    }

    let code = body.code;
    const inputType = body.input_type;
    const languageHint = body.language;

    // Detect language
    const language = detectLanguage(code, languageHint);
    if (!isValidLanguage(language)) {
      return NextResponse.json(
        { error: `Unsupported language: ${language}. Supported: python, javascript, typescript, java, go`, code: 'UNSUPPORTED_LANGUAGE' },
        { status: 400 }
      );
    }

    // Enforce size limits
    let truncated = false;
    const lines = code.split('\n');
    if (lines.length > MAX_CODE_LINES) {
      code = lines.slice(0, MAX_CODE_LINES).join('\n');
      truncated = true;
    }
    if (code.length > MAX_CODE_CHARS) {
      code = code.slice(0, MAX_CODE_CHARS);
      truncated = true;
    }
    const truncationWarning = truncated
      ? `⚠️ 代码超过限制（最多 ${MAX_CODE_LINES} 行 / ${MAX_CODE_CHARS} 字符），仅分析前 ${MAX_CODE_LINES} 行。结果可能不完整。`
      : undefined;

    // Stage 1: Static analysis (always runs, always succeeds)
    const staticResults = runStaticAnalysis(code, language);

    // Stage 2: AI analysis (best-effort, fails gracefully)
    const aiResult = await analyzeCodeWithAI(code, language, staticResults);

    let aiData: AIAnalysisOutput | null = aiResult.data ?? null;
    let aiError: string | undefined;

    if (!aiResult.success || !aiData) {
      aiData = buildFallbackAIResult(staticResults);
      aiError = aiResult.error;
    }

    // Stage 3: Scoring
    const { dimensions, total_score } = computeFinalScores(
      staticResults.dimensions,
      aiData,
      staticResults.summary,
      language
    );

    const grade = scoreToGrade(total_score);
    const overallComment = aiData?.overall_comment || '分析完成。';

    // Build response
    const response: EvaluationResponse = {
      total_score,
      grade,
      overall_comment: [overallComment, truncationWarning, aiError ? `⚠️ ${aiError}` : undefined]
        .filter(Boolean)
        .join('\n\n'),
      dimensions,
      summary: {
        ...staticResults.summary,
        language,
      },
      error: aiError,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Evaluation error:', error);
    return NextResponse.json(
      {
        error: 'Internal evaluation error',
        code: 'INTERNAL_ERROR',
        detail: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

async function parseBody(request: Request): Promise<EvaluationRequest | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function validateInput(body: EvaluationRequest): { error: string; code: string } | null {
  if (!body.code || typeof body.code !== 'string' || body.code.trim().length === 0) {
    return { error: 'No code provided.', code: 'EMPTY_CODE' };
  }

  if (!body.input_type || !['paste', 'github_url'].includes(body.input_type)) {
    return { error: 'Invalid input_type. Must be "paste" or "github_url".', code: 'INTERNAL_ERROR' };
  }

  // Check if input looks like code (very basic heuristic)
  const trimmed = body.code.trim();
  if (trimmed.length < 3) {
    return { error: 'Code too short to evaluate.', code: 'EMPTY_CODE' };
  }

  // Check for obviously non-code input
  if (!looksLikeCode(trimmed)) {
    return { error: 'Input does not appear to be valid source code. Please check your input.', code: 'INTERNAL_ERROR' };
  }

  return null;
}

function looksLikeCode(text: string): boolean {
  const codewords = [
    'def ', 'function ', 'class ', 'import ', 'const ', 'let ', 'var ',
    'public ', 'private ', 'package ', 'func ', 'return ', 'if ', 'for ',
    'while ', 'try ', 'except', 'catch', 'async ', 'await ', 'export ',
    '{', '}', '=>', ':=', 'print', 'console.', 'fmt.',
  ];

  const lower = text.slice(0, 200);
  return codewords.some(word => lower.includes(word));
}
