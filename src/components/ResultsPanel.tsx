'use client';

import type { EvaluationResponse } from '@/types/evaluation';
import ScoreCard from './ScoreCard';
import RadarChart from './RadarChart';
import DimensionDetail from './DimensionDetail';

interface ResultsPanelProps {
  result: EvaluationResponse;
}

export default function ResultsPanel({ result }: ResultsPanelProps) {
  const { total_score, grade, overall_comment, dimensions, summary, error } = result;

  const allIssues = dimensions
    .flatMap(d => d.issues)
    .sort((a, b) => {
      const order = { critical: 0, medium: 1, optimization: 2 };
      return order[a.severity] - order[b.severity];
    });

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Top row: ScoreCard + RadarChart */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1">
          <ScoreCard totalScore={total_score} grade={grade} summary={summary} />
        </div>
        <div className="md:col-span-2">
          <RadarChart dimensions={dimensions} />
        </div>
      </div>

      {/* AI warning banner */}
      {error && (
        <div className="px-4 py-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-sm text-yellow-300/80">
          ⚠️ {error}
        </div>
      )}

      {/* Overall comment */}
      <div className="p-4 bg-surface-raised rounded-lg border border-white/[0.06]">
        <p className="text-sm text-text-secondary leading-relaxed">{overall_comment}</p>
      </div>

      {/* Dimension details */}
      <div>
        <h3 className="text-sm font-semibold text-text-secondary mb-3 uppercase tracking-wider">
          维度详情
        </h3>
        <div className="space-y-2">
          {dimensions.map(dim => (
            <DimensionDetail key={dim.key} dimension={dim} />
          ))}
        </div>
      </div>

      {/* All issues list */}
      {allIssues.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-text-secondary mb-3 uppercase tracking-wider">
            改进建议 ({allIssues.length})
          </h3>
          <div className="space-y-3">
            {allIssues.map((issue, i) => (
              <div key={i} className="animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
                <SuggestionCard issue={issue} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Import at bottom to avoid circular issues
import SuggestionCard from './SuggestionCard';
