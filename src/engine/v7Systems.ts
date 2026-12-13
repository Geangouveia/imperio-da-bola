import {
  ActiveEvent,
  Club,
  ClubPresident,
  ClubPresidentStyle,
  GameState,
  Horse,
  HorseBreed,
  Player,
} from './types';
import { clamp, formatMoney, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { pickInauguralPresidentSponsor, SPONSOR_SLOT_LABELS } from './v9Systems';

// =========================================================================
// 1. REPUTAÇÃO REALISTA PARA CONTRATAR GRANDES ATLETAS
// =========================================================================

export function getRequiredReputationForPlayer(player: Pick<Player, 'ovr' | 'isInEurope'>): number {
  const ovr = player.ovr;
  if (ovr >= 86) return 92; // Reputação maravilhosa (astros mundiais)
  if (ovr >= 82) return 82; // Elite internacional / Seleção
  if (ovr >= 78) return 66; // Titular de gigante da Série A
  if (ovr >= 74) return 48; // Jogador consolidado Série A/B
  if (ovr >= 70) return 32; // Destaque emergente
  return 0; // Promessas, base e Séries C/D abertas desde o início!
}

export function getReputationTierLabel(rep: number): string {
  if (rep >= 92) return 'Maravilhosa (Top Mundial)';
  if (rep >= 80) return 'Elite Internacional';
  if (rep >= 65) return 'Consolidada (Série A)';
  if (rep >= 45) return 'Respeitada (Nacional)';
  if (rep >= 28) return 'Em Ascensão';
  return 'Iniciante';
}

// =========================================================================
// 2. PRESIDENTES EXECUTIVOS DE CLUBE & ELEIÇÃO DE SÓCIOS A CADA 2 TEMPORADAS
// =========================================================================

const PRES_FIRST = [
  'Eduardo', 'Rodolfo', 'Leila', 'Marcelo', 'Alberto', 'Augusto', 'Julio',
  'Alexandre', 'Sérgio', 'Maurício', 'Andrés', 'Paulo', 'Guilherme', 'Marcos',
  'Fernanda', 'Patrícia', 'Renata', 'Carlos', 'Roberto', 'Henrique',
];

const PRES_LAST = [
  'Bandeira', 'Landim', 'Pereira', 'Teixeira', 'Casares', 'Pedrinho', 'Bittencourt',
  'Guerra', 'Barcellos', 'Mattos', 'Nobre', 'Galiotte', 'Coelho', 'Paz',
  'Braz', 'Duílio', 'Melo', 'Ribeiro', 'Almeida', 'Santana',
];

const PRES_STYLES: ClubPresidentStyle[] = ['Comercial', 'Futebol', 'Político', 'Base'];

export function createClubPresident(
  season: number,
  ratingMin = 60,
  ratingMax = 90,
  forcedStyle?: ClubPresidentStyle,
  electedByMembers = false
): ClubPresident {
  const rating = randInt(ratingMin, ratingMax);
  const style = forcedStyle ?? pick(PRES_STYLES);
  const monthlyWage =
    Math.max(
      16_000,
      Math.round((Math.pow(Math.max(1, rating - 46), 2.02) * 85) / 5_000) * 5_000
    );
  const commercialBonus =
    style === 'Comercial'
      ? Number((0.12 + (rating - 55) * 0.006).toFixed(2))
      : style === 'Político'
        ? Number((0.06 + (rating - 55) * 0.003).toFixed(2))
        : Number((0.04 + (rating - 55) * 0.002).toFixed(2));
  const fanBonus = style === 'Político' ? 3 : style === 'Futebol' ? 2 : 1;

  return {
    id: uid('pres'),
    name: `${pick(PRES_FIRST)} ${pick(PRES_LAST)}`,
    rating,
    style,
    monthlyWage,
    commercialBonus: clamp(commercialBonus, 0.04, 0.35),
    fanBonus,
    hiredSeason: season,
    electedByMembers,
  };
}

export function createClubPresidentMarket(season: number, count = 6): ClubPresident[] {
  return [
    createClubPresident(season, 58, 66, 'Base'),
    createClubPresident(season, 63, 72, 'Político'),
    createClubPresident(season, 68, 78, 'Comercial'),
    createClubPresident(season, 74, 83, 'Futebol'),
    createClubPresident(season, 80, 88, 'Comercial'),
    createClubPresident(season, 85, 93, 'Futebol'),
  ].slice(0, count);
}

export function hireClubPresidentAction(
  state: GameState,
  presidentId: string
): { state: GameState; feedback: string } {
  if (!state.ownedClubId) {
    return { state, feedback: 'Compre 100% de um clube primeiro para escolher seu Presidente!' };
  }
  const club = state.clubs.find((c) => c.id === state.ownedClubId);
  const candidate = state.presidentMarket.find((p) => p.id === presidentId);
  if (!club || !candidate) return { state, feedback: 'Candidato indisponível.' };

  const signingCost = candidate.monthlyWage; // 1 mês de salário como luvas de contratação
  if (club.cash < signingCost) {
    return {
      state,
      feedback: `Caixa do ${club.name} insuficiente (${formatMoney(signingCost)} necessários para contratar ${candidate.name}).`,
    };
  }

  const inauguralSponsor = pickInauguralPresidentSponsor(club, candidate);
  const nextDeals = inauguralSponsor
    ? [...(club.sponsorDeals ?? []), inauguralSponsor]
    : club.sponsorDeals ?? [];
  const upfrontSponsorBonus = inauguralSponsor ? inauguralSponsor.upfrontBonus : 0;

  return {
    state: addXp(
      {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? {
                ...c,
                cash: c.cash - signingCost + upfrontSponsorBonus,
                president: { ...candidate, hiredSeason: state.season, electedByMembers: false },
                sponsorDeals: nextDeals,
                nextElectionSeason: c.nextElectionSeason ?? state.season + 2,
                fanSatisfaction: clamp(c.fanSatisfaction + 4, 0, 100),
              }
            : c
        ),
        presidentMarket: [
          ...state.presidentMarket.filter((p) => p.id !== presidentId),
          createClubPresident(state.season, 62, 89),
        ],
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline: inauguralSponsor
              ? `${club.name} anuncia Presidente ${candidate.name} e já fecha com ${inauguralSponsor.brand}!`
              : `${club.name} anuncia ${candidate.name} como novo Presidente Executivo!`,
            body: inauguralSponsor
              ? `Logo ao assumir o cargo (${candidate.style}, Nv.${candidate.rating}), ${candidate.name} já trouxe o patrocínio ${SPONSOR_SLOT_LABELS[inauguralSponsor.slot]} com ${inauguralSponsor.brand} (+${formatMoney(inauguralSponsor.weeklyIncome)}/sem)!`
              : `O dono ${state.agent.name} escolheu o dirigente de perfil ${candidate.style} (Nível ${candidate.rating}) com salário de ${formatMoney(candidate.monthlyWage)}/mês.`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          ...(inauguralSponsor
            ? [
                {
                  id: uid('fin'),
                  season: state.season,
                  week: state.week,
                  label: `Patrocínio (Pres. ${candidate.name}): ${inauguralSponsor.brand}`,
                  amount: inauguralSponsor.upfrontBonus,
                  scope: 'club' as const,
                },
              ]
            : []),
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Contratação Presidente: ${candidate.name}`,
            amount: -signingCost,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      20
    ),
    feedback: inauguralSponsor
      ? `${candidate.name} (${candidate.style}, Nv.${candidate.rating}) assumiu o ${club.name} e já fechou patrocínio com ${inauguralSponsor.brand} (+${formatMoney(inauguralSponsor.weeklyIncome)}/sem)!`
      : `${candidate.name} (${candidate.style}, Nv.${candidate.rating}) assumiu a presidência do ${club.name}! (+${Math.round(candidate.commercialBonus * 100)}% receita comercial)`,
  };
}

export function dismissClubPresidentAction(state: GameState): { state: GameState; feedback: string } {
  if (!state.ownedClubId) return { state, feedback: 'Nenhum clube selecionado.' };
  const club = state.clubs.find((c) => c.id === state.ownedClubId);
  if (!club || !club.president) {
    return { state, feedback: 'Você já está gerindo a presidência diretamente.' };
  }
  const prevName = club.president.name;
  return {
    state: {
      ...state,
      clubs: state.clubs.map((c) =>
        c.id === club.id ? { ...c, president: null } : c
      ),
    },
    feedback: `Você dispensou ${prevName} e reassumiu o comando direto do ${club.name} (sem custo salarial de presidente).`,
  };
}

export function buildClubMemberElectionEvent(state: GameState, club: Club): ActiveEvent {
  const currentPres = club.president
    ? `${club.president.name} (${club.president.style}, Nv.${club.president.rating})`
    : 'Gestão Direta do Dono';

  return {
    id: uid('evt'),
    templateId: 'club_member_election',
    category: 'presidente',
    title: `Eleição Presidencial dos Sócios — ${club.name}`,
    speaker: `Conselho de Sócios • ${club.name}`,
    speakerRole: 'Mandato Bienal (A cada 2 Temporadas)',
    clubId: club.id,
    description: `Chegou o período eleitoral bienal no ${club.name}! Os sócios-torcedores cobram eleições para definir o presidente dos próximos 2 anos (atual: ${currentPres}). Como proprietário da SAF, você aceita a eleição dos sócios ou intervém para manter controle total?`,
    choices: [
      {
        id: 'accept_commercial_member',
        label: 'Aceitar Eleição — Apoiar Chapa "Arena & Receita" (Perfil Comercial)',
        hint: 'Sócios celebram (+14 Torcida, +4 Reputação) e elegem executivo forte em patrocínio!',
        tone: 'safe',
      },
      {
        id: 'accept_football_member',
        label: 'Aceitar Eleição — Apoiar Chapa "Raça & Títulos" (Perfil Futebol)',
        hint: '+12 Torcida, +3 Reputação e presidente focado em desempenho em campo!',
        tone: 'bold',
      },
      {
        id: 'veto_election_saf',
        label: 'Recusar Eleição dos Sócios (Manter Comando/Nomeado pela SAF)',
        hint: 'Mantém exatamente o presidente atual, mas gera protesto (-14 Torcida, -3 Rep)!',
        tone: 'aggressive',
      },
    ],
  };
}

// =========================================================================
// 3. PROMOÇÕES DE ESTÁDIO & RECEITAS SEMANAIS INTERATIVAS DO CLUBE
// =========================================================================

export interface ClubRevenueCampaign {
  id: 'popular_matchday' | 'master_sponsor' | 'official_merch' | 'vip_boxes' | 'family_day';
  title: string;
  subtitle: string;
  cost: number;
  minStadiumLevel?: number;
  tag: string;
}

export const CLUB_REVENUE_CAMPAIGNS: ClubRevenueCampaign[] = [
  {
    id: 'popular_matchday',
    title: 'Promoção Casa Cheia (Ingressos Populares)',
    subtitle: 'Torcida lota o estádio por 4 semanas: gera bônus forte de bilheteria toda rodada + 14 Torcida.',
    cost: 30_000,
    tag: 'TORCIDA + BILHETERIA',
  },
  {
    id: 'master_sponsor',
    title: 'Negociar Patrocínio Master / Naming Rights',
    subtitle: 'Aumenta a receita semanal fixa do clube permanentemente (bônus extra com Presidente Comercial).',
    cost: 95_000,
    tag: 'RENDA SEMANAL FIXA',
  },
  {
    id: 'official_merch',
    title: 'Lançar Nova Camisa Oficial & Loja',
    subtitle: 'Faturamento imediato nas vendas + aumento permanente na renda semanal de licenciamento.',
    cost: 60_000,
    tag: 'CAIXA + RENDA FIXA',
  },
  {
    id: 'vip_boxes',
    title: 'Camarotes VIP & Matchday Corporativo',
    subtitle: 'Requer Estádio Nv.2+ • Aumenta permanentemente o faturamento semanal por jogo em casa.',
    cost: 130_000,
    minStadiumLevel: 2,
    tag: 'PREMIUM +24k/SEM',
  },
  {
    id: 'family_day',
    title: 'Dia da Família & Mutirão Sócio-Torcedor',
    subtitle: 'Crianças grátis + plano popular: +16 Torcida, +6 Moral do elenco e +R$ 12k/sem fixos.',
    cost: 45_000,
    tag: 'SÓCIOS + MORAL',
  },
];

export function runClubRevenueCampaignAction(
  state: GameState,
  campaignId: ClubRevenueCampaign['id']
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId ?? (!state.executivePresidency?.isEurope ? state.executivePresidency?.clubId : null);
  if (!clubId) return { state, feedback: 'Você precisa administrar um clube para lançar promoções.' };
  if (state.clubEventUsedThisWeek) {
    return { state, feedback: 'Você já executou uma ação promocional/evento no estádio esta semana!' };
  }

  const club = state.clubs.find((c) => c.id === clubId);
  const campaign = CLUB_REVENUE_CAMPAIGNS.find((c) => c.id === campaignId);
  if (!club || !campaign) return { state, feedback: 'Campanha indisponível.' };

  if (campaign.minStadiumLevel && club.stadiumLevel < campaign.minStadiumLevel) {
    return { state, feedback: `Esta ação exige Estádio Nível ${campaign.minStadiumLevel} ou superior.` };
  }
  if (club.cash < campaign.cost) {
    return { state, feedback: `Caixa do ${club.name} insuficiente (${formatMoney(campaign.cost)} necessários).` };
  }

  const presMult = 1 + (club.president?.commercialBonus ?? 0);
  let cashDelta = -campaign.cost;
  let weeklySponsorAdd = 0;
  let weeklyPromoAdd = 0;
  let ticketBoostWeeks = club.ticketPromoBoostWeeks ?? 0;
  let fanDelta = 0;
  let moraleDelta = 0;
  let msg = '';
  let headline = '';

  if (campaignId === 'popular_matchday') {
    ticketBoostWeeks = 4;
    fanDelta = 14;
    moraleDelta = 5;
    const estBoost = Math.round((30_000 + club.stadiumLevel * 28_000) * presMult);
    msg = `Promoção Casa Cheia ativada! Estádio lotado pelas próximas 4 semanas (+${formatMoney(estBoost)}/sem em bilheteria e +14 Torcida)!`;
    headline = `Torcida do ${club.name} esgota ingressos após promoção popular no estádio!`;
  } else if (campaignId === 'master_sponsor') {
    const baseAdd = club.division === 1 ? 42_000 : club.division === 2 ? 26_000 : club.division === 3 ? 18_000 : 14_000;
    weeklySponsorAdd = Math.round((baseAdd * presMult) / 1_000) * 1_000;
    fanDelta = 4;
    msg = `Novo Patrocínio Master assinado! Receita semanal fixa do ${club.name} subiu +${formatMoney(weeklySponsorAdd)}/sem permanentemente!`;
    headline = `${club.name} fecha patrocínio master milionário (+${formatMoney(weeklySponsorAdd)}/sem)!`;
  } else if (campaignId === 'official_merch') {
    const salesGross = Math.round((115_000 + club.prestige * 1_400 + club.fanSatisfaction * 600) * presMult);
    cashDelta = salesGross - campaign.cost;
    weeklyPromoAdd = Math.round((10_000 * presMult) / 1_000) * 1_000;
    fanDelta = 6;
    msg = `Camisa Oficial esgotada! Lucro líquido imediato de +${formatMoney(cashDelta)} e +${formatMoney(weeklyPromoAdd)}/sem fixos na loja!`;
    headline = `Nova camisa do ${club.name} bate recorde de vendas na loja oficial!`;
  } else if (campaignId === 'vip_boxes') {
    weeklyPromoAdd = Math.round(((22_000 + club.stadiumLevel * 5_000) * presMult) / 1_000) * 1_000;
    fanDelta = 3;
    msg = `Camarotes VIP inaugurados! Receita semanal do ${club.name} cresceu +${formatMoney(weeklyPromoAdd)}/sem permanentemente!`;
    headline = `${club.name} inaugura área VIP de alto padrão e turbina arrecadação do estádio.`;
  } else {
    weeklyPromoAdd = Math.round((12_000 * presMult) / 1_000) * 1_000;
    fanDelta = 16;
    moraleDelta = 6;
    msg = `Dia da Família lotou as arquibancadas! +16 Torcida, +6 Moral do elenco e +${formatMoney(weeklyPromoAdd)}/sem em novos sócios!`;
    headline = `Festa nas arquibancadas: mutirão de sócios fortalece o ${club.name}!`;
  }

  return {
    state: addXp(
      {
        ...state,
        clubEventUsedThisWeek: true,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? {
                ...c,
                cash: c.cash + cashDelta,
                weeklySponsor: c.weeklySponsor + weeklySponsorAdd,
                weeklyPromoIncome: (c.weeklyPromoIncome ?? 0) + weeklyPromoAdd,
                ticketPromoBoostWeeks: ticketBoostWeeks,
                fanSatisfaction: clamp(c.fanSatisfaction + fanDelta, 0, 100),
              }
            : c
        ),
        players:
          moraleDelta > 0
            ? state.players.map((p) =>
                p.clubId === club.id ? { ...p, morale: clamp(p.morale + moraleDelta, 0, 100) } : p
              )
            : state.players,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline,
            body: msg,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `${campaign.title} (${club.shortName})`,
            amount: cashDelta,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      20
    ),
    feedback: msg,
  };
}

// =========================================================================
// 4. RAÇAS DE CAVALOS (AUGE & TEMPO DE VIDA) + CORRIDA APOSTÁVEL COM SEU CAVALO
// =========================================================================

export interface HorseBreedProfile {
  breed: HorseBreed;
  peakStartAge: number;
  peakEndAge: number;
  peakYears: number;
  maxAge: number;
  speedRange: [number, number];
  staminaRange: [number, number];
  potRange: [number, number];
  priceMult: number;
  desc: string;
}

export const HORSE_BREED_PROFILES: Record<HorseBreed, HorseBreedProfile> = {
  'Puro-Sangue Inglês': {
    breed: 'Puro-Sangue Inglês',
    peakStartAge: 3,
    peakEndAge: 5,
    peakYears: 3,
    maxAge: 7,
    speedRange: [80, 92],
    staminaRange: [76, 89],
    potRange: [90, 99],
    priceMult: 2.35,
    desc: 'Rei absoluto das pistas! Apenas 3 anos de auge explosivo (vida até 7a), preço milionário.',
  },
  'Quarto de Milha': {
    breed: 'Quarto de Milha',
    peakStartAge: 3,
    peakEndAge: 6,
    peakYears: 4,
    maxAge: 9,
    speedRange: [73, 85],
    staminaRange: [69, 82],
    potRange: [82, 92],
    priceMult: 1.55,
    desc: 'Arrancada elite com 4 anos de auge (vida até 9a). Alto valor de compra e ótimo retorno.',
  },
  'Árabe Imperial': {
    breed: 'Árabe Imperial',
    peakStartAge: 4,
    peakEndAge: 8,
    peakYears: 5,
    maxAge: 11,
    speedRange: [66, 78],
    staminaRange: [70, 83],
    potRange: [76, 86],
    priceMult: 1.0,
    desc: '5 anos de auge firme (vida até 11a). Equilíbrio ideal entre custo e longevidade.',
  },
  'Mangalarga Marchador': {
    breed: 'Mangalarga Marchador',
    peakStartAge: 4,
    peakEndAge: 8,
    peakYears: 5,
    maxAge: 12,
    speedRange: [60, 73],
    staminaRange: [64, 77],
    potRange: [71, 82],
    priceMult: 0.72,
    desc: '5 anos de auge com preço bem acessível (vida até 12a). Excelente custo-benefício.',
  },
  'Crioulo Campeiro': {
    breed: 'Crioulo Campeiro',
    peakStartAge: 3,
    peakEndAge: 8,
    peakYears: 6,
    maxAge: 13,
    speedRange: [55, 68],
    staminaRange: [60, 74],
    potRange: [66, 77],
    priceMult: 0.48,
    desc: '6 anos de auge e vida longa até 13 anos! Mais barato para iniciar o Haras.',
  },
};

export function getHorseLifecyclePhase(horse: Horse): {
  label: 'Potro' | 'No Auge' | 'Veterano' | 'Aposentando';
  powerMult: number;
  badgeColor: string;
} {
  const start = horse.peakStartAge ?? 3;
  const end = horse.peakEndAge ?? 7;
  const max = horse.maxAge ?? 11;
  if (horse.age < start) {
    return { label: 'Potro', powerMult: 0.92, badgeColor: 'bg-sky-500/20 text-sky-300' };
  }
  if (horse.age <= end) {
    return { label: 'No Auge', powerMult: 1.06, badgeColor: 'bg-emerald-500/20 text-emerald-300' };
  }
  if (horse.age < max - 1) {
    return { label: 'Veterano', powerMult: 0.9, badgeColor: 'bg-amber-500/20 text-amber-300' };
  }
  return { label: 'Aposentando', powerMult: 0.78, badgeColor: 'bg-rose-500/20 text-rose-300' };
}

export function getHorseEffectivePower(horse: Horse): number {
  const phase = getHorseLifecyclePhase(horse);
  const raw = horse.speed * 0.62 + horse.stamina * 0.38 + (horse.mood - 75) * 0.14;
  return Number((raw * phase.powerMult).toFixed(1));
}

export function getOwnHorseBettingOdds(horse: Horse): {
  odds: number;
  winPrize: number;
  podiumPrize: number;
  entryFee: number;
} {
  const power = getHorseEffectivePower(horse);
  // Compare against elite track average (~78 power)
  const winProb = clamp(0.14 + (power - 64) * 0.017, 0.12, 0.72);
  const odds = Number(clamp(0.94 / winProb, 1.35, 6.8).toFixed(2));
  // High-tier / million-real horses enter higher-stakes purse races so investment pays off!
  const isMillionTier = horse.value >= 750_000 || power >= 84;
  const entryFee = isMillionTier ? 55_000 : 20_000;
  const winPrize = isMillionTier
    ? Math.round((340_000 + Math.min(260_000, horse.value * 0.22)) / 10_000) * 10_000
    : 135_000;
  const podiumPrize = isMillionTier ? 120_000 : 45_000;
  return { odds, winPrize, podiumPrize, entryFee };
}

export function enterOwnHorseInBettingRaceAction(
  state: GameState,
  horseId: string,
  betStake: number
): { state: GameState; feedback: string } {
  if (state.horseBetDoneThisWeek) {
    return { state, feedback: 'O Grande Páreo Oficial desta semana já foi disputado! Avance a semana.' };
  }
  const horse = state.horses.find((h) => h.id === horseId);
  if (!horse) return { state, feedback: 'Selecione um cavalo do seu Haras.' };
  if (horse.racedThisWeek) {
    return { state, feedback: `${horse.name} já correu nesta semana e precisa descansar.` };
  }

  const { odds, winPrize, podiumPrize, entryFee } = getOwnHorseBettingOdds(horse);
  const totalUpfront = entryFee + Math.max(0, betStake);
  if (state.agent.cash < totalUpfront) {
    return {
      state,
      feedback: `Você precisa de ${formatMoney(totalUpfront)} (inscrição ${formatMoney(entryFee)} + aposta ${formatMoney(betStake)}).`,
    };
  }

  const myPower = getHorseEffectivePower(horse);
  const rivals = [
    { name: 'Cometa Dourado', power: 81 },
    { name: 'Soberano do Jockey', power: 77 },
    { name: 'Trovão Real', power: 73 },
  ];

  const racers = [
    { id: horse.id, name: horse.name, isMine: true, score: myPower + Math.random() * 20 },
    ...rivals.map((r, i) => ({
      id: `riv_${i}`,
      name: r.name,
      isMine: false,
      score: r.power + Math.random() * 22,
    })),
  ].sort((a, b) => b.score - a.score);

  const placement = racers.findIndex((r) => r.isMine) + 1;
  const won = placement === 1;
  const second = placement === 2;

  const trackPrize = won ? winPrize : second ? podiumPrize : 0;
  const betPayout = won && betStake > 0 ? Math.round(betStake * odds) : 0;
  const totalReturn = trackPrize + betPayout;
  const net = totalReturn - totalUpfront;
  const valueGain = won ? Math.round(horse.value * 0.08) : second ? Math.round(horse.value * 0.03) : 0;

  let feedback = '';
  if (won) {
    feedback =
      betStake > 0
        ? `CAMPEÃO NO JOCKEY! ${horse.name} venceu! Prêmio da pista ${formatMoney(trackPrize)} + Aposta ${formatMoney(betPayout)} (${odds}x) = +${formatMoney(totalReturn)}!`
        : `CAMPEÃO NO JOCKEY! ${horse.name} venceu o Grande Páreo e rendeu ${formatMoney(trackPrize)} ao seu Haras!`;
  } else if (second) {
    feedback = `2º lugar! ${horse.name} subiu ao pódio e faturou ${formatMoney(trackPrize)} (vencedor: ${racers[0].name}).`;
  } else {
    feedback = `${horse.name} chegou em ${placement}º lugar (vencedor: ${racers[0].name}). Treine mais ou aproveite o auge da raça!`;
  }

  return {
    state: addXp(
      {
        ...state,
        horseBetDoneThisWeek: true,
        agent: {
          ...state.agent,
          cash: state.agent.cash + net,
          reputation: clamp(state.agent.reputation + (won ? 2 : 0), 0, 100),
        },
        horses: state.horses.map((h) =>
          h.id === horse.id
            ? {
                ...h,
                wins: h.wins + (won ? 1 : 0),
                races: h.races + 1,
                value: h.value + valueGain,
                racedThisWeek: true,
              }
            : h
        ),
        news: won
          ? [
              {
                id: uid('news'),
                season: state.season,
                week: state.week,
                category: 'vida' as const,
                highlight: totalReturn >= 400_000,
                headline: `${horse.name} (Haras de ${state.agent.name}) vence o Grande Páreo Oficial!`,
                body: `O ${horse.breed} deu show nas pistas e rendeu ${formatMoney(totalReturn)} entre premiação oficial e apostas!`,
              },
              ...state.news,
            ].slice(0, 50)
          : state.news,
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: won
              ? `Vitória Páreo Oficial: ${horse.name}`
              : `Páreo Oficial: ${horse.name} (${placement}º)`,
            amount: net,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      won ? 30 : 10
    ),
    feedback,
  };
}
