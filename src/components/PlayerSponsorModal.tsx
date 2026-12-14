import React, { useState } from 'react';
import { CheckCircle2, Lock, Megaphone, MessageCircle, X } from 'lucide-react';
import { BrandSponsorCategory, GameState } from '../engine/types';
import { formatMoney, getOvrBadgeStyle } from '../engine/format';
import { BRAND_CATEGORY_LABELS, getPlayerBrandOffers } from '../engine/v14Systems';
import { getPlayerCommercialTier } from '../engine/v15Systems';

interface PlayerSponsorModalProps {
  state: GameState;
  playerId: string;
  onNegotiateBrand: (playerId: string, brandId: string) => void;
  onQuickSignBrand: (playerId: string, brandId: string, offeredWeeks: number) => void;
  onClose: () => void;
}

export const PlayerSponsorModal: React.FC<PlayerSponsorModalProps> = ({
  state,
  playerId,
  onNegotiateBrand,
  onQuickSignBrand,
  onClose,
}) => {
  const [cat, setCat] = useState<BrandSponsorCategory>('esportivo');

  const player = state.players.find((p) => p.id === playerId && p.isClient);
  if (!player) return null;

  const offers = getPlayerBrandOffers(state, player);
  const filtered = offers.filter((o) => o.category === cat);
  const activeDeals = player.brandSponsors ?? [];
  const totalAgentMonthly = activeDeals.reduce(
    (s, d) => s + Math.round(d.monthlyValue * ((d.agentCommissionPct ?? player.commissionPct) / 100)),
    0
  );
  const commTier = getPlayerCommercialTier(player.ovr);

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
                  Patrocínios Reais • Nível OVR {player.ovr}
                </div>
                <h2 className="text-base font-black text-white truncate">{player.name}</h2>
                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${commTier.colorClass}`}>
                    {commTier.label}
                  </span>
                  <span className="text-[10px] text-slate-300">
                    {player.age} anos • {player.careerMatches + player.seasonStats.matches}J prof. • Com.{' '}
                    <strong className="text-emerald-400">{player.commissionPct}%</strong>
                  </span>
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

          <div className="mt-2 text-[10px] text-slate-300 bg-slate-900/70 border border-slate-800 rounded-xl px-2.5 py-1.5">
            💡 <strong>{commTier.hint}.</strong> Cada marca propõe seu próprio prazo — toque em{' '}
            <strong className="text-emerald-300">Negociar (Chat IA)</strong> para conversar direto com o diretor e brigar por valor, prazo e sua %!
          </div>

          {/* Active deals strip */}
          <div className="mt-2.5 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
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
                Nenhuma marca fechada ainda. Negocie até 1 marca por categoria abaixo!
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeDeals.map((d) => (
                  <span
                    key={d.id}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200"
                  >
                    ✓ {d.brand} • {formatMoney(d.monthlyValue)}/m ({d.agentCommissionPct ?? player.commissionPct}% • {d.weeksRemaining}s)
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category Bar */}
        <div className="p-3 border-b border-slate-800 bg-[#0b121c] shrink-0">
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
        </div>

        {/* Brand List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">
            {BRAND_CATEGORY_LABELS[cat]}
          </div>

          {filtered.map((b) => {
            const disabled = !b.eligible || b.alreadyHasCategory || b.alreadySignedBrand;
            return (
              <div
                key={b.id}
                className={`p-3 rounded-2xl border space-y-2 ${
                  b.alreadySignedBrand
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : !b.eligible
                      ? 'bg-slate-900/50 border-slate-800/70 opacity-65'
                      : 'bg-[#101927] border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-base">{b.emoji}</span>
                      <span className="text-xs font-black text-white truncate">{b.brand}</span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                        ⏱️ {b.offeredDurationLabel.split(' (')[0]}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{b.tagline}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] tabular-nums">
                      <span className="font-bold text-amber-300">
                        Oferta inicial: {formatMoney(b.monthlyValue)}/mês
                      </span>
                      <span className="font-black text-emerald-400">
                        Sua fatia ({player.commissionPct}%): +{formatMoney(b.agentMonthlyCut)}/mês
                      </span>
                    </div>
                  </div>
                </div>

                {b.alreadySignedBrand ? (
                  <div className="py-1.5 px-3 rounded-xl bg-emerald-600/25 text-emerald-300 text-[10px] font-black flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Contrato Ativo
                  </div>
                ) : !b.eligible ? (
                  <div className="py-1.5 px-3 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-bold flex items-center justify-center gap-1 text-center">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>{b.lockReason ?? `Exige OVR ${b.minOvr}+ para negociar`}</span>
                  </div>
                ) : b.alreadyHasCategory ? (
                  <div className="py-1.5 px-3 rounded-xl bg-slate-800 text-slate-400 text-[10px] font-bold text-center">
                    Categoria já ocupada por outra marca
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onNegotiateBrand(player.id, b.id)}
                      className="py-2 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      💬 Negociar (Chat IA)
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onQuickSignBrand(player.id, b.id, b.offeredWeeks)}
                      className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                    >
                      Aceitar Rápido
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
