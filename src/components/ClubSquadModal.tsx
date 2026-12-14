import React, { useState } from 'react';
import { BadgeDollarSign, BarChart3, Calendar, ShieldAlert, Swords, UserPlus, X } from 'lucide-react';
import { GameState, OFFICE_CONFIG } from '../engine/types';
import {
  findAnyClub,
  formatMoney,
  getAvgRating,
  getDivisionLetter,
  getOvrBadgeStyle,
  getPositionStyle,
  isNegotiationBlocked,
} from '../engine/format';
import { getNegotiationBlockKey } from '../engine/negotiation';
import { getRequiredReputationForPlayer } from '../engine/v7Systems';
import { getPlayerMediaProfile } from '../engine/v10Systems';
import { getPlayerTrendInfo } from '../engine/v12Systems';
import { ClubBadge } from './ClubBadge';

interface ClubSquadModalProps {
  state: GameState;
  clubId: string;
  onClose: () => void;
  onAttemptSignPlayer: (playerId: string) => void;
  onSponsorPlayerWithBettingCo: (playerId: string) => void;
  onInspectPlayerHistory: (playerId: string) => void;
}

export const ClubSquadModal: React.FC<ClubSquadModalProps> = ({
  state,
  clubId,
  onClose,
  onAttemptSignPlayer,
  onSponsorPlayerWithBettingCo,
  onInspectPlayerHistory,
}) => {
  const [modalTab, setModalTab] = useState<'squad' | 'campaign'>('squad');
  const club = findAnyClub(state, clubId);
  if (!club) return null;

  const isDomesticClub = 'division' in club;
  const squad = state.players
    .filter((p) => p.clubId === clubId && !p.retired)
    .sort((a, b) => b.ovr - a.ovr);

  const clubMatches = (state.seasonMatches ?? [])
    .filter((m) => m.homeId === clubId || m.awayId === clubId)
    .sort((a, b) => b.round - a.round);
  const clubNameMap = new Map(state.clubs.map((c) => [c.id, c.name]));

  const rivalMap = new Map(state.rivalAgencies.map((r) => [r.id, r]));
  const clientCount = state.players.filter((p) => p.isClient).length;
  const maxClients = OFFICE_CONFIG[state.agent.officeLevel]?.maxClients ?? 4;
  const betCo = state.bettingCompany;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[460px] max-h-[90dvh] bg-[#0d1520] border border-slate-800 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-[#111b2a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ClubBadge club={club} size="md" />
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                Elenco •{' '}
                {'division' in club
                  ? `Brasileirão Série ${getDivisionLetter(club.division)}`
                  : `${club.country} (Europa)`}
              </div>
              <h2 className="text-base font-black text-white truncate">{club.name}</h2>
              <div className="text-[11px] text-slate-400">
                {squad.length} jogadores • Vagas na agência: {clientCount}/{maxClients}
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

        {/* Domestic club switcher: Elenco vs Campanha rodada a rodada */}
        {isDomesticClub && (
          <div className="px-4 py-2 bg-[#0e1726] border-b border-slate-800 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setModalTab('squad')}
              className={`py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition ${
                modalTab === 'squad'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              👥 Elenco ({squad.length})
            </button>
            <button
              type="button"
              onClick={() => setModalTab('campaign')}
              className={`py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition flex items-center justify-center gap-1 ${
                modalTab === 'campaign'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <Calendar className="w-3 h-3" />
              Campanha ({clubMatches.length} jogos)
            </button>
          </div>
        )}

        {/* Info strip */}
        {modalTab === 'squad' && (
          <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-200 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              {betCo?.owned
                ? `Use a ${betCo.name} para patrocinar atletas (-35% luvas e +12 paciência ao aliciar)!`
                : 'Aliciar atletas de agências rivais custa mais luvas e aumenta a rivalidade.'}
            </span>
          </div>
        )}

        {/* Squad or Campaign list */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
          {modalTab === 'campaign' && isDomesticClub ? (
            <div className="space-y-3">
              {/* Summary Strip */}
              <div className="grid grid-cols-5 gap-1.5 bg-[#101927] border border-slate-800 rounded-xl p-2.5 text-center">
                <div>
                  <div className="text-[9px] text-slate-400 font-bold uppercase">Pts</div>
                  <div className="text-sm font-black text-amber-300 tabular-nums">{club.table.points}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 font-bold uppercase">V</div>
                  <div className="text-sm font-black text-emerald-400 tabular-nums">{club.table.won}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 font-bold uppercase">E</div>
                  <div className="text-sm font-black text-slate-300 tabular-nums">{club.table.drawn}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 font-bold uppercase">D</div>
                  <div className="text-sm font-black text-rose-400 tabular-nums">{club.table.lost}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 font-bold uppercase">Gols</div>
                  <div className="text-xs font-black text-sky-300 tabular-nums pt-0.5">
                    {club.table.gf}:{club.table.ga}
                  </div>
                </div>
              </div>

              {clubMatches.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400 bg-[#101927] border border-slate-800 rounded-xl">
                  Nenhuma rodada disputada ainda nesta temporada. Avance semanas para acompanhar jogo a jogo!
                </div>
              ) : (
                <div className="space-y-1.5">
                  {clubMatches.map((m, idx) => {
                    const isHome = m.homeId === club.id;
                    const myGoals = isHome ? m.homeGoals : m.awayGoals;
                    const oppGoals = isHome ? m.awayGoals : m.homeGoals;
                    const outcome = myGoals > oppGoals ? 'V' : myGoals < oppGoals ? 'D' : 'E';
                    const outcomeCls =
                      outcome === 'V'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : outcome === 'D'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-slate-700/50 text-slate-300 border-slate-600/40';
                    const homeLabel = clubNameMap.get(m.homeId) ?? m.homeId;
                    const awayLabel = clubNameMap.get(m.awayId) ?? m.awayId;
                    return (
                      <div
                        key={`${m.round}-${m.homeId}-${m.awayId}-${idx}`}
                        className="bg-[#101927] border border-slate-800/90 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-6 h-6 rounded-lg border text-[10px] font-black flex items-center justify-center shrink-0 ${outcomeCls}`}>
                            {outcome}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[10px] text-slate-400 font-semibold">
                              Rodada {m.round} • {isHome ? 'Casa' : 'Fora'}
                            </div>
                            <div className="text-[11px] font-bold text-white truncate">
                              {homeLabel}{' '}
                              <span className="text-amber-300 font-black tabular-nums">
                                {m.homeGoals} x {m.awayGoals}
                              </span>{' '}
                              {awayLabel}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : squad.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Apenas os destaques internacionais deste clube europeu estão mapeados no mercado.
            </div>
          ) : (
            squad.map((p) => {
              const rival = p.rivalAgencyId ? rivalMap.get(p.rivalAgencyId) : null;
              const blocked = isNegotiationBlocked(
                state,
                getNegotiationBlockKey('sign_client', p.id, null)
              );
              const reqRep = getRequiredReputationForPlayer(p);
              const repLocked = state.agent.reputation < reqRep;
              const isSponsoredByBet = Boolean(betCo?.sponsoredPlayerIds.includes(p.id));

              return (
                <div
                  key={p.id}
                  className={`bg-[#101927] border rounded-xl p-3 flex items-center gap-3 ${
                    p.isClient
                      ? 'border-emerald-500/45'
                      : isSponsoredByBet
                        ? 'border-amber-500/45'
                        : rival
                          ? 'border-slate-800'
                          : 'border-sky-500/25'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(
                      p.ovr
                    )}`}
                  >
                    {p.ovr}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(
                          p.position
                        )}`}
                      >
                        {p.position}
                      </span>
                      <span className="text-xs font-extrabold text-white truncate">
                        {p.name}
                      </span>
                      {p.isRealPlayer && (
                        <span className="text-[9px] font-black px-1 rounded bg-amber-400/20 text-amber-300">
                          REAL
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                      {p.age}a • Val. <strong className="text-amber-300">{formatMoney(p.marketValue)}</strong>
                      {(p.nationalTeamCaps ?? 0) > 0 && (
                        <span className="text-emerald-300"> • Seleção {p.nationalTeamCaps}J</span>
                      )}
                    </div>

                    <div className="text-[10px] font-bold text-slate-200 mt-1 tabular-nums flex items-center gap-2 flex-wrap">
                      <span className="text-slate-300">⚽ {p.seasonStats.matches}J</span>
                      <span className="text-emerald-400">🥅 {p.seasonStats.goals}G</span>
                      <span className="text-sky-300">🎯 {p.seasonStats.assists}A</span>
                      <span className="text-amber-300">
                        ★ {getAvgRating(p) > 0 ? getAvgRating(p).toFixed(1) : '—'}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {p.isClient ? (
                        <span className="text-[10px] font-black text-emerald-400">
                          Seu Agenciado
                        </span>
                      ) : rival ? (
                        <span className="text-[10px] font-bold text-rose-300">
                          Agência: {rival.name} (Riv. {rival.rivalry}%)
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-sky-300">
                          Sem empresário
                        </span>
                      )}
                      {isSponsoredByBet && betCo?.owned && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          Patrocínio {betCo.name}
                        </span>
                      )}
                      {(() => {
                        const mp = getPlayerMediaProfile(p);
                        if (mp.tier === 'normal' || p.isClient) return null;
                        return (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/35 text-purple-200">
                            {mp.tier === 'icone_mundial' ? '⭐ Ícone' : mp.tier === 'internacional' ? '🔥 Mídia' : '📢 Fama'} • Luvas ~{formatMoney(mp.estimatedSignCost)}
                          </span>
                        );
                      })()}
                      {(() => {
                        const trend = getPlayerTrendInfo(p);
                        return (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${trend.colorClass}`}>
                            {trend.label}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectPlayerHistory(p.id)}
                      className="px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-[9px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <BarChart3 className="w-3 h-3" />
                      Histórico
                    </button>
                    {!p.isClient && !state.agent.agencyResigned && (
                      <button
                        disabled={blocked || repLocked}
                        onClick={() => {
                          onClose();
                          onAttemptSignPlayer(p.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          blocked || repLocked
                            ? 'bg-slate-800 text-slate-400'
                            : rival
                              ? 'bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/40 text-rose-200'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {blocked ? (
                          'Cancelada'
                        ) : repLocked ? (
                          `Rep ${reqRep}+`
                        ) : rival ? (
                          <>
                            <Swords className="w-3 h-3" />
                            Aliciar
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            Agenciar
                          </>
                        )}
                      </button>
                    )}

                    {betCo?.owned && !isSponsoredByBet && (
                      <button
                        disabled={state.agent.cash < 30_000}
                        onClick={() => onSponsorPlayerWithBettingCo(p.id)}
                        className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-amber-300 text-[9px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <BadgeDollarSign className="w-3 h-3" />
                        Bet (30k)
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
