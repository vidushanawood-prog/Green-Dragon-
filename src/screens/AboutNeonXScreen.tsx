import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Code2,
  Download,
  FileCode2,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import { GreenDragonCrest3D } from '../animation/GreenDragonCrest3D';
import type { AnimationIntensity, AppIconStyle } from '../types/browser';

interface AndroidFileItem {
  path: string;
  module: string;
  language: string;
  description: string;
  content: string;
}

interface AboutNeonXScreenProps {
  intensity: AnimationIntensity;
  appIconStyle?: AppIconStyle;
  onReplayOnboarding: () => void;
  onBack: () => void;
}

export function AboutNeonXScreen({
  intensity,
  appIconStyle = 'dragon-eye',
  onReplayOnboarding,
  onBack,
}: AboutNeonXScreenProps) {
  const [files, setFiles] = useState<AndroidFileItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [loadingFiles, setLoadingFiles] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/android-files')
      .then((r) => r.json())
      .then((data: { files?: AndroidFileItem[] }) => {
        if (!active) return;
        const list = Array.isArray(data.files) ? data.files : [];
        setFiles(list);
        if (list.length > 0) setSelectedPath(list[0].path);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingFiles(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedFile = files.find((f) => f.path === selectedPath);

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-6xl">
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
            <h1 className="font-display text-2xl font-bold text-zinc-50">About GREEN DRAGON</h1>
            <p className="text-xs text-zinc-400">
              Ultimate Android Edition · Living Emerald Browser
            </p>
          </div>
        </div>

        {/* Hero Product Summary */}
        <div className="nx-holo-card mt-6 flex flex-col items-center justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:p-8">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            <GreenDragonCrest3D
              size="sm"
              iconStyle={appIconStyle}
              intensity={intensity}
            />
            <div>
              <h2 className="nx-metallic-text font-display text-2xl font-bold">
                GREEN DRAGON BROWSER
              </h2>
              <p className="mt-1 text-sm text-emerald-300">
                Android Package: <span className="font-mono">com.greendragon.browser</span>
              </p>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-zinc-400">
                Full-stack emerald browser featuring a Living Dragon background engine, real webpage browsing, Split-Screen, GREEN DRAGON Shield, Offline Reader, Notes, AES-256-GCM encrypted vault bundles, and GREEN DRAGON AI — paired with a downloadable Kotlin + Jetpack Compose + WebView + Room Android Studio Gradle project.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onReplayOnboarding}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 px-4 py-2.5 text-xs font-medium text-zinc-200 hover:bg-emerald-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Welcome</span>
            </button>
            <a
              href="/api/android-project.zip"
              download="green-dragon-android-gradle-project.zip"
              className="nx-glow-btn flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-black"
            >
              <Download className="h-4 w-4" />
              <span>Download Android Gradle ZIP</span>
            </a>
          </div>
        </div>

        {/* Android Native Kotlin Source Explorer */}
        <section className="nx-holo-card mt-6 overflow-hidden rounded-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/15 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-5 w-5 text-emerald-400" />
              <div>
                <h3 className="font-display text-base font-semibold text-zinc-100">
                  Android Native Kotlin / Jetpack Compose Project
                </h3>
                <p className="text-xs text-zinc-400">
                  Inspect generated Gradle Kotlin DSL, GreenDragonWebViewClient, Room Vault, Shield Engine, Autofill & PiP support
                </p>
              </div>
            </div>
            <span className="font-mono text-xs text-emerald-300 tabular-nums">
              {files.length} source files
            </span>
          </div>

          {loadingFiles ? (
            <div className="p-8 text-center text-xs text-zinc-400">Loading Kotlin project files...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="border-b border-emerald-500/15 bg-black/35 p-3 lg:col-span-4 lg:border-b-0 lg:border-r">
                <div className="space-y-1">
                  {files.map((file) => {
                    const active = file.path === selectedPath;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                          active
                            ? 'bg-emerald-500/18 text-emerald-200'
                            : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                        }`}
                      >
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate font-mono text-[11px]">{file.path}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col bg-[#030705] lg:col-span-8">
                {selectedFile && (
                  <>
                    <div className="flex items-center justify-between gap-2 border-b border-emerald-500/12 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-semibold text-emerald-300">
                          {selectedFile.path}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {selectedFile.description}
                        </p>
                      </div>
                      <Code2 className="h-4 w-4 shrink-0 text-zinc-500" />
                    </div>
                    <pre className="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-emerald-100/90">
                      <code>{selectedFile.content}</code>
                    </pre>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
