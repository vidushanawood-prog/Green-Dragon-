import { useState } from 'react';
import { extractHost } from '../vault/storage';

interface SiteFaviconProps {
  url: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function SiteFavicon({ url, label, size = 'md' }: SiteFaviconProps) {
  const [failed, setFailed] = useState(false);
  const host = url ? extractHost(url) : '';
  const initial = (label || host || 'X').trim().slice(0, 1).toUpperCase();

  const dimClass =
    size === 'lg'
      ? 'h-11 w-11 rounded-2xl text-base'
      : size === 'sm'
        ? 'h-7 w-7 rounded-lg text-xs'
        : 'h-9 w-9 rounded-xl text-sm';

  const imgClass =
    size === 'lg' ? 'h-7 w-7' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  const faviconSrc = host
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`
    : '';

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden border border-emerald-400/25 bg-gradient-to-br from-[#0e231a] via-[#07130e] to-black shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ${dimClass}`}
    >
      {faviconSrc && !failed ? (
        <img
          src={faviconSrc}
          alt={label ? `${label} icon` : `${host} icon`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${imgClass} rounded-md object-contain`}
        />
      ) : (
        <span className="font-display font-bold text-emerald-300">{initial}</span>
      )}
    </div>
  );
}
