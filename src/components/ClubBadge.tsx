import React from 'react';
import { AnyClub } from '../engine/format';

interface ClubBadgeProps {
  club?: AnyClub | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const ClubBadge: React.FC<ClubBadgeProps> = ({ club, size = 'md' }) => {
  const dims =
    size === 'xs'
      ? 'w-6 h-6 text-[8px]'
      : size === 'sm'
        ? 'w-8 h-8 text-[9px]'
        : size === 'lg'
          ? 'w-14 h-14 text-sm'
          : 'w-10 h-10 text-[10px]';

  if (!club) {
    return (
      <div
        className={`${dims} rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-400 shrink-0`}
        title="Livre no mercado"
      >
        LIV
      </div>
    );
  }

  return (
    <div
      className={`${dims} relative flex items-center justify-center shrink-0 select-none`}
      title={club.name}
    >
      <svg viewBox="0 0 40 46" className="w-full h-full drop-shadow">
        <defs>
          <clipPath id={`shield-${club.id}-${size}`}>
            <path d="M20 2 L37 8 V22 C37 33 29 40 20 44 C11 40 3 33 3 22 V8 Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#shield-${club.id}-${size})`}>
          <rect x="0" y="0" width="20" height="46" fill={club.primaryColor} />
          <rect x="20" y="0" width="20" height="46" fill={club.secondaryColor} />
          <rect x="0" y="16" width="40" height="14" fill="rgba(9,13,20,0.68)" />
        </g>
        <path
          d="M20 2 L37 8 V22 C37 33 29 40 20 44 C11 40 3 33 3 22 V8 Z"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2"
        />
      </svg>
      <span className="club-badge-text absolute font-black tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {club.shortName}
      </span>
    </div>
  );
};

