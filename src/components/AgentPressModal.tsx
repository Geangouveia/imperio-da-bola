import React, { useState } from 'react';
import { Flame, Megaphone, Newspaper, X } from 'lucide-react';
import { GameState } from '../engine/types';
import { findAnyClub, getOvrBadgeStyle } from '../engine/format';
import {
  AGENT_PRESS_OUTLETS,
  AGENT_PRESS_TOPICS,
  getClubRelation,
  getClubRelationBadge,
  PressOutletId,
  PressTopicId,
} from '../engine/v16Systems';

interface AgentPressModalProps {
  state: GameState;
  playerId: string;
  onGiveInterview: (
    playerId: string,
    outletId: PressOutletId,
    topicId: PressTopicId
  ) => { headline: string; feedback: string; tone: 'good' | 'bad' | 'mixed' };
  onClose: () => void;
}

export const AgentPressModal: React.FC<AgentPressModalProps> = ({
  state,
  playerId,
  onGiveInterview,
  onClose,
}) => {
  const [outletId, setOutletId] = useState<PressOutletId>('tv_nacional');
  const [topicId, setTopicId] = useState<PressTopicId>('demand_playtime');
  const [result, setResult] = useState<{
    headline: string;
    feedback: string;
    tone: 'good' | 'bad' | 'mixed';
  } | null>(null);

  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;

  const club = findAnyClub(state, player.clubId);
  const relScore = getClubRelation(state, player.clubId);
  const relBadge = getClubRelationBadge(relScore);

  const handleSubmit = () => {
    const res = onGiveInterview(player.id, outletId, topicId);
    if (res.headline || res.feedback) {
      setResult(res);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[460px] max-h-[93dvh] bg-[#0d1520] border border-amber-500/45 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-amber-500/15 via-[#182132] to-[#0d1520] border-b border-slate-800 shrink-0">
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
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Megaphone className="w-3 h-3" />
                  Coletiva & Bastidores da Imprensa
                </div>
                <h2 className="text-base font-black text-white truncate">{player.name}</h2>
                <div className="text-[11px] text-slate-300 flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span>{club?.name ?? 'Livre'}</span>
                  <span>• {player.seasonStats.matches}J {player.seasonStats.goals}G {player.seasonStats.assists}A</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {club && (
            <div className="mt-2.5 flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5 text-[10px]">
              <span className="text-slate-400 font-bold">Sua relação com o {club.shortName}:</span>
              <span className={`font-black px-2 py-0.5 rounded-md border ${relBadge.colorClass}`}>
                {relBadge.label}
              </span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          {result ? (
            <div className="space-y-3 py-2 animate-fade-in">
              <div
                className={`rounded-2xl p-4 border space-y-2 ${
                  result.tone === 'good'
                    ? 'bg-emerald-500/15 border-emerald-400/50'
                    : 'bg-rose-500/15 border-rose-500/50'
                }`}
              >
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                  <Newspaper className="w-3.5 h-3.5" />
                  Manchete na Imprensa
                </div>
                {result.headline && (
                  <div className="text-sm font-black text-white leading-snug">
                    {result.headline}
                  </div>
                )}
                <p className="text-xs text-slate-200 leading-relaxed">{result.feedback}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Entendido e Voltar
              </button>
            </div>
          ) : (
            <>
              {/* Step 1: Choose Media Outlet */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  1. Escolha o Veículo de Imprensa
                </div>
                <div className="space-y-1.5">
                  {AGENT_PRESS_OUTLETS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setOutletId(o.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                        outletId === o.id
                          ? 'bg-sky-500/15 border-sky-400/60'
                          : 'bg-[#101927] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <span>{o.emoji}</span>
                        <span>{o.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{o.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Choose Topic / Statement */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  2. Escolha o Tom da Sua Declaração
                </div>
                <div className="space-y-1.5">
                  {AGENT_PRESS_TOPICS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTopicId(t.id)}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer space-y-1 ${
                        topicId === t.id
                          ? t.id === 'attack_coach'
                            ? 'bg-rose-500/15 border-rose-400/60'
                            : t.id === 'praise_club'
                              ? 'bg-emerald-500/15 border-emerald-400/60'
                              : 'bg-amber-500/15 border-amber-400/60'
                          : 'bg-[#101927] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <span>{t.emoji}</span>
                        <span>{t.label}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 italic leading-snug">
                        {t.quotePreview}
                      </div>
                      <div className="text-[10px] font-bold text-amber-300">{t.riskTag}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={!player.clubId}
                onClick={handleSubmit}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                Chamar a Imprensa & Dar Entrevista Agora
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
