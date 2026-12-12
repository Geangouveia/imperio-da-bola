import React from 'react';
import {
  ArrowRight,
  Calendar,
  Crown,
  Flame,
  Newspaper,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { GameState, OFFICE_CONFIG, WEEKS_PER_SEASON } from '../engine/types';
import { findAnyClub, formatMoney, getDivisionLetter, getSeasonPhase, sortLeagueTable } from '../engine/format';
import { ClubBadge } from './ClubBadge';

interface HomeTabProps {
  state: GameState;
  onAdvanceWeek: () => void;
  onGoToTab: (tab: 'home' | 'clients' | 'market' | 'club' | 'agency') => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  state,
  onAdvanceWeek,
  onGoToTab,
}) => {
  const phase = getSeasonPhase(state.week);
  const clients = state.players.filter((p) => p.isClient);
  const ownedClub = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId) ?? null
    : null;
  const execClub = state.executivePresidency
    ? findAnyClub(state, state.executivePresidency.clubId)
    : null;

  const salaryComm = Math.round(
    clients.reduce(
      (sum, c) => sum + (c.clubId ? (c.monthlyWage * (c.commissionPct / 100)) / 4 : 0),
      0
    )
  );
  const sponsorComm = Math.round(
    clients.reduce((sum, c) => sum + (c.monthlySponsor * (c.commissionPct / 100)) / 4, 0)
  );
  const shareDividends = Math.round(
    state.clubs.reduce((sum, c) => {
      if (c.sharesOwned > 0 && c.sharesOwned < 100) {
        const profit = c.division === 1 ? 45_000 + c.prestige * 550 : 18_000 + c.prestige * 250;
        return sum + profit * (c.sharesOwned / 100);
      }
      return sum;
    }, 0)
  );
  const officeCfg = OFFICE_CONFIG[state.agent.officeLevel];
  const mgmtDiscount = Math.min(0.35, state.agent.skills.management * 0.035);
  const officeCost = state.agent.agencyResigned
    ? 0
    : Math.round(officeCfg.weeklyCost * (1 - mgmtDiscount));
  const execSalary = state.executivePresidency ? state.executivePresidency.weeklySalary : 0;
  const assetRent = state.assets.reduce((s, a) => s + a.weeklyRent, 0);
  const assetUpkeep = state.assets.reduce((s, a) => s + a.weeklyUpkeep, 0);
  const harasUpkeep = state.haras.owned ? state.haras.weeklyUpkeep : 0;
  const sponsorAgency = state.agencySponsors.reduce((s, sp) => s + sp.weeklyIncome, 0);
  const loanEst = state.loans.reduce(
    (s, l) => s + Math.round(l.principal / l.totalWeeks + l.remainingBalance * l.weeklyInterestRate),
    0
  );
  const netWeekly =
    salaryComm +
    sponsorComm +
    sponsorAgency +
    shareDividends +
    assetRent +
    execSalary -
    officeCost -
    assetUpkeep -
    harasUpkeep -
    loanEst;

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));

  // Highlighted matches (owned club or client clubs)
  const clientClubIds = new Set(clients.map((c) => c.clubId).filter(Boolean));
  const highlightedMatches = state.recentMatches
    .filter(
      (m) =>
        m.homeId === state.ownedClubId ||
        m.awayId === state.ownedClubId ||
        clientClubIds.has(m.homeId) ||
        clientClubIds.has(m.awayId)
    )
    .slice(0, 4);

  let ownedRank: number | null = null;
  if (ownedClub) {
    const divTable = sortLeagueTable(
      state.clubs.filter((c) => c.division === ownedClub.division)
    );
    ownedRank = divTable.findIndex((c) => c.id === ownedClub.id) + 1;
  }

  // Cheapest club target if not owning one yet
  const cheapestClub = [...state.clubs].sort((a, b) => a.valuation - b.valuation)[0];
  const progressPct = Math.min(100, Math.round((state.week / WEEKS_PER_SEASON) * 100));

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Season & Advance Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#121f30] via-[#0e1726] to-[#0a111c] border border-slate-800/90 p-4 shadow-xl">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              Temp. {state.season} • Sem {state.week}/{WEEKS_PER_SEASON}
            </span>
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${phase.badgeColor}`}
          >
            {phase.label}
          </span>
        </div>

        {/* Season progress bar */}
        <div className="h-1.5 w-full bg-slate-800/90 rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <button
          onClick={onAdvanceWeek}
          className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 hover:brightness-105 text-slate-950 font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition cursor-pointer"
        >
          <span>
            {state.week >= WEEKS_PER_SEASON
              ? `Encerrar Temporada ${state.season}`
              : 'Avançar Semana'}
          </span>
          <ArrowRight className="w-5 h-5 stroke-[2.5]" />
        </button>

        {/* Action alerts below CTA */}
        <div className="flex flex-wrap gap-2 mt-3">
          {state.offers.length > 0 && (
            <button
              onClick={() => onGoToTab('market')}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              {state.offers.length}{' '}
              {state.offers.length === 1 ? 'proposta pendente!' : 'propostas pendentes!'}
            </button>
          )}
          {state.activeBets.length > 0 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/35 hover:bg-purple-500/25 transition cursor-pointer"
            >
              🎰 {state.activeBets.length} aposta(s) ativa(s)
            </button>
          )}
          {(state.agent.corruptionRisk ?? 0) >= 35 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/40 cursor-pointer"
            >
              🚔 Risco PF: {state.agent.corruptionRisk}%
            </button>
          )}
          {state.agent.skillPoints > 0 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              +{state.agent.skillPoints} pt de habilidade
            </button>
          )}
        </div>
      </div>

      {/* Quick KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={() => onGoToTab('clients')}
          className="text-left bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 hover:border-slate-700 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold uppercase tracking-wide">
            <span>Carteira</span>
            <Users className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-black text-white mt-1 tabular-nums">
            {clients.length}
            <span className="text-sm font-semibold text-slate-500">
              /{officeCfg.maxClients}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">atletas agenciados</div>
        </button>

        <button
          onClick={() => onGoToTab('agency')}
          className="text-left bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 hover:border-slate-700 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold uppercase tracking-wide">
            <span>Fluxo / Sem</span>
            <TrendingUp
              className={`w-3.5 h-3.5 ${netWeekly >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
            />
          </div>
          <div
            className={`text-xl font-black mt-1 tabular-nums ${
              netWeekly >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {netWeekly >= 0 ? '+' : ''}
            {formatMoney(netWeekly)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            comissões - escritório
          </div>
        </button>
      </div>

      {/* Hybrid Goal Banner: Executive President OR Owned Club OR Next Club Target */}
      {execClub && state.executivePresidency ? (
        <button
          onClick={() => onGoToTab('club')}
          className="w-full text-left rounded-2xl bg-gradient-to-r from-sky-500/20 via-[#131d2d] to-[#101927] border border-sky-400/45 p-3.5 flex items-center gap-3 hover:border-sky-300 transition cursor-pointer"
        >
          <ClubBadge club={execClub} size="md" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300 uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              Presidente Executivo • Confiança {state.executivePresidency.boardConfidence}%
            </div>
            <div className="font-extrabold text-white truncate">{execClub.name}</div>
            <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
              Salário: <span className="text-emerald-300 font-bold">{formatMoney(state.executivePresidency.weeklySalary)}/sem</span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-sky-300 shrink-0" />
        </button>
      ) : ownedClub ? (
        <button
          onClick={() => onGoToTab('club')}
          className="w-full text-left rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#131d2d] to-[#101927] border border-amber-500/35 p-3.5 flex items-center gap-3 hover:border-amber-400/50 transition cursor-pointer"
        >
          <ClubBadge club={ownedClub} size="md" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              Presidente • Série {getDivisionLetter(ownedClub.division)}
            </div>
            <div className="font-extrabold text-white truncate">{ownedClub.name}</div>
            <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {ownedRank}º lugar ({ownedClub.table.points} pts) • Caixa:{' '}
              <span className="text-emerald-300 font-bold">{formatMoney(ownedClub.cash)}</span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
        </button>
      ) : (
        cheapestClub && (
          <button
            onClick={() => onGoToTab('club')}
            className="w-full text-left rounded-2xl bg-[#101927] border border-slate-800/90 p-3.5 hover:border-amber-500/40 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                Meta Império: Comprar Clube
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                10% desde {formatMoney(cheapestClub.valuation * 0.1)}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                style={{
                  width: `${Math.min(100, Math.round((state.agent.cash / cheapestClub.valuation) * 100))}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
              <span>{cheapestClub.name} (Série {getDivisionLetter(cheapestClub.division)})</span>
              <span className="font-semibold text-slate-200 tabular-nums">
                {formatMoney(state.agent.cash)} / {formatMoney(cheapestClub.valuation)}
              </span>
            </div>
          </button>
        )
      )}

      {/* Recent Highlighted Matches */}
      {highlightedMatches.length > 0 && (
        <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Última Rodada (Seus Atletas / Clube)
          </h3>
          <div className="space-y-2">
            {highlightedMatches.map((m, idx) => {
              const h = clubMap.get(m.homeId);
              const a = clubMap.get(m.awayId);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-900/70 rounded-xl px-3 py-2 border border-slate-800/70"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <ClubBadge club={h} size="xs" />
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {h?.shortName}
                    </span>
                  </div>
                  <div className="px-2.5 py-0.5 rounded-lg bg-slate-800 text-xs font-black text-white tabular-nums mx-2">
                    {m.homeGoals} - {m.awayGoals}
                  </div>
                  <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                    <span className="text-xs font-semibold text-slate-200 truncate">
                      {a?.shortName}
                    </span>
                    <ClubBadge club={a} size="xs" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* News Feed */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5 text-emerald-400" />
            Feed de Bastidores & Imprensa
          </h3>
          <span className="text-[11px] text-slate-500">{state.news.length} notícias</span>
        </div>

        <div className="space-y-2">
          {state.news.slice(0, 8).map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl p-3.5 border transition ${
                item.highlight
                  ? 'bg-gradient-to-br from-[#132234] to-[#0f1826] border-emerald-500/30'
                  : 'bg-[#101927] border-slate-800/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    item.category === 'mercado'
                      ? 'bg-amber-500/15 text-amber-300'
                      : item.category === 'clube'
                        ? 'bg-purple-500/15 text-purple-300'
                        : item.category === 'premio'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : item.category === 'copa'
                            ? 'bg-sky-500/20 text-sky-300'
                            : item.category === 'europa'
                              ? 'bg-indigo-500/25 text-indigo-300'
                              : item.category === 'vida'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-sky-500/15 text-sky-300'
                  }`}
                >
                  {item.category}
                </span>
                <span className="text-[10px] text-slate-500 tabular-nums">
                  T{item.season} • S{item.week}
                </span>
              </div>
              <div className="text-sm font-bold text-white leading-snug">
                {item.headline}
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

