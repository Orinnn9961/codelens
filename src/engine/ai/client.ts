/**
 * AI client — supports multiple providers for code analysis.
 *
 * Supported providers:
 *   - Anthropic (Claude)     → set ANTHROPIC_API_KEY
 *   - DeepSeek (OpenAI compat)→ set DEEPSEEK_API_KEY
 *
 * Auto-detection: if AI_PROVIDER is set, use it. Otherwise detect from which key is present.
 * Falls back gracefully when no API key is configured.
 */

import Anthropic from '@anthropic-ai/sdk';
import type { SupportedLanguage } from '@/lib/constants';
import type { AIAnalysisOutput, StaticAnalysisOutput } from '@/types/evaluation';
import { AI_MAX_TOKENS } from '@/lib/constants';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts';
import { parseAIResponse } from './response-parser';

// ---- Provider detection ----

type AIProvider = 'anthropic' | 'deepseek';

function detectProvider(): AIProvider | null {
  const explicit = process.env.AI_PROVIDER?.toLowerCase();
  if (explicit === 'anthropic' || explicit === 'deepseek') {
    return explicit;
  }

  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  if (deepseekKey && deepseekKey !== 'your_deepseek_key_here') {
    return 'deepseek';
  }

  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (anthropicKey && anthropicKey !== 'your_api_key_here') {
    return 'anthropic';
  }

  return null;
}

function getProviderWarning(): string | null {
  const provider = detectProvider();
  if (provider === 'deepseek') return null;
  if (provider === 'anthropic') return null;

  console.warn(
    '[CodeLens] No AI API key configured (set DEEPSEEK_API_KEY or ANTHROPIC_API_KEY). ' +
    'AI analysis disabled — using rule-based analysis only.'
  );
  return 'AI_API_KEY not configured. Using rule-based analysis only.';
}

// ---- Anthropic client (singleton) ----

let anthropicClient: Anthropic | null = null;

function getAnthropicClient(): Anthropic | null {
  if (anthropicClient) return anthropicClient;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    return null;
  }

  anthropicClient = new Anthropic({ apiKey });
  return anthropicClient;
}

async function callAnthropic(userPrompt: string): Promise<string> {
  const client = getAnthropicClient();
  if (!client) throw new Error('Anthropic client not initialized');

  const response = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
    max_tokens: AI_MAX_TOKENS,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt }],
  });

  return response.content[0]?.type === 'text' ? response.content[0].text : '';
}

// ---- DeepSeek client (OpenAI-compatible, no SDK needed) ----

const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

function getDeepSeekApiKey(): string | null {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key || key === 'your_deepseek_key_here') return null;
  return key;
}

async function callDeepSeek(userPrompt: string): Promise<string> {
  const apiKey = getDeepSeekApiKey();
  if (!apiKey) throw new Error('DeepSeek API key not configured');

  const response = await fetch(`${DEEPSEEK_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: AI_MAX_TOKENS,
      temperature: 0.1, // low temperature for consistent, deterministic output
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`DeepSeek API error (HTTP ${response.status}): ${errorBody.slice(0, 200)}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

// ---- Public API ----

export interface AIResult {
  success: boolean;
  data?: AIAnalysisOutput;
  error?: string;
  isFallback: boolean;
}

/**
 * Call the configured AI provider to perform semantic analysis.
 * Auto-detects Anthropic vs DeepSeek based on environment variables.
 * Returns a structured AIAnalysisOutput or a fallback with error info.
 */
export async function analyzeCodeWithAI(
  code: string,
  language: SupportedLanguage,
  staticResults: StaticAnalysisOutput
): Promise<AIResult> {
  const provider = detectProvider();
  const warning = getProviderWarning();

  if (!provider || warning) {
    return {
      success: false,
      error: warning || 'No AI provider configured.',
      isFallback: true,
    };
  }

  try {
    const userPrompt = buildUserPrompt(code, language, staticResults);

    let text: string;
    if (provider === 'deepseek') {
      text = await callDeepSeek(userPrompt);
    } else {
      text = await callAnthropic(userPrompt);
    }

    if (!text) {
      return {
        success: false,
        error: `${provider} returned empty response.`,
        isFallback: true,
      };
    }

    const parsed = parseAIResponse(text);

    if (!parsed) {
      return {
        success: false,
        error: `Failed to parse ${provider} response as JSON.`,
        isFallback: true,
      };
    }

    return {
      success: true,
      data: parsed,
      isFallback: false,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : `Unknown ${provider} API error`;
    return {
      success: false,
      error: message,
      isFallback: true,
    };
  }
}

/**
 * Generate a fallback AIAnalysisOutput using heuristics based on static analysis.
 * Used when AI is unavailable.
 */
export function buildFallbackAIResult(
  staticResults: StaticAnalysisOutput
): AIAnalysisOutput {
  const { summary } = staticResults;

  let commentScore = 50;
  if (summary.total_functions === 0) commentScore = 80;
  else if (summary.avg_function_length < 20) commentScore = 65;

  let structureScore = 70;
  if (summary.avg_function_length > 80) structureScore = 35;
  else if (summary.avg_function_length > 40) structureScore = 50;
  else if (summary.avg_function_length <= 20) structureScore = 85;

  const provider = detectProvider();
  const hint = provider
    ? `配置了 ${provider} 但调用失败`
    : '未配置 AI API Key（设置 DEEPSEEK_API_KEY 或 ANTHROPIC_API_KEY）';

  return {
    naming: { score: 70, issues: [] },
    comments: { score: commentScore, issues: [] },
    structure: { score: structureScore, issues: [] },
    error_handling: { score: 50, issues: [] },
    overall_comment:
      `AI 分析暂不可用（${hint}）。以上分数基于静态规则分析，语义维度为保守估计。`,
  };
}
