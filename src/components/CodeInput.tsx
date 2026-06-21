'use client';

import dynamic from 'next/dynamic';
import { useCallback } from 'react';

// Monaco Editor must be dynamically imported with SSR disabled
const MonacoEditor = dynamic(() => import('@monaco-editor/react').then(m => m.default), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] bg-[#1E1E1E] rounded-lg flex items-center justify-center text-text-muted">
      Loading editor...
    </div>
  ),
});

interface CodeInputProps {
  inputMethod: 'paste' | 'github_url';
  code: string;
  onCodeChange: (code: string) => void;
  language: string;
  onLanguageChange: (lang: string) => void;
  url: string;
  onUrlChange: (url: string) => void;
  onEvaluate: () => void;
  isLoading: boolean;
  githubLoading?: boolean;
}

const LANGUAGES = [
  { value: '', label: '自动检测' },
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'java', label: 'Java' },
  { value: 'go', label: 'Go' },
];

const MONACO_LANG_MAP: Record<string, string> = {
  python: 'python',
  javascript: 'javascript',
  typescript: 'typescript',
  java: 'java',
  go: 'go',
};

export default function CodeInput({
  inputMethod,
  code,
  onCodeChange,
  language,
  onLanguageChange,
  url,
  onUrlChange,
  onEvaluate,
  isLoading,
  githubLoading = false,
}: CodeInputProps) {
  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      onCodeChange(value || '');
    },
    [onCodeChange]
  );

  const canEvaluate = inputMethod === 'paste'
    ? code.trim().length > 0
    : url.trim().length > 0 || code.trim().length > 0;

  return (
    <div className="space-y-3">
      {inputMethod === 'github_url' ? (
        <div className="relative">
          <input
            type="text"
            value={url}
            onChange={e => onUrlChange(e.target.value)}
            placeholder="https://github.com/owner/repo/blob/main/src/example.py"
            className="w-full px-4 py-3 bg-surface-raised border border-white/10 rounded-lg text-text-primary font-mono text-sm placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
            disabled={isLoading}
          />
          {githubLoading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      ) : null}

      <div className="relative group">
        <div className="absolute inset-0 rounded-lg ring-1 ring-white/[0.06] pointer-events-none z-10" />
        <MonacoEditor
          height="400px"
          language={language ? MONACO_LANG_MAP[language] || 'plaintext' : 'plaintext'}
          value={code}
          onChange={handleEditorChange}
          theme="vs-dark"
          loading={
            <div className="h-[400px] bg-[#1E1E1E] rounded-lg flex items-center justify-center text-text-muted">
              Loading editor...
            </div>
          }
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            lineNumbers: 'on',
            renderLineHighlight: 'line',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            padding: { top: 16, bottom: 16 },
            bracketPairColorization: { enabled: true },
            automaticLayout: true,
            tabSize: 4,
            insertSpaces: true,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            renderWhitespace: 'selection',
          }}
        />
        {!code && inputMethod === 'paste' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
            <p className="text-text-muted text-sm">
              在此粘贴代码，或切换到「🔗 GitHub URL」输入仓库地址...
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <select
          value={language}
          onChange={e => onLanguageChange(e.target.value)}
          className="px-3 py-2 bg-surface-raised border border-white/10 rounded-md text-text-secondary text-sm focus:outline-none focus:border-accent cursor-pointer"
          disabled={isLoading}
        >
          {LANGUAGES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>

        <button
          onClick={onEvaluate}
          disabled={!canEvaluate || isLoading}
          className={`ml-auto px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
            canEvaluate && !isLoading
              ? 'bg-accent text-white shadow-lg shadow-accent/20 hover:bg-accent/90 hover:shadow-accent/30 active:scale-[0.98]'
              : 'bg-white/5 text-text-muted cursor-not-allowed'
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              🚀 开始评估
            </>
          )}
        </button>
      </div>
    </div>
  );
}
