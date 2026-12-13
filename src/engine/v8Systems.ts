import {
  ActiveEvent,
  BusinessSector,
  Club,
  ClubBuyoutVoteResult,
  GameState,
  Player,
  RacingCar,
  RacingTeamState,
  SideBusiness,
} from './types';
import { clamp, formatMoney, getAbsoluteWeek, getDivisionLetter, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { getClubOwnershipMinRep } from './v6Systems';

// =========================================================================
// 1. CONVERSA PROFUNDA EMPRESÁRIO <-> JOGADOR (DESABAFO, FAMÍLIA & MOTIVAÇÃO)
// =========================================================================

const DEEP_TALK_SCENARIOS = [
  {
    id: 'wife_crisis',
    title: 'Desabafo Pessoal: Crise com a Esposa',
    opening: (p: Player) =>
      `"Chefe, vou ser sincero com você... tô brigando direto com minha esposa em casa por causa das viagens e da pressão da torcida. Minha cabeça não tá 100% dentro de campo."`,
  },
  {
    id: 'child_worry',
    title: 'Desabafo Pessoal: Preocupação com o Filho',
    opening: (p: Player) =>
      `"Tô sem dormir direito essa semana... meu filho tá passando por uma fase difícil na adaptação escolar e de saúde, e isso tem travado meu rendimento nos treinos e jogos."`,
  },
  {
    id: 'family_pressure',
    title: 'Desabafo: Pressão da Família',
    opening: (p: Player) =>
      `"Todo mundo da minha família espera que eu resolva a vida de todos. Tô sentindo um peso enorme nas costas, parece que perdi a leveza de jogar bola."`,
  },
  {
    id: 'position_ambition',
    title: 'Meta Ambiciosa: Melhor da Posição!',
    opening: (p: Player) =>
      `"${p.position === 'ATA' ? 'Quero ser o artilheiro do campeonato' : `Quero ser eleito o melhor ${p.position} do país`}! Sinto que posso crescer muito mais se tiver um acompanhamento especial."`,
  },
  {
    id: 'goal_drought',
    title: 'Conversa de Confiança: Fase Difícil em Campo',
    opening: (p: Player) =>
      `"As bolas não estão entrando e a imprensa começou a pegar no meu pé. Tô começando a duvidar do meu próprio futebol, precisava conversar com alguém de confiança."`,
  },
];

export function startPlayerDeepTalkAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado.' };
  if (player.talkedThisWeek) {
    return { state, feedback: `Você já teve uma conversa particular com ${player.name} esta semana.` };
  }
  if (state.activeEvent) {
    return { state, feedback: 'Resolva o evento pendente antes de iniciar uma nova conversa.' };
  }

  const scenario = pick(DEEP_TALK_SCENARIOS);
  const evt: ActiveEvent = {
    id: uid('evt'),
    templateId: 'player_deep_talk',
    category: 'atleta',
    title: `${scenario.title} — ${player.name}`,
    speaker: player.name,
    speakerRole: `${player.position} • Conversa Privada`,
    playerId: player.id,
    extraName: scenario.id,
    description: scenario.opening(player),
    choices: [
      {
        id: 'family_support_pack',
        label: 'Acolher, dar suporte à família e pagar psicólogo esportivo (R$ 15 mil)',
        hint: 'Resolve o bloqueio emocional: +18 Lealdade, +16 Moral, +10 Forma e 5 semanas "Motivado" (mais gols e crescimento!)',
        cost: 15_000,
        tone: 'safe',
      },
      {
        id: 'personal_position_coach',
        label: 'Contratar preparador individual da posição + vídeo análise (R$ 28 mil)',
        hint: 'Foco total em performance: +14 Forma, 6 semanas "Motivado" e alta chance de subir +1 OVR agora!',
        cost: 28_000,
        tone: 'money',
      },
      {
        id: 'heart_to_heart',
        label: 'Conversa motivacional olho no olho ("Eu confio no seu talento!")',
        hint: 'Sem custo: +10 Lealdade, +10 Moral e 3 semanas "Motivado" em campo!',
        tone: 'bold',
      },
      {
        id: 'tough_love',
        label: 'Cobrar postura profissional ("Esquece fora de campo e entrega resultado!")',
        hint: 'Arriscado: pode acender a raiva competitiva (+12 Forma) ou derrubar a lealdade (-12)',
        tone: 'aggressive',
      },
    ],
  };

  return {
    state: {
      ...state,
      players: state.players.map((p) =>
        p.id === player.id ? { ...p, talkedThisWeek: true } : p
      ),
      activeEvent: evt,
    },
    feedback: `Conversa iniciada com ${player.name}.`,
  };
}

// =========================================================================
// 2. PREÇO DO INGRESSO CONTROLADO PELO DONO DO CLUBE
// =========================================================================

export function getIdealTicketPrice(division: Club['division']): number {
  if (division === 1) return 85;
  if (division === 2) return 60;
  if (division === 3) return 42;
  return 30;
}

export function computeTicketEconomics(club: Club): {
  price: number;
  idealPrice: number;
  occupancyPct: number;
  attendance: number;
  matchdayRevenue: number;
  weeklyFanDelta: number;
  statusLabel: string;
} {
  const idealPrice = getIdealTicketPrice(club.division);
  const price = clamp(club.ticketPrice ?? idealPrice, 20, 220);
  const capacities: Record<number, number> = {
    1: 12_000,
    2: 26_000,
    3: 45_000,
    4: 68_000,
    5: 88_000,
  };
  const capacity = club.customStadiumCapacity ?? capacities[club.stadiumLevel] ?? 18_000;
  const ratio = price / idealPrice;

  // Occupancy drops sharply when ticket price exceeds ideal price; affordable prices + good parking pack the stadium!
  let baseOcc = 0.72 + (club.fanSatisfaction - 60) * 0.004 + ((club.parkingLevel ?? 1) - 1) * 0.025;
  if (ratio <= 0.75) baseOcc += 0.24;
  else if (ratio <= 1.05) baseOcc += 0.1;
  else if (ratio <= 1.35) baseOcc -= (ratio - 1.05) * 0.65;
  else baseOcc -= 0.2 + (ratio - 1.35) * 0.85;

  if ((club.ticketPromoBoostWeeks ?? 0) > 0) baseOcc += 0.16;

  const occupancyPct = clamp(Math.round(baseOcc * 100), 18, 100);
  const attendance = Math.round(capacity * (occupancyPct / 100));
  // Net club share after stadium ops/federation (~18% net scaling to fit weekly sim economy)
  const presMult = 1 + (club.president?.commercialBonus ?? 0);
  const matchdayRevenue = Math.round(attendance * price * 0.14 * presMult);

  let weeklyFanDelta = 0;
  let statusLabel = 'Preço Equilibrado';
  if (ratio <= 0.75) {
    weeklyFanDelta = +2;
    statusLabel = 'Popular (Estádio Lotado!)';
  } else if (ratio > 1.55) {
    weeklyFanDelta = -3;
    statusLabel = 'Abusivo (Torcida Revoltada!)';
  } else if (ratio > 1.25) {
    weeklyFanDelta = -1;
    statusLabel = 'Caro (Público Reduzido)';
  }

  return {
    price,
    idealPrice,
    occupancyPct,
    attendance,
    matchdayRevenue,
    weeklyFanDelta,
    statusLabel,
  };
}

export function setClubTicketPriceAction(
  state: GameState,
  newPrice: number
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId;
  if (!clubId) return { state, feedback: 'Você precisa ser dono de um clube para definir o ingresso.' };
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  const price = clamp(Math.round(newPrice / 5) * 5, 20, 220);
  const updatedClub = { ...club, ticketPrice: price };
  const eco = computeTicketEconomics(updatedClub);

  return {
    state: {
      ...state,
      clubs: state.clubs.map((c) => (c.id === clubId ? updatedClub : c)),
    },
    feedback: `Ingresso do ${club.shortName} ajustado para R$ ${price} (${eco.statusLabel} • ~${eco.occupancyPct}% ocupação)!`,
  };
}

// =========================================================================
// 3. VOTAÇÃO OBRIGATÓRIA DO CONSELHO PARA COMPRAR 100% DE UM CLUBE!
// =========================================================================

export function proposeClubBuyoutVoteAction(
  state: GameState,
  clubId: string
): { state: GameState; feedback: string } {
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };
  if (club.sharesOwned >= 100 || state.ownedClubIds.includes(club.id)) {
    return { state, feedback: `Você já é dono de 100% do ${club.name}!` };
  }

  const nowAbs = getAbsoluteWeek(state.season, state.week);
  const blockedUntil = state.clubBuyoutCooldowns?.[clubId] ?? 0;
  if (blockedUntil > nowAbs) {
    const rem = blockedUntil - nowAbs;
    return {
      state,
      feedback: `O conselho do ${club.name} rejeitou recentemente sua oferta. Nova votação liberada em ${rem} semana(s).`,
    };
  }

  const minRep = getClubOwnershipMinRep(club.division);
  if (state.agent.reputation < minRep) {
    return {
      state,
      feedback: `O conselho exige Reputação mínima ${minRep} para votar a venda da Série ${getDivisionLetter(club.division)} (sua: ${state.agent.reputation}).`,
    };
  }

  const remainingPct = 100 - club.sharesOwned;
  const cost = Math.round((club.valuation * (remainingPct / 100)) / 10_000) * 10_000;
  if (state.agent.cash < cost) {
    return {
      state,
      feedback: `Caixa insuficiente! Você precisa de ${formatMoney(cost)} para propor a compra total.`,
    };
  }

  // Council & Members Vote calculation (unpredictable! Reputation, Influence, prior shares & sponsorship help!)
  const repExcess = state.agent.reputation - minRep;
  const sponsorsClub = state.clubSponsorships.some((sp) => sp.clubId === clubId);
  const baseSupport =
    43 +
    repExcess * 0.55 +
    state.agent.skills.influence * 1.4 +
    (club.sharesOwned / 10) * 1.6 +
    (sponsorsClub ? 12 : 0);
  const randomSwing = randInt(-20, 20);
  const yesPct = clamp(Number((baseSupport + randomSwing).toFixed(1)), 21.4, 88.6);
  const noPct = Number((100 - yesPct).toFixed(1));
  const approved = yesPct >= 50.1;

  if (!approved) {
    const proposalFee = Math.min(25_000, Math.max(0, state.agent.cash));
    const voteResult: ClubBuyoutVoteResult = {
      clubId: club.id,
      clubName: club.name,
      yesPct,
      noPct,
      approved: false,
      summary: `O Conselho Deliberativo do ${club.name} REJEITOU a venda da SAF (${yesPct}% a favor vs ${noPct}% contra). Aumente sua reputação, patrocine o clube ou compre cotas de 10% antes da próxima assembleia (em 6 semanas)!`,
    };
    return {
      state: {
        ...state,
        agent: { ...state.agent, cash: state.agent.cash - proposalFee },
        clubBuyoutCooldowns: {
          ...(state.clubBuyoutCooldowns ?? {}),
          [club.id]: nowAbs + 6,
        },
        lastBuyoutVoteResult: voteResult,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline: `Conselho do ${club.name} barra compra de ${state.agent.name} (${noPct}% contra)!`,
            body: `Em assembleia tensa, os sócios rejeitaram a proposta de ${formatMoney(cost)} pela SAF do clube.`,
          },
          ...state.news,
        ].slice(0, 50),
      },
      feedback: `Votação REJEITADA (${yesPct}% x ${noPct}%)! O conselho barrou a compra do ${club.name} por 6 semanas.`,
    };
  }

  // APPROVED!! Complete purchase + trigger ClubPurchaseOverlay animation!
  const voteResult: ClubBuyoutVoteResult = {
    clubId: club.id,
    clubName: club.name,
    yesPct,
    noPct,
    approved: true,
    summary: `APROVADO EM ASSEMBLEIA! Com ${yesPct}% dos votos favoráveis contra ${noPct}%, os sócios aprovaram a venda de 100% do ${club.name} para ${state.agent.name}!`,
  };

  const nextClubs = state.clubs.map((c) =>
    c.id === club.id
      ? {
          ...c,
          sharesOwned: 100,
          nextElectionSeason: state.season + 2,
          ticketPrice: c.ticketPrice ?? getIdealTicketPrice(c.division),
        }
      : c
  );

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - cost,
          reputation: clamp(state.agent.reputation + 6, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `Aprovado em votação (${yesPct}%) e comprou 100% do ${club.name}!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        clubs: nextClubs,
        ownedClubId: club.id,
        ownedClubIds: Array.from(new Set([...(state.ownedClubIds ?? []), club.id])),
        lastPurchasedClubId: club.id,
        lastBuyoutVoteResult: voteResult,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `APROVADO (${yesPct}%)! ${state.agent.name} compra 100% do ${club.name}!`,
            body: `Os conselheiros e sócios aprovaram a proposta de ${formatMoney(cost)} em votação histórica!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Aquisição SAF aprovada: ${club.name}`,
            amount: -cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      120
    ),
    feedback: `APROVADO (${yesPct}% dos votos)! Você comprou 100% do ${club.name}!`,
  };
}

export function clearBuyoutVoteResult(state: GameState): GameState {
  return { ...state, lastBuyoutVoteResult: null };
}

// =========================================================================
// 4. EMPRESAS DE OUTROS RAMOS (TECNOLOGIA, ENERGIA, ÁGUA, ALIMENTOS, MODA...)
// =========================================================================

export interface BusinessSectorConfig {
  sector: BusinessSector;
  label: string;
  defaultName: string;
  startupCost: number;
  baseRevenue: number;
  baseCost: number;
  attentionDecay: number; // weekly drop in attention
  desc: string;
}

export const BUSINESS_SECTORS: BusinessSectorConfig[] = [
  {
    sector: 'alimentos',
    label: 'Alimentos & Bebidas',
    defaultName: 'Rede Sabor Brasil',
    startupCost: 180_000,
    baseRevenue: 24_000,
    baseCost: 13_000,
    attentionDecay: 14,
    desc: 'Entrada acessível. Exige atenção constante no atendimento para não dar prejuízo.',
  },
  {
    sector: 'moda',
    label: 'Moda & Esportes',
    defaultName: 'Grife Império Wear',
    startupCost: 240_000,
    baseRevenue: 31_000,
    baseCost: 16_000,
    attentionDecay: 13,
    desc: 'Aproveita sua fama no futebol! Alta margem quando bem gerida.',
  },
  {
    sector: 'tecnologia',
    label: 'Tecnologia & IA',
    defaultName: 'NexTech Labs',
    startupCost: 340_000,
    baseRevenue: 48_000,
    baseCost: 24_000,
    attentionDecay: 17,
    desc: 'Lucro explosivo ao evoluir, mas atenção cai rápido — descuido quebra a empresa!',
  },
  {
    sector: 'agua',
    label: 'Água & Saneamento',
    defaultName: 'AcquaVida Engenharia',
    startupCost: 390_000,
    baseRevenue: 44_000,
    baseCost: 22_000,
    attentionDecay: 10,
    desc: 'Setor essencial e estável. Renda previsível com menor desgaste semanal.',
  },
  {
    sector: 'energia',
    label: 'Energia Solar / Luz',
    defaultName: 'Solaris Energia',
    startupCost: 480_000,
    baseRevenue: 58_000,
    baseCost: 28_000,
    attentionDecay: 11,
    desc: 'Usinas solares e distribuição elétrica. Excelente geração de caixa recorrente.',
  },
  {
    sector: 'construcao',
    label: 'Construtora & Obras',
    defaultName: 'Construtora Horizonte',
    startupCost: 620_000,
    baseRevenue: 76_000,
    baseCost: 39_000,
    attentionDecay: 13,
    desc: 'Alto investimento e retorno pesado, mas custos fixos altos se faltar gestão!',
  },
];

export function openSideBusinessAction(
  state: GameState,
  sector: BusinessSector,
  customName?: string
): { state: GameState; feedback: string } {
  const list = state.sideBusinesses ?? [];
  if (list.length >= 4) {
    return { state, feedback: 'Limite de 4 empresas paralelas simultâneas atingido.' };
  }
  const cfg = BUSINESS_SECTORS.find((s) => s.sector === sector);
  if (!cfg) return { state, feedback: 'Ramo empresarial inválido.' };
  if (state.agent.cash < cfg.startupCost) {
    return { state, feedback: `Abrir empresa de ${cfg.label} custa ${formatMoney(cfg.startupCost)}.` };
  }

  const biz: SideBusiness = {
    id: uid('biz'),
    name: customName?.trim() || cfg.defaultName,
    sector,
    level: 1,
    health: 80,
    attention: 85,
    weeklyRevenue: cfg.baseRevenue,
    weeklyCost: cfg.baseCost,
    totalInvested: cfg.startupCost,
    weeksInLoss: 0,
    managedThisWeek: false,
    foundedSeason: state.season,
  };

  return {
    state: addXp(
      {
        ...state,
        agent: { ...state.agent, cash: state.agent.cash - cfg.startupCost },
        sideBusinesses: [biz, ...list],
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'vida' as const,
            headline: `${state.agent.name} diversifica negócios e abre ${biz.name} (${cfg.label})!`,
            body: `O empresário investiu ${formatMoney(cfg.startupCost)} fora do futebol. Atenção e aportes serão vitais para a empresa dar lucro e não falir!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Abertura empresa: ${biz.name}`,
            amount: -cfg.startupCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      30
    ),
    feedback: `${biz.name} (${cfg.label}) inaugurada! Lembre-se de dar atenção e investir toda semana para lucrar!`,
  };
}

export function manageSideBusinessAction(
  state: GameState,
  bizId: string
): { state: GameState; feedback: string } {
  const biz = (state.sideBusinesses ?? []).find((b) => b.id === bizId);
  if (!biz) return { state, feedback: 'Empresa não encontrada.' };
  if (biz.managedThisWeek) {
    return { state, feedback: `Você já deu atenção gerencial à ${biz.name} esta semana.` };
  }

  const nextAttention = clamp(biz.attention + 30 + state.agent.skills.management * 2, 0, 100);
  const nextHealth = clamp(biz.health + 6, 0, 100);
  return {
    state: {
      ...state,
      sideBusinesses: state.sideBusinesses.map((b) =>
        b.id === bizId
          ? { ...b, attention: nextAttention, health: nextHealth, managedThisWeek: true }
          : b
      ),
    },
    feedback: `Reunião de diretoria na ${biz.name}! Atenção subiu para ${nextAttention}% e saúde para ${nextHealth}%.`,
  };
}

export function investInSideBusinessAction(
  state: GameState,
  bizId: string
): { state: GameState; feedback: string } {
  const biz = (state.sideBusinesses ?? []).find((b) => b.id === bizId);
  if (!biz) return { state, feedback: 'Empresa não encontrada.' };
  if (biz.level >= 5) return { state, feedback: `${biz.name} já atingiu porte máximo (Nv.5)!` };

  const cfg = BUSINESS_SECTORS.find((s) => s.sector === biz.sector)!;
  const upgradeCost = Math.round((cfg.startupCost * (0.65 + biz.level * 0.45)) / 10_000) * 10_000;
  if (state.agent.cash < upgradeCost) {
    return { state, feedback: `Aporte de expansão custa ${formatMoney(upgradeCost)}.` };
  }

  const nextLevel = biz.level + 1;
  const nextRev = Math.round((biz.weeklyRevenue * 1.48) / 1_000) * 1_000;
  const nextCost = Math.round((biz.weeklyCost * 1.32) / 1_000) * 1_000;

  return {
    state: addXp(
      {
        ...state,
        agent: { ...state.agent, cash: state.agent.cash - upgradeCost },
        sideBusinesses: state.sideBusinesses.map((b) =>
          b.id === bizId
            ? {
                ...b,
                level: nextLevel,
                weeklyRevenue: nextRev,
                weeklyCost: nextCost,
                health: clamp(b.health + 20, 0, 100),
                attention: clamp(b.attention + 15, 0, 100),
                totalInvested: b.totalInvested + upgradeCost,
                weeksInLoss: 0,
              }
            : b
        ),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Investimento ${biz.name} (Nv.${nextLevel})`,
            amount: -upgradeCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      25
    ),
    feedback: `${biz.name} expandida para Nível ${nextLevel}! Receita potencial subiu para ${formatMoney(nextRev)}/sem!`,
  };
}

export function closeSideBusinessAction(
  state: GameState,
  bizId: string
): { state: GameState; feedback: string } {
  const biz = (state.sideBusinesses ?? []).find((b) => b.id === bizId);
  if (!biz) return { state, feedback: 'Empresa não encontrada.' };
  const salvage = Math.round((biz.totalInvested * (biz.health / 100) * 0.55) / 5_000) * 5_000;
  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash + salvage },
      sideBusinesses: state.sideBusinesses.filter((b) => b.id !== bizId),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Venda/Liquidação: ${biz.name}`,
          amount: salvage,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Você vendeu/encerrou ${biz.name} e recuperou ${formatMoney(salvage)}.`,
  };
}

export function estimateSideBusinessesWeeklyNet(state: GameState): number {
  return (state.sideBusinesses ?? []).reduce((sum, b) => {
    const perfFactor = clamp(0.35 + (b.attention / 100) * 0.78 + (b.health / 100) * 0.15, 0.28, 1.25);
    const modaBonus = b.sector === 'moda' ? 1 + state.agent.reputation * 0.002 : 1;
    const rev = Math.round(b.weeklyRevenue * perfFactor * modaBonus);
    return sum + (rev - b.weeklyCost);
  }, 0);
}

export function processWeeklySideBusinesses(state: GameState): GameState {
  const list = state.sideBusinesses ?? [];
  if (list.length === 0) return state;

  let totalNet = 0;
  const surviving: SideBusiness[] = [];
  let news = [...state.news];
  let financeLogs = [...state.financeLogs];

  for (const b of list) {
    const cfg = BUSINESS_SECTORS.find((s) => s.sector === b.sector);
    const decay = cfg?.attentionDecay ?? 12;
    const nextAttention = clamp(b.attention - decay, 0, 100);
    // Market volatility + attention directly drive whether the business profits or bleeds cash!
    const marketSwing = 0.88 + Math.random() * 0.24;
    const perfFactor = clamp(0.32 + (b.attention / 100) * 0.78 + (b.health / 100) * 0.14, 0.25, 1.28);
    const modaBonus = b.sector === 'moda' ? 1 + state.agent.reputation * 0.0025 : 1;
    const rev = Math.round(b.weeklyRevenue * perfFactor * modaBonus * marketSwing);
    const net = rev - b.weeklyCost;
    totalNet += net;

    const inLoss = net < 0;
    const nextWeeksInLoss = inLoss ? b.weeksInLoss + 1 : 0;
    const healthDelta = inLoss ? -randInt(10, 18) : b.attention >= 60 ? +3 : -2;
    const nextHealth = clamp(b.health + healthDelta, 0, 100);

    // BANKRUPTCY OF SIDE BUSINESS!
    if (nextHealth <= 0 || nextWeeksInLoss >= 5) {
      news = [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'vida' as const,
          highlight: true,
          headline: `FALÊNCIA! ${b.name} fecha as portas após prejuízos seguidos!`,
          body: `Sem atenção e investimento adequados, a empresa de ${cfg?.label ?? b.sector} de ${state.agent.name} entrou em falência e encerrou atividades (investimento perdido: ${formatMoney(b.totalInvested)}).`,
        },
        ...news,
      ];
      continue;
    }

    surviving.push({
      ...b,
      attention: nextAttention,
      health: nextHealth,
      weeksInLoss: nextWeeksInLoss,
      managedThisWeek: false,
    });
  }

  if (totalNet !== 0) {
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: totalNet >= 0 ? 'Lucro semanal das empresas paralelas' : 'Prejuízo semanal das empresas paralelas',
        amount: totalNet,
        scope: 'agency' as const,
      },
      ...financeLogs,
    ];
  }

  return {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + totalNet,
    },
    sideBusinesses: surviving,
    news: news.slice(0, 50),
    financeLogs: financeLogs.slice(0, 60),
  };
}

// =========================================================================
// 5. FÓRMULA 1: APOSTAS EM CORRIDAS + ESCUDERIA PRÓPRIA & CARROS DE CORRIDA
// =========================================================================

export const F1_RIVAL_GRID = [
  { name: 'Max Verstappen', team: 'Red Bull Racing', odds: 2.1, power: 91 },
  { name: 'Lando Norris', team: 'McLaren F1', odds: 2.9, power: 88 },
  { name: 'Lewis Hamilton', team: 'Scuderia Ferrari', odds: 3.4, power: 87 },
  { name: 'George Russell', team: 'Mercedes AMG', odds: 4.6, power: 84 },
  { name: 'Fernando Alonso', team: 'Aston Martin', odds: 7.2, power: 79 },
];

export function createInitialRacingTeam(): RacingTeamState {
  return {
    owned: false,
    name: 'Sem Escuderia',
    level: 0,
    weeklySponsor: 0,
    weeklyUpkeep: 0,
    cars: [],
    racedThisWeek: false,
  };
}

export const RACING_TEAM_TIERS: Record<
  number,
  { name: string; cost: number; maxCars: number; weeklySponsor: number; weeklyUpkeep: number }
> = {
  1: { name: 'Escuderia GT & F3', cost: 1_200_000, maxCars: 2, weeklySponsor: 32_000, weeklyUpkeep: 18_000 },
  2: { name: 'Escuderia Pro F2', cost: 2_800_000, maxCars: 3, weeklySponsor: 75_000, weeklyUpkeep: 38_000 },
  3: { name: 'Escuderia Oficial Fórmula 1', cost: 6_500_000, maxCars: 4, weeklySponsor: 185_000, weeklyUpkeep: 85_000 },
};

export const RACING_CAR_CATALOG: {
  id: string;
  name: string;
  tier: RacingCar['tier'];
  price: number;
  engine: number;
  aero: number;
  driverSkill: number;
  minTeamLevel: number;
}[] = [
  { id: 'car_f3', name: 'Monoposto F3 Sprint', tier: 'F3', price: 290_000, engine: 66, aero: 65, driverSkill: 68, minTeamLevel: 1 },
  { id: 'car_gt', name: 'GT3 Biturbo Endurance', tier: 'GT', price: 680_000, engine: 74, aero: 72, driverSkill: 74, minTeamLevel: 1 },
  { id: 'car_f2', name: 'Protótipo F2 Carbono', tier: 'F2', price: 1_450_000, engine: 81, aero: 80, driverSkill: 80, minTeamLevel: 2 },
  { id: 'car_f1', name: 'Monoposto F1 V6 Híbrido', tier: 'F1', price: 3_200_000, engine: 88, aero: 87, driverSkill: 86, minTeamLevel: 3 },
];

export function getRacingCarPower(car: RacingCar): number {
  return Number((car.engine * 0.38 + car.aero * 0.34 + car.driverSkill * 0.28).toFixed(1));
}

export function openOrUpgradeRacingTeamAction(
  state: GameState,
  customName?: string
): { state: GameState; feedback: string } {
  const nextLv = (state.racingTeam?.level ?? 0) + 1;
  const tier = RACING_TEAM_TIERS[nextLv];
  if (!tier) return { state, feedback: 'Sua Escuderia já é nível máximo (Fórmula 1 Oficial)!' };
  if (state.agent.cash < tier.cost) {
    return { state, feedback: `Você precisa de ${formatMoney(tier.cost)} para fundar/evoluir a escuderia.` };
  }

  const teamName =
    state.racingTeam?.owned && state.racingTeam.name
      ? state.racingTeam.name
      : customName?.trim() || `${state.agent.agencyName.split(' ')[0]} Racing F1`;

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - tier.cost,
          reputation: clamp(state.agent.reputation + 4, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text:
                nextLv === 1
                  ? `Fundou a escuderia de automobilismo "${teamName}"!`
                  : `Elevou a escuderia "${teamName}" para ${tier.name}!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        racingTeam: {
          owned: true,
          name: teamName,
          level: nextLv,
          weeklySponsor: tier.weeklySponsor,
          weeklyUpkeep: tier.weeklyUpkeep,
          cars: state.racingTeam?.cars ?? [],
          racedThisWeek: false,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'vida' as const,
            highlight: true,
            headline: `ACELERA! ${state.agent.name} lança a escuderia ${teamName} (${tier.name})!`,
            body: `O império expande para o automobilismo com patrocínio de ${formatMoney(tier.weeklySponsor)}/sem!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Escuderia: ${teamName} (Nv.${nextLv})`,
            amount: -tier.cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      45
    ),
    feedback: `${teamName} (${tier.name}) ativa! Compre carros de corrida e dispute os GPs!`,
  };
}

export function buyRacingCarAction(
  state: GameState,
  catalogId: string
): { state: GameState; feedback: string } {
  const team = state.racingTeam;
  if (!team?.owned) return { state, feedback: 'Compre sua Escuderia primeiro!' };
  const tierCfg = RACING_TEAM_TIERS[team.level];
  if (team.cars.length >= tierCfg.maxCars) {
    return { state, feedback: `Garagem cheia (${tierCfg.maxCars} carros). Evolua sua Escuderia!` };
  }
  const tpl = RACING_CAR_CATALOG.find((c) => c.id === catalogId);
  if (!tpl) return { state, feedback: 'Carro inválido.' };
  if (team.level < tpl.minTeamLevel) {
    return { state, feedback: `Este carro exige Escuderia Nível ${tpl.minTeamLevel}.` };
  }
  if (state.agent.cash < tpl.price) {
    return { state, feedback: `Você precisa de ${formatMoney(tpl.price)} para comprar ${tpl.name}.` };
  }

  const car: RacingCar = {
    id: uid('rcr'),
    name: `${tpl.name} #${randInt(1, 99)}`,
    tier: tpl.tier,
    engine: tpl.engine,
    aero: tpl.aero,
    driverSkill: tpl.driverSkill,
    value: tpl.price,
    wins: 0,
    podiums: 0,
    races: 0,
    upgradedThisWeek: false,
  };

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - tpl.price },
      racingTeam: {
        ...team,
        cars: [car, ...team.cars],
      },
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Compra carro de corrida: ${car.name}`,
          amount: -tpl.price,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `${car.name} chegou à garagem da ${team.name}! Melhore motor/aero e bote para correr no GP!`,
  };
}

export function upgradeRacingCarAction(
  state: GameState,
  carId: string,
  part: 'engine' | 'aero' | 'driverSkill'
): { state: GameState; feedback: string } {
  const team = state.racingTeam;
  if (!team?.owned) return { state, feedback: 'Sem escuderia.' };
  const car = team.cars.find((c) => c.id === carId);
  if (!car) return { state, feedback: 'Carro não encontrado.' };
  if (car.upgradedThisWeek) return { state, feedback: `${car.name} já recebeu pacote de evolução esta semana.` };
  if (car[part] >= 99) return { state, feedback: 'Este componente já está no nível máximo (99)!' };

  const cost = car.tier === 'F1' ? 160_000 : car.tier === 'F2' ? 90_000 : 45_000;
  if (state.agent.cash < cost) {
    return { state, feedback: `Pacote de melhoria custa ${formatMoney(cost)}.` };
  }

  const gain = randInt(2, 4);
  const label = part === 'engine' ? 'Motor' : part === 'aero' ? 'Aerodinâmica' : 'Piloto';
  const nextVal = clamp(car[part] + gain, 50, 99);

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - cost },
      racingTeam: {
        ...team,
        cars: team.cars.map((c) =>
          c.id === carId
            ? {
                ...c,
                [part]: nextVal,
                value: c.value + Math.round(cost * 0.7),
                upgradedThisWeek: true,
              }
            : c
        ),
      },
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Upgrade F1 (${label}): ${car.name}`,
          amount: -cost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `${label} do ${car.name} evoluiu para ${nextVal} (+${gain})!`,
  };
}

export function betOnFormula1Action(
  state: GameState,
  driverIdx: number,
  stake: number
): { state: GameState; feedback: string } {
  if (state.f1BetDoneThisWeek) {
    return { state, feedback: 'O Grande Prêmio de F1 desta semana já terminou! Avance a semana.' };
  }
  const chosen = F1_RIVAL_GRID[driverIdx];
  if (!chosen) return { state, feedback: 'Piloto inválido.' };
  if (state.agent.cash < stake) {
    return { state, feedback: `Caixa insuficiente para apostar ${formatMoney(stake)}.` };
  }

  const results = F1_RIVAL_GRID.map((d, idx) => ({
    ...d,
    idx,
    score: d.power + Math.random() * 19,
  })).sort((a, b) => b.score - a.score);

  const winner = results[0];
  const won = winner.idx === driverIdx;
  const payout = won ? Math.round(stake * chosen.odds) : 0;
  const net = payout - stake;

  return {
    state: {
      ...state,
      f1BetDoneThisWeek: true,
      agent: { ...state.agent, cash: state.agent.cash + net },
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: won ? `Aposta F1 ganha (${chosen.name} ${chosen.odds}x)` : `Aposta F1 perdida (${chosen.name})`,
          amount: net,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: won
      ? `BANDEIRA QUADRICULADA! ${winner.name} (${winner.team}) venceu o GP e você ganhou ${formatMoney(payout)} (${chosen.odds}x)!`
      : `${winner.name} venceu o GP! Seu palpite (${chosen.name}) terminou em ${results.findIndex((r) => r.idx === driverIdx) + 1}º lugar.`,
  };
}

export function raceOwnF1CarAction(
  state: GameState,
  carId: string,
  betStake: number
): { state: GameState; feedback: string } {
  const team = state.racingTeam;
  if (!team?.owned) return { state, feedback: 'Você precisa ter uma Escuderia.' };
  if (team.racedThisWeek || state.f1BetDoneThisWeek) {
    return { state, feedback: 'O Grande Prêmio desta semana já foi disputado! Avance a semana.' };
  }
  const car = team.cars.find((c) => c.id === carId);
  if (!car) return { state, feedback: 'Carro não encontrado na garagem.' };

  const entryFee = car.tier === 'F1' ? 85_000 : car.tier === 'F2' ? 45_000 : 20_000;
  const totalUpfront = entryFee + Math.max(0, betStake);
  if (state.agent.cash < totalUpfront) {
    return { state, feedback: `Você precisa de ${formatMoney(totalUpfront)} (logística ${formatMoney(entryFee)} + aposta).` };
  }

  const myPow = getRacingCarPower(car);
  const gridPenalty = car.tier === 'F1' ? 0 : car.tier === 'F2' ? -6 : -12;
  const myEffective = myPow + gridPenalty;
  const winProb = clamp(0.1 + (myEffective - 70) * 0.018, 0.1, 0.65);
  const odds = Number(clamp(0.95 / winProb, 1.5, 8.5).toFixed(2));

  const grid = [
    { id: car.id, name: `${team.name} (${car.tier})`, isMine: true, score: myEffective + Math.random() * 20 },
    ...F1_RIVAL_GRID.map((d, i) => ({
      id: `f1_${i}`,
      name: `${d.name} (${d.team})`,
      isMine: false,
      score: d.power + Math.random() * 20,
    })),
  ].sort((a, b) => b.score - a.score);

  const pos = grid.findIndex((g) => g.isMine) + 1;
  const won = pos === 1;
  const podium = pos <= 3;

  const baseWinPrize = car.tier === 'F1' ? 980_000 : car.tier === 'F2' ? 520_000 : car.tier === 'GT' ? 320_000 : 185_000;
  const trackPrize = won ? baseWinPrize : podium ? Math.round(baseWinPrize * 0.38) : 0;
  const betPayout = won && betStake > 0 ? Math.round(betStake * odds) : 0;
  const totalReturn = trackPrize + betPayout;
  const net = totalReturn - totalUpfront;

  return {
    state: addXp(
      {
        ...state,
        f1BetDoneThisWeek: true,
        agent: {
          ...state.agent,
          cash: state.agent.cash + net,
          reputation: clamp(state.agent.reputation + (won ? 3 : podium ? 1 : 0), 0, 100),
        },
        racingTeam: {
          ...team,
          racedThisWeek: true,
          cars: team.cars.map((c) =>
            c.id === car.id
              ? {
                  ...c,
                  wins: c.wins + (won ? 1 : 0),
                  podiums: c.podiums + (podium ? 1 : 0),
                  races: c.races + 1,
                }
              : c
          ),
        },
        news: won
          ? [
              {
                id: uid('news'),
                season: state.season,
                week: state.week,
                category: 'vida' as const,
                highlight: true,
                headline: `VITÓRIA NA F1! Escuderia ${team.name} vence o Grande Prêmio!`,
                body: `O carro ${car.name} desbancou Red Bull, Ferrari e McLaren e faturou ${formatMoney(totalReturn)}!`,
              },
              ...state.news,
            ].slice(0, 50)
          : state.news,
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: won ? `Vitória GP F1: ${team.name}` : `GP F1: ${team.name} (${pos}º lugar)`,
            amount: net,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      won ? 40 : podium ? 20 : 10
    ),
    feedback: won
      ? `VITÓRIA NO GP! ${team.name} cruzou em 1º! Prêmio ${formatMoney(trackPrize)}${betPayout > 0 ? ` + Aposta ${formatMoney(betPayout)}` : ''} = +${formatMoney(totalReturn)}!`
      : podium
        ? `PÓDIO (${pos}º lugar)! ${team.name} garantiu ${formatMoney(trackPrize)} (vencedor: ${grid[0].name}).`
        : `${team.name} terminou em ${pos}º lugar (vencedor: ${grid[0].name}). Evolua Motor e Aero na garagem!`,
  };
}

// =========================================================================
// 6. SELEÇÕES NACIONAIS — ELEIÇÃO PARA PRESIDENTE POR 2 ANOS!
// =========================================================================

export interface NationalTeamOption {
  id: string;
  nationName: string;
  federationName: string;
  flag: string;
  minReputation: number;
  campaignCost: number;
  weeklySalary: number;
  power: number;
}

export const NATIONAL_TEAMS_CATALOG: NationalTeamOption[] = [
  { id: 'nat_bra', nationName: 'Seleção Brasileira', federationName: 'CBF', flag: '🇧🇷', minReputation: 74, campaignCost: 350_000, weeklySalary: 68_000, power: 88 },
  { id: 'nat_arg', nationName: 'Seleção Argentina', federationName: 'AFA', flag: '🇦🇷', minReputation: 76, campaignCost: 380_000, weeklySalary: 72_000, power: 90 },
  { id: 'nat_por', nationName: 'Seleção Portuguesa', federationName: 'FPF', flag: '🇵🇹', minReputation: 68, campaignCost: 260_000, weeklySalary: 58_000, power: 86 },
  { id: 'nat_esp', nationName: 'Seleção Espanhola', federationName: 'RFEF', flag: '🇪🇸', minReputation: 78, campaignCost: 420_000, weeklySalary: 76_000, power: 91 },
  { id: 'nat_fra', nationName: 'Seleção Francesa', federationName: 'FFF', flag: '🇫🇷', minReputation: 80, campaignCost: 450_000, weeklySalary: 80_000, power: 91 },
  { id: 'nat_eng', nationName: 'Seleção Inglesa', federationName: 'The FA', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', minReputation: 75, campaignCost: 390_000, weeklySalary: 74_000, power: 88 },
];

export function runForNationalTeamPresidentAction(
  state: GameState,
  nationId: string
): { state: GameState; feedback: string } {
  if (state.nationalTeamPresidency) {
    return {
      state,
      feedback: `Você já é Presidente da ${state.nationalTeamPresidency.nationName} até ${state.nationalTeamPresidency.endSeason}!`,
    };
  }
  const nat = NATIONAL_TEAMS_CATALOG.find((n) => n.id === nationId);
  if (!nat) return { state, feedback: 'Seleção inválida.' };

  const cooldownSeason = state.nationalTeamElectionCooldowns?.[nationId] ?? 0;
  if (cooldownSeason > state.season) {
    return {
      state,
      feedback: `Você perdeu a eleição recente na ${nat.federationName}. Nova candidatura liberada em ${cooldownSeason}.`,
    };
  }
  if (state.agent.reputation < nat.minReputation) {
    return {
      state,
      feedback: `A eleição da ${nat.federationName} exige Reputação mínima ${nat.minReputation} (sua: ${state.agent.reputation}).`,
    };
  }
  if (state.agent.cash < nat.campaignCost) {
    return {
      state,
      feedback: `A campanha eleitoral na ${nat.federationName} custa ${formatMoney(nat.campaignCost)}.`,
    };
  }

  // Federation Election Vote!
  const baseSupport =
    45 +
    (state.agent.reputation - nat.minReputation) * 0.9 +
    state.agent.skills.influence * 1.8 +
    state.agent.trophiesAsOwner * 2.5;
  const yesPct = clamp(Number((baseSupport + randInt(-18, 18)).toFixed(1)), 24.5, 86.4);
  const won = yesPct >= 50.1;

  if (!won) {
    return {
      state: {
        ...state,
        agent: { ...state.agent, cash: state.agent.cash - nat.campaignCost },
        nationalTeamElectionCooldowns: {
          ...(state.nationalTeamElectionCooldowns ?? {}),
          [nationId]: state.season + 1,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'bastidores' as const,
            headline: `Eleição na ${nat.federationName}: ${state.agent.name} perde votação (${yesPct}%)`,
            body: `Os presidentes de federações barraram a candidatura à ${nat.nationName}. Nova chance na próxima temporada.`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Campanha eleitoral ${nat.federationName}`,
            amount: -nat.campaignCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      feedback: `Derrota na votação da ${nat.federationName} (${yesPct}% dos votos)! Tente novamente em ${state.season + 1}.`,
    };
  }

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - nat.campaignCost,
          reputation: clamp(state.agent.reputation + 6, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `ELEITO Presidente da ${nat.nationName} (${nat.federationName}) por 2 anos com ${yesPct}% dos votos!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        nationalTeamPresidency: {
          nationId: nat.id,
          nationName: nat.nationName,
          federationName: nat.federationName,
          flag: nat.flag,
          weeklySalary: nat.weeklySalary,
          startSeason: state.season,
          endSeason: state.season + 2, // 2-year term!
          approval: 74,
          matchesWon: 0,
          matchesPlayed: 0,
          trophies: 0,
          friendlyDoneThisWeek: false,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'premio' as const,
            highlight: true,
            headline: `ELEITO! ${state.agent.name} é o novo Presidente da ${nat.nationName} (${yesPct}%)!`,
            body: `Com mandato de 2 anos até ${state.season + 2}, o dirigente assume a ${nat.federationName} recebendo ${formatMoney(nat.weeklySalary)}/sem!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Campanha vitoriosa ${nat.federationName}`,
            amount: -nat.campaignCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      100
    ),
    feedback: `ELEITO COM ${yesPct}%! Você agora é Presidente da ${nat.nationName} (${nat.federationName}) por 2 anos!`,
  };
}

export function organizeNationalTeamMatchAction(
  state: GameState,
  kind: 'friendly' | 'tournament'
): { state: GameState; feedback: string } {
  const natPres = state.nationalTeamPresidency;
  if (!natPres) return { state, feedback: 'Você não preside nenhuma Seleção.' };
  if (natPres.friendlyDoneThisWeek) {
    return { state, feedback: 'A Seleção já entrou em campo nesta semana!' };
  }

  const natInfo = NATIONAL_TEAMS_CATALOG.find((n) => n.id === natPres.nationId);
  const opponents = NATIONAL_TEAMS_CATALOG.filter((n) => n.id !== natPres.nationId);
  const opp = pick(opponents);

  const myPow = (natInfo?.power ?? 86) + Math.random() * 14;
  const oppPow = opp.power + Math.random() * 14;
  const won = myPow >= oppPow;
  const myGoals = won ? randInt(2, 4) : randInt(0, 1);
  const oppGoals = won ? randInt(0, myGoals - 1) : randInt(myGoals + 1, 3);

  const bonus =
    kind === 'tournament'
      ? won
        ? 380_000
        : 60_000
      : won
        ? 140_000
        : 35_000;
  const repGain = won ? (kind === 'tournament' ? 4 : 2) : -1;
  const appDelta = won ? (kind === 'tournament' ? 12 : 6) : -7;

  // Boost value of agent's clients if Brazil or top stars!
  const updatedPlayers = state.players.map((p) =>
    p.isClient && p.ovr >= 74 && won
      ? {
          ...p,
          nationalTeamCaps: (p.nationalTeamCaps ?? 0) + 1,
          nationalTeamGoals: (p.nationalTeamGoals ?? 0) + (p.position === 'ATA' && Math.random() < 0.45 ? 1 : 0),
          marketValue: Math.round((p.marketValue * 1.04) / 50_000) * 50_000,
        }
      : p
  );

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash + bonus,
          reputation: clamp(state.agent.reputation + repGain, 0, 100),
        },
        players: updatedPlayers,
        nationalTeamPresidency: {
          ...natPres,
          approval: clamp(natPres.approval + appDelta, 10, 100),
          matchesPlayed: natPres.matchesPlayed + 1,
          matchesWon: natPres.matchesWon + (won ? 1 : 0),
          trophies: natPres.trophies + (kind === 'tournament' && won ? 1 : 0),
          friendlyDoneThisWeek: true,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'premio' as const,
            highlight: kind === 'tournament' && won,
            headline:
              kind === 'tournament' && won
                ? `TAÇA INTERNACIONAL! ${natPres.nationName} vence ${opp.nationName} (${myGoals}x${oppGoals})!`
                : `Data FIFA: ${natPres.nationName} ${myGoals} x ${oppGoals} ${opp.nationName}`,
            body: `Sob presidência de ${state.agent.name}, a ${natPres.federationName} faturou +${formatMoney(bonus)} em premiação/bilheteria!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `${natPres.federationName}: ${kind === 'tournament' ? 'Torneio Internacional' : 'Amistoso Data FIFA'}`,
            amount: bonus,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      won ? 35 : 15
    ),
    feedback: won
      ? `${natPres.flag} VITÓRIA! ${natPres.nationName} ${myGoals}x${oppGoals} ${opp.nationName}! +${formatMoney(bonus)} e +${repGain} Rep!`
      : `${natPres.flag} Derrota: ${natPres.nationName} ${myGoals}x${oppGoals} ${opp.nationName}. (+${formatMoney(bonus)} de cota)`,
  };
}

export function resignNationalTeamPresidentAction(state: GameState): { state: GameState; feedback: string } {
  const natPres = state.nationalTeamPresidency;
  if (!natPres) return { state, feedback: 'Você não preside nenhuma Seleção.' };
  return {
    state: {
      ...state,
      nationalTeamPresidency: null,
    },
    feedback: `Você renunciou à presidência da ${natPres.nationName} (${natPres.federationName}).`,
  };
}
