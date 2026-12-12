import {
  Club,
  Coach,
  CoachStyle,
  Division,
  GameState,
  OFFICE_CONFIG,
  Personality,
  Player,
  Position,
  WEEKS_PER_SEASON,
} from './types';
import { clamp, uid } from './format';
import { createCopaDoBrasil, createEuropeClubs } from './competitions';
import {
  createInitialHaras,
  generateAgencySponsorOffers,
  generateDatingPool,
  generateHorseMarket,
} from './lifestyle';

const FIRST_NAMES = [
  'Lucas', 'Gabriel', 'Matheus', 'Pedro', 'João', 'Rafael', 'Bruno', 'Felipe',
  'Guilherme', 'Gustavo', 'Caio', 'Enzo', 'Kauã', 'Vitor', 'Thiago', 'Diego',
  'Rodrigo', 'Henrique', 'Danilo', 'Murilo', 'Luan', 'Igor', 'Yuri', 'Breno',
  'Vinícius', 'Arthur', 'Davi', 'André', 'Leandro', 'Renan', 'Samuel', 'Eduardo',
  'Otávio', 'Ruan', 'Talles', 'Léo', 'Bernardo', 'Fábio', 'Wesley', 'Erick',
  'Patrick', 'César', 'Hércules', 'Douglas', 'Júnior', 'Marlon', 'Kauan', 'Raí',
];

const LAST_NAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Rodrigues', 'Almeida',
  'Nascimento', 'Lima', 'Araújo', 'Fernandes', 'Carvalho', 'Gomes', 'Martins', 'Rocha',
  'Ribeiro', 'Alves', 'Monteiro', 'Mendes', 'Barros', 'Freitas', 'Barbosa', 'Pinto',
  'Moura', 'Cavalcanti', 'Dias', 'Castro', 'Campos', 'Cardoso', 'Teixeira', 'Nunes',
  'Braga', 'Tavares', 'Ferreira', 'Moreira', 'Duarte', 'Azevedo', 'Machado', 'Borges',
  'Lopes', 'Ramos', 'Batista', 'Queiroz', 'Siqueira', 'Macedo', 'Correia', 'Peixoto',
];

const NICKNAMES = [
  'Raio', 'Mago', 'Tanque', 'Flecha', 'Jóia', 'Paredão', 'Maestro', 'Foguete', 'Pivô', 'Canhota',
];

const COACH_FIRST = [
  'Rogério', 'Abel', 'Dorival', 'Fernando', 'Renato', 'Mano', 'Cuca', 'Tite',
  'Lisca', 'Odair', 'Eduardo', 'Vagner', 'Hélio', 'Guto', 'Fábio', 'Jair',
  'Paulo', 'Cláudio', 'Sérgio', 'Marcos', 'Marcelo', 'Alberto', 'Enderson', 'Thiago',
  'Maurício', 'Luiz', 'Gilson', 'Ricardo', 'Rafael', 'Leandro',
];

const COACH_LAST = [
  'Diniz', 'Ferreira', 'Júnior', 'Portaluppi', 'Menezes', 'Ceni', 'Hellmann', 'Mancini',
  'Carille', 'Ventura', 'Baptista', 'Barroca', 'Pezzolano', 'Carpini', 'Paiva', 'Moreira',
  'Kléina', 'Nunes', 'Chamusca', 'Guedes', 'Barbieri', 'Seabra', 'Cavalieri', 'Tencati',
  'Zago', 'Lopes', 'Sampaio', 'Vojvoda', 'Ribeiro', 'Mendes',
];

const PERSONALITIES: Personality[] = [
  'Ambicioso',
  'Leal',
  'Polêmico',
  'Profissional',
  'Estrela',
];

const COACH_STYLES: CoachStyle[] = ['Ofensivo', 'Equilibrado', 'Retranca', 'Formador'];

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function calculatePlayerValue(ovr: number, pot: number, age: number): number {
  // Smooth curve in BRL
  const effectiveOvr = Math.max(50, ovr);
  const base = Math.pow(Math.max(1, effectiveOvr - 48), 2.55) * 420;
  const potentialBonus =
    age <= 23 && pot > ovr ? (pot - ovr) * (24 - age) * 18_500 : 0;
  const ageFactor =
    age <= 21
      ? 1.25
      : age <= 26
        ? 1.1
        : age <= 29
          ? 0.92
          : age <= 32
            ? 0.62
            : 0.35;
  const raw = (base + potentialBonus) * ageFactor;
  return Math.max(120_000, Math.round(raw / 50_000) * 50_000);
}

export function calculateMonthlyWage(ovr: number, division: Division): number {
  const base = Math.pow(Math.max(1, ovr - 48), 2.15) * 85;
  const divMult = division === 1 ? 1.25 : 0.85;
  return Math.max(10_000, Math.round((base * divMult) / 2_000) * 2_000);
}

export function generatePlayerName(allowNickname = false): string {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  if (allowNickname && Math.random() < 0.16) {
    return `${first} "${pick(NICKNAMES)}" ${last}`;
  }
  return `${first} ${last}`;
}

export function generateCoach(ratingMin: number, ratingMax: number): Coach {
  const rating = randInt(ratingMin, ratingMax);
  const monthlyWage = Math.round((Math.pow(Math.max(1, rating - 45), 2.0) * 95) / 5_000) * 5_000;
  return {
    id: uid('coach'),
    name: `${pick(COACH_FIRST)} ${pick(COACH_LAST)}`,
    rating,
    style: pick(COACH_STYLES),
    monthlyWage: Math.max(18_000, monthlyWage),
    morale: randInt(68, 86),
  };
}

interface ClubSeed {
  id: string;
  name: string;
  shortName: string;
  city: string;
  division: Division;
  primaryColor: string;
  secondaryColor: string;
  prestige: number;
  valuation: number;
  cash: number;
  stadiumLevel: number;
  trainingLevel: number;
  youthLevel: number;
}

const CLUB_SEEDS: ClubSeed[] = [
  // SÉRIE A (12 clubes)
  {
    id: 'clb_fla',
    name: 'CR Rubro-Negro',
    shortName: 'RNE',
    city: 'Rio de Janeiro',
    division: 1,
    primaryColor: '#dc2626',
    secondaryColor: '#111827',
    prestige: 90,
    valuation: 38_000_000,
    cash: 14_000_000,
    stadiumLevel: 5,
    trainingLevel: 5,
    youthLevel: 5,
  },
  {
    id: 'clb_pal',
    name: 'SE Alviverde',
    shortName: 'ALV',
    city: 'São Paulo',
    division: 1,
    primaryColor: '#15803d',
    secondaryColor: '#f8fafc',
    prestige: 91,
    valuation: 40_000_000,
    cash: 15_500_000,
    stadiumLevel: 5,
    trainingLevel: 5,
    youthLevel: 5,
  },
  {
    id: 'clb_gal',
    name: 'Atlético Mineiro Sul',
    shortName: 'AMS',
    city: 'Belo Horizonte',
    division: 1,
    primaryColor: '#1f2937',
    secondaryColor: '#f8fafc',
    prestige: 84,
    valuation: 26_000_000,
    cash: 9_000_000,
    stadiumLevel: 4,
    trainingLevel: 4,
    youthLevel: 4,
  },
  {
    id: 'clb_bot',
    name: 'Estrela Solitária FC',
    shortName: 'EST',
    city: 'Rio de Janeiro',
    division: 1,
    primaryColor: '#0f172a',
    secondaryColor: '#e2e8f0',
    prestige: 83,
    valuation: 25_000_000,
    cash: 10_500_000,
    stadiumLevel: 4,
    trainingLevel: 4,
    youthLevel: 4,
  },
  {
    id: 'clb_trp',
    name: 'Tricolor Paulista FC',
    shortName: 'TRP',
    city: 'São Paulo',
    division: 1,
    primaryColor: '#b91c1c',
    secondaryColor: '#ffffff',
    prestige: 84,
    valuation: 24_000_000,
    cash: 7_500_000,
    stadiumLevel: 4,
    trainingLevel: 4,
    youthLevel: 5,
  },
  {
    id: 'clb_col',
    name: 'SC Colorado Gaúcho',
    shortName: 'COL',
    city: 'Porto Alegre',
    division: 1,
    primaryColor: '#e11d48',
    secondaryColor: '#ffffff',
    prestige: 81,
    valuation: 20_000_000,
    cash: 6_800_000,
    stadiumLevel: 4,
    trainingLevel: 4,
    youthLevel: 4,
  },
  {
    id: 'clb_imo',
    name: 'Grêmio Imortal',
    shortName: 'IMO',
    city: 'Porto Alegre',
    division: 1,
    primaryColor: '#0284c7',
    secondaryColor: '#0f172a',
    prestige: 81,
    valuation: 19_500_000,
    cash: 6_200_000,
    stadiumLevel: 4,
    trainingLevel: 4,
    youthLevel: 4,
  },
  {
    id: 'clb_tim',
    name: 'SC Parque Alvinegro',
    shortName: 'PAQ',
    city: 'São Paulo',
    division: 1,
    primaryColor: '#18181b',
    secondaryColor: '#f4f4f5',
    prestige: 80,
    valuation: 18_500_000,
    cash: 5_200_000,
    stadiumLevel: 4,
    trainingLevel: 3,
    youthLevel: 4,
  },
  {
    id: 'clb_rap',
    name: 'Celeste de Minas',
    shortName: 'CEL',
    city: 'Belo Horizonte',
    division: 1,
    primaryColor: '#1d4ed8',
    secondaryColor: '#ffffff',
    prestige: 77,
    valuation: 15_500_000,
    cash: 6_000_000,
    stadiumLevel: 3,
    trainingLevel: 4,
    youthLevel: 4,
  },
  {
    id: 'clb_esq',
    name: 'Esquadrão Baiano',
    shortName: 'ESQ',
    city: 'Salvador',
    division: 1,
    primaryColor: '#2563eb',
    secondaryColor: '#ef4444',
    prestige: 74,
    valuation: 13_500_000,
    cash: 5_800_000,
    stadiumLevel: 3,
    trainingLevel: 3,
    youthLevel: 3,
  },
  {
    id: 'clb_fur',
    name: 'Furacão da Arena',
    shortName: 'FUR',
    city: 'Curitiba',
    division: 1,
    primaryColor: '#991b1b',
    secondaryColor: '#111827',
    prestige: 73,
    valuation: 12_000_000,
    cash: 4_800_000,
    stadiumLevel: 3,
    trainingLevel: 4,
    youthLevel: 3,
  },
  {
    id: 'clb_lea',
    name: 'Leão do Pici EC',
    shortName: 'LPI',
    city: 'Fortaleza',
    division: 1,
    primaryColor: '#1e40af',
    secondaryColor: '#dc2626',
    prestige: 72,
    valuation: 11_000_000,
    cash: 4_500_000,
    stadiumLevel: 3,
    trainingLevel: 3,
    youthLevel: 3,
  },

  // SÉRIE B (12 clubes — faixas mais acessíveis para compra e investimento!)
  {
    id: 'clb_pxe',
    name: 'Praiano da Vila FC',
    shortName: 'PRA',
    city: 'Santos',
    division: 2,
    primaryColor: '#f8fafc',
    secondaryColor: '#0f172a',
    prestige: 70,
    valuation: 8_500_000,
    cash: 3_200_000,
    stadiumLevel: 3,
    trainingLevel: 3,
    youthLevel: 4,
  },
  {
    id: 'clb_colina',
    name: 'Gigante da Colina',
    shortName: 'GIG',
    city: 'Rio de Janeiro',
    division: 2,
    primaryColor: '#0f172a',
    secondaryColor: '#f8fafc',
    prestige: 69,
    valuation: 7_800_000,
    cash: 2_800_000,
    stadiumLevel: 3,
    trainingLevel: 3,
    youthLevel: 3,
  },
  {
    id: 'clb_ilha',
    name: 'Leão da Ilha SC',
    shortName: 'ILH',
    city: 'Recife',
    division: 2,
    primaryColor: '#b91c1c',
    secondaryColor: '#facc15',
    prestige: 65,
    valuation: 6_200_000,
    cash: 2_100_000,
    stadiumLevel: 3,
    trainingLevel: 2,
    youthLevel: 3,
  },
  {
    id: 'clb_cox',
    name: 'Alto da Glória FC',
    shortName: 'AGL',
    city: 'Curitiba',
    division: 2,
    primaryColor: '#166534',
    secondaryColor: '#f8fafc',
    prestige: 64,
    valuation: 5_800_000,
    cash: 1_900_000,
    stadiumLevel: 2,
    trainingLevel: 2,
    youthLevel: 3,
  },
  {
    id: 'clb_esm',
    name: 'Esmeralda Goiana',
    shortName: 'ESM',
    city: 'Goiânia',
    division: 2,
    primaryColor: '#047857',
    secondaryColor: '#ecfdf5',
    prestige: 62,
    valuation: 5_000_000,
    cash: 1_700_000,
    stadiumLevel: 2,
    trainingLevel: 2,
    youthLevel: 2,
  },
  {
    id: 'clb_tig',
    name: 'Tigre Catarinense',
    shortName: 'TIG',
    city: 'Criciúma',
    division: 2,
    primaryColor: '#eab308',
    secondaryColor: '#111827',
    prestige: 60,
    valuation: 4_400_000,
    cash: 1_450_000,
    stadiumLevel: 2,
    trainingLevel: 2,
    youthLevel: 2,
  },
  {
    id: 'clb_bug',
    name: 'Bugre Campineiro',
    shortName: 'BUG',
    city: 'Campinas',
    division: 2,
    primaryColor: '#15803d',
    secondaryColor: '#fef08a',
    prestige: 58,
    valuation: 3_800_000,
    cash: 1_200_000,
    stadiumLevel: 2,
    trainingLevel: 2,
    youthLevel: 2,
  },
  {
    id: 'clb_dou',
    name: 'Dourado Pantaneiro',
    shortName: 'DOU',
    city: 'Cuiabá',
    division: 2,
    primaryColor: '#ca8a04',
    secondaryColor: '#14532d',
    prestige: 57,
    valuation: 3_400_000,
    cash: 1_150_000,
    stadiumLevel: 2,
    trainingLevel: 2,
    youthLevel: 2,
  },
  {
    id: 'clb_tub',
    name: 'Tubarão do Norte',
    shortName: 'TUB',
    city: 'Belém',
    division: 2,
    primaryColor: '#0369a1',
    secondaryColor: '#f8fafc',
    prestige: 55,
    valuation: 2_900_000,
    cash: 950_000,
    stadiumLevel: 2,
    trainingLevel: 1,
    youthLevel: 2,
  },
  {
    id: 'clb_agu',
    name: 'Águia do Vale EC',
    shortName: 'AGU',
    city: 'São José dos Campos',
    division: 2,
    primaryColor: '#f59e0b',
    secondaryColor: '#1e3a8a',
    prestige: 53,
    valuation: 2_500_000,
    cash: 850_000,
    stadiumLevel: 1,
    trainingLevel: 1,
    youthLevel: 2,
  },
  {
    id: 'clb_lob',
    name: 'Lobo da Serra FC',
    shortName: 'LOB',
    city: 'Caxias do Sul',
    division: 2,
    primaryColor: '#6d28d9',
    secondaryColor: '#f8fafc',
    prestige: 51,
    valuation: 2_200_000,
    cash: 750_000,
    stadiumLevel: 1,
    trainingLevel: 1,
    youthLevel: 1,
  },
  {
    id: 'clb_int',
    name: 'Estrela do Interior',
    shortName: 'INT',
    city: 'Ribeirão Preto',
    division: 2,
    primaryColor: '#ea580c',
    secondaryColor: '#111827',
    prestige: 49,
    valuation: 1_900_000,
    cash: 680_000,
    stadiumLevel: 1,
    trainingLevel: 1,
    youthLevel: 1,
  },
];

export function generateRoundRobinSchedule(clubIds: string[]): [string, string][][] {
  const teams = [...clubIds];
  // Shuffle order slightly
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [teams[i], teams[j]] = [teams[j], teams[i]];
  }
  const n = teams.length;
  const firstHalf: [string, string][][] = [];
  const list = [...teams];

  for (let round = 0; round < n - 1; round++) {
    const matches: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const home = round % 2 === 0 ? list[i] : list[n - 1 - i];
      const away = round % 2 === 0 ? list[n - 1 - i] : list[i];
      matches.push([home, away]);
    }
    firstHalf.push(matches);
    const fixed = list[0];
    const rotated = [fixed, list[n - 1], ...list.slice(1, n - 1)];
    list.splice(0, n, ...rotated);
  }

  const secondHalf: [string, string][][] = firstHalf.map((round) =>
    round.map(([home, away]) => [away, home])
  );

  return [...firstHalf, ...secondHalf];
}

export function createPlayerForClub(
  club: Club,
  position: Position,
  ageRange?: [number, number],
  ovrBonus = 0
): Player {
  const age = ageRange ? randInt(ageRange[0], ageRange[1]) : randInt(18, 33);
  const baseOvr =
    club.division === 1
      ? Math.round(64 + (club.prestige - 65) * 0.55)
      : Math.round(57 + (club.prestige - 45) * 0.45);
  const ovr = clamp(baseOvr + randInt(-5, 6) + ovrBonus, 54, 87);
  const potGrowth =
    age <= 19
      ? randInt(8, 20)
      : age <= 22
        ? randInt(4, 13)
        : age <= 25
          ? randInt(1, 6)
          : 0;
  const pot = clamp(ovr + potGrowth, ovr, 94);
  const marketValue = calculatePlayerValue(ovr, pot, age);
  const monthlyWage = calculateMonthlyWage(ovr, club.division);

  return {
    id: uid('ply'),
    name: generatePlayerName(age <= 24),
    age,
    position,
    ovr,
    pot,
    clubId: club.id,
    monthlyWage,
    marketValue,
    contractWeeksLeft: randInt(1, 3) * WEEKS_PER_SEASON,
    releaseClause: Math.round((marketValue * 1.45) / 100_000) * 100_000,
    isClient: false,
    commissionPct: 10,
    loyalty: randInt(58, 82),
    morale: randInt(65, 88),
    form: randInt(58, 82),
    personality: pick(PERSONALITIES),
    injuredWeeks: 0,
    monthlySponsor: 0,
    scoutLevel: 0,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: age > 20 ? randInt(0, (age - 19) * (position === 'ATA' ? 11 : position === 'MEI' ? 5 : 1)) : 0,
    careerMatches: age > 18 ? randInt(10, (age - 17) * 28) : randInt(0, 8),
    talkedThisWeek: false,
    offeredThisWeek: false,
  };
}

export function createYouthProspect(clubId: string | null, minOvr = 56, maxOvr = 67): Player {
  const positions: Position[] = ['GOL', 'ZAG', 'LAT', 'MEI', 'MEI', 'ATA', 'ATA'];
  const position = pick(positions);
  const age = randInt(17, 20);
  const ovr = randInt(minOvr, maxOvr);
  const isWonderkid = Math.random() < 0.25;
  const pot = clamp(ovr + (isWonderkid ? randInt(16, 26) : randInt(8, 17)), ovr + 4, 93);
  const marketValue = calculatePlayerValue(ovr, pot, age);
  const monthlyWage = calculateMonthlyWage(ovr, 2);

  return {
    id: uid('ply'),
    name: generatePlayerName(true),
    age,
    position,
    ovr,
    pot,
    clubId,
    monthlyWage,
    marketValue,
    contractWeeksLeft: clubId ? randInt(1, 2) * WEEKS_PER_SEASON : 0,
    releaseClause: Math.round((marketValue * 1.4) / 100_000) * 100_000,
    isClient: false,
    commissionPct: 12,
    loyalty: randInt(62, 85),
    morale: randInt(65, 88),
    form: randInt(60, 80),
    personality: pick(PERSONALITIES),
    injuredWeeks: 0,
    monthlySponsor: 0,
    scoutLevel: 0,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: randInt(0, 6),
    careerMatches: randInt(0, 18),
    talkedThisWeek: false,
    offeredThisWeek: false,
  };
}

export function buildScoutPool(players: Player[], count = 8): string[] {
  const candidates = players.filter((p) => !p.isClient && p.age <= 27 && p.injuredWeeks === 0);
  const youths = candidates.filter((p) => p.age <= 21);
  const primes = candidates.filter((p) => p.age > 21);

  const selected: Player[] = [];
  const shuffledYouth = [...youths].sort(() => Math.random() - 0.5);
  const shuffledPrimes = [...primes].sort(() => Math.random() - 0.5);

  selected.push(...shuffledYouth.slice(0, Math.ceil(count * 0.65)));
  selected.push(...shuffledPrimes.slice(0, count - selected.length));
  return selected.map((p) => p.id);
}

export function createCoachMarket(): Coach[] {
  return [
    generateCoach(62, 68),
    generateCoach(69, 75),
    generateCoach(76, 82),
    generateCoach(83, 88),
  ];
}

export function createNewGame(agentName = 'Gean Silva', agencyName = 'Império Sports'): GameState {
  const clubs: Club[] = CLUB_SEEDS.map((seed) => {
    const boardGoal: Club['boardGoal'] =
      seed.division === 1
        ? seed.prestige >= 84
          ? 'Título'
          : seed.prestige >= 77
            ? 'G4 / Acesso'
            : 'Meio de Tabela'
        : seed.prestige >= 64
          ? 'G4 / Acesso'
          : seed.prestige >= 55
            ? 'Meio de Tabela'
            : 'Permanência';

    const coach =
      seed.division === 1
        ? generateCoach(72, Math.min(88, seed.prestige - 2))
        : generateCoach(60, Math.min(76, seed.prestige + 6));

    return {
      ...seed,
      sharesOwned: 0,
      coach,
      fanSatisfaction: randInt(64, 82),
      boardGoal,
      weeklySponsor: Math.round((seed.prestige * seed.prestige * (seed.division === 1 ? 58 : 24)) / 1_000) * 1_000,
      table: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 },
      lastResults: [],
    };
  });

  const squadPositions: Position[] = [
    'GOL', 'GOL',
    'ZAG', 'ZAG', 'ZAG',
    'LAT', 'LAT',
    'MEI', 'MEI', 'MEI', 'MEI',
    'ATA', 'ATA', 'ATA',
  ];

  const players: Player[] = [];
  for (const club of clubs) {
    squadPositions.forEach((pos, idx) => {
      const isYoung = idx === 6 || idx === 10 || idx === 13;
      const player = createPlayerForClub(
        club,
        pos,
        isYoung ? [17, 21] : [22, 32],
        idx === 11 || idx === 7 ? 3 : 0
      );
      players.push(player);
    });
  }

  // Add 18 free agents & hidden youth gems
  for (let i = 0; i < 18; i++) {
    players.push(createYouthProspect(null, 55, 69));
  }

  // Create 2 signature starting clients so the player immediately has exciting stories!
  const starterClub1 = clubs.find((c) => c.id === 'clb_tig') ?? clubs[16];
  const starterClub2 = clubs.find((c) => c.id === 'clb_pxe') ?? clubs[12];

  const client1: Player = {
    id: uid('ply'),
    name: 'Cauã "Raio" Mendes',
    age: 18,
    position: 'ATA',
    ovr: 67,
    pot: 87,
    clubId: starterClub1.id,
    monthlyWage: 32_000,
    marketValue: calculatePlayerValue(67, 87, 18),
    contractWeeksLeft: 48,
    releaseClause: 2_800_000,
    isClient: true,
    commissionPct: 15,
    loyalty: 80,
    morale: 82,
    form: 76,
    personality: 'Ambicioso',
    injuredWeeks: 0,
    monthlySponsor: 8_000,
    scoutLevel: 2,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: 7,
    careerMatches: 21,
    talkedThisWeek: false,
    offeredThisWeek: false,
  };

  const client2: Player = {
    id: uid('ply'),
    name: 'Matheus Braga',
    age: 23,
    position: 'MEI',
    ovr: 72,
    pot: 79,
    clubId: starterClub2.id,
    monthlyWage: 70_000,
    marketValue: calculatePlayerValue(72, 79, 23),
    contractWeeksLeft: 32,
    releaseClause: 4_900_000,
    isClient: true,
    commissionPct: 12,
    loyalty: 74,
    morale: 76,
    form: 74,
    personality: 'Profissional',
    injuredWeeks: 0,
    monthlySponsor: 12_000,
    scoutLevel: 2,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: 24,
    careerMatches: 96,
    talkedThisWeek: false,
    offeredThisWeek: false,
  };

  players.push(client1, client2);

  const serieAIds = clubs.filter((c) => c.division === 1).map((c) => c.id);
  const serieBIds = clubs.filter((c) => c.division === 2).map((c) => c.id);
  const scoutPoolIds = buildScoutPool(players, 8);
  const europeClubs = createEuropeClubs();
  const copaDoBrasil = createCopaDoBrasil(2026, clubs);

  const initialState: GameState = {
    version: 2,
    started: true,
    season: 2026,
    week: 1,
    agent: {
      name: agentName.trim() || 'Empresário',
      agencyName: agencyName.trim() || 'Império Sports',
      cash: 180_000,
      reputation: 20,
      officeLevel: 1,
      skills: {
        negotiation: 2,
        scouting: 2,
        influence: 2,
        management: 2,
      },
      xp: 0,
      level: 1,
      skillPoints: 2, // Let player customize initial build right away!
      totalCommissions: 0,
      dealsClosed: 0,
      clientsLost: 0,
      trophiesAsOwner: 0,
      divorces: 0,
      milestones: [
        {
          season: 2026,
          week: 1,
          text: `Fundou a agência ${agencyName.trim() || 'Império Sports'} com 2 atletas na carteira.`,
        },
      ],
    },
    clubs,
    europeClubs,
    copaDoBrasil,
    players,
    offers: [],
    activeEvent: null,
    activeNegotiation: null,
    news: [
      {
        id: uid('news'),
        season: 2026,
        week: 1,
        category: 'bastidores',
        highlight: true,
        headline: `${agencyName.trim() || 'Império Sports'} entra no mercado da bola!`,
        body: `O jovem empresário ${agentName.trim() || 'Empresário'} abre as portas de sua agência já representando a promessa Cauã "Raio" Mendes e o meia Matheus Braga. Janela de Verão e Copa do Brasil estão prontas!`,
      },
      {
        id: uid('news'),
        season: 2026,
        week: 1,
        category: 'mercado',
        headline: 'Janela de Verão aquecida no Brasil e na Europa',
        body: 'Clubes das Séries A, B e da Europa buscam reforços. Fique atento às propostas e oportunidades de negócio.',
      },
    ],
    financeLogs: [
      {
        id: uid('fin'),
        season: 2026,
        week: 1,
        label: 'Capital inicial da agência',
        amount: 180_000,
        scope: 'agency',
      },
    ],
    recentMatches: [],
    scheduleA: generateRoundRobinSchedule(serieAIds),
    scheduleB: generateRoundRobinSchedule(serieBIds),
    scoutPoolIds,
    scoutsRemaining: OFFICE_CONFIG[1].scoutsPerWeek,
    ownedClubId: null,
    seasonSummary: null,
    coachMarket: createCoachMarket(),
    loans: [],
    assets: [],
    haras: createInitialHaras(),
    horses: [],
    horseMarket: generateHorseMarket(5),
    partner: null,
    datingPool: generateDatingPool(),
    agencySponsors: [],
    sponsorOffers: [],
  };

  initialState.sponsorOffers = generateAgencySponsorOffers(initialState);
  return initialState;
}

