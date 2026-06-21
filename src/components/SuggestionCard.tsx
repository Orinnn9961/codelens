'use client';

import type { Issue } from '@/types/evaluation';

interface SuggestionCardProps {
  issue: Issue;
  language?: string;
}

const SEVERITY_COLORS: Record<Issue['severity'], string> = {
  critical: 'border-l-red-500',
  medium: 'border-l-yellow-500',
  optimization: 'border-l-green-500',
};

const SEVERITY_LABELS: Record<Issue['severity'], string> = {
  critical: '严重',
  medium: '建议',
  optimization: '优化',
};

export default function SuggestionCard({ issue }: SuggestionCardProps) {
  const borderColor = SEVERITY_COLORS[issue.severity];

  return (
    <div className={`border-l-2 ${borderColor} bg-surface-raised rounded-r-lg p-4 transition-all hover:bg-white/[0.02]`}>
      <div className="flex items-start gap-2 mb-2">
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            issue.severity === 'critical'
              ? 'bg-red-500/10 text-red-400'
              : issue.severity === 'medium'
              ? 'bg-yellow-500/10 text-yellow-400'
              : 'bg-green-500/10 text-green-400'
          }`}
        >
          {SEVERITY_LABELS[issue.severity]}
        </span>
        <span className="text-xs text-text-muted font-mono">{issue.location}</span>
      </div>

      <p className="text-sm text-text-primary mb-3">{issue.description}</p>

      {issue.before && issue.after && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-md bg-black/30 overflow-hidden">
            <div className="px-2 py-1 bg-red-500/10 border-b border-red-500/10">
              <span className="text-[10px] text-red-400/60 uppercase tracking-wider">Before</span>
            </div>
            <pre className="p-2 text-xs text-text-secondary font-mono whitespace-pre-wrap overflow-x-auto">
              {issue.before}
            </pre>
          </div>
          <div className="rounded-md bg-black/30 overflow-hidden">
            <div className="px-2 py-1 bg-green-500/10 border-b border-green-500/10">
              <span className="text-[10px] text-green-400/60 uppercase tracking-wider">After</span>
            </div>
            <pre className="p-2 text-xs text-green-300/80 font-mono whitespace-pre-wrap overflow-x-auto">
              {issue.after}
            </pre>
          </div>
        </div>
      )}

      {issue.rule_ref && (
        <div className="mt-2 text-[10px] text-text-muted italic">📎 {issue.rule_ref}</div>
      )}
    </div>
  );
}
