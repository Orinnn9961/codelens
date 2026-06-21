'use client';

import { useEffect, useState } from 'react';
import type { Grade, EvaluationSummary } from '@/types/evaluation';
import { gradeToColor } from '@/engine/grader';

interface ScoreCardProps {
  totalScore: number;
  grade: Grade;
  summary: EvaluationSummary;
}

export default function ScoreCard({ totalScore, grade, summary }: ScoreCardProps) {
  const [displayScore, setDisplayScore] = useState(0);

  // Count-up animation
  useEffect(() => {
    const duration = 600;
    const startTime = performance.now();
    let rafId: number;

    function animate(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(totalScore * eased));

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      }
    }

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [totalScore]);

  const color = gradeToColor(grade);

  return (
    <div className="flex flex-col items-center p-8 bg-surface-raised rounded-xl border border-white/[0.06] animate-slide-up">
      {/* Grade badge */}
      <div
        className="text-xs font-bold px-3 py-1 rounded-full mb-3 tracking-wider uppercase"
        style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}
      >
        {grade}
      </div>

      {/* Score */}
      <div className="relative">
        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60" cy="60" r="52"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-white/5"
          />
          <circle
            cx="60" cy="60" r="52"
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${(displayScore / 100) * 327} 327`}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="text-4xl font-bold tabular-nums"
            style={{ color, fontFamily: "'JetBrains Mono', monospace" }}
          >
            {displayScore}
          </span>
        </div>
      </div>

      {/* Summary info */}
      <div className="mt-4 flex gap-4 text-xs text-text-muted">
        <span>{summary.total_lines} 行</span>
        <span>{summary.total_functions} 函数</span>
        <span>⌀{summary.avg_function_length}行/函数</span>
      </div>
      <div className="mt-1 text-xs text-text-muted capitalize">
        {summary.language}
      </div>
    </div>
  );
}
