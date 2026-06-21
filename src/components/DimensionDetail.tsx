'use client';

import { useState } from 'react';
import type { DimensionResult, Issue } from '@/types/evaluation';

interface DimensionDetailProps {
  dimension: DimensionResult;
  defaultExpanded?: boolean;
}

const SEVERITY_CONFIG: Record<Issue['severity'], { label: string; color: string; bg: string }> = {
  critical: { label: '🔴 严重', color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
  medium: { label: '🟡 建议', color: '#FACC15', bg: 'rgba(250,204,21,0.1)' },
  optimization: { label: '🟢 优化', color: '#4ADE80', bg: 'rgba(74,222,128,0.1)' },
};

export default function DimensionDetail({ dimension, defaultExpanded = true }: DimensionDetailProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { name, score, weight, issues } = dimension;

  const barColor =
    score >= 90 ? '#4ADE80' :
    score >= 75 ? '#60A5FA' :
    score >= 60 ? '#FACC15' :
    score >= 40 ? '#FB923C' : '#EF4444';

  return (
    <div className="border border-white/[0.06] rounded-lg overflow-hidden bg-surface-raised transition-colors hover:border-white/[0.1]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-white/[0.02] transition-colors"
      >
        {/* Score bar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-text-primary">{name}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-muted">权重 {Math.round(weight * 100)}%</span>
              <span
                className="text-sm font-bold tabular-nums"
                style={{ color: barColor, fontFamily: "'JetBrains Mono', monospace" }}
              >
                {score}
              </span>
            </div>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${score}%`, background: barColor }}
            />
          </div>
        </div>

        {/* Expand arrow */}
        <svg
          className={`w-4 h-4 text-text-muted transition-transform duration-200 flex-shrink-0 ${
            expanded ? 'rotate-180' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && issues.length > 0 && (
        <div className="border-t border-white/[0.04] px-4 py-3 space-y-2 animate-fade-in">
          {issues.map((issue, i) => {
            const sev = SEVERITY_CONFIG[issue.severity];
            return (
              <div
                key={i}
                className="p-3 rounded-md text-sm"
                style={{ background: sev.bg }}
              >
                <div className="flex items-start gap-2 mb-1">
                  <span className="text-xs font-medium mt-0.5" style={{ color: sev.color }}>
                    {sev.label}
                  </span>
                  <span className="text-xs text-text-muted font-mono">{issue.location}</span>
                </div>
                <p className="text-text-primary text-sm mb-2">{issue.description}</p>

                {issue.before && issue.after && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div className="rounded bg-black/30 p-2 overflow-x-auto">
                      <div className="text-[10px] text-red-400/60 mb-1 uppercase tracking-wider">Before</div>
                      <pre className="text-xs text-text-secondary font-mono whitespace-pre">{issue.before}</pre>
                    </div>
                    <div className="rounded bg-black/30 p-2 overflow-x-auto">
                      <div className="text-[10px] text-green-400/60 mb-1 uppercase tracking-wider">After</div>
                      <pre className="text-xs text-green-300/80 font-mono whitespace-pre">{issue.after}</pre>
                    </div>
                  </div>
                )}

                {issue.rule_ref && (
                  <div className="mt-1.5 text-[10px] text-text-muted italic">
                    📎 {issue.rule_ref}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {expanded && issues.length === 0 && (
        <div className="border-t border-white/[0.04] px-4 py-4 text-center text-sm text-text-muted">
          ✅ 此维度未发现问题
        </div>
      )}
    </div>
  );
}
