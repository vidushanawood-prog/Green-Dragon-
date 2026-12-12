import { useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Globe, Plus, Trash2 } from 'lucide-react';
import type {
  GoogleSearchStatus,
  PermissionValue,
  SearchEngineConfig,
  SitePermissionRecord,
} from '../types/browser';
import { extractHost } from '../vault/storage';

interface SearchEngineManagerProps {
  engines: SearchEngineConfig[];
  activeId: string;
  searchProviders?: GoogleSearchStatus | null;
  onSelect: (id: string) => void;
  onAddCustom: (name: string, template: string) => void;
  onRemoveCustom: (id: string) => void;
  onBack: () => void;
}

export function SearchEngineManagerScreen({
  engines,
  activeId,
  onSelect,
  onAddCustom,
  onRemoveCustom,
  onBack,
}: SearchEngineManagerProps) {
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const cleanName = name.trim();
    const cleanTemplate = template.trim();
    if (!cleanName || !cleanTemplate.includes('%s') || !/^https?:\/\//i.test(cleanTemplate)) {
      setErr('Enter a valid https:// URL template containing %s for the search query.');
      return;
    }
    onAddCustom(cleanName, cleanTemplate);
    setName('');
    setTemplate('');
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50">Search Engine Manager</h1>
            <p className="text-xs text-zinc-400">
              GREEN DRAGON Search is powered by Google Programmable Search by default
            </p>
          </div>
        </div>

        <div className="nx-glass mt-5 flex items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-zinc-100">
                Google Programmable Search Active
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                Engine ID <span className="font-mono text-emerald-300">45e99645362094a08</span> ·
                Integrated directly into GREEN DRAGON Search
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 divide-y divide-emerald-500/10 overflow-hidden rounded-3xl border border-emerald-500/15 bg-[#06110c]/90">
          {engines.map((engine) => {
            const isActive = engine.id === activeId;
            return (
              <div
                key={engine.id}
                className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-emerald-500/5"
              >
                <button
                  type="button"
                  onClick={() => onSelect(engine.id)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isActive ? 'bg-emerald-500 text-black' : 'bg-emerald-500/12 text-emerald-300'
                    }`}
                  >
                    {isActive ? <Check className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-100">{engine.name}</p>
                    <p className="truncate font-mono text-xs text-zinc-500">
                      {engine.searchUrlTemplate}
                    </p>
                  </div>
                </button>
                {engine.isCustom && (
                  <button
                    type="button"
                    onClick={() => onRemoveCustom(engine.id)}
                    aria-label={`Remove ${engine.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAdd} className="nx-glass mt-6 rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-zinc-100">
            Add Custom Search Engine
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Use <span className="font-mono text-emerald-300">%s</span> where the search query should be inserted.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Engine name (e.g. Kagi)"
              className="rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
            <input
              type="text"
              required
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              placeholder="https://example.com/search?q=%s"
              className="rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              <span>Add Engine</span>
            </button>
          </div>
          {err && <p className="mt-2.5 text-xs text-red-300">{err}</p>}
        </form>
      </div>
    </div>
  );
}

interface WebsitePermissionsScreenProps {
  permissions: SitePermissionRecord[];
  currentUrl: string;
  onUpsertPermission: (record: SitePermissionRecord) => void;
  onRemovePermission: (host: string) => void;
  onBack: () => void;
}

const PERMISSION_KEYS: Array<{
  key: keyof Pick<
    SitePermissionRecord,
    'camera' | 'microphone' | 'location' | 'notifications' | 'popups' | 'cookies'
  >;
  label: string;
}> = [
  { key: 'camera', label: 'Camera' },
  { key: 'microphone', label: 'Microphone' },
  { key: 'location', label: 'Location' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'popups', label: 'Pop-ups' },
  { key: 'cookies', label: 'Cookies' },
];

export function WebsitePermissionsScreen({
  permissions,
  currentUrl,
  onUpsertPermission,
  onRemovePermission,
  onBack,
}: WebsitePermissionsScreenProps) {
  const [hostInput, setHostInput] = useState(currentUrl ? extractHost(currentUrl) : '');

  const addHost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = hostInput.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!cleaned) return;
    if (permissions.some((p) => p.host === cleaned)) return;
    onUpsertPermission({
      host: cleaned,
      camera: 'ask',
      microphone: 'ask',
      location: 'ask',
      notifications: 'block',
      popups: 'block',
      cookies: 'allow',
      shieldOverride: 'default',
    });
    setHostInput('');
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50">Website Permissions</h1>
            <p className="text-xs text-zinc-400">
              Control site-level access to hardware sensors, cookies, pop-ups, and Shield overrides
            </p>
          </div>
        </div>

        <form onSubmit={addHost} className="nx-glass mt-6 flex gap-2 rounded-2xl p-4">
          <input
            type="text"
            value={hostInput}
            onChange={(e) => setHostInput(e.target.value)}
            placeholder="Domain (e.g. wikipedia.org)"
            required
            className="flex-1 rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-black hover:bg-emerald-400"
          >
            Configure Site
          </button>
        </form>

        <div className="mt-6 space-y-4">
          {permissions.map((site) => (
            <div key={site.host} className="nx-glass rounded-2xl p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-sm font-semibold text-emerald-300">{site.host}</p>
                <button
                  type="button"
                  onClick={() => onRemovePermission(site.host)}
                  aria-label={`Remove ${site.host} rules`}
                  className="text-zinc-500 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {PERMISSION_KEYS.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex items-center justify-between rounded-xl bg-black/40 px-3 py-2.5 text-xs"
                  >
                    <span className="text-zinc-300">{label}</span>
                    <select
                      value={site[key]}
                      onChange={(e) =>
                        onUpsertPermission({
                          ...site,
                          [key]: e.target.value as PermissionValue,
                        })
                      }
                      className="rounded-lg bg-transparent font-medium text-emerald-300 focus:outline-none"
                    >
                      <option value="ask" className="bg-[#06110c]">Ask</option>
                      <option value="allow" className="bg-[#06110c]">Allow</option>
                      <option value="block" className="bg-[#06110c]">Block</option>
                    </select>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {permissions.length === 0 && (
            <div className="nx-glass rounded-2xl p-8 text-center text-sm text-zinc-400">
              No per-site overrides configured yet. Add any domain above to customize permissions.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
