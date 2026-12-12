import { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  FilePlus2,
  FileText,
  GitCompareArrows,
  Globe,
  Languages,
  Mic,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { AiCoreOrb3D } from '../animation/AiCoreOrb3D';
import type { BrowserTab } from '../types/browser';
import { extractHost } from '../vault/storage';

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modeLabel?: string;
}

interface NeonAiScreenProps {
  activeTab: BrowserTab;
  allTabs: BrowserTab[];
  aiAvailable: boolean;
  aiEnabled: boolean;
  pendingExplainText: string;
  pendingAskPrompt: string;
  pendingTranslateTrigger: number;
  onClearPendingExplain: () => void;
  onClearPendingAsk: () => void;
  onRunSearchQuery: (query: string) => void;
  onToggleAiEnabled: (enabled: boolean) => void;
  onSaveAnswerToNote?: (title: string, body: string, sourceUrl?: string) => void;
}

const LANGUAGES = [
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Korean',
  'Hindi',
  'Sinhala',
  'Tamil',
  'Arabic',
  'Portuguese',
  'Chinese (Simplified)',
  'Italian',
];

export function NeonAiScreen({
  activeTab,
  allTabs,
  aiAvailable,
  aiEnabled,
  pendingExplainText,
  pendingAskPrompt,
  pendingTranslateTrigger,
  onClearPendingExplain,
  onClearPendingAsk,
  onRunSearchQuery,
  onToggleAiEnabled,
  onSaveAnswerToNote,
}: NeonAiScreenProps) {
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('Spanish');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [comparePickerOpen, setComparePickerOpen] = useState(false);
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);

  const indexedTabs = allTabs.filter((t) => Boolean(t.url && t.extracted?.plainText));

  const callDragonAi = async (
    mode:
      | 'summarize'
      | 'ask'
      | 'explain'
      | 'translate'
      | 'reading_assist'
      | 'smart_search'
      | 'compare_tabs'
      | 'research',
    customPrompt?: string,
    selectedText?: string,
    compareTabsList?: BrowserTab[]
  ) => {
    setError(null);
    setLoading(true);

    const labelMap: Record<typeof mode, string> = {
      summarize: 'Summarize current webpage',
      ask: customPrompt || 'Ask about page',
      explain: `Explain selection: "${(selectedText || customPrompt || '').slice(0, 80)}"`,
      translate: `Translate page to ${targetLanguage}`,
      reading_assist: 'Reading assistance & key takeaways',
      smart_search: `Ask GREEN DRAGON AI: ${customPrompt || ''}`,
      compare_tabs: `Compare ${compareTabsList?.length ?? 0} open tabs`,
      research: `Research mode: ${customPrompt || activeTab.title || 'Current topic'}`,
    };

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: labelMap[mode],
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const response = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: customPrompt ?? prompt,
          selectedText: selectedText ?? '',
          targetLanguage,
          pageTitle: activeTab.title,
          pageUrl: activeTab.url,
          pageContent: activeTab.extracted?.plainText || '',
          comparedTabs: compareTabsList?.map((t) => ({
            title: t.title || extractHost(t.url),
            url: t.url,
            excerpt: t.extracted?.plainText?.slice(0, 3500) || '',
          })),
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || data.error) {
        throw new Error(data.error || 'GREEN DRAGON AI request failed.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'No response returned.',
          modeLabel: mode === 'translate' ? targetLanguage : mode.replace('_', ' '),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach GREEN DRAGON AI.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingExplainText && aiEnabled) {
      callDragonAi('explain', pendingExplainText, pendingExplainText);
      onClearPendingExplain();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingExplainText]);

  useEffect(() => {
    if (pendingAskPrompt && aiEnabled) {
      callDragonAi(activeTab.url ? 'ask' : 'smart_search', pendingAskPrompt);
      onClearPendingAsk();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAskPrompt]);

  useEffect(() => {
    if (pendingTranslateTrigger > 0 && aiEnabled && activeTab.url && activeTab.extracted?.plainText) {
      callDragonAi('translate');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingTranslateTrigger]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    const text = prompt.trim();
    setPrompt('');
    callDragonAi(activeTab.url ? 'ask' : 'smart_search', text);
  };

  const handleVoicePrompt = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice recognition is not supported by this browser engine.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = navigator.language || 'en-US';
      setListening(true);
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript;
        if (transcript) {
          setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const toggleCompareTab = (id: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 4
          ? [...prev, id]
          : prev
    );
  };

  const runCompareSelectedTabs = () => {
    const chosen = indexedTabs.filter((t) => selectedCompareIds.includes(t.id));
    if (chosen.length < 2) return;
    setComparePickerOpen(false);
    callDragonAi('compare_tabs', prompt.trim() || undefined, undefined, chosen);
  };

  const hasPageContext = Boolean(activeTab.url && activeTab.extracted?.plainText);

  return (
    <div className="relative z-10 flex h-full w-full flex-col overflow-hidden px-4 py-6 pb-20 sm:px-8 lg:pb-6">
      <div className="mx-auto flex h-full w-full max-w-4xl flex-col">
        {/* Holographic Dragon Eye AI Header */}
        <div className="nx-holo-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <AiCoreOrb3D size="md" thinking={loading} disabled={!aiEnabled} />
            <div>
              <h1 className="font-display text-xl font-extrabold text-zinc-50 sm:text-2xl">
                GREEN DRAGON AI
              </h1>
              <p className="mt-0.5 text-xs text-emerald-300/85">
                {loading
                  ? 'Synthesizing live webpage intelligence...'
                  : 'Summarize, translate, compare tabs, and research · Core browsing works offline of AI'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/50 px-3 py-2 text-xs text-zinc-300 hover:bg-emerald-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleAiEnabled(!aiEnabled)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                aiEnabled
                  ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  : 'border border-zinc-700 bg-zinc-900 text-zinc-400'
              }`}
            >
              {aiEnabled ? 'AI Active' : 'AI Disabled'}
            </button>
          </div>
        </div>

        {/* Active Page Context Bar */}
        <div className="nx-glass mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
          <div className="flex min-w-0 items-center gap-2.5">
            <Globe className="h-4 w-4 shrink-0 text-emerald-400" />
            <div className="min-w-0">
              <p className="truncate font-medium text-zinc-100">
                {activeTab.url ? activeTab.title || extractHost(activeTab.url) : 'No active webpage open'}
              </p>
              <p className="truncate font-mono text-[11px] text-zinc-400">
                {hasPageContext
                  ? `${extractHost(activeTab.url)} · ${activeTab.extracted?.wordCount ?? 0} words indexed`
                  : 'Open any website to enable summaries, page Q&A, translation, and tab comparisons'}
              </p>
            </div>
          </div>

          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            aria-label="Target translation language"
            className="rounded-xl border border-emerald-400/25 bg-black/65 px-3 py-1.5 text-xs text-zinc-100 focus:border-emerald-400 focus:outline-none"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang} className="bg-[#06100b]">
                {lang}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Webpage & Multi-Tab Actions */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <button
            type="button"
            disabled={!aiEnabled || !hasPageContext || loading}
            onClick={() => callDragonAi('summarize')}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-[#071810] px-2.5 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:border-emerald-300/50 hover:bg-emerald-500/15 disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5 text-emerald-400" />
            <span>Summarize</span>
          </button>
          <button
            type="button"
            disabled={!aiEnabled || !hasPageContext || loading}
            onClick={() => callDragonAi('translate')}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-[#071810] px-2.5 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:border-emerald-300/50 hover:bg-emerald-500/15 disabled:opacity-40"
          >
            <Languages className="h-3.5 w-3.5 text-lime-400" />
            <span>Translate</span>
          </button>
          <button
            type="button"
            disabled={!aiEnabled || !hasPageContext || loading}
            onClick={() => callDragonAi('reading_assist')}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-[#071810] px-2.5 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:border-emerald-300/50 hover:bg-emerald-500/15 disabled:opacity-40"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            <span>Reading Guide</span>
          </button>
          <button
            type="button"
            disabled={!aiEnabled || indexedTabs.length < 2 || loading}
            onClick={() => {
              setSelectedCompareIds(indexedTabs.slice(0, 2).map((t) => t.id));
              setComparePickerOpen((v) => !v);
            }}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-[#071810] px-2.5 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:border-emerald-300/50 hover:bg-emerald-500/15 disabled:opacity-40"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-lime-400" />
            <span>Compare Tabs</span>
          </button>
          <button
            type="button"
            disabled={!aiEnabled || loading}
            onClick={() =>
              callDragonAi(
                'research',
                prompt.trim() || activeTab.title || 'Emerging Android browser security architectures'
              )
            }
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-[#071810] px-2.5 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:border-emerald-300/50 hover:bg-emerald-500/15 disabled:opacity-40"
          >
            <Compass className="h-3.5 w-3.5 text-emerald-400" />
            <span>Research</span>
          </button>
          <button
            type="button"
            disabled={!aiEnabled || loading}
            onClick={() =>
              callDragonAi(
                'smart_search',
                activeTab.title && activeTab.url ? activeTab.title : 'Latest advances in mobile privacy'
              )
            }
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/25 bg-[#071810] px-2.5 py-2.5 text-xs font-medium text-zinc-100 transition-all hover:border-emerald-300/50 hover:bg-emerald-500/15 disabled:opacity-40"
          >
            <Search className="h-3.5 w-3.5 text-lime-400" />
            <span>Smart Queries</span>
          </button>
        </div>

        {/* Multi-Tab Comparison Selector */}
        {comparePickerOpen && indexedTabs.length >= 2 && (
          <div className="nx-holo-card mt-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-emerald-200">
                Select 2 to 4 open tabs to compare side by side
              </p>
              <button
                type="button"
                disabled={selectedCompareIds.length < 2 || loading}
                onClick={runCompareSelectedTabs}
                className="nx-glow-btn rounded-xl px-3.5 py-1.5 text-xs font-bold disabled:opacity-40"
              >
                Compare {selectedCompareIds.length} Tabs
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {indexedTabs.map((tab) => {
                const chosen = selectedCompareIds.includes(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => toggleCompareTab(tab.id)}
                    className={`max-w-[220px] truncate rounded-xl border px-3 py-1.5 text-xs transition-all ${
                      chosen
                        ? 'border-lime-300/60 bg-emerald-500/25 text-lime-200'
                        : 'border-emerald-500/20 bg-black/55 text-zinc-300'
                    }`}
                  >
                    {tab.title || extractHost(tab.url)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!aiAvailable && (
          <div className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-950/25 px-4 py-3 text-xs text-amber-200">
            Cloud AI backend key is not configured right now. GREEN DRAGON core browsing, Shield, and Vault continue working normally.
          </div>
        )}

        {/* Holographic Conversation Feed */}
        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="nx-holo-card flex h-full min-h-[200px] flex-col items-center justify-center rounded-3xl p-8 text-center">
              <AiCoreOrb3D size="lg" thinking={loading} disabled={!aiEnabled} />
              <h2 className="mt-5 font-display text-lg font-bold text-zinc-50">
                GREEN DRAGON Webpage Intelligence
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-zinc-400">
                Summarize articles, compare multiple open tabs, launch deep research briefs, or speak a question with voice input.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-emerald-500 to-lime-400 font-semibold text-black shadow-[0_8px_20px_-8px_rgba(74,222,128,0.6)]'
                      : 'nx-holo-card text-zinc-100'
                  }`}
                >
                  {msg.modeLabel && (
                    <p className="mb-1.5 text-[11px] font-semibold capitalize text-lime-300">
                      {msg.modeLabel}
                    </p>
                  )}
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                  {msg.role === 'assistant' && (
                    <div className="mt-3 flex flex-wrap gap-3 border-t border-emerald-500/15 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onRunSearchQuery(msg.text.slice(0, 90))}
                        className="text-xs font-medium text-emerald-300 hover:underline"
                      >
                        Search topic on web
                      </button>
                      {onSaveAnswerToNote && (
                        <button
                          type="button"
                          onClick={() =>
                            onSaveAnswerToNote(
                              `AI: ${msg.modeLabel || 'Research Brief'}`,
                              msg.text,
                              activeTab.url || undefined
                            )
                          }
                          className="flex items-center gap-1 text-xs font-medium text-lime-300 hover:underline"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />
                          <span>Save to Notes</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="nx-holo-card inline-flex items-center gap-3 rounded-2xl px-4 py-3 text-xs text-emerald-200">
              <AiCoreOrb3D size="sm" thinking />
              <span>GREEN DRAGON AI is thinking...</span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-500/35 bg-red-950/35 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}
        </div>

        {/* Glowing Prompt Input with Voice Mic */}
        <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
          <div className="nx-holo-pill nx-glow-ring flex flex-1 items-center gap-2 rounded-full px-4 py-1.5">
            <input
              type="text"
              disabled={!aiEnabled || loading}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                hasPageContext
                  ? 'Ask a question about this webpage...'
                  : 'Ask GREEN DRAGON AI anything...'
              }
              className="flex-1 bg-transparent py-2 text-sm text-zinc-100 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              disabled={!aiEnabled || loading}
              onClick={handleVoicePrompt}
              aria-label="Voice input for GREEN DRAGON AI"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                listening
                  ? 'bg-emerald-500/30 text-lime-300'
                  : 'text-emerald-400 hover:bg-emerald-500/15'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
          </div>
          <button
            type="submit"
            disabled={!aiEnabled || loading || !prompt.trim()}
            aria-label="Send message to GREEN DRAGON AI"
            className="nx-glow-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
