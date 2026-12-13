import {
  ClubDepartmentRole,
  ClubDepartmentStaff,
  ClubPitchOps,
  ClubPitchStyle,
  CoachStyle,
  GameState,
  Player,
  PresidentPlayerTalkSession,
  PresidentTalkTone,
  WEEKS_PER_SEASON,
} from './types';
import { clamp, findAnyClub, formatMoney, uid } from './format';
import { createDefaultPitchOps } from './storage';
import { addXp } from './negotiation';

// =========================================================================
// 1. MERCADO DE PROFISSIONAIS DO CLUBE (DIRETOR, AUXILIAR, PREPARADOR, SCOUT & TÉCNICOS ELITE)
// =========================================================================

export const CLUB_DEPT_ROLE_LABELS: Record<ClubDepartmentRole, string> = {
  diretor_esportivo: 'Diretor Esportivo',
  auxiliar_tecnico: 'Auxiliar Técnico',
  preparador_fisico: 'Preparador Físico',
  chefe_scout: 'Chefe de Scout',
};

export interface ClubStaffCandidate {
  id: string;
  role: ClubDepartmentRole;
  name: string;
  rating: number;
  hireCost: number;
  weeklySalary: number;
  specialty: string;
}

export const CLUB_STAFF_CANDIDATES: ClubStaffCandidate[] = [
  // Diretores Esportivos
  {
    id: 'stf_dir_1',
    role: 'diretor_esportivo',
    name: 'Rodrigo Caetano Jr.',
    rating: 78,
    hireCost: 140_000,
    weeklySalary: 14_000,
    specialty: 'Mercado Sul-Americano • -10% custo em renovações',
  },
  {
    id: 'stf_dir_2',
    role: 'diretor_esportivo',
    name: 'Txiki Begiristain',
    rating: 93,
    hireCost: 950_000,
    weeklySalary: 52_000,
    specialty: 'Elite UEFA • +15% sucesso em reuniões com estrelas',
  },
  {
    id: 'stf_dir_3',
    role: 'diretor_esportivo',
    name: 'Monchi Rodríguez',
    rating: 88,
    hireCost: 520_000,
    weeklySalary: 32_000,
    specialty: 'Compra barato e vende caro • +Confiança do Conselho',
  },
  // Auxiliares Técnicos
  {
    id: 'stf_aux_1',
    role: 'auxiliar_tecnico',
    name: 'Matheus Bachi',
    rating: 76,
    hireCost: 110_000,
    weeklySalary: 11_000,
    specialty: 'Bola parada e vestiário unido (+3 Moral semanal)',
  },
  {
    id: 'stf_aux_2',
    role: 'auxiliar_tecnico',
    name: 'Juanma Lillo',
    rating: 91,
    hireCost: 720_000,
    weeklySalary: 42_000,
    specialty: 'Jogo posicional elite (+Força tática em campo)',
  },
  {
    id: 'stf_aux_3',
    role: 'auxiliar_tecnico',
    name: 'Davide Ancelotti',
    rating: 89,
    hireCost: 610_000,
    weeklySalary: 36_000,
    specialty: 'Gestão de estrelas e vestiário de Champions',
  },
  // Preparadores Físicos
  {
    id: 'stf_fis_1',
    role: 'preparador_fisico',
    name: 'Fábio Mahseredjian',
    rating: 82,
    hireCost: 180_000,
    weeklySalary: 16_000,
    specialty: 'Prevenção muscular • Reduz lesões no elenco',
  },
  {
    id: 'stf_fis_2',
    role: 'preparador_fisico',
    name: 'Antonio Pintus',
    rating: 95,
    hireCost: 850_000,
    weeklySalary: 48_000,
    specialty: 'Método Máscara Elite • Elenco voa nos 90 min (-50% lesões)',
  },
  {
    id: 'stf_fis_3',
    role: 'preparador_fisico',
    name: 'Paulo Paixão Neto',
    rating: 75,
    hireCost: 95_000,
    weeklySalary: 9_500,
    specialty: 'Resistência de temporada longa',
  },
  // Chefes de Scout
  {
    id: 'stf_sct_1',
    role: 'chefe_scout',
    name: 'Juni Calafat',
    rating: 95,
    hireCost: 900_000,
    weeklySalary: 45_000,
    specialty: 'Caçador de joias mundiais (+POT na base e radar global)',
  },
  {
    id: 'stf_sct_2',
    role: 'chefe_scout',
    name: 'Paulo Bracks',
    rating: 79,
    hireCost: 150_000,
    weeklySalary: 13_000,
    specialty: 'Mapeamento Brasil & Mercosul',
  },
  {
    id: 'stf_sct_3',
    role: 'chefe_scout',
    name: 'Luis Campos',
    rating: 92,
    hireCost: 780_000,
    weeklySalary: 40_000,
    specialty: 'Descobridor de craques de R$ 100M+',
  },
];

export interface EliteCoachCandidate {
  id: string;
  name: string;
  rating: number;
  style: CoachStyle;
  hireCost: number;
  weeklySalary: number;
}

export const ELITE_COACH_CANDIDATES: EliteCoachCandidate[] = [
  { id: 'ec_pep', name: 'Pep Guardiola', rating: 96, style: 'Ofensivo', hireCost: 2_800_000, weeklySalary: 140_000 },
  { id: 'ec_carlo', name: 'Carlo Ancelotti', rating: 95, style: 'Equilibrado', hireCost: 2_400_000, weeklySalary: 125_000 },
  { id: 'ec_klopp', name: 'Jürgen Klopp', rating: 94, style: 'Ofensivo', hireCost: 2_200_000, weeklySalary: 120_000 },
  { id: 'ec_xabi', name: 'Xabi Alonso', rating: 91, style: 'Ofensivo', hireCost: 1_500_000, weeklySalary: 88_000 },
  { id: 'ec_abel', name: 'Abel Ferreira', rating: 88, style: 'Equilibrado', hireCost: 1_100_000, weeklySalary: 68_000 },
  { id: 'ec_simeone', name: 'Diego Simeone', rating: 90, style: 'Retranca', hireCost: 1_600_000, weeklySalary: 95_000 },
  { id: 'ec_filipe', name: 'Filipe Luís', rating: 84, style: 'Formador', hireCost: 650_000, weeklySalary: 42_000 },
  { id: 'ec_diniz', name: 'Fernando Diniz', rating: 82, style: 'Ofensivo', hireCost: 480_000, weeklySalary: 35_000 },
];

// =========================================================================
// 2. OPERAÇÕES DE CAMPO, IRRIGAÇÃO, DRENAGEM, ILUMINAÇÃO & TORCIDA (SAF & EXEC)
// =========================================================================

function getActiveManagedClubInfo(state: GameState): {
  mode: 'domestic' | 'europe_exec' | null;
  clubId: string | null;
  clubName: string;
  budget: number;
  pitchOps: ClubPitchOps;
  deptStaff: ClubDepartmentStaff[];
} {
  if (state.executivePresidency?.isEurope) {
    const ec = state.europeClubs.find((c) => c.id === state.executivePresidency!.clubId);
    if (!ec) {
      return { mode: null, clubId: null, clubName: '', budget: 0, pitchOps: createDefaultPitchOps(3), deptStaff: [] };
    }
    return {
      mode: 'europe_exec',
      clubId: ec.id,
      clubName: ec.name,
      budget: ec.budget,
      pitchOps: state.executivePresidency.pitchOps ?? createDefaultPitchOps(4),
      deptStaff: state.executivePresidency.deptStaff ?? [],
    };
  }
  const domId = state.ownedClubId ?? state.executivePresidency?.clubId ?? null;
  const dom = domId ? state.clubs.find((c) => c.id === domId) : null;
  if (!dom) {
    return { mode: null, clubId: null, clubName: '', budget: 0, pitchOps: createDefaultPitchOps(2), deptStaff: [] };
  }
  return {
    mode: 'domestic',
    clubId: dom.id,
    clubName: dom.name,
    budget: dom.cash,
    pitchOps: dom.pitchOps ?? createDefaultPitchOps(dom.division === 1 ? 3 : 2),
    deptStaff: dom.deptStaff ?? [],
  };
}

function updateManagedClub(
  state: GameState,
  updater: {
    budgetDelta?: number;
    pitchOps?: ClubPitchOps;
    deptStaff?: ClubDepartmentStaff[];
    fanDelta?: number;
    boardDelta?: number;
    facilityUpgrade?: 'stadium' | 'training' | 'youth';
    ticketPrice?: number;
    coach?: { name: string; rating: number; style: CoachStyle; salary: number };
    fanActionDone?: boolean;
  }
): GameState {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode || !info.clubId) return state;

  if (info.mode === 'europe_exec' && state.executivePresidency) {
    const ep = state.executivePresidency;
    return {
      ...state,
      europeClubs: state.europeClubs.map((ec) =>
        ec.id === info.clubId
          ? {
              ...ec,
              budget: ec.budget + (updater.budgetDelta ?? 0),
              prestige: clamp(
                ec.prestige + (updater.facilityUpgrade ? 1 : 0),
                60,
                99
              ),
            }
          : ec
      ),
      executivePresidency: {
        ...ep,
        pitchOps: updater.pitchOps ?? ep.pitchOps ?? createDefaultPitchOps(4),
        deptStaff: updater.deptStaff ?? ep.deptStaff ?? [],
        fanSatisfaction: clamp((ep.fanSatisfaction ?? 72) + (updater.fanDelta ?? 0), 0, 100),
        boardConfidence: clamp(ep.boardConfidence + (updater.boardDelta ?? 0), 0, 100),
        stadiumLevel:
          updater.facilityUpgrade === 'stadium'
            ? Math.min(5, (ep.stadiumLevel ?? 4) + 1)
            : ep.stadiumLevel ?? 4,
        trainingLevel:
          updater.facilityUpgrade === 'training'
            ? Math.min(5, (ep.trainingLevel ?? 4) + 1)
            : ep.trainingLevel ?? 4,
        youthLevel:
          updater.facilityUpgrade === 'youth'
            ? Math.min(5, (ep.youthLevel ?? 4) + 1)
            : ep.youthLevel ?? 4,
        ticketPrice: updater.ticketPrice ?? ep.ticketPrice ?? 160,
        coachName: updater.coach?.name ?? ep.coachName,
        coachRating: updater.coach?.rating ?? ep.coachRating,
        coachStyle: updater.coach?.style ?? ep.coachStyle,
        fanActionDoneThisWeek: updater.fanActionDone ? true : ep.fanActionDoneThisWeek,
      },
    };
  }

  // Domestic club (either owned SAF or Executive President of Flamengo/Palmeiras/Fluminense/Série B/D!)
  return {
    ...state,
    clubs: state.clubs.map((c) =>
      c.id === info.clubId
        ? {
            ...c,
            cash: c.cash + (updater.budgetDelta ?? 0),
            pitchOps: updater.pitchOps ?? c.pitchOps ?? createDefaultPitchOps(2),
            deptStaff: updater.deptStaff ?? c.deptStaff ?? [],
            fanSatisfaction: clamp(c.fanSatisfaction + (updater.fanDelta ?? 0), 0, 100),
            ticketPrice: updater.ticketPrice ?? c.ticketPrice,
            coach: updater.coach
              ? {
                  id: uid('coach'),
                  name: updater.coach.name,
                  rating: updater.coach.rating,
                  style: updater.coach.style,
                  monthlyWage: updater.coach.salary * 4,
                  morale: 82,
                }
              : c.coach,
          }
        : c
    ),
    executivePresidency: state.executivePresidency
      ? {
          ...state.executivePresidency,
          boardConfidence: clamp(
            state.executivePresidency.boardConfidence + (updater.boardDelta ?? 0),
            0,
            100
          ),
          fanActionDoneThisWeek: updater.fanActionDone
            ? true
            : state.executivePresidency.fanActionDoneThisWeek,
        }
      : null,
  };
}

export function maintainPitchAndIrrigationAction(
  state: GameState
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode) return { state, feedback: 'Você precisa presidir ou ser dono de um clube.' };
  if (info.pitchOps.maintainedThisWeek) {
    return { state, feedback: 'A irrigação e manutenção do gramado já foram executadas esta semana!' };
  }

  const cost = info.mode === 'europe_exec' ? 45_000 : 18_000;
  if (info.budget < cost) {
    return { state, feedback: `Caixa do clube insuficiente (${formatMoney(cost)}).` };
  }

  const gain = 10 + info.pitchOps.irrigationLevel * 3;
  const nextQuality = clamp(info.pitchOps.grassQuality + gain, 30, 100);
  const nextOps: ClubPitchOps = {
    ...info.pitchOps,
    grassQuality: nextQuality,
    maintainedThisWeek: true,
  };

  const next = updateManagedClub(state, {
    budgetDelta: -cost,
    pitchOps: nextOps,
    fanDelta: 2,
    boardDelta: 2,
  });

  return {
    state: addXp(next, 12),
    feedback: `💧 Irrigação acionada e gramado do ${info.clubName} impecável (${nextQuality}%)! Menos risco de lesão e mais velocidade em casa!`,
  };
}

export function setPitchStyleAction(
  state: GameState,
  style: ClubPitchStyle
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode) return { state, feedback: 'Você precisa comandar um clube.' };

  const nextOps: ClubPitchOps = { ...info.pitchOps, pitchStyle: style };
  const label =
    style === 'rapido_molhado'
      ? 'Gramado Rápido & Molhado (favorece posse e ataques velozes)'
      : style === 'pesado_alto'
        ? 'Grama Alta & Pesada (trava times técnicos visitantes)'
        : 'Padrão FIFA Equilibrado';

  return {
    state: updateManagedClub(state, { pitchOps: nextOps }),
    feedback: `🌱 Preparação do campo alterada no ${info.clubName}: ${label}!`,
  };
}

export function upgradePitchSystemAction(
  state: GameState,
  system: 'irrigation' | 'drainage' | 'lighting'
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode) return { state, feedback: 'Você precisa comandar um clube.' };

  const curLv =
    system === 'irrigation'
      ? info.pitchOps.irrigationLevel
      : system === 'drainage'
        ? info.pitchOps.drainageLevel
        : info.pitchOps.lightingLevel;
  if (curLv >= 5) {
    return { state, feedback: 'Este sistema da arena já está no Nível 5 (Padrão Copa do Mundo)!' };
  }

  const baseCost = info.mode === 'europe_exec' ? 650_000 : 180_000;
  const cost = Math.round((baseCost * curLv * 1.35) / 10_000) * 10_000;
  if (info.budget < cost) {
    return { state, feedback: `Obra exige ${formatMoney(cost)} no caixa do ${info.clubName}.` };
  }

  const nextOps: ClubPitchOps = {
    ...info.pitchOps,
    irrigationLevel: system === 'irrigation' ? curLv + 1 : info.pitchOps.irrigationLevel,
    drainageLevel: system === 'drainage' ? curLv + 1 : info.pitchOps.drainageLevel,
    lightingLevel: system === 'lighting' ? curLv + 1 : info.pitchOps.lightingLevel,
    grassQuality: clamp(info.pitchOps.grassQuality + 8, 40, 100),
  };

  const label =
    system === 'irrigation'
      ? 'Sistema de Irrigação Automatizada'
      : system === 'drainage'
        ? 'Drenagem & Aquecimento Subterrâneo'
        : 'Iluminação LED 4K de Arena';

  const next = updateManagedClub(state, {
    budgetDelta: -cost,
    pitchOps: nextOps,
    fanDelta: 4,
    boardDelta: 4,
  });

  return {
    state: addXp(next, 25),
    feedback: `🏟️ ${label} do ${info.clubName} evoluído para Nv.${curLv + 1} (-${formatMoney(cost)})!`,
  };
}

export function upgradeExecFacilityAction(
  state: GameState,
  facility: 'stadium' | 'training' | 'youth'
): { state: GameState; feedback: string } {
  const ep = state.executivePresidency;
  if (!ep || !ep.isEurope) {
    return { state, feedback: 'Ação exclusiva da Presidência Executiva Europeia.' };
  }
  const ec = state.europeClubs.find((c) => c.id === ep.clubId);
  if (!ec) return { state, feedback: 'Clube não encontrado.' };

  const curLv =
    facility === 'stadium'
      ? ep.stadiumLevel ?? 4
      : facility === 'training'
        ? ep.trainingLevel ?? 4
        : ep.youthLevel ?? 4;
  if (curLv >= 5) return { state, feedback: 'Esta estrutura já está no nível máximo (Nv.5)!' };

  const cost = facility === 'stadium' ? 4_500_000 : 2_600_000;
  if (ec.budget < cost) {
    return { state, feedback: `Orçamento insuficiente (${formatMoney(cost)}).` };
  }

  const label =
    facility === 'stadium'
      ? 'Expansão da Arena & Camarotes VIP'
      : facility === 'training'
        ? 'Centro de Treinamento High-Tech'
        : 'Academia Mundial de Base';

  const next = updateManagedClub(state, {
    budgetDelta: -cost,
    facilityUpgrade: facility,
    fanDelta: 6,
    boardDelta: 6,
  });

  return {
    state: addXp(next, 35),
    feedback: `🏗️ ${label} do ${ec.name} concluída (Nv.${curLv + 1})! Diretoria e torcida aplaudiram!`,
  };
}

export function runClubFanAction(
  state: GameState,
  kind: 'mosaico_3d' | 'reuniao_organizada' | 'show_intervalo' | 'treino_aberto'
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode || !info.clubId) return { state, feedback: 'Você precisa comandar um clube.' };

  const already = state.executivePresidency?.fanActionDoneThisWeek;
  if (already) {
    return { state, feedback: 'Você já realizou uma ação de arquibancada/torcida esta semana!' };
  }

  const costMap = {
    mosaico_3d: info.mode === 'europe_exec' ? 120_000 : 35_000,
    reuniao_organizada: 0,
    show_intervalo: info.mode === 'europe_exec' ? 280_000 : 80_000,
    treino_aberto: 10_000,
  };
  const cost = costMap[kind];
  if (info.budget < cost) {
    return { state, feedback: `Caixa insuficiente (${formatMoney(cost)}).` };
  }

  let fanDelta = 6;
  let moraleDelta = 4;
  let boardDelta = 3;
  let msg = '';

  if (kind === 'mosaico_3d') {
    fanDelta = 11;
    moraleDelta = 7;
    msg = `🎆 MOSAICO 3D ÉPICO no estádio do ${info.clubName}! O caldeirão empurrou o elenco (+11 Torcida, +7 Moral)!`;
  } else if (kind === 'reuniao_organizada') {
    fanDelta = 8;
    boardDelta = 4;
    msg = `🗣️ Reunião franca com lideranças das torcidas do ${info.clubName}! Clima de paz e apoio incondicional na arquibancada (+8 Torcida)!`;
  } else if (kind === 'show_intervalo') {
    fanDelta = 10;
    boardDelta = 5;
    msg = `🎤 Show pirotécnico no intervalo encantou o público e explodiu nas redes sociais (+10 Torcida, +5 Conselho)!`;
  } else {
    fanDelta = 9;
    moraleDelta = 8;
    msg = `⚽ Treino aberto com 15 mil torcedores e sessão de autógrafos uniu elenco e arquibancada (+9 Torcida, +8 Moral)!`;
  }

  let next = updateManagedClub(state, {
    budgetDelta: -cost,
    fanDelta,
    boardDelta,
    fanActionDone: true,
  });

  next = {
    ...next,
    players: next.players.map((p) =>
      p.clubId === info.clubId ? { ...p, morale: clamp(p.morale + moraleDelta, 0, 100) } : p
    ),
  };

  return { state: addXp(next, 18), feedback: msg };
}

export function hireClubDepartmentStaffAction(
  state: GameState,
  candidateId: string
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode || !info.clubId) return { state, feedback: 'Você precisa comandar um clube.' };

  const cand = CLUB_STAFF_CANDIDATES.find((c) => c.id === candidateId);
  if (!cand) return { state, feedback: 'Profissional não encontrado.' };

  if (info.deptStaff.some((s) => s.name === cand.name)) {
    return { state, feedback: `${cand.name} já trabalha no ${info.clubName}!` };
  }
  if (info.budget < cand.hireCost) {
    return {
      state,
      feedback: `Caixa do ${info.clubName} insuficiente! Contratação exige ${formatMoney(cand.hireCost)}.`,
    };
  }

  const newMember: ClubDepartmentStaff = {
    id: uid('cdst'),
    role: cand.role,
    name: cand.name,
    rating: cand.rating,
    weeklySalary: cand.weeklySalary,
    specialty: cand.specialty,
    hiredSeason: state.season,
  };

  // Replaces existing person in same role if already filled
  const nextStaff = [
    ...info.deptStaff.filter((s) => s.role !== cand.role),
    newMember,
  ];

  const next = updateManagedClub(state, {
    budgetDelta: -cand.hireCost,
    deptStaff: nextStaff,
    boardDelta: 5,
    fanDelta: 3,
  });

  return {
    state: addXp(
      {
        ...next,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline: `👔 ${info.clubName} contrata ${cand.name} (${CLUB_DEPT_ROLE_LABELS[cand.role]})!`,
            body: `Profissional nota ${cand.rating} chega sob comando do Presidente ${state.agent.name}: ${cand.specialty}.`,
          },
          ...next.news,
        ].slice(0, 45),
      },
      28
    ),
    feedback: `👔 ${cand.name} contratado como ${CLUB_DEPT_ROLE_LABELS[cand.role]} do ${info.clubName} (Nv.${cand.rating})!`,
  };
}

export function hireExecCoachAction(
  state: GameState,
  coachId: string
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode || !info.clubId) return { state, feedback: 'Você precisa comandar um clube.' };

  const cand = ELITE_COACH_CANDIDATES.find((c) => c.id === coachId);
  if (!cand) return { state, feedback: 'Treinador não encontrado.' };

  if (info.budget < cand.hireCost) {
    return { state, feedback: `Multa/luvas do técnico custam ${formatMoney(cand.hireCost)}.` };
  }

  const next = updateManagedClub(state, {
    budgetDelta: -cand.hireCost,
    coach: {
      name: cand.name,
      rating: cand.rating,
      style: cand.style,
      salary: cand.weeklySalary,
    },
    boardDelta: 7,
    fanDelta: 8,
  });

  return {
    state: addXp(
      {
        ...next,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `💣 BOMBA! ${info.clubName} anuncia ${cand.name} como novo Treinador!`,
            body: `Presidente ${state.agent.name} fecha com técnico de elite (Nv.${cand.rating}, estilo ${cand.style}) e empolga a torcida!`,
          },
          ...next.news,
        ].slice(0, 45),
      },
      35
    ),
    feedback: `📋 ${cand.name} (Nv.${cand.rating} • ${cand.style}) assumiu o comando técnico do ${info.clubName}!`,
  };
}

export function setExecTicketPriceAction(
  state: GameState,
  price: number
): { state: GameState; feedback: string } {
  const clamped = clamp(Math.round(price), 30, 320);
  const next = updateManagedClub(state, {
    ticketPrice: clamped,
    fanDelta: clamped <= 90 ? 4 : clamped >= 230 ? -4 : 0,
  });
  return {
    state: next,
    feedback: `🎟️ Ingresso médio ajustado para R$ ${clamped}!`,
  };
}

// =========================================================================
// 3. REUNIÃO COM JOGADOR ESTILO FOOTBALL MANAGER / EA FC (IA CONVERSACIONAL!)
// =========================================================================

function inferPlayerRole(state: GameState, player: Player): PresidentPlayerTalkSession['playerRole'] {
  const squad = state.players
    .filter((p) => p.clubId === player.clubId && !p.retired)
    .sort((a, b) => b.ovr - a.ovr);
  const rank = squad.findIndex((p) => p.id === player.id);
  if (rank <= 2 || player.ovr >= 85) return 'Estrela Absoluta';
  if (rank <= 10) return 'Titular';
  if (rank <= 15) return 'Rotação';
  return 'Reserva';
}

export function openPresidentPlayerTalkAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  const info = getActiveManagedClubInfo(state);
  if (!info.mode || !info.clubId) {
    return { state, feedback: 'Você precisa ser Presidente ou Dono do clube para chamar atletas à sua sala!' };
  }
  const player = state.players.find((p) => p.id === playerId && p.clubId === info.clubId && !p.retired);
  if (!player) {
    return { state, feedback: 'Este jogador não pertence ao elenco do clube que você preside.' };
  }

  const role = inferPlayerRole(state, player);
  const contractYears = Math.max(0.2, +(player.contractWeeksLeft / WEEKS_PER_SEASON).toFixed(1));
  const initialMood: PresidentPlayerTalkSession['bodyLanguage'] =
    player.wantsTransfer
      ? 'Irritado'
      : player.morale >= 80
        ? 'Motivado'
        : player.morale < 52
          ? 'Desconfiado'
          : 'Calmo';

  const greeting = player.wantsTransfer
    ? `"Presidente ${state.agent.name}, vim porque o senhor chamou, mas já avisei meu empresário que estou insatisfeito aqui. O que quer conversar?"`
    : player.contractWeeksLeft <= WEEKS_PER_SEASON
      ? `"Boa tarde, Presidente ${state.agent.name}. Meu contrato está entrando no último ano (${contractYears} temp.) e alguns clubes já sondaram meu empresário. Qual é o plano do ${info.clubName} pra mim?"`
      : `"Fala, Presidente ${state.agent.name}! Tudo certo? Recebi o recado da sua secretaria para passarmos aqui na sala da presidência. Pode falar!"`;

  const session: PresidentPlayerTalkSession = {
    id: uid('ptalk'),
    playerId: player.id,
    clubId: info.clubId,
    clubName: info.clubName,
    playerRole: role,
    bodyLanguage: initialMood,
    trust: clamp(Math.round(player.morale * 0.72 + (player.wantsTransfer ? -18 : 12)), 18, 92),
    turnsUsed: 0,
    maxTurns: 5,
    status: 'active',
    messages: [
      {
        id: uid('ptm'),
        sender: 'system',
        text: `📍 Sala da Presidência (${info.clubName}) • ${player.name} (${player.position}, OVR ${player.ovr}, ${role}) entrou na reunião. Contrato: ${contractYears} ano(s) • Salário: ${formatMoney(player.monthlyWage)}/mês.`,
      },
      {
        id: uid('ptm'),
        sender: 'player',
        bodyLanguage: initialMood,
        text: greeting,
      },
    ],
  };

  return {
    state: {
      ...state,
      activePresidentTalk: session,
    },
    feedback: `🏛️ ${player.name} entrou na sala da presidência para conversar com você!`,
  };
}

export function sendPresidentTalkMessageAction(
  state: GameState,
  rawText: string,
  tone: PresidentTalkTone
): GameState {
  const session = state.activePresidentTalk;
  if (!session || session.status !== 'active') return state;
  const player = state.players.find((p) => p.id === session.playerId);
  if (!player) return { ...state, activePresidentTalk: null };

  const text = rawText.trim();
  if (!text) return state;
  const low = text.toLowerCase();

  const info = getActiveManagedClubInfo(state);
  const hasTopDirector = info.deptStaff.some(
    (s) => s.role === 'diretor_esportivo' && s.rating >= 85
  );

  // Detect player intent from natural Portuguese text (FM / FIFA AI parser!)
  const mentionsRenew = /(renova|contrato|estender|fica|permanec|aumento|sal[aá]rio|luvas|anos)/.test(low);
  const mentionsPraise = /(parab[eé]ns|craque|confio|orgulho|[ií]dolo|excelente|monstro|muito bem|melhor|capit[aã]o|titular absoluto|amo|obrigado)/.test(low);
  const mentionsCriticize = /(cobrar|fraco|mal|acorda|banco|reserva|rendimento|melhorar|vergonha|esfor[cç]o|foco|exijo|acordar)/.test(low);
  const mentionsProject = /(t[ií]tulo|champions|libertadores|mundial|projeto|hist[oó]ria|torcida|trof[eé]u|campe[aã]o|titular)/.test(low);
  const mentionsSell = /(sair|vender|negociar|proposta|encerrar ciclo|liberado|outro clube|transfer[eê]ncia)/.test(low);

  let trustDelta = 0;
  let moraleDelta = 0;
  let formDelta = 0;
  let nextBody: PresidentPlayerTalkSession['bodyLanguage'] = session.bodyLanguage;
  let reply = '';
  let deltaNote = '';
  let nextStatus: PresidentPlayerTalkSession['status'] = 'active';
  let outcomeSummary: string | undefined;
  let renewedContract = false;
  let setPendingAgent = false;
  let setWantsOut = false;
  let motivatedBoost = false;

  const toneBonus =
    tone === 'motivador'
      ? player.personality === 'Ambicioso' || player.personality === 'Estrela'
        ? 10
        : 6
      : tone === 'amigavel'
        ? player.personality === 'Leal' || player.personality === 'Profissional'
          ? 10
          : 5
        : tone === 'profissional'
          ? 7
          : player.personality === 'Profissional'
            ? 4
            : -9; // Tom firme/duro irrita Estrelas e Polêmicos!

  const dirBonus = hasTopDirector ? 10 : 0;
  const infBonus = Math.round(state.agent.skills.influence * 0.9);
  const effectiveTrust = clamp(session.trust + toneBonus + dirBonus + infBonus, 5, 100);

  if (mentionsSell) {
    trustDelta = -22;
    moraleDelta = -14;
    nextBody = 'Irritado';
    setWantsOut = true;
    nextStatus = 'wants_out';
    reply = `"Ficou bem claro, Presidente. Se eu não faço mais parte dos planos do ${session.clubName}, vou ligar agora mesmo para o meu empresário buscar propostas na próxima janela. Obrigado pela sinceridade."`;
    deltaNote = 'Pediu transferência • -14 Moral';
    outcomeSummary = `${player.name} aceitou encerrar o ciclo e acionou o empresário para buscar transferência!`;
  } else if (mentionsRenew) {
    // Contract renewal talk — 3 ultra-realistic FM/FIFA outcomes!
    if (tone === 'firme' && effectiveTrust < 68) {
      trustDelta = -18;
      moraleDelta = -10;
      nextBody = 'Irritado';
      setWantsOut = true;
      nextStatus = 'wants_out';
      reply = `"Desse jeito impositivo não dá, Presidente! Eu sei o meu valor no mercado. Se for para renovar sob pressão, prefiro pedir para o meu empresário ouvir outros clubes!"`;
      deltaNote = 'Rejeitou pressão • Pediu para sair!';
      outcomeSummary = `Tom rígido irritou ${player.name}, que pediu para o empresário buscar saída do ${session.clubName}!`;
    } else if (effectiveTrust >= 76 || (player.personality === 'Leal' && effectiveTrust >= 64)) {
      trustDelta = 18;
      moraleDelta = 12;
      nextBody = 'Lisonjeado';
      renewedContract = true;
      nextStatus = 'renewed';
      const newWage = Math.round((player.monthlyWage * 1.12) / 5_000) * 5_000;
      reply = `"Presidente ${state.agent.name}, suas palavras me convenceram! Eu sou feliz aqui no ${session.clubName} e acredito no projeto. Pode mandar o papel para o meu empresário assinar hoje mesmo: renovo por mais 2 temporadas por ${formatMoney(newWage)}/mês!"`;
      deltaNote = `✅ RENOVOU (+2 temporadas • ${formatMoney(newWage)}/mês)`;
      outcomeSummary = `${player.name} renovou contrato imediatamente por +2 temporadas com o ${session.clubName}!`;
    } else {
      trustDelta = 8;
      moraleDelta = 4;
      nextBody = 'Pensativo';
      setPendingAgent = true;
      nextStatus = 'agent_pending';
      reply = `"Presidente, respeito muito o ${session.clubName} e gostei do que o senhor colocou na mesa. Mas é uma decisão grande para a minha carreira — vou falar com o meu empresário esta semana para pensar com calma e te dou o retorno!"`;
      deltaNote = '⏳ Vai falar com o empresário (resposta semana que vem)';
      outcomeSummary = `${player.name} vai conversar com o empresário e responderá sobre a renovação na próxima semana!`;
    }
  } else if (mentionsCriticize) {
    if (tone === 'firme' && (player.personality === 'Estrela' || player.personality === 'Polêmico')) {
      trustDelta = -20;
      moraleDelta = -12;
      nextBody = 'Irritado';
      if (session.trust - 20 <= 32) {
        setWantsOut = true;
        nextStatus = 'wants_out';
        reply = `"Não aceito ser tratado assim na minha cara, Presidente! Se o senhor acha que o problema sou eu, vou falar com o meu empresário para sair do ${session.clubName}!"`;
        deltaNote = 'Clima rompeu! Pediu para sair!';
        outcomeSummary = `${player.name} se revoltou com a cobrança dura e pediu para ser negociado!`;
      } else {
        reply = `"Acho que o senhor está pegando pesado demais comigo, Presidente. Todo mundo tem fases, mas não gostei desse tom."`;
        deltaNote = 'Ficou irritado (-20 Confiança, -12 Moral)';
      }
    } else {
      trustDelta = 6;
      moraleDelta = 6;
      formDelta = 8;
      motivatedBoost = true;
      nextBody = 'Motivado';
      reply = `"O senhor tem razão, Presidente. Eu sei que posso entregar muito mais com a camisa do ${session.clubName}. Pode cobrar dentro de campo no próximo jogo!"`;
      deltaNote = 'Aceitou cobrança! +8 Forma, +6 Moral';
    }
  } else if (mentionsPraise || mentionsProject) {
    trustDelta = 12 + (tone === 'motivador' ? 4 : 0);
    moraleDelta = 11;
    formDelta = 5;
    motivatedBoost = true;
    nextBody = mentionsPraise ? 'Lisonjeado' : 'Motivado';
    reply = mentionsProject
      ? `"É exatamente isso que eu queria ouvir, Presidente! Quero levantar taças importantes pelo ${session.clubName} e marcar meu nome na história do clube. Conte comigo 100%!"`
      : `"Obrigado pela confiança, Presidente ${state.agent.name}! Ouvir isso diretamente do comando dá um gás absurdo para entrar em campo voando!"`;
    deltaNote = '+11 Moral • +5 Forma • Motivado!';
  } else {
    // Intelligent fallback for any free-typed message!
    const goodTone = tone !== 'firme';
    trustDelta = goodTone ? 7 : -6;
    moraleDelta = goodTone ? 5 : -4;
    nextBody = goodTone ? 'Calmo' : 'Desconfiado';
    reply = goodTone
      ? `"Entendi seu ponto, Presidente. Fico feliz que o senhor mantenha a porta aberta para conversar olho no olho com o elenco. Se quiser falar sobre meu contrato, papel no time ou metas, estou ouvindo!"`
      : `"Hm... entendi, Presidente. Vou absorver o que o senhor disse e conversar depois com meu estafe para ver como seguimos daqui para frente."`;
    deltaNote = goodTone ? '+7 Confiança • Aberto a negociar' : 'Ficou desconfiado (-6 Confiança)';
  }

  const nextTurns = session.turnsUsed + 1;
  const nextTrust = clamp(session.trust + trustDelta, 0, 100);
  if (nextStatus === 'active' && nextTurns >= session.maxTurns) {
    if (motivatedBoost || nextTrust >= 74) {
      nextStatus = 'motivated';
      outcomeSummary = `Reunião excelente! ${player.name} saiu motivado e fechado com o seu projeto no ${session.clubName}!`;
    } else {
      nextStatus = 'closed';
      outcomeSummary = `Reunião encerrada com ${player.name} (Confiança final: ${nextTrust}%).`;
    }
  }

  const newWage = Math.round((player.monthlyWage * 1.12) / 5_000) * 5_000;
  const updatedPlayers = state.players.map((p) => {
    if (p.id !== player.id) return p;
    return {
      ...p,
      morale: clamp(p.morale + moraleDelta, 5, 100),
      form: clamp(p.form + formDelta, 25, 100),
      motivatedWeeks: motivatedBoost ? Math.max(p.motivatedWeeks ?? 0, 3) : p.motivatedWeeks,
      contractWeeksLeft: renewedContract
        ? p.contractWeeksLeft + WEEKS_PER_SEASON * 2
        : p.contractWeeksLeft,
      monthlyWage: renewedContract ? newWage : p.monthlyWage,
      wantsTransfer: setWantsOut ? true : renewedContract ? false : p.wantsTransfer,
      pendingAgentDecision: setPendingAgent
        ? {
            clubId: session.clubId,
            proposedWage: newWage,
            weeksUntilReply: 1,
            context: 'renewal' as const,
          }
        : renewedContract
          ? null
          : p.pendingAgentDecision,
    };
  });

  const extraNews =
    renewedContract
      ? [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'mercado' as const,
            highlight: true,
            headline: `✍️ RENOVADO! ${player.name} estende contrato com o ${session.clubName}!`,
            body: `Após reunião direta com o Presidente ${state.agent.name}, ${player.name} aceitou novo vínculo por mais 2 temporadas (${formatMoney(newWage)}/mês).`,
          },
        ]
      : setWantsOut
        ? [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'bastidores' as const,
              highlight: true,
              headline: `🚨 CLIMA TENSO! ${player.name} pede para sair do ${session.clubName}!`,
              body: `Após conversa dura na presidência, ${player.name} acionou seu empresário para buscar novos ares na próxima janela.`,
            },
          ]
        : [];

  return addXp(
    {
      ...state,
      players: updatedPlayers,
      news: [...extraNews, ...state.news].slice(0, 45),
      activePresidentTalk: {
        ...session,
        bodyLanguage: nextBody,
        trust: nextTrust,
        turnsUsed: nextTurns,
        status: nextStatus,
        outcomeSummary,
        messages: [
          ...session.messages,
          { id: uid('ptm'), sender: 'president', text: `[Tom ${tone.toUpperCase()}] ${text}` },
          { id: uid('ptm'), sender: 'player', bodyLanguage: nextBody, text: reply, deltaNote },
        ],
      },
    },
    renewedContract ? 30 : 10
  );
}

export function closePresidentTalkAction(state: GameState): GameState {
  return { ...state, activePresidentTalk: null };
}

// =========================================================================
// 4. PROCESSAMENTO SEMANAL (DECISÕES PENDENTES DE EMPRESÁRIOS & GRAMADO)
// =========================================================================

export function processWeeklyClubOpsAndTalks(state: GameState): GameState {
  const news = [...state.news];
  const players = state.players.map((p) => {
    if (!p.pendingAgentDecision) return p;
    const dec = p.pendingAgentDecision;
    if (dec.weeksUntilReply > 1) {
      return {
        ...p,
        pendingAgentDecision: { ...dec, weeksUntilReply: dec.weeksUntilReply - 1 },
      };
    }
    // Agent returns with answer!
    const club = findAnyClub(state, dec.clubId);
    const clubName = club?.name ?? 'clube';
    const acceptChance = clamp(0.45 + (p.morale - 50) * 0.008 + state.agent.skills.influence * 0.02, 0.25, 0.88);
    if (Math.random() < acceptChance) {
      news.unshift({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'mercado' as const,
        highlight: true,
        headline: `✅ RESPOSTA POSITIVA! Empresário de ${p.name} aceita renovação no ${clubName}!`,
        body: `Depois de analisar a conversa com você, ${p.name} e seu agente bateram o martelo: +2 temporadas por ${formatMoney(dec.proposedWage)}/mês!`,
      });
      return {
        ...p,
        contractWeeksLeft: p.contractWeeksLeft + WEEKS_PER_SEASON * 2,
        monthlyWage: dec.proposedWage,
        morale: clamp(p.morale + 10, 0, 100),
        wantsTransfer: false,
        pendingAgentDecision: null,
      };
    } else {
      news.unshift({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'bastidores' as const,
        headline: `⏳ Empresário de ${p.name} pediu valorização maior no ${clubName}`,
        body: `O representante de ${p.name} disse que o atleta quer esperar propostas do mercado antes de assinar a renovação. Chame-o novamente na sala da presidência!`,
      });
      return {
        ...p,
        morale: clamp(p.morale - 4, 10, 100),
        pendingAgentDecision: null,
      };
    }
  });

  // Decay grass quality slightly each week depending on irrigation/drainage & reset weekly maintenance flags
  const decayPitch = (ops?: ClubPitchOps): ClubPitchOps | undefined => {
    if (!ops) return ops;
    const decay = Math.max(1, 6 - Math.floor((ops.irrigationLevel + ops.drainageLevel) / 2));
    return {
      ...ops,
      grassQuality: clamp(ops.grassQuality - decay, 35, 100),
      maintainedThisWeek: false,
    };
  };

  const clubs = state.clubs.map((c) => {
    if (!c.pitchOps) return c;
    const staffCost = (c.deptStaff ?? []).reduce((s, m) => s + m.weeklySalary, 0);
    return {
      ...c,
      cash: c.sharesOwned >= 100 ? c.cash - staffCost : c.cash,
      pitchOps: decayPitch(c.pitchOps),
    };
  });

  const executivePresidency = state.executivePresidency
    ? {
        ...state.executivePresidency,
        pitchOps: decayPitch(state.executivePresidency.pitchOps),
        fanActionDoneThisWeek: false,
      }
    : null;

  return {
    ...state,
    players,
    clubs,
    executivePresidency,
    news: news.slice(0, 45),
  };
}
