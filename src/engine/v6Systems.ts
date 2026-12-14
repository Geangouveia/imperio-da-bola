import {
  AgentChild,
  AgentVices,
  Division,
  GameState,
} from './types';
import { clamp, formatMoney, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { createInitialChildTraits } from './v13ChildSystems';

// =========================================================================
// 1. MULTI-CLUBES: REQUISITO DE REPUTAÇÃO & SELEÇÃO DE CLUBE DO GRUPO
// =========================================================================

export function getClubOwnershipMinRep(division: Division): number {
  if (division === 1) return 80;
  if (division === 2) return 60;
  if (division === 3) return 44;
  return 30;
}

export function selectActiveOwnedClubAction(state: GameState, clubId: string): GameState {
  if (!state.ownedClubIds.includes(clubId)) return state;
  return {
    ...state,
    ownedClubId: clubId,
  };
}

export function clearPurchaseAnimation(state: GameState): GameState {
  return {
    ...state,
    lastPurchasedClubId: null,
  };
}

// =========================================================================
// 2. EMPRESA PRÓPRIA DE CASA DE APOSTAS (PATROCINAR & ALICIAR JOGADORES!)
// =========================================================================

export const BETTING_CO_TIERS: Record<
  number,
  { name: string; cost: number; minRep: number; weeklyProfit: number; maxSponsored: number }
> = {
  1: { name: 'Bet Regional Oficial', cost: 1_450_000, minRep: 36, weeklyProfit: 14_000, maxSponsored: 4 },
  2: { name: 'Bet Nacional Sports', cost: 4_200_000, minRep: 55, weeklyProfit: 42_000, maxSponsored: 8 },
  3: { name: 'Bet Global Império', cost: 10_500_000, minRep: 74, weeklyProfit: 110_000, maxSponsored: 16 },
};

export function openOrUpgradeBettingCompanyAction(
  state: GameState,
  customName?: string
): { state: GameState; feedback: string } {
  const nextLv = state.bettingCompany.level + 1;
  const tier = BETTING_CO_TIERS[nextLv];
  if (!tier) return { state, feedback: 'Sua casa de apostas já está no nível máximo!' };
  if (state.agent.reputation < tier.minRep) {
    return { state, feedback: `Licença exige Reputação mínima ${tier.minRep} (sua: ${state.agent.reputation}).` };
  }
  if (state.agent.cash < tier.cost) {
    return { state, feedback: `Você precisa de ${formatMoney(tier.cost)} para abrir/expandir a casa de apostas.` };
  }

  const brandName =
    state.bettingCompany.owned && state.bettingCompany.name
      ? state.bettingCompany.name
      : customName?.trim() || `${state.agent.agencyName.split(' ')[0]}Bet`;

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
                  ? `Abriu a própria casa de apostas "${brandName}"!`
                  : `Expandiu a casa de apostas "${brandName}" para Nível ${nextLv}.`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        bettingCompany: {
          owned: true,
          name: brandName,
          level: nextLv,
          weeklyProfit: tier.weeklyProfit,
          sponsoredPlayerIds: state.bettingCompany.sponsoredPlayerIds,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'mercado' as const,
            highlight: true,
            headline: `${state.agent.name} inaugura a casa de apostas ${brandName}!`,
            body: `A nova plataforma esportiva já nasce patrocinando jogadores e gerando ${formatMoney(tier.weeklyProfit)}/sem para o grupo.`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Casa de Apostas: ${brandName} (Nv.${nextLv})`,
            amount: -tier.cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      45
    ),
    feedback: `${brandName} Nv.${nextLv} ativa! Lucro de +${formatMoney(tier.weeklyProfit)}/sem e até ${tier.maxSponsored} atletas patrocinados!`,
  };
}

export function sponsorPlayerWithBettingCoAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  if (!state.bettingCompany.owned) {
    return { state, feedback: 'Abra sua própria Casa de Apostas primeiro!' };
  }
  const tier = BETTING_CO_TIERS[state.bettingCompany.level];
  if (state.bettingCompany.sponsoredPlayerIds.includes(playerId)) {
    return { state, feedback: 'Este atleta já é patrocinado pela sua casa de apostas!' };
  }
  if (state.bettingCompany.sponsoredPlayerIds.length >= tier.maxSponsored) {
    return {
      state,
      feedback: `Limite de ${tier.maxSponsored} atletas patrocinados atingido. Expanda sua casa de apostas!`,
    };
  }
  const player = state.players.find((p) => p.id === playerId && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado.' };

  const signCost = 30_000;
  if (state.agent.cash < signCost) {
    return { state, feedback: `Contrato publicitário custa ${formatMoney(signCost)}.` };
  }

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - signCost,
      },
      bettingCompany: {
        ...state.bettingCompany,
        sponsoredPlayerIds: [...state.bettingCompany.sponsoredPlayerIds, playerId],
      },
      players: state.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              loyalty: clamp(p.loyalty + 14, 0, 100),
              morale: clamp(p.morale + 6, 0, 100),
              friendship: clamp((p.friendship ?? 12) + 22, 0, 100),
              monthlySponsor: p.monthlySponsor + 10_000,
            }
          : p
      ),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Patrocínio ${state.bettingCompany.name}: ${player.name}`,
          amount: -signCost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `${state.bettingCompany.name} agora patrocina ${player.name}! (+22 Amizade — já pode conversar com ele, mandar presentes e até convidá-lo p/ sua empresa!)`,
  };
}

// =========================================================================
// 3. LOTERIA MEGA DA BOLA — BILHETE DA SORTE (PRÊMIO DE R$ 10 MILHÕES!)
// =========================================================================

export function buyLotteryTicketAction(state: GameState): { state: GameState; feedback: string } {
  if (state.lotteryPlayedThisWeek) {
    return { state, feedback: 'Você já comprou o bilhete da Mega da Bola esta semana! Avance a semana para o próximo sorteio.' };
  }
  const ticketCost = 1_500;
  if (state.agent.cash < ticketCost) {
    return { state, feedback: `O bilhete custa ${formatMoney(ticketCost)}.` };
  }

  // Generate 6 display numbers
  const nums = new Set<number>();
  while (nums.size < 6) nums.add(randInt(1, 60));
  const ticketStr = [...nums]
    .sort((a, b) => a - b)
    .map((n) => String(n).padStart(2, '0'))
    .join('-');

  const roll = Math.random();
  let prize = 0;
  let headline = '';
  let feedback = '';

  if (roll < 0.0022) {
    // JACKPOT 10 MILLION! (~1 in 455 — verdadeira sorte grande!)
    prize = 10_000_000;
    headline = `LOTERIA! ${state.agent.name} acerta as 6 dezenas e ganha R$ 10 MILHÕES!`;
    feedback = `BILHETE PREMIADO (${ticketStr})! VOCÊ GANHOU R$ 10.000.000 NA MEGA DA BOLA!! Sua vida acabou de virar!`;
  } else if (roll < 0.014) {
    prize = 140_000;
    headline = `${state.agent.name} fatura Quina na loteria esportiva (+R$ 140 mil)!`;
    feedback = `QUINA (${ticketStr})! Você acertou 5 números e levou ${formatMoney(prize)}!`;
  } else if (roll < 0.07) {
    prize = 9_000;
    feedback = `QUADRA (${ticketStr})! Você ganhou ${formatMoney(prize)} no sorteio!`;
  } else {
    feedback = `Bilhete ${ticketStr} não premiado desta vez. Quem sabe na próxima semana!`;
  }

  const net = prize - ticketCost;
  const milestones =
    prize >= 10_000_000
      ? [
          {
            season: state.season,
            week: state.week,
            text: `GANHOU R$ 10 MILHÕES na loteria Mega da Bola (dezenas ${ticketStr})!`,
          },
          ...state.agent.milestones,
        ].slice(0, 25)
      : state.agent.milestones;

  return {
    state: {
      ...state,
      lotteryPlayedThisWeek: true,
      agent: {
        ...state.agent,
        cash: state.agent.cash + net,
        milestones,
      },
      news: headline
        ? [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'vida' as const,
              highlight: prize >= 10_000_000,
              headline,
              body: `Com bilhete de apenas R$ 1.500 (${ticketStr}), o empresário acertou na sorte grande e chocou o mercado!`,
            },
            ...state.news,
          ].slice(0, 50)
        : state.news,
      financeLogs:
        prize > 0
          ? [
              {
                id: uid('fin'),
                season: state.season,
                week: state.week,
                label: `Prêmio Mega da Bola (${ticketStr})`,
                amount: net,
                scope: 'agency' as const,
              },
              ...state.financeLogs,
            ].slice(0, 60)
          : state.financeLogs,
    },
    feedback,
  };
}

// =========================================================================
// 4. VÍCIOS DO EMPRESÁRIO (BEBER, FUMAR, DEPENDÊNCIA, REAB & FALÊNCIA!)
// =========================================================================

export function getDefaultVices(): AgentVices {
  return {
    drinkCount: 0,
    smokeCount: 0,
    alcoholRisk: 0,
    smokingRisk: 0,
    alcoholAddicted: false,
    smokingAddicted: false,
    drugsCount: 0,
    drugsRisk: 0,
    drugsAddicted: false,
    gamblingCount: 0,
    gamblingRisk: 0,
    gamblingAddicted: false,
    health: 95,
    stress: 15,
  };
}

export function drinkAlcoholAction(state: GameState): { state: GameState; feedback: string } {
  const cost = 1_200;
  if (state.agent.cash < cost) {
    return { state, feedback: 'Sem dinheiro nem para pagar a conta do bar.' };
  }
  const v = state.agent.vices ?? getDefaultVices();
  const nextRisk = clamp(v.alcoholRisk + randInt(10, 17), 0, 100);
  const becomesAddicted =
    v.alcoholAddicted || (nextRisk >= 24 && Math.random() * 100 < nextRisk * 0.62);

  const nextVices: AgentVices = {
    ...v,
    drinkCount: v.drinkCount + 1,
    alcoholRisk: becomesAddicted ? 100 : nextRisk,
    alcoholAddicted: becomesAddicted,
    stress: clamp(v.stress - 16, 0, 100),
    health: clamp(v.health - 3, 10, 100),
  };

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        vices: nextVices,
      },
    },
    feedback:
      becomesAddicted && !v.alcoholAddicted
        ? 'ALERTA GRAVE: Você desenvolveu VÍCIO EM ÁLCOOL! Seus gastos semanais vão disparar até você pagar tratamento!'
        : becomesAddicted
          ? 'Você bebeu novamente em meio ao vício (-3 Saúde). Procure reabilitação antes de falir!'
          : `Você tomou uns drinks para aliviar o estresse. Risco de vício em álcool subiu para ${nextRisk}%.`,
  };
}

export function smokeCigaretteAction(state: GameState): { state: GameState; feedback: string } {
  const cost = 350;
  if (state.agent.cash < cost) {
    return { state, feedback: 'Caixa zerado.' };
  }
  const v = state.agent.vices ?? getDefaultVices();
  const nextRisk = clamp(v.smokingRisk + randInt(13, 21), 0, 100);
  const becomesAddicted =
    v.smokingAddicted || (nextRisk >= 25 && Math.random() * 100 < nextRisk * 0.66);

  const nextVices: AgentVices = {
    ...v,
    smokeCount: v.smokeCount + 1,
    smokingRisk: becomesAddicted ? 100 : nextRisk,
    smokingAddicted: becomesAddicted,
    stress: clamp(v.stress - 12, 0, 100),
    health: clamp(v.health - 4, 10, 100),
  };

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        vices: nextVices,
      },
    },
    feedback:
      becomesAddicted && !v.smokingAddicted
        ? 'ALERTA GRAVE: Você ficou VICIADO EM CIGARRO! Saúde caindo e despesas médicas semanais ativadas!'
        : becomesAddicted
          ? 'Mais um maço no vício (-4 Saúde). Faça tratamento médico!'
          : `Você fumou para segurar a pressão. Risco de dependência subiu para ${nextRisk}%.`,
  };
}

export function treatViceAction(
  state: GameState,
  kind: 'alcohol' | 'smoking' | 'drugs' | 'gambling'
): { state: GameState; feedback: string } {
  const v = state.agent.vices ?? getDefaultVices();
  const costMap = {
    alcohol: 240_000,
    smoking: 110_000,
    drugs: 480_000,
    gambling: 320_000,
  };
  const labelMap = {
    alcohol: 'Álcool',
    smoking: 'Tabagismo',
    drugs: 'Dependência Química (Drogas)',
    gambling: 'Compulsão por Jogos/Cassino',
  };
  const cureChanceMap = {
    alcohol: 0.68,
    smoking: 0.75,
    drugs: 0.56,
    gambling: 0.65,
  };

  const cost = costMap[kind];
  if (state.agent.cash < cost) {
    return {
      state,
      feedback: `Tratamento de ${labelMap[kind]} custa ${formatMoney(cost)}. Venda bens ou pegue empréstimo antes de quebrar!`,
    };
  }

  const cured = Math.random() < cureChanceMap[kind];
  let nextVices: AgentVices = { ...v };
  if (kind === 'alcohol') {
    nextVices = {
      ...v,
      alcoholAddicted: !cured,
      alcoholRisk: cured ? 10 : 65,
      health: clamp(v.health + (cured ? 18 : 6), 10, 100),
    };
  } else if (kind === 'smoking') {
    nextVices = {
      ...v,
      smokingAddicted: !cured,
      smokingRisk: cured ? 10 : 65,
      health: clamp(v.health + (cured ? 15 : 5), 10, 100),
    };
  } else if (kind === 'drugs') {
    nextVices = {
      ...v,
      drugsAddicted: !cured,
      drugsRisk: cured ? 12 : 70,
      health: clamp(v.health + (cured ? 24 : 8), 10, 100),
    };
  } else {
    nextVices = {
      ...v,
      gamblingAddicted: !cured,
      gamblingRisk: cured ? 10 : 65,
      stress: clamp(v.stress - (cured ? 22 : 8), 0, 100),
    };
  }

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        vices: nextVices,
      },
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Clínica de reabilitação (${labelMap[kind]})`,
          amount: -cost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: cured
      ? `Recuperação concluída! Você venceu o vício em ${labelMap[kind]}!`
      : `O tratamento aliviou os sintomas, mas você teve recaída e precisará de nova internação! (-${formatMoney(cost)})`,
  };
}

export function processWeeklyVicesAndBankruptcy(state: GameState): GameState {
  const v = state.agent.vices ?? getDefaultVices();
  let viceDrain = 0;
  let healthDelta = 0;
  let repDelta = 0;
  const stressDelta = randInt(2, 6);

  if (v.alcoholAddicted) {
    viceDrain += randInt(35_000, 68_000);
    healthDelta -= 3;
    if (Math.random() < 0.35) repDelta -= 1;
  }
  if (v.smokingAddicted) {
    viceDrain += randInt(12_000, 24_000);
    healthDelta -= 2;
  }
  if (v.drugsAddicted) {
    viceDrain += randInt(78_000, 155_000);
    healthDelta -= 5;
    if (Math.random() < 0.5) repDelta -= 2;
  }
  if (v.gamblingAddicted) {
    viceDrain += randInt(55_000, 130_000);
    if (Math.random() < 0.25) repDelta -= 1;
  }

  // Natural slow decay of risk if not addicted
  const nextAlcRisk = v.alcoholAddicted ? 100 : Math.max(0, v.alcoholRisk - 1);
  const nextSmkRisk = v.smokingAddicted ? 100 : Math.max(0, v.smokingRisk - 1);
  const nextDrgRisk = v.drugsAddicted ? 100 : Math.max(0, (v.drugsRisk ?? 0) - 1);
  const nextGmbRisk = v.gamblingAddicted ? 100 : Math.max(0, (v.gamblingRisk ?? 0) - 1);

  const nextCash = state.agent.cash - viceDrain;
  const assetsValue = state.assets.reduce((s, a) => s + a.currentValue, 0);
  const horsesValue = state.horses.reduce((s, h) => s + h.value, 0);
  const clubEquity = state.clubs.reduce((s, c) => s + c.valuation * (c.sharesOwned / 100), 0);
  const totalNetWorth = nextCash + assetsValue + horsesValue + clubEquity;

  const activeAddictions: string[] = [];
  if (v.alcoholAddicted) activeAddictions.push('álcool');
  if (v.smokingAddicted) activeAddictions.push('cigarro');
  if (v.drugsAddicted) activeAddictions.push('drogas');
  if (v.gamblingAddicted) activeAddictions.push('jogos/cassino');
  const hasAddictedChild = (state.agent.children ?? []).some((c) => c.status === 'viciado');

  // V14 FIX: Never bankrupt a player unfairly around age 28-31 while skipping seasons or playing normally!
  // Bankruptcy ONLY occurs when:
  // (a) Untreated addictions drain cash <= -700k AND net worth <= -400k, OR
  // (b) Catastrophic debt (cash <= -1.8M AND net worth <= -1M) persists for 16+ consecutive weeks, OR
  // (c) Extreme ruin (cash <= -4M AND net worth <= -1.8M).
  const deeplyInsolvent = nextCash <= -1_800_000 && totalNetWorth <= -1_000_000;
  const nextInsolventWeeks = deeplyInsolvent ? (state.insolventWeeks ?? 0) + 1 : 0;
  const isBankrupt =
    (activeAddictions.length > 0 && nextCash <= -700_000 && totalNetWorth <= -400_000) ||
    (deeplyInsolvent && nextInsolventWeeks >= 16) ||
    (nextCash <= -4_000_000 && totalNetWorth <= -1_800_000);

  let bankruptReason: string | undefined;
  if (isBankrupt) {
    bankruptReason =
      activeAddictions.length > 0
        ? `Os gastos fora de controle com seus vícios (${activeAddictions.join(', ')}) e dívidas consumiram todo o patrimônio da ${state.agent.agencyName}. A Justiça decretou falência.`
        : hasAddictedChild
          ? `Tentando salvar seu filho do vício entre clínicas e emergências, você esgotou todo o caixa e patrimônio da ${state.agent.agencyName}. A Justiça decretou falência.`
          : `Dívidas acumuladas e prejuízos contínuos levaram a ${state.agent.agencyName} à falência total. Você pode iniciar uma nova carreira em qualquer slot.`;
  }

  const anyAddiction = activeAddictions.length > 0;
  return {
    ...state,
    insolventWeeks: nextInsolventWeeks,
    bankrupt: state.bankrupt || isBankrupt,
    bankruptReason: state.bankruptReason ?? bankruptReason,
    agent: {
      ...state.agent,
      cash: nextCash,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      vices: {
        ...v,
        alcoholRisk: nextAlcRisk,
        smokingRisk: nextSmkRisk,
        drugsRisk: nextDrgRisk,
        gamblingRisk: nextGmbRisk,
        health: clamp(v.health + healthDelta + (!anyAddiction ? 1 : 0), 5, 100),
        stress: clamp(v.stress + stressDelta, 0, 100),
      },
    },
    financeLogs:
      viceDrain > 0
        ? [
            {
              id: uid('fin'),
              season: state.season,
              week: state.week,
              label: 'Gastos com vícios / despesas médicas',
              amount: -viceDrain,
              scope: 'agency' as const,
            },
            ...state.financeLogs,
          ].slice(0, 60)
        : state.financeLogs,
  };
}

// =========================================================================
// 5. FILHOS, ENVELHECIMENTO, SUCESSÃO E VENDA DA EMPRESA (GERAÇÕES!)
// =========================================================================

const CHILD_FIRST_NAMES = [
  'Enzo', 'Gabriel', 'Heitor', 'Bernardo', 'Theo', 'Miguel', 'Davi', 'Lucas',
  'Helena', 'Alice', 'Laura', 'Valentina', 'Sophia', 'Manuela', 'Cecília', 'Lívia',
];

export function haveChildAction(state: GameState): { state: GameState; feedback: string } {
  if (!state.partner) {
    return { state, feedback: 'Você precisa estar namorando ou casado para ter um filho!' };
  }
  if (state.partner.status !== 'casada' && state.partner.weeksTogether < 10) {
    return {
      state,
      feedback: 'Case-se ou chegue a 10 semanas de relacionamento para começar uma família!',
    };
  }
  const children = state.agent.children ?? [];
  if (children.length >= 4) {
    return { state, feedback: 'Sua família já tem 4 filhos!' };
  }
  const cost = 35_000;
  if (state.agent.cash < cost) {
    return { state, feedback: `Maternidade e estrutura familiar custam ${formatMoney(cost)}.` };
  }

  const lastName = state.agent.name.split(' ').slice(-1)[0] || 'Silva';
  const traits = createInitialChildTraits(children.length);
  const child: AgentChild = {
    id: uid('chd'),
    name: `${pick(CHILD_FIRST_NAMES)} ${lastName}`,
    age: 0,
    talent: randInt(4, 9),
    school: 'nenhuma',
    attention: 85,
    upbringing: 65,
    status: 'saudavel',
    caredThisWeek: false,
    helpsAgency: false,
    ambition: traits.ambition,
    personality: traits.personality,
    wantsToInherit: traits.wantsToInherit,
    bond: traits.bond,
    talkedThisWeek: false,
  };

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        children: [...children, child],
        milestones: [
          {
            season: state.season,
            week: state.week,
            text: `Nasceu seu filho(a) ${child.name} com ${state.partner.name}!`,
          },
          ...state.agent.milestones,
        ].slice(0, 25),
      },
      partner: {
        ...state.partner,
        affection: clamp(state.partner.affection + 20, 0, 100),
      },
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'vida' as const,
          headline: `Nasce ${child.name}, herdeiro(a) do empresário ${state.agent.name}!`,
          body: `Aos ${state.agent.age} anos, o dono da ${state.agent.agencyName} celebra a chegada de um futuro sucessor para o império.`,
        },
        ...state.news,
      ].slice(0, 50),
    },
    feedback: `Nasceu ${child.name} (Talento ${child.talent}/10)! Quando fizer 18 anos, poderá assumir a empresa no seu lugar!`,
  };
}

export const AGENCY_BUYER_PROFILES = [
  {
    id: 'buyer_ricardo',
    name: 'Ricardo Vasconcelos',
    age: 31,
    bio: 'Ex-executivo bancário ambicioso. Chega com caixa próprio e forte perfil negociador.',
    bonusSkill: 'negotiation' as const,
    cashInjection: 150_000,
  },
  {
    id: 'buyer_camila',
    name: 'Camila Bittencourt',
    age: 29,
    bio: 'Especialista em marketing esportivo e mídia. Excelente em influência e patrocínios.',
    bonusSkill: 'influence' as const,
    cashInjection: 120_000,
  },
  {
    id: 'buyer_thiago',
    name: 'Thiago Nogueira',
    age: 26,
    bio: 'Ex-analista de desempenho e olheiro jovem. Focado em garimpar promessas da base.',
    bonusSkill: 'scouting' as const,
    cashInjection: 100_000,
  },
];

export function succeedCompanyAction(
  state: GameState,
  mode: 'child' | 'sell_buyer',
  targetId: string
): { state: GameState; feedback: string } {
  const prevGen = state.agent.generation ?? 1;
  const prevOwnerName = state.agent.name;
  let newName = '';
  let newAge = 24;
  let extraCash = 0;
  let skills = { negotiation: 3, scouting: 3, influence: 3, management: 3 };
  let outcomeText = '';
  let remainingChildren = state.agent.children ?? [];

  let repRetention = 0.72;
  if (mode === 'child') {
    const child = (state.agent.children ?? []).find((c) => c.id === targetId);
    if (!child || child.age < 18) {
      return { state, feedback: 'O herdeiro precisa ter pelo menos 18 anos para assumir a empresa!' };
    }
    if (child.status === 'falecido') {
      return { state, feedback: 'Este filho infelizmente faleceu.' };
    }
    if (child.status === 'viciado') {
      return {
        state,
        feedback: `${child.name} está lutando contra o vício e não tem condições de assumir a empresa! Trate-o primeiro.`,
      };
    }
    if (child.status === 'rebelde' || (child.upbringing ?? 60) < 35) {
      return {
        state,
        feedback: `${child.name} recusou assumir a empresa por causa da criação ausente! Recupere a relação e a atenção primeiro.`,
      };
    }
    if (child.wantsToInherit === false) {
      return {
        state,
        feedback: `${child.name} não quer assumir a agência no momento (quer seguir outra carreira)! Clique em "💬 Conversar com Filho" para convencê-lo(a) ou escolha outro filho!`,
      };
    }
    newName = child.name;
    newAge = child.age;
    const upBonus = (child.upbringing ?? 60) >= 80 ? 3 : (child.upbringing ?? 60) >= 65 ? 2 : 0;
    const baseSk = clamp(Math.ceil(child.talent * 0.65) + upBonus, 3, 11);
    skills = { negotiation: baseSk, scouting: baseSk, influence: baseSk, management: baseSk };
    repRetention = (child.upbringing ?? 60) >= 75 ? 0.88 : 0.74;
    outcomeText = `Aposentou-se aos ${state.agent.age} anos e passou o bastão para seu filho(a) bem-criado ${child.name} (Criação ${child.upbringing ?? 60}%).`;
    remainingChildren = [];
  } else {
    const buyer = AGENCY_BUYER_PROFILES.find((b) => b.id === targetId);
    if (!buyer) return { state, feedback: 'Comprador inválido.' };
    newName = buyer.name;
    newAge = buyer.age;
    extraCash = buyer.cashInjection;
    skills = {
      negotiation: buyer.bonusSkill === 'negotiation' ? 5 : 3,
      scouting: buyer.bonusSkill === 'scouting' ? 5 : 3,
      influence: buyer.bonusSkill === 'influence' ? 5 : 3,
      management: 3,
    };
    outcomeText = `Vendeu a ${state.agent.agencyName} aos ${state.agent.age} anos para ${buyer.name} e encerrou seu ciclo.`;
    remainingChildren = [];
  }

  // Close current generation record and open new generation!
  const closedHistory = state.agencyHistory.map((h, idx) =>
    idx === 0
      ? {
          ...h,
          endSeason: state.season,
          ageEnd: state.agent.age,
          outcome: outcomeText,
          dealsClosed: state.agent.dealsClosed,
          trophies: state.agent.trophiesAsOwner,
        }
      : h
  );

  const nextGenerationRecord = {
    generation: prevGen + 1,
    ownerName: newName,
    startSeason: state.season,
    ageStart: newAge,
    outcome:
      mode === 'child'
        ? `Herdeiro(a) de ${prevOwnerName} no comando`
        : `Comprou a empresa de ${prevOwnerName}`,
    dealsClosed: 0,
    trophies: 0,
  };

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        name: newName,
        age: newAge,
        cash: state.agent.cash + extraCash,
        reputation: clamp(Math.round(state.agent.reputation * repRetention), 20, 92),
        generation: prevGen + 1,
        skills,
        skillPoints: 2,
        children: remainingChildren,
        vices: getDefaultVices(),
        corruptionRisk: 0,
        milestones: [
          {
            season: state.season,
            week: state.week,
            text:
              mode === 'child'
                ? `Nova Geração: ${newName} (${newAge} anos) herdou a ${state.agent.agencyName} de ${prevOwnerName}!`
                : `Nova Era: ${newName} (${newAge} anos) comprou a ${state.agent.agencyName} de ${prevOwnerName}!`,
          },
          ...state.agent.milestones,
        ].slice(0, 25),
      },
      partner: null,
      agencyHistory: [nextGenerationRecord, ...closedHistory],
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'bastidores' as const,
          highlight: true,
          headline:
            mode === 'child'
              ? `Sucessão Familiar! ${newName} assume o comando da ${state.agent.agencyName}`
              : `Troca de Controle! ${newName} compra a ${state.agent.agencyName} de ${prevOwnerName}`,
          body: `${prevOwnerName} encerra sua era no futebol após ${state.agent.dealsClosed} negócios fechados. Agora você comanda a vida e carreira de ${newName}!`,
        },
        ...state.news,
      ].slice(0, 50),
    },
    feedback: `Nova era iniciada! Você agora joga na pele de ${newName} (${newAge} anos) à frente da ${state.agent.agencyName}!`,
  };
}

