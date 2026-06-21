'use client';

import { useState, useCallback, useRef } from 'react';
import type { EvaluationResponse } from '@/types/evaluation';
import { fetchGitHubCode } from '@/lib/github';
import InputMethodTabs from '@/components/InputMethodTabs';
import CodeInput from '@/components/CodeInput';
import ResultsPanel from '@/components/ResultsPanel';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function Home() {
  // Input state
  const [inputMethod, setInputMethod] = useState<'paste' | 'github_url'>('paste');
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('');
  const [url, setUrl] = useState('');

  // Loading state
  const [isLoading, setIsLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('parsing');

  // Result state
  const [result, setResult] = useState<EvaluationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Abort controller for in-flight requests
  const abortRef = useRef<AbortController | null>(null);

  const handleEvaluate = useCallback(async () => {
    // Cancel any in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setIsLoading(true);

    try {
      let evalCode = code;
      let evalLanguage = language || undefined;

      // If GitHub URL, fetch code first
      if (inputMethod === 'github_url' && url) {
        setLoadingStage('parsing');
        setGithubLoading(true);
        try {
          const fetched = await fetchGitHubCode(url);
          evalCode = fetched.code;
          if (!evalLanguage && fetched.language) {
            evalLanguage = fetched.language;
          }
        } catch {
          setError('无法获取 GitHub 文件。请确认仓库是公开的，URL 格式正确。');
          setIsLoading(false);
          setGithubLoading(false);
          return;
        }
        setGithubLoading(false);
      }

      // Stage: Analyzing (server handles static+AI+scoring internally)
      setLoadingStage('static');

      // Call API
      setLoadingStage('ai');
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input_type: inputMethod,
          code: evalCode,
          language: evalLanguage,
          url: inputMethod === 'github_url' ? url : undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Evaluation failed');
      }

      // Scoring is done server-side before response — show final stage
      setLoadingStage('scoring');
      const data: EvaluationResponse = await response.json();
      setResult(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // Request was cancelled — do nothing
        return;
      }
      setError(err instanceof Error ? err.message : '评估失败，请重试');
    } finally {
      setIsLoading(false);
    }
  }, [code, language, url, inputMethod]);

  const handleMethodChange = useCallback((method: 'paste' | 'github_url') => {
    setInputMethod(method);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen bg-surface">
      {/* Loading overlay */}
      <LoadingOverlay isLoading={isLoading} stage={loadingStage} />

      {/* Header */}
      <header className="border-b border-white/[0.04] bg-surface-raised/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-text-primary tracking-tight">
              🔍 CodeLens
            </h1>
            <p className="text-xs text-text-muted">AI 代码可读性评估</p>
          </div>
          <div className="text-xs text-text-muted">
            7 维度 · 混合分析 · Claude 驱动
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Input section */}
        <section>
          <div className="space-y-4">
            <InputMethodTabs active={inputMethod} onChange={handleMethodChange} />
            <CodeInput
              inputMethod={inputMethod}
              code={code}
              onCodeChange={setCode}
              language={language}
              onLanguageChange={setLanguage}
              url={url}
              onUrlChange={setUrl}
              onEvaluate={handleEvaluate}
              isLoading={isLoading}
              githubLoading={githubLoading}
            />
          </div>
        </section>

        {/* Error display */}
        {error && (
          <div className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Results section */}
        {result && !isLoading && (
          <section>
            <ResultsPanel result={result} />
          </section>
        )}

        {/* Empty state */}
        {!result && !isLoading && !error && (
          <section className="text-center py-16">
            <div className="text-5xl mb-4 opacity-30">📊</div>
            <h2 className="text-lg font-medium text-text-secondary mb-2">
              准备好评估代码了吗？
            </h2>
            <p className="text-sm text-text-muted max-w-md mx-auto">
              粘贴代码或输入 GitHub URL，AI 将从命名、注释、复杂度、结构等 7 个维度评估可读性，并给出具体的改进建议。
            </p>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.04] mt-16 py-6 text-center">
        <p className="text-xs text-text-muted">
          CodeLens — AI 驱动的代码可读性评估工具 · Built with Next.js + Claude
        </p>
      </footer>
    </div>
  );
}
