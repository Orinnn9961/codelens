/**
 * Scoring engine — merges static + AI analysis results into final weighted scores.
 *
 * Strategy:
 *   static dimensions → use static score directly
 *   ai dimensions      → use AI score directly
 *   hybrid dimensions  → blend: HYBRID_AI_WEIGHT * aiScore + (1 - HYBRID_AI_WEIGHT) * staticScore
 */

import type {
  DimensionResult,
  DimensionKey,
  EvaluationSummary,
  PartialDimensionResult,
  AIAnalysisOutput,
} from '@/types/evaluation';
import {
  DIMENSION_WEIGHTS,
  DIMENSION_NAMES,
  ANALYSIS_METHOD,
  HYBRID_AI_WEIGHT,
} from '@/lib/constants';
import type { SupportedLanguage } from '@/lib/constants';

/**
 * Merge static analysis, AI analysis, and summary data into final DimensionResult[].
 */
export function computeFinalScores(
  staticDims: PartialDimensionResult[],
  aiResult: AIAnalysisOutput | null,
  staticSummary: Omit<EvaluationSummary, 'language'>,
  language: SupportedLanguage
): { dimensions: DimensionResult[]; total_score: number } {
  // Index static results by key
  const staticMap = new Map<DimensionKey, PartialDimensionResult>();
  for (const dim of staticDims) {
    staticMap.set(dim.key, dim);
  }

  // Build full DimensionResult for each of the 7 keys
  const allKeys: DimensionKey[] = [
    'naming', 'comments', 'function_length', 'complexity',
    'structure', 'format', 'error_handling',
  ];

  const dimensions: DimensionResult[] = [];

  for (const key of allKeys) {
    const weight = DIMENSION_WEIGHTS[key];
    const method = ANALYSIS_METHOD[key];
    const staticResult = staticMap.get(key);
    let score: number;
    let issues = staticResult?.issues || [];

    switch (method) {
      case 'static': {
        // Pure static: use rule-based score directly
        score = staticResult?.score ?? 70;
        break;
      }

      case 'ai': {
        // Pure AI: use AI score, fall back to static or default
        const aiDim = aiResult?.[mapKeyToAIField(key)];
        if (aiDim && aiDim.score !== undefined) {
          score = aiDim.score;
          issues = [...issues, ...aiDim.issues];
        } else {
          score = staticResult?.score ?? 50;
        }
        break;
      }

      case 'hybrid': {
        // Hybrid: blend static + AI
        const staticScore = staticResult?.score ?? 50;
        const aiDim = aiResult?.[mapKeyToAIField(key)];
        const aiScore = aiDim?.score;

        if (aiScore !== undefined && aiScore !== null) {
          score = Math.round(
            HYBRID_AI_WEIGHT * aiScore + (1 - HYBRID_AI_WEIGHT) * staticScore
          );
          issues = [...issues, ...(aiDim?.issues || [])];
        } else {
          score = staticScore;
        }
        break;
      }

      default:
        score = 50;
    }

    const weighted = round(score * weight, 1);

    dimensions.push({
      key,
      name: DIMENSION_NAMES[key],
      score: clamp(score, 0, 100),
      weight,
      weighted,
      analysis_method: method,
      issues,
    });
  }

  // Compute total
  const total_score = round(
    dimensions.reduce((sum, d) => sum + d.weighted, 0),
    1
  );

  return { dimensions, total_score: clamp(total_score, 0, 100) };
}

type AIDimensionField = 'naming' | 'comments' | 'structure' | 'error_handling';

/**
 * Map DimensionKey to the field name in AIAnalysisOutput
 */
function mapKeyToAIField(key: DimensionKey): AIDimensionField {
  switch (key) {
    case 'naming':
      return 'naming';
    case 'comments':
      return 'comments';
    case 'structure':
      return 'structure';
    case 'error_handling':
      return 'error_handling';
    default:
      return 'structure'; // fallback, won't be used for non-AI keys
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round(n: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(n * factor) / factor;
}
