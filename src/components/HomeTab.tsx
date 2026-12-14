import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  Crown,
  FastForward,
  Flame,
  Newspaper,
  Pause,
  Play,
  SkipForward,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { GameState, OFFICE_CONFIG, WEEKS_PER_SEASON } from '../engine/types';
import {
  findAnyClub,
  formatMoney,
  getDivisionLetter,
  getSeasonPhase,
  sortLeagueTable,
} from '../engine/format';
import { estimateSideBusinessesWeeklyNet } from '../engine/v8Systems';
import { generateAdvisorBriefing } from '../engine/v9Systems';
import { EXECUTIVE_ADVISORS, getActiveAdvisor } from '../engine/v12Systems';
import { ClubBadge } from './ClubBadge';

interface HomeTabProps {
  state: GameState;
  autoPlay: boolean;
  autoSpeed: 1 | 2 | 3;
  pauseOnEvents: boolean;
  onAdvanceWeek: () => void;
  onAdvanceMultipleWeeks: (weeks: number) => void;
  onSkipSeasons: (seasons: 1 | 2) => void;
  onTogglePauseOnEvents: () => void;
  onToggleAutoPlay: () => void;
  onSetAutoSpeed: (speed: 1 | 2 | 3) => void;
  onGoToTab: (tab: 'home' | 'clients' | 'market' | 'club' | 'agency') => void;
  onOpenStandings: () => void;
  onHireAdvisor: (advisorId: string) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  state,
  autoPlay,
  autoSpeed,
  pauseOnEvents,
  onAdvanceWeek,
  onAdvanceMultipleWeeks,
  onSkipSeasons,
  onTogglePauseOnEvents,
  onToggleAutoPlay,
  onSetAutoSpeed,
  onGoToTab,
  onOpenStandings,
  onHireAdvisor,
}) => {
  const [showAdvisorPicker, setShowAdvisorPicker] = useState(false);
  const [newsFilter, setNewsFilter] = useState<'all' | 'bastidores' | 'rodada' | 'mercado' | 'europa'>('all');
  const activeAdvisor = getActiveAdvisor(state);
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
      (sum, c) => sum + (c.clubId ? (c.monthlyWage * (c.commissionPct / 100)) / 5 : 0),
      0
    )
  );
  const sponsorComm = Math.round(
    clients.reduce((sum, c) => {
      if (c.brandSponsors && c.brandSponsors.length > 0) {
        return (
          sum +
          c.brandSponsors.reduce(
            (bSum, d) => bSum + (d.monthlyValue * ((d.agentCommissionPct ?? c.commissionPct) / 100)) / 4,
            0
          )
        );
      }
      return sum + (c.monthlySponsor * (c.commissionPct / 100)) / 4;
    }, 0)
  );
  const shareDividends = Math.round(
    state.clubs.reduce((sum, c) => {
      if (c.sharesOwned > 0 && c.sharesOwned < 100) {
        const profit = c.division === 1 ? 35_000 + c.prestige * 420 : 12_000 + c.prestige * 180;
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
  const staffCost = (state.agent.staff ?? []).reduce((s, st) => s + st.weeklySalary, 0);
  const sponsorAgency = state.agencySponsors.reduce((s, sp) => s + sp.weeklyIncome, 0);
  const bettingCoProfit = state.bettingCompany?.owned ? state.bettingCompany.weeklyProfit : 0;
  const sideBizNet = estimateSideBusinessesWeeklyNet(state);
  const f1Net = state.racingTeam?.owned
    ? state.racingTeam.weeklySponsor - state.racingTeam.weeklyUpkeep
    : 0;
  const natTeamSalary = state.nationalTeamPresidency?.weeklySalary ?? 0;
  const viceEst =
    (state.agent.vices?.alcoholAddicted ? 50_000 : 0) +
    (state.agent.vices?.smokingAddicted ? 18_000 : 0);
  const loanEst = state.loans.reduce(
    (s, l) => s + Math.round(l.principal / l.totalWeeks + l.remainingBalance * l.weeklyInterestRate),
    0
  );
  const netWeekly =
    salaryComm +
    sponsorComm +
    sponsorAgency +
    bettingCoProfit +
    sideBizNet +
    f1Net +
    natTeamSalary +
    shareDividends +
    assetRent +
    execSalary -
    officeCost -
    staffCost -
    assetUpkeep -
    harasUpkeep -
    viceEst -
    loanEst;

  const bizAtRisk = (state.sideBusinesses ?? []).filter((b) => b.attention < 35 || b.health < 40).length;
  const advisorNotes = generateAdvisorBriefing(state);

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
  const ownedSet = new Set(state.ownedClubIds ?? []);

  // Highlighted matches (owned clubs or client clubs)
  const clientClubIds = new Set(clients.map((c) => c.clubId).filter(Boolean));
  const highlightedMatches = state.recentMatches
    .filter(
      (m) =>
        ownedSet.has(m.homeId) ||
        ownedSet.has(m.awayId) ||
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

  const cheapestClub = [...state.clubs].sort((a, b) => a.valuation - b.valuation)[0];
  const progressPct = Math.min(100, Math.round((state.week / WEEKS_PER_SEASON) * 100));
  const hasAddiction =
    Boolean(state.agent.vices?.alcoholAddicted) || Boolean(state.agent.vices?.smokingAddicted);

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* Season & Advance Card */}
      <div className="rounded-2xl bg-[#101927] border border-slate-800 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-xs font-extrabold text-white truncate">
              Temp. {state.season} • Sem {state.week}/{WEEKS_PER_SEASON}
            </span>
            <span className="text-[10px] font-bold text-slate-400 hidden xs:inline">
              • {state.agent.age} anos
            </span>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${phase.badgeColor}`}
          >
            {phase.label}
          </span>
        </div>

        {/* Season progress bar */}
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mb-3.5">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <button
          onClick={onAdvanceWeek}
          className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
        >
          <span>
            {state.week >= WEEKS_PER_SEASON
              ? `Encerrar Temporada ${state.season}`
              : 'Avançar Semana (+1)'}
          </span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Fast-Forward Instant Skip Buttons (sem interrupção!) */}
        {state.week < WEEKS_PER_SEASON && (
          <div className="grid grid-cols-3 gap-1.5 mt-2">
            <button
              type="button"
              onClick={() => onAdvanceMultipleWeeks(2)}
              className="py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-emerald-300 text-[11px] font-black flex items-center justify-center gap-1 active:scale-[0.98] transition cursor-pointer"
              title="Avança exatamente 2 semanas"
            >
              <FastForward className="w-3.5 h-3.5" />
              +2 Sem.
            </button>
            <button
              type="button"
              onClick={() => onAdvanceMultipleWeeks(4)}
              className="py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-sky-300 text-[11px] font-black flex items-center justify-center gap-1 active:scale-[0.98] transition cursor-pointer"
              title="Avança exatamente 4 semanas (1 mês)"
            >
              <SkipForward className="w-3.5 h-3.5" />
              +4 Sem.
            </button>
            <button
              type="button"
              onClick={() =>
                onAdvanceMultipleWeeks(Math.max(1, WEEKS_PER_SEASON - state.week + 1))
              }
              className="py-2 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-[11px] font-black flex items-center justify-center gap-1 active:scale-[0.98] transition cursor-pointer"
              title="Pula direto até o encerramento da temporada!"
            >
              <Zap className="w-3.5 h-3.5" />
              Fim Temp.
            </button>
          </div>
        )}

        {/* Multi-Season Skip (+1 Temporada / +2 Temporadas direto!) */}
        <div className="grid grid-cols-2 gap-1.5 mt-1.5">
          <button
            type="button"
            onClick={() => onSkipSeasons(1)}
            className="py-1.5 px-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-200 text-[11px] font-black flex items-center justify-center gap-1 active:scale-[0.98] transition cursor-pointer"
          >
            <Zap className="w-3 h-3" />
            Pular +1 Temporada
          </button>
          <button
            type="button"
            onClick={() => onSkipSeasons(2)}
            className="py-1.5 px-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/35 text-purple-200 text-[11px] font-black flex items-center justify-center gap-1 active:scale-[0.98] transition cursor-pointer"
          >
            <Zap className="w-3 h-3" />
            Pular +2 Temporadas
          </button>
        </div>

        {/* Auto-Play Continuous Time Control (1x / 2x / 3x Turbo) + Pause-on-Events toggle */}
        <div className="mt-2 p-2 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleAutoPlay}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-black flex items-center gap-1.5 transition cursor-pointer ${
                autoPlay
                  ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300'
              }`}
            >
              {autoPlay ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pausar Tempo
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Tempo Automático
                </>
              )}
            </button>

            <div className="flex items-center gap-1">
              {([1, 2, 3] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSetAutoSpeed(spd)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                    autoSpeed === spd
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {spd === 3 ? '3x ⚡' : `${spd}x`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-800/80">
            <span className="text-slate-400">
              {pauseOnEvents
                ? 'Pulos param quando surgir evento'
                : 'Pulos avançam direto sem interrupção'}
            </span>
            <button
              type="button"
              onClick={onTogglePauseOnEvents}
              className={`px-2 py-0.5 rounded-md font-black cursor-pointer border ${
                pauseOnEvents
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              Pausar Eventos: {pauseOnEvents ? 'SIM' : 'NÃO'}
            </button>
          </div>
        </div>

        {/* Action alerts below CTA */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {state.offers.length > 0 && (
            <button
              onClick={() => onGoToTab('market')}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              {state.offers.length}{' '}
              {state.offers.length === 1 ? 'proposta pendente' : 'propostas pendentes'}
            </button>
          )}
          {hasAddiction && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Vício ativo (-{formatMoney(viceEst)}/s)
            </button>
          )}
          {bizAtRisk > 0 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {bizAtRisk} empresa(s) precisando de atenção!
            </button>
          )}
          {state.activeBets.length > 0 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/35 hover:bg-purple-500/25 transition cursor-pointer"
            >
              {state.activeBets.length} bilhete(s) ativo(s)
            </button>
          )}
          {(state.agent.corruptionRisk ?? 0) >= 35 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 cursor-pointer"
            >
              Risco PF: {state.agent.corruptionRisk}%
            </button>
          )}
          {state.agent.skillPoints > 0 && (
            <button
              onClick={() => onGoToTab('agency')}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 transition cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" />
              +{state.agent.skillPoints} pt de atributo
            </button>
          )}
        </div>
      </div>

      {/* Quick KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={() => onGoToTab('clients')}
          className="text-left bg-[#101927] border border-slate-800 rounded-2xl p-3.5 hover:border-slate-700 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase tracking-wider">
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
          className="text-left bg-[#101927] border border-slate-800 rounded-2xl p-3.5 hover:border-slate-700 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase tracking-wider">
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
          <div className="text-[11px] text-slate-400 mt-0.5 truncate">
            {state.bettingCompany?.owned
              ? `inclui ${state.bettingCompany.name}`
              : 'receitas - custos'}
          </div>
        </button>
      </div>

      {/* National Team Presidency Banner if elected */}
      {state.nationalTeamPresidency && (
        <button
          onClick={() => onGoToTab('club')}
          className="w-full text-left rounded-2xl bg-[#101927] border border-emerald-500/45 p-3 flex items-center justify-between gap-2 hover:border-emerald-400 transition cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
              {state.nationalTeamPresidency.flag} Presidente da {state.nationalTeamPresidency.federationName} (Mandato até {state.nationalTeamPresidency.endSeason})
            </div>
            <div className="text-sm font-black text-white truncate">
              {state.nationalTeamPresidency.nationName} • Aprovação {state.nationalTeamPresidency.approval}%
            </div>
          </div>
          <span className="text-xs font-black text-emerald-400 tabular-nums shrink-0">
            +{formatMoney(state.nationalTeamPresidency.weeklySalary)}/s
          </span>
        </button>
      )}

      {/* Hybrid Goal Banner: Executive President OR Owned Club(s) OR Next Club Target */}
      {execClub && state.executivePresidency ? (
        <button
          onClick={() => onGoToTab('club')}
          className="w-full text-left rounded-2xl bg-[#101927] border border-sky-500/45 p-3.5 flex items-center gap-3 hover:border-sky-400 transition cursor-pointer"
        >
          <ClubBadge club={execClub} size="md" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-sky-400 uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              Presidente Executivo • Confiança {state.executivePresidency.boardConfidence}%
            </div>
            <div className="font-extrabold text-white truncate">{execClub.name}</div>
            <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Salário:{' '}
              <span className="text-emerald-400 font-bold">
                {formatMoney(state.executivePresidency.weeklySalary)}/sem
              </span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-sky-400 shrink-0" />
        </button>
      ) : ownedClub ? (
        <button
          onClick={() => onGoToTab('club')}
          className="w-full text-left rounded-2xl bg-[#101927] border border-amber-500/45 p-3.5 flex items-center gap-3 hover:border-amber-400 transition cursor-pointer"
        >
          <ClubBadge club={ownedClub} size="md" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              {state.ownedClubIds.length > 1
                ? `Grupo (${state.ownedClubIds.length} clubes) • Série ${getDivisionLetter(ownedClub.division)}`
                : `Proprietário • Série ${getDivisionLetter(ownedClub.division)}`}
            </div>
            <div className="font-extrabold text-white truncate">{ownedClub.name}</div>
            <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {ownedRank}º lugar ({ownedClub.table.points} pts) • Caixa:{' '}
              <span className="text-emerald-400 font-bold">{formatMoney(ownedClub.cash)}</span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
        </button>
      ) : (
        cheapestClub && (
          <button
            onClick={() => onGoToTab('club')}
            className="w-full text-left rounded-2xl bg-[#101927] border border-slate-800 p-3.5 hover:border-amber-500/40 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                Meta SAF: Comprar Clube
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                10% desde {formatMoney(cheapestClub.valuation * 0.1)}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{
                  width: `${Math.min(100, Math.round((Math.max(0, state.agent.cash) / cheapestClub.valuation) * 100))}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 mt-1.5">
              <span>
                {cheapestClub.name} (Série {getDivisionLetter(cheapestClub.division)})
              </span>
              <span className="font-bold text-slate-200 tabular-nums">
                {formatMoney(state.agent.cash)} / {formatMoney(cheapestClub.valuation)}
              </span>
            </div>
          </button>
        )
      )}

      {/* V9/V12: ASSESSOR EXECUTIVO ESCOLHÍVEL (RELATÓRIOS & CONSELHOS EM TEMPO REAL!) */}
      <div className="bg-[#101927] border border-sky-500/35 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-wider text-sky-300 truncate">
              👔 Assessor • {activeAdvisor.name} (Nv.{activeAdvisor.rating})
            </div>
            <div className="text-[10px] text-slate-400">
              {activeAdvisor.specialty} • Precisão {Math.round(activeAdvisor.accuracy * 100)}% • {formatMoney(activeAdvisor.weeklySalary)}/sem
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAdvisorPicker((v) => !v)}
            className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[10px] font-black shrink-0 cursor-pointer"
          >
            {showAdvisorPicker ? 'Fechar' : 'Trocar Assessor'}
          </button>
        </div>

        {showAdvisorPicker && (
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 space-y-1.5 animate-fade-in">
            <div className="text-[10px] font-black uppercase text-amber-300">
              Escolha seu Assessor Executivo (quanto maior a precisão, mais certos os conselhos!)
            </div>
            {EXECUTIVE_ADVISORS.map((adv) => {
              const isCurrent = adv.id === activeAdvisor.id;
              return (
                <div
                  key={adv.id}
                  className={`rounded-xl p-2 border flex items-center justify-between gap-2 ${
                    isCurrent
                      ? 'bg-emerald-500/12 border-emerald-400/45'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">
                      {adv.name}{' '}
                      <span className="text-sky-300">Nv.{adv.rating}</span>
                    </div>
                    <div className="text-[10px] text-emerald-300 font-bold">
                      Precisão {Math.round(adv.accuracy * 100)}% • {formatMoney(adv.weeklySalary)}/sem
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{adv.bio}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isCurrent || state.agent.cash < adv.hireCost}
                    onClick={() => {
                      onHireAdvisor(adv.id);
                      setShowAdvisorPicker(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[10px] font-black shrink-0 cursor-pointer"
                  >
                    {isCurrent
                      ? 'Atual ✓'
                      : adv.hireCost === 0
                        ? 'Grátis'
                        : formatMoney(adv.hireCost)}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {advisorNotes.length > 0 && (
          <div className="space-y-2">
            {advisorNotes.map((note) => (
              <button
                key={note.id}
                onClick={() => onGoToTab(note.targetTab)}
                className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                  note.severity === 'urgent'
                    ? 'bg-rose-500/10 border-rose-500/35 hover:border-rose-400'
                    : note.severity === 'opportunity'
                      ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-400'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-extrabold ${
                      note.severity === 'urgent'
                        ? 'text-rose-300'
                        : note.severity === 'opportunity'
                          ? 'text-emerald-300'
                          : 'text-sky-300'
                    }`}
                  >
                    {note.title}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{note.body}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recent Highlighted Matches */}
      {highlightedMatches.length > 0 && (
        <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
            Última Rodada (Seus Atletas e Clubes)
          </h3>
          <div className="space-y-1.5">
            {highlightedMatches.map((m, idx) => {
              const h = clubMap.get(m.homeId);
              const a = clubMap.get(m.awayId);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-900 rounded-xl px-3 py-2 border border-slate-800"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <ClubBadge club={h} size="xs" />
                    <span className="text-xs font-bold text-slate-200 truncate">
                      {h?.shortName}
                    </span>
                  </div>
                  <div className="px-2.5 py-0.5 rounded-md bg-slate-800 text-xs font-black text-white tabular-nums mx-2">
                    {m.homeGoals} - {m.awayGoals}
                  </div>
                  <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                    <span className="text-xs font-bold text-slate-200 truncate">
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

      {/* V14: Tabela de Classificação Rápida (Série A ou Divisão do Seu Clube!) */}
      {(() => {
        const previewDiv = ownedClub ? ownedClub.division : 1;
        const previewTable = sortLeagueTable(
          state.clubs.filter((c) => c.division === previewDiv)
        ).slice(0, 6);
        return (
          <div className="bg-[#101927] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-slate-800/80">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                🏆 Tabela — Brasileirão Série {getDivisionLetter(previewDiv)}
              </div>
              <button
                type="button"
                onClick={onOpenStandings}
                className="text-[10px] font-black text-emerald-300 hover:text-emerald-200 cursor-pointer"
              >
                Ver Completa →
              </button>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[9px] font-bold uppercase text-slate-500 bg-slate-900/70 border-b border-slate-800/70">
                  <th className="py-1.5 pl-3 w-6">#</th>
                  <th className="py-1.5">Clube</th>
                  <th className="py-1.5 text-center w-6">J</th>
                  <th className="py-1.5 text-center w-6">V</th>
                  <th className="py-1.5 text-center w-6">E</th>
                  <th className="py-1.5 text-center w-6">D</th>
                  <th className="py-1.5 text-center w-7">SG</th>
                  <th className="py-1.5 pr-3 text-right w-8">P</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-[11px]">
                {previewTable.map((c, idx) => {
                  const gd = c.table.gf - c.table.ga;
                  const isMine = c.id === state.ownedClubId;
                  return (
                    <tr
                      key={c.id}
                      onClick={onOpenStandings}
                      className={`cursor-pointer ${isMine ? 'bg-amber-500/12' : 'hover:bg-slate-800/40'}`}
                    >
                      <td
                        className={`py-1.5 pl-3 font-black tabular-nums ${
                          idx === 0 ? 'text-amber-300' : idx < 4 ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </td>
                      <td className="py-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <ClubBadge club={c} size="xs" />
                          <span className={`truncate ${isMine ? 'font-black text-amber-300' : 'font-semibold text-slate-200'}`}>
                            {c.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-1.5 text-center text-slate-400 tabular-nums">{c.table.played}</td>
                      <td className="py-1.5 text-center text-slate-300 tabular-nums">{c.table.won}</td>
                      <td className="py-1.5 text-center text-slate-400 tabular-nums">{c.table.drawn}</td>
                      <td className="py-1.5 text-center text-slate-400 tabular-nums">{c.table.lost}</td>
                      <td className="py-1.5 text-center text-slate-400 tabular-nums">
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-1.5 pr-3 text-right font-black text-white tabular-nums">
                        {c.table.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })()}

      {/* News Feed */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5 text-emerald-400" />
            Noticiário & Bastidores
          </h3>
          <span className="text-[11px] text-slate-500">{state.news.length} matérias</span>
        </div>

        {/* V14 News Category Filter */}
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'bastidores', label: '📰 Bastidores' },
              { id: 'rodada', label: '⚽ Rodada' },
              { id: 'mercado', label: '💼 Mercado' },
              { id: 'europa', label: '✈️ Mundo' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setNewsFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black whitespace-nowrap border cursor-pointer transition ${
                newsFilter === f.id
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-[#101927] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {state.news
            .filter((item) => {
              if (newsFilter === 'all') return true;
              if (newsFilter === 'bastidores') {
                return (
                  item.category === 'bastidores' ||
                  item.category === 'vida' ||
                  item.category === 'clube' ||
                  item.category === 'premio'
                );
              }
              if (newsFilter === 'rodada') {
                return item.category === 'rodada' || item.category === 'copa';
              }
              return item.category === newsFilter;
            })
            .slice(0, 12)
            .map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl p-3.5 border transition ${
                item.highlight
                  ? 'bg-[#101927] border-emerald-500/45'
                  : 'bg-[#101927] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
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
                              : item.category === 'vida' || item.category === 'bastidores'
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
