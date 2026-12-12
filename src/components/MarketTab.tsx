import React, { useState } from 'react';
import {
  Binoculars,
  Flame,
  Handshake,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { Division, GameState, OFFICE_CONFIG, Offer } from '../engine/types';
import {
  formatMoney,
  getOvrBadgeStyle,
  getPositionStyle,
  sortLeagueTable,
} from '../engine/format';
import { ClubBadge } from './ClubBadge';

interface MarketTabProps {
  state: GameState;
  initialSubTab?: 'offers' | 'scout' | 'tables';
  onNegotiateOffer: (offer: Offer) => void;
  onRejectOffer: (offerId: string) => void;
  onScoutPlayer: (playerId: string) => void;
  onSignProspect: (playerId: string) => void;
  onRefreshScout: () => void;
}

export const MarketTab: React.FC<MarketTabProps> = ({
  state,
  initialSubTab = 'offers',
  onNegotiateOffer,
  onRejectOffer,
  onScoutPlayer,
  onSignProspect,
  onRefreshScout,
}) => {
  const [subTab, setSubTab] = useState<'offers' | 'scout' | 'tables'>(initialSubTab);
  const [tableDiv, setTableDiv] = useState<Division>(1);

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
  const playerMap = new Map(state.players.map((p) => [p.id, p]));

  const scoutPlayers = state.scoutPoolIds
    .map((id) => playerMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && !p.isClient));

  const clientCount = state.players.filter((p) => p.isClient).length;
  const maxClients = OFFICE_CONFIG[state.agent.officeLevel].maxClients;

  const sortedClubs = sortLeagueTable(
    state.clubs.filter((c) => c.division === tableDiv)
  );

  const topScorers = state.players
    .filter((p) => p.clubId && clubMap.get(p.clubId)?.division === tableDiv && p.seasonStats.goals > 0)
    .sort((a, b) => b.seasonStats.goals - a.seasonStats.goals)
    .slice(0, 5);

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* Sub-navigation pills */}
      <div className="grid grid-cols-3 gap-1.5 bg-[#0e1623] p-1 rounded-2xl border border-slate-800/90">
        <button
          onClick={() => setSubTab('offers')}
          className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'offers'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          Propostas
          {state.offers.length > 0 && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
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
          className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'scout'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Binoculars className="w-3.5 h-3.5" />
          Olheiros
        </button>

        <button
          onClick={() => setSubTab('tables')}
          className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'tables'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          Tabelas
        </button>
      </div>

      {/* ===== OFFERS SUBTAB ===== */}
      {subTab === 'offers' && (
        <div className="space-y-3">
          {state.offers.length === 0 ? (
            <div className="text-center bg-[#101927] border border-slate-800 rounded-3xl p-8">
              <Handshake className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-300">
                Nenhuma proposta na mesa agora
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Avance semanas durante as janelas de transferência ou vá em{' '}
                <strong className="text-slate-300">Atletas</strong> e clique em{' '}
                <strong className="text-emerald-400">Oferecer a Clubes</strong> para gerar ofertas imediatamente!
              </p>
            </div>
          ) : (
            state.offers.map((offer) => {
              const player = playerMap.get(offer.playerId);
              const toClub = clubMap.get(offer.toClubId);
              if (!player || !toClub) return null;

              const estCommission = Math.round(
                offer.transferFee * (offer.commissionPct / 100) +
                  offer.signOnBonus * 0.25
              );

              return (
                <div
                  key={offer.id}
                  className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClubBadge club={toClub} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                              offer.kind === 'transfer'
                                ? 'bg-amber-500/15 text-amber-300'
                                : offer.kind === 'renewal'
                                  ? 'bg-sky-500/15 text-sky-300'
                                  : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {offer.kind === 'transfer'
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
                          Série {toClub.division === 1 ? 'A' : 'B'} • {player.position} ({player.ovr} OVR)
                        </div>
                      </div>
                    </div>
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
                <strong className="text-sky-300 tabular-nums">
                  {state.scoutsRemaining}
                </strong>{' '}
                • Vagas: {clientCount}/{maxClients}
              </div>
            </div>
            <button
              disabled={state.agent.cash < 15_000}
              onClick={onRefreshScout}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Novo Radar (R$ 15k)
            </button>
          </div>

          <div className="space-y-2.5">
            {scoutPlayers.map((p) => {
              const club = p.clubId ? clubMap.get(p.clubId) ?? null : null;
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
                      <span className="text-sm font-bold text-white truncate">
                        {p.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                      <ClubBadge club={club} size="xs" />
                      <span className="truncate">{club ? club.name : 'Sem Clube'}</span>
                      <span>• {p.age}a</span>
                    </div>
                    <div className="text-[11px] text-amber-300 font-semibold mt-1 tabular-nums">
                      Valor: {formatMoney(p.marketValue)} • {p.personality}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    {p.scoutLevel < 2 && (
                      <button
                        disabled={state.scoutsRemaining <= 0}
                        onClick={() => onScoutPlayer(p.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 border border-sky-500/35 text-sky-300 text-[11px] font-bold transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        {p.scoutLevel === 0 ? 'Observar' : 'Detalhar'}
                      </button>
                    )}
                    <button
                      onClick={() => onSignProspect(p.id)}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold transition cursor-pointer"
                    >
                      Agenciar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== TABLES SUBTAB ===== */}
      {subTab === 'tables' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setTableDiv(1)}
              className={`py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                tableDiv === 1
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-[#101927] border-slate-800 text-slate-400'
              }`}
            >
              Brasileirão Série A
            </button>
            <button
              onClick={() => setTableDiv(2)}
              className={`py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                tableDiv === 2
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-[#101927] border-slate-800 text-slate-400'
              }`}
            >
              Brasileirão Série B
            </button>
          </div>

          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-bold uppercase text-slate-400 bg-slate-900/80 border-b border-slate-800">
                  <th className="py-2.5 pl-3 w-7">#</th>
                  <th className="py-2.5">Clube</th>
                  <th className="py-2.5 text-center w-7">J</th>
                  <th className="py-2.5 text-center w-7">V</th>
                  <th className="py-2.5 text-center w-8">SG</th>
                  <th className="py-2.5 pr-3 text-right w-10">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {sortedClubs.map((c, idx) => {
                  const pos = idx + 1;
                  const gd = c.table.gf - c.table.ga;
                  const isMine = c.id === state.ownedClubId;
                  const zoneColor =
                    tableDiv === 1
                      ? pos === 1
                        ? 'text-amber-300'
                        : pos <= 4
                          ? 'text-emerald-400'
                          : pos >= 10
                            ? 'text-rose-400'
                            : 'text-slate-400'
                      : pos <= 3
                        ? 'text-emerald-400'
                        : 'text-slate-400';

                  return (
                    <tr
                      key={c.id}
                      className={isMine ? 'bg-amber-500/10' : 'hover:bg-slate-900/40'}
                    >
                      <td className={`py-2 pl-3 font-black tabular-nums ${zoneColor}`}>
                        {pos}
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <ClubBadge club={c} size="xs" />
                          <span
                            className={`truncate font-semibold ${
                              isMine ? 'text-amber-300 font-extrabold' : 'text-slate-200'
                            }`}
                          >
                            {c.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 text-center text-slate-400 tabular-nums">
                        {c.table.played}
                      </td>
                      <td className="py-2 text-center text-slate-400 tabular-nums">
                        {c.table.won}
                      </td>
                      <td className="py-2 text-center text-slate-400 tabular-nums">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-2 pr-3 text-right font-black text-white tabular-nums">
                        {c.table.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-3 py-2 bg-slate-900/60 text-[10px] text-slate-400 flex gap-3 border-t border-slate-800">
              {tableDiv === 1 ? (
                <>
                  <span className="text-amber-300">■ 1º Campeão</span>
                  <span className="text-emerald-400">■ G4 Elite</span>
                  <span className="text-rose-400">■ Z3 Rebaixamento</span>
                </>
              ) : (
                <span className="text-emerald-400">■ Top 3 Acesso à Série A</span>
              )}
            </div>
          </div>

          {/* Top Scorers */}
          {topScorers.length > 0 && (
            <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Artilharia • Série {tableDiv === 1 ? 'A' : 'B'}
              </h4>
              <div className="space-y-1.5">
                {topScorers.map((p, idx) => {
                  const cl = p.clubId ? clubMap.get(p.clubId) : null;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs py-1"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-slate-500 font-bold w-4 tabular-nums">
                          {idx + 1}.
                        </span>
                        <ClubBadge club={cl} size="xs" />
                        <span
                          className={`truncate ${
                            p.isClient ? 'text-emerald-300 font-bold' : 'text-slate-200'
                          }`}
                        >
                          {p.name} {p.isClient && '★'}
                        </span>
                      </div>
                      <span className="font-black text-amber-300 tabular-nums">
                        {p.seasonStats.goals} gols
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

