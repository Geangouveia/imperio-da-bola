import React, { useState } from 'react';
import {
  Binoculars,
  Flame,
  Globe,
  Handshake,
  Plane,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { Division, EuropeLeagueId, GameState, OFFICE_CONFIG, Offer } from '../engine/types';
import {
  findAnyClub,
  formatMoney,
  getAvgRating,
  getOvrBadgeStyle,
  getPositionStyle,
  getTransferWindowStatus,
  isNegotiationBlocked,
  sortLeagueTable,
} from '../engine/format';
import { getNegotiationBlockKey } from '../engine/negotiation';
import { EUROPE_LEAGUE_NAMES } from '../engine/competitions';
import { getRequiredReputationForPlayer } from '../engine/v7Systems';
import { evaluatePlayerOpinionOnClub } from '../engine/v15Systems';
import { ClubBadge } from './ClubBadge';

interface MarketTabProps {
  state: GameState;
  initialSubTab?: 'offers' | 'scout' | 'brasil' | 'europa' | 'copas';
  onNegotiateOffer: (offer: Offer) => void;
  onRejectOffer: (offerId: string) => void;
  onScoutPlayer: (playerId: string) => void;
  onSignProspect: (playerId: string) => void;
  onRefreshScout: () => void;
  onInspectClubSquad: (clubId: string) => void;
  onInspectPlayerHistory: (playerId: string) => void;
}

export const MarketTab: React.FC<MarketTabProps> = ({
  state,
  initialSubTab = 'offers',
  onNegotiateOffer,
  onRejectOffer,
  onScoutPlayer,
  onSignProspect,
  onRefreshScout,
  onInspectClubSquad,
  onInspectPlayerHistory,
}) => {
  const [subTab, setSubTab] = useState<'offers' | 'scout' | 'brasil' | 'europa' | 'copas'>(initialSubTab);
  const [cupView, setCupView] = useState<'libertadores' | 'sulamericana' | 'champions' | 'mundial' | 'super_mundial' | 'selecoes'>('libertadores');
  const [brasilView, setBrasilView] = useState<Division | 'copa'>(1);
  const [euroLeague, setEuroLeague] = useState<EuropeLeagueId>('ENG');
  const [statMetric, setStatMetric] = useState<'goals' | 'assists' | 'rating'>('goals');

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
  const playerMap = new Map(state.players.map((p) => [p.id, p]));

  const scoutPlayers = state.scoutPoolIds
    .map((id) => playerMap.get(id))
    .filter(
      (p): p is NonNullable<typeof p> =>
        Boolean(
          p &&
            !p.isClient &&
            !p.retired &&
            !isNegotiationBlocked(state, getNegotiationBlockKey('sign_client', p.id, null))
        )
    );
  const winStatus = getTransferWindowStatus(state.week);

  const clientCount = state.players.filter((p) => p.isClient).length;
  const maxClients = OFFICE_CONFIG[state.agent.officeLevel].maxClients;

  const sortedClubs =
    brasilView !== 'copa'
      ? sortLeagueTable(state.clubs.filter((c) => c.division === brasilView))
      : [];

  const brasilPlayersInDiv =
    brasilView !== 'copa'
      ? state.players.filter(
          (p) => p.clubId && clubMap.get(p.clubId)?.division === brasilView && p.seasonStats.matches > 0
        )
      : [];

  const topScorers = [...brasilPlayersInDiv]
    .sort((a, b) =>
      statMetric === 'goals'
        ? b.seasonStats.goals - a.seasonStats.goals
        : statMetric === 'assists'
          ? b.seasonStats.assists - a.seasonStats.assists
          : getAvgRating(b) - getAvgRating(a)
    )
    .slice(0, 6);

  const divRecentMatches =
    brasilView !== 'copa'
      ? state.recentMatches.filter((m) => m.division === brasilView)
      : [];

  const euroClubIdsInLeague = new Set(
    state.europeClubs.filter((c) => c.league === euroLeague).map((c) => c.id)
  );
  const euroClubMap = new Map(state.europeClubs.map((c) => [c.id, c]));
  const euroRecentInLeague = (state.europeRecentMatches ?? []).filter((m) => m.league === euroLeague);
  const euroTopScorers = state.players
    .filter((p) => p.clubId && euroClubIdsInLeague.has(p.clubId) && p.seasonStats.matches > 0)
    .sort((a, b) =>
      statMetric === 'goals'
        ? b.seasonStats.goals - a.seasonStats.goals
        : statMetric === 'assists'
          ? b.seasonStats.assists - a.seasonStats.assists
          : getAvgRating(b) - getAvgRating(a)
    )
    .slice(0, 6);

  const euroStandings = [...state.europeClubs.filter((c) => c.league === euroLeague)].sort(
    (a, b) => {
      if (b.table.points !== a.table.points) return b.table.points - a.table.points;
      return b.table.gf - b.table.ga - (a.table.gf - a.table.ga);
    }
  );

  const clientsInEurope = state.players.filter((p) => p.isClient && p.isInEurope);

  const cupRounds: { round: 1 | 2 | 3 | 4; label: string; week: number }[] = [
    { round: 4, label: '🏆 Grande Final', week: 27 },
    { round: 3, label: 'Semifinais', week: 21 },
    { round: 2, label: 'Quartas de Final', week: 12 },
    { round: 1, label: 'Oitavas de Final', week: 7 },
  ];

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* Sub-navigation pills */}
      <div className="grid grid-cols-5 gap-1 bg-[#0e1623] p-1 rounded-2xl border border-slate-800/90">
        <button
          onClick={() => setSubTab('offers')}
          className={`py-2 px-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-0.5 transition cursor-pointer ${
            subTab === 'offers'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Flame className="w-3 h-3" />
          Ofertas
          {state.offers.length > 0 && (
            <span
              className={`px-1 rounded-full text-[9px] font-black ${
                subTab === 'offers'
                  ? 'bg-slate-950 text-emerald-400'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {state.offers.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setSubTab('scout')}
          className={`py-2 px-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-0.5 transition cursor-pointer ${
            subTab === 'scout'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Binoculars className="w-3 h-3" />
          Olheiros
        </button>

        <button
          onClick={() => setSubTab('brasil')}
          className={`py-2 px-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-0.5 transition cursor-pointer ${
            subTab === 'brasil'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-3 h-3" />
          Tabelas
        </button>

        <button
          onClick={() => setSubTab('europa')}
          className={`py-2 px-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-0.5 transition cursor-pointer ${
            subTab === 'europa'
              ? 'bg-indigo-500 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="w-3 h-3" />
          Mundo
        </button>

        <button
          onClick={() => setSubTab('copas')}
          className={`py-2 px-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-0.5 transition cursor-pointer ${
            subTab === 'copas'
              ? 'bg-amber-400 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-3 h-3" />
          Copas
        </button>
      </div>

      {/* ===== OFFERS SUBTAB ===== */}
      {subTab === 'offers' && (
        <div className="space-y-3">
          {/* Transfer Window Status Banner */}
          <div
            className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-2 text-xs ${
              winStatus.open
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
            }`}
          >
            <span className="font-extrabold">
              {winStatus.open ? '🟢' : '🔴'} {winStatus.label}
            </span>
            <span className="text-[11px] opacity-85">{winStatus.detail}</span>
          </div>
          {state.offers.length === 0 ? (
            <div className="text-center bg-[#101927] border border-slate-800 rounded-3xl p-8">
              <Handshake className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-300">
                Nenhuma proposta na mesa agora
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Avance semanas durante as janelas ou vá em <strong className="text-slate-300">Atletas</strong> e clique em{' '}
                <strong className="text-emerald-400">Oferecer a Clubes</strong>! Craques com OVR 73+ também atraem clubes da{' '}
                <strong className="text-indigo-300">Europa</strong>!
              </p>
            </div>
          ) : (
            state.offers.map((offer) => {
              const player = playerMap.get(offer.playerId);
              const toClub = findAnyClub(state, offer.toClubId);
              if (!player || !toClub) return null;

              const estCommission = Math.round(
                offer.transferFee * (offer.commissionPct / 100) +
                  offer.signOnBonus * 0.25
              );
              const opinion = evaluatePlayerOpinionOnClub(
                state,
                player,
                offer.toClubId,
                offer.kind === 'renewal' ? 'renewal' : 'transfer'
              );

              return (
                <div
                  key={offer.id}
                  className={`border rounded-2xl p-3.5 space-y-3 ${
                    offer.isEurope
                      ? 'bg-gradient-to-br from-indigo-950/60 via-[#101927] to-[#101927] border-indigo-400/45'
                      : 'bg-[#101927] border-slate-800/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClubBadge club={toClub} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded inline-flex items-center gap-1 ${
                              offer.isEurope
                                ? 'bg-indigo-500 text-white'
                                : offer.kind === 'transfer'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : offer.kind === 'renewal'
                                    ? 'bg-sky-500/15 text-sky-300'
                                    : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {offer.isEurope && <Plane className="w-3 h-3" />}
                            {offer.isEurope
                              ? 'Europa • Proposta Internacional'
                              : offer.kind === 'transfer'
                                ? 'Transferência'
                                : offer.kind === 'renewal'
                                  ? 'Renovação'
                                  : 'Passe Livre'}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Expira Sem {offer.expiresWeek}
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-white truncate mt-0.5">
                          {toClub.name} quer {player.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {'country' in toClub
                            ? `${toClub.country} • Elite Europeia`
                            : `Série ${toClub.division === 1 ? 'A' : toClub.division === 2 ? 'B' : toClub.division === 3 ? 'C' : 'D'}`}{' '}
                          • {player.position} ({player.ovr} OVR)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* V15: Player Opinion / Dream Club Pill on the Offer Card! */}
                  <div
                    className={`rounded-xl px-2.5 py-1.5 border text-[10px] font-bold flex items-center justify-between gap-2 ${
                      opinion.stance === 'dream'
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                        : opinion.stance === 'eager'
                          ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                          : opinion.stance === 'reluctant'
                            ? 'bg-rose-500/12 border-rose-400/35 text-rose-200'
                            : 'bg-slate-900/70 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span>
                      {opinion.stance === 'dream'
                        ? `🌟 CLUBE DOS SONHOS de ${player.name}! (Recusar gera revolta!)`
                        : opinion.stance === 'eager'
                          ? `👍 ${player.name} quer jogar no ${toClub.shortName}!`
                          : opinion.stance === 'reluctant'
                            ? `😒 ${player.name} não quer ir (só topa por salário alto)`
                            : `🗣️ ${player.name} aceita ouvir proposta`}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-slate-900/70 rounded-xl p-2.5 border border-slate-800/80">
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Passe</div>
                      <div className="text-xs font-extrabold text-white tabular-nums">
                        {offer.transferFee > 0 ? formatMoney(offer.transferFee) : 'Livre'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Salário</div>
                      <div className="text-xs font-extrabold text-sky-300 tabular-nums">
                        {formatMoney(offer.monthlyWage)}/m
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Sua Comissão</div>
                      <div className="text-xs font-extrabold text-amber-300 tabular-nums">
                        ~{formatMoney(estCommission)}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => onNegotiateOffer(offer)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Handshake className="w-4 h-4" />
                      Abrir Mesa de Negociação
                    </button>
                    <button
                      onClick={() => onRejectOffer(offer.id)}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                      title="Recusar proposta"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ===== SCOUTING SUBTAB ===== */}
      {subTab === 'scout' && (
        <div className="space-y-3">
          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-sky-400" />
                Radar de Olheiros
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Análises esta semana:{' '}
                <strong className="text-sky-300 tabular-nums">{state.scoutsRemaining}</strong> • Vagas:{' '}
                {clientCount}/{maxClients}
              </div>
            </div>
            <button
              disabled={state.agent.cash < 15_000}
              onClick={onRefreshScout}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Novo (15k)
            </button>
          </div>

          <div className="space-y-2.5">
            {scoutPlayers.map((p) => {
              const club = findAnyClub(state, p.clubId);
              const reqRep = getRequiredReputationForPlayer(p);
              const repLocked = state.agent.reputation < reqRep;
              const potDisplay =
                p.scoutLevel === 2
                  ? `${p.pot}`
                  : p.scoutLevel === 1
                    ? `${Math.max(p.ovr, p.pot - 5)}–${Math.min(95, p.pot + 4)}`
                    : '??';

              return (
                <div
                  key={p.id}
                  className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3 flex items-center gap-3"
                >
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm tabular-nums ${getOvrBadgeStyle(
                        p.ovr
                      )}`}
                    >
                      {p.ovr}
                    </div>
                    <span
                      className={`text-[10px] font-bold tabular-nums ${
                        p.scoutLevel === 2 && p.pot >= 82
                          ? 'text-emerald-400'
                          : 'text-sky-300'
                      }`}
                    >
                      POT {potDisplay}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(
                          p.position
                        )}`}
                      >
                        {p.position}
                      </span>
                      <span className="text-sm font-bold text-white truncate">{p.name}</span>
                      {p.isRealPlayer && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 shrink-0">
                          REAL
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                      <ClubBadge club={club} size="xs" />
                      <span className="truncate">{club ? club.name : 'Sem Clube'}</span>
                      <span>• {p.age}a</span>
                    </div>
                    <div className="text-[11px] text-amber-300 font-semibold mt-1 tabular-nums">
                      Valor: {formatMoney(p.marketValue)} • {p.personality}
                    </div>
                    {p.rivalAgencyId && (
                      <div className="text-[10px] font-bold text-rose-300 mt-0.5">
                        ⚔️ Rival:{' '}
                        {state.rivalAgencies.find((r) => r.id === p.rivalAgencyId)?.name ?? 'Outra Agência'}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    {p.scoutLevel < 2 && (
                      <button
                        disabled={state.scoutsRemaining <= 0}
                        onClick={() => onScoutPlayer(p.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 border border-sky-500/35 text-sky-300 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        {p.scoutLevel === 0 ? 'Observar' : 'Detalhar'}
                      </button>
                    )}
                    <button
                      disabled={repLocked}
                      onClick={() => onSignProspect(p.id)}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-extrabold cursor-pointer disabled:cursor-not-allowed"
                    >
                      {repLocked ? `Rep ${reqRep}+` : 'Agenciar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== BRASIL SUBTAB (SÉRIE A, SÉRIE B & COPA DO BRASIL!) ===== */}
      {subTab === 'brasil' && (
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-1">
            {(
              [
                { id: 1, label: 'Série A', active: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' },
                { id: 2, label: 'Série B', active: 'bg-amber-500/20 border-amber-500/40 text-amber-300' },
                { id: 3, label: 'Série C', active: 'bg-orange-500/20 border-orange-500/40 text-orange-300' },
                { id: 4, label: 'Série D', active: 'bg-rose-500/20 border-rose-500/40 text-rose-300' },
                { id: 'copa', label: '🏆 Copa', active: 'bg-sky-500/20 border-sky-400/50 text-sky-300' },
              ] as const
            ).map((btn) => (
              <button
                key={String(btn.id)}
                onClick={() => setBrasilView(btn.id)}
                className={`py-2 px-1 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                  brasilView === btn.id
                    ? btn.active
                    : 'bg-[#101927] border-slate-800 text-slate-400'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {brasilView === 'copa' ? (
            <div className="space-y-3">
              {/* Copa Champion Banner */}
              {state.copaDoBrasil.championId ? (
                <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-[#152236] to-[#101927] border border-amber-400/45 p-3.5 flex items-center gap-3">
                  <ClubBadge club={clubMap.get(state.copaDoBrasil.championId)} size="md" />
                  <div>
                    <div className="text-[10px] font-black uppercase text-amber-300">
                      🏆 Campeão da Copa do Brasil {state.copaDoBrasil.season}
                    </div>
                    <div className="text-base font-black text-white">
                      {clubMap.get(state.copaDoBrasil.championId)?.name}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#101927] border border-sky-500/30 rounded-2xl p-3 text-xs text-slate-300">
                  <strong className="text-sky-300">Copa do Brasil {state.copaDoBrasil.season}:</strong>{' '}
                  Mata-mata de 16 clubes (Oitavas Sem. 7 • Quartas Sem. 12 • Semis Sem. 21 • Final Sem. 27). Prêmio do campeão: <strong className="text-amber-300">R$ 3,2M</strong>!
                </div>
              )}

              {cupRounds.map(({ round, label, week }) => {
                const matches = state.copaDoBrasil.matches.filter((m) => m.round === round);
                if (matches.length === 0) return null;
                return (
                  <div key={round} className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                      <span>{label}</span>
                      <span className="text-slate-500">Semana {week}</span>
                    </div>
                    <div className="space-y-1.5">
                      {matches.map((m) => {
                        const home = clubMap.get(m.homeId);
                        const away = clubMap.get(m.awayId);
                        const played = m.homeGoals !== null;
                        return (
                          <div
                            key={m.id}
                            className="bg-slate-900/80 border border-slate-800 rounded-xl px-2.5 py-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                <ClubBadge club={home} size="xs" />
                                <span
                                  className={`truncate ${
                                    m.winnerId === m.homeId
                                      ? 'text-emerald-300 font-black'
                                      : 'text-slate-300 font-semibold'
                                  }`}
                                >
                                  {home?.shortName}
                                </span>
                              </div>
                              <div className="px-2 py-0.5 rounded-lg bg-slate-800 text-xs font-black text-white tabular-nums">
                                {played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                              </div>
                              <div className="flex items-center justify-end gap-1.5 flex-1 min-w-0">
                                <span
                                  className={`truncate ${
                                    m.winnerId === m.awayId
                                      ? 'text-emerald-300 font-black'
                                      : 'text-slate-300 font-semibold'
                                  }`}
                                >
                                  {away?.shortName}
                                </span>
                                <ClubBadge club={away} size="xs" />
                              </div>
                            </div>
                            {m.penaltiesNote && (
                              <div className="text-[10px] text-center text-amber-300 font-bold mt-1">
                                {m.penaltiesNote}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2">
                👆 Toque em qualquer clube na tabela para abrir o <strong>Elenco Completo</strong> e contratar ou aliciar atletas de outras agências!
              </div>
              <div className="bg-[#101927] border border-slate-800/90 rounded-2xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-[10px] font-bold">
                  <span className="text-amber-300 uppercase">
                    Classificação • Série {brasilView === 1 ? 'A' : brasilView === 2 ? 'B' : brasilView === 3 ? 'C' : 'D'}
                  </span>
                  <span className="text-slate-400">
                    🏆 Líder • <span className="text-emerald-400">G4/Acesso</span> • <span className="text-rose-400">Z-Reb</span>
                  </span>
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] font-bold uppercase text-slate-400 bg-slate-900/80 border-b border-slate-800">
                      <th className="py-2 pl-2.5 w-6">#</th>
                      <th className="py-2">Clube</th>
                      <th className="py-2 text-center w-6">J</th>
                      <th className="py-2 text-center w-6">V</th>
                      <th className="py-2 text-center w-6">E</th>
                      <th className="py-2 text-center w-6">D</th>
                      <th className="py-2 text-center w-7">SG</th>
                      <th className="py-2 pr-2.5 text-right w-8">P</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {sortedClubs.map((c, idx) => {
                      const pos = idx + 1;
                      const gd = c.table.gf - c.table.ga;
                      const isMine = c.id === state.ownedClubId;
                      const zoneColor =
                        brasilView === 1
                          ? pos === 1
                            ? 'text-amber-300'
                            : pos <= 4
                              ? 'text-emerald-400'
                              : pos >= 10
                                ? 'text-rose-400'
                                : 'text-slate-400'
                          : brasilView === 4
                            ? pos <= 3
                              ? 'text-emerald-400'
                              : 'text-slate-400'
                            : pos <= 3
                              ? 'text-emerald-400'
                              : pos >= 10
                                ? 'text-rose-400'
                                : 'text-slate-400';

                      return (
                        <tr
                          key={c.id}
                          onClick={() => onInspectClubSquad(c.id)}
                          className={`cursor-pointer transition ${
                            isMine ? 'bg-amber-500/10 hover:bg-amber-500/20' : 'hover:bg-slate-800/60'
                          }`}
                        >
                          <td className={`py-2 pl-2.5 font-black tabular-nums ${zoneColor}`}>{pos}</td>
                          <td className="py-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <ClubBadge club={c} size="xs" />
                              <span
                                className={`truncate text-[11px] font-semibold ${
                                  isMine ? 'text-amber-300 font-extrabold' : 'text-slate-200'
                                }`}
                              >
                                {c.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">{c.table.played}</td>
                          <td className="py-2 text-center text-[11px] text-slate-300 tabular-nums">{c.table.won}</td>
                          <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">{c.table.drawn}</td>
                          <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">{c.table.lost}</td>
                          <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">
                            {gd > 0 ? `+${gd}` : gd}
                          </td>
                          <td className="py-2 pr-2.5 text-right font-black text-white tabular-nums">
                            {c.table.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {divRecentMatches.length > 0 && (
                <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 space-y-2">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                    Resultados da Última Rodada • Série {brasilView === 1 ? 'A' : brasilView === 2 ? 'B' : brasilView === 3 ? 'C' : 'D'}
                  </h4>
                  <div className="grid grid-cols-1 gap-1.5">
                    {divRecentMatches.map((m, idx) => {
                      const h = clubMap.get(m.homeId);
                      const a = clubMap.get(m.awayId);
                      return (
                        <div key={idx} className="flex items-center justify-between bg-slate-900 rounded-xl px-2.5 py-1.5 text-xs border border-slate-800">
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <ClubBadge club={h} size="xs" />
                            <span className="truncate font-semibold text-slate-200">{h?.shortName}</span>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-slate-800 font-black text-white tabular-nums mx-2">
                            {m.homeGoals} - {m.awayGoals}
                          </span>
                          <div className="flex items-center justify-end gap-1.5 flex-1 min-w-0">
                            <span className="truncate font-semibold text-slate-200">{a?.shortName}</span>
                            <ClubBadge club={a} size="xs" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {topScorers.length > 0 && (
                <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      Destaques • Série {brasilView === 1 ? 'A' : brasilView === 2 ? 'B' : brasilView === 3 ? 'C' : 'D'}
                    </h4>
                    <div className="flex gap-1">
                      {(
                        [
                          { id: 'goals', label: 'Gols' },
                          { id: 'assists', label: 'Assist.' },
                          { id: 'rating', label: 'Nota' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          onClick={() => setStatMetric(m.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            statMetric === m.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {topScorers.map((p, idx) => (
                      <div key={p.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/50 last:border-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-slate-500 font-bold w-4">{idx + 1}.</span>
                          <ClubBadge club={findAnyClub(state, p.clubId)} size="xs" />
                          <span className={`truncate ${p.isClient ? 'text-emerald-300 font-bold' : 'text-slate-200'}`}>
                            {p.name} {p.isClient && '★'}
                          </span>
                        </div>
                        <span className="font-black text-amber-300 tabular-nums shrink-0">
                          {statMetric === 'rating'
                            ? `★ ${getAvgRating(p)}`
                            : `${p.seasonStats.goals}G • ${p.seasonStats.assists}A`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ===== EUROPA SUBTAB (LIGAS EUROPEIAS!) ===== */}
      {subTab === 'europa' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500/20 via-[#131e32] to-[#0e1624] border border-indigo-400/35 p-3.5">
            <div className="text-xs font-black text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <Plane className="w-4 h-4" />
              10 Ligas Mundiais (Europa, Argentina, Arábia & MLS)
            </div>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
              Clubes europeus pagam até <strong>1,75x mais</strong> pelos seus atletas de destaque (OVR 73+ ou joias com POT 85+). Fique de olho nas ofertas internacionais!
            </p>
          </div>

          {clientsInEurope.length > 0 && (
            <div className="bg-[#101927] border border-indigo-400/35 rounded-2xl p-3 space-y-2">
              <div className="text-[11px] font-black uppercase text-indigo-300">
                Seus Atletas na Europa ({clientsInEurope.length})
              </div>
              {clientsInEurope.map((p) => {
                const ec = findAnyClub(state, p.clubId);
                return (
                  <div key={p.id} className="flex items-center justify-between bg-slate-900/80 rounded-xl px-2.5 py-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <ClubBadge club={ec} size="xs" />
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-indigo-300">{ec?.name}</div>
                      </div>
                    </div>
                    <span className="font-black text-emerald-400 tabular-nums shrink-0">
                      {formatMoney(p.monthlyWage)}/m
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* League Selector: 10 International Leagues */}
          <div className="grid grid-cols-2 gap-1.5">
            {(['ENG', 'ESP', 'GER', 'ITA', 'FRA', 'POR', 'ARG', 'SAU', 'USA', 'EUR'] as EuropeLeagueId[]).map((lid) => (
              <button
                key={lid}
                onClick={() => setEuroLeague(lid)}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-extrabold border text-left transition cursor-pointer ${
                  euroLeague === lid
                    ? 'bg-indigo-500/25 border-indigo-400/50 text-indigo-200'
                    : 'bg-[#101927] border-slate-800 text-slate-400'
                }`}
              >
                {EUROPE_LEAGUE_NAMES[lid].flag} {EUROPE_LEAGUE_NAMES[lid].name}
              </button>
            ))}
          </div>

          {/* European League Table */}
          <div className="text-[11px] text-indigo-300 bg-indigo-500/10 border border-indigo-500/25 rounded-xl px-3 py-2">
            Toque em qualquer clube abaixo para ver o elenco real completo e a agência de cada craque!
          </div>
          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl overflow-hidden">
            <div className="px-3 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-[10px] font-bold">
              <span className="text-indigo-300 uppercase">
                Classificação • {EUROPE_LEAGUE_NAMES[euroLeague].flag} {EUROPE_LEAGUE_NAMES[euroLeague].name}
              </span>
              <span className="text-slate-400">
                🏆 Líder • <span className="text-emerald-400">G4</span>
              </span>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-bold uppercase text-slate-400 bg-slate-900/80 border-b border-slate-800">
                  <th className="py-2 pl-2.5 w-6">#</th>
                  <th className="py-2">Clube</th>
                  <th className="py-2 text-center w-6">J</th>
                  <th className="py-2 text-center w-6">V</th>
                  <th className="py-2 text-center w-6">E</th>
                  <th className="py-2 text-center w-6">D</th>
                  <th className="py-2 text-center w-7">SG</th>
                  <th className="py-2 pr-2.5 text-right w-8">P</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {euroStandings.map((ec, idx) => {
                  const gd = ec.table.gf - ec.table.ga;
                  return (
                    <tr
                      key={ec.id}
                      onClick={() => onInspectClubSquad(ec.id)}
                      className="hover:bg-slate-800/60 cursor-pointer transition"
                    >
                      <td className={`py-2 pl-2.5 font-black tabular-nums ${idx === 0 ? 'text-amber-300' : idx < 4 ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {idx + 1}
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ClubBadge club={ec} size="xs" />
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-slate-200 truncate">{ec.name}</div>
                            <div className="text-[9px] text-slate-500">
                              {ec.country} • Prest. {ec.prestige}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">{ec.table.played}</td>
                      <td className="py-2 text-center text-[11px] text-slate-300 tabular-nums">{ec.table.won}</td>
                      <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">{ec.table.drawn}</td>
                      <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">{ec.table.lost}</td>
                      <td className="py-2 text-center text-[11px] text-slate-400 tabular-nums">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-2 pr-2.5 text-right font-black text-white tabular-nums">
                        {ec.table.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* European Recent Matches */}
          {euroRecentInLeague.length > 0 && (
            <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 space-y-2">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-300">
                Última Rodada • {EUROPE_LEAGUE_NAMES[euroLeague].name}
              </h4>
              <div className="space-y-1.5">
                {euroRecentInLeague.map((m, idx) => {
                  const h = euroClubMap.get(m.homeId);
                  const a = euroClubMap.get(m.awayId);
                  return (
                    <div key={idx} className="flex items-center justify-between bg-slate-900 rounded-xl px-2.5 py-1.5 text-xs border border-slate-800">
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <ClubBadge club={h} size="xs" />
                        <span className="truncate font-semibold text-slate-200">{h?.shortName}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-800 font-black text-white tabular-nums mx-2">
                        {m.homeGoals} - {m.awayGoals}
                      </span>
                      <div className="flex items-center justify-end gap-1.5 flex-1 min-w-0">
                        <span className="truncate font-semibold text-slate-200">{a?.shortName}</span>
                        <ClubBadge club={a} size="xs" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* European League Top Scorers / Assists / Ratings */}
          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Destaques • {EUROPE_LEAGUE_NAMES[euroLeague].name}
              </h4>
              <div className="flex gap-1">
                {(
                  [
                    { id: 'goals', label: 'Gols' },
                    { id: 'assists', label: 'Assist.' },
                    { id: 'rating', label: 'Nota' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setStatMetric(m.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      statMetric === m.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            {euroTopScorers.length === 0 ? (
              <div className="text-[11px] text-slate-400">
                Avance as rodadas da temporada para acompanhar a corrida pela artilharia europeia!
              </div>
            ) : (
              <div className="space-y-1.5">
                {euroTopScorers.map((p, idx) => (
                  <div key={p.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/50 last:border-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-slate-500 font-bold w-4">{idx + 1}.</span>
                      <ClubBadge club={findAnyClub(state, p.clubId)} size="xs" />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onInspectPlayerHistory(p.id)}
                          className={`truncate font-bold hover:underline text-left cursor-pointer ${p.isClient ? 'text-emerald-300' : 'text-white'}`}
                        >
                          {p.name} {p.isClient && '★'}
                        </button>
                        <div className="text-[10px] text-slate-500">
                          {p.position} • OVR {p.ovr}
                        </div>
                      </div>
                    </div>
                    <span className="font-black text-amber-300 tabular-nums shrink-0">
                      {statMetric === 'rating'
                        ? `★ ${getAvgRating(p)}`
                        : `${p.seasonStats.goals}G • ${p.seasonStats.assists}A`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== V12: COPAS CONTINENTAIS, MUNDIAIS DE CLUBES & COPA DE SELEÇÕES! ===== */}
      {subTab === 'copas' && (() => {
        const tournamentsMap = {
          libertadores: state.libertadores ?? null,
          sulamericana: state.sulAmericana ?? null,
          champions: state.championsLeague ?? null,
          mundial: state.clubWorldCup ?? null,
          super_mundial: state.superClubWorldCup ?? null,
          selecoes: state.nationalTeamCup ?? null,
        };
        const activeCup = tournamentsMap[cupView];
        const roundNames: Record<number, string> = {
          4: '🏆 Grande Final',
          3: 'Semifinais',
          2: 'Quartas de Final',
          1: 'Oitavas de Final',
        };
        const nextSuperYear =
          state.season <= 2029
            ? 2029
            : state.season + (4 - ((state.season - 2029) % 4 || 4));

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'libertadores', label: '🏆 Libertadores' },
                  { id: 'sulamericana', label: '🌎 Sul-Amer.' },
                  { id: 'champions', label: '⭐ Champions' },
                  { id: 'mundial', label: '🌍 Mundial' },
                  { id: 'super_mundial', label: '🌟 Super Mundial' },
                  { id: 'selecoes', label: '🇧🇷 Seleções' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCupView(c.id)}
                  className={`py-2 px-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${
                    cupView === c.id
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#101927] text-slate-300 border-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {cupView === 'super_mundial' && (
              <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-3 space-y-1.5 text-xs">
                <div className="text-[11px] font-black uppercase text-amber-300">
                  🌟 Super Mundial FIFA (A cada 4 anos — Próx. edição: {nextSuperYear})
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Vencer a Libertadores ou Champions League garante vaga automática no Super Mundial de 16 clubes (prêmio de R$ 22 milhões ao campeão!).
                </p>
                {(state.superWorldCupQualifiedClubs?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {state.superWorldCupQualifiedClubs!.map((q) => (
                      <span
                        key={q.id}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                      >
                        ✓ {q.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!activeCup ? (
              <div className="bg-[#101927] border border-slate-800 rounded-2xl p-5 text-center space-y-1.5">
                <div className="text-sm font-black text-white">
                  {cupView === 'mundial'
                    ? 'Mundial de Clubes começa na Semana 28!'
                    : cupView === 'super_mundial'
                      ? `Super Mundial ocorre a cada 4 anos (próximo em ${nextSuperYear})!`
                      : 'Torneio de Seleções acontece nos anos pares (Copa do Mundo a cada 4 anos)!'}
                </div>
                <p className="text-xs text-slate-400">
                  {cupView === 'mundial'
                    ? 'Assim que terminam Libertadores e Champions (Sem. 26–27), os campeões da América, Europa, África, Ásia, Concacaf e Oceania duelam pelo título mundial!'
                    : 'Avance as temporadas para acompanhar e disputar as grandes decisões internacionais!'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="bg-gradient-to-br from-amber-500/15 via-[#131e30] to-[#0d1520] border border-amber-500/40 rounded-2xl p-3.5">
                  <div className="text-sm font-black text-white">{activeCup.name}</div>
                  <div className="text-[11px] text-amber-200 mt-0.5">
                    {activeCup.champion
                      ? `🏆 CAMPEÃO: ${activeCup.champion.name} (Vice: ${activeCup.runnerUp?.name ?? '—'})`
                      : `Fase atual: ${roundNames[activeCup.currentRound] ?? 'Em andamento'}`}
                  </div>
                  {activeCup.calledUpClientNames && activeCup.calledUpClientNames.length > 0 && (
                    <div className="mt-2 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
                      🇧🇷 Seus Agenciados Convocados: {activeCup.calledUpClientNames.join(', ')}
                    </div>
                  )}
                </div>

                {([4, 3, 2, 1] as const).map((r) => {
                  const rMatches = activeCup.matches.filter((m) => m.round === r);
                  if (rMatches.length === 0) return null;
                  return (
                    <div
                      key={r}
                      className="bg-[#101927] border border-slate-800 rounded-2xl p-3 space-y-1.5"
                    >
                      <div className="text-[10px] font-black uppercase text-amber-300">
                        {roundNames[r]}
                      </div>
                      {rMatches.map((m) => (
                        <div
                          key={m.id}
                          className="bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <span
                            className={`flex-1 text-right truncate ${
                              m.winner?.id === m.home.id
                                ? 'font-black text-emerald-300'
                                : 'text-slate-200 font-semibold'
                            }`}
                          >
                            {m.home.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-950 font-black text-white tabular-nums shrink-0 text-[11px]">
                            {m.homeGoals !== null ? `${m.homeGoals} × ${m.awayGoals}` : 'vs'}
                          </span>
                          <span
                            className={`flex-1 text-left truncate ${
                              m.winner?.id === m.away.id
                                ? 'font-black text-emerald-300'
                                : 'text-slate-200 font-semibold'
                            }`}
                          >
                            {m.away.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};
