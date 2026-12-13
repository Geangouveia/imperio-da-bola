import React, { useEffect, useState } from 'react';
import { Award, Building2, CheckCircle2, Crown, FileSignature, Gavel, Sparkles } from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney, getDivisionLetter } from '../engine/format';
import { ClubBadge } from './ClubBadge';

interface ClubPurchaseOverlayProps {
  state: GameState;
  onDismiss: () => void;
}

const CONFETTI_PIECES = Array.from({ length: 38 }, (_, idx) => ({
  id: idx,
  left: `${2 + ((idx * 19) % 95)}%`,
  delay: `${(idx % 10) * 0.11}s`,
  duration: `${1.9 + (idx % 5) * 0.32}s`,
  size: idx % 3 === 0 ? 11 : idx % 2 === 0 ? 8 : 6,
  rotate: `${(idx * 43) % 360}deg`,
}));

export const ClubPurchaseOverlay: React.FC<ClubPurchaseOverlayProps> = ({
  state,
  onDismiss,
}) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    if (!state.lastPurchasedClubId) return;
    setStage(0);
    const t1 = setTimeout(() => setStage(1), 950);
    const t2 = setTimeout(() => setStage(2), 1950);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [state.lastPurchasedClubId]);

  if (!state.lastPurchasedClubId) return null;
  const club = state.clubs.find((c) => c.id === state.lastPurchasedClubId);
  if (!club) return null;

  const totalOwned = state.ownedClubIds.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-hidden animate-fade-in">
      {/* Explosive Confetti + Fireworks in Stage 2 */}
      {stage === 2 && (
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
      )}

      {/* STAGE 0: Signing Contract in Notary */}
      {stage === 0 && (
        <div className="relative w-full max-w-[380px] bg-[#101824] border border-sky-500/50 rounded-2xl p-6 text-center shadow-2xl animate-slide-up space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-400/40 mx-auto flex items-center justify-center animate-bounce">
            <FileSignature className="w-8 h-8 text-sky-300" />
          </div>
          <div>
            <div className="text-[11px] font-black uppercase tracking-widest text-sky-300">
              Cartório & Registro SAF
            </div>
            <h2 className="text-xl font-black text-white mt-1">
              Assinando Compra do {club.name}...
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Transferindo 100% das ações para {state.agent.name}
            </p>
          </div>
          <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 animate-pulse"
              style={{ width: '82%' }}
            />
          </div>
        </div>
      )}

      {/* STAGE 1: Gavel Slam / Official Stamp */}
      {stage === 1 && (
        <div className="relative w-full max-w-[380px] bg-[#101824] border-2 border-amber-400 rounded-2xl p-6 text-center shadow-2xl purchase-badge-pop space-y-4">
          <div className="w-20 h-20 rounded-full bg-amber-400/20 border-2 border-amber-400 mx-auto flex items-center justify-center">
            <Gavel className="w-10 h-10 text-amber-300" />
          </div>
          <div className="inline-block px-4 py-1.5 rounded-xl border-2 border-emerald-400 bg-emerald-500/20 text-emerald-300 text-sm font-black uppercase tracking-widest -rotate-2">
            MARTELO BATIDO! 100% SAF!
          </div>
          <h2 className="text-2xl font-black text-white">{club.name}</h2>
          <p className="text-xs text-amber-200 font-bold">
            Torcida em festa na porta da sede!
          </p>
        </div>
      )}

      {/* STAGE 2: Full Stadium Celebration & Reveal */}
      {stage === 2 && (
        <div className="relative w-full max-w-[400px] bg-[#101824] border-2 border-amber-500/60 rounded-2xl p-6 text-center shadow-2xl animate-slide-up">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-black uppercase tracking-wider mb-4">
            <Crown className="w-3.5 h-3.5" />
            {state.lastBuyoutVoteResult?.approved && state.lastBuyoutVoteResult.clubId === club.id
              ? `Votação Aprovada (${state.lastBuyoutVoteResult.yesPct}%) • Novo Dono!`
              : 'Aquisição Oficial Concluída • 100% SAF'}
          </div>

          {/* Crest + Triple Pulsing Stadium Lights */}
          <div className="relative w-32 h-32 mx-auto my-2 flex items-center justify-center">
            <div
              className="purchase-ring absolute inset-0 rounded-full border-2"
              style={{ borderColor: club.primaryColor }}
            />
            <div
              className="purchase-ring-delayed absolute inset-2 rounded-full border-2"
              style={{ borderColor: club.secondaryColor }}
            />
            <div
              className="absolute inset-4 rounded-full blur-xl opacity-35"
              style={{ backgroundColor: club.primaryColor }}
            />
            <div className="purchase-badge-pop relative z-10">
              <ClubBadge club={club} size="lg" />
            </div>
          </div>

          <h2 className="text-2xl font-black text-white mt-3 tracking-tight flex items-center justify-center gap-1.5">
            <Sparkles className="w-5 h-5 text-amber-400" />
            {club.name}
            <Sparkles className="w-5 h-5 text-amber-400" />
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {club.city} • Brasileirão Série {getDivisionLetter(club.division)}
          </p>

          <div className="grid grid-cols-2 gap-2 mt-4 text-left">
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
            Fogos no estádio e torcida cantando seu nome! Os contratos foram registrados e{' '}
            <strong className="text-white">{state.agent.name}</strong> assume oficialmente o comando do clube!
          </p>

          <button
            onClick={onDismiss}
            className="w-full mt-5 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            Assumir Comando do Clube
          </button>
        </div>
      )}
    </div>
  );
};
