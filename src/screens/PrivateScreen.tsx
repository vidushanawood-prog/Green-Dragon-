import { EyeOff, Flame, Info, Plus, ShieldCheck } from 'lucide-react';
import { SiteFavicon } from '../components/SiteFavicon';
import type { BrowserTab } from '../types/browser';
import { extractHost } from '../vault/storage';

interface PrivateScreenProps {
  privateTabs: BrowserTab[];
  onOpenNewPrivateTab: () => void;
  onSelectTab: (id: string) => void;
  onBurnAllPrivateTabs: () => void;
}

export function PrivateScreen({
  privateTabs,
  onOpenNewPrivateTab,
  onSelectTab,
  onBurnAllPrivateTabs,
}: PrivateScreenProps) {
  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl">
        <div className="rounded-3xl border border-zinc-400/30 bg-gradient-to-br from-zinc-950/95 via-[#07110d]/95 to-black p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_42px_rgba(0,0,0,0.75)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-zinc-900 to-black text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.2)]">
                <EyeOff className="h-7 w-7" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-50">
                  Private Browsing
                </h1>
                <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                  {privateTabs.length} active private {privateTabs.length === 1 ? 'tab' : 'tabs'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {privateTabs.length > 0 && (
                <button
                  type="button"
                  onClick={onBurnAllPrivateTabs}
                  className="flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-950/35 px-4 py-2.5 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/20"
                >
                  <Flame className="h-4 w-4" />
                  <span>Burn All Private Tabs</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNewPrivateTab}
                className="nx-glow-btn flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-black"
              >
                <Plus className="h-4 w-4" />
                <span>New Private Tab</span>
              </button>
            </div>
          </div>

          {/* Transparent, Honest Privacy Disclosure */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-500/15 bg-black/50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <span>What GREEN DRAGON keeps off your device</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-zinc-300">
                <li>• Pages opened in Private tabs are never saved to Browsing History.</li>
                <li>• Private tabs are excluded from session restoration on restart.</li>
                <li>• GREEN DRAGON Shield ad and tracker protection remains active by default.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-black/50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                <Info className="h-4 w-4 text-zinc-400" />
                <span>What Private Mode does not hide</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-zinc-400">
                <li>• Websites you visit can still see your IP address and sign-ins.</li>
                <li>• Your Internet Service Provider or mobile carrier can observe traffic.</li>
                <li>• School, employer, or Wi-Fi network administrators may log domains.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Active Private Tabs */}
        {privateTabs.length > 0 && (
          <section className="mt-6">
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Active Private Sessions
            </h2>
            <div className="mt-3 divide-y divide-zinc-800/80 overflow-hidden rounded-3xl border border-zinc-500/25 bg-zinc-950/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              {privateTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {tab.url ? (
                      <SiteFavicon url={tab.url} label={tab.title} size="sm" />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-700 bg-black text-zinc-300">
                        <EyeOff className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-100">{tab.title}</p>
                      <p className="truncate font-mono text-xs text-zinc-400">
                        {tab.url ? extractHost(tab.url) : 'Private Home'}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-emerald-300">Resume</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
