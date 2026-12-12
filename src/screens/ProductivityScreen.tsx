import { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Pin,
  Plus,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  BrowserProfile,
  BrowserTab,
  NeonVaultState,
  NoteItem,
  OfflinePageItem,
} from '../types/browser';
import { extractHost, formatBytes, measureVaultStorageBytes } from '../vault/storage';

interface ProductivityScreenProps {
  vault: NeonVaultState;
  activeTab: BrowserTab;
  onOpenUrl: (url: string) => void;
  onSaveCurrentPageOffline: () => void;
  onToggleOfflineRead: (id: string) => void;
  onDeleteOfflinePage: (id: string) => void;
  onCreateNote: (title: string, body: string, sourceUrl?: string) => void;
  onUpdateNote: (id: string, patch: Partial<NoteItem>) => void;
  onDeleteNote: (id: string) => void;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string, accent: BrowserProfile['accent']) => void;
  onClearHistory: () => void;
  onClearShieldLog: () => void;
  onClearOfflinePages: () => void;
}

type ProductivityTab = 'reading' | 'notes' | 'profiles' | 'diagnostics';

export function ProductivityScreen({
  vault,
  activeTab,
  onOpenUrl,
  onSaveCurrentPageOffline,
  onToggleOfflineRead,
  onDeleteOfflinePage,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onSwitchProfile,
  onCreateProfile,
  onClearHistory,
  onClearShieldLog,
  onClearOfflinePages,
}: ProductivityScreenProps) {
  const [section, setSection] = useState<ProductivityTab>('reading');
  const [readingPage, setReadingPage] = useState<OfflinePageItem | null>(null);

  // Notes composer state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [attachCurrentUrl, setAttachCurrentUrl] = useState(Boolean(activeTab.url));
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // Profile creator state
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileAccent, setNewProfileAccent] = useState<BrowserProfile['accent']>('emerald');

  const storage = useMemo(() => measureVaultStorageBytes(vault), [vault]);

  const webglStatus = useMemo(() => {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      return gl ? 'Available (WebGL Ready)' : 'Unavailable (2D Canvas Fallback)';
    } catch {
      return '2D Canvas Fallback';
    }
  }, []);

  const sortedNotes = useMemo(
    () =>
      [...vault.notes].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      }),
    [vault.notes]
  );

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    if (editingNoteId) {
      onUpdateNote(editingNoteId, {
        title: noteTitle.trim() || 'Untitled Note',
        body: noteBody.trim(),
        updatedAt: Date.now(),
      });
      setEditingNoteId(null);
    } else {
      onCreateNote(
        noteTitle.trim() || 'Untitled Note',
        noteBody.trim(),
        attachCurrentUrl && activeTab.url ? activeTab.url : undefined
      );
    }
    setNoteTitle('');
    setNoteBody('');
  };

  const exportNotesMarkdown = () => {
    const md = sortedNotes
      .map(
        (n) =>
          `# ${n.title}\n${n.sourceUrl ? `Source: ${n.sourceUrl}\n` : ''}Updated: ${new Date(
            n.updatedAt
          ).toLocaleString()}\n\n${n.body}\n`
      )
      .join('\n---\n\n');
    const blob = new Blob([md || '# GREEN DRAGON Notes\n\nNo notes yet.'], {
      type: 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'green-dragon-notes.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    onCreateProfile(newProfileName.trim(), newProfileAccent);
    setNewProfileName('');
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-zinc-50 sm:text-3xl">
              Reading, Notes & Profiles
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Offline reading vault, personal browser notes, isolated profiles, and live storage diagnostics.
            </p>
          </div>

          {activeTab.url && activeTab.extracted && (
            <button
              type="button"
              onClick={onSaveCurrentPageOffline}
              className="nx-glow-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <BookOpenCheck className="h-4 w-4" />
              <span>Save Active Page Offline</span>
            </button>
          )}
        </div>

        {/* Section Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              { id: 'reading', label: `Reading List (${vault.offlinePages.length})`, icon: BookOpenCheck },
              { id: 'notes', label: `Notes (${vault.notes.length})`, icon: FileText },
              { id: 'profiles', label: `Profiles (${vault.profiles.length})`, icon: Users },
              { id: 'diagnostics', label: 'Storage & Diagnostics', icon: HardDrive },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-lime-300'
                    : 'border-emerald-500/15 bg-black/50 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* OFFLINE READING LIST */}
        {section === 'reading' && (
          <div className="mt-5 space-y-4">
            {readingPage ? (
              <article className="nx-holo-card rounded-3xl p-5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/20 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold text-emerald-300">
                      Saved Offline · {extractHost(readingPage.url)} · {readingPage.extracted.readingMinutes} min read
                    </span>
                    <h2 className="mt-1 font-display text-xl font-bold text-zinc-50 sm:text-2xl">
                      {readingPage.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenUrl(readingPage.url)}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Live</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingPage(null)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/20 text-zinc-400 hover:text-zinc-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-4 text-sm leading-7 text-zinc-200">
                  {readingPage.extracted.blocks.length > 0 ? (
                    readingPage.extracted.blocks.map((block, idx) => {
                      if (block.type === 'h2') {
                        return (
                          <h3 key={idx} className="pt-3 font-display text-lg font-bold text-emerald-200">
                            {block.text}
                          </h3>
                        );
                      }
                      if (block.type === 'h3') {
                        return (
                          <h4 key={idx} className="pt-2 font-display text-base font-semibold text-lime-200">
                            {block.text}
                          </h4>
                        );
                      }
                      if (block.type === 'blockquote') {
                        return (
                          <blockquote
                            key={idx}
                            className="border-l-2 border-emerald-400/60 pl-4 italic text-zinc-300"
                          >
                            {block.text}
                          </blockquote>
                        );
                      }
                      if (block.type === 'li') {
                        return (
                          <p key={idx} className="pl-4 text-zinc-200">
                            • {block.text}
                          </p>
                        );
                      }
                      return <p key={idx}>{block.text}</p>;
                    })
                  ) : (
                    <p className="whitespace-pre-wrap">{readingPage.extracted.plainText}</p>
                  )}
                </div>
              </article>
            ) : vault.offlinePages.length === 0 ? (
              <div className="nx-holo-card rounded-3xl p-8 text-center">
                <BookOpenCheck className="mx-auto h-10 w-10 text-emerald-400" />
                <h2 className="mt-3 font-display text-lg font-bold text-zinc-100">
                  No Offline Pages Saved Yet
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-zinc-400">
                  Open any website in GREEN DRAGON and tap “Save Offline” in the webpage toolbar or menu to store a clean readable copy inside your local Vault.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {vault.offlinePages.map((item) => (
                  <div
                    key={item.id}
                    className="nx-holo-card flex flex-col justify-between rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setReadingPage(item)}
                          className="text-left font-semibold text-zinc-100 hover:text-lime-300"
                        >
                          {item.title}
                        </button>
                        {item.isRead && (
                          <span className="shrink-0 rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            Read
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate font-mono text-[11px] text-zinc-400">
                        {extractHost(item.url)} · {item.extracted.wordCount} words ·{' '}
                        {item.extracted.readingMinutes} min
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-zinc-400">
                        {item.extracted.description || item.extracted.plainText.slice(0, 140)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-emerald-500/15 pt-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setReadingPage(item)}
                        className="font-semibold text-emerald-300 hover:text-lime-300"
                      >
                        Read Offline
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleOfflineRead(item.id)}
                          className="rounded-lg border border-emerald-500/20 px-2 py-1 text-[11px] text-zinc-300 hover:bg-emerald-500/15"
                        >
                          {item.isRead ? 'Mark Unread' : 'Mark Read'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOfflinePage(item.id)}
                          aria-label="Delete offline page"
                          className="rounded-lg p-1 text-zinc-500 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTES */}
        {section === 'notes' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-5">
            <form
              onSubmit={handleSaveNote}
              className="nx-holo-card space-y-3 rounded-3xl p-5 lg:col-span-2"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-zinc-100">
                  {editingNoteId ? 'Edit Note' : 'New Browser Note'}
                </h2>
                {editingNoteId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(null);
                      setNoteTitle('');
                      setNoteBody('');
                    }}
                    className="text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full rounded-xl border border-emerald-400/25 bg-black/60 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
              <textarea
                rows={6}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write research notes, quotes, or reminders..."
                className="w-full resize-none rounded-xl border border-emerald-400/25 bg-black/60 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />

              {activeTab.url && !editingNoteId && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={attachCurrentUrl}
                    onChange={(e) => setAttachCurrentUrl(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  <span className="truncate">Attach {extractHost(activeTab.url)}</span>
                </label>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="nx-glow-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{editingNoteId ? 'Update Note' : 'Save Note'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportNotesMarkdown}
                  className="flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-black/50 px-3 py-2.5 text-xs text-emerald-200 hover:bg-emerald-500/15"
                  title="Export all notes as Markdown"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.md</span>
                </button>
              </div>
            </form>

            <div className="space-y-3 lg:col-span-3">
              {sortedNotes.length === 0 ? (
                <div className="nx-holo-card rounded-3xl p-8 text-center">
                  <FileText className="mx-auto h-9 w-9 text-emerald-400" />
                  <p className="mt-3 text-sm font-semibold text-zinc-100">No notes yet</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Capture quotes from articles or save GREEN DRAGON AI answers directly into your notes.
                  </p>
                </div>
              ) : (
                sortedNotes.map((note) => (
                  <div key={note.id} className="nx-holo-card rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-100">{note.title}</p>
                        {note.sourceUrl && (
                          <button
                            type="button"
                            onClick={() => onOpenUrl(note.sourceUrl!)}
                            className="mt-0.5 truncate font-mono text-[11px] text-emerald-300 hover:underline"
                          >
                            {extractHost(note.sourceUrl)}
                          </button>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                          aria-label="Pin note"
                          className={`rounded-lg p-1.5 ${
                            note.pinned ? 'text-lime-300' : 'text-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(note.id);
                            setNoteTitle(note.title);
                            setNoteBody(note.body);
                          }}
                          className="rounded-lg border border-emerald-500/20 px-2 py-1 text-[11px] text-zinc-300 hover:bg-emerald-500/15"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label="Delete note"
                          className="rounded-lg p-1.5 text-zinc-500 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                      {note.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* BROWSER PROFILES */}
        {section === 'profiles' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="nx-holo-card rounded-3xl p-5">
              <h2 className="font-display text-base font-bold text-zinc-100">
                Browser Profiles
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Each profile keeps its own bookmarks, history, notes, offline pages, theme, and Shield rules.
              </p>

              <div className="mt-4 space-y-2.5">
                {vault.profiles.map((profile) => {
                  const isActive = profile.id === vault.activeProfileId;
                  return (
                    <div
                      key={profile.id}
                      className={`flex items-center justify-between rounded-2xl border p-3.5 ${
                        isActive
                          ? 'border-emerald-400/55 bg-emerald-500/15'
                          : 'border-emerald-500/15 bg-black/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/35 bg-black/70 font-display text-sm font-bold text-lime-300">
                          {profile.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-zinc-100">{profile.name}</p>
                          <p className="text-[11px] capitalize text-zinc-400">
                            {profile.accent} accent
                          </p>
                        </div>
                      </div>

                      {isActive ? (
                        <span className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-lime-300">
                          <Check className="h-3.5 w-3.5" />
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSwitchProfile(profile.id)}
                          className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                        >
                          Switch
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleCreateProfile} className="nx-holo-card rounded-3xl p-5">
              <h2 className="font-display text-base font-bold text-zinc-100">
                Create New Profile
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Separate Personal, Work, Study, or Gaming browsing into dedicated vaults.
              </p>

              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  placeholder="Profile name (e.g. Research)"
                  className="w-full rounded-xl border border-emerald-400/25 bg-black/60 px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />

                <div className="flex flex-wrap gap-2">
                  {(['emerald', 'lime', 'teal', 'silver'] as const).map((accent) => (
                    <button
                      key={accent}
                      type="button"
                      onClick={() => setNewProfileAccent(accent)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium capitalize ${
                        newProfileAccent === accent
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-lime-300'
                          : 'border-emerald-500/15 bg-black/50 text-zinc-400'
                      }`}
                    >
                      {accent}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="nx-glow-btn flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create & Switch Profile</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STORAGE & DIAGNOSTICS */}
        {section === 'diagnostics' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="nx-holo-card rounded-3xl p-5">
              <h2 className="font-display text-base font-bold text-zinc-100">
                Vault Storage Breakdown
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Real measured size of your active profile stored in local browser storage.
              </p>

              <div className="mt-4 space-y-2.5 text-xs">
                {[
                  { label: 'Total Active Profile Vault', value: storage.totalBytes },
                  { label: 'Offline Saved Pages', value: storage.offlinePagesBytes },
                  { label: 'Notes', value: storage.notesBytes },
                  { label: 'Bookmarks', value: storage.bookmarksBytes },
                  { label: 'Browsing History', value: storage.historyBytes },
                  { label: 'Shield Blocked Log', value: storage.shieldLogBytes },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/50 px-3.5 py-2.5"
                  >
                    <span className="text-zinc-300">{row.label}</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {formatBytes(row.value)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onClearOfflinePages}
                  className="rounded-xl border border-emerald-500/25 bg-black/55 px-3 py-2 text-xs text-zinc-200 hover:border-red-400/40 hover:text-red-200"
                >
                  Clear Offline Pages
                </button>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="rounded-xl border border-emerald-500/25 bg-black/55 px-3 py-2 text-xs text-zinc-200 hover:border-red-400/40 hover:text-red-200"
                >
                  Clear History
                </button>
                <button
                  type="button"
                  onClick={onClearShieldLog}
                  className="rounded-xl border border-emerald-500/25 bg-black/55 px-3 py-2 text-xs text-zinc-200 hover:border-red-400/40 hover:text-red-200"
                >
                  Reset Shield Log
                </button>
              </div>
            </section>

            <section className="nx-holo-card space-y-4 rounded-3xl p-5">
              <div>
                <h2 className="font-display text-base font-bold text-zinc-100">
                  Runtime & Platform Capabilities
                </h2>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/50 px-3.5 py-2.5">
                    <span className="text-zinc-400">3D Graphics Engine</span>
                    <span className="font-medium text-emerald-300">{webglStatus}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/50 px-3.5 py-2.5">
                    <span className="text-zinc-400">Live Dragon Quality</span>
                    <span className="font-medium uppercase text-lime-300">
                      {vault.animation.dragonQuality}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/50 px-3.5 py-2.5">
                    <span className="text-zinc-400">Battery Saver</span>
                    <span className="font-medium text-zinc-200">
                      {vault.animation.batterySaver ? 'Active' : 'Off'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/25 p-4 text-xs leading-relaxed text-zinc-300">
                <div className="flex items-center gap-2 font-semibold text-emerald-300">
                  <Smartphone className="h-4 w-4" />
                  <span>Web Preview vs. Native Android APK</span>
                </div>
                <p className="mt-1.5 text-zinc-400">
                  Live website rendering, Shield filtering, Split-Screen, Offline Reader, Notes, QR tools, AI, and AES-256-GCM vault export run directly here. OS-level capabilities — Android Autofill Service, system Picture-in-Picture, hardware casting, and full-page pixel screenshot capture — require compiling the included native Android Studio Kotlin/Compose project from the About screen.
                </p>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
