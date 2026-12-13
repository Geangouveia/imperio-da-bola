import React from 'react';
import { Award, Building2, CheckCircle2, Crown } from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney, getDivisionLetter } from '../engine/format';
import { ClubBadge } from './ClubBadge';

interface ClubPurchaseOverlayProps {
  state: GameState;
  onDismiss: () => void;
}

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${4 + ((idx * 17) % 92)}%`,
  delay: `${(idx % 8) * 0.14}s`,
  duration: `${2.2 + (idx % 5) * 0.35}s`,
  size: idx % 3 === 0 ? 10 : idx % 2 === 0 ? 8 : 6,
  rotate: `${(idx * 47) % 360}deg`,
}));

export const ClubPurchaseOverlay: React.FC<ClubPurchaseOverlayProps> = ({
  state,
  onDismiss,
}) => {
  if (!state.lastPurchasedClubId) return null;
  const club = state.clubs.find((c) => c.id === state.lastPurchasedClubId);
  if (!club) return null;

  const totalOwned = state.ownedClubIds.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden animate-fade-in">
      {/* Confetti falling with club colors */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI_PIECES.map((piece) => (
          <span
            key={piece.id}
            className="purchase-confetti absolute -top-4 rounded-sm"
            style={{
              left: piece.left,
              width: `${piece.size}px`,
              height: `${Math.round(piece.size * 1.5)}px`,
              backgroundColor:
                piece.id % 3 === 0
                  ? club.primaryColor
                  : piece.id % 3 === 1
                    ? club.secondaryColor
                    : '#f59e0b',
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              transform: `rotate(${piece.rotate})`,
            }}
          />
        ))}
      </div>

      {/* Acquisition Card */}
      <div className="relative w-full max-w-[400px] bg-[#101824] border border-amber-500/50 rounded-2xl p-6 text-center shadow-2xl animate-slide-up">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-black uppercase tracking-wider mb-4">
          <Crown className="w-3.5 h-3.5" />
          {state.lastBuyoutVoteResult?.approved && state.lastBuyoutVoteResult.clubId === club.id
            ? `Votação Aprovada (${state.lastBuyoutVoteResult.yesPct}%) • 100% SAF`
            : 'Aquisição Concluída • 100% SAF'}
        </div>

        {/* Crest + Pulsing Stadium Ring */}
        <div className="relative w-28 h-28 mx-auto my-2 flex items-center justify-center">
          <div
            className="purchase-ring absolute inset-0 rounded-full border-2"
            style={{ borderColor: club.primaryColor }}
          />
          <div
            className="purchase-ring-delayed absolute inset-2 rounded-full border-2"
            style={{ borderColor: club.secondaryColor }}
          />
          <div className="purchase-badge-pop relative z-10">
            <ClubBadge club={club} size="lg" />
          </div>
        </div>

        <h2 className="text-2xl font-black text-white mt-4 tracking-tight">
          {club.name}
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          {club.city} • Brasileirão Série {getDivisionLetter(club.division)}
        </p>

        <div className="grid grid-cols-2 gap-2 mt-5 text-left">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-emerald-400" />
              Avaliação
            </div>
            <div className="text-sm font-black text-amber-300 tabular-nums mt-0.5">
              {formatMoney(club.valuation)}
            </div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
              <Award className="w-3 h-3 text-sky-400" />
              Seu Grupo
            </div>
            <div className="text-sm font-black text-white tabular-nums mt-0.5">
              {totalOwned} {totalOwned === 1 ? 'clube' : 'clubes'}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-300 mt-4 leading-relaxed">
          A torcida comemora na sede! Os contratos foram registrados em cartório e{' '}
          <strong className="text-white">{state.agent.name}</strong> assume oficialmente o comando do clube.
        </p>

        <button
          onClick={onDismiss}
          className="w-full mt-5 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
          Assumir Comando do Clube
        </button>
      </div>
    </div>
  );
};

