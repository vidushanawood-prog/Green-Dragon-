import { motion, AnimatePresence } from 'motion/react';
import {
  Bookmark,
  BookmarkPlus,
  BookOpen,
  Clock,
  Columns2,
  CopyPlus,
  Download,
  EyeOff,
  FileText,
  FolderKanban,
  Info,
  Languages,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Palette,
  Plus,
  QrCode,
  Search,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { BrowserTab, ScreenId, ThemePresetId } from '../types/browser';

interface BrowserMenuSheetProps {
  open: boolean;
  activeTab: BrowserTab;
  isBookmarked: boolean;
  aiEnabled: boolean;
  themePreset: ThemePresetId;
  splitScreenActive: boolean;
  isFullscreen: boolean;
  onClose: () => void;
  onOpenScreen: (screen: ScreenId) => void;
  onNewTab: (isPrivate?: boolean) => void;
  onDuplicateActiveTab: () => void;
  onToggleSplitScreen: () => void;
  onToggleFullscreen: () => void;
  onSavePageOffline: () => void;
  onToggleBookmark: () => void;
  onToggleDesktopMode: () => void;
  onToggleReaderMode: () => void;
  onToggleNightAmoled: () => void;
  onTranslateCurrentPage: () => void;
  onOpenFindInPage: () => void;
  onOpenQrTools: () => void;
  onSharePage: () => void;
}

export function BrowserMenuSheet({
  open,
  activeTab,
  isBookmarked,
  aiEnabled,
  themePreset,
  splitScreenActive,
  isFullscreen,
  onClose,
  onOpenScreen,
  onNewTab,
  onDuplicateActiveTab,
  onToggleSplitScreen,
  onToggleFullscreen,
  onSavePageOffline,
  onToggleBookmark,
  onToggleDesktopMode,
  onToggleReaderMode,
  onToggleNightAmoled,
  onTranslateCurrentPage,
  onOpenFindInPage,
  onOpenQrTools,
  onSharePage,
}: BrowserMenuSheetProps) {
  const hasUrl = Boolean(activeTab.url);
  const isAmoledNight = themePreset === 'amoled-green';

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="GREEN DRAGON Command Menu"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="nx-holo-card max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-emerald-400/40 sm:hidden" />

            <div className="flex items-center justify-between border-b border-emerald-400/15 pb-3.5">
              <div className="flex items-center gap-2.5">
                <LayoutGrid className="h-4 w-4 text-lime-400" />
                <h2 className="font-display text-base font-bold text-zinc-50">
                  GREEN DRAGON Menu
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-emerald-500/15 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Primary Holographic Menu List */}
            <div className="mt-3 space-y-1">
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('search'))}
                className="flex w-full items-center gap-3.5 rounded-2xl bg-emerald-500/12 px-3.5 py-2.5 text-left text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/20"
              >
                <Search className="h-4 w-4 text-emerald-400" />
                <span>GREEN DRAGON Search</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('command-center'))}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <LayoutGrid className="h-4 w-4 text-emerald-300" />
                <span>GREEN DRAGON Command Center</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => runAndClose(() => onNewTab(false))}
                  className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/15 bg-black/40 px-3.5 py-2.5 text-left text-xs font-medium text-zinc-100 hover:bg-emerald-500/15"
                >
                  <Plus className="h-4 w-4 text-lime-400" />
                  <span>New Tab</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(() => onNewTab(true))}
                  className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/15 bg-black/40 px-3.5 py-2.5 text-left text-xs font-medium text-zinc-100 hover:bg-emerald-500/15"
                >
                  <EyeOff className="h-4 w-4 text-emerald-300" />
                  <span>Private Tab</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => runAndClose(onDuplicateActiveTab)}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <CopyPlus className="h-4 w-4 text-emerald-300" />
                <span>Duplicate Current Tab</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onToggleSplitScreen)}
                className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <span className="flex items-center gap-3.5">
                  <Columns2 className="h-4 w-4 text-emerald-300" />
                  <span>Split-Screen Browsing</span>
                </span>
                <span className="font-mono text-[11px] text-emerald-300">
                  {splitScreenActive ? 'Active' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onToggleFullscreen)}
                className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <span className="flex items-center gap-3.5">
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Maximize2 className="h-4 w-4 text-emerald-300" />
                  )}
                  <span>Fullscreen Browsing</span>
                </span>
                <span className="font-mono text-[11px] text-emerald-300">
                  {isFullscreen ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('bookmarks'))}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <Bookmark className="h-4 w-4 text-amber-300" />
                <span>Bookmarks</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('productivity'))}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <FileText className="h-4 w-4 text-emerald-300" />
                <span>Reading List, Offline Pages & Notes</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('history'))}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <Clock className="h-4 w-4 text-cyan-300" />
                <span>History</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('downloads'))}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <Download className="h-4 w-4 text-lime-300" />
                <span>Downloads</span>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('settings'))}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15"
              >
                <Settings className="h-4 w-4 text-emerald-400" />
                <span>Settings</span>
              </button>

              {/* Live Night / Pure AMOLED Mode Switch */}
              <div className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5">
                <div className="flex items-center gap-3.5 text-sm font-medium text-zinc-100">
                  <Moon className="h-4 w-4 text-lime-300" />
                  <span>AMOLED Night Mode</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isAmoledNight}
                  aria-label="Toggle AMOLED Night Mode"
                  onClick={onToggleNightAmoled}
                  className={`relative h-7 w-12 rounded-full border transition-all ${
                    isAmoledNight
                      ? 'border-lime-300/60 bg-gradient-to-r from-emerald-500 to-lime-400'
                      : 'border-zinc-700 bg-zinc-800'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      isAmoledNight ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {aiEnabled && (
                <button
                  type="button"
                  disabled={!hasUrl}
                  onClick={() => runAndClose(onTranslateCurrentPage)}
                  className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15 disabled:opacity-35"
                >
                  <Languages className="h-4 w-4 text-emerald-300" />
                  <span>Translate Page</span>
                </button>
              )}

              <button
                type="button"
                disabled={!hasUrl}
                onClick={() => runAndClose(onSharePage)}
                className="flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-zinc-100 transition-colors hover:bg-emerald-500/15 disabled:opacity-35"
              >
                <Share2 className="h-4 w-4 text-emerald-400" />
                <span>Share Webpage</span>
              </button>
            </div>

            {/* Compact Page & Feature Tools Grid */}
            <div className="mt-4 grid grid-cols-4 gap-2 border-t border-emerald-400/15 pt-4">
              <button
                type="button"
                disabled={!hasUrl}
                onClick={() => runAndClose(onToggleBookmark)}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40 disabled:opacity-35"
              >
                <Star className={`h-4 w-4 ${isBookmarked ? 'fill-lime-400 text-lime-400' : 'text-emerald-400'}`} />
                <span>{isBookmarked ? 'Saved' : 'Star'}</span>
              </button>
              <button
                type="button"
                disabled={!hasUrl || !activeTab.extracted}
                onClick={() => runAndClose(onSavePageOffline)}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40 disabled:opacity-35"
              >
                <BookmarkPlus className="h-4 w-4 text-lime-300" />
                <span>Offline</span>
              </button>
              <button
                type="button"
                disabled={!hasUrl}
                onClick={() => runAndClose(onOpenFindInPage)}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40 disabled:opacity-35"
              >
                <Search className="h-4 w-4 text-emerald-400" />
                <span>Find</span>
              </button>
              <button
                type="button"
                disabled={!hasUrl}
                onClick={() => runAndClose(onToggleDesktopMode)}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] disabled:opacity-35 ${
                  activeTab.isDesktopMode
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-emerald-500/15 bg-black/45 text-zinc-200 hover:border-emerald-400/40'
                }`}
              >
                <Monitor className="h-4 w-4" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                disabled={!hasUrl}
                onClick={() => runAndClose(onToggleReaderMode)}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] disabled:opacity-35 ${
                  activeTab.isReaderMode
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-emerald-500/15 bg-black/45 text-zinc-200 hover:border-emerald-400/40'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                <span>Reader</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(onOpenQrTools)}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40"
              >
                <QrCode className="h-4 w-4 text-emerald-300" />
                <span>QR Tools</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('shield'))}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40"
              >
                <Shield className="h-4 w-4 text-emerald-400" />
                <span>Shield</span>
              </button>
              {aiEnabled && (
                <button
                  type="button"
                  onClick={() => runAndClose(() => onOpenScreen('ai'))}
                  className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40"
                >
                  <Sparkles className="h-4 w-4 text-lime-400" />
                  <span>Dragon AI</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('tab-groups'))}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40"
              >
                <FolderKanban className="h-4 w-4 text-emerald-300" />
                <span>Groups</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('theme-studio'))}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40"
              >
                <Palette className="h-4 w-4 text-lime-300" />
                <span>Studio</span>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(() => onOpenScreen('about'))}
                className="flex flex-col items-center gap-1 rounded-xl border border-emerald-500/15 bg-black/45 p-2.5 text-[11px] text-zinc-200 hover:border-emerald-400/40"
              >
                <Info className="h-4 w-4 text-emerald-300" />
                <span>APK Zip</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
