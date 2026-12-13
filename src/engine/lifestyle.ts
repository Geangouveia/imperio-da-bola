import {
  AgencySponsor,
  BankLoan,
  CatalogAsset,
  DatingCandidate,
  GameState,
  HarasState,
  Horse,
  HorseBreed,
  OwnedAsset,
  Partner,
  PartnerPersonality,
} from './types';
import { clamp, formatMoney, getLifestylePrestige, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { getHorseEffectivePower, HORSE_BREED_PROFILES } from './v7Systems';

// =========================================================================
// 1. CATALOGO DE BENS (CASAS, CARROS E TERRENOS)
// =========================================================================

export const ASSET_CATALOG: CatalogAsset[] = [
  // CASAS
  {
    id: 'house_apt',
    kind: 'casa',
    name: 'Apartamento nos Jardins',
    subtitle: 'São Paulo • 140m² alto padrão',
    price: 450_000,
    weeklyRent: 0,
    weeklyUpkeep: 1_500,
    prestigeBonus: 8,
    appreciationPerSeason: 0.06,
  },
  {
    id: 'house_barra',
    kind: 'casa',
    name: 'Cobertura na Barra da Tijuca',
    subtitle: 'Rio de Janeiro • Vista mar + piscina',
    price: 1_450_000,
    weeklyRent: 0,
    weeklyUpkeep: 4_200,
    prestigeBonus: 18,
    appreciationPerSeason: 0.08,
  },
  {
    id: 'house_alpha',
    kind: 'casa',
    name: 'Mansão em Alphaville',
    subtitle: '6 suítes • Heliponto & Cinema',
    price: 4_200_000,
    weeklyRent: 0,
    weeklyUpkeep: 11_000,
    prestigeBonus: 35,
    appreciationPerSeason: 0.09,
  },
  {
    id: 'house_angra',
    kind: 'casa',
    name: 'Ilha Particular em Angra',
    subtitle: 'Píer privativo • Luxo nível Neymar',
    price: 11_500_000,
    weeklyRent: 0,
    weeklyUpkeep: 26_000,
    prestigeBonus: 65,
    appreciationPerSeason: 0.1,
  },

  // CARROS
  {
    id: 'car_suv',
    kind: 'carro',
    name: 'BMW X5 M Sport',
    subtitle: 'Blindado Nível III-A',
    price: 290_000,
    weeklyRent: 0,
    weeklyUpkeep: 1_200,
    prestigeBonus: 6,
    appreciationPerSeason: -0.08,
  },
  {
    id: 'car_porsche',
    kind: 'carro',
    name: 'Porsche 911 Carrera GTS',
    subtitle: 'Esportivo clássico dos boleiros',
    price: 920_000,
    weeklyRent: 0,
    weeklyUpkeep: 3_500,
    prestigeBonus: 16,
    appreciationPerSeason: -0.05,
  },
  {
    id: 'car_urus',
    kind: 'carro',
    name: 'Lamborghini Urus Performante',
    subtitle: 'V8 Biturbo • Presença garantida no CT',
    price: 2_600_000,
    weeklyRent: 0,
    weeklyUpkeep: 8_000,
    prestigeBonus: 30,
    appreciationPerSeason: -0.04,
  },
  {
    id: 'car_ferrari',
    kind: 'carro',
    name: 'Ferrari SF90 Stradale',
    subtitle: '1.000 cv • Ícone absoluto do luxo',
    price: 5_800_000,
    weeklyRent: 0,
    weeklyUpkeep: 15_000,
    prestigeBonus: 50,
    appreciationPerSeason: 0.03,
  },

  // TERRENOS (GERAM RENDA E VALORIZAM!)
  {
    id: 'land_cond',
    kind: 'terreno',
    name: 'Lote em Condomínio Fechado',
    subtitle: 'Interior de SP • Alta valorização',
    price: 260_000,
    weeklyRent: 2_600,
    weeklyUpkeep: 400,
    prestigeBonus: 4,
    appreciationPerSeason: 0.12,
  },
  {
    id: 'land_beach',
    kind: 'terreno',
    name: 'Terreno Beira-Mar (Nordeste)',
    subtitle: 'Área turística • Aluguel de temporada',
    price: 880_000,
    weeklyRent: 9_800,
    weeklyUpkeep: 1_100,
    prestigeBonus: 12,
    appreciationPerSeason: 0.14,
  },
  {
    id: 'land_galpao',
    kind: 'terreno',
    name: 'Complexo Logístico & Terreno',
    subtitle: 'Alugado para multinacionais',
    price: 2_800_000,
    weeklyRent: 34_000,
    weeklyUpkeep: 3_500,
    prestigeBonus: 20,
    appreciationPerSeason: 0.1,
  },
  {
    id: 'land_fazenda',
    kind: 'terreno',
    name: 'Fazenda Produtiva no Mato Grosso',
    subtitle: 'Agronegócio • Renda semanal pesada',
    price: 7_500_000,
    weeklyRent: 95_000,
    weeklyUpkeep: 12_000,
    prestigeBonus: 40,
    appreciationPerSeason: 0.11,
  },

  // CELULARES (SMARTPHONES DE LUXO & SEGURANÇA!)
  {
    id: 'phone_s25',
    kind: 'celular',
    name: 'Samsung Galaxy S25 Ultra',
    subtitle: '512GB • Agilidade nas negociações',
    price: 12_000,
    weeklyRent: 0,
    weeklyUpkeep: 200,
    prestigeBonus: 3,
    appreciationPerSeason: -0.2,
  },
  {
    id: 'phone_iphone17',
    kind: 'celular',
    name: 'iPhone 17 Pro Max 1TB',
    subtitle: 'Titânio • Status nas reuniões de clube',
    price: 22_000,
    weeklyRent: 0,
    weeklyUpkeep: 300,
    prestigeBonus: 6,
    appreciationPerSeason: -0.15,
  },
  {
    id: 'phone_gold',
    kind: 'celular',
    name: 'iPhone Ouro 24K Edição Caviar',
    subtitle: 'Banhado a ouro • Ostentação no vestiário',
    price: 185_000,
    weeklyRent: 0,
    weeklyUpkeep: 1_200,
    prestigeBonus: 18,
    appreciationPerSeason: 0.02,
  },
  {
    id: 'phone_vertu',
    kind: 'celular',
    name: 'Vertu Diamante Criptografado',
    subtitle: 'Blindagem sigilosa: -35% chance de ser flagrado!',
    price: 420_000,
    weeklyRent: 0,
    weeklyUpkeep: 2_500,
    prestigeBonus: 32,
    appreciationPerSeason: 0.04,
  },

  // JOIAS (V8 — LUXO & PRESTÍGIO SOCIAL!)
  {
    id: 'jewel_chain',
    kind: 'joia',
    name: 'Corrente Ouro 18k Maciço',
    subtitle: 'Joalheria exclusiva • Estilo marcante no camarote',
    price: 48_000,
    weeklyRent: 0,
    weeklyUpkeep: 150,
    prestigeBonus: 8,
    appreciationPerSeason: 0.05,
  },
  {
    id: 'jewel_ring',
    kind: 'joia',
    name: 'Anel de Diamantes Cravejado',
    subtitle: 'Pedras certificadas • Destaque nas coletivas',
    price: 165_000,
    weeklyRent: 0,
    weeklyUpkeep: 400,
    prestigeBonus: 18,
    appreciationPerSeason: 0.06,
  },
  {
    id: 'jewel_collection',
    kind: 'joia',
    name: 'Coleção Alta Joalheria Esmeralda & Diamante',
    subtitle: 'Peças sob encomenda em Genebra • Alto luxo',
    price: 540_000,
    weeklyRent: 0,
    weeklyUpkeep: 1_200,
    prestigeBonus: 36,
    appreciationPerSeason: 0.07,
  },

  // RELÓGIOS DE LUXO (V8!)
  {
    id: 'watch_rolex',
    kind: 'relogio',
    name: 'Rolex Submariner Ouro & Aço',
    subtitle: 'Clássico indispensável nas mesas de negociação',
    price: 135_000,
    weeklyRent: 0,
    weeklyUpkeep: 250,
    prestigeBonus: 15,
    appreciationPerSeason: 0.06,
  },
  {
    id: 'watch_ap',
    kind: 'relogio',
    name: 'Audemars Piguet Royal Oak',
    subtitle: 'Ouro Rosa • Queridinho dos grandes empresários',
    price: 390_000,
    weeklyRent: 0,
    weeklyUpkeep: 600,
    prestigeBonus: 28,
    appreciationPerSeason: 0.08,
  },
  {
    id: 'watch_rm',
    kind: 'relogio',
    name: 'Richard Mille Tourbillon Safira',
    subtitle: 'Edição limitada mundial • Status bilionário',
    price: 1_850_000,
    weeklyRent: 0,
    weeklyUpkeep: 2_400,
    prestigeBonus: 58,
    appreciationPerSeason: 0.09,
  },

  // ROUPAS & ALTA COSTURA (V8!)
  {
    id: 'cloth_suit',
    kind: 'roupa',
    name: 'Ternos Italianos Sob Medida (Milão)',
    subtitle: 'Alfaiataria impecável para reuniões com clubes',
    price: 38_000,
    weeklyRent: 0,
    weeklyUpkeep: 200,
    prestigeBonus: 7,
    appreciationPerSeason: -0.1,
  },
  {
    id: 'cloth_street',
    kind: 'roupa',
    name: 'Guarda-Roupa Grife Paris & Streetwear VIP',
    subtitle: 'Edições limitadas usadas pelos astros europeus',
    price: 145_000,
    weeklyRent: 0,
    weeklyUpkeep: 500,
    prestigeBonus: 17,
    appreciationPerSeason: -0.08,
  },
  {
    id: 'cloth_couture',
    kind: 'roupa',
    name: 'Acervo Alta Costura & Stylist Pessoal',
    subtitle: 'Presença garantida em capas de revistas de luxo',
    price: 410_000,
    weeklyRent: 0,
    weeklyUpkeep: 1_500,
    prestigeBonus: 34,
    appreciationPerSeason: -0.05,
  },
];

export function buyAssetAction(
  state: GameState,
  catalogId: string
): { state: GameState; feedback: string } {
  const item = ASSET_CATALOG.find((a) => a.id === catalogId);
  if (!item) return { state, feedback: 'Bem não encontrado.' };
  if (state.agent.cash < item.price) {
    return { state, feedback: `Você precisa de ${formatMoney(item.price)} em caixa.` };
  }

  const owned: OwnedAsset = {
    uid: uid('ast'),
    catalogId: item.id,
    kind: item.kind,
    name: item.name,
    subtitle: item.subtitle,
    purchasePrice: item.price,
    currentValue: item.price,
    weeklyRent: item.weeklyRent,
    weeklyUpkeep: item.weeklyUpkeep,
    prestigeBonus: item.prestigeBonus,
    boughtSeason: state.season,
  };

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - item.price,
          reputation: clamp(state.agent.reputation + (item.prestigeBonus >= 30 ? 1 : 0), 0, 100),
        },
        assets: [owned, ...state.assets],
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Compra: ${item.name}`,
            amount: -item.price,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      20
    ),
    feedback: `Parabéns! Você comprou ${item.name} (+${item.prestigeBonus} prestígio de estilo de vida)!`,
  };
}

export function sellAssetAction(
  state: GameState,
  assetUid: string
): { state: GameState; feedback: string } {
  const asset = state.assets.find((a) => a.uid === assetUid);
  if (!asset) return { state, feedback: 'Bem não encontrado.' };

  const proceeds = Math.round(asset.currentValue * 0.94);
  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash + proceeds,
      },
      assets: state.assets.filter((a) => a.uid !== assetUid),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Venda de bem: ${asset.name}`,
          amount: proceeds,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Vendeu ${asset.name} por ${formatMoney(proceeds)}!`,
  };
}

// =========================================================================
// 2. HARAS & CAVALOS (COMPRAR, TREINAR, CORRER E VENDER)
// =========================================================================

export const HARAS_TIERS: Record<
  number,
  { name: string; cost: number; maxHorses: number; weeklyUpkeep: number }
> = {
  1: { name: 'Haras Rancho Verde', cost: 420_000, maxHorses: 3, weeklyUpkeep: 5_000 },
  2: { name: 'Haras Elite Equina', cost: 1_350_000, maxHorses: 6, weeklyUpkeep: 14_000 },
  3: { name: 'Haras Imperial de Campeões', cost: 3_600_000, maxHorses: 10, weeklyUpkeep: 30_000 },
};

const HORSE_NAMES = [
  'Relâmpago Negro', 'Trovão do Sul', 'Furação Dourado', 'Estrela da Serra',
  'Soberano', 'Vento Forte', 'Pégaso Real', 'Imperador', 'Diamante Bruto',
  'Tornado', 'Barão do Prado', 'Flecha Prateada', 'Vendaval', 'Coronel',
  'Malandro Chic', 'Fogo na Pista', 'Majestade', 'Ciclone', 'Bravo Guerreiro',
];

const HORSE_BREEDS: HorseBreed[] = [
  'Puro-Sangue Inglês',
  'Quarto de Milha',
  'Árabe Imperial',
  'Mangalarga Marchador',
  'Crioulo Campeiro',
];

export function createInitialHaras(): HarasState {
  return {
    owned: false,
    name: 'Sem Haras',
    level: 0,
    maxHorses: 0,
    weeklyUpkeep: 0,
  };
}

export function generateHorseMarket(count = 6): Horse[] {
  // Always offer a realistic mix across ALL breeds (from affordable Crioulo/Mangalarga with 5-6yr prime
  // up to a millionaire Puro-Sangue Inglês with short 3-year explosive prime!)
  const orderedBreeds: HorseBreed[] = [
    'Puro-Sangue Inglês',
    'Quarto de Milha',
    'Árabe Imperial',
    'Mangalarga Marchador',
    'Crioulo Campeiro',
  ];
  const list: Horse[] = [];
  for (let i = 0; i < count; i++) {
    const breed = i < orderedBreeds.length ? orderedBreeds[i] : pick(HORSE_BREEDS);
    const prof = HORSE_BREED_PROFILES[breed];
    const speed = randInt(prof.speedRange[0], prof.speedRange[1]);
    const stamina = randInt(prof.staminaRange[0], prof.staminaRange[1]);
    const potential = clamp(
      Math.max(speed, stamina) + randInt(4, 11),
      prof.potRange[0],
      prof.potRange[1]
    );
    const age = randInt(Math.max(2, prof.peakStartAge - 1), Math.min(prof.peakEndAge, prof.peakStartAge + 2));
    const avg = (speed + stamina) / 2;
    const baseVal = Math.pow(Math.max(1, avg - 40), 2.15) * 280 + (potential - avg) * 5_500;
    const value = Math.max(
      75_000,
      Math.round((baseVal * prof.priceMult) / 10_000) * 10_000
    );

    list.push({
      id: uid('hrs'),
      name: pick(HORSE_NAMES) + (Math.random() < 0.3 ? ` ${randInt(2, 9)}` : ''),
      breed,
      age,
      peakStartAge: prof.peakStartAge,
      peakEndAge: prof.peakEndAge,
      maxAge: prof.maxAge,
      peakYears: prof.peakYears,
      speed,
      stamina,
      potential,
      value,
      wins: randInt(0, breed === 'Puro-Sangue Inglês' ? 4 : 2),
      races: randInt(0, 6),
      trainedThisWeek: false,
      racedThisWeek: false,
      mood: randInt(74, 94),
    });
  }
  return list.sort((a, b) => b.value - a.value);
}

export function buyOrUpgradeHarasAction(state: GameState): { state: GameState; feedback: string } {
  const nextLevel = state.haras.level + 1;
  const tier = HARAS_TIERS[nextLevel];
  if (!tier) return { state, feedback: 'Seu Haras já está no nível máximo!' };
  if (state.agent.cash < tier.cost) {
    return { state, feedback: `Você precisa de ${formatMoney(tier.cost)} para adquirir ${tier.name}.` };
  }

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - tier.cost,
          reputation: clamp(state.agent.reputation + 1, 0, 100),
        },
        haras: {
          owned: true,
          name: tier.name,
          level: nextLevel,
          maxHorses: tier.maxHorses,
          weeklyUpkeep: tier.weeklyUpkeep,
        },
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Haras: ${tier.name}`,
            amount: -tier.cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      35
    ),
    feedback: `${tier.name} inaugurado! Agora você pode ter até ${tier.maxHorses} cavalos em treinamento!`,
  };
}

export function buyHorseAction(state: GameState, horseId: string): { state: GameState; feedback: string } {
  if (!state.haras.owned) {
    return { state, feedback: 'Compre um Haras primeiro para abrigar e treinar seus cavalos!' };
  }
  if (state.horses.length >= state.haras.maxHorses) {
    return { state, feedback: `Limite de ${state.haras.maxHorses} cavalos atingido. Evolua o Haras!` };
  }
  const horse = state.horseMarket.find((h) => h.id === horseId);
  if (!horse) return { state, feedback: 'Cavalo não disponível.' };
  if (state.agent.cash < horse.value) {
    return { state, feedback: `Caixa insuficiente (${formatMoney(horse.value)} necessários).` };
  }

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - horse.value },
      horses: [{ ...horse, trainedThisWeek: false, racedThisWeek: false }, ...state.horses],
      horseMarket: state.horseMarket.filter((h) => h.id !== horseId),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Compra de cavalo: ${horse.name}`,
          amount: -horse.value,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `${horse.name} (${horse.breed}) chegou ao seu Haras! Já pode colocá-lo para treinar!`,
  };
}

export function trainHorseAction(state: GameState, horseId: string): { state: GameState; feedback: string } {
  const horse = state.horses.find((h) => h.id === horseId);
  if (!horse) return { state, feedback: 'Cavalo não encontrado.' };
  if (horse.trainedThisWeek) return { state, feedback: `${horse.name} já treinou esta semana.` };

  const trainCost = 8_000;
  if (state.agent.cash < trainCost) {
    return { state, feedback: `Treinamento especializado custa ${formatMoney(trainCost)}.` };
  }

  const speedGain = horse.speed < horse.potential ? randInt(1, 2 + state.haras.level) : 0;
  const staminaGain = horse.stamina < horse.potential ? randInt(1, 2 + state.haras.level) : 0;
  const nextSpeed = clamp(horse.speed + speedGain, 45, horse.potential);
  const nextStamina = clamp(horse.stamina + staminaGain, 45, horse.potential);
  const valueBoost = (speedGain + staminaGain) * 18_000;

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - trainCost },
      horses: state.horses.map((h) =>
        h.id === horseId
          ? {
              ...h,
              speed: nextSpeed,
              stamina: nextStamina,
              value: h.value + valueBoost,
              mood: clamp(h.mood + 6, 0, 100),
              trainedThisWeek: true,
            }
          : h
      ),
    },
    feedback:
      speedGain + staminaGain > 0
        ? `Treino intenso! ${horse.name} ganhou +${speedGain} Vel, +${staminaGain} Resist e valorizou +${formatMoney(valueBoost)}!`
        : `${horse.name} já atingiu o auge físico (${horse.potential}) e manteve a forma!`,
  };
}

export function raceHorseAction(
  state: GameState,
  horseId: string,
  tier: 'regional' | 'nacional'
): { state: GameState; feedback: string } {
  const horse = state.horses.find((h) => h.id === horseId);
  if (!horse) return { state, feedback: 'Cavalo não encontrado.' };
  if (horse.racedThisWeek) return { state, feedback: `${horse.name} já competiu nesta semana.` };

  const entryFee = tier === 'nacional' ? 45_000 : 12_000;
  if (state.agent.cash < entryFee) {
    return { state, feedback: `Inscrição custa ${formatMoney(entryFee)}.` };
  }

  const power = getHorseEffectivePower(horse) + (Math.random() * 16 - 8);
  const targetWin = tier === 'nacional' ? 80 : 68;
  const targetPodium = tier === 'nacional' ? 72 : 60;

  let prize = 0;
  let won = false;
  let msg = '';
  let valDelta = 0;
  const eliteMult = horse.value >= 750_000 ? 1.65 : horse.value >= 400_000 ? 1.25 : 1.0;

  if (power >= targetWin) {
    won = true;
    prize = Math.round(((tier === 'nacional' ? 290_000 : 70_000) * eliteMult) / 5_000) * 5_000;
    valDelta = tier === 'nacional' ? 95_000 : 28_000;
    msg = `CAMPEÃO! ${horse.name} venceu a prova ${tier === 'nacional' ? 'Nacional' : 'Regional'} e faturou ${formatMoney(prize)}!`;
  } else if (power >= targetPodium) {
    prize = Math.round(((tier === 'nacional' ? 100_000 : 26_000) * eliteMult) / 5_000) * 5_000;
    valDelta = 12_000;
    msg = `PÓDIO! ${horse.name} chegou entre os 3 primeiros e garantiu ${formatMoney(prize)}!`;
  } else {
    msg = `${horse.name} ficou fora do pódio desta vez. Continue treinando para aproveitar o auge da raça!`;
  }

  const net = prize - entryFee;
  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash + net,
          reputation: clamp(state.agent.reputation + (won ? 2 : 0), 0, 100),
        },
        horses: state.horses.map((h) =>
          h.id === horseId
            ? {
                ...h,
                wins: h.wins + (won ? 1 : 0),
                races: h.races + 1,
                value: h.value + valDelta,
                racedThisWeek: true,
              }
            : h
        ),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Corrida de cavalo (${horse.name})`,
            amount: net,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      won ? 25 : 10
    ),
    feedback: msg,
  };
}

export function sellHorseAction(state: GameState, horseId: string): { state: GameState; feedback: string } {
  const horse = state.horses.find((h) => h.id === horseId);
  if (!horse) return { state, feedback: 'Cavalo não encontrado.' };
  const proceeds = Math.round(horse.value * 0.95);
  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash + proceeds },
      horses: state.horses.filter((h) => h.id !== horseId),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Venda de cavalo: ${horse.name}`,
          amount: proceeds,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Você vendeu ${horse.name} por ${formatMoney(proceeds)}!`,
  };
}

// =========================================================================
// 3. BANCO & EMPRÉSTIMOS (JUROS OU QUITAÇÃO COM VENDA DE PASSE)
// =========================================================================

export const BANK_OFFERS = [
  {
    id: 'loan_small',
    bankName: 'Banco Esporte Crédito',
    principal: 250_000,
    weeklyInterestRate: 0.014,
    totalWeeks: 20,
    minRep: 10,
    desc: 'Crédito rápido para capital de giro e luvas de promessas.',
  },
  {
    id: 'loan_mid',
    bankName: 'Banco Capital Paulista',
    principal: 900_000,
    weeklyInterestRate: 0.017,
    totalWeeks: 26,
    minRep: 30,
    desc: 'Ideal para evoluir escritório, comprar cotas de clube ou Haras.',
  },
  {
    id: 'loan_big',
    bankName: 'Fundo Internacional FIFA',
    principal: 2_800_000,
    weeklyInterestRate: 0.02,
    totalWeeks: 32,
    minRep: 50,
    desc: 'Alavancagem pesada para comprar seu próprio clube!',
  },
];

export function takeLoanAction(
  state: GameState,
  offerId: string,
  collateralPlayerId: string | null,
  autoDeductFromSale: boolean
): { state: GameState; feedback: string } {
  if (state.loans.length >= 2) {
    return { state, feedback: 'Limite de 2 empréstimos ativos simultâneos atingido.' };
  }
  const tpl = BANK_OFFERS.find((b) => b.id === offerId);
  if (!tpl) return { state, feedback: 'Linha de crédito inválida.' };
  if (state.agent.reputation < tpl.minRep) {
    return { state, feedback: `Reputação mínima necessária: ${tpl.minRep}.` };
  }

  // Giving a player's pass as collateral lowers the weekly interest rate!
  const effectiveRate = collateralPlayerId
    ? Number((tpl.weeklyInterestRate * 0.72).toFixed(4))
    : tpl.weeklyInterestRate;

  const newLoan: BankLoan = {
    id: uid('loan'),
    bankName: tpl.bankName,
    principal: tpl.principal,
    remainingBalance: tpl.principal,
    weeklyInterestRate: effectiveRate,
    weeksRemaining: tpl.totalWeeks,
    totalWeeks: tpl.totalWeeks,
    collateralPlayerId,
    autoDeductFromSale,
    createdSeason: state.season,
    createdWeek: state.week,
  };

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash + tpl.principal,
      },
      loans: [newLoan, ...state.loans],
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Empréstimo recebido: ${tpl.bankName}`,
          amount: tpl.principal,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Empréstimo de ${formatMoney(tpl.principal)} aprovado! ${
      collateralPlayerId
        ? 'Taxa reduzida pela garantia em passe de atleta.'
        : 'Parcelas semanais com juros ativadas.'
    }`,
  };
}

export function repayLoanWithCashAction(
  state: GameState,
  loanId: string,
  amount: number
): { state: GameState; feedback: string } {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { state, feedback: 'Empréstimo não encontrado.' };

  const pay = Math.min(amount, loan.remainingBalance);
  if (state.agent.cash < pay) {
    return { state, feedback: 'Caixa insuficiente para essa amortização.' };
  }

  const nextBalance = loan.remainingBalance - pay;
  const paidOff = nextBalance <= 0;

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - pay,
        reputation: clamp(state.agent.reputation + (paidOff ? 2 : 0), 0, 100),
      },
      loans: paidOff
        ? state.loans.filter((l) => l.id !== loanId)
        : state.loans.map((l) =>
            l.id === loanId ? { ...l, remainingBalance: nextBalance } : l
          ),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: paidOff
            ? `Quitação total: ${loan.bankName}`
            : `Amortização: ${loan.bankName}`,
          amount: -pay,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: paidOff
      ? `Dívida com ${loan.bankName} 100% QUITADA! (+2 Reputação)`
      : `Você amortizou ${formatMoney(pay)}. Saldo restante: ${formatMoney(nextBalance)}.`,
  };
}

export function settleLoanWithPlayerPassAction(
  state: GameState,
  loanId: string,
  playerId: string
): { state: GameState; feedback: string } {
  const loan = state.loans.find((l) => l.id === loanId);
  const player = state.players.find((p) => p.id === playerId && p.isClient);
  if (!loan || !player) return { state, feedback: 'Empréstimo ou atleta inválido.' };

  // A football investment fund buys your agency's economic share of the player's pass (worth ~22% of marketValue)
  const passShareValue = Math.round((player.marketValue * 0.24) / 10_000) * 10_000;
  const applied = Math.min(passShareValue, loan.remainingBalance);
  const surplus = Math.max(0, passShareValue - loan.remainingBalance);
  const nextBalance = loan.remainingBalance - applied;
  const paidOff = nextBalance <= 0;

  // Selling the player's economic pass share reduces your future commission % or releases client if commission hits min
  const newCommission = Math.max(5, player.commissionPct - 6);

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash + surplus,
      },
      players: state.players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              commissionPct: newCommission,
              loyalty: clamp(p.loyalty - 10, 15, 100),
            }
          : p
      ),
      loans: paidOff
        ? state.loans.filter((l) => l.id !== loanId)
        : state.loans.map((l) =>
            l.id === loanId ? { ...l, remainingBalance: nextBalance } : l
          ),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'mercado' as const,
          headline: `${state.agent.agencyName} negocia percentual do passe de ${player.name}`,
          body: `Para quitar compromissos financeiros com o ${loan.bankName}, a agência cedeu parte dos direitos econômicos do atleta por ${formatMoney(passShareValue)}.`,
        },
        ...state.news,
      ].slice(0, 45),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Cessão de passe (${player.name}) → ${loan.bankName}`,
          amount: surplus,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: paidOff
      ? `Empréstimo QUITADO com cessão de percentual do passe de ${player.name}!${
          surplus > 0 ? ` Sobrou +${formatMoney(surplus)} no seu caixa!` : ''
        }`
      : `Fatia do passe de ${player.name} abateu ${formatMoney(applied)} da dívida! Restam ${formatMoney(nextBalance)}.`,
  };
}

// =========================================================================
// 4. RELACIONAMENTOS (NAMORADAS, CASAMENTO, TRAIÇÃO E DESCOBERTA)
// =========================================================================

const CANDIDATE_SEEDS: Omit<DatingCandidate, 'id'>[] = [
  { name: 'Camila Duarte', profession: 'Jornalista Esportiva', personality: 'Empresária', jealousy: 65, bio: 'Cobre os bastidores da Série A e adora homens ambiciosos.' },
  { name: 'Larissa Fontes', profession: 'Influencer Digital', personality: 'Influencer', jealousy: 82, bio: '2 milhões de seguidores. Ama luxo, viagens e holofotes.' },
  { name: 'Beatriz Alencar', profession: 'Arquiteta', personality: 'Romântica', jealousy: 48, bio: 'Discreta, elegante e sonha em construir uma família sólida.' },
  { name: 'Fernanda Rocha', profession: 'Modelo & Apresentadora', personality: 'Festeira', jealousy: 74, bio: 'Sempre nos camarotes VIP do Rio e de São Paulo.' },
  { name: 'Mariana Castro', profession: 'Advogada Tributarista', personality: 'Ciumenta', jealousy: 90, bio: 'Inteligentíssima — descobre qualquer mentira em 5 minutos!' },
  { name: 'Júlia Nogueira', profession: 'Veterinária de Equinos', personality: 'Romântica', jealousy: 52, bio: 'Apaixonada por cavalos e vida no campo. Ama visitar haras!' },
  { name: 'Sofia Mendes', profession: 'Empresária de Moda', personality: 'Empresária', jealousy: 68, bio: 'Dona de marca própria; ótima para abrir portas com patrocinadores.' },
];

export function generateDatingPool(): DatingCandidate[] {
  return [...CANDIDATE_SEEDS]
    .sort(() => Math.random() - 0.5)
    .slice(0, 4)
    .map((c) => ({ ...c, id: uid('cand') }));
}

export function startDatingAction(
  state: GameState,
  candidateId: string
): { state: GameState; feedback: string } {
  if (state.partner) {
    return { state, feedback: `Você já está com ${state.partner.name}! Termine antes de iniciar outro namoro.` };
  }
  const cand = state.datingPool.find((c) => c.id === candidateId);
  if (!cand) return { state, feedback: 'Pretendente não encontrada.' };

  const partner: Partner = {
    id: uid('prt'),
    name: cand.name,
    profession: cand.profession,
    personality: cand.personality,
    jealousy: cand.jealousy,
    affection: 68,
    suspicion: 5,
    status: 'namorando',
    weeksTogether: 1,
    datedThisWeek: false,
    cheatedCount: 0,
    unexposedCheats: 0,
  };

  return {
    state: {
      ...state,
      partner,
      datingPool: state.datingPool.filter((c) => c.id !== candidateId),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'vida' as const,
          headline: `${state.agent.name} assume namoro com ${cand.name}`,
          body: `O empresário foi visto jantando com a ${cand.profession.toLowerCase()} em restaurante badalado.`,
        },
        ...state.news,
      ].slice(0, 45),
    },
    feedback: `Agora você está namorando ${cand.name} (${cand.profession})! ❤️`,
  };
}

export function datePartnerAction(
  state: GameState,
  kind: 'dinner' | 'gift' | 'trip'
): { state: GameState; feedback: string } {
  const p = state.partner;
  if (!p) return { state, feedback: 'Você está solteiro no momento.' };
  if (p.datedThisWeek) return { state, feedback: 'Você já saiu com ela nesta semana.' };

  const costs = { dinner: 5_000, gift: 35_000, trip: 95_000 };
  const affGain = { dinner: 9, gift: 18, trip: 30 };
  const suspDrop = { dinner: 6, gift: 15, trip: 28 };
  const cost = costs[kind];

  if (state.agent.cash < cost) {
    return { state, feedback: `Você precisa de ${formatMoney(cost)} em caixa.` };
  }

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - cost },
      partner: {
        ...p,
        affection: clamp(p.affection + affGain[kind], 0, 100),
        suspicion: clamp(p.suspicion - suspDrop[kind], 0, 100),
        datedThisWeek: true,
      },
    },
    feedback:
      kind === 'trip'
        ? `Viagem inesquecível com ${p.name}! +30 Afeto e desconfiança despencou!`
        : kind === 'gift'
          ? `${p.name} amou o presente de luxo! +18 Afeto!`
          : `Jantar romântico com ${p.name}! +9 Afeto!`,
  };
}

export function proposeMarriageAction(state: GameState): { state: GameState; feedback: string } {
  const p = state.partner;
  if (!p) return { state, feedback: 'Você não está namorando.' };
  if (p.status === 'casada') return { state, feedback: 'Vocês já são casados!' };
  if (p.affection < 75) {
    return { state, feedback: `Afeto precisa estar em pelo menos 75% (atual: ${p.affection}%).` };
  }
  const weddingCost = 160_000;
  if (state.agent.cash < weddingCost) {
    return { state, feedback: `A festa de casamento custa ${formatMoney(weddingCost)}.` };
  }

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - weddingCost,
          reputation: clamp(state.agent.reputation + 5, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `Casou-se com ${p.name} em festa repleta de craques do futebol!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        partner: {
          ...p,
          status: 'casada',
          affection: 100,
          suspicion: 0,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'vida' as const,
            highlight: true,
            headline: `💍 Casamento do Ano: ${state.agent.name} e ${p.name}!`,
            body: `Jogadores, presidentes de clubes e celebridades marcaram presença na cerimônia luxuosa do empresário.`,
          },
          ...state.news,
        ].slice(0, 45),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Cerimônia de casamento com ${p.name}`,
            amount: -weddingCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      45
    ),
    feedback: `💍 Ela disse SIM! Vocês se casaram com festa inesquecível (+5 Reputação)!`,
  };
}

export function cheatOnPartnerAction(state: GameState): { state: GameState; feedback: string } {
  const p = state.partner;
  if (!p) return { state, feedback: 'Você não está em um relacionamento.' };

  const cost = 12_000;
  if (state.agent.cash < cost) {
    return { state, feedback: `Noitada secreta custa ${formatMoney(cost)}.` };
  }

  const nextSuspicion = clamp(p.suspicion + randInt(22, 38), 0, 100);
  const instantCatchChance = (p.jealousy / 100) * 0.35 + (nextSuspicion / 100) * 0.32;
  const caughtNow = Math.random() < instantCatchChance;

  const updatedPartner: Partner = {
    ...p,
    suspicion: nextSuspicion,
    cheatedCount: p.cheatedCount + 1,
    unexposedCheats: p.unexposedCheats + 1,
  };

  if (caughtNow) {
    // Immediately triggers the dramatic Betrayal Discovery RPG Event!
    return {
      state: {
        ...state,
        agent: { ...state.agent, cash: state.agent.cash - cost },
        partner: updatedPartner,
        activeEvent: buildCheatDiscoveredEvent(state, updatedPartner),
      },
      feedback: `🚨 DEU RUIM! ${p.name} descobriu sua traição na hora!`,
    };
  }

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - cost },
      partner: updatedPartner,
    },
    feedback: `Você escapou por enquanto... mas a desconfiança de ${p.name} subiu para ${nextSuspicion}%!`,
  };
}

export function buildCheatDiscoveredEvent(state: GameState, partner: Partner) {
  const isMarried = partner.status === 'casada';
  const alimonyEstimate = isMarried
    ? Math.max(120_000, Math.round(Math.max(0, state.agent.cash) * 0.4))
    : 60_000;

  return {
    id: uid('evt'),
    templateId: 'cheat_discovered',
    category: 'vida' as const,
    title: isMarried ? '🚨 Sua Esposa Descobriu a Traição!' : '🚨 Sua Namorada Descobriu Tudo!',
    speaker: partner.name,
    speakerRole: isMarried ? 'Sua Esposa (Furiosa!)' : 'Sua Namorada (Com prints na mão!)',
    amount: alimonyEstimate,
    description: `"Eu vi as mensagens e as fotos no camarote, ${state.agent.name}! Você teve coragem de me trair?! ${
      isMarried
        ? `Vou pedir o divórcio litigioso, metade das contas (${formatMoney(alimonyEstimate)}) e jogar tudo na imprensa!"`
        : `Acabou tudo e vou expor quem você realmente é nas redes sociais!"`
    }`,
    choices: [
      {
        id: 'beg_gift',
        label: `Implorar perdão + presente milionário (${formatMoney(Math.round(alimonyEstimate * 0.45))})`,
        hint: 'Chance de salvar a relação, mas sai caro e zera o afeto',
        cost: Math.round(alimonyEstimate * 0.45),
        tone: 'money' as const,
      },
      {
        id: 'deny',
        label: 'Negar tudo e dizer que é montagem',
        hint: 'Altíssimo risco — pode piorar o escândalo e a divisão de bens!',
        tone: 'aggressive' as const,
      },
      {
        id: 'accept_split',
        label: isMarried ? 'Assinar divórcio amigável' : 'Aceitar o término e seguir solteiro',
        hint: isMarried
          ? `Perde ${formatMoney(alimonyEstimate)} na partilha, mas evita escândalo maior`
          : 'Termina a relação sem custo financeiro, leve impacto na reputação',
        tone: 'safe' as const,
      },
    ],
  };
}

export function breakupPartnerAction(state: GameState): { state: GameState; feedback: string } {
  const p = state.partner;
  if (!p) return { state, feedback: 'Você já está solteiro.' };

  const isMarried = p.status === 'casada';
  const splitCost = isMarried
    ? Math.max(80_000, Math.round(Math.max(0, state.agent.cash) * 0.35))
    : 0;

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - splitCost,
        divorces: state.agent.divorces + (isMarried ? 1 : 0),
      },
      partner: null,
      datingPool: generateDatingPool(),
      financeLogs:
        splitCost > 0
          ? [
              {
                id: uid('fin'),
                season: state.season,
                week: state.week,
                label: `Acordo de divórcio (${p.name})`,
                amount: -splitCost,
                scope: 'agency' as const,
              },
              ...state.financeLogs,
            ].slice(0, 60)
          : state.financeLogs,
    },
    feedback: isMarried
      ? `Divórcio oficializado com ${p.name}. Partilha custou ${formatMoney(splitCost)}.`
      : `Você terminou o namoro com ${p.name}.`,
  };
}

// =========================================================================
// 5. PARCERIAS & PATROCÍNIOS PESSOAIS DA AGÊNCIA
// =========================================================================

export function generateAgencySponsorOffers(state: GameState): AgencySponsor[] {
  // V13 Rebalanced: higher reputation requirements & realistic payouts so Season 1 is a real climb!
  const catalog: Omit<AgencySponsor, 'id' | 'active'>[] = [
    {
      brand: 'SportFit Suplementos',
      sector: 'Nutrição Esportiva',
      weeklyIncome: 6_000,
      upfrontBonus: 20_000,
      weeksRemaining: 24,
      minReputation: 22,
      minLifestylePrestige: 0,
    },
    {
      brand: 'Chronos Relógios Suíços',
      sector: 'Luxo & Estilo',
      weeklyIncome: 10_000,
      upfrontBonus: 38_000,
      weeksRemaining: 24,
      minReputation: 32,
      minLifestylePrestige: 8,
    },
    {
      brand: 'TurboMax Energéticos',
      sector: 'Bebidas Esportivas',
      weeklyIncome: 15_500,
      upfrontBonus: 65_000,
      weeksRemaining: 28,
      minReputation: 42,
      minLifestylePrestige: 16,
    },
    {
      brand: 'PrimeWear Alfaiataria',
      sector: 'Moda Executiva',
      weeklyIncome: 20_000,
      upfrontBonus: 95_000,
      weeksRemaining: 28,
      minReputation: 50,
      minLifestylePrestige: 26,
    },
    {
      brand: 'Banco Veloce Digital',
      sector: 'Fintech & Pagamentos',
      weeklyIncome: 28_000,
      upfrontBonus: 145_000,
      weeksRemaining: 32,
      minReputation: 58,
      minLifestylePrestige: 34,
    },
    {
      brand: 'AutoLux Importados',
      sector: 'Automotivo Premium',
      weeklyIncome: 38_000,
      upfrontBonus: 210_000,
      weeksRemaining: 32,
      minReputation: 66,
      minLifestylePrestige: 46,
    },
    {
      brand: 'AeroJet Táxi Aéreo',
      sector: 'Aviação Executiva',
      weeklyIncome: 52_000,
      upfrontBonus: 310_000,
      weeksRemaining: 32,
      minReputation: 74,
      minLifestylePrestige: 58,
    },
    {
      brand: 'Titan Telecom 5G',
      sector: 'Tecnologia & Conectividade',
      weeklyIncome: 68_000,
      upfrontBonus: 420_000,
      weeksRemaining: 32,
      minReputation: 80,
      minLifestylePrestige: 72,
    },
    {
      brand: 'Emirates Luxury Hospitality',
      sector: 'Hotelaria & Turismo Global',
      weeklyIncome: 92_000,
      upfrontBonus: 620_000,
      weeksRemaining: 36,
      minReputation: 86,
      minLifestylePrestige: 88,
    },
    {
      brand: 'Apex Global Private Bank',
      sector: 'Wealth Management',
      weeklyIncome: 130_000,
      upfrontBonus: 950_000,
      weeksRemaining: 36,
      minReputation: 92,
      minLifestylePrestige: 112,
    },
  ];

  const activeBrands = new Set(state.agencySponsors.map((s) => s.brand));
  return catalog
    .filter((c) => !activeBrands.has(c.brand))
    .map((c) => ({ ...c, id: uid('spn'), active: false }));
}

export function signAgencySponsorAction(
  state: GameState,
  sponsorId: string
): { state: GameState; feedback: string } {
  const offer = state.sponsorOffers.find((s) => s.id === sponsorId);
  if (!offer) return { state, feedback: 'Parceria indisponível.' };
  if (state.agencySponsors.length >= 6) {
    return { state, feedback: 'Você já possui 6 patrocínios simultâneos na agência!' };
  }
  const lifePrestige = getLifestylePrestige(state);
  if (state.agent.reputation < offer.minReputation) {
    return { state, feedback: `Reputação mínima exigida: ${offer.minReputation}.` };
  }
  if (lifePrestige < offer.minLifestylePrestige) {
    return {
      state,
      feedback: `Prestígio de Estilo de Vida insuficiente (${lifePrestige}/${offer.minLifestylePrestige}). Compre carros, imóveis ou um Haras!`,
    };
  }

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash + offer.upfrontBonus,
          reputation: clamp(state.agent.reputation + 2, 0, 100),
        },
        agencySponsors: [{ ...offer, active: true }, ...state.agencySponsors],
        sponsorOffers: state.sponsorOffers.filter((s) => s.id !== sponsorId),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Luvas parceria: ${offer.brand}`,
            amount: offer.upfrontBonus,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      30
    ),
    feedback: `Parceria fechada com ${offer.brand}! +${formatMoney(offer.upfrontBonus)} agora e +${formatMoney(offer.weeklyIncome)}/sem!`,
  };
}

