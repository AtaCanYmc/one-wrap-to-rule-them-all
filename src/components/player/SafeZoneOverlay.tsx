import type { SafeZoneMode } from '../../store/useWrapStore';
import { isEmbedMode } from '../../utils/shareUrl';

export interface SafeZoneProfile {
  top: number;
  bottom: number;
  right: number;
  left: number;
  tag: string;
}

export const SAFE_ZONE_PROFILES: Record<Exclude<SafeZoneMode, 'off'>, SafeZoneProfile> = {
  universal: { top: 14, bottom: 24, right: 16, left: 6, tag: 'Universal Safe-Zone' },
  reels: { top: 12, bottom: 22, right: 15, left: 5, tag: 'Reels Safe-Zone' },
  tiktok: { top: 13, bottom: 24, right: 16, left: 5, tag: 'TikTok Safe-Zone' },
  shorts: { top: 11, bottom: 20, right: 14, left: 5, tag: 'Shorts Safe-Zone' },
};

interface SafeZoneOverlayProps {
  mode: SafeZoneMode;
}

export function SafeZoneOverlay({ mode }: SafeZoneOverlayProps) {
  if (mode === 'off' || isEmbedMode()) return null;

  const p = SAFE_ZONE_PROFILES[mode];
  const safeAreaPct = Math.round(((100 - p.top - p.bottom) * (100 - p.left - p.right)) / 100);
  const dangerBg = 'rgba(255, 77, 61, 0.14)';

  return (
    <div
      data-testid="safe-zone-overlay"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 select-none overflow-hidden"
    >
      {/* Top danger band */}
      <div
        className="absolute inset-x-0 top-0"
        style={{ height: `${p.top}%`, backgroundColor: dangerBg }}
      />

      {/* Bottom danger band + ghost caption/audio bars */}
      <div
        className="absolute inset-x-0 bottom-0 flex flex-col justify-end gap-2 px-4 pb-5"
        style={{ height: `${p.bottom}%`, backgroundColor: dangerBg }}
      >
        <div className="h-2 w-2/3 rounded-full bg-white/15" />
        <div className="h-2 w-1/2 rounded-full bg-white/15" />
      </div>

      {/* Left danger band */}
      <div
        className="absolute left-0"
        style={{
          top: `${p.top}%`,
          bottom: `${p.bottom}%`,
          width: `${p.left}%`,
          backgroundColor: dangerBg,
        }}
      />

      {/* Right danger band + 4 ghost action circles */}
      <div
        className="absolute right-0 flex flex-col items-center justify-end gap-3 pb-4"
        style={{
          top: `${p.top}%`,
          bottom: `${p.bottom}%`,
          width: `${p.right}%`,
          backgroundColor: dangerBg,
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-6 w-6 rounded-full border border-white/20 bg-white/15"
          />
        ))}
      </div>

      {/* Dashed safe-zone boundary */}
      <div
        className="absolute border border-dashed border-lime-300/80"
        style={{
          top: `${p.top}%`,
          bottom: `${p.bottom}%`,
          left: `${p.left}%`,
          right: `${p.right}%`,
        }}
      >
        <span className="inline-block rounded-br-lg bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-lime-300">
          {p.tag} · {safeAreaPct}%
        </span>
      </div>
    </div>
  );
}
