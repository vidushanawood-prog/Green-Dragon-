import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { Camera, Download, ImageUp, QrCode, ScanLine, X } from 'lucide-react';

interface QrScannerModalProps {
  open: boolean;
  currentUrl?: string;
  initialMode?: 'scan' | 'generate';
  onClose: () => void;
  onDetectedUrl: (value: string) => void;
}

export function QrScannerModal({
  open,
  currentUrl = '',
  initialMode = 'scan',
  onClose,
  onDetectedUrl,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'scan' | 'generate'>(initialMode);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualResult, setManualResult] = useState<string | null>(null);

  // Generator state
  const [genText, setGenText] = useState(currentUrl || 'https://en.wikipedia.org');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      if (currentUrl) setGenText(currentUrl);
    }
  }, [open, initialMode, currentUrl]);

  useEffect(() => {
    if (!open || mode !== 'generate') return;
    const text = genText.trim();
    if (!text) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(text, {
      width: 320,
      margin: 2,
      color: {
        dark: '#4ade80',
        light: '#040a07',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, mode, genText]);

  useEffect(() => {
    if (!open || mode !== 'scan') return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startCamera = async () => {
      setError(null);
      setManualResult(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera access is not available in this environment. Upload a QR code image below.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setCameraActive(true);
          const scanFrame = () => {
            if (cancelled || !videoRef.current || !canvasRef.current) return;
            const v = videoRef.current;
            const c = canvasRef.current;
            if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
              c.width = v.videoWidth;
              c.height = v.videoHeight;
              const ctx = c.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, c.width, c.height);
                const imgData = ctx.getImageData(0, 0, c.width, c.height);
                const decoded = jsQR(imgData.data, imgData.width, imgData.height);
                if (decoded?.data) {
                  setManualResult(decoded.data);
                  stream?.getTracks().forEach((t) => t.stop());
                  setCameraActive(false);
                  return;
                }
              }
            }
            rafId = window.requestAnimationFrame(scanFrame);
          };
          rafId = window.requestAnimationFrame(scanFrame);
        }
      } catch {
        setError('Camera permission declined or unavailable. You can upload a QR image instead.');
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
      setCameraActive(false);
    };
  }, [open, mode]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (decoded?.data) {
          setManualResult(decoded.data);
        } else {
          setError('No readable QR code was found in that image.');
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = 'green-dragon-qr.png';
    a.click();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="GREEN DRAGON QR Scanner and Generator"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="nx-holo-card w-full max-w-md overflow-hidden rounded-3xl p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2.5">
            <QrCode className="h-5 w-5 text-emerald-400" />
            <h2 className="font-display text-lg font-semibold text-zinc-100">
              GREEN DRAGON QR Tools
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR tools"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-emerald-500/10 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-emerald-500/20 bg-black/55 p-1">
          <button
            type="button"
            onClick={() => setMode('scan')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
              mode === 'scan'
                ? 'bg-emerald-500/25 text-lime-300'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>Scan QR</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('generate')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
              mode === 'generate'
                ? 'bg-emerald-500/25 text-lime-300'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Generate QR</span>
          </button>
        </div>

        {mode === 'scan' ? (
          <>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-emerald-400/30 bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-20'}`}
              />
              <canvas ref={canvasRef} className="hidden" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-44 w-44 overflow-hidden rounded-2xl border-2 border-emerald-400/80 shadow-[0_0_32px_rgba(34,197,94,0.35)]">
                  <motion.div
                    className="absolute inset-x-1 h-0.5 bg-gradient-to-r from-transparent via-lime-300 to-transparent shadow-[0_0_12px_#4ade80]"
                    animate={{ top: ['10%', '88%', '10%'] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </div>
              </div>
              {!cameraActive && !manualResult && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
                  <Camera className="h-8 w-8 text-emerald-400/75" />
                  <p className="text-sm text-zinc-300">
                    {error || 'Starting camera to scan a QR code...'}
                  </p>
                </div>
              )}
            </div>

            {manualResult && (
              <div className="mt-4 rounded-2xl border border-emerald-400/35 bg-emerald-950/45 p-3.5">
                <p className="text-xs text-emerald-300">Decoded address</p>
                <p className="mt-1 break-all font-mono text-xs text-zinc-100">{manualResult}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDetectedUrl(manualResult);
                      onClose();
                    }}
                    className="nx-glow-btn flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-black"
                  >
                    Open in GREEN DRAGON
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualResult(null)}
                    className="rounded-xl border border-emerald-500/25 px-4 py-2.5 text-sm text-zinc-200 hover:bg-emerald-500/10"
                  >
                    Scan Again
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between gap-3">
              <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-950/30 px-4 py-2.5 text-sm font-medium text-emerald-200 transition-colors hover:bg-emerald-500/15">
                <ImageUp className="h-4 w-4" />
                <span>Scan from Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <input
              type="text"
              value={genText}
              onChange={(e) => setGenText(e.target.value)}
              placeholder="Enter any URL or text to encode..."
              className="w-full rounded-xl border border-emerald-400/30 bg-black/65 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
            />

            <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-400/30 bg-[#040a07] p-5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Generated QR code"
                  className="h-56 w-56 rounded-xl border border-emerald-500/25"
                />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center text-xs text-zinc-500">
                  Enter a URL to generate QR
                </div>
              )}
              <p className="mt-3 max-w-full truncate font-mono text-[11px] text-emerald-300">
                {genText || '—'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={handleDownloadQr}
                className="nx-glow-btn flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                <span>Download QR PNG</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-emerald-500/25 px-4 py-2.5 text-xs text-zinc-300 hover:bg-emerald-500/10"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
