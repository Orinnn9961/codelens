'use client';

interface DiffViewerProps {
  before: string;
  after: string;
  language?: string;
}

export default function DiffViewer({ before, after, language = 'plaintext' }: DiffViewerProps) {
  if (!before && !after) return null;

  return (
    <div className="grid grid-cols-2 gap-0 rounded-md overflow-hidden border border-white/[0.06] text-xs">
      {/* Before pane */}
      <div className="bg-red-950/20 border-r border-white/[0.04]">
        <div className="px-3 py-1.5 bg-red-950/30 border-b border-white/[0.04]">
          <span className="text-[10px] text-red-400/70 uppercase tracking-wider font-medium">Before</span>
        </div>
        <pre className="p-3 font-mono text-red-300/70 whitespace-pre-wrap overflow-x-auto">
          {before || '(none)'}
        </pre>
      </div>

      {/* After pane */}
      <div className="bg-green-950/20">
        <div className="px-3 py-1.5 bg-green-950/30 border-b border-white/[0.04]">
          <span className="text-[10px] text-green-400/70 uppercase tracking-wider font-medium">After</span>
        </div>
        <pre className="p-3 font-mono text-green-300/70 whitespace-pre-wrap overflow-x-auto">
          {after || '(none)'}
        </pre>
      </div>
    </div>
  );
}
