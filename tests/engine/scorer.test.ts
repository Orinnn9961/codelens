import { describe, it, expect } from 'vitest';
import { scoreToGrade } from '../../src/engine/grader';
import { computeFinalScores } from '../../src/engine/scorer';
import type { PartialDimensionResult, AIAnalysisOutput } from '../../src/types/evaluation';

describe('Grade mapping', () => {
  it('maps 95+ to A+', () => {
    expect(scoreToGrade(95)).toBe('A+');
    expect(scoreToGrade(100)).toBe('A+');
  });

  it('maps 90-94 to A', () => {
    expect(scoreToGrade(90)).toBe('A');
    expect(scoreToGrade(94)).toBe('A');
  });

  it('maps 80-89 to B', () => {
    expect(scoreToGrade(80)).toBe('B');
    expect(scoreToGrade(89)).toBe('B');
  });

  it('maps 70-79 to C', () => {
    expect(scoreToGrade(70)).toBe('C');
    expect(scoreToGrade(79)).toBe('C');
  });

  it('maps 60-69 to D', () => {
    expect(scoreToGrade(60)).toBe('D');
    expect(scoreToGrade(69)).toBe('D');
  });

  it('maps below 60 to F', () => {
    expect(scoreToGrade(59)).toBe('F');
    expect(scoreToGrade(0)).toBe('F');
  });
});

describe('Scoring engine', () => {
  const makeStaticDims = (scores: Record<string, number>): PartialDimensionResult[] => {
    const keys = ['naming', 'function_length', 'complexity', 'format', 'error_handling'];
    return keys.map(key => ({
      key: key as any,
      score: scores[key] || 70,
      issues: [],
    }));
  };

  it('computes correct weighted total', () => {
    const staticDims = makeStaticDims({
      naming: 80,
      function_length: 80,
      complexity: 80,
      format: 80,
      error_handling: 80,
    });

    const aiData: AIAnalysisOutput = {
      naming: { score: 80, issues: [] },
      comments: { score: 80, issues: [] },
      structure: { score: 80, issues: [] },
      error_handling: { score: 80, issues: [] },
      overall_comment: 'Good',
    };

    const { total_score } = computeFinalScores(
      staticDims,
      aiData,
      { total_lines: 10, total_functions: 1, avg_function_length: 5, avg_complexity: 2 },
      'python'
    );

    // All dimensions 80 → total should be 80
    expect(total_score).toBe(80);
  });

  it('returns 7 dimensions', () => {
    const staticDims = makeStaticDims({});
    const aiData: AIAnalysisOutput = {
      overall_comment: 'Test',
    };

    const { dimensions } = computeFinalScores(
      staticDims,
      aiData,
      { total_lines: 10, total_functions: 1, avg_function_length: 5, avg_complexity: 2 },
      'python'
    );

    expect(dimensions).toHaveLength(7);
  });

  it('handles missing AI data gracefully', () => {
    const staticDims = makeStaticDims({});

    const { dimensions, total_score } = computeFinalScores(
      staticDims,
      null,
      { total_lines: 10, total_functions: 1, avg_function_length: 5, avg_complexity: 2 },
      'python'
    );

    expect(dimensions).toHaveLength(7);
    expect(total_score).toBeGreaterThan(0);
    expect(total_score).toBeLessThanOrEqual(100);
  });
});
