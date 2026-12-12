import React, { useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Building,
  Crown,
  Dumbbell,
  GraduationCap,
  Handshake,
  Search,
  Sparkles,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import { Club, Division, GameState, Player } from '../engine/types';
import {
  formatMoney,
  getClubSquadOvr,
  getOvrBadgeStyle,
  getPositionStyle,
  sortLeagueTable,
} from '../engine/format';
import {
  getClubWeeklyNetEstimate,
  getFacilityUpgradeCost,
} from '../engine/simulation';
import { ClubBadge } from './ClubBadge';

interface ClubTabProps {
  state: GameState;
  onBuyShares: (clubId: string, pct: number) => void;
  onSellShares: (clubId: string, pct: number) => void;
  onUpgradeFacility: (facility: 'stadium' | 'training' | 'youth') => void;
  onHireCoach: (coachId: string) => void;
  onTransferFunds: (amount: number, direction: 'inject' | 'withdraw') => void;
  onPromoteYouth: () => void;
  onClubBuyPlayer: (playerId: string) => void;
  onClubSellPlayer: (playerId: string, buyerClubId: string) => void;
  onSignOwnClubPlayerAsClient: (playerId: string) => void;
}

export const ClubTab: React.FC<ClubTabProps> = ({
  state,
  onBuyShares,
  onSellShares,
  onUpgradeFacility,
  onHireCoach,
  onTransferFunds,
  onPromoteYouth,
  onClubBuyPlayer,
  onClubSellPlayer,
  onSignOwnClubPlayerAsClient,
}) => {
  const ownedClub = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId) ?? null
    : null;

  const [presidentSubTab, setPresidentSubTab] = useState<
    'overview' | 'squad' | 'buy' | 'coach' | 'market_clubs'
  >('overview');
  const [clubDivFilter, setClubDivFilter] = useState<Division | 'all'>(2);
  const [posFilter, setPosFilter] = useState<string>('ALL');

  const renderClubsMarket = () => {
    const investedClubs = state.clubs.filter((c) => c.sharesOwned > 0 && c.id !== state.ownedClubId);
    const list = state.clubs
      .filter((c) => (clubDivFilter === 'all' ? true : c.division === clubDivFilter))
      .sort((a, b) => a.valuation - b.valuation);

    return (
      <div className="space-y-3.5">
        {/* Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-amber-500/15 via-[#131f30] to-[#0e1726] border border-amber-500/30 p-4">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-wider mb-1">
            <Crown className="w-4 h-4" />
            Bolsa & Aquisição de Clubes
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Compre cotas de <strong>10%</strong> para receber dividendos semanais e lucrar com a valorização, ou adquira <strong>100%</strong> de um clube para assumir como <strong>Presidente / Dono</strong>!
          </p>
        </div>

        {/* Minority Portfolio */}
        {investedClubs.length > 0 && (
          <div className="bg-[#101927] border border-emerald-500/30 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5 uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              Suas Participações Acionárias
            </div>
            {investedClubs.map((c) => {
              const tenPctCost = Math.round((c.valuation * 0.1) / 10_000) * 10_000;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 bg-slate-900/80 rounded-xl p-2.5 border border-slate-800"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ClubBadge club={c} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">{c.name}</div>
                      <div className="text-[11px] text-emerald-400 font-bold">
                        {c.sharesOwned}% seu • Val. {formatMoney(c.valuation)}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      disabled={state.agent.cash < tenPctCost}
                      onClick={() => onBuyShares(c.id, 10)}
                      className="px-2 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-35 text-emerald-300 text-[10px] font-bold cursor-pointer"
                    >
                      +10%
                    </button>
                    <button
                      onClick={() => onSellShares(c.id, 10)}
                      className="px-2 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[10px] font-bold cursor-pointer"
                    >
                      Vender 10%
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#0e1623] p-1 rounded-2xl border border-slate-800">
          {(
            [
              { v: 2, l: 'Série B (Acessíveis)' },
              { v: 1, l: 'Série A (Elite)' },
              { v: 'all', l: 'Todos (24)' },
            ] as const
          ).map((f) => (
            <button
              key={String(f.v)}
              onClick={() => setClubDivFilter(f.v)}
              className={`py-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                clubDivFilter === f.v
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.l}
            </button>
          ))}
        </div>

        {/* Club Cards */}
        <div className="space-y-2.5">
          {list.map((club: Club) => {
            const tenPct = Math.round((club.valuation * 0.1) / 10_000) * 10_000;
            const remainingPct = 100 - club.sharesOwned;
            const buyAllCost = Math.round((club.valuation * (remainingPct / 100)) / 10_000) * 10_000;
            const squadOvr = getClubSquadOvr(club.id, state.players);
            const isOwned = club.id === state.ownedClubId;

            return (
              <div
                key={club.id}
                className={`bg-[#101927] border rounded-2xl p-3.5 space-y-3 ${
                  isOwned ? 'border-amber-400/50' : 'border-slate-800/90'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ClubBadge club={club} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        Série {club.division === 1 ? 'A' : 'B'}
                      </span>
                      {club.sharesOwned > 0 && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                          {club.sharesOwned}% SEU
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-extrabold text-white truncate mt-0.5">
                      {club.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {club.city} • Elenco OVR <strong className="text-slate-200">{squadOvr}</strong> • Estádio Nv.{club.stadiumLevel}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400 uppercase">Valor Total</div>
                    <div className="text-sm font-black text-amber-300 tabular-nums">
                      {formatMoney(club.valuation)}
                    </div>
                  </div>
                </div>

                {!isOwned ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      disabled={state.agent.cash < tenPct || remainingPct <= 0}
                      onClick={() => onBuyShares(club.id, 10)}
                      className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 text-[11px] font-bold transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      +10% ({formatMoney(tenPct)})
                    </button>
                    <button
                      disabled={state.agent.cash < buyAllCost || Boolean(state.ownedClubId)}
                      onClick={() => onBuyShares(club.id, remainingPct)}
                      className="py-2 px-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      {state.ownedClubId
                        ? 'Já preside clube'
                        : `Comprar 100% (${formatMoney(buyAllCost)})`}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setPresidentSubTab('overview')}
                    className="w-full py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/35 text-xs font-extrabold cursor-pointer"
                  >
                    Voltar ao Painel do Presidente
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // If NOT owning a club yet, show the Club Market directly!
  if (!ownedClub) {
    return <div className="pb-6 animate-fade-in">{renderClubsMarket()}</div>;
  }

  // ===== PRESIDENT / OWNER MODE =====
  const divTable = sortLeagueTable(
    state.clubs.filter((c) => c.division === ownedClub.division)
  );
  const rank = divTable.findIndex((c) => c.id === ownedClub.id) + 1;
  const est = getClubWeeklyNetEstimate(ownedClub, state.players);
  const mySquad = state.players
    .filter((p) => p.clubId === ownedClub.id)
    .sort((a, b) => b.ovr - a.ovr);

  const marketTargets = state.players
    .filter(
      (p) =>
        p.clubId !== ownedClub.id &&
        p.injuredWeeks === 0 &&
        (posFilter === 'ALL' || p.position === posFilter)
    )
    .sort((a, b) => {
      // Show own agency clients at the top for awesome synergy!
      if (a.isClient !== b.isClient) return a.isClient ? -1 : 1;
      return b.ovr - a.ovr;
    })
    .slice(0, 20);

  const buyerCandidates = state.clubs.filter(
    (c) => c.id !== ownedClub.id && c.cash > 400_000
  );

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* President Hero Header */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500/20 via-[#152236] to-[#0e1624] border border-amber-500/40 p-4">
        <div className="flex items-center gap-3">
          <ClubBadge club={ownedClub} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
              <Crown className="w-3.5 h-3.5" />
              Presidente • Série {ownedClub.division === 1 ? 'A' : 'B'}
            </div>
            <h2 className="text-lg font-black text-white truncate">{ownedClub.name}</h2>
            <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {rank}º lugar ({ownedClub.table.points} pts) • Elenco OVR{' '}
              <strong className="text-emerald-300">{est.squadOvr}</strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-slate-800/80 text-center">
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Caixa Clube</div>
            <div className="text-xs font-black text-emerald-400 tabular-nums">
              {formatMoney(ownedClub.cash)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Fluxo / Sem</div>
            <div
              className={`text-xs font-black tabular-nums ${
                est.net >= 0 ? 'text-sky-300' : 'text-rose-400'
              }`}
            >
              {est.net >= 0 ? '+' : ''}
              {formatMoney(est.net)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Torcida</div>
            <div className="text-xs font-black text-amber-300 tabular-nums">
              {ownedClub.fanSatisfaction}%
            </div>
          </div>
        </div>
      </div>

      {/* President Sub-tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            { id: 'overview', label: 'Gestão & Obras' },
            { id: 'squad', label: `Elenco (${mySquad.length})` },
            { id: 'buy', label: 'Contratar' },
            { id: 'coach', label: 'Técnico' },
            { id: 'market_clubs', label: 'Bolsa Clubes' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPresidentSubTab(tab.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
              presidentSubTab === tab.id
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-[#101927] text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ===== SUBTAB: OVERVIEW & FACILITIES ===== */}
      {presidentSubTab === 'overview' && (
        <div className="space-y-3">
          {/* Cash Injection / Dividends */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Movimentação Financeira (Agência ↔ Clube)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={state.agent.cash < 250_000}
                onClick={() => onTransferFunds(250_000, 'inject')}
                className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowUpCircle className="w-4 h-4" />
                Aportar R$ 250k
              </button>
              <button
                disabled={ownedClub.cash < 250_000}
                onClick={() => onTransferFunds(250_000, 'withdraw')}
                className="py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowDownCircle className="w-4 h-4" />
                Retirar R$ 250k
              </button>
            </div>
          </div>

          {/* Facilities */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Infraestrutura do Clube
            </div>
            {(
              [
                {
                  key: 'stadium' as const,
                  label: 'Estádio & Arena',
                  desc: 'Aumenta receita de bilheteria em jogos em casa',
                  level: ownedClub.stadiumLevel,
                  icon: <Building className="w-4 h-4 text-amber-400" />,
                },
                {
                  key: 'training' as const,
                  label: 'Centro de Treinamento',
                  desc: 'Melhora desempenho em campo e evolução dos atletas',
                  level: ownedClub.trainingLevel,
                  icon: <Dumbbell className="w-4 h-4 text-emerald-400" />,
                },
                {
                  key: 'youth' as const,
                  label: 'Categorias de Base',
                  desc: 'Revela promessas de 17 anos com maior potencial',
                  level: ownedClub.youthLevel,
                  icon: <GraduationCap className="w-4 h-4 text-sky-400" />,
                },
              ]
            ).map((f) => {
              const cost = getFacilityUpgradeCost(f.level);
              return (
                <div
                  key={f.key}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                      {f.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white">
                        {f.label}{' '}
                        <span className="text-emerald-400">Nv.{f.level}/5</span>
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight">{f.desc}</div>
                    </div>
                  </div>
                  {f.level < 5 ? (
                    <button
                      disabled={ownedClub.cash < cost}
                      onClick={() => onUpgradeFacility(f.key)}
                      className="px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer disabled:cursor-not-allowed"
                    >
                      {formatMoney(cost)}
                    </button>
                  ) : (
                    <span className="text-[10px] font-black text-emerald-400 px-2 py-1 rounded bg-emerald-500/15">
                      MÁX
                    </span>
                  )}
                </div>
              );
            })}

            {/* Promote Youth button */}
            <button
              disabled={ownedClub.cash < 90_000}
              onClick={onPromoteYouth}
              className="w-full py-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 border border-sky-500/35 text-sky-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              Promover Joia da Base (R$ 90 mil do clube)
            </button>
          </div>

          {/* Sell Club option */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-300">Valor de Mercado do Clube</div>
              <div className="text-sm font-black text-amber-300 tabular-nums">
                {formatMoney(ownedClub.valuation)}
              </div>
            </div>
            <button
              onClick={() => onSellShares(ownedClub.id, 100)}
              className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
            >
              Vender Clube
            </button>
          </div>
        </div>
      )}

      {/* ===== SUBTAB: SQUAD ===== */}
      {presidentSubTab === 'squad' && (
        <div className="space-y-2.5">
          {mySquad.map((p: Player) => (
            <div
              key={p.id}
              className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center gap-3"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(
                  p.ovr
                )}`}
              >
                {p.ovr}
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
                  <span className="text-xs font-extrabold text-white truncate">
                    {p.name}
                  </span>
                  {p.isClient && (
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      AGENCIADO
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {p.age}a • POT {p.pot} • {formatMoney(p.monthlyWage)}/m • Val.{' '}
                  <strong className="text-amber-300">{formatMoney(p.marketValue)}</strong>
                </div>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                {!p.isClient && (
                  <button
                    onClick={() => onSignOwnClubPlayerAsClient(p.id)}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[10px] font-bold cursor-pointer"
                  >
                    Agenciar
                  </button>
                )}
                {mySquad.length > 11 && buyerCandidates.length > 0 && (
                  <button
                    onClick={() => {
                      const buyer =
                        buyerCandidates[Math.floor(Math.random() * buyerCandidates.length)];
                      onClubSellPlayer(p.id, buyer.id);
                    }}
                    className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-[10px] font-bold cursor-pointer"
                  >
                    Vender
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== SUBTAB: BUY PLAYERS FOR CLUB ===== */}
      {presidentSubTab === 'buy' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['ALL', 'GOL', 'ZAG', 'LAT', 'MEI', 'ATA'].map((pos) => (
              <button
                key={pos}
                onClick={() => setPosFilter(pos)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  posFilter === pos
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#101927] text-slate-400 border border-slate-800'
                }`}
              >
                {pos === 'ALL' ? 'Todos' : pos}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 px-1 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-emerald-400" />
            Atletas da sua própria agência aparecem primeiro com vantagem na negociação!
          </div>

          <div className="space-y-2.5">
            {marketTargets.map((p) => {
              const currClub = p.clubId
                ? state.clubs.find((c) => c.id === p.clubId) ?? null
                : null;
              return (
                <div
                  key={p.id}
                  className={`bg-[#101927] border rounded-2xl p-3 flex items-center gap-3 ${
                    p.isClient ? 'border-emerald-500/40' : 'border-slate-800'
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
                    <div className="flex items-center gap-1.5">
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
                      {p.isClient && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950">
                          SEU CLIENTE
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {currClub ? currClub.name : 'Livre'} • {p.age}a • Val.{' '}
                      <strong className="text-amber-300">{formatMoney(p.marketValue)}</strong>
                    </div>
                  </div>
                  <button
                    onClick={() => onClubBuyPlayer(p.id)}
                    className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    Negociar
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== SUBTAB: COACH ===== */}
      {presidentSubTab === 'coach' && (
        <div className="space-y-3">
          <div className="bg-[#101927] border border-emerald-500/35 rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1 mb-1">
              <UserCog className="w-3.5 h-3.5" />
              Técnico Atual
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-black text-white">{ownedClub.coach.name}</div>
                <div className="text-xs text-slate-400">
                  Estilo: <strong className="text-slate-200">{ownedClub.coach.style}</strong> •{' '}
                  {formatMoney(ownedClub.coach.monthlyWage)}/mês
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center font-black text-emerald-300 tabular-nums">
                {ownedClub.coach.rating}
              </div>
            </div>
          </div>

          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Técnicos Disponíveis no Mercado
          </div>

          <div className="space-y-2.5">
            {state.coachMarket.map((coach) => {
              const fee = coach.monthlyWage * 2;
              return (
                <div
                  key={coach.id}
                  className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(
                        coach.rating
                      )}`}
                    >
                      {coach.rating}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">
                        {coach.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {coach.style} • Salário {formatMoney(coach.monthlyWage)}/mês
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={ownedClub.cash < fee}
                    onClick={() => onHireCoach(coach.id)}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer disabled:cursor-not-allowed"
                  >
                    Contratar ({formatMoney(fee)})
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== SUBTAB: OTHER CLUBS MARKET ===== */}
      {presidentSubTab === 'market_clubs' && renderClubsMarket()}
    </div>
  );
};

