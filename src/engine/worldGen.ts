import {
  Club,
  Coach,
  CoachStyle,
  Division,
  EuropeClub,
  GameState,
  OFFICE_CONFIG,
  Personality,
  Player,
  Position,
  PresidentInvite,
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
import { assignRivalAgenciesToPlayers, createRivalAgencies } from './v5Systems';
import { REAL_PLAYERS_CATALOG } from './realPlayersCatalog';
import { createClubPresidentMarket } from './v7Systems';
import { createInitialRacingTeam, getIdealTicketPrice } from './v8Systems';
import { createSeasonInternationalTournaments } from './v12Competitions';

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
  'Abel', 'Filipe', 'Artur', 'Dorival', 'Fernando', 'Renato', 'Mano', 'Cuca', 'Tite',
  'Rogério', 'Ramón', 'Juan', 'Luis', 'Odair', 'Eduardo', 'Vagner', 'Hélio', 'Guto',
  'Fábio', 'Jair', 'Lisca', 'Cláudio', 'Thiago', 'Enderson', 'Mozart', 'Léo',
];

const COACH_LAST = [
  'Ferreira', 'Luís', 'Jorge', 'Júnior', 'Diniz', 'Portaluppi', 'Menezes', 'Ceni',
  'Díaz', 'Vojvoda', 'Zubeldía', 'Hellmann', 'Mancini', 'Carille', 'Ventura',
  'Baptista', 'Barroca', 'Pezzolano', 'Carpini', 'Tencati', 'Seabra', 'Condé',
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
  const effectiveOvr = Math.max(48, ovr);
  const base = Math.pow(Math.max(1, effectiveOvr - 46), 2.52) * 390;
  const potentialBonus =
    age <= 23 && pot > ovr ? (pot - ovr) * (24 - age) * 18_000 : 0;
  const ageFactor =
    age <= 21
      ? 1.25
      : age <= 26
        ? 1.1
        : age <= 29
          ? 0.92
          : age <= 32
            ? 0.65
            : 0.38;
  const raw = (base + potentialBonus) * ageFactor;
  return Math.max(80_000, Math.round(raw / 50_000) * 50_000);
}

export function calculateMonthlyWage(ovr: number, division: Division): number {
  const base = Math.pow(Math.max(1, ovr - 46), 2.12) * 80;
  const divMult = division === 1 ? 1.28 : division === 2 ? 0.85 : division === 3 ? 0.52 : 0.32;
  return Math.max(6_000, Math.round((base * divMult) / 2_000) * 2_000);
}

export function generatePlayerName(allowNickname = false): string {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  if (allowNickname && Math.random() < 0.14) {
    return `${first} "${pick(NICKNAMES)}" ${last}`;
  }
  return `${first} ${last}`;
}

export function generateCoach(ratingMin: number, ratingMax: number): Coach {
  const rating = randInt(ratingMin, ratingMax);
  const monthlyWage = Math.round((Math.pow(Math.max(1, rating - 44), 1.98) * 90) / 5_000) * 5_000;
  return {
    id: uid('coach'),
    name: `${pick(COACH_FIRST)} ${pick(COACH_LAST)}`,
    rating,
    style: pick(COACH_STYLES),
    monthlyWage: Math.max(12_000, monthlyWage),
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

export const CLUB_SEEDS: ClubSeed[] = [
  // ========== SÉRIE A (12 clubes reais) ==========
  { id: 'clb_fla', name: 'Flamengo', shortName: 'FLA', city: 'Rio de Janeiro', division: 1, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 92, valuation: 42_000_000, cash: 16_000_000, stadiumLevel: 5, trainingLevel: 5, youthLevel: 5 },
  { id: 'clb_pal', name: 'Palmeiras', shortName: 'PAL', city: 'São Paulo', division: 1, primaryColor: '#15803d', secondaryColor: '#f8fafc', prestige: 92, valuation: 42_000_000, cash: 16_500_000, stadiumLevel: 5, trainingLevel: 5, youthLevel: 5 },
  { id: 'clb_bot', name: 'Botafogo', shortName: 'BOT', city: 'Rio de Janeiro', division: 1, primaryColor: '#0f172a', secondaryColor: '#f8fafc', prestige: 87, valuation: 29_000_000, cash: 12_000_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_cam', name: 'Atlético-MG', shortName: 'CAM', city: 'Belo Horizonte', division: 1, primaryColor: '#1f2937', secondaryColor: '#f8fafc', prestige: 85, valuation: 26_000_000, cash: 9_500_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_sao', name: 'São Paulo', shortName: 'SAO', city: 'São Paulo', division: 1, primaryColor: '#b91c1c', secondaryColor: '#ffffff', prestige: 85, valuation: 25_000_000, cash: 8_200_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 5 },
  { id: 'clb_int', name: 'Internacional', shortName: 'INT', city: 'Porto Alegre', division: 1, primaryColor: '#e11d48', secondaryColor: '#ffffff', prestige: 83, valuation: 22_000_000, cash: 7_500_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_gre', name: 'Grêmio', shortName: 'GRE', city: 'Porto Alegre', division: 1, primaryColor: '#0284c7', secondaryColor: '#0f172a', prestige: 82, valuation: 21_000_000, cash: 6_800_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_cor', name: 'Corinthians', shortName: 'COR', city: 'São Paulo', division: 1, primaryColor: '#18181b', secondaryColor: '#f4f4f5', prestige: 83, valuation: 22_500_000, cash: 6_500_000, stadiumLevel: 4, trainingLevel: 3, youthLevel: 4 },
  { id: 'clb_cru', name: 'Cruzeiro', shortName: 'CRU', city: 'Belo Horizonte', division: 1, primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 80, valuation: 18_500_000, cash: 7_200_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_bah', name: 'Bahia', shortName: 'BAH', city: 'Salvador', division: 1, primaryColor: '#2563eb', secondaryColor: '#ef4444', prestige: 77, valuation: 16_000_000, cash: 6_800_000, stadiumLevel: 3, trainingLevel: 4, youthLevel: 3 },
  { id: 'clb_for', name: 'Fortaleza', shortName: 'FOR', city: 'Fortaleza', division: 1, primaryColor: '#1e40af', secondaryColor: '#dc2626', prestige: 76, valuation: 14_500_000, cash: 5_500_000, stadiumLevel: 3, trainingLevel: 4, youthLevel: 3 },
  { id: 'clb_flu', name: 'Fluminense', shortName: 'FLU', city: 'Rio de Janeiro', division: 1, primaryColor: '#991b1b', secondaryColor: '#15803d', prestige: 79, valuation: 17_000_000, cash: 5_400_000, stadiumLevel: 4, trainingLevel: 3, youthLevel: 5 },

  // ========== SÉRIE B (12 clubes reais) ==========
  { id: 'clb_san', name: 'Santos', shortName: 'SAN', city: 'Santos', division: 2, primaryColor: '#f8fafc', secondaryColor: '#0f172a', prestige: 76, valuation: 12_500_000, cash: 4_500_000, stadiumLevel: 3, trainingLevel: 3, youthLevel: 5 },
  { id: 'clb_vas', name: 'Vasco da Gama', shortName: 'VAS', city: 'Rio de Janeiro', division: 2, primaryColor: '#0f172a', secondaryColor: '#f8fafc', prestige: 75, valuation: 11_500_000, cash: 3_800_000, stadiumLevel: 3, trainingLevel: 3, youthLevel: 4 },
  { id: 'clb_cap', name: 'Athletico-PR', shortName: 'CAP', city: 'Curitiba', division: 2, primaryColor: '#b91c1c', secondaryColor: '#111827', prestige: 74, valuation: 10_800_000, cash: 4_200_000, stadiumLevel: 4, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_rbb', name: 'RB Bragantino', shortName: 'RBB', city: 'Bragança Paulista', division: 2, primaryColor: '#f8fafc', secondaryColor: '#dc2626', prestige: 71, valuation: 9_800_000, cash: 4_500_000, stadiumLevel: 3, trainingLevel: 4, youthLevel: 4 },
  { id: 'clb_spo', name: 'Sport Recife', shortName: 'SPT', city: 'Recife', division: 2, primaryColor: '#b91c1c', secondaryColor: '#facc15', prestige: 68, valuation: 7_200_000, cash: 2_600_000, stadiumLevel: 3, trainingLevel: 3, youthLevel: 3 },
  { id: 'clb_cea', name: 'Ceará', shortName: 'CEA', city: 'Fortaleza', division: 2, primaryColor: '#111827', secondaryColor: '#f8fafc', prestige: 67, valuation: 6_800_000, cash: 2_400_000, stadiumLevel: 3, trainingLevel: 3, youthLevel: 3 },
  { id: 'clb_vit', name: 'Vitória', shortName: 'VIT', city: 'Salvador', division: 2, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 67, valuation: 6_500_000, cash: 2_300_000, stadiumLevel: 3, trainingLevel: 2, youthLevel: 3 },
  { id: 'clb_cfc', name: 'Coritiba', shortName: 'CFC', city: 'Curitiba', division: 2, primaryColor: '#166534', secondaryColor: '#f8fafc', prestige: 66, valuation: 6_400_000, cash: 2_200_000, stadiumLevel: 3, trainingLevel: 3, youthLevel: 3 },
  { id: 'clb_goi', name: 'Goiás', shortName: 'GOI', city: 'Goiânia', division: 2, primaryColor: '#047857', secondaryColor: '#ecfdf5', prestige: 65, valuation: 5_800_000, cash: 1_900_000, stadiumLevel: 2, trainingLevel: 3, youthLevel: 3 },
  { id: 'clb_juv', name: 'Juventude', shortName: 'JUV', city: 'Caxias do Sul', division: 2, primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 64, valuation: 5_200_000, cash: 1_800_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 3 },
  { id: 'clb_cri', name: 'Criciúma', shortName: 'CRI', city: 'Criciúma', division: 2, primaryColor: '#eab308', secondaryColor: '#111827', prestige: 63, valuation: 4_800_000, cash: 1_650_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_ame', name: 'América-MG', shortName: 'AMG', city: 'Belo Horizonte', division: 2, primaryColor: '#15803d', secondaryColor: '#111827', prestige: 64, valuation: 5_400_000, cash: 1_850_000, stadiumLevel: 2, trainingLevel: 3, youthLevel: 3 },

  // ========== SÉRIE C (12 clubes reais) ==========
  { id: 'clb_rem', name: 'Remo', shortName: 'REM', city: 'Belém', division: 3, primaryColor: '#1e3a8a', secondaryColor: '#f8fafc', prestige: 59, valuation: 3_600_000, cash: 1_150_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_pay', name: 'Paysandu', shortName: 'PAY', city: 'Belém', division: 3, primaryColor: '#0284c7', secondaryColor: '#ffffff', prestige: 59, valuation: 3_500_000, cash: 1_100_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_nau', name: 'Náutico', shortName: 'NAU', city: 'Recife', division: 3, primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 58, valuation: 3_200_000, cash: 1_050_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_gua', name: 'Guarani', shortName: 'GUA', city: 'Campinas', division: 3, primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 58, valuation: 3_100_000, cash: 1_000_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_pon', name: 'Ponte Preta', shortName: 'PON', city: 'Campinas', division: 3, primaryColor: '#111827', secondaryColor: '#f8fafc', prestige: 58, valuation: 3_100_000, cash: 1_000_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_ava', name: 'Avaí', shortName: 'AVA', city: 'Florianópolis', division: 3, primaryColor: '#2563eb', secondaryColor: '#ffffff', prestige: 57, valuation: 2_900_000, cash: 950_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_cha', name: 'Chapecoense', shortName: 'CHA', city: 'Chapecó', division: 3, primaryColor: '#16a34a', secondaryColor: '#ffffff', prestige: 57, valuation: 2_800_000, cash: 900_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_vil', name: 'Vila Nova', shortName: 'VIL', city: 'Goiânia', division: 3, primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 56, valuation: 2_700_000, cash: 880_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_ope', name: 'Operário-PR', shortName: 'OPE', city: 'Ponta Grossa', division: 3, primaryColor: '#18181b', secondaryColor: '#f8fafc', prestige: 55, valuation: 2_500_000, cash: 820_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 1 },
  { id: 'clb_bsp', name: 'Botafogo-SP', shortName: 'BSP', city: 'Ribeirão Preto', division: 3, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 54, valuation: 2_400_000, cash: 800_000, stadiumLevel: 2, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_fig', name: 'Figueirense', shortName: 'FIG', city: 'Florianópolis', division: 3, primaryColor: '#111827', secondaryColor: '#ffffff', prestige: 54, valuation: 2_300_000, cash: 760_000, stadiumLevel: 2, trainingLevel: 1, youthLevel: 2 },
  { id: 'clb_abc', name: 'ABC', shortName: 'ABC', city: 'Natal', division: 3, primaryColor: '#0f172a', secondaryColor: '#f8fafc', prestige: 53, valuation: 2_200_000, cash: 720_000, stadiumLevel: 2, trainingLevel: 1, youthLevel: 1 },

  // ========== SÉRIE D (12 clubes reais — super acessíveis para comprar!) ==========
  { id: 'clb_sta', name: 'Santa Cruz', shortName: 'STA', city: 'Recife', division: 4, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 55, valuation: 1_900_000, cash: 650_000, stadiumLevel: 2, trainingLevel: 1, youthLevel: 2 },
  { id: 'clb_par', name: 'Paraná Clube', shortName: 'PRC', city: 'Curitiba', division: 4, primaryColor: '#1d4ed8', secondaryColor: '#dc2626', prestige: 52, valuation: 1_650_000, cash: 580_000, stadiumLevel: 2, trainingLevel: 1, youthLevel: 2 },
  { id: 'clb_por', name: 'Portuguesa', shortName: 'LUS', city: 'São Paulo', division: 4, primaryColor: '#dc2626', secondaryColor: '#15803d', prestige: 52, valuation: 1_600_000, cash: 550_000, stadiumLevel: 2, trainingLevel: 1, youthLevel: 2 },
  { id: 'clb_arn', name: 'América-RN', shortName: 'ARN', city: 'Natal', division: 4, primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 50, valuation: 1_450_000, cash: 500_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_joi', name: 'Joinville', shortName: 'JEC', city: 'Joinville', division: 4, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 49, valuation: 1_350_000, cash: 470_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_fer', name: 'Ferroviária', shortName: 'AFE', city: 'Araraquara', division: 4, primaryColor: '#7f1d1d', secondaryColor: '#ffffff', prestige: 49, valuation: 1_300_000, cash: 460_000, stadiumLevel: 1, trainingLevel: 2, youthLevel: 2 },
  { id: 'clb_bra', name: 'Brasiliense', shortName: 'BRA', city: 'Brasília', division: 4, primaryColor: '#eab308', secondaryColor: '#111827', prestige: 48, valuation: 1_250_000, cash: 440_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_tre', name: 'Treze-PB', shortName: 'TRE', city: 'Campina Grande', division: 4, primaryColor: '#111827', secondaryColor: '#ffffff', prestige: 47, valuation: 1_150_000, cash: 410_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_cam2', name: 'Campinense', shortName: 'CMP', city: 'Campina Grande', division: 4, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 46, valuation: 1_100_000, cash: 390_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_asa', name: 'ASA de Arapiraca', shortName: 'ASA', city: 'Arapiraca', division: 4, primaryColor: '#111827', secondaryColor: '#f8fafc', prestige: 46, valuation: 1_050_000, cash: 370_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_mot', name: 'Moto Club', shortName: 'MOT', city: 'São Luís', division: 4, primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 45, valuation: 980_000, cash: 350_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
  { id: 'clb_ser', name: 'Sergipe', shortName: 'SER', city: 'Aracaju', division: 4, primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 44, valuation: 900_000, cash: 320_000, stadiumLevel: 1, trainingLevel: 1, youthLevel: 1 },
];

// ===== REAL ICONIC PLAYERS SEEDED FROM CATALOG (230+ REAL PLAYERS ACROSS ALL CLUBS!) =====
const REAL_PLAYERS = REAL_PLAYERS_CATALOG;

export function createPresidentInvites(): PresidentInvite[] {
  return [
    // GIGANTES MUNDIAIS (10 PERGUNTAS RÍGIDAS — NOTA MÍN. 80!)
    {
      id: 'inv_rma',
      clubId: 'eur_rma',
      clubName: 'Real Madrid',
      isEurope: true,
      tier: 'gigante_mundial',
      weeklySalary: 175_000,
      transferBudget: 230_000_000,
      minReputation: 88,
      minDealsClosed: 16,
      campaignCost: 1_200_000,
      targetDescription: 'Sabatina Rígida (10 perguntas • Mín. 80) • Rep 88+ e 16+ negócios',
    },
    {
      id: 'inv_mci',
      clubId: 'eur_mci',
      clubName: 'Manchester City',
      isEurope: true,
      tier: 'gigante_mundial',
      weeklySalary: 155_000,
      transferBudget: 210_000_000,
      minReputation: 84,
      minDealsClosed: 14,
      campaignCost: 950_000,
      targetDescription: 'Sabatina Rígida (10 perguntas • Mín. 80) • Rep 84+ e 14+ negócios',
    },
    {
      id: 'inv_bar',
      clubId: 'eur_bar',
      clubName: 'Barcelona',
      isEurope: true,
      tier: 'gigante_mundial',
      weeklySalary: 150_000,
      transferBudget: 185_000_000,
      minReputation: 84,
      minDealsClosed: 14,
      campaignCost: 920_000,
      targetDescription: 'Sabatina Rígida (10 perguntas • Mín. 80) • Rep 84+ e 14+ negócios',
    },
    {
      id: 'inv_psg',
      clubId: 'eur_psg',
      clubName: 'Paris Saint-Germain',
      isEurope: true,
      tier: 'gigante_mundial',
      weeklySalary: 145_000,
      transferBudget: 215_000_000,
      minReputation: 80,
      minDealsClosed: 12,
      campaignCost: 820_000,
      targetDescription: 'Sabatina Rígida (10 perguntas • Mín. 80) • Rep 80+ e 12+ negócios',
    },
    // GRANDES DA SÉRIE A (7 PERGUNTAS MÉDIAS-DIFÍCEIS — NOTA MÍN. 70!)
    {
      id: 'inv_fla',
      clubId: 'clb_fla',
      clubName: 'Flamengo',
      isEurope: false,
      tier: 'serie_a',
      weeklySalary: 90_000,
      transferBudget: 28_000_000,
      minReputation: 70,
      minDealsClosed: 9,
      campaignCost: 420_000,
      targetDescription: 'Entrevista Forte (7 perguntas • Mín. 70) • Rep 70+ e 9+ negócios',
    },
    {
      id: 'inv_pal',
      clubId: 'clb_pal',
      clubName: 'Palmeiras',
      isEurope: false,
      tier: 'serie_a',
      weeklySalary: 90_000,
      transferBudget: 28_000_000,
      minReputation: 70,
      minDealsClosed: 9,
      campaignCost: 420_000,
      targetDescription: 'Entrevista Forte (7 perguntas • Mín. 70) • Rep 70+ e 9+ negócios',
    },
    {
      id: 'inv_flu',
      clubId: 'clb_flu',
      clubName: 'Fluminense',
      isEurope: false,
      tier: 'serie_a',
      weeklySalary: 72_000,
      transferBudget: 18_000_000,
      minReputation: 64,
      minDealsClosed: 7,
      campaignCost: 310_000,
      targetDescription: 'Entrevista Forte (7 perguntas • Mín. 70) • Rep 64+ e 7+ negócios',
    },
    // MÉDIOS — SÉRIE B & C (5 PERGUNTAS MEDIANAS — NOTA MÍN. 60!)
    {
      id: 'inv_spo',
      clubId: 'clb_spo',
      clubName: 'Sport Recife',
      isEurope: false,
      tier: 'serie_bc',
      weeklySalary: 42_000,
      transferBudget: 5_500_000,
      minReputation: 46,
      minDealsClosed: 5,
      campaignCost: 140_000,
      targetDescription: 'Entrevista Mediana (5 perguntas • Mín. 60) • Rep 46+ e 5+ negócios',
    },
    {
      id: 'inv_rem',
      clubId: 'clb_rem',
      clubName: 'Remo',
      isEurope: false,
      tier: 'serie_bc',
      weeklySalary: 24_000,
      transferBudget: 2_600_000,
      minReputation: 34,
      minDealsClosed: 3,
      campaignCost: 65_000,
      targetDescription: 'Entrevista Mediana (5 perguntas • Mín. 60) • Rep 34+ e 3+ negócios',
    },
    // SÉRIE D (3 PERGUNTAS ACESSÍVEIS — NOTA MÍN. 50!)
    {
      id: 'inv_sta',
      clubId: 'clb_sta',
      clubName: 'Santa Cruz',
      isEurope: false,
      tier: 'serie_d',
      weeklySalary: 14_000,
      transferBudget: 1_200_000,
      minReputation: 24,
      minDealsClosed: 2,
      campaignCost: 35_000,
      targetDescription: 'Conversa Direta (3 perguntas • Mín. 50) • Rep 24+ e 2+ negócios',
    },
    {
      id: 'inv_mot',
      clubId: 'clb_mot',
      clubName: 'Moto Club',
      isEurope: false,
      tier: 'serie_d',
      weeklySalary: 11_000,
      transferBudget: 750_000,
      minReputation: 20,
      minDealsClosed: 1,
      campaignCost: 25_000,
      targetDescription: 'Conversa Direta (3 perguntas • Mín. 50) • Rep 20+ e 1+ negócio',
    },
  ];
}

export function generateRoundRobinSchedule(clubIds: string[]): [string, string][][] {
  const teams = [...clubIds];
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
      ? Math.round(65 + (club.prestige - 65) * 0.5)
      : club.division === 2
        ? Math.round(59 + (club.prestige - 52) * 0.42)
        : club.division === 3
          ? Math.round(54 + (club.prestige - 45) * 0.35)
          : Math.round(50 + (club.prestige - 40) * 0.35);

  const ovr = clamp(baseOvr + randInt(-4, 5) + ovrBonus, 48, 86);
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
    alcoholStatus: 'none',
    monthlySponsor: 0,
    scoutLevel: 0,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: age > 20 ? randInt(0, (age - 19) * (position === 'ATA' ? 10 : position === 'MEI' ? 4 : 1)) : 0,
    careerMatches: age > 18 ? randInt(10, (age - 17) * 26) : randInt(0, 8),
    talkedThisWeek: false,
    offeredThisWeek: false,
  };
}

export function createYouthProspect(clubId: string | null, minOvr = 54, maxOvr = 66): Player {
  const positions: Position[] = ['GOL', 'ZAG', 'LAT', 'MEI', 'MEI', 'ATA', 'ATA'];
  const position = pick(positions);
  const age = randInt(17, 20);
  const ovr = randInt(minOvr, maxOvr);
  const isWonderkid = Math.random() < 0.25;
  const pot = clamp(ovr + (isWonderkid ? randInt(16, 26) : randInt(8, 17)), ovr + 4, 93);
  const marketValue = calculatePlayerValue(ovr, pot, age);
  const monthlyWage = calculateMonthlyWage(ovr, 3);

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
    alcoholStatus: 'none',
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
  const realYoung = candidates.filter((p) => p.isRealPlayer && p.age <= 23);
  const youths = candidates.filter((p) => p.age <= 21 && !p.isRealPlayer);
  const primes = candidates.filter((p) => p.age > 21);

  const selected: Player[] = [];
  const shuffledReal = [...realYoung].sort(() => Math.random() - 0.5);
  const shuffledYouth = [...youths].sort(() => Math.random() - 0.5);
  const shuffledPrimes = [...primes].sort(() => Math.random() - 0.5);

  selected.push(...shuffledReal.slice(0, 2));
  selected.push(...shuffledYouth.slice(0, Math.max(0, Math.ceil(count * 0.65) - selected.length)));
  selected.push(...shuffledPrimes.slice(0, count - selected.length));
  return selected.map((p) => p.id);
}

export function createCoachMarket(): Coach[] {
  return [
    generateCoach(60, 67),
    generateCoach(68, 75),
    generateCoach(76, 82),
    generateCoach(83, 89),
  ];
}

export function buildClubFromSeed(seed: ClubSeed): Club {
  const boardGoal: Club['boardGoal'] =
    seed.division === 1
      ? seed.prestige >= 84
        ? 'Título'
        : seed.prestige >= 77
          ? 'G4 / Acesso'
          : 'Meio de Tabela'
      : seed.prestige >= 66 || (seed.division >= 3 && seed.prestige >= 54)
        ? 'G4 / Acesso'
        : seed.prestige >= 49
          ? 'Meio de Tabela'
          : 'Permanência';

  const coach =
    seed.division === 1
      ? generateCoach(73, Math.min(89, seed.prestige - 2))
      : seed.division === 2
        ? generateCoach(64, 76)
        : seed.division === 3
          ? generateCoach(58, 69)
          : generateCoach(54, 64);

  const sponsorMult = seed.division === 1 ? 58 : seed.division === 2 ? 26 : seed.division === 3 ? 14 : 9;

  // V13 Realistic Club Valuation Scaling (anti-Season-1 buyout — buying a club takes real multi-season strategy!)
  const realisticValuation = Math.round((seed.valuation * 2.55) / 50_000) * 50_000;

  return {
    ...seed,
    valuation: realisticValuation,
    sharesOwned: 0,
    coach,
    fanSatisfaction: randInt(64, 82),
    boardGoal,
    weeklySponsor: Math.round((seed.prestige * seed.prestige * sponsorMult) / 1_000) * 1_000,
    weeklyPromoIncome: 0,
    ticketPromoBoostWeeks: 0,
    ticketPrice: getIdealTicketPrice(seed.division),
    parkingLevel: 1,
    medicalLevel: 1,
    storeLevel: 1,
    sponsorDeals: [],
    pitchOps: {
      grassQuality: seed.division === 1 ? 82 : seed.division === 2 ? 74 : 66,
      irrigationLevel: seed.division === 1 ? 3 : seed.division === 2 ? 2 : 1,
      drainageLevel: seed.division === 1 ? 3 : seed.division === 2 ? 2 : 1,
      lightingLevel: seed.division === 1 ? 3 : seed.division === 2 ? 2 : 1,
      pitchStyle: 'padrao',
      maintainedThisWeek: false,
    },
    deptStaff: [],
    president: null,
    table: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 },
    lastResults: [],
  };
}

export function createRealPlayersList(clubs: Club[], europeClubs: EuropeClub[]): Player[] {
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const euroMap = new Map(europeClubs.map((c) => [c.id, c]));

  // Deduplicate exact names and same-club overlapping short/full names (e.g. "Martinelli" vs "Matheus Martinelli")
  const seenKeys = new Set<string>();
  const seenClubTokens = new Map<string, { pos: Position; tokens: string[] }[]>();
  const uniqueSeeds = REAL_PLAYERS.filter((rp) => {
    const norm = rp.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s*\([^)]*\)/g, '')
      .trim();
    const key = `${rp.clubId}::${norm}`;
    if (seenKeys.has(key)) return false;

    const tokens = norm.split(/\s+/).filter((t) => t.length >= 4);
    const clubExisting = seenClubTokens.get(rp.clubId) ?? [];
    const overlapsExisting = clubExisting.some(
      (ex) =>
        ex.pos === rp.position &&
        tokens.some((t) => ex.tokens.includes(t)) &&
        (tokens.length === 1 || ex.tokens.length === 1)
    );
    if (overlapsExisting) return false;

    seenKeys.add(key);
    clubExisting.push({ pos: rp.position, tokens });
    seenClubTokens.set(rp.clubId, clubExisting);
    return true;
  });

  return uniqueSeeds.map((rp) => {
    const domClub = clubMap.get(rp.clubId);
    const eurClub = euroMap.get(rp.clubId);
    const val = calculatePlayerValue(rp.ovr, rp.pot, rp.age);
    const wage = eurClub
      ? Math.max(450_000, Math.round((val * 0.025) / 10_000) * 10_000)
      : calculateMonthlyWage(rp.ovr, domClub?.division ?? 1);

    return {
      id: uid('rpl'),
      name: rp.name,
      age: rp.age,
      position: rp.position,
      ovr: rp.ovr,
      pot: rp.pot,
      clubId: rp.clubId,
      isInEurope: Boolean(rp.isEurope),
      isRealPlayer: true,
      monthlyWage: wage,
      marketValue: val,
      contractWeeksLeft: randInt(2, 4) * WEEKS_PER_SEASON,
      releaseClause: Math.round((val * 1.6) / 100_000) * 100_000,
      isClient: false,
      commissionPct: 10,
      loyalty: randInt(64, 84),
      morale: randInt(72, 90),
      form: randInt(68, 88),
      personality: rp.personality,
      injuredWeeks: 0,
      alcoholStatus: 'none',
      monthlySponsor: rp.ovr >= 82 ? 45_000 : 12_000,
      scoutLevel: 1, // Real players already have partial reputation known!
      seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
      careerGoals: rp.age > 20 ? randInt(15, (rp.age - 18) * (rp.position === 'ATA' ? 14 : 6)) : randInt(2, 12),
      careerMatches: rp.age > 18 ? randInt(30, (rp.age - 17) * 32) : randInt(8, 25),
      talkedThisWeek: false,
      offeredThisWeek: false,
    };
  });
}

export function createNewGame(agentName = 'Gean Silva', agencyName = 'Império Sports'): GameState {
  const clubs: Club[] = CLUB_SEEDS.map(buildClubFromSeed);
  const europeClubs = createEuropeClubs();

  const squadPositions: Position[] = [
    'GOL', 'GOL',
    'ZAG', 'ZAG', 'ZAG',
    'LAT', 'LAT',
    'MEI', 'MEI', 'MEI',
    'ATA', 'ATA', 'ATA',
  ];

  const players: Player[] = [...createRealPlayersList(clubs, europeClubs)];

  for (const club of clubs) {
    const existingCount = players.filter((p) => p.clubId === club.id).length;
    squadPositions.slice(existingCount).forEach((pos, idx) => {
      const isYoung = idx === 5 || idx === 9;
      players.push(createPlayerForClub(club, pos, isYoung ? [17, 21] : [22, 32], idx === 8 ? 2 : 0));
    });
  }

  for (let i = 0; i < 16; i++) {
    players.push(createYouthProspect(null, 54, 68));
  }

  // V13 Humble Realistic Start: 2 Série C/D prospects (no instant R$ 800k flip in Season 1!)
  const client1: Player = {
    id: uid('ply'),
    name: 'Cauã "Raio" Mendes',
    age: 18,
    position: 'ATA',
    ovr: 61,
    pot: 82,
    clubId: 'clb_mot',
    monthlyWage: 12_000,
    marketValue: calculatePlayerValue(61, 82, 18),
    contractWeeksLeft: 48,
    releaseClause: 950_000,
    isClient: true,
    commissionPct: 7,
    loyalty: 78,
    morale: 80,
    form: 74,
    personality: 'Ambicioso',
    injuredWeeks: 0,
    alcoholStatus: 'none',
    monthlySponsor: 2_500,
    scoutLevel: 2,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: 5,
    careerMatches: 18,
    talkedThisWeek: false,
    offeredThisWeek: false,
  };

  const client2: Player = {
    id: uid('ply'),
    name: 'Matheus Braga',
    age: 22,
    position: 'MEI',
    ovr: 65,
    pot: 75,
    clubId: 'clb_rem',
    monthlyWage: 22_000,
    marketValue: calculatePlayerValue(65, 75, 22),
    contractWeeksLeft: 32,
    releaseClause: 1_250_000,
    isClient: true,
    commissionPct: 7,
    loyalty: 72,
    morale: 75,
    form: 72,
    personality: 'Profissional',
    injuredWeeks: 0,
    alcoholStatus: 'none',
    monthlySponsor: 4_000,
    scoutLevel: 2,
    seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
    careerGoals: 14,
    careerMatches: 64,
    talkedThisWeek: false,
    offeredThisWeek: false,
  };

  players.push(client1, client2);

  const rivalAgencies = createRivalAgencies();
  const playersWithAgencies = assignRivalAgenciesToPlayers(players, rivalAgencies);

  const serieAIds = clubs.filter((c) => c.division === 1).map((c) => c.id);
  const serieBIds = clubs.filter((c) => c.division === 2).map((c) => c.id);
  const serieCIds = clubs.filter((c) => c.division === 3).map((c) => c.id);
  const serieDIds = clubs.filter((c) => c.division === 4).map((c) => c.id);

  const intlCups = createSeasonInternationalTournaments(2026, clubs, europeClubs);

  const initialState: GameState = {
    version: 14,
    started: true,
    season: 2026,
    week: 1,
    agent: {
      name: agentName.trim() || 'Empresário',
      agencyName: agencyName.trim() || 'Império Sports',
      age: 26,
      cash: 60_000, // V13 Início realista e difícil — construa seu império temporada a temporada!
      reputation: 12,
      officeLevel: 1,
      agencyResigned: false,
      corruptionRisk: 0,
      staff: [],
      children: [],
      vices: {
        drinkCount: 0,
        smokeCount: 0,
        alcoholRisk: 0,
        smokingRisk: 0,
        alcoholAddicted: false,
        smokingAddicted: false,
        health: 95,
        stress: 15,
      },
      generation: 1,
      skills: {
        negotiation: 1,
        scouting: 1,
        influence: 1,
        management: 1,
      },
      xp: 0,
      level: 1,
      skillPoints: 1,
      totalCommissions: 0,
      dealsClosed: 0,
      clientsLost: 0,
      trophiesAsOwner: 0,
      divorces: 0,
      milestones: [
        {
          season: 2026,
          week: 1,
          text: `Aos 26 anos, fundou a ${agencyName.trim() || 'Império Sports'} com R$ 60 mil no bolso e 2 promessas da base.`,
        },
      ],
    },
    clubs,
    europeClubs,
    copaDoBrasil: createCopaDoBrasil(2026, clubs),
    players: playersWithAgencies,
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
        headline: `${agencyName.trim() || 'Império Sports'} entra no futebol brasileiro e europeu!`,
        body: `${agentName.trim() || 'Empresário'} estreia no mercado com Flamengo, Palmeiras, Santos, Santa Cruz, Manchester City, Real Madrid e grandes craques reais em disputa!`,
      },
      {
        id: uid('news'),
        season: 2026,
        week: 1,
        category: 'mercado',
        headline: 'Séries A, B, C, D e Copa do Brasil prontas para 2026!',
        body: 'Janela de Verão aberta! Você já pode agenciar joias, apostar nos jogos, investir em bens ou mirar a presidência de um gigante!',
      },
    ],
    financeLogs: [
      {
        id: uid('fin'),
        season: 2026,
        week: 1,
        label: 'Capital inicial da agência',
        amount: 60_000,
        scope: 'agency',
      },
    ],
    recentMatches: [],
    scheduleA: generateRoundRobinSchedule(serieAIds),
    scheduleB: generateRoundRobinSchedule(serieBIds),
    scheduleC: generateRoundRobinSchedule(serieCIds),
    scheduleD: generateRoundRobinSchedule(serieDIds),
    scoutPoolIds: buildScoutPool(players, 8),
    scoutsRemaining: OFFICE_CONFIG[1].scoutsPerWeek,
    ownedClubId: null,
    ownedClubIds: [],
    executivePresidency: null,
    presidentInvites: createPresidentInvites(),
    clubEventUsedThisWeek: false,
    seasonSummary: null,
    coachMarket: createCoachMarket(),
    presidentMarket: createClubPresidentMarket(2026),
    loans: [],
    assets: [],
    haras: createInitialHaras(),
    horses: [],
    horseMarket: generateHorseMarket(5),
    partner: null,
    datingPool: generateDatingPool(),
    agencySponsors: [],
    sponsorOffers: [],
    activeBets: [],
    horseBetDoneThisWeek: false,
    partyHostedThisWeek: false,
    blockedNegotiations: {},
    clubSponsorships: [],
    clubStaffBonuses: {},
    rivalAgencies,
    activeCampaign: null,
    failedElections: {},
    bettingCompany: {
      owned: false,
      name: '',
      level: 0,
      weeklyProfit: 0,
      sponsoredPlayerIds: [],
    },
    agencyHistory: [
      {
        generation: 1,
        ownerName: agentName.trim() || 'Empresário',
        startSeason: 2026,
        ageStart: 26,
        outcome: 'Fundador atual no comando',
        dealsClosed: 0,
        trophies: 0,
      },
    ],
    lotteryPlayedThisWeek: false,
    lastPurchasedClubId: null,
    bankrupt: false,
    usedEventTemplatesThisSeason: [],
    clubBuyoutCooldowns: {},
    lastBuyoutVoteResult: null,
    sideBusinesses: [],
    racingTeam: createInitialRacingTeam(),
    f1BetDoneThisWeek: false,
    nationalTeamPresidency: null,
    nationalTeamElectionCooldowns: {},
    activePlayerChat: null,
    europeRecentMatches: [],
    clubSponsorOffers: [],
    activeF1Race: null,
    randomTrainingDoneThisWeek: false,
    pfBribedThisWeek: false,
    giftedPlayerIdsThisWeek: [],
    executiveAdvisorId: 'adv_marcos',
    seasonMatches: [],
    recentEventHistory: [],
    libertadores: intlCups.libertadores,
    sulAmericana: intlCups.sulAmericana,
    championsLeague: intlCups.championsLeague,
    clubWorldCup: null,
    superClubWorldCup: null,
    nationalTeamCup: intlCups.nationalTeamCup,
    superWorldCupQualifiedClubs: [],
    activePresidentTalk: null,
    activeChildChat: null,
    lastSavedAt: Date.now(),
  };

  initialState.sponsorOffers = generateAgencySponsorOffers(initialState);
  return initialState;
}
