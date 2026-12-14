import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Megaphone, X } from 'lucide-react';
import { BrandSponsorCategory, GameState } from '../engine/types';
import { formatMoney, getOvrBadgeStyle } from '../engine/format';
import { BRAND_CATEGORY_LABELS, getPlayerBrandOffers } from '../engine/v14Systems';

interface PlayerSponsorModalProps {
  state: GameState;
  playerId: string;
  onSignBrand: (playerId: string, brandId: string, durationSeasons: 1 | 2) => void;
  onClose: () => void;
}

export const PlayerSponsorModal: React.FC<PlayerSponsorModalProps> = ({
  state,
  playerId,
  onSignBrand,
  onClose,
}) => {
  const [cat, setCat] = useState<BrandSponsorCategory>('esportivo');
  const [duration, setDuration] = useState<1 | 2>(1);

  const player = state.players.find((p) => p.id === playerId && p.isClient);
  if (!player) return null;

  const offers = getPlayerBrandOffers(state, player);
  const filtered = offers.filter((o) => o.category === cat);
  const activeDeals = player.brandSponsors ?? [];
  const totalMonthly = activeDeals.reduce((s, d) => s + d.monthlyValue, 0);
  const totalAgentMonthly = Math.round(totalMonthly * (player.commissionPct / 100));

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[450px] max-h-[92dvh] bg-[#0d1520] border border-emerald-500/40 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-emerald-500/15 via-[#132234] to-[#0d1520] border-b border-slate-800 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0 tabular-nums ${getOvrBadgeStyle(
                  player.ovr
                )}`}
              >
                {player.ovr}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                  <Megaphone className="w-3 h-3" />
                  Patrocínios Reais do Atleta
                </div>
                <h2 className="text-base font-black text-white truncate">{player.name}</h2>
                <div className="text-[11px] text-slate-300">
                  Sua fatia contratual: <strong className="text-emerald-400">{player.commissionPct}%</strong> sobre cada marca
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Active deals strip */}
          <div className="mt-3 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-bold">
                Contratos Ativos ({activeDeals.length}/3 categorias)
              </span>
              <span className="text-emerald-300 font-black tabular-nums">
                Sua comissão: {formatMoney(totalAgentMonthly)}/mês
              </span>
            </div>
            {activeDeals.length === 0 ? (
              <div className="text-[10px] text-slate-500">
                Nenhuma marca fechada ainda. Escolha até 1 marca por categoria abaixo (Esportivo, Alimentos e Tech/TV)!
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeDeals.map((d) => (
                  <span
                    key={d.id}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200"
                  >
                    ✓ {d.brand} • {formatMoney(d.monthlyValue)}/m ({d.weeksRemaining}s)
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category & Duration Bar */}
        <div className="p-3 border-b border-slate-800 bg-[#0b121c] space-y-2 shrink-0">
          <div className="grid grid-cols-3 gap-1">
            {(['esportivo', 'alimentos', 'tecnologia_tv'] as BrandSponsorCategory[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`py-1.5 px-1 rounded-xl text-[10px] font-black cursor-pointer transition border ${
                  cat === c
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {c === 'esportivo' ? '👟 Roupas/Esporte' : c === 'alimentos' ? '🍔 Alimentos' : '📺 Tech & TV'}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-400 font-bold">Duração do contrato:</span>
            <div className="flex gap-1">
              {([1, 2] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  className={`px-2.5 py-1 rounded-lg font-black cursor-pointer ${
                    duration === d
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {d === 1 ? '1 Temporada' : '2 Temporadas'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Brand List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">
            {BRAND_CATEGORY_LABELS[cat]}
          </div>

          {filtered.map((b) => {
            const disabled = !b.eligible || b.alreadyHasCategory || b.alreadySignedBrand;
            return (
              <div
                key={b.id}
                className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                  b.alreadySignedBrand
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : !b.eligible
                      ? 'bg-slate-900/50 border-slate-800/70 opacity-65'
                      : 'bg-[#101927] border-slate-800'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{b.emoji}</span>
                    <span className="text-xs font-black text-white truncate">{b.brand}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {b.categoryLabel}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{b.tagline}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] tabular-nums">
                    <span className="font-bold text-amber-300">
                      Atleta: {formatMoney(b.monthlyValue)}/mês
                    </span>
                    <span className="font-black text-emerald-400">
                      Você ({player.commissionPct}%): +{formatMoney(b.agentMonthlyCut)}/mês
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSignBrand(player.id, b.id, duration)}
                  className={`px-3 py-2 rounded-xl text-[10px] font-black shrink-0 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                    b.alreadySignedBrand
                      ? 'bg-emerald-600/30 text-emerald-300'
                      : !b.eligible
                        ? 'bg-slate-800 text-slate-500'
                        : b.alreadyHasCategory
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {b.alreadySignedBrand ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      Ativo
                    </>
                  ) : !b.eligible ? (
                    <>
                      <Lock className="w-3 h-3" />
                      OVR {b.minOvr}+
                    </>
                  ) : b.alreadyHasCategory ? (
                    'Cat. Ocupada'
                  ) : (
                    <>
                      <Award className="w-3 h-3" />
                      Fechar
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
