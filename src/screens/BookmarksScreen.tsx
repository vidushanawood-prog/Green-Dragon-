import { useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SiteFavicon } from '../components/SiteFavicon';
import type { BookmarkItem } from '../types/browser';
import { extractHost } from '../vault/storage';

interface BookmarksScreenProps {
  bookmarks: BookmarkItem[];
  folders: string[];
  onOpenUrl: (url: string) => void;
  onAddBookmark: (title: string, url: string, folder: string) => void;
  onEditBookmark: (id: string, patch: { title: string; url: string; folder: string }) => void;
  onDeleteBookmark: (id: string) => void;
  onAddFolder: (name: string) => void;
  onImportBookmarks: (items: BookmarkItem[]) => void;
}

export function BookmarksScreen({
  bookmarks,
  folders,
  onOpenUrl,
  onAddBookmark,
  onEditBookmark,
  onDeleteBookmark,
  onAddFolder,
  onImportBookmarks,
}: BookmarksScreenProps) {
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [folder, setFolder] = useState(folders[0] || 'General');
  const [newFolderName, setNewFolderName] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editFolder, setEditFolder] = useState('General');

  const startEdit = (bm: BookmarkItem) => {
    setEditingId(bm.id);
    setEditTitle(bm.title);
    setEditUrl(bm.url);
    setEditFolder(bm.folder);
  };

  const commitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editTitle.trim() || !editUrl.trim()) return;
    const normalized = /^https?:\/\//i.test(editUrl.trim())
      ? editUrl.trim()
      : `https://${editUrl.trim()}`;
    onEditBookmark(editingId, {
      title: editTitle.trim(),
      url: normalized,
      folder: editFolder || 'General',
    });
    setEditingId(null);
  };

  const filtered = bookmarks.filter((bm) => {
    const matchFolder = selectedFolder === 'All' || bm.folder === selectedFolder;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q);
    return matchFolder && matchSearch;
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    onAddBookmark(title.trim(), normalized, folder);
    setTitle('');
    setUrl('');
    setAdding(false);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onAddFolder(newFolderName.trim());
    setFolder(newFolderName.trim());
    setNewFolderName('');
  };

  const exportBookmarks = () => {
    const blob = new Blob([JSON.stringify(bookmarks, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = 'green-dragon-bookmarks.json';
    a.click();
    URL.revokeObjectURL(href);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      try {
        if (file.name.endsWith('.json') || content.trim().startsWith('[')) {
          const parsed = JSON.parse(content) as Array<{ title?: string; url?: string; folder?: string }>;
          const valid: BookmarkItem[] = parsed
            .filter((item) => item && typeof item.url === 'string' && /^https?:\/\//i.test(item.url))
            .map((item, idx) => ({
              id: `imp-${Date.now()}-${idx}`,
              title: String(item.title || extractHost(item.url!)),
              url: item.url!,
              folder: String(item.folder || 'Imported'),
              createdAt: Date.now(),
            }));
          onImportBookmarks(valid);
          setImportNotice(`Imported ${valid.length} bookmarks from JSON.`);
        } else {
          // Support standard Netscape HTML bookmark exports from Chrome/Firefox
          const doc = new DOMParser().parseFromString(content, 'text/html');
          const links = Array.from(doc.querySelectorAll('a[href]'));
          const valid: BookmarkItem[] = links
            .filter((a) => /^https?:\/\//i.test(a.getAttribute('href') || ''))
            .map((a, idx) => ({
              id: `imp-html-${Date.now()}-${idx}`,
              title: (a.textContent || extractHost(a.getAttribute('href')!)).trim(),
              url: a.getAttribute('href')!,
              folder: 'Imported',
              createdAt: Date.now(),
            }));
          onImportBookmarks(valid);
          setImportNotice(`Imported ${valid.length} bookmarks from HTML.`);
        }
      } catch {
        setImportNotice('Could not parse bookmark file. Please use JSON or Netscape HTML.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
              Bookmark Library
            </h1>
            <p className="mt-1 text-xs text-zinc-400 tabular-nums">
              {bookmarks.length} saved items · {folders.length} folders
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/20 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-emerald-500/10">
              <Upload className="h-3.5 w-3.5 text-emerald-400" />
              <span>Import</span>
              <input type="file" accept=".json,.html,.htm" onChange={handleImportFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={exportBookmarks}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/20 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-emerald-500/10"
            >
              <Download className="h-3.5 w-3.5 text-emerald-400" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => setAdding((v) => !v)}
              className="nx-glow-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-black"
            >
              <Plus className="h-4 w-4" />
              <span>Add Bookmark</span>
            </button>
          </div>
        </div>

        {importNotice && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/35 px-4 py-2.5 text-xs text-emerald-200">
            {importNotice}
          </div>
        )}

        {adding && (
          <form onSubmit={handleSave} className="nx-holo-card mt-4 grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />
            <select
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              className="rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-emerald-400 focus:outline-none"
            >
              {folders.map((f) => (
                <option key={f} value={f} className="bg-[#06110c]">
                  {f}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="nx-glow-btn rounded-xl px-4 py-2.5 text-sm font-semibold text-black"
            >
              Save
            </button>
          </form>
        )}

        {/* Search & Folders */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...folders].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFolder(f)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedFolder === f
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/35'
                    : 'bg-white/[0.03] text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-black/45 px-3 py-2">
              <Search className="h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter bookmarks..."
                className="w-40 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
            </div>

            <form onSubmit={handleCreateFolder} className="flex items-center gap-1">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New folder"
                className="w-28 rounded-xl border border-emerald-500/20 bg-black/45 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Create bookmark folder"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/15"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Bookmark List */}
        <div className="nx-holo-card mt-5 divide-y divide-emerald-500/12 overflow-hidden rounded-3xl">
          {filtered.map((bm) =>
            editingId === bm.id ? (
              <form
                key={bm.id}
                onSubmit={commitEdit}
                className="grid grid-cols-1 gap-2.5 bg-emerald-950/25 px-4 py-3.5 sm:grid-cols-12 sm:items-center"
              >
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  aria-label="Edit bookmark title"
                  className="rounded-xl border border-emerald-500/25 bg-black/60 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-400 focus:outline-none sm:col-span-4"
                />
                <input
                  type="text"
                  required
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  aria-label="Edit bookmark URL"
                  className="rounded-xl border border-emerald-500/25 bg-black/60 px-3 py-2 font-mono text-xs text-zinc-100 focus:border-emerald-400 focus:outline-none sm:col-span-4"
                />
                <select
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  aria-label="Edit bookmark folder"
                  className="rounded-xl border border-emerald-500/25 bg-black/60 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-400 focus:outline-none sm:col-span-2"
                >
                  {folders.map((f) => (
                    <option key={f} value={f} className="bg-[#06110c]">
                      {f}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-end gap-1 sm:col-span-2">
                  <button
                    type="submit"
                    aria-label="Save bookmark changes"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-black hover:bg-emerald-400"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    aria-label="Cancel bookmark editing"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-zinc-300 hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </form>
            ) : (
              <div
                key={bm.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-emerald-500/8"
              >
                <button
                  type="button"
                  onClick={() => onOpenUrl(bm.url)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <SiteFavicon url={bm.url} label={bm.title} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">{bm.title}</p>
                    <p className="truncate font-mono text-xs text-zinc-400">
                      {extractHost(bm.url)} · {bm.folder}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(bm)}
                    aria-label={`Edit ${bm.title}`}
                    title="Edit bookmark"
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-300"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenUrl(bm.url)}
                    aria-label={`Open ${bm.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-300"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteBookmark(bm.id)}
                    aria-label={`Delete ${bm.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          )}

          {filtered.length === 0 && (
            <div className="p-10 text-center text-sm text-zinc-400">
              No bookmarks match this folder or filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
