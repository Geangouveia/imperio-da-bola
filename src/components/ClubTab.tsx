import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Building,
  Car,
  Crown,
  Dumbbell,
  GraduationCap,
  Handshake,
  HeartPulse,
  LogOut,
  Music,
  Plus,
  Search,
  ShoppingBag,
  Ticket,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import { Club, ClubDepartmentStaff, ClubPitchOps, ClubPitchStyle, CoachStyle, Division, GameState, Player } from '../engine/types';
import {
  findAnyClub,
  formatMoney,
  getAbsoluteWeek,
  getAvgRating,
  getClubSquadOvr,
  getDivisionLetter,
  getOvrBadgeStyle,
  getPositionStyle,
  isNegotiationBlocked,
  sortLeagueTable,
} from '../engine/format';
import { getClubSponsorshipCost } from '../engine/v3Systems';
import { getClubOwnershipMinRep } from '../engine/v6Systems';
import { CLUB_REVENUE_CAMPAIGNS, ClubRevenueCampaign } from '../engine/v7Systems';
import {
  computeTicketEconomics,
  NATIONAL_TEAMS_CATALOG,
} from '../engine/v8Systems';
import {
  generateClubSponsorOffersForClub,
  getExtraFacilityUpgradeCost,
  SPONSOR_SLOT_LABELS,
  STADIUM_LAND_TIERS,
} from '../engine/v9Systems';
import { getNegotiationBlockKey } from '../engine/negotiation';
import {
  getClubWeeklyNetEstimate,
  getFacilityUpgradeCost,
} from '../engine/simulation';
import {
  CLUB_DEPT_ROLE_LABELS,
  CLUB_STAFF_CANDIDATES,
  ELITE_COACH_CANDIDATES,
} from '../engine/v13PresidentSystems';
import { createDefaultPitchOps } from '../engine/storage';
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
  onAcceptGiantInvite: (inviteId: string) => void;
  onRunDomesticPresidency: (clubId: string) => void;
  onResignExecutive: () => void;
  onHostClubEvent: (eventType: 'promo_tickets' | 'mega_show' | 'fan_fest' | 'stadium_tour') => void;
  onSponsorClub: (clubId: string) => void;
  onInspectClubSquad: (clubId: string) => void;
  onSelectOwnedClub: (clubId: string) => void;
  onHireClubPresident: (presidentId: string) => void;
  onDismissClubPresident: () => void;
  onRunClubRevenueCampaign: (campaignId: ClubRevenueCampaign['id']) => void;
  onSetTicketPrice: (price: number) => void;
  onProposeBuyoutVote: (clubId: string) => void;
  onRunNationalTeamElection: (nationId: string) => void;
  onOrganizeNationalTeamMatch: (kind: 'friendly' | 'tournament') => void;
  onResignNationalTeam: () => void;
  onUpgradeExtraFacility: (facility: 'parking' | 'medical' | 'store') => void;
  onBuyStadiumLand: (tierIdx: number, arenaName?: string) => void;
  onStartStadiumBuild: () => void;
  onSignClubSponsorDeal: (offer: import('../engine/types').ClubSponsorDeal) => void;
  onDelegateSponsorsToPresident: () => void;
  onRefreshClubSponsorOffers: () => void;
  onLaunchSponsorCampaign: () => void;
  // V13 FM/FIFA President Immersion Actions
  onMaintainPitch: () => void;
  onSetPitchStyle: (style: ClubPitchStyle) => void;
  onUpgradePitchSystem: (system: 'irrigation' | 'drainage' | 'lighting') => void;
  onUpgradeExecFacility: (facility: 'stadium' | 'training' | 'youth') => void;
  onRunFanAction: (kind: 'mosaico_3d' | 'reuniao_organizada' | 'show_intervalo' | 'treino_aberto') => void;
  onHireDeptStaff: (candidateId: string) => void;
  onHireExecCoach: (coachId: string) => void;
  onSetExecTicketPrice: (price: number) => void;
  onOpenPresidentTalk: (playerId: string) => void;
  onInspectPlayerHistory: (playerId: string) => void;
  // V16 President Full Autonomy (Coach Orders, Scolding & League Press Wars!)
  onPresidentAdviseCoach: (style: CoachStyle) => void;
  onPresidentScoldCoach: (severity: 'firme' | 'esporro') => void;
  onPresidentBackCoach: () => void;
  onPresidentDirectCoachMsg: (text: string) => void;
  onPresidentAttackLeague: (target: 'arbitragem' | 'calendario' | 'rival') => void;
  onPresidentDiplomacyLeague: () => void;
}

const STADIUM_CAPACITIES: Record<number, string> = {
  1: '12.000 lugares',
  2: '26.000 lugares',
  3: '45.000 lugares',
  4: '68.000 lugares',
  5: '88.000 lugares',
};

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
  onAcceptGiantInvite,
  onRunDomesticPresidency,
  onResignExecutive,
  onHostClubEvent,
  onSponsorClub,
  onInspectClubSquad,
  onSelectOwnedClub,
  onHireClubPresident,
  onDismissClubPresident,
  onRunClubRevenueCampaign,
  onSetTicketPrice,
  onProposeBuyoutVote,
  onRunNationalTeamElection,
  onOrganizeNationalTeamMatch,
  onResignNationalTeam,
  onUpgradeExtraFacility,
  onBuyStadiumLand,
  onStartStadiumBuild,
  onSignClubSponsorDeal,
  onDelegateSponsorsToPresident,
  onRefreshClubSponsorOffers,
  onLaunchSponsorCampaign,
  onMaintainPitch,
  onSetPitchStyle,
  onUpgradePitchSystem,
  onUpgradeExecFacility,
  onRunFanAction,
  onHireDeptStaff,
  onHireExecCoach,
  onSetExecTicketPrice,
  onOpenPresidentTalk,
  onInspectPlayerHistory,
  onPresidentAdviseCoach,
  onPresidentScoldCoach,
  onPresidentBackCoach,
  onPresidentDirectCoachMsg,
  onPresidentAttackLeague,
  onPresidentDiplomacyLeague,
}) => {
  const ownedClub = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId) ?? null
    : null;
  const exec = state.executivePresidency;
  const execClub = exec ? findAnyClub(state, exec.clubId) : null;

  const [presidentSubTab, setPresidentSubTab] = useState<
    | 'overview'
    | 'cabinet'
    | 'pitch_ops'
    | 'dept_staff'
    | 'campaign'
    | 'events'
    | 'sponsors'
    | 'president'
    | 'squad'
    | 'buy'
    | 'coach'
    | 'market_clubs'
  >('overview');
  const [execSubTab, setExecSubTab] = useState<'cabinet' | 'pitch' | 'fans' | 'staff' | 'squad' | 'table'>('cabinet');
  const [coachMsgInput, setCoachMsgInput] = useState('');
  const [arenaNameInput, setArenaNameInput] = useState('');
  const [clubDivFilter, setClubDivFilter] = useState<Division | 'giants' | 'nations'>(4);
  const [posFilter, setPosFilter] = useState<string>('ALL');
  const [confirmInviteId, setConfirmInviteId] = useState<string | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);

  const renderEventsPanel = (clubName: string, isEuropeExec: boolean) => (
    <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
          <Music className="w-4 h-4" />
          Shows, Promoções & Eventos ({clubName})
        </div>
        {state.clubEventUsedThisWeek && (
          <span className="text-[10px] font-bold text-slate-500">Feito esta semana ✓</span>
        )}
      </div>
      <p className="text-[11px] text-slate-400">
        Lote o estádio, faça mega shows e campanhas de sócio-torcedor para multiplicar a receita e agradar a arquibancada!
      </p>

      <div className="grid grid-cols-1 gap-2">
        <button
          disabled={state.clubEventUsedThisWeek}
          onClick={() => onHostClubEvent('promo_tickets')}
          className="text-left p-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-35 border border-emerald-500/30 flex items-center justify-between gap-2 cursor-pointer"
        >
          <div>
            <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5 text-emerald-400" />
              Promoção de Ingressos / Dia da Torcida
            </div>
            <div className="text-[10px] text-slate-400">
              {isEuropeExec ? '+6 Confiança da Diretoria e estádio lotado' : 'Custa R$ 35k • +14 Torcida e +7 Moral do elenco'}
            </div>
          </div>
          <span className="text-[10px] font-black text-emerald-300 shrink-0">ATIVAR</span>
        </button>

        <button
          disabled={state.clubEventUsedThisWeek}
          onClick={() => onHostClubEvent('mega_show')}
          className="text-left p-3 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 disabled:opacity-35 border border-purple-500/35 flex items-center justify-between gap-2 cursor-pointer"
        >
          <div>
            <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-purple-300" />
              Organizar Mega Show Internacional na Arena
            </div>
            <div className="text-[10px] text-slate-400">
              {isEuropeExec ? 'Lucro de R$ 1,2M a R$ 2,8M para o orçamento!' : 'Produção R$ 140k • Lucro enorme escalado com nível do estádio!'}
            </div>
          </div>
          <span className="text-[10px] font-black text-purple-300 shrink-0">SHOW</span>
        </button>

        <button
          disabled={state.clubEventUsedThisWeek}
          onClick={() => onHostClubEvent('fan_fest')}
          className="text-left p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-35 border border-amber-500/30 flex items-center justify-between gap-2 cursor-pointer"
        >
          <div>
            <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-amber-300" />
              Fan Fest & Campanha Sócio-Torcedor
            </div>
            <div className="text-[10px] text-slate-400">
              {isEuropeExec ? '+7 Confiança + R$ 350k de receita' : 'Custa R$ 70k • Aumenta receita semanal fixa permanente + 10 Torcida!'}
            </div>
          </div>
          <span className="text-[10px] font-black text-amber-300 shrink-0">LANÇAR</span>
        </button>

        <button
          disabled={state.clubEventUsedThisWeek}
          onClick={() => onHostClubEvent('stadium_tour')}
          className="text-left p-3 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-35 border border-sky-500/30 flex items-center justify-between gap-2 cursor-pointer"
        >
          <div>
            <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-sky-300" />
              Tour VIP, Museu & Evento Corporativo
            </div>
            <div className="text-[10px] text-slate-400">
              Receita imediata sem custo de produção para os cofres do clube!
            </div>
          </div>
          <span className="text-[10px] font-black text-sky-300 shrink-0">RECEBER</span>
        </button>
      </div>
    </div>
  );

  // ===== V13 SHARED FM/FIFA PANELS: GRAMADO/IRRIGAÇÃO, TORCIDA & PROFISSIONAIS =====
  const renderPitchAndFansPanel = (
    clubName: string,
    pitchOps: ClubPitchOps,
    fanSat: number,
    isEuropeExec: boolean,
    execMeta?: { stadiumLevel: number; trainingLevel: number; youthLevel: number; ticketPrice: number }
  ) => (
    <div className="space-y-3">
      {/* Gramado & Irrigação */}
      <div className="bg-[#101927] border border-emerald-500/35 rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-black uppercase text-emerald-300">
            🌱 Gramado, Irrigação & Arena — {clubName}
          </div>
          <span className="text-xs font-black text-emerald-400 tabular-nums">
            Qualidade {pitchOps.grassQuality}%
          </span>
        </div>
        <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${
              pitchOps.grassQuality >= 75
                ? 'bg-emerald-500'
                : pitchOps.grassQuality >= 50
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
            }`}
            style={{ width: `${pitchOps.grassQuality}%` }}
          />
        </div>

        <button
          type="button"
          disabled={pitchOps.maintainedThisWeek}
          onClick={onMaintainPitch}
          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer transition"
        >
          {pitchOps.maintainedThisWeek
            ? '💧 Irrigação & Corte Feitos Esta Semana ✓'
            : `💧 Acionar Irrigação & Manutenção Semanal (${isEuropeExec ? 'R$ 45k' : 'R$ 18k'})`}
        </button>

        {/* Estilo do Gramado */}
        <div>
          <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
            Preparação Tática do Gramado
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'rapido_molhado', label: '⚡ Rápido/Molhado' },
                { id: 'padrao', label: '⚽ Padrão FIFA' },
                { id: 'pesado_alto', label: '🛡️ Grama Alta' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onSetPitchStyle(st.id)}
                className={`py-2 px-1.5 rounded-xl border text-[10px] font-black cursor-pointer transition ${
                  pitchOps.pitchStyle === st.id
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sistemas Técnicos da Arena */}
        <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800">
          {(
            [
              { id: 'irrigation', label: '💧 Irrigação', lv: pitchOps.irrigationLevel },
              { id: 'drainage', label: '🌧️ Drenagem', lv: pitchOps.drainageLevel },
              { id: 'lighting', label: '💡 LED 4K', lv: pitchOps.lightingLevel },
            ] as const
          ).map((sys) => (
            <button
              key={sys.id}
              type="button"
              disabled={sys.lv >= 5}
              onClick={() => onUpgradePitchSystem(sys.id)}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-45 border border-slate-700 text-center cursor-pointer"
            >
              <div className="text-[10px] font-black text-white">{sys.label}</div>
              <div className="text-[10px] text-emerald-300 font-bold">Nv.{sys.lv}/5</div>
              <div className="text-[9px] text-amber-300 mt-0.5">
                {sys.lv >= 5 ? 'MÁX' : 'Melhorar ↑'}
              </div>
            </button>
          ))}
        </div>

        {/* Executive-Only Stadium / CT / Academy & Ticket Price controls */}
        {execMeta && (
          <div className="pt-2.5 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-bold">🎟️ Ingresso Médio: R$ {execMeta.ticketPrice}</span>
              <div className="flex gap-1">
                {[60, 120, 180, 250].map((pr) => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => onSetExecTicketPrice(pr)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
                      execMeta.ticketPrice === pr
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    R${pr}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'stadium', label: '🏟️ Arena', lv: execMeta.stadiumLevel, cost: '4.5M' },
                  { id: 'training', label: '🏋️ CT Elite', lv: execMeta.trainingLevel, cost: '2.6M' },
                  { id: 'youth', label: '🎓 Base', lv: execMeta.youthLevel, cost: '2.6M' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  disabled={f.lv >= 5}
                  onClick={() => onUpgradeExecFacility(f.id)}
                  className="p-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-40 border border-sky-500/35 text-center cursor-pointer"
                >
                  <div className="text-[10px] font-black text-white">{f.label}</div>
                  <div className="text-[10px] text-sky-300 font-bold">Nv.{f.lv}/5</div>
                  <div className="text-[9px] text-amber-300">{f.lv >= 5 ? 'MÁX' : `R$ ${f.cost}`}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Torcida & Dia de Jogo */}
      <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="text-xs font-black uppercase text-amber-300">
            🔥 Comando de Torcida & Arquibancada
          </div>
          <span className="text-[11px] font-black text-emerald-300">Torcida {fanSat}%</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={Boolean(state.executivePresidency?.fanActionDoneThisWeek)}
            onClick={() => onRunFanAction('mosaico_3d')}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-500/15 disabled:opacity-40 border border-slate-700 text-left cursor-pointer"
          >
            <div className="text-[11px] font-black text-white">🎆 Mosaico 3D</div>
            <div className="text-[9px] text-slate-400">+11 Torcida • +7 Moral</div>
          </button>
          <button
            type="button"
            disabled={Boolean(state.executivePresidency?.fanActionDoneThisWeek)}
            onClick={() => onRunFanAction('reuniao_organizada')}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-500/15 disabled:opacity-40 border border-slate-700 text-left cursor-pointer"
          >
            <div className="text-[11px] font-black text-white">🗣️ Organizadas</div>
            <div className="text-[9px] text-slate-400">Grátis • Paz e apoio</div>
          </button>
          <button
            type="button"
            disabled={Boolean(state.executivePresidency?.fanActionDoneThisWeek)}
            onClick={() => onRunFanAction('show_intervalo')}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-500/15 disabled:opacity-40 border border-slate-700 text-left cursor-pointer"
          >
            <div className="text-[11px] font-black text-white">🎤 Show Intervalo</div>
            <div className="text-[9px] text-slate-400">+10 Torcida • +5 Conselho</div>
          </button>
          <button
            type="button"
            disabled={Boolean(state.executivePresidency?.fanActionDoneThisWeek)}
            onClick={() => onRunFanAction('treino_aberto')}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-500/15 disabled:opacity-40 border border-slate-700 text-left cursor-pointer"
          >
            <div className="text-[11px] font-black text-white">⚽ Treino Aberto</div>
            <div className="text-[9px] text-slate-400">10k • +8 Moral elenco</div>
          </button>
        </div>
      </div>
    </div>
  );

  const renderClubStaffPanel = (
    clubName: string,
    deptStaff: ClubDepartmentStaff[],
    isEuropeExec: boolean,
    coachInfo?: { name: string; rating: number; style: string }
  ) => (
    <div className="space-y-3">
      {/* Equipe Atual */}
      <div className="bg-[#101927] border border-sky-500/35 rounded-2xl p-3.5 space-y-2">
        <div className="text-xs font-black uppercase text-sky-300">
          👔 Diretoria & Comissão Técnica — {clubName}
        </div>
        {coachInfo && (
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-center justify-between text-xs">
            <div>
              <div className="text-[9px] uppercase font-bold text-emerald-300">Treinador Principal</div>
              <div className="font-black text-white">{coachInfo.name}</div>
              <div className="text-[10px] text-slate-300">Estilo: {coachInfo.style}</div>
            </div>
            <span className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-black tabular-nums">
              Nv.{coachInfo.rating}
            </span>
          </div>
        )}
        {deptStaff.length === 0 ? (
          <p className="text-[11px] text-slate-400">
            Nenhum dirigente/especialista contratado ainda. Contrate Diretor Esportivo, Auxiliar Técnico, Preparador Físico e Chefe de Scout abaixo!
          </p>
        ) : (
          <div className="space-y-1.5">
            {deptStaff.map((m) => (
              <div key={m.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="text-[9px] font-black uppercase text-amber-300">
                    {CLUB_DEPT_ROLE_LABELS[m.role]}
                  </div>
                  <div className="font-black text-white truncate">{m.name}</div>
                  <div className="text-[10px] text-slate-400">{m.specialty}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-black text-emerald-400">Nv.{m.rating}</div>
                  <div className="text-[9px] text-slate-400">{formatMoney(m.weeklySalary)}/s</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mercado de Profissionais */}
      <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2">
        <div className="text-xs font-black uppercase text-amber-300">
          Mercado de Profissionais (Dirigentes, Auxiliares, Preparadores & Scouts)
        </div>
        <div className="space-y-1.5">
          {CLUB_STAFF_CANDIDATES.map((cand) => {
            const already = deptStaff.some((m) => m.name === cand.name);
            return (
              <div key={cand.id} className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[9px] font-black uppercase text-sky-300">
                    {CLUB_DEPT_ROLE_LABELS[cand.role]} • Nv.{cand.rating}
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">{cand.name}</div>
                  <div className="text-[10px] text-slate-400">{cand.specialty}</div>
                </div>
                <button
                  type="button"
                  disabled={already}
                  onClick={() => onHireDeptStaff(cand.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-black shrink-0 cursor-pointer"
                >
                  {already ? 'No Clube ✓' : formatMoney(cand.hireCost)}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mercado de Treinadores de Elite para Presidente Executivo */}
      {isEuropeExec && (
        <div className="bg-[#101927] border border-purple-500/35 rounded-2xl p-3.5 space-y-2">
          <div className="text-xs font-black uppercase text-purple-300">
            📋 Contratar Treinador de Elite
          </div>
          <div className="space-y-1.5">
            {ELITE_COACH_CANDIDATES.map((tc) => (
              <div key={tc.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-white">
                    {tc.name} <span className="text-emerald-400">Nv.{tc.rating}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Estilo {tc.style} • {formatMoney(tc.weeklySalary)}/sem
                  </div>
                </div>
                <button
                  type="button"
                  disabled={coachInfo?.name === tc.name}
                  onClick={() => onHireExecCoach(tc.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[10px] font-black cursor-pointer"
                >
                  {coachInfo?.name === tc.name ? 'Atual ✓' : formatMoney(tc.hireCost)}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ===== V16 SHARED PANEL: GABINETE DO PRESIDENTE (TREINADOR, ESPORRO, CONSELHOS & GUERRA CONTRA A LIGA!) =====
  const renderPresidentCabinetPanel = (
    clubName: string,
    leagueLabel: string,
    coachName: string,
    coachStyle: CoachStyle,
    coachRating: number
  ) => {
    const used = Boolean(state.presidentActionUsedThisWeek);
    const tension = state.leagueTension ?? 0;
    return (
      <div className="space-y-3">
        {/* Live Coach Reply Banner */}
        {state.coachLastReply && (
          <div
            className={`rounded-2xl p-3 border text-xs space-y-1 animate-fade-in ${
              state.coachLastReply.tone === 'positive'
                ? 'bg-emerald-500/12 border-emerald-400/45 text-emerald-100'
                : state.coachLastReply.tone === 'angry'
                  ? 'bg-rose-500/15 border-rose-500/50 text-rose-100'
                  : 'bg-amber-500/12 border-amber-400/45 text-amber-100'
            }`}
          >
            <div className="text-[10px] font-black uppercase tracking-wider">
              🗣️ Resposta de {state.coachLastReply.coachName} ({state.coachLastReply.clubName})
            </div>
            <p className="italic leading-snug">{state.coachLastReply.text}</p>
          </div>
        )}

        {/* 1. Comando Direto Sobre o Treinador */}
        <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-black uppercase text-amber-300">
                🧠 Conselhos, Cobranças & Esporro no Treinador
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Técnico atual: <strong className="text-white">{coachName}</strong> (Nv.{coachRating} • Estilo{' '}
                <strong className="text-emerald-300">{coachStyle}</strong>)
              </div>
            </div>
            {used && (
              <span className="text-[9px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                Feito nesta sem. ✓
              </span>
            )}
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
              Aconselhar / Ordenar Estilo Tático ({clubName}):
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['Ofensivo', 'Equilibrado', 'Retranca', 'Formador'] as CoachStyle[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={used}
                  onClick={() => onPresidentAdviseCoach(st)}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-black transition cursor-pointer disabled:opacity-40 ${
                    coachStyle === st
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  {st === 'Ofensivo'
                    ? '⚡ Ofensivo'
                    : st === 'Retranca'
                      ? '🛡️ Retranca'
                      : st === 'Formador'
                        ? '🎓 Usar Base'
                        : '⚖️ Equilibrado'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              disabled={used}
              onClick={() => onPresidentScoldCoach('esporro')}
              className="py-2 px-1.5 rounded-xl bg-rose-600/85 hover:bg-rose-500 disabled:opacity-40 text-white text-[10px] font-black cursor-pointer"
            >
              📢 Dar Esporro!
            </button>
            <button
              type="button"
              disabled={used}
              onClick={() => onPresidentScoldCoach('firme')}
              className="py-2 px-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-400/45 text-amber-200 text-[10px] font-black cursor-pointer"
            >
              🗣️ Cobrar Firme
            </button>
            <button
              type="button"
              disabled={used}
              onClick={onPresidentBackCoach}
              className="py-2 px-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/45 text-emerald-200 text-[10px] font-black cursor-pointer"
            >
              🛡️ Bancar Técnico
            </button>
          </div>

          {/* Direct Free-Text Message to Coach */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!coachMsgInput.trim() || used) return;
              onPresidentDirectCoachMsg(coachMsgInput.trim());
              setCoachMsgInput('');
            }}
            className="flex gap-1.5 pt-1"
          >
            <input
              type="text"
              disabled={used}
              value={coachMsgInput}
              onChange={(e) => setCoachMsgInput(e.target.value)}
              placeholder="Falar direto c/ técnico (ex: acorda o time, bota a base, ataca!)..."
              className="flex-1 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-[11px] text-white focus:outline-none focus:border-amber-400 disabled:opacity-45"
            />
            <button
              type="submit"
              disabled={used || !coachMsgInput.trim()}
              className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[10px] font-black cursor-pointer"
            >
              Enviar
            </button>
          </form>
        </div>

        {/* 2. Coletiva Explosiva: Falar Mal da Liga, Arbitragem & Rivais! */}
        <div className="bg-[#101927] border border-rose-500/35 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-black uppercase text-rose-300">
              🎙️ Coletivas Políticas & Guerra c/ a Liga ({leagueLabel})
            </div>
            <span
              className={`text-[10px] font-black tabular-nums ${
                tension >= 60 ? 'text-rose-400' : tension >= 30 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              Tensão {tension}%
            </span>
          </div>

          <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                tension >= 60 ? 'bg-rose-500' : tension >= 30 ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
              style={{ width: `${tension}%` }}
            />
          </div>

          <p className="text-[10px] text-slate-400 leading-relaxed">
            Falar mal da arbitragem ou da liga inflama a torcida, mas gera <strong>multas pesadas</strong> e, acima de 60% de tensão, <strong>punição disciplinar</strong> na rodada!
          </p>

          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              disabled={used}
              onClick={() => onPresidentAttackLeague('arbitragem')}
              className="text-left p-2.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 disabled:opacity-40 border border-rose-500/35 flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="text-[11px] font-black text-white">🤬 Detonar Arbitragem & VAR ao Vivo</div>
                <div className="text-[10px] text-slate-400">+12 Torcida, +6 Moral • Risco: Multa + Punição STJD/Liga</div>
              </div>
              <span className="text-[10px] font-black text-rose-300 shrink-0">ATACAR</span>
            </button>

            <button
              type="button"
              disabled={used}
              onClick={() => onPresidentAttackLeague('calendario')}
              className="text-left p-2.5 rounded-xl bg-amber-500/12 hover:bg-amber-500/20 disabled:opacity-40 border border-amber-500/35 flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="text-[11px] font-black text-white">🔥 Falar Mal da Liga, Calendário & Cotas</div>
                <div className="text-[10px] text-slate-400">+3 Rep, +8 Torcida • Pode ganhar cota extra OU levar multa!</div>
              </div>
              <span className="text-[10px] font-black text-amber-300 shrink-0">CRITICAR</span>
            </button>

            <button
              type="button"
              disabled={used}
              onClick={() => onPresidentAttackLeague('rival')}
              className="text-left p-2.5 rounded-xl bg-purple-500/12 hover:bg-purple-500/20 disabled:opacity-40 border border-purple-500/35 flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="text-[11px] font-black text-white">🥊 Provocar Clube Rival na Imprensa</div>
                <div className="text-[10px] text-slate-400">+10 Torcida, +6 Forma • Abre inimizade direta com o rival!</div>
              </div>
              <span className="text-[10px] font-black text-purple-300 shrink-0">PROVOCAR</span>
            </button>

            {tension > 0 && (
              <button
                type="button"
                disabled={used}
                onClick={onPresidentDiplomacyLeague}
                className="text-left p-2.5 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 disabled:opacity-40 border border-emerald-500/35 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div>
                  <div className="text-[11px] font-black text-white">🏛️ Diplomacia Institucional c/ Federação</div>
                  <div className="text-[10px] text-slate-400">Reduz -35% a Tensão com a {leagueLabel} para evitar punições</div>
                </div>
                <span className="text-[10px] font-black text-emerald-300 shrink-0">ACALMAR</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ===== EXECUTIVE PRESIDENCY OF A EUROPEAN GIANT (e.g., MANCHESTER CITY / REAL MADRID — FULL FM/FIFA COMMAND!) =====
  if (exec && execClub && exec.isEurope && 'league' in execClub) {
    const leagueTable = [...state.europeClubs.filter((c) => c.league === execClub.league)].sort(
      (a, b) => b.table.points - a.table.points
    );
    const rank = leagueTable.findIndex((c) => c.id === execClub.id) + 1;
    const squad = state.players.filter((p) => p.clubId === execClub.id && !p.retired).sort((a, b) => b.ovr - a.ovr);
    const pitchOps = exec.pitchOps ?? createDefaultPitchOps(4);
    const deptStaff = exec.deptStaff ?? [];

    return (
      <div className="space-y-3.5 pb-6 animate-fade-in">
        <div className="rounded-3xl bg-gradient-to-br from-sky-500/20 via-[#152236] to-[#0e1624] border border-sky-400/45 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <ClubBadge club={execClub} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-sky-300">
                <Crown className="w-3.5 h-3.5" />
                Presidente Executivo • {execClub.country}
              </div>
              <h2 className="text-lg font-black text-white truncate">{execClub.name}</h2>
              <div className="text-xs text-slate-300 tabular-nums">
                {rank}º na liga ({execClub.table.points} pts) • Salário{' '}
                <strong className="text-emerald-400">{formatMoney(exec.weeklySalary)}/sem</strong>
              </div>
            </div>
          </div>

          {/* Board Confidence */}
          <div>
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-slate-300">Confiança do Conselho (Abaixo de 20% = DEMISSÃO!)</span>
              <span className={exec.boardConfidence < 35 ? 'text-rose-400' : 'text-emerald-400'}>
                {exec.boardConfidence}%
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  exec.boardConfidence >= 55
                    ? 'bg-emerald-500'
                    : exec.boardConfidence >= 35
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${exec.boardConfidence}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-800/80 text-xs">
            <div className="bg-slate-900/70 rounded-xl p-1.5">
              <div className="text-[9px] text-slate-400 uppercase">Orçamento</div>
              <div className="font-black text-amber-300 tabular-nums">{formatMoney(execClub.budget)}</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-1.5">
              <div className="text-[9px] text-slate-400 uppercase">Gramado</div>
              <div className="font-black text-emerald-400 tabular-nums">{pitchOps.grassQuality}%</div>
            </div>
            <div className="bg-slate-900/70 rounded-xl p-1.5">
              <div className="text-[9px] text-slate-400 uppercase">Torcida</div>
              <div className="font-black text-sky-300 tabular-nums">{exec.fanSatisfaction ?? 74}%</div>
            </div>
          </div>
        </div>

        {/* Full FM/FIFA Executive Command Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'cabinet', label: '🎙️ Gabinete & Técnico' },
              { id: 'pitch', label: '🌱 Gramado & Arena' },
              { id: 'squad', label: `💬 Elenco IA (${squad.length})` },
              { id: 'staff', label: '👔 Staff & Técnico' },
              { id: 'fans', label: '🎉 Shows & Promo' },
              { id: 'table', label: '📊 Tabela Liga' },
            ] as const
          ).map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setExecSubTab(tb.id)}
              className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap border cursor-pointer transition ${
                execSubTab === tb.id
                  ? 'bg-sky-400 text-slate-950 border-sky-300'
                  : 'bg-[#101927] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {execSubTab === 'cabinet' &&
          renderPresidentCabinetPanel(
            execClub.name,
            execClub.country,
            exec.coachName ?? 'Carlo Ancelotti',
            exec.coachStyle ?? 'Ofensivo',
            exec.coachRating ?? 91
          )}

        {execSubTab === 'pitch' &&
          renderPitchAndFansPanel(execClub.name, pitchOps, exec.fanSatisfaction ?? 74, true, {
            stadiumLevel: exec.stadiumLevel ?? 4,
            trainingLevel: exec.trainingLevel ?? 4,
            youthLevel: exec.youthLevel ?? 4,
            ticketPrice: exec.ticketPrice ?? 165,
          })}

        {execSubTab === 'fans' && renderEventsPanel(execClub.name, true)}

        {execSubTab === 'staff' &&
          renderClubStaffPanel(execClub.name, deptStaff, true, {
            name: exec.coachName ?? 'Carlo Ancelotti',
            rating: exec.coachRating ?? 91,
            style: exec.coachStyle ?? 'Ofensivo',
          })}

        {execSubTab === 'squad' && (
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <div className="text-xs font-extrabold uppercase text-sky-300">
              💬 Reuniões Diretas com o Elenco (Estilo Football Manager / FIFA)
            </div>
            <p className="text-[11px] text-slate-400">
              Chame qualquer astro na sua sala da presidência para negociar renovação, motivar, cobrar entrega ou ouvir se ele quer falar com o empresário!
            </p>
            {squad.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                <div className="min-w-0">
                  <div className="font-black text-white truncate">
                    {p.name} <span className="text-emerald-400">OVR {p.ovr}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1.5">
                    <span>{p.position} • {p.age}a • Moral {p.morale}%</span>
                    {p.pendingAgentDecision && (
                      <span className="text-amber-300 font-bold">⏳ Falando c/ Empresário</span>
                    )}
                    {p.wantsTransfer && (
                      <span className="text-rose-400 font-bold">🚨 Pediu p/ Sair</span>
                    )}
                  </div>
                  <div className="text-[10px] font-bold mt-1 tabular-nums flex items-center gap-2">
                    <span className="text-slate-300">⚽ {p.seasonStats.matches}J</span>
                    <span className="text-emerald-400">🥅 {p.seasonStats.goals}G</span>
                    <span className="text-sky-300">🎯 {p.seasonStats.assists}A</span>
                    <span className="text-amber-300">
                      ★ {getAvgRating(p) > 0 ? getAvgRating(p).toFixed(1) : '—'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPresidentTalk(p.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer"
                  >
                    💬 Reunião IA
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPlayerHistory(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-[10px] font-bold cursor-pointer"
                  >
                    📊 Relatório
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {execSubTab === 'table' && (
          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
            <div className="text-xs font-black uppercase text-amber-300 mb-2">
              Classificação — {execClub.country}
            </div>
            {leagueTable.map((tc, i) => (
              <div
                key={tc.id}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs ${
                  tc.id === execClub.id
                    ? 'bg-sky-500/20 border border-sky-400/40 font-black text-white'
                    : 'bg-slate-900/60 text-slate-300'
                }`}
              >
                <span>
                  {i + 1}º {tc.name}
                </span>
                <span className="tabular-nums">
                  {tc.table.points} pts ({tc.table.won}V {tc.table.drawn}E {tc.table.lost}D)
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Resign */}
        <div className="bg-[#101927] border border-rose-500/30 rounded-2xl p-3.5">
          {confirmResign ? (
            <div className="space-y-2">
              <div className="text-xs text-rose-200 font-semibold">
                Sair do {execClub.name} e recomeçar sua empresa de agenciamento do zero?
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onResignExecutive();
                    setConfirmResign(false);
                  }}
                  className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-black cursor-pointer"
                >
                  Sim, pedir demissão
                </button>
                <button
                  onClick={() => setConfirmResign(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  Ficar
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmResign(true)}
              className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Pedir Demissão & Reabrir Agência do Zero
            </button>
          )}
        </div>
      </div>
    );
  }

  // Managed domestic club: either Owned 100% OR Hired Executive President of Flamengo/Palmeiras!
  const managedDomesticClub: Club | null =
    ownedClub ?? (exec && !exec.isEurope ? state.clubs.find((c) => c.id === exec.clubId) ?? null : null);

  const renderClubsMarket = () => {
    const investedClubs = state.clubs.filter((c) => c.sharesOwned > 0 && c.sharesOwned < 100);
    const controlledClubs = state.clubs.filter((c) => state.ownedClubIds.includes(c.id));
    const list =
      clubDivFilter === 'giants' || clubDivFilter === 'nations'
        ? []
        : state.clubs
            .filter((c) => c.division === clubDivFilter)
            .sort((a, b) => a.valuation - b.valuation);

    return (
      <div className="space-y-3.5">
        {/* Banner */}
        <div className="rounded-2xl bg-[#101927] border border-amber-500/35 p-4">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-wider mb-1">
            <Crown className="w-4 h-4" />
            Mercado de Clubes (Multi-Clubes SAF) & Eleições
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Compre <strong>quantos clubes quiser</strong> tendo caixa e reputação exigida por divisão (Séries D, C, B e A), ou dispute eleições para presidir gigantes mundiais.
          </p>
        </div>

        {/* Controlled Clubs (Multi-Club Holding) */}
        {controlledClubs.length > 0 && (
          <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-3.5 space-y-2">
            <div className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider flex items-center justify-between">
              <span>Seu Grupo Esportivo ({controlledClubs.length} {controlledClubs.length === 1 ? 'clube' : 'clubes'})</span>
              <span className="text-slate-400 font-semibold">100% SAF</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {controlledClubs.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    onSelectOwnedClub(c.id);
                    setPresidentSubTab('overview');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    c.id === state.ownedClubId
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-400/50'
                  }`}
                >
                  <ClubBadge club={c} size="xs" />
                  <span>{c.shortName}</span>
                  <span className="text-[10px] opacity-75">({getDivisionLetter(c.division)})</span>
                </button>
              ))}
            </div>
          </div>
        )}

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
                      Vender
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter Pills: Série D / C / B / A / Gigantes / Seleções */}
        <div className="grid grid-cols-3 gap-1 bg-[#0e1623] p-1 rounded-2xl border border-slate-800">
          {(
            [
              { v: 4, l: 'Série D' },
              { v: 3, l: 'Série C' },
              { v: 2, l: 'Série B' },
              { v: 1, l: 'Série A' },
              { v: 'giants', l: 'Gigantes' },
              { v: 'nations', l: 'Seleções (2a)' },
            ] as const
          ).map((f) => (
            <button
              key={String(f.v)}
              onClick={() => setClubDivFilter(f.v)}
              className={`py-2 px-1 rounded-xl text-[10px] font-extrabold transition cursor-pointer ${
                clubDivFilter === f.v
                  ? f.v === 'nations'
                    ? 'bg-emerald-600 text-white'
                    : f.v === 'giants'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.l}
            </button>
          ))}
        </div>

        {/* SELEÇÕES NACIONAIS — ELEIÇÃO PARA PRESIDENTE POR 2 ANOS! */}
        {clubDivFilter === 'nations' ? (
          <div className="space-y-3">
            {state.nationalTeamPresidency ? (
              <div className="bg-[#101927] border-2 border-emerald-500/45 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                      {state.nationalTeamPresidency.flag} Presidente Eleito • {state.nationalTeamPresidency.federationName}
                    </div>
                    <h3 className="text-lg font-black text-white mt-0.5">
                      {state.nationalTeamPresidency.nationName}
                    </h3>
                    <div className="text-xs text-slate-400">
                      Mandato de 2 anos: {state.nationalTeamPresidency.startSeason}–{state.nationalTeamPresidency.endSeason} • Salário{' '}
                      <strong className="text-emerald-400">{formatMoney(state.nationalTeamPresidency.weeklySalary)}/sem</strong>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-black">
                    {state.nationalTeamPresidency.approval}% aprov.
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-900 rounded-xl p-2.5 border border-slate-800 text-xs">
                  <div>
                    <div className="text-[9px] text-slate-400 uppercase">Jogos</div>
                    <div className="font-black text-white tabular-nums">{state.nationalTeamPresidency.matchesPlayed}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 uppercase">Vitórias</div>
                    <div className="font-black text-emerald-400 tabular-nums">{state.nationalTeamPresidency.matchesWon}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 uppercase">Taças</div>
                    <div className="font-black text-amber-300 tabular-nums">{state.nationalTeamPresidency.trophies}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={state.nationalTeamPresidency.friendlyDoneThisWeek}
                    onClick={() => onOrganizeNationalTeamMatch('friendly')}
                    className="py-2.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-black cursor-pointer"
                  >
                    Amistoso Data FIFA
                  </button>
                  <button
                    disabled={state.nationalTeamPresidency.friendlyDoneThisWeek}
                    onClick={() => onOrganizeNationalTeamMatch('tournament')}
                    className="py-2.5 px-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black cursor-pointer"
                  >
                    Torneio Internacional
                  </button>
                </div>

                <button
                  onClick={onResignNationalTeam}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-300 text-[11px] font-bold cursor-pointer"
                >
                  Renunciar à Presidência da {state.nationalTeamPresidency.federationName}
                </button>
              </div>
            ) : (
              <div className="bg-[#101927] border border-emerald-500/30 rounded-2xl p-3.5 text-xs text-slate-300 leading-relaxed">
                <strong className="text-emerald-400">Presidência de Seleções (Mandato de 2 Anos):</strong> Candidate-se na eleição das federações! Se eleito na votação, você acumula o cargo junto com sua agência, ganha salário da confederação, organiza jogos internacionais e valoriza seus atletas!
              </div>
            )}

            <div className="space-y-2.5">
              {NATIONAL_TEAMS_CATALOG.map((nat) => {
                const repOk = state.agent.reputation >= nat.minReputation;
                const cashOk = state.agent.cash >= nat.campaignCost;
                const cdSeason = state.nationalTeamElectionCooldowns?.[nat.id] ?? 0;
                const blocked = cdSeason > state.season;
                const canRun = repOk && cashOk && !blocked && !state.nationalTeamPresidency;
                return (
                  <div key={nat.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-white">
                          {nat.flag} {nat.nationName} ({nat.federationName})
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Mandato 2 anos • Salário <strong className="text-emerald-400">{formatMoney(nat.weeklySalary)}/sem</strong>
                        </div>
                      </div>
                      <div className="text-right text-[10px]">
                        <div className={repOk ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          Rep {nat.minReputation}+
                        </div>
                        <div className="text-amber-300 font-black tabular-nums">
                          Campanha {formatMoney(nat.campaignCost)}
                        </div>
                      </div>
                    </div>
                    <button
                      disabled={!canRun}
                      onClick={() => onRunNationalTeamElection(nat.id)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer disabled:cursor-not-allowed"
                    >
                      {state.nationalTeamPresidency
                        ? 'Já preside uma Seleção'
                        : blocked
                          ? `Derrota recente — Tentar em ${cdSeason}`
                          : !repOk
                            ? `Requer Reputação ${nat.minReputation}`
                            : `Candidatar-se na Votação da ${nat.federationName}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : clubDivFilter === 'giants' ? (
          <div className="space-y-3">
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-3 flex items-start gap-2 text-[11px] text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>
                <strong>Processo Seletivo Rigoroso:</strong> Para presidir um gigante, além de alta Reputação e currículo de negócios, você precisa pagar a campanha, passar por uma <strong>Entrevista com os CEOs</strong> e vencer a <strong>Eleição do Conselho</strong>! Se eleito, renuncia à agência; se for mal, é demitido e recomeça do zero!
              </span>
            </div>

            {state.presidentInvites.map((inv) => {
              const target = findAnyClub(state, inv.clubId);
              const repOk = state.agent.reputation >= inv.minReputation;
              const dealsOk = state.agent.dealsClosed >= inv.minDealsClosed;
              const cashOk = state.agent.cash >= inv.campaignCost;
              const blockedSeason = state.failedElections?.[inv.clubId];
              const notBlocked = !blockedSeason || state.season >= blockedSeason;
              const unlocked = repOk && dealsOk && cashOk && notBlocked;
              const isConfirming = confirmInviteId === inv.id;

              return (
                <div
                  key={inv.id}
                  className="bg-[#101927] border border-sky-500/35 rounded-2xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <ClubBadge club={target} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-black uppercase text-sky-300">
                        {inv.isEurope ? '🌍 Gigante Europeu' : '🇧🇷 Gigante Brasileiro'} • Eleição Presidencial
                      </div>
                      <div className="text-sm font-black text-white">{inv.clubName}</div>
                      <div className="text-[11px] text-slate-400">{inv.targetDescription}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-xs bg-slate-900/80 rounded-xl p-2.5 border border-slate-800 text-center">
                    <div>
                      <div className="text-[9px] text-slate-400 uppercase">Reputação</div>
                      <div className={`font-black tabular-nums ${repOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {state.agent.reputation}/{inv.minReputation}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 uppercase">Negócios</div>
                      <div className={`font-black tabular-nums ${dealsOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {state.agent.dealsClosed}/{inv.minDealsClosed}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 uppercase">Campanha</div>
                      <div className={`font-black tabular-nums ${cashOk ? 'text-amber-300' : 'text-rose-400'}`}>
                        {formatMoney(inv.campaignCost)}
                      </div>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          onAcceptGiantInvite(inv.id);
                          setConfirmInviteId(null);
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        Iniciar Entrevista c/ CEOs ({formatMoney(inv.campaignCost)})
                      </button>
                      <button
                        onClick={() => setConfirmInviteId(null)}
                        className="px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={!unlocked}
                      onClick={() => setConfirmInviteId(inv.id)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs cursor-pointer disabled:cursor-not-allowed"
                    >
                      {!notBlocked
                        ? `Derrota recente — Tentar em ${blockedSeason}`
                        : unlocked
                          ? `🗳️ Candidatar-se + Entrevista CEO (${inv.clubName})`
                          : `Requisitos pendentes (Rep ${inv.minReputation} • ${inv.minDealsClosed} negócios)`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {list.map((club: Club) => {
              const tenPct = Math.round((club.valuation * 0.1) / 10_000) * 10_000;
              const remainingPct = 100 - club.sharesOwned;
              const buyAllCost = Math.round((club.valuation * (remainingPct / 100)) / 10_000) * 10_000;
              const squadOvr = getClubSquadOvr(club.id, state.players);
              const isOwned = state.ownedClubIds.includes(club.id);
              const minRep = getClubOwnershipMinRep(club.division);
              const repOk = state.agent.reputation >= minRep;
              const isSponsored = state.clubSponsorships.some((s) => s.clubId === club.id);
              const sponsorInfo = getClubSponsorshipCost(club.division);
              const nowAbs = getAbsoluteWeek(state.season, state.week);
              const voteCd = (state.clubBuyoutCooldowns?.[club.id] ?? 0) - nowAbs;
              const voteBlocked = voteCd > 0;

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
                          Série {getDivisionLetter(club.division)}
                        </span>
                        {club.sharesOwned > 0 && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                            {club.sharesOwned}% SEU
                          </span>
                        )}
                        {isSponsored && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300">
                            💼 PATROCINADO
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-extrabold text-white truncate mt-0.5">
                          {club.name}
                        </div>
                        <button
                          onClick={() => onInspectClubSquad(club.id)}
                          className="text-[10px] font-bold text-sky-400 hover:text-sky-300 shrink-0 cursor-pointer"
                        >
                          Ver Elenco →
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {club.city} • OVR <strong className="text-slate-200">{squadOvr}</strong> • Estádio Nv.{club.stadiumLevel} •{' '}
                        <span className={repOk ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                          Rep {minRep}+
                        </span>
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
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          disabled={state.agent.cash < tenPct || remainingPct <= 0}
                          onClick={() => onBuyShares(club.id, 10)}
                          className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 text-[11px] font-bold transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          +10% ({formatMoney(tenPct)})
                        </button>
                        <button
                          disabled={!repOk || state.agent.cash < buyAllCost || voteBlocked}
                          onClick={() => onProposeBuyoutVote(club.id)}
                          className="py-2 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          {voteBlocked
                            ? `Rejeitado (${voteCd}s)`
                            : !repOk
                              ? `Requer Rep ${minRep}`
                              : `Votar Compra 100% (${formatMoney(buyAllCost)})`}
                        </button>
                      </div>
                      {!isSponsored && !state.agent.agencyResigned && (
                        <button
                          disabled={state.agent.cash < sponsorInfo.cost || state.clubSponsorships.length >= 3}
                          onClick={() => onSponsorClub(club.id)}
                          className="w-full py-1.5 px-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-35 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          Patrocinar Clube ({formatMoney(sponsorInfo.cost)} • +{sponsorInfo.repGain} Rep & +14 Paciência)
                        </button>
                      )}
                      {!state.executivePresidency && (
                        <button
                          type="button"
                          onClick={() => onRunDomesticPresidency(club.id)}
                          className="w-full py-1.5 px-2.5 rounded-xl bg-sky-500/12 hover:bg-sky-500/25 border border-sky-500/35 text-sky-200 text-[11px] font-extrabold transition cursor-pointer"
                        >
                          🏛️ Concorrer à Presidência ({club.division === 1 ? '7 perguntas' : club.division <= 3 ? '5 perguntas' : '3 perguntas'})
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        onSelectOwnedClub(club.id);
                        setPresidentSubTab('overview');
                      }}
                      className="w-full py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/35 text-xs font-extrabold cursor-pointer"
                    >
                      Gerenciar {club.name}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  if (!managedDomesticClub) {
    return <div className="pb-6 animate-fade-in">{renderClubsMarket()}</div>;
  }

  // ===== DOMESTIC PRESIDENT / OWNER DASHBOARD =====
  const divTable = sortLeagueTable(
    state.clubs.filter((c) => c.division === managedDomesticClub.division)
  );
  const rank = divTable.findIndex((c) => c.id === managedDomesticClub.id) + 1;
  const est = getClubWeeklyNetEstimate(managedDomesticClub, state.players);
  const mySquad = state.players
    .filter((p) => p.clubId === managedDomesticClub.id)
    .sort((a, b) => b.ovr - a.ovr);

  const marketTargets = state.players
    .filter(
      (p) =>
        p.clubId !== managedDomesticClub.id &&
        p.injuredWeeks === 0 &&
        (posFilter === 'ALL' || p.position === posFilter)
    )
    .sort((a, b) => {
      if (a.isClient !== b.isClient) return a.isClient ? -1 : 1;
      return b.ovr - a.ovr;
    })
    .slice(0, 20);

  const buyerCandidates = state.clubs.filter(
    (c) => c.id !== managedDomesticClub.id && c.cash > 400_000
  );

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* Multi-Club Holding Switcher */}
      {!exec && state.ownedClubIds.length >= 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {state.ownedClubIds.map((cid) => {
            const c = state.clubs.find((x) => x.id === cid);
            if (!c) return null;
            const active = c.id === managedDomesticClub.id && presidentSubTab !== 'market_clubs';
            return (
              <button
                key={c.id}
                onClick={() => {
                  onSelectOwnedClub(c.id);
                  if (presidentSubTab === 'market_clubs') setPresidentSubTab('overview');
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#101927] text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <ClubBadge club={c} size="xs" />
                <span>{c.shortName}</span>
                <span className="text-[10px] opacity-75">S{getDivisionLetter(c.division)}</span>
              </button>
            );
          })}
          <button
            onClick={() => setPresidentSubTab('market_clubs')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              presidentSubTab === 'market_clubs'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-[#101927] text-emerald-400 border-emerald-500/35 hover:bg-emerald-500/15'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Comprar Outro
          </button>
        </div>
      )}

      {/* President Hero Header */}
      <div className="rounded-3xl bg-gradient-to-br from-amber-500/20 via-[#152236] to-[#0e1624] border border-amber-500/40 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <ClubBadge club={managedDomesticClub} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
              <Crown className="w-3.5 h-3.5" />
              {exec ? 'Presidente Contratado' : 'Dono & Presidente'} • Série{' '}
              {getDivisionLetter(managedDomesticClub.division)}
            </div>
            <h2 className="text-lg font-black text-white truncate">{managedDomesticClub.name}</h2>
            <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {rank}º lugar ({managedDomesticClub.table.points} pts) • Elenco OVR{' '}
              <strong className="text-emerald-300">{est.squadOvr}</strong>
            </div>
          </div>
        </div>

        {exec && (
          <div>
            <div className="flex justify-between text-[10px] font-bold mb-1">
              <span className="text-sky-300">Confiança do Conselho (&lt;20% = Demissão!)</span>
              <span className={exec.boardConfidence < 35 ? 'text-rose-400' : 'text-emerald-400'}>
                {exec.boardConfidence}%
              </span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full ${exec.boardConfidence < 35 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${exec.boardConfidence}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-800/80 text-center">
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Caixa Clube</div>
            <div className="text-xs font-black text-emerald-400 tabular-nums">
              {formatMoney(managedDomesticClub.cash)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Fluxo / Sem</div>
            <div className={`text-xs font-black tabular-nums ${est.net >= 0 ? 'text-sky-300' : 'text-rose-400'}`}>
              {est.net >= 0 ? '+' : ''}
              {formatMoney(est.net)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Torcida</div>
            <div className="text-xs font-black text-amber-300 tabular-nums">
              {managedDomesticClub.fanSatisfaction}%
            </div>
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'overview', label: 'Obras & Arena' },
            { id: 'cabinet', label: '🎙️ Gabinete & Liga' },
            { id: 'pitch_ops', label: '🌱 Gramado & Torcida' },
            { id: 'dept_staff', label: '👔 Diretoria & Staff' },
            { id: 'campaign', label: '📅 Campanha' },
            { id: 'events', label: 'Ingressos & Shows' },
            ...(!exec ? [{ id: 'sponsors', label: 'Patrocínios' }] : []),
            ...(!exec ? [{ id: 'president', label: 'Presidente' }] : []),
            { id: 'squad', label: `💬 Elenco (${mySquad.length})` },
            { id: 'buy', label: 'Contratar' },
            { id: 'coach', label: 'Técnico' },
            { id: 'market_clubs', label: 'Bolsa' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPresidentSubTab(tab.id as typeof presidentSubTab)}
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

      {/* ===== V16: GABINETE DO PRESIDENTE — CONSELHOS, ESPORRO NO TÉCNICO & GUERRA C/ A LIGA! ===== */}
      {presidentSubTab === 'cabinet' &&
        renderPresidentCabinetPanel(
          managedDomesticClub.name,
          'CBF / Brasileirão',
          managedDomesticClub.coach.name,
          managedDomesticClub.coach.style,
          managedDomesticClub.coach.rating
        )}

      {/* ===== V13: GRAMADO, IRRIGAÇÃO & TORCIDA (SAF & EXEC DOMÉSTICO) ===== */}
      {presidentSubTab === 'pitch_ops' &&
        renderPitchAndFansPanel(
          managedDomesticClub.name,
          managedDomesticClub.pitchOps ?? createDefaultPitchOps(managedDomesticClub.division === 1 ? 3 : 2),
          managedDomesticClub.fanSatisfaction,
          false
        )}

      {/* ===== V13: PROFISSIONAIS & DIRETORIA DO CLUBE ===== */}
      {presidentSubTab === 'dept_staff' &&
        renderClubStaffPanel(
          managedDomesticClub.name,
          managedDomesticClub.deptStaff ?? [],
          false,
          {
            name: managedDomesticClub.coach.name,
            rating: managedDomesticClub.coach.rating,
            style: managedDomesticClub.coach.style,
          }
        )}

      {/* ===== V12: CAMPANHA COMPLETA DO CLUBE — TODAS AS RODADAS & PRÓXIMOS JOGOS! ===== */}
      {presidentSubTab === 'campaign' && (() => {
        const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
        const playedMatches = (state.seasonMatches ?? [])
          .filter(
            (m) =>
              m.homeId === managedDomesticClub.id || m.awayId === managedDomesticClub.id
          )
          .sort((a, b) => b.round - a.round);

        const sched =
          managedDomesticClub.division === 1
            ? state.scheduleA
            : managedDomesticClub.division === 2
              ? state.scheduleB
              : managedDomesticClub.division === 3
                ? state.scheduleC
                : state.scheduleD;
        const maxPlayedRound = playedMatches.reduce((mx, m) => Math.max(mx, m.round), 0);
        const upcoming = sched
          .map((pairs, idx) => {
            const pair = pairs.find(
              ([h, a]) => h === managedDomesticClub.id || a === managedDomesticClub.id
            );
            return pair ? { round: idx + 1, homeId: pair[0], awayId: pair[1] } : null;
          })
          .filter((x): x is { round: number; homeId: string; awayId: string } =>
            Boolean(x && x.round > maxPlayedRound)
          )
          .slice(0, 5);

        const t = managedDomesticClub.table;
        const winPct =
          t.played > 0 ? Math.round((t.points / (t.played * 3)) * 100) : 0;

        return (
          <div className="space-y-3">
            <div className="bg-[#101927] border border-emerald-500/35 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black uppercase text-emerald-300">
                  Campanha do {managedDomesticClub.name} ({state.season})
                </div>
                <span className="text-[11px] font-black text-amber-300">
                  {rank}º na Série {getDivisionLetter(managedDomesticClub.division)} • {winPct}% aprov.
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                <div className="bg-slate-900 rounded-xl py-2">
                  <div className="text-[9px] text-slate-400">PTS</div>
                  <div className="font-black text-amber-300 tabular-nums">{t.points}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-2">
                  <div className="text-[9px] text-slate-400">JOGOS</div>
                  <div className="font-black text-white tabular-nums">{t.played}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-2">
                  <div className="text-[9px] text-emerald-400">VIT</div>
                  <div className="font-black text-emerald-400 tabular-nums">{t.won}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-2">
                  <div className="text-[9px] text-amber-300">EMP</div>
                  <div className="font-black text-amber-300 tabular-nums">{t.drawn}</div>
                </div>
                <div className="bg-slate-900 rounded-xl py-2">
                  <div className="text-[9px] text-rose-400">DER</div>
                  <div className="font-black text-rose-400 tabular-nums">{t.lost}</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 pt-1">
                <span>
                  Gols Pró: <strong className="text-white">{t.gf}</strong> • Gols Contra:{' '}
                  <strong className="text-white">{t.ga}</strong>
                </span>
                <span>
                  Saldo:{' '}
                  <strong className={t.gf - t.ga >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {t.gf - t.ga >= 0 ? '+' : ''}
                    {t.gf - t.ga}
                  </strong>
                </span>
              </div>
            </div>

            {/* V14: Tabela de Classificação Completa da Divisão! */}
            <div className="bg-[#101927] border border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-3 py-2 bg-slate-900/70 border-b border-slate-800 flex items-center justify-between text-[10px] font-black uppercase">
                <span className="text-amber-300">
                  🏆 Tabela de Classificação • Série {getDivisionLetter(managedDomesticClub.division)}
                </span>
                <span className="text-slate-400">G4 / Z-Rebaixamento</span>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[9px] font-bold uppercase text-slate-400 bg-slate-900/80 border-b border-slate-800">
                    <th className="py-1.5 pl-2.5 w-6">#</th>
                    <th className="py-1.5">Clube</th>
                    <th className="py-1.5 text-center w-6">J</th>
                    <th className="py-1.5 text-center w-6">V</th>
                    <th className="py-1.5 text-center w-6">E</th>
                    <th className="py-1.5 text-center w-6">D</th>
                    <th className="py-1.5 text-center w-7">SG</th>
                    <th className="py-1.5 pr-2.5 text-right w-8">P</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-[11px]">
                  {divTable.map((tc, idx) => {
                    const pos = idx + 1;
                    const gd = tc.table.gf - tc.table.ga;
                    const isMine = tc.id === managedDomesticClub.id;
                    const zoneColor =
                      pos === 1
                        ? 'text-amber-300'
                        : pos <= (managedDomesticClub.division === 1 ? 4 : 3)
                          ? 'text-emerald-400'
                          : managedDomesticClub.division !== 4 && pos >= 10
                            ? 'text-rose-400'
                            : 'text-slate-400';
                    return (
                      <tr
                        key={tc.id}
                        onClick={() => onInspectClubSquad(tc.id)}
                        className={`cursor-pointer transition ${
                          isMine ? 'bg-amber-500/15 hover:bg-amber-500/25' : 'hover:bg-slate-800/50'
                        }`}
                      >
                        <td className={`py-1.5 pl-2.5 font-black tabular-nums ${zoneColor}`}>{pos}</td>
                        <td className="py-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <ClubBadge club={tc} size="xs" />
                            <span
                              className={`truncate ${
                                isMine ? 'font-black text-amber-300' : 'font-semibold text-slate-200'
                              }`}
                            >
                              {tc.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-1.5 text-center text-slate-400 tabular-nums">{tc.table.played}</td>
                        <td className="py-1.5 text-center text-slate-300 tabular-nums">{tc.table.won}</td>
                        <td className="py-1.5 text-center text-slate-400 tabular-nums">{tc.table.drawn}</td>
                        <td className="py-1.5 text-center text-slate-400 tabular-nums">{tc.table.lost}</td>
                        <td className="py-1.5 text-center text-slate-400 tabular-nums">
                          {gd > 0 ? `+${gd}` : gd}
                        </td>
                        <td className="py-1.5 pr-2.5 text-right font-black text-white tabular-nums">
                          {tc.table.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Próximos Jogos */}
            {upcoming.length > 0 && (
              <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <div className="text-[11px] font-black uppercase text-sky-300">
                  Próximas Rodadas no Calendário
                </div>
                <div className="space-y-1.5">
                  {upcoming.map((u) => {
                    const h = clubMap.get(u.homeId);
                    const a = clubMap.get(u.awayId);
                    return (
                      <div
                        key={u.round}
                        className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <span className="text-[10px] font-black text-slate-400">
                          Rod. {u.round}
                        </span>
                        <span className="font-bold text-white truncate px-2">
                          {h?.name ?? u.homeId} × {a?.name ?? u.awayId}
                        </span>
                        <span className="text-[10px] text-sky-300 font-bold shrink-0">
                          {u.homeId === managedDomesticClub.id ? 'Casa' : 'Fora'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Todas as Rodadas Disputadas */}
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <div className="text-[11px] font-black uppercase text-white">
                Todos os Jogos da Temporada ({playedMatches.length} rodadas)
              </div>
              {playedMatches.length === 0 ? (
                <div className="text-xs text-slate-400 py-3 text-center">
                  Nenhuma rodada do campeonato disputada ainda nesta temporada. Avance a semana!
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-0.5">
                  {playedMatches.map((m) => {
                    const h = clubMap.get(m.homeId);
                    const a = clubMap.get(m.awayId);
                    const isHome = m.homeId === managedDomesticClub.id;
                    const myG = isHome ? m.homeGoals : m.awayGoals;
                    const oppG = isHome ? m.awayGoals : m.homeGoals;
                    const res = myG > oppG ? 'V' : myG === oppG ? 'E' : 'D';
                    return (
                      <div
                        key={`${m.round}_${m.homeId}_${m.awayId}`}
                        className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-[10px] font-black text-slate-400 shrink-0 w-10">
                          R{m.round}
                        </span>
                        <div className="flex-1 flex items-center justify-center gap-1.5 min-w-0">
                          <span
                            className={`truncate text-right flex-1 ${
                              isHome ? 'font-black text-white' : 'text-slate-300'
                            }`}
                          >
                            {h?.shortName ?? m.homeId}
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-slate-950 font-black text-white tabular-nums shrink-0">
                            {m.homeGoals} × {m.awayGoals}
                          </span>
                          <span
                            className={`truncate text-left flex-1 ${
                              !isHome ? 'font-black text-white' : 'text-slate-300'
                            }`}
                          >
                            {a?.shortName ?? m.awayId}
                          </span>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-lg font-black text-[10px] flex items-center justify-center shrink-0 ${
                            res === 'V'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : res === 'E'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {res}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ===== RECEITAS SEMANAIS, PREÇO DO INGRESSO, PROMOÇÕES & SHOWS ===== */}
      {presidentSubTab === 'events' && (
        <div className="space-y-3">
          {/* V8: CONTROLE DO PREÇO DO INGRESSO PELO DONO DO CLUBE! */}
          {!exec && (() => {
            const eco = computeTicketEconomics(managedDomesticClub);
            return (
              <div className="bg-[#101927] border border-amber-500/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Ticket className="w-4 h-4" />
                    Preço do Ingresso no Estádio
                  </div>
                  <span className="text-sm font-black text-white tabular-nums">
                    R$ {eco.price}
                  </span>
                </div>

                <input
                  type="range"
                  min={20}
                  max={220}
                  step={5}
                  value={eco.price}
                  onChange={(e) => onSetTicketPrice(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />

                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: 'Popular', val: Math.max(20, Math.round((eco.idealPrice * 0.65) / 5) * 5) },
                    { label: 'Ideal', val: eco.idealPrice },
                    { label: 'Alto', val: Math.round((eco.idealPrice * 1.35) / 5) * 5 },
                    { label: 'VIP', val: Math.min(220, Math.round((eco.idealPrice * 1.8) / 5) * 5) },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => onSetTicketPrice(preset.val)}
                      className={`py-1.5 rounded-lg text-[10px] font-black cursor-pointer ${
                        eco.price === preset.val
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {preset.label} (R${preset.val})
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-slate-900 rounded-xl p-2.5 border border-slate-800 text-[11px]">
                  <div>
                    <div className="text-[9px] text-slate-400 uppercase">Ocupação</div>
                    <div className={`font-black tabular-nums ${eco.occupancyPct >= 80 ? 'text-emerald-400' : eco.occupancyPct < 50 ? 'text-rose-400' : 'text-amber-300'}`}>
                      {eco.occupancyPct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 uppercase">Público Est.</div>
                    <div className="font-black text-white tabular-nums">
                      {eco.attendance.toLocaleString('pt-BR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 uppercase">Bilheteria/Jogo</div>
                    <div className="font-black text-emerald-400 tabular-nums">
                      {formatMoney(eco.matchdayRevenue)}
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-slate-400 flex items-center justify-between">
                  <span>Clima arquibancada: <strong className="text-slate-200">{eco.statusLabel}</strong></span>
                  <span>Ideal Série {getDivisionLetter(managedDomesticClub.division)}: R$ {eco.idealPrice}</span>
                </div>
              </div>
            );
          })()}

          {/* Interactive Weekly Revenue & Attendance Campaigns (V7!) */}
          <div className="bg-[#101927] border border-emerald-500/35 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Promoções de Estádio & Renda Semanal
              </div>
              {state.clubEventUsedThisWeek && (
                <span className="text-[10px] font-bold text-slate-500">Usado esta sem ✓</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
                Renda Promo Fixa: <strong className="text-emerald-400">+{formatMoney(managedDomesticClub.weeklyPromoIncome ?? 0)}/sem</strong>
              </span>
              {(managedDomesticClub.ticketPromoBoostWeeks ?? 0) > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                  Casa Cheia ativa: {managedDomesticClub.ticketPromoBoostWeeks} sem
                </span>
              )}
              {managedDomesticClub.president && (
                <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-bold">
                  Bônus Pres.: +{Math.round(managedDomesticClub.president.commercialBonus * 100)}%
                </span>
              )}
            </div>

            <div className="space-y-2">
              {CLUB_REVENUE_CAMPAIGNS.map((camp) => {
                const needStad = camp.minStadiumLevel && managedDomesticClub.stadiumLevel < camp.minStadiumLevel;
                const cantAfford = managedDomesticClub.cash < camp.cost;
                return (
                  <button
                    key={camp.id}
                    disabled={state.clubEventUsedThisWeek || Boolean(needStad) || cantAfford}
                    onClick={() => onRunClubRevenueCampaign(camp.id)}
                    className="w-full text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-800 flex items-center justify-between gap-2.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-white">{camp.title}</span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                          {camp.tag}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{camp.subtitle}</div>
                    </div>
                    <span className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black shrink-0 tabular-nums">
                      {needStad ? `Est. Nv.${camp.minStadiumLevel}` : formatMoney(camp.cost)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {renderEventsPanel(managedDomesticClub.name, false)}
        </div>
      )}

      {/* ===== V9: PATROCINADORES DO CLUBE (DONO OU PRESIDENTE ESCOLHE!) ===== */}
      {presidentSubTab === 'sponsors' && !exec && (() => {
        const activeDeals = managedDomesticClub.sponsorDeals ?? [];
        const availableOffers =
          (state.clubSponsorOffers ?? []).length > 0
            ? state.clubSponsorOffers
            : generateClubSponsorOffersForClub(managedDomesticClub);
        const totalDealsWeekly = activeDeals.reduce((s, d) => s + d.weeklyIncome, 0);

        return (
          <div className="space-y-3">
            <div className="bg-[#101927] border border-emerald-500/35 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                    Comercial & Patrocinadores ({activeDeals.length}/4 espaços)
                  </div>
                  <div className="text-sm font-black text-white mt-0.5">
                    +{formatMoney(totalDealsWeekly)}/sem em contratos ativos
                  </div>
                </div>
                <button
                  onClick={onRefreshClubSponsorOffers}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                >
                  Novas Propostas
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Escolha você mesmo os patrocinadores do clube ou delegue ao <strong>Presidente contratado</strong> (presidentes de perfil Comercial conseguem contratos até +15% melhores!).
              </p>

              <button
                disabled={!managedDomesticClub.president || activeDeals.length >= 4}
                onClick={onDelegateSponsorsToPresident}
                className="w-full py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs cursor-pointer disabled:cursor-not-allowed"
              >
                {!managedDomesticClub.president
                  ? 'Contrate um Presidente na aba Presidente para delegar'
                  : activeDeals.length >= 4
                    ? 'Todos os 4 espaços comerciais já preenchidos ✓'
                    : `Deixar Presidente ${managedDomesticClub.president.name} Escolher Patrocinadores`}
              </button>
            </div>

            {activeDeals.length > 0 && (
              <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-extrabold uppercase text-slate-300">
                    Contratos Ativos no {managedDomesticClub.shortName}
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(state.activeEvent)}
                    onClick={onLaunchSponsorCampaign}
                    className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-[10px] font-black cursor-pointer"
                  >
                    📺 Campanha da Marca (CEO)
                  </button>
                </div>
                {(managedDomesticClub.nextMatchPenalty ?? 0) > 0 && (
                  <div className="text-[10px] font-bold text-rose-300 bg-rose-500/12 border border-rose-500/35 rounded-lg px-2.5 py-1.5">
                    ⚠️ Elenco desgastado por campanha publicitária para a próxima rodada!
                  </div>
                )}
                {(managedDomesticClub.nextMatchBoost ?? 0) > 0 && (
                  <div className="text-[10px] font-bold text-emerald-300 bg-emerald-500/12 border border-emerald-500/35 rounded-lg px-2.5 py-1.5">
                    🔥 Elenco blindado e focado: bônus de força na próxima rodada!
                  </div>
                )}
                {activeDeals.map((d) => (
                  <div key={d.id} className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs">
                    <div>
                      <div className="font-extrabold text-white">{d.brand}</div>
                      <div className="text-[10px] text-slate-400">
                        {SPONSOR_SLOT_LABELS[d.slot]} • {d.seasonsRemaining} temp. • {d.chosenBy === 'president' ? 'Fechado pelo Presidente' : 'Escolhido pelo Dono'}
                      </div>
                    </div>
                    <span className="font-black text-emerald-400 tabular-nums shrink-0">
                      +{formatMoney(d.weeklyIncome)}/s
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                Propostas de Patrocínio Disponíveis
              </div>
              {availableOffers.map((off) => {
                const alreadySlot = activeDeals.some((d) => d.slot === off.slot);
                return (
                  <div key={off.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-sky-300">
                        {SPONSOR_SLOT_LABELS[off.slot]}
                      </div>
                      <div className="text-sm font-extrabold text-white truncate">{off.brand}</div>
                      <div className="text-[11px] text-emerald-400 font-bold tabular-nums">
                        +{formatMoney(off.upfrontBonus)} luvas • +{formatMoney(off.weeklyIncome)}/sem ({off.seasonsRemaining} temp.)
                      </div>
                    </div>
                    <button
                      onClick={() => onSignClubSponsorDeal(off)}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black shrink-0 cursor-pointer"
                    >
                      {alreadySlot ? 'Substituir' : 'Assinar'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ===== ESCOLHER PRESIDENTE DO CLUBE & ELEIÇÃO BIENAL (V7!) ===== */}
      {presidentSubTab === 'president' && !exec && (
        <div className="space-y-3">
          <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                Presidência do {managedDomesticClub.name}
              </div>
              <span className="text-[10px] font-bold text-slate-400">
                Eleição Sócios: Temp. {managedDomesticClub.nextElectionSeason ?? state.season + 2}
              </span>
            </div>

            {managedDomesticClub.president ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-base font-black text-white">
                      {managedDomesticClub.president.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      Perfil: <strong className="text-slate-200">{managedDomesticClub.president.style}</strong> •{' '}
                      {managedDomesticClub.president.electedByMembers ? 'Eleito pelos Sócios' : 'Nomeado pela SAF'}
                    </div>
                    <div className="text-[11px] text-emerald-400 font-bold mt-0.5 tabular-nums">
                      +{Math.round(managedDomesticClub.president.commercialBonus * 100)}% Receita Comercial • Salário{' '}
                      {formatMoney(managedDomesticClub.president.monthlyWage)}/mês
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-black text-amber-300 tabular-nums shrink-0">
                    {managedDomesticClub.president.rating}
                  </div>
                </div>
                <button
                  onClick={onDismissClubPresident}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
                >
                  Dispensar Executivo e Assumir Diretamente (Sem salário extra)
                </button>
              </div>
            ) : (
              <div className="text-xs text-slate-300 leading-relaxed">
                Atualmente você preside o clube diretamente (sem custo salarial). Contrate um <strong>Presidente Executivo</strong> abaixo conforme o orçamento salarial do clube para multiplicar receitas comerciais e apoio da torcida! A cada <strong>2 temporadas</strong>, os sócios convocam eleição e você decide se aceita ou intervém.
              </div>
            )}
          </div>

          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            Candidatos a Presidente Disponíveis (Escolha pelo salário e perfil)
          </div>

          <div className="space-y-2">
            {(state.presidentMarket ?? []).map((cand) => {
              const cost = cand.monthlyWage;
              return (
                <div
                  key={cand.id}
                  className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(cand.rating)}`}>
                      {cand.rating}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">{cand.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {cand.style} • +{Math.round(cand.commercialBonus * 100)}% receita • +{cand.fanBonus} torcida/mês
                      </div>
                      <div className="text-[10px] text-amber-300 font-bold tabular-nums">
                        Salário: {formatMoney(cand.monthlyWage)}/mês
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={managedDomesticClub.cash < cost}
                    onClick={() => onHireClubPresident(cand.id)}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer disabled:cursor-not-allowed"
                  >
                    Contratar
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== OVERVIEW & FACILITIES ===== */}
      {presidentSubTab === 'overview' && (
        <div className="space-y-3">
          {!exec && (
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Movimentação Financeira (Agência ↔ Clube)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={state.agent.cash < 250_000}
                  onClick={() => onTransferFunds(250_000, 'inject')}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpCircle className="w-4 h-4" />
                  Aportar R$ 250k
                </button>
                <button
                  disabled={managedDomesticClub.cash < 250_000}
                  onClick={() => onTransferFunds(250_000, 'withdraw')}
                  className="py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowDownCircle className="w-4 h-4" />
                  Retirar R$ 250k
                </button>
              </div>
            </div>
          )}

          <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Infraestrutura & Expansão do Estádio
            </div>
            {(
              [
                {
                  key: 'stadium' as const,
                  label: managedDomesticClub.customStadiumName
                    ? `${managedDomesticClub.customStadiumName} (${(managedDomesticClub.customStadiumCapacity ?? 62_000).toLocaleString('pt-BR')} lug.)`
                    : `Estádio (${STADIUM_CAPACITIES[managedDomesticClub.stadiumLevel]})`,
                  desc: 'Aumenta público, bilheteria e lucro de mega shows',
                  level: managedDomesticClub.stadiumLevel,
                  icon: <Building className="w-4 h-4 text-amber-400" />,
                },
                {
                  key: 'training' as const,
                  label: 'Centro de Treinamento',
                  desc: 'Melhora desempenho em campo e evolução dos atletas',
                  level: managedDomesticClub.trainingLevel,
                  icon: <Dumbbell className="w-4 h-4 text-emerald-400" />,
                },
                {
                  key: 'youth' as const,
                  label: 'Categorias de Base',
                  desc: 'Revela promessas de 17 anos com maior potencial',
                  level: managedDomesticClub.youthLevel,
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
                        {f.label} <span className="text-emerald-400">Nv.{f.level}/5</span>
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight">{f.desc}</div>
                    </div>
                  </div>
                  {f.level < 5 ? (
                    <button
                      disabled={managedDomesticClub.cash < cost}
                      onClick={() => onUpgradeFacility(f.key)}
                      className="px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer"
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

            <button
              disabled={managedDomesticClub.cash < 90_000}
              onClick={onPromoteYouth}
              className="w-full py-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 border border-sky-500/35 text-sky-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              Promover Joia da Base (R$ 90 mil do clube)
            </button>
          </div>

          {/* V9: INFRAESTRUTURA COMPLEMENTAR (ESTACIONAMENTO, DEPTO. MÉDICO & LOJA/MUSEU) */}
          {!exec && (
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Complexo do Clube (Estacionamento, Médico & Loja)
              </div>
              {(
                [
                  {
                    key: 'parking' as const,
                    label: 'Estacionamento & Acesso VIP',
                    desc: '+Ocupação do estádio e +R$ 12k/sem fixos por nível',
                    level: managedDomesticClub.parkingLevel ?? 1,
                    icon: <Car className="w-4 h-4 text-sky-400" />,
                  },
                  {
                    key: 'medical' as const,
                    label: 'Depto. Médico & Fisiologia',
                    desc: 'Reduz lesões e acelera recuperação física do elenco',
                    level: managedDomesticClub.medicalLevel ?? 1,
                    icon: <HeartPulse className="w-4 h-4 text-rose-400" />,
                  },
                  {
                    key: 'store' as const,
                    label: 'Loja Oficial & Museu do Clube',
                    desc: 'Gera +R$ 16k/sem fixos em produtos e visitas por nível',
                    level: managedDomesticClub.storeLevel ?? 1,
                    icon: <ShoppingBag className="w-4 h-4 text-emerald-400" />,
                  },
                ]
              ).map((f) => {
                const cost = getExtraFacilityUpgradeCost(f.level);
                return (
                  <div key={f.key} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                        {f.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white">
                          {f.label} <span className="text-emerald-400">Nv.{f.level}/5</span>
                        </div>
                        <div className="text-[10px] text-slate-400 leading-tight">{f.desc}</div>
                      </div>
                    </div>
                    {f.level < 5 ? (
                      <button
                        disabled={managedDomesticClub.cash < cost}
                        onClick={() => onUpgradeExtraFacility(f.key)}
                        className="px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer"
                      >
                        {formatMoney(cost)}
                      </button>
                    ) : (
                      <span className="text-[10px] font-black text-emerald-400 px-2 py-1 rounded bg-emerald-500/15">MÁX</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* V9: COMPRAR TERRENO E CONSTRUIR NOVO ESTÁDIO PRÓPRIO! */}
          {!exec && (
            <div className="bg-[#101927] border border-amber-500/35 rounded-2xl p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Building className="w-4 h-4" />
                Terreno & Construção de Novo Estádio
              </div>
              {managedDomesticClub.newStadiumProject?.stage === 'completed' ? (
                <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-xl p-3 text-xs text-emerald-200">
                  <strong>{managedDomesticClub.customStadiumName}</strong> inaugurada com sucesso! Capacidade atual:{' '}
                  <strong>{(managedDomesticClub.customStadiumCapacity ?? 62_000).toLocaleString('pt-BR')} lugares</strong>!
                </div>
              ) : managedDomesticClub.newStadiumProject?.stage === 'building' ? (
                <div className="space-y-2">
                  <div className="text-xs text-white font-bold">
                    Obras em andamento: {managedDomesticClub.newStadiumProject.arenaName} (
                    {managedDomesticClub.newStadiumProject.targetCapacity.toLocaleString('pt-BR')} lugares)
                  </div>
                  <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{
                        width: `${Math.round(
                          ((managedDomesticClub.newStadiumProject.totalBuildWeeks -
                            managedDomesticClub.newStadiumProject.weeksRemaining) /
                            managedDomesticClub.newStadiumProject.totalBuildWeeks) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-amber-300 font-bold">
                    Faltam {managedDomesticClub.newStadiumProject.weeksRemaining} semana(s) para a inauguração!
                  </div>
                </div>
              ) : managedDomesticClub.newStadiumProject?.stage === 'land_bought' ? (
                <div className="space-y-2">
                  <div className="text-xs text-slate-300">
                    Terreno comprado para a <strong className="text-white">{managedDomesticClub.newStadiumProject.arenaName}</strong> (
                    {managedDomesticClub.newStadiumProject.targetCapacity.toLocaleString('pt-BR')} lugares). Inicie a obra usando o caixa do clube:
                  </div>
                  <button
                    disabled={managedDomesticClub.cash < managedDomesticClub.newStadiumProject.buildCost}
                    onClick={onStartStadiumBuild}
                    className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-xs cursor-pointer"
                  >
                    Iniciar Construção ({formatMoney(managedDomesticClub.newStadiumProject.buildCost)} • {managedDomesticClub.newStadiumProject.totalBuildWeeks} sem)
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Compre um terreno urbano próprio e construa uma Nova Arena moderna de até <strong>115.000 lugares</strong> para multiplicar a bilheteria do clube!
                  </p>
                  <input
                    type="text"
                    maxLength={28}
                    value={arenaNameInput}
                    onChange={(e) => setArenaNameInput(e.target.value)}
                    placeholder={`Nome da Nova Arena (ex.: Arena ${managedDomesticClub.name})`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  {STADIUM_LAND_TIERS.map((tier, idx) => (
                    <div key={tier.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white">{tier.tierName}</div>
                        <div className="text-[10px] text-slate-400">
                          Obra posterior: {formatMoney(tier.buildCost)} ({tier.buildWeeks} sem)
                        </div>
                      </div>
                      <button
                        disabled={managedDomesticClub.cash < tier.landCost}
                        onClick={() => onBuyStadiumLand(idx, arenaNameInput || undefined)}
                        className="px-2.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[10px] font-black shrink-0 tabular-nums cursor-pointer"
                      >
                        Terreno {formatMoney(tier.landCost)}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {exec ? (
            <button
              onClick={onResignExecutive}
              className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Pedir Demissão & Reabrir Agência do Zero
            </button>
          ) : (
            <div className="bg-[#101927] border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-300">Valor de Mercado do Clube</div>
                <div className="text-sm font-black text-amber-300 tabular-nums">
                  {formatMoney(managedDomesticClub.valuation)}
                </div>
              </div>
              <button
                onClick={() => onSellShares(managedDomesticClub.id, 100)}
                className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
              >
                Vender Clube
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===== SQUAD ===== */}
      {presidentSubTab === 'squad' && (
        <div className="space-y-2.5">
          {mySquad.map((p: Player) => (
            <div key={p.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(p.ovr)}`}>
                {p.ovr}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(p.position)}`}>
                    {p.position}
                  </span>
                  <span className="text-xs font-extrabold text-white truncate">{p.name}</span>
                  {p.isRealPlayer && (
                    <span className="text-[9px] font-black px-1 rounded bg-amber-400/20 text-amber-300">REAL</span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {p.age}a • POT {p.pot} • {formatMoney(p.monthlyWage)}/m •{' '}
                  <strong className="text-amber-300">{formatMoney(p.marketValue)}</strong>
                  {p.pendingAgentDecision && (
                    <span className="ml-1.5 text-amber-300 font-bold">⏳ Falando c/ Empresário</span>
                  )}
                  {p.wantsTransfer && (
                    <span className="ml-1.5 text-rose-400 font-bold">🚨 Quer Sair</span>
                  )}
                </div>
                <div className="text-[10px] font-bold mt-1 tabular-nums flex items-center gap-2 flex-wrap">
                  <span className="text-slate-300">⚽ {p.seasonStats.matches}J</span>
                  <span className="text-emerald-400">🥅 {p.seasonStats.goals}G</span>
                  <span className="text-sky-300">🎯 {p.seasonStats.assists}A</span>
                  <span className="text-amber-300">
                    ★ {getAvgRating(p) > 0 ? getAvgRating(p).toFixed(1) : '—'}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectPlayerHistory(p.id)}
                  className="px-2 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/35 text-indigo-200 text-[10px] font-black cursor-pointer"
                >
                  📊 Relatório
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPresidentTalk(p.id)}
                  className="px-2 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer"
                >
                  💬 Reunião IA
                </button>
                {!p.isClient && !state.agent.agencyResigned && (
                  <button
                    onClick={() => onSignOwnClubPlayerAsClient(p.id)}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-bold cursor-pointer"
                  >
                    Agenciar
                  </button>
                )}
                {mySquad.length > 11 && buyerCandidates.length > 0 && (
                  <button
                    onClick={() => {
                      const buyer = buyerCandidates[Math.floor(Math.random() * buyerCandidates.length)];
                      onClubSellPlayer(p.id, buyer.id);
                    }}
                    className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[10px] font-bold cursor-pointer"
                  >
                    Vender
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== BUY PLAYERS ===== */}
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
            Contrate estrelas reais ou atletas da sua agência!
          </div>

          <div className="space-y-2.5">
            {marketTargets.map((p) => {
              const currClub = findAnyClub(state, p.clubId);
              return (
                <div
                  key={p.id}
                  className={`bg-[#101927] border rounded-2xl p-3 flex items-center gap-3 ${
                    p.isClient ? 'border-emerald-500/40' : 'border-slate-800'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(p.ovr)}`}>
                    {p.ovr}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(p.position)}`}>
                        {p.position}
                      </span>
                      <span className="text-xs font-extrabold text-white truncate">{p.name}</span>
                      {p.isRealPlayer && (
                        <span className="text-[9px] font-black px-1 rounded bg-amber-400/20 text-amber-300">REAL</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {currClub ? currClub.name : 'Livre'} • {p.age}a •{' '}
                      <strong className="text-amber-300">{formatMoney(p.marketValue)}</strong>
                    </div>
                  </div>
                  <button
                    disabled={isNegotiationBlocked(
                      state,
                      getNegotiationBlockKey('club_buy_player', p.id, managedDomesticClub.id)
                    )}
                    onClick={() => onClubBuyPlayer(p.id)}
                    className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black flex items-center gap-1 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    {isNegotiationBlocked(
                      state,
                      getNegotiationBlockKey('club_buy_player', p.id, managedDomesticClub.id)
                    )
                      ? 'Cancelada'
                      : 'Negociar'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== COACH ===== */}
      {presidentSubTab === 'coach' && (
        <div className="space-y-3">
          <div className="bg-[#101927] border border-emerald-500/35 rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1 mb-1">
              <UserCog className="w-3.5 h-3.5" />
              Técnico Atual
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-base font-black text-white">{managedDomesticClub.coach.name}</div>
                <div className="text-xs text-slate-400">
                  Estilo: <strong className="text-slate-200">{managedDomesticClub.coach.style}</strong> •{' '}
                  {formatMoney(managedDomesticClub.coach.monthlyWage)}/mês
                </div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center font-black text-emerald-300 tabular-nums">
                {managedDomesticClub.coach.rating}
              </div>
            </div>
          </div>

          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Técnicos Disponíveis
          </div>

          <div className="space-y-2.5">
            {state.coachMarket.map((coach) => {
              const fee = coach.monthlyWage * 2;
              return (
                <div key={coach.id} className="bg-[#101927] border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(coach.rating)}`}>
                      {coach.rating}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">{coach.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {coach.style} • {formatMoney(coach.monthlyWage)}/mês
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={managedDomesticClub.cash < fee}
                    onClick={() => onHireCoach(coach.id)}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-black shrink-0 tabular-nums cursor-pointer"
                  >
                    {formatMoney(fee)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {presidentSubTab === 'market_clubs' && renderClubsMarket()}
    </div>
  );
};
