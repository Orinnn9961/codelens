'use client';

interface LoadingOverlayProps {
  isLoading: boolean;
  stage: string;
}

const STAGES = [
  { key: 'parsing', label: '解析代码结构…' },
  { key: 'static', label: '执行静态分析…' },
  { key: 'ai', label: 'AI 语义分析中…' },
  { key: 'scoring', label: '计算评分…' },
];

export default function LoadingOverlay({ isLoading, stage }: LoadingOverlayProps) {
  if (!isLoading) return null;

  const currentIndex = STAGES.findIndex(s => s.key === stage);
  const progress = ((currentIndex + 1) / STAGES.length) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 backdrop-blur-sm">
      <div className="bg-surface-raised rounded-xl border border-white/[0.08] p-8 w-80 shadow-2xl animate-fade-in">
        {/* Spinner */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="w-12 h-12 border-2 border-white/10 rounded-full" />
            <div className="absolute top-0 left-0 w-12 h-12 border-2 border-accent rounded-full border-t-transparent animate-spin" />
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-white/5 rounded-full mb-4 overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Stage labels */}
        <div className="space-y-1.5">
          {STAGES.map((s, i) => {
            const isActive = i === currentIndex;
            const isDone = i < currentIndex;

            return (
              <div
                key={s.key}
                className={`flex items-center gap-2 text-xs transition-colors ${
                  isActive
                    ? 'text-accent font-medium'
                    : isDone
                    ? 'text-green-400/60'
                    : 'text-text-muted'
                }`}
              >
                <span className="w-4 text-center">
                  {isDone ? '✓' : isActive ? '●' : '○'}
                </span>
                {s.label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
