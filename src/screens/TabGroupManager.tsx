import { useState } from 'react';
import { ArrowLeft, FolderKanban, Plus, Trash2 } from 'lucide-react';
import type { BrowserTab, TabGroup } from '../types/browser';
import { extractHost } from '../vault/storage';

interface TabGroupManagerProps {
  groups: TabGroup[];
  tabs: BrowserTab[];
  onCreateGroup: (name: string, color: TabGroup['color']) => void;
  onDeleteGroup: (id: string) => void;
  onRenameGroup: (id: string, name: string) => void;
  onOpenNewTabInGroup: (groupId: string) => void;
  onSelectTab: (tabId: string) => void;
  onBack: () => void;
}

const GROUP_COLORS: Array<{ id: TabGroup['color']; label: string; dot: string }> = [
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-400' },
  { id: 'lime', label: 'Neon Lime', dot: 'bg-lime-400' },
  { id: 'teal', label: 'Cyber Jade', dot: 'bg-teal-400' },
  { id: 'silver', label: 'Silver', dot: 'bg-zinc-300' },
  { id: 'amber', label: 'Gold', dot: 'bg-amber-400' },
];

export function TabGroupManager({
  groups,
  tabs,
  onCreateGroup,
  onDeleteGroup,
  onRenameGroup,
  onOpenNewTabInGroup,
  onSelectTab,
  onBack,
}: TabGroupManagerProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<TabGroup['color']>('emerald');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateGroup(name.trim(), color);
    setName('');
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Tab Manager"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50">Tab Group Manager</h1>
            <p className="text-xs text-zinc-400">Organize parallel research streams into focused workspaces</p>
          </div>
        </div>

        {/* Create Group Form */}
        <form onSubmit={handleCreate} className="nx-glass mt-6 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-zinc-100">Create New Group</h2>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Group name (e.g. Android Architecture, Reading List)"
              required
              className="flex-1 rounded-xl border border-emerald-500/20 bg-black/50 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              {GROUP_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  title={c.label}
                  aria-label={c.label}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
                    color === c.id
                      ? 'border-emerald-300 bg-emerald-500/20 scale-105'
                      : 'border-white/10 bg-black/40'
                  }`}
                >
                  <span className={`h-3.5 w-3.5 rounded-full ${c.dot}`} />
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              <span>Create</span>
            </button>
          </div>
        </form>

        {/* Groups List */}
        <div className="mt-6 space-y-4">
          {groups.map((group) => {
            const memberTabs = tabs.filter((t) => !t.isPrivate && t.groupId === group.id);
            const dotClass =
              GROUP_COLORS.find((c) => c.id === group.color)?.dot || 'bg-emerald-400';

            return (
              <div key={group.id} className="nx-glass rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`h-3 w-3 rounded-full ${dotClass}`} />
                    {editingId === group.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editValue.trim()) onRenameGroup(group.id, editValue.trim());
                          setEditingId(null);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={editValue}
                          autoFocus
                          onChange={(e) => setEditValue(e.target.value)}
                          className="rounded-lg border border-emerald-400/40 bg-black/60 px-2.5 py-1 text-sm text-zinc-100 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-black"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(group.id);
                          setEditValue(group.name);
                        }}
                        className="font-display text-lg font-semibold text-zinc-100 hover:text-emerald-300"
                      >
                        {group.name}
                      </button>
                    )}
                    <span className="text-xs text-zinc-400 tabular-nums">
                      {memberTabs.length} {memberTabs.length === 1 ? 'tab' : 'tabs'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenNewTabInGroup(group.id)}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Tab</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGroup(group.id)}
                      aria-label={`Delete group ${group.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {memberTabs.length > 0 ? (
                  <div className="mt-4 divide-y divide-emerald-500/10 rounded-xl border border-emerald-500/10 bg-black/35">
                    {memberTabs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTab(t.id)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-emerald-500/10"
                      >
                        <span className="truncate text-sm text-zinc-200">{t.title}</span>
                        <span className="shrink-0 font-mono text-xs text-zinc-500">
                          {t.url ? extractHost(t.url) : 'Home'}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-zinc-500">
                    No tabs assigned yet. Use Add Tab or assign tabs from the 3D Tab Manager.
                  </p>
                )}
              </div>
            );
          })}

          {groups.length === 0 && (
            <div className="nx-glass flex flex-col items-center rounded-2xl p-10 text-center">
              <FolderKanban className="h-8 w-8 text-emerald-400/60" />
              <p className="mt-3 text-sm text-zinc-300">No tab groups created yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
