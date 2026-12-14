import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BadgeDollarSign,
  Baby,
  Building2,
  Car,
  Cigarette,
  Copy,
  Download,
  Eye,
  Factory,
  Flag,
  Flame,
  Gem,
  Gift,
  Handshake,
  Heart,
  HeartCrack,
  History,
  Home as HomeIcon,
  Landmark,
  Megaphone,
  Plane,
  Plus,
  RotateCcw,
  ShieldCheck,
  Shirt,
  Smartphone,
  Ticket,
  Trees,
  TrendingUp,
  Trophy,
  Upload,
  UserCheck,
  Wallet,
  Watch,
  Wine,
  Wrench,
} from 'lucide-react';
import {
  AgentSkills,
  AssetKind,
  BusinessSector,
  ChildSchoolTier,
  Division,
  GameState,
  OFFICE_CONFIG,
  WEEKS_PER_SEASON,
} from '../engine/types';
import { formatMoney, getLifestylePrestige, findAnyClub } from '../engine/format';
import { getClubRelationBadge } from '../engine/v16Systems';
import { ASSET_CATALOG, BANK_OFFERS, HARAS_TIERS } from '../engine/lifestyle';
import {
  BettingFixture,
  HORSE_RACE_CARD,
  getNextRoundFixturesForBetting,
} from '../engine/v3Systems';
import {
  AGENCY_BUYER_PROFILES,
  BETTING_CO_TIERS,
  getDefaultVices,
} from '../engine/v6Systems';
import {
  getHorseEffectivePower,
  getHorseLifecyclePhase,
  getOwnHorseBettingOdds,
  getReputationTierLabel,
  HORSE_BREED_PROFILES,
} from '../engine/v7Systems';
import {
  BUSINESS_SECTORS,
  F1_RIVAL_GRID,
  getRacingCarPower,
  RACING_CAR_CATALOG,
  RACING_TEAM_TIERS,
} from '../engine/v8Systems';
import { exportSaveJson, getLastSaveResult } from '../engine/storage';
import { CHILD_SCHOOLS } from '../engine/v10Systems';
import {
  getPlayerFriendship,
  PF_OFFICERS_CATALOG,
  PLAYER_GIFT_CATALOG,
  PlayerGiftId,
} from '../engine/v11Systems';
import { CHILD_AMBITION_META } from '../engine/v13ChildSystems';

interface EmpireTabProps {
  state: GameState;
  onUpgradeOffice: () => void;
  onUpgradeSkill: (skill: keyof AgentSkills) => void;
  onResetGame: () => void;
  onTakeLoan: (offerId: string, collateralPlayerId: string | null, autoDeduct: boolean) => void;
  onRepayLoanCash: (loanId: string, amount: number) => void;
  onSettleLoanWithPass: (loanId: string, playerId: string) => void;
  onSignAgencySponsor: (sponsorId: string) => void;
  onBuyAsset: (catalogId: string) => void;
  onSellAsset: (assetUid: string) => void;
  onBuyOrUpgradeHaras: () => void;
  onBuyHorse: (horseId: string) => void;
  onTrainHorse: (horseId: string) => void;
  onRaceHorse: (horseId: string, tier: 'regional' | 'nacional') => void;
  onSellHorse: (horseId: string) => void;
  onStartDating: (candidateId: string) => void;
  onDatePartner: (kind: 'dinner' | 'gift' | 'trip') => void;
  onProposeMarriage: () => void;
  onCheatPartner: () => void;
  onBreakupPartner: () => void;
  onPlaceFootballBet: (fixture: BettingFixture, pickChoice: 'home' | 'draw' | 'away', stake: number) => void;
  onBetHorseRace: (horseIdx: number, stake: number) => void;
  onOrderSabotage: (playerId: string) => void;
  onHostParty: (scale: 'resenha_casal' | 'balada' | 'festa_mansao') => void;
  onOpenOrUpgradeBettingCo: (customName?: string) => void;
  onSponsorPlayerWithBettingCo: (playerId: string) => void;
  onBuyLotteryTicket: () => void;
  onDrinkAlcohol: () => void;
  onSmokeCigarette: () => void;
  onUseDrugs: () => void;
  onGambleCompulsive: () => void;
  onTreatVice: (kind: 'alcohol' | 'smoking' | 'drugs' | 'gambling') => void;
  onHaveChild: () => void;
  onEnrollChildSchool: (childId: string, school: ChildSchoolTier) => void;
  onSpendTimeWithChild: (childId: string, kind: 'passeio' | 'mentoria' | 'clinica_filho') => void;
  onOpenChildChat: (childId: string) => void;
  onForceSave: () => void;
  onCoupleActivity: (kind: 'family_dinner' | 'therapy' | 'anniversary' | 'joint_business') => void;
  onExtendedCoupleActivity: (kind: 'yacht_trip' | 'vip_show' | 'renew_vows' | 'country_weekend') => void;
  onBribePfOfficer: (officerId: string) => void;
  onOpenBetPlayerChat: (playerId: string) => void;
  onGivePlayerGift: (playerId: string, giftId: PlayerGiftId) => void;
  onInvitePlayerToStaff: (playerId: string) => void;
  onInviteActivePartner: (playerId: string) => void;
  onOpenSaveSlots: () => void;
  onRunRandomSkillChallenge: () => void;
  onSucceedCompany: (mode: 'child' | 'sell_buyer', targetId: string) => void;
  onEnterOwnHorseRace: (horseId: string, betStake: number) => void;
  onOpenSideBusiness: (sector: BusinessSector, customName?: string) => void;
  onManageSideBusiness: (bizId: string) => void;
  onInvestSideBusiness: (bizId: string) => void;
  onCloseSideBusiness: (bizId: string) => void;
  onOpenOrUpgradeRacingTeam: (customName?: string) => void;
  onBuyRacingCar: (catalogId: string) => void;
  onUpgradeRacingCar: (carId: string, part: 'engine' | 'aero' | 'driverSkill') => void;
  onBetFormula1: (driverIdx: number, stake: number) => void;
  onRaceOwnF1Car: (carId: string, betStake: number) => void;
  onImportSaveText: (jsonText: string) => void;
  onToast: (msg: string) => void;
}

export const EmpireTab: React.FC<EmpireTabProps> = ({
  state,
  onUpgradeOffice,
  onUpgradeSkill,
  onResetGame,
  onTakeLoan,
  onRepayLoanCash,
  onSettleLoanWithPass,
  onSignAgencySponsor,
  onBuyAsset,
  onSellAsset,
  onBuyOrUpgradeHaras,
  onBuyHorse,
  onTrainHorse,
  onRaceHorse,
  onSellHorse,
  onStartDating,
  onDatePartner,
  onProposeMarriage,
  onCheatPartner,
  onBreakupPartner,
  onPlaceFootballBet,
  onBetHorseRace,
  onOrderSabotage,
  onHostParty,
  onOpenOrUpgradeBettingCo,
  onSponsorPlayerWithBettingCo,
  onBuyLotteryTicket,
  onDrinkAlcohol,
  onSmokeCigarette,
  onUseDrugs,
  onGambleCompulsive,
  onTreatVice,
  onHaveChild,
  onEnrollChildSchool,
  onSpendTimeWithChild,
  onOpenChildChat,
  onForceSave,
  onCoupleActivity,
  onExtendedCoupleActivity,
  onBribePfOfficer,
  onOpenBetPlayerChat,
  onGivePlayerGift,
  onInvitePlayerToStaff,
  onInviteActivePartner,
  onOpenSaveSlots,
  onRunRandomSkillChallenge,
  onSucceedCompany,
  onEnterOwnHorseRace,
  onOpenSideBusiness,
  onManageSideBusiness,
  onInvestSideBusiness,
  onCloseSideBusiness,
  onOpenOrUpgradeRacingTeam,
  onBuyRacingCar,
  onUpgradeRacingCar,
  onBetFormula1,
  onRaceOwnF1Car,
  onImportSaveText,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'agency' | 'businesses' | 'bank' | 'bets' | 'assets' | 'haras' | 'f1' | 'love'>('agency');
  const [assetFilter, setAssetFilter] = useState<AssetKind>('casa');
  const [bizNameInput, setBizNameInput] = useState('');
  const [f1TeamNameInput, setF1TeamNameInput] = useState('');
  const [betDiv, setBetDiv] = useState<Division>(1);
  const [betStake, setBetStake] = useState<number>(50_000);
  const [collateralByOffer, setCollateralByOffer] = useState<Record<string, string>>({});
  const [showImportBox, setShowImportBox] = useState(false);
  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmCheat, setConfirmCheat] = useState(false);
  const [betCoNameInput, setBetCoNameInput] = useState('');
  const [betPlayerSearch, setBetPlayerSearch] = useState('');
  const [showBuyers, setShowBuyers] = useState(false);
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  const { agent } = state;
  const vices = agent.vices ?? getDefaultVices();
  const children = agent.children ?? [];
  const hasAddiction =
    vices.alcoholAddicted ||
    vices.smokingAddicted ||
    Boolean(vices.drugsAddicted) ||
    Boolean(vices.gamblingAddicted);
  const bizRiskCount = (state.sideBusinesses ?? []).filter((b) => b.attention < 35 || b.health < 40).length;
  const clients = state.players.filter((p) => p.isClient);
  const office = OFFICE_CONFIG[agent.officeLevel];
  const nextOffice = OFFICE_CONFIG[agent.officeLevel + 1];
  const xpThreshold = agent.level * 120;
  const xpPct = Math.min(100, Math.round((agent.xp / xpThreshold) * 100));
  const lifestylePrestige = getLifestylePrestige(state);

  const handleCopySave = async () => {
    const data = exportSaveJson(state);
    try {
      await navigator.clipboard.writeText(data);
      onToast('Código do save copiado! Cole no seu outro aparelho para continuar.');
    } catch {
      onToast('Use "Baixar .JSON" para salvar o arquivo do seu progresso.');
    }
  };

  const handleDownloadSave = () => {
    const data = exportSaveJson(state);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imperio-da-bola-T${state.season}-S${state.week}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Arquivo de save baixado com sucesso!');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportSaveText(reader.result);
        setShowImportBox(false);
      }
    };
    reader.readAsText(file);
  };

  const skillMeta: {
    key: keyof AgentSkills;
    label: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    { key: 'negotiation', label: 'Negociação', desc: 'Mais margem e paciência na mesa', icon: <Handshake className="w-4 h-4 text-emerald-400" /> },
    { key: 'scouting', label: 'Olheiro', desc: 'Nv.5+ revela POT exato de primeira', icon: <Eye className="w-4 h-4 text-sky-400" /> },
    { key: 'influence', label: 'Influência', desc: 'Patrocínios, blefes e mídia', icon: <Megaphone className="w-4 h-4 text-amber-400" /> },
    { key: 'management', label: 'Gestão', desc: 'Reduz custos do escritório', icon: <ShieldCheck className="w-4 h-4 text-purple-400" /> },
  ];

  const agencyLogs = state.financeLogs.filter((l) => l.scope === 'agency').slice(0, 12);

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* Sub-tabs (2x4 mobile thumb grid) */}
      <div className="grid grid-cols-4 gap-1 bg-[#0e1623] p-1 rounded-2xl border border-slate-800/90">
        {(
          [
            { id: 'agency', label: 'Agência', badge: agent.skillPoints || undefined },
            { id: 'businesses', label: 'Empresas', badge: bizRiskCount || undefined },
            { id: 'bank', label: 'Banco', badge: state.loans.length || undefined },
            { id: 'bets', label: 'Apostas/F1', badge: state.activeBets.length || undefined },
            { id: 'assets', label: 'Luxo/Joias' },
            { id: 'haras', label: 'Haras' },
            { id: 'f1', label: 'Escuderia' },
            { id: 'love', label: 'Vida', badge: hasAddiction ? 1 : undefined },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`relative py-2 px-1 rounded-xl text-[10px] font-extrabold transition cursor-pointer ${
              subTab === t.id
                ? t.id === 'bets'
                  ? 'bg-purple-500 text-white shadow'
                  : t.id === 'f1'
                    ? 'bg-rose-600 text-white shadow'
                    : 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
            {'badge' in t && t.badge ? (
              <span className="absolute -top-1 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center">
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* ================= 1. AGÊNCIA, PATROCÍNIOS & SAVE ================= */}
      {subTab === 'agency' && (
        <div className="space-y-3.5">
          {/* Identity */}
          <div className="rounded-3xl bg-gradient-to-br from-[#142336] to-[#0d1624] border border-slate-800 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {agent.agencyName}
                </div>
                <h2 className="text-xl font-black text-white">{agent.name}</h2>
                <div className="text-xs text-slate-400 mt-0.5">
                  <strong className="text-slate-200">{agent.age} anos</strong> • Ger. {agent.generation ?? 1} • Nv.{agent.level} • Rep <strong className="text-amber-300">{agent.reputation}</strong> ({getReputationTierLabel(agent.reputation)})
                </div>
              </div>
              <div className="px-3 py-1.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-right">
                <div className="text-[10px] font-bold text-amber-300 uppercase">Caixa</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {formatMoney(agent.cash)}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex justify-between text-[10px] font-semibold text-slate-400 mb-1">
                <span>Experiência</span>
                <span className="tabular-nums">{agent.xp} / {xpThreshold} XP</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-slate-800/80 text-center">
              <div>
                <div className="text-sm font-black text-white tabular-nums">{agent.dealsClosed}</div>
                <div className="text-[10px] text-slate-400">Negócios</div>
              </div>
              <div>
                <div className="text-sm font-black text-emerald-400 tabular-nums">{formatMoney(agent.totalCommissions)}</div>
                <div className="text-[10px] text-slate-400">Comissões</div>
              </div>
              <div>
                <div className="text-sm font-black text-amber-400 tabular-nums flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  {agent.trophiesAsOwner}
                </div>
                <div className="text-[10px] text-slate-400">Títulos</div>
              </div>
            </div>
          </div>

          {/* Equipe da Agência (Ex-Jogadores Ajudantes) & Clubes Patrocinados */}
          {((agent.staff && agent.staff.length > 0) || state.clubSponsorships.length > 0) && (
            <div className="bg-[#101927] border border-emerald-500/30 rounded-2xl p-4 space-y-3">
              {agent.staff && agent.staff.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    🤝 Sócios, Embaixadores & Ajudantes ({agent.staff.length})
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Agem com autonomia: trazem aportes financeiros, indicam executivos e abrem negociações com seus ex-clubes!
                  </p>
                  {agent.staff.map((st) => {
                    const tierLabel =
                      st.fameTier === 'lenda'
                        ? '👑 Lenda Mundial (Aportes R$ 5M–10M)'
                        : st.fameTier === 'estrela'
                          ? '⭐ Estrela (Aportes R$ 1,2M–3,2M)'
                          : '🛡️ Veterano (Aportes R$ 280k–750k)';
                    return (
                      <div key={st.id} className="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-extrabold text-white flex items-center gap-1.5 flex-wrap">
                            <span>{st.name}</span>
                            {st.formerClubName && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                                Ex-{st.formerClubName}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-emerald-300">{st.role} • {st.bonusText}</div>
                          <div className="text-[9px] text-amber-300/90 mt-0.5">{tierLabel}</div>
                        </div>
                        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">{formatMoney(st.weeklySalary)}/s</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {state.clubSponsorships.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    💼 Clubes Patrocinados pela {agent.agencyName} ({state.clubSponsorships.length}/3)
                  </h3>
                  {state.clubSponsorships.map((sp) => (
                    <div key={sp.id} className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                      <div>
                        <div className="font-extrabold text-white">{sp.clubName}</div>
                        <div className="text-[10px] text-amber-300">+14 Paciência em negociações • {sp.seasonsRemaining} temp.</div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-400">+{sp.repPerSeason} Rep</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SUA CASA DE APOSTAS PRÓPRIA (PATROCINAR & ALICIAR ATLETAS) */}
          {(() => {
            const betCo = state.bettingCompany;
            const nextTier = BETTING_CO_TIERS[(betCo?.level ?? 0) + 1];
            const currTier = betCo?.owned ? BETTING_CO_TIERS[betCo.level] : null;
            const sponsoredPlayers = (betCo?.sponsoredPlayerIds ?? [])
              .map((id) => state.players.find((p) => p.id === id && !p.retired))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));
            const q = betPlayerSearch.trim().toLowerCase();
            const searchCandidates = state.players
              .filter(
                (p) =>
                  !p.retired &&
                  !betCo?.sponsoredPlayerIds.includes(p.id) &&
                  (q.length > 0 ? p.name.toLowerCase().includes(q) : p.ovr >= 82)
              )
              .sort((a, b) => b.ovr - a.ovr)
              .slice(0, 6);

            return (
              <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <BadgeDollarSign className="w-4 h-4" />
                    {betCo?.owned ? `Sua Bet: ${betCo.name} (Nv.${betCo.level}/3)` : 'Abrir Sua Casa de Apostas'}
                  </h3>
                  {betCo?.owned && (
                    <span className="text-[11px] font-black text-emerald-400 tabular-nums">
                      +{formatMoney(betCo.weeklyProfit)}/sem
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {betCo?.owned
                    ? `Patrocinados ativos: ${sponsoredPlayers.length}/${currTier?.maxSponsored ?? 4}. Converse com qualquer jogador patrocinado (como Cristiano Ronaldo ou Messi), aumente a amizade com presentes e convide-o para se aposentar e trabalhar ao seu lado na empresa!`
                    : 'Abra sua própria plataforma de apostas esportivas para lucrar toda semana, patrocinar estrelas mundiais, conversar direto com elas e convidá-las para trabalhar na sua empresa!'}
                </p>

                {!betCo?.owned && (
                  <input
                    type="text"
                    maxLength={22}
                    value={betCoNameInput}
                    onChange={(e) => setBetCoNameInput(e.target.value)}
                    placeholder={`Nome da marca (ex.: ${agent.agencyName.split(' ')[0]}Bet)`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                )}

                {nextTier && (
                  <button
                    disabled={agent.cash < nextTier.cost || agent.reputation < nextTier.minRep}
                    onClick={() => onOpenOrUpgradeBettingCo(betCoNameInput || undefined)}
                    className="w-full py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>
                      {agent.reputation < nextTier.minRep
                        ? `Requer Rep ${nextTier.minRep} • ${nextTier.name}`
                        : betCo?.owned
                          ? `Expandir: ${nextTier.name}`
                          : `Fundar: ${nextTier.name}`}
                    </span>
                    <span className="tabular-nums">{formatMoney(nextTier.cost)}</span>
                  </button>
                )}

                {/* Atletas JÁ Patrocinados pela Sua Bet -> Chat, Presentes & Convite p/ Trabalhar Comigo! */}
                {betCo?.owned && sponsoredPlayers.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-800 space-y-2">
                    <div className="text-[10px] font-black uppercase text-emerald-300">
                      ⭐ Embaixadores da {betCo.name} ({sponsoredPlayers.length}) — Converse, Presenteie e Convide!
                    </div>
                    {sponsoredPlayers.map((p) => {
                      const friend = getPlayerFriendship(p, true);
                      const gifted = (state.giftedPlayerIdsThisWeek ?? []).includes(p.id);
                      const nowAbsWeek = (state.season - 1) * WEEKS_PER_SEASON + state.week;
                      const chatCooldownLeft =
                        p.lastChatAbsWeek !== undefined
                          ? Math.max(0, 3 - (nowAbsWeek - p.lastChatAbsWeek))
                          : 0;
                      return (
                        <div key={p.id} className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white truncate">
                                {p.name} <span className="text-amber-300">OVR {p.ovr}</span>
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {p.age} anos • {p.position} • Amizade <strong className="text-pink-300">{friend}%</strong>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={chatCooldownLeft > 0}
                              onClick={() => onOpenBetPlayerChat(p.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-400 text-white text-[10px] font-black shrink-0 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {chatCooldownLeft > 0 ? `⏳ ${chatCooldownLeft} sem.` : '💬 Conversar'}
                            </button>
                          </div>

                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-pink-500 to-emerald-400 transition-all"
                              style={{ width: `${friend}%` }}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-1">
                            {PLAYER_GIFT_CATALOG.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                disabled={gifted || agent.cash < g.cost}
                                onClick={() => onGivePlayerGift(p.id, g.id)}
                                className="py-1 px-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 disabled:opacity-35 border border-slate-700 text-[9px] font-bold text-amber-200 cursor-pointer truncate"
                                title={g.desc}
                              >
                                {g.id === 'camarote_resenha'
                                  ? '🥂 25k (+14)'
                                  : g.id === 'relogio_suico'
                                    ? '⌚ 55k (+22)'
                                    : '🏎️ 180k (+38)'}
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(agent.agencyResigned) || Boolean(p.isActiveCompanyPartner)}
                              onClick={() => onInviteActivePartner(p.id)}
                              className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 disabled:opacity-45 text-white text-[10px] font-black cursor-pointer"
                            >
                              {p.isActiveCompanyPartner
                                ? '🌟 Já é Sócio-Atleta Ativo na Sua Empresa ✓'
                                : `🌟 Convidar p/ Sócio-Atleta (Mesmo Jogando! • Amizade ${friend}%)`}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(agent.agencyResigned)}
                              onClick={() => onInvitePlayerToStaff(p.id)}
                              className="w-full py-1.5 px-2.5 rounded-lg bg-purple-600/85 hover:bg-purple-500 disabled:opacity-40 text-white text-[10px] font-black cursor-pointer"
                            >
                              🤝 Convidar p/ Aposentar e Trabalhar ao Meu Lado (Amizade {friend}%)
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Buscar & Patrocinar QUALQUER jogador do mundo (CR7, Messi, etc.) */}
                {betCo?.owned && (
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Patrocinar qualquer craque pela {betCo.name} (R$ 30k • libera Chat & Amizade):
                    </div>
                    <input
                      type="text"
                      value={betPlayerSearch}
                      onChange={(e) => setBetPlayerSearch(e.target.value)}
                      placeholder="Buscar jogador (ex.: Cristiano Ronaldo, Messi, Neymar, Gabigol)..."
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] text-white focus:outline-none focus:border-amber-400"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      {searchCandidates.map((p) => (
                        <button
                          key={p.id}
                          disabled={
                            agent.cash < 30_000 ||
                            sponsoredPlayers.length >= (currTier?.maxSponsored ?? 4)
                          }
                          onClick={() => onSponsorPlayerWithBettingCo(p.id)}
                          className="text-left px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-amber-500/15 disabled:opacity-35 border border-slate-800 cursor-pointer"
                        >
                          <div className="text-[11px] font-bold text-white truncate">{p.name}</div>
                          <div className="text-[10px] text-amber-300 font-bold">
                            OVR {p.ovr} • {p.age}a • 30k
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Parcerias & Patrocínios da Agência */}
          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Handshake className="w-4 h-4" />
                Parcerias & Patrocínios da Agência
              </h3>
              <span className="text-[10px] text-slate-400">{state.agencySponsors.length}/6 ativos</span>
            </div>

            {state.agencySponsors.length > 0 && (
              <div className="space-y-1.5">
                {state.agencySponsors.map((sp) => (
                  <div
                    key={sp.id}
                    className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-extrabold text-white">{sp.brand}</div>
                      <div className="text-[10px] text-emerald-300">{sp.sector} • {sp.weeksRemaining} sem restantes</div>
                    </div>
                    <div className="font-black text-emerald-400 tabular-nums">
                      +{formatMoney(sp.weeklyIncome)}/sem
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {state.sponsorOffers.map((sp) => {
                const repOk = agent.reputation >= sp.minReputation;
                const luxOk = lifestylePrestige >= sp.minLifestylePrestige;
                const canSign = repOk && luxOk && state.agencySponsors.length < 6;
                return (
                  <div
                    key={sp.id}
                    className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">{sp.brand}</div>
                      <div className="text-[10px] text-emerald-400 font-bold tabular-nums">
                        +{formatMoney(sp.upfrontBonus)} luvas • +{formatMoney(sp.weeklyIncome)}/sem
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Req: <span className={repOk ? 'text-emerald-400' : 'text-rose-400'}>Rep {sp.minReputation}</span> •{' '}
                        <span className={luxOk ? 'text-emerald-400' : 'text-rose-400'}>Luxo {sp.minLifestylePrestige}</span>
                      </div>
                    </div>
                    <button
                      disabled={!canSign}
                      onClick={() => onSignAgencySponsor(sp.id)}
                      className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Fechar
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RPG Skills */}
          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-sky-400" />
                Atributos RPG
              </h3>
              {agent.skillPoints > 0 && (
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/35">
                  +{agent.skillPoints} pt(s)
                </span>
              )}
            </div>
            <div className="space-y-2">
              {skillMeta.map((s) => {
                const val = agent.skills[s.key];
                return (
                  <div key={s.key} className="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">{s.icon}</div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          {s.label} <span className="text-emerald-400 font-black">Nv.{val}/15</span>
                        </div>
                        <div className="text-[10px] text-slate-400">{s.desc}</div>
                      </div>
                    </div>
                    <button
                      disabled={agent.skillPoints <= 0 || val >= 15}
                      onClick={() => onUpgradeSkill(s.key)}
                      className="w-8 h-8 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={Boolean(state.randomTrainingDoneThisWeek) || agent.cash < 22_000}
              onClick={onRunRandomSkillChallenge}
              className="w-full mt-3 py-2.5 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-400/40 text-sky-200 text-xs font-black flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
            >
              <span>
                {state.randomTrainingDoneThisWeek
                  ? '⚡ Imersão Executiva da semana concluída ✓'
                  : '⚡ Imersão / Desafio Aleatório (+1 ou +2 Atributos RPG!)'}
              </span>
              <span className="tabular-nums">R$ 22k</span>
            </button>
          </div>

          {/* Office */}
          <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-1.5">
              <Building2 className="w-4 h-4 text-emerald-400" />
              Escritório (Nv.{agent.officeLevel}/10)
            </h3>
            <div className="text-sm font-extrabold text-white">{office.name}</div>
            <div className="flex flex-wrap gap-1.5 mt-2 text-[11px] text-slate-300">
              <span className="bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg">Até <strong>{office.maxClients}</strong> atletas</span>
              <span className="bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg"><strong>{office.scoutsPerWeek}</strong> olheiros/sem</span>
              <span className="bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg">{formatMoney(office.weeklyCost)}/sem</span>
            </div>
            {nextOffice && (
              <button
                disabled={agent.cash < office.upgradeCost}
                onClick={onUpgradeOffice}
                className="w-full mt-3 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Evoluir: {nextOffice.name}</span>
                <span className="font-black tabular-nums">{formatMoney(office.upgradeCost)}</span>
              </button>
            )}
          </div>

          {/* EXPORT / IMPORT SAVE + V14 MULTI-SLOT SAVE MANAGER */}
          <div className="bg-[#101927] border border-sky-500/30 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                Saves & Slots ({(state.saveSlotId ?? 'slot_1').replace('slot_', 'Slot ')})
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenSaveSlots}
                  className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[10px] font-black cursor-pointer"
                >
                  📂 5 Slots
                </button>
                <button
                  type="button"
                  onClick={onForceSave}
                  className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-black cursor-pointer"
                >
                  💾 Salvar
                </button>
              </div>
            </div>
            {(() => {
              const sv = getLastSaveResult();
              const kb = sv.bytes > 0 ? Math.round(sv.bytes / 1024) : 0;
              return (
                <div
                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-xl border ${
                    sv.ok
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {sv.ok
                    ? `✓ Save Blindado Ativo (${sv.mode === 'indexeddb+local' ? 'IndexedDB + Local' : sv.mode.toUpperCase()}${kb > 0 ? ` • ${kb} KB` : ''}) — Temp. ${state.season}, Sem ${state.week} (Idade ${agent.age}a)`
                    : `⚠️ Aviso no save local (${sv.error ?? 'espaço'}) — clique em Baixar para backup!`}
                </div>
              );
            })()}
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Seu progresso agora salva em armazenamento duplo de alta capacidade (IndexedDB + Local) sem limite de temporadas. Leve entre celular e PC copiando ou baixando o `.json`.
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={handleCopySave}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-emerald-400" />
                Copiar
              </button>
              <button
                onClick={handleDownloadSave}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                Baixar
              </button>
              <button
                onClick={() => setShowImportBox((v) => !v)}
                className="py-2 px-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/35 text-sky-300 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Importar
              </button>
            </div>

            {showImportBox && (
              <div className="space-y-2 pt-2 border-t border-slate-800 animate-fade-in">
                <textarea
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Cole aqui o código JSON do save exportado..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-[11px] text-slate-200 font-mono focus:outline-none focus:border-sky-400"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onImportSaveText(importText);
                      setImportText('');
                      setShowImportBox(false);
                    }}
                    className="flex-1 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    Carregar Código
                  </button>
                  <label className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer">
                    Abrir .JSON
                    <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* V16: Relações & Inimizades com Clubes */}
          {(() => {
            const entries = Object.entries(state.clubRelations ?? {})
              .filter(([, score]) => score !== 0)
              .sort((a, b) => a[1] - b[1]);
            if (entries.length === 0) return null;
            return (
              <div className="bg-[#101927] border border-rose-500/30 rounded-2xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  ⚔️ Relações & Inimizades com Clubes ({entries.length})
                </h3>
                <p className="text-[10px] text-slate-400">
                  Inimizades derrubam drasticamente a paciência nas negociações com o clube. Use entrevistas diplomáticas para reparar relações!
                </p>
                <div className="space-y-1.5">
                  {entries.map(([cid, score]) => {
                    const c = findAnyClub(state, cid);
                    const badge = getClubRelationBadge(score);
                    const reason = state.clubRelationReasons?.[cid];
                    return (
                      <div key={cid} className="bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-white truncate">{c?.name ?? cid}</span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border shrink-0 ${badge.colorClass}`}>
                            {badge.label}
                          </span>
                        </div>
                        {reason && <div className="text-[10px] text-slate-400 leading-snug">{reason}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Rival Agencies Meter */}
          {state.rivalAgencies.length > 0 && (
            <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                ⚔️ Agências Rivais & Tensão nos Bastidores
              </h3>
              <p className="text-[10px] text-slate-400">
                Aliciar atletas de rivais nos elencos sobe a rivalidade — acima de 45%, eles contra-atacam!
              </p>
              <div className="space-y-1.5">
                {state.rivalAgencies.map((r) => (
                  <div key={r.id} className="bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-bold text-slate-200">{r.name}</span>
                      <span
                        className={`font-black tabular-nums ${
                          r.rivalry >= 45 ? 'text-rose-400' : r.rivalry >= 25 ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        Riv. {r.rivalry}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          r.rivalry >= 45 ? 'bg-rose-500' : r.rivalry >= 25 ? 'bg-amber-400' : 'bg-slate-600'
                        }`}
                        style={{ width: `${r.rivalry}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUCESSÃO, APOSENTADORIA & VENDA DA EMPRESA */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                Sucessão & Venda da Empresa
              </h3>
              <span className="text-[10px] font-bold text-slate-400">
                Ger. {agent.generation ?? 1}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Quando quiser se aposentar, passe a empresa para um <strong>filho maior de 18 anos</strong> ou <strong>venda o controle</strong> para outro empresário e continue jogando na pele do novo dono!
            </p>

            {/* Eligible adult children */}
            {children.filter((c) => c.age >= 18).length > 0 && (
              <div className="space-y-1.5">
                {children
                  .filter((c) => c.age >= 18)
                  .map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/35 rounded-xl px-3 py-2"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-white">{c.name} ({c.age}a)</div>
                        <div className="text-[10px] text-emerald-300">Herdeiro pronto • Talento {c.talent}/10</div>
                      </div>
                      <button
                        onClick={() => onSucceedCompany('child', c.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer"
                      >
                        Passar Comando
                      </button>
                    </div>
                  ))}
              </div>
            )}

            <button
              onClick={() => setShowBuyers((v) => !v)}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              {showBuyers ? 'Ocultar Compradores da Empresa' : 'Aposentar / Vender Empresa a Outro Empresário'}
            </button>

            {showBuyers && (
              <div className="space-y-2 pt-1 animate-fade-in">
                {AGENCY_BUYER_PROFILES.map((buyer) => (
                  <div
                    key={buyer.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-white">
                          {buyer.name} ({buyer.age} anos)
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{buyer.bio}</div>
                      </div>
                      <span className="text-[10px] font-black text-emerald-400 shrink-0 tabular-nums">
                        +{formatMoney(buyer.cashInjection)}
                      </span>
                    </div>
                    {confirmSellId === buyer.id ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onSucceedCompany('sell_buyer', buyer.id);
                            setConfirmSellId(null);
                            setShowBuyers(false);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
                        >
                          Confirmar e Jogar como {buyer.name.split(' ')[0]}
                        </button>
                        <button
                          onClick={() => setConfirmSellId(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold cursor-pointer"
                        >
                          Voltar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmSellId(buyer.id)}
                        className="w-full py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-[11px] font-extrabold cursor-pointer"
                      >
                        Vender para {buyer.name} e Assumir Carreira Dele
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* HISTÓRICO DE GERAÇÕES DA EMPRESA */}
          {state.agencyHistory && state.agencyHistory.length > 0 && (
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-4 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <History className="w-4 h-4 text-amber-400" />
                Histórico da {agent.agencyName} ({state.agencyHistory.length} {state.agencyHistory.length === 1 ? 'era' : 'eras'})
              </h3>
              <div className="space-y-2">
                {state.agencyHistory.map((h) => (
                  <div
                    key={`${h.generation}-${h.ownerName}`}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-white">
                        {h.generation}ª Ger. • {h.ownerName}
                      </span>
                      <span className="text-[10px] font-bold text-amber-300 tabular-nums">
                        {h.startSeason}–{h.endSeason ?? 'Atual'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{h.outcome}</div>
                    {h.endSeason && (
                      <div className="text-[10px] text-slate-500 mt-1 tabular-nums">
                        {h.dealsClosed} negócios fechados • {h.trophies} título(s)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Milestones + Reset */}
          {agent.milestones.length > 0 && (
            <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                Marcos da Carreira
              </h3>
              <div className="space-y-1.5">
                {agent.milestones.slice(0, 6).map((m, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded shrink-0">
                      {m.season}•S{m.week}
                    </span>
                    <span className="text-slate-300">{m.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-1 flex justify-center">
            {confirmReset ? (
              <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 rounded-2xl px-4 py-2">
                <span className="text-xs text-rose-200 font-semibold">Apagar save?</span>
                <button onClick={onResetGame} className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">Sim</button>
                <button onClick={() => setConfirmReset(false)} className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer">Não</button>
              </div>
            ) : (
              <button onClick={() => setConfirmReset(true)} className="text-xs text-slate-500 hover:text-rose-400 flex items-center gap-1.5 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar Carreira
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================= 1B. EMPRESAS DE OUTROS RAMOS (V8!) ================= */}
      {subTab === 'businesses' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl bg-[#101927] border border-emerald-500/35 p-4 space-y-1.5">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Factory className="w-4 h-4" />
              Holding Empresarial ({(state.sideBusinesses ?? []).length}/4 empresas)
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Abra empresas fora do futebol (<strong>Tecnologia, Energia/Luz, Água, Alimentos, Construção, Moda</strong>) para gerar renda extra! Mas atenção: se você <strong>não der atenção toda semana</strong> nem investir quando precisar, ela dá prejuízo e <strong>pode falir</strong>!
            </p>
          </div>

          {/* Owned Side Businesses */}
          {(state.sideBusinesses ?? []).length > 0 && (
            <div className="space-y-2.5">
              {(state.sideBusinesses ?? []).map((biz) => {
                const cfg = BUSINESS_SECTORS.find((s) => s.sector === biz.sector);
                const upgradeCost = cfg
                  ? Math.round((cfg.startupCost * (0.65 + biz.level * 0.45)) / 10_000) * 10_000
                  : 200_000;
                const estPerf = Math.min(1.25, Math.max(0.28, 0.35 + (biz.attention / 100) * 0.78 + (biz.health / 100) * 0.15));
                const estNet = Math.round(biz.weeklyRevenue * estPerf) - biz.weeklyCost;
                const atRisk = biz.attention < 35 || biz.health < 40 || biz.weeksInLoss >= 2;

                return (
                  <div
                    key={biz.id}
                    className={`bg-[#101927] border rounded-2xl p-3.5 space-y-2.5 ${
                      atRisk ? 'border-rose-500/60' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-white truncate">{biz.name}</span>
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                            Nv.{biz.level}/5
                          </span>
                          {atRisk && (
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-600 text-white">
                              RISCO FALÊNCIA
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {cfg?.label} • Investido: {formatMoney(biz.totalInvested)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[9px] text-slate-400 uppercase">Fluxo Est.</div>
                        <div className={`text-xs font-black tabular-nums ${estNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {estNet >= 0 ? '+' : ''}{formatMoney(estNet)}/s
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-[10px]">
                      <div>
                        <div className="flex justify-between font-bold mb-1">
                          <span className="text-slate-400">Atenção</span>
                          <span className={biz.attention < 35 ? 'text-rose-400' : 'text-sky-300'}>{biz.attention}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${biz.attention < 35 ? 'bg-rose-500' : 'bg-sky-400'}`}
                            style={{ width: `${biz.attention}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-bold mb-1">
                          <span className="text-slate-400">Saúde Financ.</span>
                          <span className={biz.health < 40 ? 'text-rose-400' : 'text-emerald-400'}>{biz.health}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${biz.health < 40 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                            style={{ width: `${biz.health}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={biz.managedThisWeek}
                        onClick={() => onManageSideBusiness(biz.id)}
                        className="py-2 px-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-black cursor-pointer"
                      >
                        {biz.managedThisWeek ? 'Gerida esta sem ✓' : 'Dar Atenção (Grátis)'}
                      </button>
                      <button
                        disabled={biz.level >= 5 || agent.cash < upgradeCost}
                        onClick={() => onInvestSideBusiness(biz.id)}
                        className="py-2 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        {biz.level >= 5 ? 'Porte Máximo' : `Expandir (${formatMoney(upgradeCost)})`}
                      </button>
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={() => onCloseSideBusiness(biz.id)}
                        className="text-[10px] text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        Vender / Encerrar empresa
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Open New Sector Business */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Abrir Nova Empresa
            </div>
            <input
              type="text"
              maxLength={26}
              value={bizNameInput}
              onChange={(e) => setBizNameInput(e.target.value)}
              placeholder="Nome personalizado da empresa (opcional)"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
            <div className="space-y-2">
              {BUSINESS_SECTORS.map((sec) => (
                <div key={sec.sector} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white">{sec.label}</div>
                    <div className="text-[10px] text-slate-400 leading-snug">{sec.desc}</div>
                    <div className="text-[10px] text-emerald-400 font-bold mt-0.5 tabular-nums">
                      Base: +{formatMoney(sec.baseRevenue - sec.baseCost)}/sem • Desgaste -{sec.attentionDecay}% atenção/s
                    </div>
                  </div>
                  <button
                    disabled={(state.sideBusinesses ?? []).length >= 4 || agent.cash < sec.startupCost}
                    onClick={() => {
                      onOpenSideBusiness(sec.sector, bizNameInput || undefined);
                      setBizNameInput('');
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-black shrink-0 tabular-nums cursor-pointer"
                  >
                    {formatMoney(sec.startupCost)}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 1C. ESCUDERIA DE FÓRMULA 1 & CARROS DE CORRIDA (V8!) ================= */}
      {subTab === 'f1' && (() => {
        const team = state.racingTeam;
        const nextTier = RACING_TEAM_TIERS[(team?.level ?? 0) + 1];
        const currTier = team?.owned ? RACING_TEAM_TIERS[team.level] : null;
        return (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-[#101927] border border-rose-500/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" />
                    Automobilismo & Fórmula 1
                  </div>
                  <div className="text-lg font-black text-white mt-0.5">
                    {team?.owned ? team.name : 'Abra Sua Própria Escuderia'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {team?.owned
                      ? `Nível ${team.level}/3 • Garagem: ${team.cars.length}/${currTier?.maxCars ?? 2} • Patrocínio +${formatMoney(team.weeklySponsor - team.weeklyUpkeep)}/sem líq.`
                      : 'Compre uma Escuderia, adquira monopostos, escolha pneus/pit stop ao vivo e dispute o Campeonato de F1!'}
                  </div>
                  {team?.owned && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-black">
                      <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300">
                        🏆 {team.seasonPoints ?? 0} pts na Temporada
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                        {team.winsThisSeason ?? 0}V • {team.podiumsThisSeason ?? 0} Pódios
                      </span>
                      {team.lastGpSummary && (
                        <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300">
                          Último: {team.lastGpSummary}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!team?.owned && (
                <input
                  type="text"
                  maxLength={24}
                  value={f1TeamNameInput}
                  onChange={(e) => setF1TeamNameInput(e.target.value)}
                  placeholder={`Nome da escuderia (ex.: ${agent.agencyName.split(' ')[0]} Racing F1)`}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              )}

              {nextTier && (
                <button
                  disabled={agent.cash < nextTier.cost}
                  onClick={() => onOpenOrUpgradeRacingTeam(f1TeamNameInput || undefined)}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-xs flex items-center justify-between cursor-pointer"
                >
                  <span>{team?.owned ? `Evoluir: ${nextTier.name}` : `Fundar: ${nextTier.name}`}</span>
                  <span className="tabular-nums">{formatMoney(nextTier.cost)}</span>
                </button>
              )}
            </div>

            {/* Garage: Owned Racing Cars */}
            {team?.owned && team.cars.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 px-1">
                  Garagem da {team.name} ({team.cars.length}/{currTier?.maxCars ?? 2})
                </h3>
                {team.cars.map((car) => {
                  const upCost = car.tier === 'F1' ? 160_000 : car.tier === 'F2' ? 90_000 : 45_000;
                  const raceFee = car.tier === 'F1' ? 140_000 : car.tier === 'F2' ? 75_000 : 35_000;
                  return (
                    <div key={car.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-600 text-white">{car.tier}</span>
                            <span className="text-sm font-black text-white">{car.name}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {car.wins} vitórias • {car.podiums} pódios em {car.races} GPs
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-black text-amber-300 tabular-nums">Força {getRacingCarPower(car)}</div>
                          <div className="text-[10px] text-slate-400 tabular-nums">{formatMoney(car.value)}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-[10px] text-center">
                        <div className="bg-slate-900 rounded-lg py-1.5 px-2">
                          <div className="text-slate-400">Motor</div>
                          <div className="font-black text-emerald-400 tabular-nums">{car.engine}</div>
                        </div>
                        <div className="bg-slate-900 rounded-lg py-1.5 px-2">
                          <div className="text-slate-400">Aero</div>
                          <div className="font-black text-sky-300 tabular-nums">{car.aero}</div>
                        </div>
                        <div className="bg-slate-900 rounded-lg py-1.5 px-2">
                          <div className="text-slate-400">Piloto</div>
                          <div className="font-black text-amber-300 tabular-nums">{car.driverSkill}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { part: 'engine', label: 'Motor' },
                            { part: 'aero', label: 'Aero' },
                            { part: 'driverSkill', label: 'Piloto' },
                          ] as const
                        ).map((u) => (
                          <button
                            key={u.part}
                            disabled={car.upgradedThisWeek || agent.cash < upCost || car[u.part] >= 99}
                            onClick={() => onUpgradeRacingCar(car.id, u.part)}
                            className="py-1.5 px-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-[10px] font-bold text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Wrench className="w-3 h-3 text-amber-400" />
                            +{u.label} ({formatMoney(upCost)})
                          </button>
                        ))}
                      </div>

                      <button
                        disabled={team.racedThisWeek || state.f1BetDoneThisWeek || agent.cash < raceFee}
                        onClick={() => onRaceOwnF1Car(car.id, 0)}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer"
                      >
                        {team.racedThisWeek || state.f1BetDoneThisWeek
                          ? 'Grande Prêmio da semana já disputado ✓'
                          : `🚦 Largar no GP Interativo F1 (${formatMoney(raceFee)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Buy Racing Cars Catalog */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                Concessionária de Carros de Corrida
              </h3>
              {RACING_CAR_CATALOG.map((c) => {
                const locked = !team?.owned || team.level < c.minTeamLevel;
                return (
                  <div key={c.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-600 text-white">{c.tier}</span>
                        <span className="text-xs font-extrabold text-white truncate">{c.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        Motor {c.engine} • Aero {c.aero} • Piloto {c.driverSkill} • Req. Escuderia Nv.{c.minTeamLevel}
                      </div>
                    </div>
                    <button
                      disabled={locked || (team?.cars.length ?? 0) >= (currTier?.maxCars ?? 0) || agent.cash < c.price}
                      onClick={() => onBuyRacingCar(c.id)}
                      className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer"
                    >
                      {formatMoney(c.price)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ================= 2. BANCO & EMPRÉSTIMOS ================= */}
      {subTab === 'bank' && (
        <div className="space-y-3.5">
          <div className="rounded-3xl bg-gradient-to-br from-sky-500/15 via-[#131e2e] to-[#0e1726] border border-sky-500/30 p-4">
            <div className="flex items-center gap-2 text-sky-300 text-xs font-black uppercase tracking-wider mb-1">
              <Landmark className="w-4 h-4" />
              Banco do Empresário & Crédito Esportivo
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Pegue empréstimos para investir em promessas, comprar clube ou Haras! Pague em parcelas com <strong>juros semanais</strong> ou dê o <strong>passe de um atleta</strong> como garantia / quitação!
            </p>
          </div>

          {/* Active Loans */}
          {state.loans.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300 px-1">
                Dívidas Ativas ({state.loans.length}/2)
              </h3>
              {state.loans.map((loan) => {
                const collateralPlayer = loan.collateralPlayerId
                  ? state.players.find((p) => p.id === loan.collateralPlayerId)
                  : null;
                return (
                  <div key={loan.id} className="bg-[#101927] border border-rose-500/35 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-white">{loan.bankName}</div>
                        <div className="text-[11px] text-slate-400">
                          Juros: <strong className="text-amber-300">{(loan.weeklyInterestRate * 100).toFixed(1)}%/sem</strong> • {loan.weeksRemaining} sem restantes
                        </div>
                        {collateralPlayer && (
                          <div className="text-[10px] font-bold text-sky-300 mt-0.5">
                            Garantia: passe de {collateralPlayer.name} (desconta automático na venda!)
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 uppercase">Saldo Devedor</div>
                        <div className="text-base font-black text-rose-400 tabular-nums">
                          {formatMoney(loan.remainingBalance)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={agent.cash < Math.min(100_000, loan.remainingBalance)}
                        onClick={() => onRepayLoanCash(loan.id, 100_000)}
                        className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 text-[11px] font-bold cursor-pointer"
                      >
                        Amortizar R$ 100k
                      </button>
                      <button
                        disabled={agent.cash < loan.remainingBalance}
                        onClick={() => onRepayLoanCash(loan.id, loan.remainingBalance)}
                        className="py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        Quitar Tudo (Caixa)
                      </button>
                    </div>

                    {/* Pay off using player pass share! */}
                    {clients.length > 0 && (
                      <div className="pt-2 border-t border-slate-800">
                        <div className="text-[10px] font-bold uppercase text-amber-300 mb-1.5">
                          Ou quitar cedendo percentual do passe de um atleta:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {clients.map((c) => {
                            const shareVal = Math.round((c.marketValue * 0.24) / 10_000) * 10_000;
                            return (
                              <button
                                key={c.id}
                                onClick={() => onSettleLoanWithPass(loan.id, c.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-[10px] font-bold cursor-pointer"
                              >
                                {c.name.split(' ')[0]} ({formatMoney(shareVal)})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Available Bank Lines */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
              Linhas de Crédito Disponíveis
            </h3>
            {BANK_OFFERS.map((offer) => {
              const selectedCollateral = collateralByOffer[offer.id] || '';
              const effectiveRate = selectedCollateral
                ? offer.weeklyInterestRate * 0.72
                : offer.weeklyInterestRate;
              const unlocked = agent.reputation >= offer.minRep && state.loans.length < 2;

              return (
                <div key={offer.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-white">{offer.bankName}</div>
                      <div className="text-[11px] text-slate-400">{offer.desc}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-black text-emerald-400 tabular-nums">
                        {formatMoney(offer.principal)}
                      </div>
                      <div className="text-[10px] text-amber-300 font-bold">
                        {(effectiveRate * 100).toFixed(2)}%/sem • {offer.totalWeeks}s
                      </div>
                    </div>
                  </div>

                  {clients.length > 0 && (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Garantia em Passe (reduz juros em -28% e quita na venda):
                      </label>
                      <select
                        value={selectedCollateral}
                        onChange={(e) =>
                          setCollateralByOffer((prev) => ({ ...prev, [offer.id]: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none"
                      >
                        <option value="">Sem garantia (somente juros semanais)</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            Garantia: {c.name} (Passe {formatMoney(c.marketValue)})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    disabled={!unlocked}
                    onClick={() =>
                      onTakeLoan(offer.id, selectedCollateral || null, Boolean(selectedCollateral))
                    }
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs cursor-pointer disabled:cursor-not-allowed"
                  >
                    {agent.reputation < offer.minRep
                      ? `Requer Reputação ${offer.minRep}`
                      : state.loans.length >= 2
                        ? 'Limite de 2 empréstimos ativos'
                        : `Pegar Empréstimo (${formatMoney(offer.principal)})`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Agency Finance Statement */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-400" />
              Extrato Recente
            </h3>
            <div className="space-y-1.5">
              {agencyLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0">
                  <span className="text-slate-300 truncate pr-2">{log.label}</span>
                  <span className={`font-bold tabular-nums shrink-0 ${log.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {log.amount >= 0 ? '+' : ''}{formatMoney(log.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 2B. CASA DE APOSTAS (FUTEBOL + CAVALOS + CORRUPÇÃO) ================= */}
      {subTab === 'bets' && (() => {
        const fixtures = getNextRoundFixturesForBetting(state, betDiv);
        const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
        const corrRisk = agent.corruptionRisk ?? 0;

        return (
          <div className="space-y-3.5">
            {/* LOTERIA MEGA DA BOLA — PRÊMIO DE R$ 10 MILHÕES */}
            <div className="rounded-2xl bg-[#101927] border-2 border-amber-500/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                  <Ticket className="w-4 h-4" />
                  Mega da Bola — Bilhete da Sorte
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                  PRÊMIO R$ 10M
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Tente a sorte semanal com um bilhete de <strong>R$ 1.500</strong>: Quadra paga R$ 15 mil, Quina R$ 220 mil e a Sena paga <strong>R$ 10 MILHÕES</strong> na hora — pode mudar sua vida já na 1ª temporada!
              </p>
              <button
                disabled={state.lotteryPlayedThisWeek || agent.cash < 1_500}
                onClick={onBuyLotteryTicket}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs cursor-pointer disabled:cursor-not-allowed"
              >
                {state.lotteryPlayedThisWeek
                  ? 'Bilhete desta semana já sorteado — volte semana que vem'
                  : 'Comprar Bilhete Mega da Bola (R$ 1.500)'}
              </button>
            </div>

            <div className="rounded-2xl bg-[#101927] border border-purple-500/40 p-4">
              <div className="text-xs font-black uppercase tracking-wider text-purple-300">
                ImpérioBet — Apostas Esportivas & Hipódromo
              </div>
              <p className="text-[11px] text-slate-300 mt-1">
                Aposte nos jogos reais da próxima rodada do Brasileirão, no páreo ao vivo de cavalos — ou arrisque no submundo!
              </p>

              {/* Stake Selector */}
              <div className="grid grid-cols-4 gap-1.5 mt-3">
                {[10_000, 50_000, 150_000, 500_000].map((val) => (
                  <button
                    key={val}
                    onClick={() => setBetStake(val)}
                    className={`py-1.5 rounded-xl text-[11px] font-black tabular-nums cursor-pointer ${
                      betStake === val
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-900/90 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {formatMoney(val)}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Football Bets */}
            {state.activeBets.length > 0 && (
              <div className="bg-[#101927] border border-purple-500/35 rounded-2xl p-3 space-y-1.5">
                <div className="text-[10px] font-black uppercase text-purple-300">
                  Bilhetes Ativos ({state.activeBets.length}/4) — Pagos ao Avançar Semana
                </div>
                {state.activeBets.map((b) => {
                  const h = clubMap.get(b.homeId);
                  const a = clubMap.get(b.awayId);
                  return (
                    <div key={b.id} className="flex items-center justify-between text-xs bg-slate-900/80 rounded-xl px-2.5 py-1.5">
                      <span className="text-slate-200 font-semibold">
                        {h?.shortName} x {a?.shortName} ({b.pick === 'home' ? h?.shortName : b.pick === 'away' ? a?.shortName : 'Empate'})
                      </span>
                      <span className="text-emerald-400 font-black tabular-nums">
                        {b.odds}x → {formatMoney(Math.round(b.stake * b.odds))}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Football Betting */}
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-white">⚽ Jogos da Próxima Rodada</span>
                <div className="flex gap-1">
                  {([1, 2, 3, 4] as Division[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setBetDiv(d)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
                        betDiv === d ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {d === 1 ? 'A' : d === 2 ? 'B' : d === 3 ? 'C' : 'D'}
                    </button>
                  ))}
                </div>
              </div>

              {fixtures.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-4">
                  Sem rodada do Brasileirão na próxima semana (janela de transferências). Avance para abrir as odds!
                </div>
              ) : (
                <div className="space-y-2">
                  {fixtures.map((fx, i) => {
                    const h = clubMap.get(fx.homeId);
                    const a = clubMap.get(fx.awayId);
                    return (
                      <div key={i} className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{h?.name}</span>
                          <span className="text-slate-500 text-[10px]">vs</span>
                          <span>{a?.name}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            disabled={agent.cash < betStake}
                            onClick={() => onPlaceFootballBet(fx, 'home', betStake)}
                            className="py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/25 disabled:opacity-35 text-[11px] font-bold text-emerald-300 tabular-nums cursor-pointer"
                          >
                            {h?.shortName} {fx.homeOdds}x
                          </button>
                          <button
                            disabled={agent.cash < betStake}
                            onClick={() => onPlaceFootballBet(fx, 'draw', betStake)}
                            className="py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/25 disabled:opacity-35 text-[11px] font-bold text-amber-300 tabular-nums cursor-pointer"
                          >
                            Empate {fx.drawOdds}x
                          </button>
                          <button
                            disabled={agent.cash < betStake}
                            onClick={() => onPlaceFootballBet(fx, 'away', betStake)}
                            className="py-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/25 disabled:opacity-35 text-[11px] font-bold text-sky-300 tabular-nums cursor-pointer"
                          >
                            {a?.shortName} {fx.awayOdds}x
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* V8: APOSTAS NA FÓRMULA 1 (GP DA SEMANA + SEU CARRO DA ESCUDERIA!) */}
            <div className="bg-[#101927] border border-rose-500/40 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <Flag className="w-3.5 h-3.5" />
                  Fórmula 1 — Grande Prêmio da Semana
                </span>
                {state.f1BetDoneThisWeek && (
                  <span className="text-[10px] text-slate-400">GP encerrado ✓</span>
                )}
              </div>

              {state.racingTeam?.owned && state.racingTeam.cars.length > 0 && (
                <div className="space-y-1.5 pb-2 border-b border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-emerald-400">
                    Correr & Apostar no carro da sua {state.racingTeam.name}:
                  </div>
                  {state.racingTeam.cars.map((car) => {
                    const fee = car.tier === 'F1' ? 85_000 : car.tier === 'F2' ? 45_000 : 20_000;
                    return (
                      <div key={car.id} className="flex items-center justify-between gap-2 bg-slate-900 rounded-xl p-2.5 border border-emerald-500/30">
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white truncate">{car.name}</div>
                          <div className="text-[10px] text-slate-400">Força {getRacingCarPower(car)} • Prêmio GP + Aposta</div>
                        </div>
                        <button
                          disabled={state.f1BetDoneThisWeek || state.racingTeam.racedThisWeek || agent.cash < fee + betStake}
                          onClick={() => onRaceOwnF1Car(car.id, betStake)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-black shrink-0 cursor-pointer"
                        >
                          Correr + {formatMoney(betStake)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {F1_RIVAL_GRID.map((drv, idx) => (
                  <button
                    key={drv.name}
                    disabled={state.f1BetDoneThisWeek || agent.cash < betStake}
                    onClick={() => onBetFormula1(idx, betStake)}
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-rose-500/15 disabled:opacity-35 border border-slate-800 text-left cursor-pointer"
                  >
                    <div className="text-xs font-extrabold text-white truncate">{drv.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{drv.team}</div>
                    <div className="text-[11px] font-black text-rose-400 tabular-nums mt-0.5">
                      Odd {drv.odds}x → {formatMoney(Math.round(betStake * drv.odds))}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* CORRER & APOSTAR COM SEU CAVALO DO HARAS (RETORNO DO INVESTIMENTO + APOSTA!) */}
            <div className="bg-[#101927] border-2 border-emerald-500/40 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                  Grande Páreo Oficial — Correr com Seu Cavalo
                </span>
                {state.horseBetDoneThisWeek && (
                  <span className="text-[10px] text-slate-400">Disputado esta sem ✓</span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Treine um cavalo no Haras e escale ele no Páreo Oficial! Se vencer, você fatura a <strong>Premiação da Pista</strong> (retorno real do investimento de R$ 1M+) <strong>E</strong> ainda ganha o prêmio se apostar nele!
              </p>

              {state.horses.length === 0 ? (
                <div className="text-[11px] text-slate-400 bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                  Compre um Haras e um cavalo (na sub-aba <strong>Haras</strong>) para colocá-lo para correr e apostar nele aqui!
                </div>
              ) : (
                <div className="space-y-2">
                  {state.horses.map((h) => {
                    const phase = getHorseLifecyclePhase(h);
                    const info = getOwnHorseBettingOdds(h);
                    const totalWithBet = info.entryFee + betStake;
                    return (
                      <div key={h.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-black text-white truncate">{h.name}</span>
                              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${phase.badgeColor}`}>
                                {phase.label}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {h.breed} • {h.age}/{h.maxAge}a • Força <strong className="text-emerald-400">{getHorseEffectivePower(h)}</strong>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[10px] font-black text-amber-300 tabular-nums">
                              Odd {info.odds}x
                            </div>
                            <div className="text-[10px] text-emerald-400 font-bold tabular-nums">
                              Prêmio: {formatMoney(info.winPrize)}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            disabled={state.horseBetDoneThisWeek || h.racedThisWeek || agent.cash < info.entryFee}
                            onClick={() => onEnterOwnHorseRace(h.id, 0)}
                            className="py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 text-[10px] font-extrabold cursor-pointer disabled:cursor-not-allowed"
                          >
                            Só Correr ({formatMoney(info.entryFee)})
                          </button>
                          <button
                            disabled={state.horseBetDoneThisWeek || h.racedThisWeek || agent.cash < totalWithBet}
                            onClick={() => onEnterOwnHorseRace(h.id, betStake)}
                            className="py-2 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-black cursor-pointer disabled:cursor-not-allowed"
                          >
                            Correr + Apostar {formatMoney(betStake)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Horse Race Betting */}
            <div className="bg-[#101927] border border-amber-500/30 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-300">Páreo Geral do Hipódromo (Aposta Simples)</span>
                {state.horseBetDoneThisWeek && (
                  <span className="text-[10px] text-slate-400">Já apostou esta semana</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {HORSE_RACE_CARD.map((h, idx) => (
                  <button
                    key={h.name}
                    disabled={state.horseBetDoneThisWeek || agent.cash < betStake}
                    onClick={() => onBetHorseRace(idx, betStake)}
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-500/15 disabled:opacity-35 border border-slate-800 text-left cursor-pointer"
                  >
                    <div className="text-xs font-extrabold text-white truncate">{h.name}</div>
                    <div className="text-[11px] font-black text-amber-300 tabular-nums mt-0.5">
                      Odd {h.odds}x → {formatMoney(Math.round(betStake * h.odds))}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Clandestine Submundo: Corrupção / Corpo Mole */}
            <div className="bg-[#101927] border border-rose-500/35 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-rose-400">
                  🕶️ Submundo — Manipulação ("Corpo Mole")
                </span>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${corrRisk >= 45 ? 'bg-rose-600 text-white' : 'bg-slate-800 text-amber-300'}`}>
                  Risco PF: {corrRisk}%
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Combine com um atleta seu para fazer <strong>corpo mole</strong> e prejudicar o próprio time na próxima partida em troca de dinheiro sujo. Se o risco passar de 45%, a <strong>Polícia Federal</strong> pode bater na sua porta — a menos que você <strong>suborne policiais federais</strong> abaixo!
              </p>

              {(agent.pfProtectionWeeks ?? 0) > 0 && (
                <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-xl px-3 py-2 text-[11px] font-bold text-emerald-200">
                  🛡️ Blindagem PF Ativa por <strong>{agent.pfProtectionWeeks} sem</strong> —{' '}
                  {agent.pfBribedOfficerName ?? 'Contato na PF'} está acobertando suas fraudes!
                </div>
              )}

              {clients.filter((c) => c.clubId && !c.isInEurope).length === 0 ? (
                <div className="text-[11px] text-slate-500">Nenhum atleta agenciado atuando no Brasil agora.</div>
              ) : (
                <div className="space-y-1.5">
                  {clients
                    .filter((c) => c.clubId && !c.isInEurope)
                    .map((c) => {
                      const bribe = Math.max(180_000, Math.round((c.marketValue * 0.14) / 20_000) * 20_000);
                      return (
                        <div key={c.id} className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{c.name}</div>
                            <div className="text-[10px] text-slate-400">{c.personality}</div>
                          </div>
                          <button
                            disabled={Boolean(c.sabotageNextMatch)}
                            onClick={() => onOrderSabotage(c.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-black shrink-0 cursor-pointer"
                          >
                            {c.sabotageNextMatch ? 'Combinado ✓' : `+${formatMoney(bribe)}`}
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* V11: SUBORNAR POLICIAIS FEDERAIS */}
              <div className="pt-2.5 border-t border-rose-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-amber-300">
                    🚔 Subornar Polícia Federal (Contornar Investigações)
                  </span>
                  {state.pfBribedThisWeek && (
                    <span className="text-[9px] font-bold text-slate-400">Usado nesta semana</span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Pague contatos internos da PF para derrubar o risco de operação, arquivar grampos e ganhar semanas de blindagem para continuar manipulando sem ser pego. (Cuidado: existe risco de o policial recusar!)
                </p>
                <div className="space-y-1.5">
                  {PF_OFFICERS_CATALOG.map((off) => (
                    <div
                      key={off.id}
                      className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {off.rank} {off.name}
                        </div>
                        <div className="text-[10px] text-slate-400 leading-snug">
                          {off.specialty}
                        </div>
                        <div className="text-[10px] text-emerald-300 font-bold mt-0.5">
                          -{off.riskReduction}% Risco PF • 🛡️ {off.shieldWeeks} sem • {off.trapRiskLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(state.pfBribedThisWeek) || agent.cash < off.cost}
                        onClick={() => onBribePfOfficer(off.id)}
                        className="px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[10px] font-black shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {formatMoney(off.cost)}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= 3. BENS (CASAS, CARROS, TERRENOS, CELULARES) ================= */}
      {subTab === 'assets' && (
        <div className="space-y-3.5">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Patrimônio</div>
              <div className="text-xs font-black text-amber-300 mt-0.5 tabular-nums">
                {formatMoney(state.assets.reduce((s, a) => s + a.currentValue, 0))}
              </div>
            </div>
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Renda Aluguel</div>
              <div className="text-xs font-black text-emerald-400 mt-0.5 tabular-nums">
                +{formatMoney(state.assets.reduce((s, a) => s + a.weeklyRent, 0))}/s
              </div>
            </div>
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3 text-center">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Luxo</div>
              <div className="text-xs font-black text-sky-300 mt-0.5 tabular-nums">
                ★ {lifestylePrestige}
              </div>
            </div>
          </div>

          {/* Owned Assets */}
          {state.assets.length > 0 && (
            <div className="bg-[#101927] border border-emerald-500/30 rounded-2xl p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">
                Seus Bens ({state.assets.length})
              </div>
              {state.assets.map((a) => (
                <div key={a.uid} className="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-xl p-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">{a.name}</div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      Valor atual: <strong className="text-amber-300">{formatMoney(a.currentValue)}</strong>
                      {a.weeklyRent > 0 && <span className="text-emerald-400"> • +{formatMoney(a.weeklyRent)}/s</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => onSellAsset(a.uid)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Vender
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Shop Filter (Casas, Carros, Terrenos, Celulares, Joias, Relógios, Roupas) */}
          <div className="flex flex-wrap gap-1 bg-[#0e1623] p-1 rounded-2xl border border-slate-800">
            {(
              [
                { id: 'casa', label: 'Casas', icon: <HomeIcon className="w-3.5 h-3.5" /> },
                { id: 'carro', label: 'Carros', icon: <Car className="w-3.5 h-3.5" /> },
                { id: 'terreno', label: 'Terrenos', icon: <Trees className="w-3.5 h-3.5" /> },
                { id: 'celular', label: 'Celulares', icon: <Smartphone className="w-3.5 h-3.5" /> },
                { id: 'joia', label: 'Joias', icon: <Gem className="w-3.5 h-3.5" /> },
                { id: 'relogio', label: 'Relógios', icon: <Watch className="w-3.5 h-3.5" /> },
                { id: 'roupa', label: 'Roupas', icon: <Shirt className="w-3.5 h-3.5" /> },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setAssetFilter(f.id)}
                className={`flex-1 min-w-[23%] py-2 px-1.5 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  assetFilter === f.id ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                {f.icon}
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {ASSET_CATALOG.filter((a) => a.kind === assetFilter).map((item) => (
              <div key={item.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white">{item.name}</div>
                  <div className="text-[11px] text-slate-400">{item.subtitle}</div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">+{item.prestigeBonus} Luxo</span>
                    {item.weeklyRent > 0 && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        Aluguel +{formatMoney(item.weeklyRent)}/s
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                      Manut. {formatMoney(item.weeklyUpkeep)}/s
                    </span>
                  </div>
                </div>
                <button
                  disabled={agent.cash < item.price}
                  onClick={() => onBuyAsset(item.id)}
                  className="px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-black shrink-0 tabular-nums cursor-pointer disabled:cursor-not-allowed"
                >
                  {formatMoney(item.price)}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 4. HARAS & CAVALOS ================= */}
      {subTab === 'haras' && (
        <div className="space-y-3.5">
          {/* Haras Header */}
          <div className="rounded-3xl bg-gradient-to-br from-emerald-500/15 via-[#13202d] to-[#0e1726] border border-emerald-500/35 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                  🐎 Haras & Criação de Campeões
                </div>
                <div className="text-lg font-black text-white mt-0.5">
                  {state.haras.owned ? state.haras.name : 'Você ainda não possui um Haras'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {state.haras.owned
                    ? `Nível ${state.haras.level}/3 • Baias: ${state.horses.length}/${state.haras.maxHorses} • Custo ${formatMoney(state.haras.weeklyUpkeep)}/sem`
                    : 'Compre seu Haras para abrigar cavalos, treinar toda semana e disputar prêmios milionários!'}
                </div>
              </div>
            </div>

            {HARAS_TIERS[state.haras.level + 1] && (
              <button
                disabled={agent.cash < HARAS_TIERS[state.haras.level + 1].cost}
                onClick={onBuyOrUpgradeHaras}
                className="w-full mt-3 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs flex items-center justify-between cursor-pointer disabled:cursor-not-allowed"
              >
                <span>
                  {state.haras.owned ? 'Evoluir para ' : 'Comprar '}
                  {HARAS_TIERS[state.haras.level + 1].name}
                </span>
                <span className="tabular-nums">{formatMoney(HARAS_TIERS[state.haras.level + 1].cost)}</span>
              </button>
            )}
          </div>

          {/* Owned Horses */}
          {state.horses.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 px-1">
                Seus Cavalos ({state.horses.length}/{state.haras.maxHorses})
              </h3>
              {state.horses.map((h) => {
                const phase = getHorseLifecyclePhase(h);
                const effPow = getHorseEffectivePower(h);
                return (
                <div key={h.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-white">{h.name}</span>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${phase.badgeColor}`}>
                          {phase.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {h.breed} • {h.age}/{h.maxAge} anos • Auge: {h.peakStartAge}–{h.peakEndAge}a ({h.peakYears} anos)
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {h.wins} vitórias em {h.races} provas • Força pista: <strong className="text-emerald-400">{effPow}</strong>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-black text-amber-300 tabular-nums">{formatMoney(h.value)}</div>
                      <div className="text-[10px] text-sky-300 font-bold">POT {h.potential}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-slate-900 rounded-xl px-2.5 py-1.5 flex justify-between">
                      <span className="text-slate-400">Velocidade</span>
                      <strong className="text-emerald-400 tabular-nums">{h.speed}</strong>
                    </div>
                    <div className="bg-slate-900 rounded-xl px-2.5 py-1.5 flex justify-between">
                      <span className="text-slate-400">Resistência</span>
                      <strong className="text-sky-300 tabular-nums">{h.stamina}</strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      disabled={h.trainedThisWeek || agent.cash < 8_000}
                      onClick={() => onTrainHorse(h.id)}
                      className="py-2 px-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 border border-emerald-500/35 text-emerald-300 text-[10px] font-black cursor-pointer"
                    >
                      {h.trainedThisWeek ? 'Treinado ✓' : 'Treinar (8k)'}
                    </button>
                    <button
                      disabled={h.racedThisWeek || agent.cash < 12_000}
                      onClick={() => onRaceHorse(h.id, 'regional')}
                      className="py-2 px-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 border border-sky-500/35 text-sky-300 text-[10px] font-black cursor-pointer"
                    >
                      Regional (12k)
                    </button>
                    <button
                      disabled={h.racedThisWeek || agent.cash < 45_000}
                      onClick={() => onRaceHorse(h.id, 'nacional')}
                      className="py-2 px-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-amber-300 text-[10px] font-black cursor-pointer"
                    >
                      GP Nac. (45k)
                    </button>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={() => onSellHorse(h.id)}
                      className="text-[10px] text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      Vender cavalo ({formatMoney(Math.round(h.value * 0.95))})
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          {/* Horse Market */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
              Leilão de Cavalos por Raça (Auge Curto = Mais Forte & Caro)
            </h3>
            {state.horseMarket.map((h) => {
              const prof = HORSE_BREED_PROFILES[h.breed];
              return (
                <div key={h.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-white truncate">{h.name}</span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                        Auge {h.peakYears}a • Vida {h.maxAge}a
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">{h.breed} • {h.age} anos • Auge {h.peakStartAge}–{h.peakEndAge}a</div>
                    <div className="text-[10px] text-emerald-400 font-bold mt-0.5 tabular-nums">
                      Vel {h.speed} • Res {h.stamina} • POT {h.potential}
                    </div>
                    {prof && <div className="text-[9px] text-slate-500 mt-0.5 leading-tight">{prof.desc}</div>}
                  </div>
                  <button
                    disabled={!state.haras.owned || state.horses.length >= state.haras.maxHorses || agent.cash < h.value}
                    onClick={() => onBuyHorse(h.id)}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer disabled:cursor-not-allowed"
                  >
                    {formatMoney(h.value)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 5. VIDA PESSOAL (VÍCIOS, FAMÍLIA, RELACIONAMENTO & FESTAS) ================= */}
      {subTab === 'love' && (
        <div className="space-y-3.5">
          {/* SAÚDE & VÍCIOS DO EMPRESÁRIO (ÁLCOOL & CIGARRO + RISCO DE FALÊNCIA!) */}
          <div
            className={`bg-[#101927] border rounded-2xl p-4 space-y-3 ${
              hasAddiction ? 'border-rose-500/60' : 'border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                Saúde, Rotina & Vícios ({agent.age} anos)
              </div>
              {hasAddiction && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-600 text-white">
                  VÍCIO ATIVO
                </span>
              )}
            </div>

            {/* Health & Stress bars */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[10px] font-bold mb-1">
                  <span className="text-emerald-400">Saúde</span>
                  <span className="text-white tabular-nums">{vices.health}%</span>
                </div>
                <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${vices.health < 40 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    style={{ width: `${vices.health}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-bold mb-1">
                  <span className="text-amber-300">Estresse</span>
                  <span className="text-white tabular-nums">{vices.stress}%</span>
                </div>
                <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${vices.stress >= 70 ? 'bg-rose-500' : 'bg-amber-400'}`}
                    style={{ width: `${vices.stress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Addiction risk meters */}
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-400">Risco Álcool</span>
                  <span className={vices.alcoholAddicted ? 'text-rose-400 font-black' : 'text-amber-300'}>
                    {vices.alcoholAddicted ? 'VICIADO' : `${vices.alcoholRisk}%`}
                  </span>
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">Consumos: {vices.drinkCount}x</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-400">Risco Cigarro</span>
                  <span className={vices.smokingAddicted ? 'text-rose-400 font-black' : 'text-amber-300'}>
                    {vices.smokingAddicted ? 'VICIADO' : `${vices.smokingRisk}%`}
                  </span>
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">Consumos: {vices.smokeCount}x</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-400">Risco Drogas</span>
                  <span className={vices.drugsAddicted ? 'text-rose-400 font-black' : 'text-purple-300'}>
                    {vices.drugsAddicted ? 'VICIADO' : `${vices.drugsRisk ?? 0}%`}
                  </span>
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">Consumos: {vices.drugsCount ?? 0}x</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-400">Compulsão Jogos</span>
                  <span className={vices.gamblingAddicted ? 'text-rose-400 font-black' : 'text-sky-300'}>
                    {vices.gamblingAddicted ? 'VICIADO' : `${vices.gamblingRisk ?? 0}%`}
                  </span>
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">Noites: {vices.gamblingCount ?? 0}x</div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Álcool, cigarro, drogas ou mesas clandestinas aliviam a pressão no curto prazo, mas elevam o risco de <strong>dependência severa</strong> — drenando fortunas toda semana até levar você à <strong>falência</strong>!
            </p>

            {/* Vices actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={agent.cash < 1_200}
                onClick={onDrinkAlcohol}
                className="py-2.5 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wine className="w-4 h-4 text-amber-400" />
                Beber (R$ 1,2k)
              </button>
              <button
                disabled={agent.cash < 350}
                onClick={onSmokeCigarette}
                className="py-2.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 border border-slate-700 text-slate-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Cigarette className="w-4 h-4 text-slate-300" />
                Fumar (R$ 350)
              </button>
              <button
                disabled={agent.cash < 4_500}
                onClick={onUseDrugs}
                className="py-2.5 px-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 disabled:opacity-35 border border-purple-500/40 text-purple-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-purple-400" />
                Drogas (R$ 4,5k)
              </button>
              <button
                disabled={agent.cash < 18_000}
                onClick={onGambleCompulsive}
                className="py-2.5 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-35 border border-rose-500/35 text-rose-200 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flame className="w-4 h-4 text-rose-400" />
                Cassino VIP (18k)
              </button>
            </div>

            {/* Rehab buttons when addicted */}
            {hasAddiction && (
              <div className="pt-2 border-t border-rose-500/30 space-y-1.5">
                <div className="text-[10px] font-black uppercase text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Tratamento Médico / Clínica de Reabilitação (evite a falência!)
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {vices.alcoholAddicted && (
                    <button
                      disabled={agent.cash < 240_000}
                      onClick={() => onTreatVice('alcohol')}
                      className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer"
                    >
                      Internação p/ Álcool — R$ 240 mil (68% cura)
                    </button>
                  )}
                  {vices.smokingAddicted && (
                    <button
                      disabled={agent.cash < 110_000}
                      onClick={() => onTreatVice('smoking')}
                      className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer"
                    >
                      Tratamento p/ Tabagismo — R$ 110 mil (75% cura)
                    </button>
                  )}
                  {vices.drugsAddicted && (
                    <button
                      disabled={agent.cash < 480_000}
                      onClick={() => onTreatVice('drugs')}
                      className="w-full py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer"
                    >
                      Clínica Intensiva p/ Drogas — R$ 480 mil (56% cura)
                    </button>
                  )}
                  {vices.gamblingAddicted && (
                    <button
                      disabled={agent.cash < 320_000}
                      onClick={() => onTreatVice('gambling')}
                      className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer"
                    >
                      Terapia p/ Compulsão de Jogos — R$ 320 mil (65% cura)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* FAMÍLIA & CRIAÇÃO DOS FILHOS (ESCOLA, ATENÇÃO, MENTORIA & HERDEIROS) */}
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Baby className="w-4 h-4" />
                Filhos, Educação & Criação ({children.length}/4)
              </div>
              <span className="text-[10px] text-slate-400">Dê atenção ou perca seu herdeiro!</span>
            </div>

            {children.length > 0 ? (
              <div className="space-y-2.5">
                {children.map((ch) => {
                  const st = ch.status ?? 'saudavel';
                  const att = ch.attention ?? 65;
                  const upb = ch.upbringing ?? 58;
                  const sch = ch.school ?? 'nenhuma';
                  const isDead = st === 'falecido';
                  const rehabCost = 420_000 + (ch.rehabCount ?? 0) * 180_000;

                  return (
                    <div
                      key={ch.id}
                      className={`border rounded-2xl p-3 space-y-2 text-xs ${
                        isDead
                          ? 'bg-slate-950 border-slate-800 opacity-70'
                          : st === 'viciado'
                            ? 'bg-rose-950/35 border-rose-500/50'
                            : st === 'rebelde'
                              ? 'bg-amber-950/20 border-amber-500/40'
                              : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-white">{ch.name}</span>
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                                isDead
                                  ? 'bg-slate-800 text-slate-400'
                                  : st === 'viciado'
                                    ? 'bg-rose-600 text-white'
                                    : st === 'rebelde'
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {isDead
                                ? '🖤 Falecido'
                                : st === 'viciado'
                                  ? '🚨 Viciado'
                                  : st === 'rebelde'
                                    ? '⚠️ Rebelde'
                                    : '✅ Saudável'}
                            </span>
                            {ch.helpsAgency && !isDead && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                                💼 Ajuda na Agência
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {ch.age} {ch.age === 1 ? 'ano' : 'anos'} • Talento {ch.talent}/10 • {CHILD_SCHOOLS[sch].label}
                          </div>
                        </div>
                        {!isDead && ch.age >= 18 && (
                          <button
                            onClick={() => onSucceedCompany('child', ch.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black shrink-0 cursor-pointer"
                          >
                            Passar Empresa
                          </button>
                        )}
                      </div>

                      {!isDead && (
                        <>
                          {/* V13: Vocação, Vínculo e Vontade de Assumir a Empresa */}
                          {(() => {
                            const amb = CHILD_AMBITION_META[ch.ambition ?? 'indeciso'];
                            const wants = ch.wantsToInherit ?? true;
                            const bondVal = ch.bond ?? att;
                            return (
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold">
                                  {amb.emoji} {amb.label}
                                </span>
                                <span className="px-2 py-0.5 rounded-lg bg-pink-500/15 border border-pink-400/30 text-pink-200 font-bold">
                                  ❤️ Vínculo {bondVal}%
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-lg border font-black ${
                                    wants
                                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                      : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                                  }`}
                                >
                                  {wants ? '✅ Aceita Herdar' : '⚠️ Não Quer Assumir a Empresa'}
                                </span>
                              </div>
                            );
                          })()}

                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div>
                              <div className="flex justify-between mb-0.5 font-bold">
                                <span className="text-sky-300">Atenção Paterna</span>
                                <span className={att < 30 ? 'text-rose-400' : 'text-white'}>{att}%</span>
                              </div>
                              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${att < 30 ? 'bg-rose-500' : 'bg-sky-400'}`}
                                  style={{ width: `${att}%` }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between mb-0.5 font-bold">
                                <span className="text-emerald-300">Criação / Caráter</span>
                                <span className="text-white">{upb}%</span>
                              </div>
                              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${upb < 40 ? 'bg-amber-500' : 'bg-emerald-400'}`}
                                  style={{ width: `${upb}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Matrícula Escolar (4..21 anos) */}
                          {ch.age >= 4 && ch.age <= 21 && (
                            <div className="grid grid-cols-3 gap-1">
                              {(['publica', 'particular', 'internacional'] as ChildSchoolTier[]).map((tier) => (
                                <button
                                  key={tier}
                                  type="button"
                                  disabled={sch === tier}
                                  onClick={() => onEnrollChildSchool(ch.id, tier)}
                                  className={`py-1 px-1.5 rounded-lg text-[9px] font-black border cursor-pointer disabled:cursor-default ${
                                    sch === tier
                                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                                      : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                                  }`}
                                >
                                  {tier === 'publica'
                                    ? 'Pública (0)'
                                    : tier === 'particular'
                                      ? 'Particular (4,5k/s)'
                                      : 'Internac. (16k/s)'}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Ações de cuidado / mentoria / chat profundo com filho */}
                          <button
                            type="button"
                            disabled={ch.age < 5}
                            onClick={() => onOpenChildChat(ch.id)}
                            className="w-full py-2 px-3 rounded-xl bg-pink-600/85 hover:bg-pink-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-black cursor-pointer transition"
                          >
                            {ch.age < 5
                              ? `💬 Conversa Profunda liberada aos 5 anos (${ch.age}a)`
                              : ch.wantsToInherit === false
                                ? `💬 Conversar com ${ch.name} (Convencer sobre a Empresa!)`
                                : `💬 Conversar com ${ch.name} (Futuro & Família)`}
                          </button>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(ch.caredThisWeek) || agent.cash < 3_500}
                              onClick={() => onSpendTimeWithChild(ch.id, 'passeio')}
                              className="py-1.5 px-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 border border-sky-500/35 text-sky-200 text-[10px] font-black cursor-pointer"
                            >
                              ❤️ Dar Atenção (3,5k)
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(ch.caredThisWeek) || ch.age < 10}
                              onClick={() => onSpendTimeWithChild(ch.id, 'mentoria')}
                              className="py-1.5 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 border border-emerald-500/35 text-emerald-200 text-[10px] font-black cursor-pointer"
                            >
                              💼 Ensinar Negócios {ch.age < 10 ? '(10a+)' : ''}
                            </button>
                          </div>

                          {st === 'viciado' && (
                            <button
                              type="button"
                              onClick={() => onSpendTimeWithChild(ch.id, 'clinica_filho')}
                              className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
                            >
                              🏥 Internar {ch.name} em Clínica VIP ({formatMoney(rehabCost)} — pode comprometer seu caixa!)
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400">
                Você ainda não tem filhos. Case ou chegue a 10 semanas de namoro para formar família, matricular em boa escola e preparar seu sucessor!
              </div>
            )}

            <button
              disabled={
                !state.partner ||
                (state.partner.status !== 'casada' && state.partner.weeksTogether < 10) ||
                children.length >= 4 ||
                agent.cash < 35_000
              }
              onClick={onHaveChild}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-xs cursor-pointer disabled:cursor-not-allowed"
            >
              Ter Filho (R$ 35 mil)
            </button>
          </div>

          {state.partner ? (
            <div className="space-y-3">
              {/* Partner Profile */}
              <div className="rounded-3xl bg-gradient-to-br from-rose-500/15 via-[#171c2c] to-[#0e1726] border border-rose-500/35 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-300">
                      <Heart className="w-3.5 h-3.5 fill-rose-400" />
                      {state.partner.status === 'casada' ? '💍 Casados' : 'Namorando'} • {state.partner.weeksTogether} sem
                    </div>
                    <h2 className="text-xl font-black text-white mt-0.5">{state.partner.name}</h2>
                    <div className="text-xs text-slate-400">
                      {state.partner.profession} • {state.partner.personality} (Ciúmes: {state.partner.jealousy}%)
                    </div>
                  </div>
                </div>

                {/* Affection & Suspicion bars */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[10px] font-bold mb-1">
                      <span className="text-rose-300">Afeto</span>
                      <span className="text-white tabular-nums">{state.partner.affection}%</span>
                    </div>
                    <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500 transition-all" style={{ width: `${state.partner.affection}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-bold mb-1">
                      <span className="text-amber-300">Desconfiança</span>
                      <span className="text-white tabular-nums">{state.partner.suspicion}%</span>
                    </div>
                    <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${state.partner.suspicion >= 50 ? 'bg-red-500' : 'bg-amber-400'}`}
                        style={{ width: `${state.partner.suspicion}%` }}
                      />
                    </div>
                  </div>
                </div>

                {state.partner.unexposedCheats > 0 && (
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/35 rounded-xl px-3 py-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    Você tem {state.partner.unexposedCheats} traição(ões) escondida(s). Ela pode descobrir a qualquer semana!
                  </div>
                )}

                {/* Romantic Actions */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    disabled={state.partner.datedThisWeek || agent.cash < 5_000}
                    onClick={() => onDatePartner('dinner')}
                    className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-rose-200 flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 text-rose-400" />
                    Jantar (5k)
                  </button>
                  <button
                    disabled={state.partner.datedThisWeek || agent.cash < 35_000}
                    onClick={() => onDatePartner('gift')}
                    className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-amber-200 flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <Gift className="w-4 h-4 text-amber-400" />
                    Presente (35k)
                  </button>
                  <button
                    disabled={state.partner.datedThisWeek || agent.cash < 95_000}
                    onClick={() => onDatePartner('trip')}
                    className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-bold text-sky-200 flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <Plane className="w-4 h-4 text-sky-400" />
                    Viagem (95k)
                  </button>
                </div>

                {/* Vida Conjugal Avançada (V10) */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 8_000}
                    onClick={() => onCoupleActivity('family_dinner')}
                    className="py-2 px-2 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/22 disabled:opacity-35 border border-emerald-500/30 text-[10px] font-black text-emerald-200 cursor-pointer"
                  >
                    🍽️ Jantar Família (8k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 18_000}
                    onClick={() => onCoupleActivity('therapy')}
                    className="py-2 px-2 rounded-xl bg-sky-500/12 hover:bg-sky-500/22 disabled:opacity-35 border border-sky-500/30 text-[10px] font-black text-sky-200 cursor-pointer"
                  >
                    🛋️ Terapia Casal (18k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 120_000}
                    onClick={() => onCoupleActivity('anniversary')}
                    className="py-2 px-2 rounded-xl bg-rose-500/12 hover:bg-rose-500/22 disabled:opacity-35 border border-rose-500/30 text-[10px] font-black text-rose-200 cursor-pointer"
                  >
                    ✈️ Bodas Luxo (120k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 180_000}
                    onClick={() => onCoupleActivity('joint_business')}
                    className="py-2 px-2 rounded-xl bg-amber-500/12 hover:bg-amber-500/22 disabled:opacity-35 border border-amber-500/30 text-[10px] font-black text-amber-200 cursor-pointer"
                  >
                    💼 Negócio Juntos (180k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 45_000}
                    onClick={() => onExtendedCoupleActivity('yacht_trip')}
                    className="py-2 px-2 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/22 disabled:opacity-35 border border-cyan-500/30 text-[10px] font-black text-cyan-200 cursor-pointer"
                  >
                    🌅 Passeio Lancha (45k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 22_000}
                    onClick={() => onExtendedCoupleActivity('vip_show')}
                    className="py-2 px-2 rounded-xl bg-purple-500/12 hover:bg-purple-500/22 disabled:opacity-35 border border-purple-500/30 text-[10px] font-black text-purple-200 cursor-pointer"
                  >
                    🎭 Teatro / Show VIP (22k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 95_000}
                    onClick={() => onExtendedCoupleActivity('renew_vows')}
                    className="py-2 px-2 rounded-xl bg-pink-500/12 hover:bg-pink-500/22 disabled:opacity-35 border border-pink-500/30 text-[10px] font-black text-pink-200 cursor-pointer"
                  >
                    💎 Joia & Votos (95k)
                  </button>
                  <button
                    type="button"
                    disabled={state.partner.datedThisWeek || agent.cash < 15_000}
                    onClick={() => onExtendedCoupleActivity('country_weekend')}
                    className="py-2 px-2 rounded-xl bg-lime-500/12 hover:bg-lime-500/22 disabled:opacity-35 border border-lime-500/30 text-[10px] font-black text-lime-200 cursor-pointer"
                  >
                    🏡 Campo / Haras (15k)
                  </button>
                </div>

                {/* Propose Marriage */}
                {state.partner.status === 'namorando' && (
                  <button
                    disabled={state.partner.affection < 75 || agent.cash < 160_000}
                    onClick={onProposeMarriage}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-amber-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs cursor-pointer disabled:cursor-not-allowed"
                  >
                    💍 Pedir em Casamento (R$ 160 mil • Requer 75% Afeto)
                  </button>
                )}
              </div>

              {/* Risk Zone: Cheat Option! */}
              <div className="bg-[#101927] border border-rose-500/30 rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-black uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  Zona de Risco & Tentação
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Sair escondido em camarotes VIP aumenta a desconfiança. Se {state.partner.name} descobrir, pode gerar escândalo na mídia e{' '}
                  {state.partner.status === 'casada'
                    ? 'divórcio levando até metade do seu caixa!'
                    : 'término imediato com perda de reputação!'}
                </p>

                {confirmCheat ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        onCheatPartner();
                        setConfirmCheat(false);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer"
                    >
                      Confirmar Traição (R$ 12k)
                    </button>
                    <button
                      onClick={() => setConfirmCheat(false)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    disabled={agent.cash < 12_000}
                    onClick={() => setConfirmCheat(true)}
                    className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-35 border border-rose-500/40 text-rose-300 text-xs font-extrabold cursor-pointer"
                  >
                    🔥 Trair na Noitada Secreta (R$ 12 mil)
                  </button>
                )}

                <button
                  onClick={onBreakupPartner}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <HeartCrack className="w-3.5 h-3.5" />
                  {state.partner.status === 'casada'
                    ? 'Pedir Divórcio Amigável (35% do caixa)'
                    : 'Terminar Namoro'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-3xl bg-gradient-to-br from-rose-500/15 via-[#151c2c] to-[#0e1726] border border-rose-500/30 p-4">
                <div className="text-xs font-black uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                  <Heart className="w-4 h-4" />
                  Vida Amorosa — Solteiro
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Conquiste uma namorada, saia em viagens, case em grande estilo (+Reputação) — ou brinque com o perigo nas noitadas!
                </p>
                {agent.divorces > 0 && (
                  <div className="text-[11px] text-rose-300 mt-1.5 font-semibold">
                    Divórcios no histórico: {agent.divorces}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {state.datingPool.map((cand) => (
                  <div key={cand.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-white">{cand.name}</div>
                        <div className="text-[11px] text-rose-300 font-semibold">
                          {cand.profession} • {cand.personality}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300">
                        Ciúmes {cand.jealousy}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{cand.bio}</p>
                    <button
                      onClick={() => onStartDating(cand.id)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:brightness-105 text-white font-black text-xs cursor-pointer"
                    >
                      ❤️ Começar a Namorar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Baladas & Convivência com Jogadores (V10: opções equilibradas!) */}
          <div className="bg-[#101927] border border-purple-500/35 rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-purple-300">
              🥂 Convivência, Resenhas & Festas com Jogadores
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Integre o grupo sem brigar em casa levando sua esposa para o churrasco, ou encare uma balada VIP / mega festa com chance moderada (não garantida!) de vazar nos stories.
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                disabled={state.partyHostedThisWeek || agent.cash < 18_000}
                onClick={() => onHostParty('resenha_casal')}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 border border-emerald-500/35 text-emerald-200 text-xs font-extrabold cursor-pointer"
              >
                🥩 Churrasco c/ Jogadores & Esposa (18k • Zero briga + Afeto!)
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={state.partyHostedThisWeek || agent.cash < 25_000}
                  onClick={() => onHostParty('balada')}
                  className="py-2.5 px-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 disabled:opacity-35 border border-purple-500/35 text-purple-200 text-xs font-extrabold cursor-pointer"
                >
                  🥂 Balada VIP (25k)
                </button>
                <button
                  disabled={state.partyHostedThisWeek || agent.cash < 85_000}
                  onClick={() => onHostParty('festa_mansao')}
                  className="py-2.5 px-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-35 border border-rose-500/35 text-rose-200 text-xs font-extrabold cursor-pointer"
                >
                  🎉 Mega Festa (85k)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

