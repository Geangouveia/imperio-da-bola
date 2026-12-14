import React from 'react';
import { Award, History, TrendingUp, X } from 'lucide-react';
import { GameState } from '../engine/types';
import {
  findAnyClub,
  formatMoney,
  getAvgRating,
  getOvrBadgeStyle,
  getPositionStyle,
} from '../engine/format';
import {
  getPlayerFullCareerHistory,
  getPlayerTrendInfo,
} from '../engine/v12Systems';
import { getPlayerPreferredClubIds } from '../engine/v15Systems';

interface PlayerHistoryModalProps {
  state: GameState;
  playerId: string;
  onClose: () => void;
}

export const PlayerHistoryModal: React.FC<PlayerHistoryModalProps> = ({
  state,
  playerId,
  onClose,
}) => {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;

  const club = findAnyClub(state, player.clubId);
  const trend = getPlayerTrendInfo(player);
  const history = getPlayerFullCareerHistory(state, player);
  const ovrHist = player.ovrHistory ?? [
    { season: state.season, ovr: player.ovr, value: player.marketValue },
  ];
  const potProgress = Math.min(100, Math.round((player.ovr / Math.max(1, player.pot)) * 100));

  const totalHistMatches =
    history.reduce((s, e) => s + e.matches, 0) + player.seasonStats.matches;
  const totalHistGoals =
    history.reduce((s, e) => s + e.goals, 0) + player.seasonStats.goals;
  const totalHistAssists =
    history.reduce((s, e) => s + e.assists, 0) + player.seasonStats.assists;
  const preferredNames = getPlayerPreferredClubIds(state, player)
    .map((cid) => findAnyClub(state, cid)?.name)
    .filter((n): n is string => Boolean(n));

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[440px] max-h-[88dvh] bg-[#0d1520] border border-slate-700/80 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-[#111b2a] flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shrink-0 tabular-nums ${getOvrBadgeStyle(
                player.ovr
              )}`}
            >
              {player.ovr}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(
                    player.position
                  )}`}
                >
                  {player.position}
                </span>
                <h2 className="text-base font-black text-white truncate">{player.name}</h2>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {club?.name ?? 'Livre'} • {player.age} anos • POT {player.pot} • {formatMoney(player.marketValue)}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${trend.colorClass}`}
                >
                  {trend.label}
                </span>
                {player.isRealPlayer && (
                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    Jogador Real
                  </span>
                )}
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Development & Trend Card */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" />
              Desenvolvimento & Fase Atual
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">{trend.reason}</p>

            <div>
              <div className="flex justify-between text-[10px] font-bold mb-1">
                <span className="text-slate-400">Evolução OVR vs Potencial</span>
                <span className="text-white tabular-nums">
                  OVR {player.ovr} / POT {player.pot} ({potProgress}%)
                </span>
              </div>
              <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-400"
                  style={{ width: `${potProgress}%` }}
                />
              </div>
            </div>

            {/* V15: Current Season Detailed Stats Box */}
            <div>
              <div className="text-[10px] font-bold uppercase text-emerald-300 mb-1">
                Temporada Atual ({state.season})
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                <div className="bg-slate-900 border border-slate-800 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Jogos</div>
                  <div className="font-black text-white tabular-nums">{player.seasonStats.matches}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Gols</div>
                  <div className="font-black text-emerald-400 tabular-nums">{player.seasonStats.goals}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Assist.</div>
                  <div className="font-black text-sky-300 tabular-nums">{player.seasonStats.assists}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Nota</div>
                  <div className="font-black text-amber-300 tabular-nums">
                    ★{getAvgRating(player) || '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* Career Totals */}
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                Carreira Total (Vida Real + Jogo)
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                <div className="bg-slate-900 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Jogos</div>
                  <div className="font-black text-white tabular-nums">{totalHistMatches}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Gols</div>
                  <div className="font-black text-emerald-400 tabular-nums">{totalHistGoals}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Assist.</div>
                  <div className="font-black text-sky-300 tabular-nums">{totalHistAssists}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-1.5 px-1">
                  <div className="text-slate-400">Seleção</div>
                  <div className="font-black text-amber-300 tabular-nums">
                    {player.nationalTeamCaps ?? 0}J / {player.nationalTeamGoals ?? 0}G
                  </div>
                </div>
              </div>
            </div>

            {preferredNames.length > 0 && (
              <div className="text-[11px] bg-amber-500/10 border border-amber-500/30 rounded-xl px-2.5 py-1.5 text-amber-200">
                💛 <strong>Clubes dos Sonhos:</strong> {preferredNames.join(' • ')}
              </div>
            )}

            {/* OVR snapshots across seasons */}
            {ovrHist.length > 0 && (
              <div className="pt-2 border-t border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Evolução por Temporada no Jogo
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {ovrHist.map((snap) => (
                    <div
                      key={snap.season}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-center shrink-0"
                    >
                      <div className="text-[9px] text-slate-400">{snap.season}</div>
                      <div className="text-xs font-black text-emerald-400 tabular-nums">
                        OVR {snap.ovr}
                      </div>
                      <div className="text-[9px] text-amber-300 tabular-nums">
                        {formatMoney(snap.value)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {player.awards && player.awards.length > 0 && (
              <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1">
                {player.awards.map((aw, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300"
                  >
                    <Award className="w-3 h-3" />
                    {aw}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* V15: Relatório Jogo a Jogo da Temporada */}
          {(player.recentMatchLogs?.length ?? 0) > 0 && (
            <div className="bg-[#101927] border border-emerald-500/30 rounded-2xl p-3.5 space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
                📋 Relatório Jogo a Jogo — Temporada {state.season} ({player.recentMatchLogs!.length} recentes)
              </div>
              <div className="space-y-1.5">
                {player.recentMatchLogs!.map((ml, i) => (
                  <div
                    key={`${ml.round}-${i}`}
                    className="bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 ${
                          ml.result === 'V'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : ml.result === 'D'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {ml.result}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">Rod. {ml.round}</span>
                      <span className="font-bold text-white truncate">
                        {ml.isHome ? 'vs' : '@'} {ml.opponent} ({ml.score})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-black">
                      {ml.goals > 0 && <span className="text-emerald-400">⚽ {ml.goals}G</span>}
                      {ml.assists > 0 && <span className="text-sky-300">🎯 {ml.assists}A</span>}
                      <span className="text-amber-300">★ {ml.rating.toFixed(1)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Full Career Timeline (Real Life + In-Game Transfers & Seasons) */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
              <History className="w-4 h-4" />
              Histórico de Clubes (Vida Real + Jogo)
            </div>

            <div className="space-y-2">
              {/* Current Live Season */}
              <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-black text-white truncate">
                    {club?.name ?? 'Livre no Mercado'}{' '}
                    <span className="text-[10px] text-emerald-300">(Atual • {state.season})</span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Temporada em andamento • Forma {player.form}% • Moral {player.morale}%
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="font-black text-emerald-400">
                    {player.seasonStats.goals}G / {player.seasonStats.assists}A
                  </div>
                  <div className="text-[10px] text-slate-400">{player.seasonStats.matches} jogos</div>
                </div>
              </div>

              {/* Reverse chronological career history */}
              {[...history].reverse().map((entry, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900/85 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-white truncate">{entry.clubName}</div>
                    <div className="text-[10px] text-sky-300 font-semibold">{entry.period}</div>
                    {entry.note && (
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                        {entry.note}
                      </div>
                    )}
                  </div>
                  {(entry.matches > 0 || entry.goals > 0) && (
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-black text-amber-300">
                        {entry.goals}G{entry.assists > 0 ? ` / ${entry.assists}A` : ''}
                      </div>
                      <div className="text-[10px] text-slate-400">{entry.matches} jogos</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
