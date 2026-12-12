import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { AnimatedCounter } from '../animation/AnimatedCounter';
import type { BlockedEntry, ShieldSettings } from '../types/browser';
import { analyzeUrlSafety, extractHost } from '../vault/storage';

interface NeonShieldScreenProps {
  shield: ShieldSettings;
  shieldLog: BlockedEntry[];
  currentUrl: string;
  builtInRuleCount: number;
  onUpdateShield: (next: ShieldSettings) => void;
  onClearShieldLog: () => void;
}

export function NeonShieldScreen({
  shield,
  shieldLog,
  currentUrl,
  builtInRuleCount,
  onUpdateShield,
  onClearShieldLog,
}: NeonShieldScreenProps) {
  const [newRule, setNewRule] = useState('');
  const [newWhitelist, setNewWhitelist] = useState('');

  const currentHost = currentUrl ? extractHost(currentUrl) : '';
  const urlWarning = currentUrl ? analyzeUrlSafety(currentUrl) : null;
  const isCurrentWhitelisted =
    Boolean(currentHost) && shield.whitelist.some((h) => h.toLowerCase() === currentHost.toLowerCase());

  const adCount = shieldLog.filter((b) => b.category === 'ad').length;
  const trackerCount = shieldLog.filter((b) => b.category === 'tracker' || b.category === 'social').length;
  const popupCount = shieldLog.filter((b) => b.category === 'popup').length;
  const customCount = shieldLog.filter((b) => b.category === 'custom').length;

  const domainCounts = shieldLog.reduce<Record<string, { count: number; category: string }>>(
    (acc, entry) => {
      const existing = acc[entry.domain];
      if (existing) {
        existing.count += 1;
      } else {
        acc[entry.domain] = { count: 1, category: entry.category };
      }
      return acc;
    },
    {}
  );
  const topBlockedDomains = Object.entries(domainCounts)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12);

  const toggle = (
    key: keyof Pick<
      ShieldSettings,
      'enabled' | 'blockAds' | 'blockTrackers' | 'blockThirdParty' | 'blockPopups' | 'safeBrowsing' | 'dataSaver'
    >
  ) => {
    onUpdateShield({ ...shield, [key]: !shield[key] });
  };

  const addCustomRule = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newRule.trim().toLowerCase();
    if (cleaned.length < 3) return;
    if (!shield.customRules.includes(cleaned)) {
      onUpdateShield({ ...shield, customRules: [cleaned, ...shield.customRules] });
    }
    setNewRule('');
  };

  const addWhitelistHost = (hostRaw: string) => {
    const cleaned = hostRaw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!cleaned) return;
    if (!shield.whitelist.includes(cleaned)) {
      onUpdateShield({ ...shield, whitelist: [cleaned, ...shield.whitelist] });
    }
    setNewWhitelist('');
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl">
        {/* Hero Holographic Shield Reactor */}
        <div className="nx-holo-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
          <svg
            aria-hidden="true"
            viewBox="0 0 600 40"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 right-0 h-9 w-full opacity-55"
          >
            <path
              d="M0,32 L120,32 L145,10 L165,34 L190,22 L220,32 L380,32 L405,8 L425,35 L452,18 L480,32 L600,32"
              fill="none"
              stroke={shield.enabled ? '#4ade80' : '#52525b'}
              strokeWidth="1.8"
            />
          </svg>

          <div className="relative z-10 flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-5">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                {shield.enabled && (
                  <div
                    aria-hidden="true"
                    className="nx-orb-spin absolute inset-0 rounded-full border border-emerald-400/45"
                    style={{
                      borderTopColor: '#a3e635',
                      borderBottomColor: 'rgba(16,185,129,0.1)',
                    }}
                  />
                )}
                <motion.div
                  animate={shield.enabled ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  className={`flex h-18 w-18 items-center justify-center rounded-3xl border ${
                    shield.enabled
                      ? 'border-emerald-400/60 bg-gradient-to-br from-emerald-500/25 via-[#071c13] to-black text-emerald-300 shadow-[0_0_36px_rgba(16,185,129,0.45)]'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                  }`}
                >
                  {shield.enabled ? (
                    <ShieldCheck className="h-9 w-9" />
                  ) : (
                    <ShieldOff className="h-9 w-9" />
                  )}
                </motion.div>
              </div>

              <div>
                <h1 className="font-display text-2xl font-extrabold text-zinc-50 sm:text-3xl">
                  GREEN DRAGON Shield
                </h1>
                <p className="mt-1 text-sm text-emerald-300/90">
                  {shield.enabled
                    ? `Active protection · ${builtInRuleCount + shield.customRules.length} filter rules loaded`
                    : 'Protection paused · Web requests are unfiltered'}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Live counts measured strictly from actual webpages opened in GREEN DRAGON. Filter lists block known ad & tracker patterns, though no blocker can catch 100% of every script on the web.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {currentHost && (
                <button
                  type="button"
                  onClick={() => {
                    if (isCurrentWhitelisted) {
                      onUpdateShield({
                        ...shield,
                        whitelist: shield.whitelist.filter(
                          (h) => h.toLowerCase() !== currentHost.toLowerCase()
                        ),
                      });
                    } else {
                      addWhitelistHost(currentHost);
                    }
                  }}
                  className="rounded-xl border border-emerald-400/30 bg-black/50 px-4 py-2.5 text-xs font-medium text-zinc-100 hover:bg-emerald-500/15"
                >
                  {isCurrentWhitelisted ? `Re-enable on ${currentHost}` : `Allowlist ${currentHost}`}
                </button>
              )}
              <button
                type="button"
                onClick={() => toggle('enabled')}
                className={`rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
                  shield.enabled
                    ? 'nx-glow-btn'
                    : 'border border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                {shield.enabled ? 'Shield Active' : 'Enable Shield'}
              </button>
            </div>
          </div>
        </div>

        {/* Active Website Safety Check Banner */}
        {currentUrl && (
          <div
            className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 text-xs ${
              urlWarning
                ? 'border-amber-400/45 bg-amber-950/35 text-amber-200'
                : 'border-emerald-400/25 bg-emerald-950/25 text-emerald-200'
            }`}
          >
            {urlWarning ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <div>
              <p className="font-semibold">
                {urlWarning
                  ? `Suspicious URL Caution on ${currentHost}`
                  : `Active Site Check Passed: ${currentHost}`}
              </p>
              <p className="mt-0.5 text-zinc-300">
                {urlWarning
                  ? urlWarning.reasons.join(' ')
                  : 'HTTPS transport verified and no heuristic phishing/punycode patterns detected.'}
              </p>
            </div>
          </div>
        )}

        {/* Real Animated Statistics Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total Blocked', value: shieldLog.length, accent: 'text-lime-300' },
            { label: 'Ads Stripped', value: adCount, accent: 'text-emerald-300' },
            { label: 'Trackers Blocked', value: trackerCount, accent: 'text-emerald-300' },
            { label: 'Pop-ups & Custom', value: popupCount + customCount, accent: 'text-zinc-100' },
          ].map((stat) => (
            <div key={stat.label} className="nx-holo-card rounded-2xl p-4">
              <p className="text-xs text-zinc-400">{stat.label}</p>
              <div className={`mt-2 text-3xl font-bold ${stat.accent}`}>
                <AnimatedCounter value={stat.value} />
              </div>
            </div>
          ))}
        </div>

        {/* Protection Modules & Rules */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="nx-holo-card rounded-3xl p-5">
            <h2 className="font-display text-base font-bold text-zinc-100">
              Protection Modules
            </h2>
            <div className="mt-4 divide-y divide-emerald-500/12">
              {[
                {
                  key: 'blockAds' as const,
                  title: 'EasyList Ad Blocking',
                  desc: 'Strips known ad network scripts, iframes, and sponsored ad slots.',
                },
                {
                  key: 'blockTrackers' as const,
                  title: 'Tracker & Analytics Shield',
                  desc: 'Blocks analytics beacons, social pixels, and 1x1 tracking pixels.',
                },
                {
                  key: 'blockThirdParty' as const,
                  title: 'Third-Party Script Hardening',
                  desc: 'Filters cross-site telemetry scripts that do not match the page domain.',
                },
                {
                  key: 'blockPopups' as const,
                  title: 'Pop-up Interception',
                  desc: 'Prevents unsolicited window.open calls and forced pop-under tabs.',
                },
                {
                  key: 'safeBrowsing' as const,
                  title: 'Strict HTTPS & Suspicious URL Alerts',
                  desc: 'Flags unencrypted HTTP, punycode spoofing, and raw-IP URLs without bypassing TLS.',
                },
                {
                  key: 'dataSaver' as const,
                  title: 'Data Saver Mode',
                  desc: 'Defers off-screen media loading to reduce bandwidth usage.',
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-zinc-100">{item.title}</p>
                    <p className="text-xs text-zinc-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={shield[item.key]}
                    onClick={() => toggle(item.key)}
                    className={`relative h-7 w-12 shrink-0 rounded-full border transition-all ${
                      shield[item.key]
                        ? 'border-lime-300/60 bg-gradient-to-r from-emerald-500 to-lime-400'
                        : 'border-zinc-700 bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        shield[item.key] ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="nx-holo-card rounded-3xl p-5">
              <h2 className="font-display text-base font-bold text-zinc-100">
                Custom Blocking Rules
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Block any domain or URL fragment (minimum 3 characters).
              </p>
              <form onSubmit={addCustomRule} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newRule}
                  onChange={(e) => setNewRule(e.target.value)}
                  placeholder="e.g. tracker.example.com"
                  className="flex-1 rounded-xl border border-emerald-400/25 bg-black/60 px-3.5 py-2 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="nx-glow-btn flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </form>
              <div className="mt-3 space-y-1.5">
                {shield.customRules.map((rule) => (
                  <div
                    key={rule}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/50 px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-emerald-300">{rule}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShield({
                          ...shield,
                          customRules: shield.customRules.filter((r) => r !== rule),
                        })
                      }
                      aria-label={`Remove rule ${rule}`}
                      className="text-zinc-500 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {shield.customRules.length === 0 && (
                  <p className="text-xs text-zinc-500">No custom rules added yet.</p>
                )}
              </div>
            </div>

            <div className="nx-holo-card rounded-3xl p-5">
              <h2 className="font-display text-base font-bold text-zinc-100">
                Website Allowlist
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Trusted domains where GREEN DRAGON Shield stays inactive.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addWhitelistHost(newWhitelist);
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={newWhitelist}
                  onChange={(e) => setNewWhitelist(e.target.value)}
                  placeholder="e.g. wikipedia.org"
                  className="flex-1 rounded-xl border border-emerald-400/25 bg-black/60 px-3.5 py-2 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Trust</span>
                </button>
              </form>
              <div className="mt-3 space-y-1.5">
                {shield.whitelist.map((host) => (
                  <div
                    key={host}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/50 px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-zinc-200">{host}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateShield({
                          ...shield,
                          whitelist: shield.whitelist.filter((w) => w !== host),
                        })
                      }
                      aria-label={`Remove ${host} from allowlist`}
                      className="text-zinc-500 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {shield.whitelist.length === 0 && (
                  <p className="text-xs text-zinc-500">All visited websites are currently shielded.</p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Real Blocked Domains Log */}
        <section className="nx-holo-card mt-6 rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-zinc-100">
                Real Blocked Requests Log
              </h2>
              <p className="text-xs text-zinc-400">
                Verified domains stripped from actual pages you visited
              </p>
            </div>
            {shieldLog.length > 0 && (
              <button
                type="button"
                onClick={onClearShieldLog}
                className="text-xs font-medium text-zinc-400 hover:text-red-300"
              >
                Reset Counter
              </button>
            )}
          </div>

          {topBlockedDomains.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-emerald-500/15 bg-black/45 p-4 text-xs text-zinc-400">
              <Shield className="h-4 w-4 text-emerald-400" />
              <span>
                No ads or trackers blocked yet. Browse any live site to see real blocked domains appear here.
              </span>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-emerald-500/12">
              {topBlockedDomains.map(([domain, info]) => (
                <div key={domain} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-mono text-zinc-200">{domain}</span>
                    <span className="text-zinc-500">· {info.category}</span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-lime-300">
                    {info.count} blocked
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
