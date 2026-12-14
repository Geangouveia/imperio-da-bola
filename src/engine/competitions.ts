import {
  Club,
  CopaDoBrasilState,
  CupMatch,
  EuropeClub,
  EuropeLeagueId,
  EuropeMatchRecord,
  GameState,
  Offer,
  Player,
} from './types';
import { clamp, getClubSquadOvr, uid } from './format';
import { pick, randInt } from './worldGen';

export const EUROPE_LEAGUE_NAMES: Record<EuropeLeagueId, { name: string; flag: string }> = {
  ENG: { name: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  ESP: { name: 'La Liga', flag: '🇪🇸' },
  GER: { name: 'Bundesliga', flag: '🇩🇪' },
  ITA: { name: 'Serie A Itália', flag: '🇮🇹' },
  FRA: { name: 'Ligue 1', flag: '🇫🇷' },
  POR: { name: 'Liga Portugal', flag: '🇵🇹' },
  ARG: { name: 'Liga Argentina', flag: '🇦🇷' },
  SAU: { name: 'Saudi Pro League', flag: '🇸🇦' },
  USA: { name: 'MLS (EUA)', flag: '🇺🇸' },
  EUR: { name: 'Holanda & Europa', flag: '🇪🇺' },
};

const EUROPE_SEEDS: Omit<EuropeClub, 'table'>[] = [
  // Inglaterra — Premier League (10 clubes reais)
  { id: 'eur_mci', name: 'Manchester City', shortName: 'MCI', country: 'Inglaterra', league: 'ENG', primaryColor: '#38bdf8', secondaryColor: '#f8fafc', prestige: 96, budget: 210_000_000 },
  { id: 'eur_liv', name: 'Liverpool', shortName: 'LIV', country: 'Inglaterra', league: 'ENG', primaryColor: '#dc2626', secondaryColor: '#f8fafc', prestige: 95, budget: 170_000_000 },
  { id: 'eur_ars', name: 'Arsenal', shortName: 'ARS', country: 'Inglaterra', league: 'ENG', primaryColor: '#ef4444', secondaryColor: '#ffffff', prestige: 93, budget: 160_000_000 },
  { id: 'eur_che', name: 'Chelsea', shortName: 'CHE', country: 'Inglaterra', league: 'ENG', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 90, budget: 185_000_000 },
  { id: 'eur_mun', name: 'Manchester United', shortName: 'MUN', country: 'Inglaterra', league: 'ENG', primaryColor: '#b91c1c', secondaryColor: '#111827', prestige: 89, budget: 165_000_000 },
  { id: 'eur_tot', name: 'Tottenham', shortName: 'TOT', country: 'Inglaterra', league: 'ENG', primaryColor: '#f8fafc', secondaryColor: '#1e293b', prestige: 86, budget: 135_000_000 },
  { id: 'eur_new', name: 'Newcastle', shortName: 'NEW', country: 'Inglaterra', league: 'ENG', primaryColor: '#18181b', secondaryColor: '#f8fafc', prestige: 85, budget: 145_000_000 },
  { id: 'eur_avl', name: 'Aston Villa', shortName: 'AVL', country: 'Inglaterra', league: 'ENG', primaryColor: '#7f1d1d', secondaryColor: '#38bdf8', prestige: 84, budget: 110_000_000 },
  { id: 'eur_whu', name: 'West Ham', shortName: 'WHU', country: 'Inglaterra', league: 'ENG', primaryColor: '#881337', secondaryColor: '#38bdf8', prestige: 81, budget: 92_000_000 },
  { id: 'eur_bha', name: 'Brighton', shortName: 'BHA', country: 'Inglaterra', league: 'ENG', primaryColor: '#0284c7', secondaryColor: '#ffffff', prestige: 80, budget: 85_000_000 },

  // Espanha — La Liga (10 clubes reais)
  { id: 'eur_rma', name: 'Real Madrid', shortName: 'RMA', country: 'Espanha', league: 'ESP', primaryColor: '#f8fafc', secondaryColor: '#eab308', prestige: 98, budget: 230_000_000 },
  { id: 'eur_bar', name: 'Barcelona', shortName: 'BAR', country: 'Espanha', league: 'ESP', primaryColor: '#1e3a8a', secondaryColor: '#b91c1c', prestige: 95, budget: 175_000_000 },
  { id: 'eur_atm', name: 'Atlético de Madrid', shortName: 'ATM', country: 'Espanha', league: 'ESP', primaryColor: '#dc2626', secondaryColor: '#1d4ed8', prestige: 90, budget: 130_000_000 },
  { id: 'eur_ath', name: 'Athletic Bilbao', shortName: 'ATH', country: 'Espanha', league: 'ESP', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 85, budget: 82_000_000 },
  { id: 'eur_rso', name: 'Real Sociedad', shortName: 'RSO', country: 'Espanha', league: 'ESP', primaryColor: '#2563eb', secondaryColor: '#ffffff', prestige: 84, budget: 78_000_000 },
  { id: 'eur_vil', name: 'Villarreal', shortName: 'VIL', country: 'Espanha', league: 'ESP', primaryColor: '#facc15', secondaryColor: '#1e3a8a', prestige: 84, budget: 76_000_000 },
  { id: 'eur_sev', name: 'Sevilla', shortName: 'SEV', country: 'Espanha', league: 'ESP', primaryColor: '#ffffff', secondaryColor: '#dc2626', prestige: 83, budget: 74_000_000 },
  { id: 'eur_bet', name: 'Real Betis', shortName: 'BET', country: 'Espanha', league: 'ESP', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 82, budget: 70_000_000 },
  { id: 'eur_val', name: 'Valencia', shortName: 'VAL', country: 'Espanha', league: 'ESP', primaryColor: '#f8fafc', secondaryColor: '#111827', prestige: 81, budget: 64_000_000 },
  { id: 'eur_gir', name: 'Girona', shortName: 'GIR', country: 'Espanha', league: 'ESP', primaryColor: '#ef4444', secondaryColor: '#ffffff', prestige: 80, budget: 62_000_000 },

  // Alemanha — Bundesliga (10 clubes reais!)
  { id: 'eur_bay', name: 'Bayern de Munique', shortName: 'BAY', country: 'Alemanha', league: 'GER', primaryColor: '#dc2626', secondaryColor: '#f8fafc', prestige: 96, budget: 185_000_000 },
  { id: 'eur_lev', name: 'Bayer Leverkusen', shortName: 'LEV', country: 'Alemanha', league: 'GER', primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 91, budget: 128_000_000 },
  { id: 'eur_dor', name: 'Borussia Dortmund', shortName: 'BVB', country: 'Alemanha', league: 'GER', primaryColor: '#eab308', secondaryColor: '#111827', prestige: 89, budget: 118_000_000 },
  { id: 'eur_rbl', name: 'RB Leipzig', shortName: 'RBL', country: 'Alemanha', league: 'GER', primaryColor: '#f8fafc', secondaryColor: '#dc2626', prestige: 87, budget: 115_000_000 },
  { id: 'eur_sge', name: 'Eintracht Frankfurt', shortName: 'SGE', country: 'Alemanha', league: 'GER', primaryColor: '#111827', secondaryColor: '#dc2626', prestige: 84, budget: 82_000_000 },
  { id: 'eur_stu', name: 'VfB Stuttgart', shortName: 'VFB', country: 'Alemanha', league: 'GER', primaryColor: '#ffffff', secondaryColor: '#dc2626', prestige: 84, budget: 78_000_000 },
  { id: 'eur_wob', name: 'VfL Wolfsburg', shortName: 'WOB', country: 'Alemanha', league: 'GER', primaryColor: '#16a34a', secondaryColor: '#ffffff', prestige: 81, budget: 72_000_000 },
  { id: 'eur_fre', name: 'SC Freiburg', shortName: 'SCF', country: 'Alemanha', league: 'GER', primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 81, budget: 64_000_000 },
  { id: 'eur_bmg', name: 'B. Mönchengladbach', shortName: 'BMG', country: 'Alemanha', league: 'GER', primaryColor: '#111827', secondaryColor: '#15803d', prestige: 80, budget: 62_000_000 },
  { id: 'eur_svw', name: 'Werder Bremen', shortName: 'SVW', country: 'Alemanha', league: 'GER', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 79, budget: 58_000_000 },

  // Itália — Campeonato Italiano / Serie A (10 clubes reais)
  { id: 'eur_int', name: 'Inter de Milão', shortName: 'INT', country: 'Itália', league: 'ITA', primaryColor: '#1d4ed8', secondaryColor: '#0f172a', prestige: 93, budget: 135_000_000 },
  { id: 'eur_mil', name: 'AC Milan', shortName: 'MIL', country: 'Itália', league: 'ITA', primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 91, budget: 120_000_000 },
  { id: 'eur_juv', name: 'Juventus', shortName: 'JUV', country: 'Itália', league: 'ITA', primaryColor: '#111827', secondaryColor: '#f8fafc', prestige: 90, budget: 125_000_000 },
  { id: 'eur_nap', name: 'Napoli', shortName: 'NAP', country: 'Itália', league: 'ITA', primaryColor: '#0284c7', secondaryColor: '#ffffff', prestige: 88, budget: 102_000_000 },
  { id: 'eur_ata', name: 'Atalanta', shortName: 'ATA', country: 'Itália', league: 'ITA', primaryColor: '#2563eb', secondaryColor: '#0f172a', prestige: 87, budget: 86_000_000 },
  { id: 'eur_rom', name: 'AS Roma', shortName: 'ROM', country: 'Itália', league: 'ITA', primaryColor: '#991b1b', secondaryColor: '#f59e0b', prestige: 85, budget: 84_000_000 },
  { id: 'eur_laz', name: 'Lazio', shortName: 'LAZ', country: 'Itália', league: 'ITA', primaryColor: '#38bdf8', secondaryColor: '#ffffff', prestige: 84, budget: 76_000_000 },
  { id: 'eur_fio', name: 'Fiorentina', shortName: 'FIO', country: 'Itália', league: 'ITA', primaryColor: '#7c3aed', secondaryColor: '#ffffff', prestige: 82, budget: 68_000_000 },
  { id: 'eur_bol', name: 'Bologna', shortName: 'BOL', country: 'Itália', league: 'ITA', primaryColor: '#991b1b', secondaryColor: '#1e3a8a', prestige: 81, budget: 62_000_000 },
  { id: 'eur_tor', name: 'Torino', shortName: 'TOR', country: 'Itália', league: 'ITA', primaryColor: '#7f1d1d', secondaryColor: '#ffffff', prestige: 79, budget: 55_000_000 },

  // França — Ligue 1 (8 clubes reais — V14!)
  { id: 'eur_psg', name: 'Paris Saint-Germain', shortName: 'PSG', country: 'França', league: 'FRA', primaryColor: '#1e3a8a', secondaryColor: '#dc2626', prestige: 94, budget: 215_000_000 },
  { id: 'eur_oma', name: 'Olympique Marseille', shortName: 'OM', country: 'França', league: 'FRA', primaryColor: '#ffffff', secondaryColor: '#0284c7', prestige: 85, budget: 92_000_000 },
  { id: 'fra_mon', name: 'AS Monaco', shortName: 'MON', country: 'França', league: 'FRA', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 86, budget: 98_000_000 },
  { id: 'fra_lyo', name: 'Olympique Lyonnais', shortName: 'OL', country: 'França', league: 'FRA', primaryColor: '#ffffff', secondaryColor: '#1d4ed8', prestige: 84, budget: 86_000_000 },
  { id: 'fra_lil', name: 'LOSC Lille', shortName: 'LIL', country: 'França', league: 'FRA', primaryColor: '#dc2626', secondaryColor: '#1e3a8a', prestige: 84, budget: 82_000_000 },
  { id: 'fra_nic', name: 'OGC Nice', shortName: 'NIC', country: 'França', league: 'FRA', primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 81, budget: 72_000_000 },
  { id: 'fra_len', name: 'RC Lens', shortName: 'LEN', country: 'França', league: 'FRA', primaryColor: '#eab308', secondaryColor: '#dc2626', prestige: 80, budget: 64_000_000 },
  { id: 'fra_ren', name: 'Stade Rennais', shortName: 'REN', country: 'França', league: 'FRA', primaryColor: '#b91c1c', secondaryColor: '#111827', prestige: 80, budget: 68_000_000 },

  // Portugal — Liga Portugal (8 clubes reais — V14!)
  { id: 'eur_ben', name: 'Benfica', shortName: 'BEN', country: 'Portugal', league: 'POR', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 87, budget: 95_000_000 },
  { id: 'eur_spo', name: 'Sporting CP', shortName: 'SCP', country: 'Portugal', league: 'POR', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 87, budget: 92_000_000 },
  { id: 'eur_por', name: 'FC Porto', shortName: 'POR', country: 'Portugal', league: 'POR', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 86, budget: 88_000_000 },
  { id: 'por_bra', name: 'SC Braga', shortName: 'BRA', country: 'Portugal', league: 'POR', primaryColor: '#dc2626', secondaryColor: '#f8fafc', prestige: 81, budget: 54_000_000 },
  { id: 'por_vit', name: 'Vitória SC', shortName: 'VSC', country: 'Portugal', league: 'POR', primaryColor: '#111827', secondaryColor: '#ffffff', prestige: 77, budget: 36_000_000 },
  { id: 'por_fam', name: 'FC Famalicão', shortName: 'FAM', country: 'Portugal', league: 'POR', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 75, budget: 28_000_000 },
  { id: 'por_boa', name: 'Boavista', shortName: 'BOA', country: 'Portugal', league: 'POR', primaryColor: '#111827', secondaryColor: '#f8fafc', prestige: 74, budget: 24_000_000 },
  { id: 'por_est', name: 'Estoril Praia', shortName: 'EST', country: 'Portugal', league: 'POR', primaryColor: '#facc15', secondaryColor: '#1e3a8a', prestige: 74, budget: 24_000_000 },

  // Argentina — Liga Profesional (8 clubes reais — V14!)
  { id: 'arg_riv', name: 'River Plate', shortName: 'RIV', country: 'Argentina', league: 'ARG', primaryColor: '#ffffff', secondaryColor: '#dc2626', prestige: 88, budget: 72_000_000 },
  { id: 'arg_boc', name: 'Boca Juniors', shortName: 'BOC', country: 'Argentina', league: 'ARG', primaryColor: '#1e3a8a', secondaryColor: '#facc15', prestige: 87, budget: 68_000_000 },
  { id: 'arg_rac', name: 'Racing Club', shortName: 'RAC', country: 'Argentina', league: 'ARG', primaryColor: '#38bdf8', secondaryColor: '#ffffff', prestige: 84, budget: 52_000_000 },
  { id: 'arg_ind', name: 'Independiente', shortName: 'IND', country: 'Argentina', league: 'ARG', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 81, budget: 38_000_000 },
  { id: 'arg_slo', name: 'San Lorenzo', shortName: 'SLO', country: 'Argentina', league: 'ARG', primaryColor: '#1e3a8a', secondaryColor: '#dc2626', prestige: 80, budget: 36_000_000 },
  { id: 'arg_est', name: 'Estudiantes LP', shortName: 'EDLP', country: 'Argentina', league: 'ARG', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 81, budget: 40_000_000 },
  { id: 'arg_vel', name: 'Vélez Sarsfield', shortName: 'VEL', country: 'Argentina', league: 'ARG', primaryColor: '#ffffff', secondaryColor: '#1d4ed8', prestige: 81, budget: 42_000_000 },
  { id: 'arg_ros', name: 'Rosario Central', shortName: 'ROS', country: 'Argentina', league: 'ARG', primaryColor: '#1d4ed8', secondaryColor: '#facc15', prestige: 79, budget: 32_000_000 },

  // Holanda, Escócia & Turquia — Outros Gigantes Europeus (8 clubes reais)
  { id: 'eur_aja', name: 'Ajax', shortName: 'AJA', country: 'Holanda', league: 'EUR', primaryColor: '#ffffff', secondaryColor: '#dc2626', prestige: 84, budget: 76_000_000 },
  { id: 'eur_psv', name: 'PSV Eindhoven', shortName: 'PSV', country: 'Holanda', league: 'EUR', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 85, budget: 80_000_000 },
  { id: 'eur_fey', name: 'Feyenoord', shortName: 'FEY', country: 'Holanda', league: 'EUR', primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 84, budget: 72_000_000 },
  { id: 'eur_az', name: 'AZ Alkmaar', shortName: 'AZ', country: 'Holanda', league: 'EUR', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 79, budget: 52_000_000 },
  { id: 'eur_gal', name: 'Galatasaray', shortName: 'GAL', country: 'Turquia', league: 'EUR', primaryColor: '#eab308', secondaryColor: '#b91c1c', prestige: 85, budget: 96_000_000 },
  { id: 'eur_fen', name: 'Fenerbahçe', shortName: 'FEN', country: 'Turquia', league: 'EUR', primaryColor: '#1e3a8a', secondaryColor: '#facc15', prestige: 84, budget: 92_000_000 },
  { id: 'eur_cel', name: 'Celtic', shortName: 'CEL', country: 'Escócia', league: 'EUR', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 82, budget: 64_000_000 },
  { id: 'eur_ran', name: 'Rangers', shortName: 'RAN', country: 'Escócia', league: 'EUR', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 80, budget: 58_000_000 },

  // Arábia Saudita — Saudi Pro League (8 clubes reais — V10!)
  { id: 'sau_nas', name: 'Al-Nassr', shortName: 'NAS', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#facc15', secondaryColor: '#1d4ed8', prestige: 88, budget: 240_000_000 },
  { id: 'sau_hil', name: 'Al-Hilal', shortName: 'HIL', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 90, budget: 260_000_000 },
  { id: 'sau_itt', name: 'Al-Ittihad', shortName: 'ITT', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#eab308', secondaryColor: '#111827', prestige: 87, budget: 220_000_000 },
  { id: 'sau_ahl', name: 'Al-Ahli Saudi', shortName: 'AHL', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 86, budget: 210_000_000 },
  { id: 'sau_qad', name: 'Al-Qadsiah', shortName: 'QAD', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#dc2626', secondaryColor: '#facc15', prestige: 82, budget: 155_000_000 },
  { id: 'sau_sha', name: 'Al-Shabab', shortName: 'SHA', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#f8fafc', secondaryColor: '#111827', prestige: 81, budget: 130_000_000 },
  { id: 'sau_ett', name: 'Al-Ettifaq', shortName: 'ETT', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#16a34a', secondaryColor: '#dc2626', prestige: 79, budget: 115_000_000 },
  { id: 'sau_taa', name: 'Al-Taawoun', shortName: 'TAA', country: 'Arábia Saudita', league: 'SAU', primaryColor: '#facc15', secondaryColor: '#111827', prestige: 78, budget: 98_000_000 },

  // Estados Unidos — Major League Soccer / MLS (8 clubes reais — V10!)
  { id: 'usa_mia', name: 'Inter Miami', shortName: 'MIA', country: 'EUA', league: 'USA', primaryColor: '#f472b6', secondaryColor: '#111827', prestige: 88, budget: 185_000_000 },
  { id: 'usa_lafc', name: 'Los Angeles FC', shortName: 'LAFC', country: 'EUA', league: 'USA', primaryColor: '#111827', secondaryColor: '#eab308', prestige: 84, budget: 125_000_000 },
  { id: 'usa_lag', name: 'LA Galaxy', shortName: 'LAG', country: 'EUA', league: 'USA', primaryColor: '#ffffff', secondaryColor: '#1e3a8a', prestige: 84, budget: 128_000_000 },
  { id: 'usa_clb', name: 'Columbus Crew', shortName: 'CLB', country: 'EUA', league: 'USA', primaryColor: '#facc15', secondaryColor: '#111827', prestige: 82, budget: 95_000_000 },
  { id: 'usa_cin', name: 'FC Cincinnati', shortName: 'CIN', country: 'EUA', league: 'USA', primaryColor: '#1d4ed8', secondaryColor: '#f97316', prestige: 82, budget: 98_000_000 },
  { id: 'usa_atl', name: 'Atlanta United', shortName: 'ATL', country: 'EUA', league: 'USA', primaryColor: '#b91c1c', secondaryColor: '#111827', prestige: 81, budget: 105_000_000 },
  { id: 'usa_sea', name: 'Seattle Sounders', shortName: 'SEA', country: 'EUA', league: 'USA', primaryColor: '#22c55e', secondaryColor: '#1d4ed8', prestige: 81, budget: 96_000_000 },
  { id: 'usa_nyc', name: 'New York City FC', shortName: 'NYC', country: 'EUA', league: 'USA', primaryColor: '#38bdf8', secondaryColor: '#1e3a8a', prestige: 80, budget: 102_000_000 },
];

export function createEuropeClubs(): EuropeClub[] {
  return EUROPE_SEEDS.map((s) => ({
    ...s,
    table: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 },
  }));
}

export function simulateEuropeWeek(
  europeClubs: EuropeClub[],
  players?: Player[]
): { europeClubs: EuropeClub[]; players: Player[]; recentMatches: EuropeMatchRecord[] } {
  const byLeague = new Map<EuropeLeagueId, EuropeClub[]>();
  for (const c of europeClubs) {
    const arr = byLeague.get(c.league) ?? [];
    arr.push(c);
    byLeague.set(c.league, arr);
  }

  const updated: EuropeClub[] = [];
  const goalsByClub = new Map<string, number>();
  const matchInfoByClub = new Map<
    string,
    { round: number; opponent: string; score: string; result: 'V' | 'E' | 'D'; isHome: boolean }
  >();
  const recentMatches: EuropeMatchRecord[] = [];

  byLeague.forEach((teams, league) => {
    const shuffled = [...teams].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i += 2) {
      const home = shuffled[i];
      const away = shuffled[i + 1];
      if (!away) {
        updated.push(home);
        continue;
      }
      const diff = home.prestige + 2 - away.prestige + (Math.random() * 10 - 5);
      const hg = clamp(Math.round(1.35 + diff * 0.08 + Math.random() * 1.4 - 0.6), 0, 5);
      const ag = clamp(Math.round(1.05 - diff * 0.08 + Math.random() * 1.3 - 0.6), 0, 5);

      goalsByClub.set(home.id, hg);
      goalsByClub.set(away.id, ag);
      matchInfoByClub.set(home.id, {
        round: home.table.played + 1,
        opponent: away.shortName,
        score: `${hg}x${ag}`,
        result: hg > ag ? 'V' : hg === ag ? 'E' : 'D',
        isHome: true,
      });
      matchInfoByClub.set(away.id, {
        round: away.table.played + 1,
        opponent: home.shortName,
        score: `${hg}x${ag}`,
        result: ag > hg ? 'V' : ag === hg ? 'E' : 'D',
        isHome: false,
      });
      recentMatches.push({
        homeId: home.id,
        awayId: away.id,
        homeGoals: hg,
        awayGoals: ag,
        league,
      });

      const apply = (c: EuropeClub, gf: number, ga: number): EuropeClub => ({
        ...c,
        table: {
          played: c.table.played + 1,
          won: c.table.won + (gf > ga ? 1 : 0),
          drawn: c.table.drawn + (gf === ga ? 1 : 0),
          lost: c.table.lost + (gf < ga ? 1 : 0),
          gf: c.table.gf + gf,
          ga: c.table.ga + ga,
          points: c.table.points + (gf > ga ? 3 : gf === ga ? 1 : 0),
        },
      });
      updated.push(apply(home, hg, ag), apply(away, ag, hg));
    }
  });

  if (!players) {
    return { europeClubs: updated, players: [], recentMatches };
  }

  // Distribute real European goals, assists & match ratings so every European league has authentic Top Scorers!
  const goalAlloc = new Map<string, number>();
  const assistAlloc = new Map<string, number>();

  goalsByClub.forEach((goals, clubId) => {
    if (goals <= 0) return;
    const squad = players.filter((p) => p.clubId === clubId && !p.retired && p.injuredWeeks === 0);
    if (squad.length === 0) return;

    const scorers = squad.filter((p) => p.position !== 'GOL');
    const pool = scorers.length > 0 ? scorers : squad;

    for (let g = 0; g < goals; g++) {
      // Weighted towards ATA, then MEI, weighted by OVR
      const weights = pool.map((p) => {
        const posW = p.position === 'ATA' ? 5.5 : p.position === 'MEI' ? 2.6 : 0.7;
        return posW * Math.pow(Math.max(1, p.ovr - 65), 1.35);
      });
      const totalW = weights.reduce((s, w) => s + w, 0);
      let roll = Math.random() * totalW;
      let chosen = pool[0];
      for (let idx = 0; idx < pool.length; idx++) {
        roll -= weights[idx];
        if (roll <= 0) {
          chosen = pool[idx];
          break;
        }
      }
      goalAlloc.set(chosen.id, (goalAlloc.get(chosen.id) ?? 0) + 1);

      if (pool.length > 1 && Math.random() < 0.72) {
        const others = pool.filter((p) => p.id !== chosen.id);
        const assister = pick(others);
        assistAlloc.set(assister.id, (assistAlloc.get(assister.id) ?? 0) + 1);
      }
    }
  });

  const nextPlayers = players.map((p) => {
    if (!p.clubId || !goalsByClub.has(p.clubId) || p.retired || p.injuredWeeks > 0 || p.refusesToPlay) {
      return p;
    }
    const g = goalAlloc.get(p.id) ?? 0;
    const a = assistAlloc.get(p.id) ?? 0;
    const rating = clamp(Number((6.4 + g * 0.85 + a * 0.45 + (Math.random() * 1.1 - 0.4)).toFixed(1)), 5.4, 9.8);
    const info = matchInfoByClub.get(p.clubId);
    const nextLogs = info
      ? [
          {
            round: info.round,
            opponent: info.opponent,
            score: info.score,
            result: info.result,
            goals: g,
            assists: a,
            rating,
            isHome: info.isHome,
          },
          ...(p.recentMatchLogs ?? []),
        ].slice(0, 10)
      : p.recentMatchLogs;

    return {
      ...p,
      seasonStats: {
        matches: p.seasonStats.matches + 1,
        goals: p.seasonStats.goals + g,
        assists: p.seasonStats.assists + a,
        ratingSum: Number((p.seasonStats.ratingSum + rating).toFixed(1)),
      },
      careerMatches: p.careerMatches + 1,
      careerGoals: p.careerGoals + g,
      careerAssists: (p.careerAssists ?? 0) + a,
      recentMatchLogs: nextLogs,
    };
  });

  return { europeClubs: updated, players: nextPlayers, recentMatches };
}

export function createCopaDoBrasil(season: number, clubs: Club[]): CopaDoBrasilState {
  // 10 Série A + 3 Série B + 2 Série C + 1 Série D = 16 clubs representing all 4 divisions!
  const serieA = [...clubs.filter((c) => c.division === 1)].sort((a, b) => b.prestige - a.prestige).slice(0, 10);
  const serieB = [...clubs.filter((c) => c.division === 2)].sort((a, b) => b.prestige - a.prestige).slice(0, 3);
  const serieC = [...clubs.filter((c) => c.division === 3)].sort(() => Math.random() - 0.5).slice(0, 2);
  const serieD = [...clubs.filter((c) => c.division === 4)].sort(() => Math.random() - 0.5).slice(0, 1);

  const entrants = [...serieA, ...serieB, ...serieC, ...serieD].sort(() => Math.random() - 0.5);
  const matches: CupMatch[] = [];
  for (let i = 0; i < 16; i += 2) {
    matches.push({
      id: uid('cup'),
      round: 1,
      homeId: entrants[i].id,
      awayId: entrants[i + 1].id,
      homeGoals: null,
      awayGoals: null,
      winnerId: null,
    });
  }

  return {
    season,
    currentRound: 1,
    matches,
    championId: null,
    runnerUpId: null,
  };
}

export const COPA_ROUND_WEEKS: Record<number, { round: 1 | 2 | 3 | 4; label: string }> = {
  7: { round: 1, label: 'Oitavas de Final' },
  12: { round: 2, label: 'Quartas de Final' },
  21: { round: 3, label: 'Semifinais' },
  27: { round: 4, label: 'Grande Final' },
};

export function simulateCopaRound(state: GameState, week: number): GameState {
  const scheduleInfo = COPA_ROUND_WEEKS[week];
  if (!scheduleInfo) return state;
  const { round, label } = scheduleInfo;
  if (state.copaDoBrasil.currentRound !== round) return state;

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
  const roundMatches = state.copaDoBrasil.matches.filter((m) => m.round === round);
  if (roundMatches.length === 0) return state;

  const winners: string[] = [];
  let runnerUpId: string | null = state.copaDoBrasil.runnerUpId;

  const updatedMatches = state.copaDoBrasil.matches.map((m) => {
    if (m.round !== round) return m;
    const home = clubMap.get(m.homeId);
    const away = clubMap.get(m.awayId);
    const hPow =
      (home ? getClubSquadOvr(home.id, state.players) + home.coach.rating * 0.1 : 65) +
      2.2 +
      (Math.random() * 10 - 5);
    const aPow =
      (away ? getClubSquadOvr(away.id, state.players) + away.coach.rating * 0.1 : 65) +
      (Math.random() * 10 - 5);

    const diff = hPow - aPow;
    const hg = clamp(Math.round(1.25 + diff * 0.08 + Math.random() * 1.4 - 0.6), 0, 4);
    const ag = clamp(Math.round(1.0 - diff * 0.08 + Math.random() * 1.3 - 0.6), 0, 4);

    let winnerId: string;
    let penaltiesNote: string | undefined;
    if (hg > ag) {
      winnerId = m.homeId;
    } else if (ag > hg) {
      winnerId = m.awayId;
    } else {
      const hPen = randInt(3, 5);
      const aPen = hPen === 5 ? randInt(3, 4) : hPen + 1;
      const homeWinsPen = Math.random() < 0.52;
      winnerId = homeWinsPen ? m.homeId : m.awayId;
      penaltiesNote = homeWinsPen
        ? `Pênaltis ${Math.max(hPen, aPen)}x${Math.min(hPen, aPen)}`
        : `Pênaltis ${Math.min(hPen, aPen)}x${Math.max(hPen, aPen)}`;
    }

    winners.push(winnerId);
    if (round === 4) {
      runnerUpId = winnerId === m.homeId ? m.awayId : m.homeId;
    }

    return {
      ...m,
      homeGoals: hg,
      awayGoals: ag,
      winnerId,
      penaltiesNote,
    };
  });

  // Schedule next round matches if not Final
  const nextMatches: CupMatch[] = [...updatedMatches];
  let championId = state.copaDoBrasil.championId;
  let nextRound: 1 | 2 | 3 | 4 | 5 = (round + 1) as 1 | 2 | 3 | 4 | 5;

  if (round < 4) {
    for (let i = 0; i < winners.length; i += 2) {
      if (winners[i] && winners[i + 1]) {
        nextMatches.push({
          id: uid('cup'),
          round: (round + 1) as 2 | 3 | 4,
          homeId: winners[i],
          awayId: winners[i + 1],
          homeGoals: null,
          awayGoals: null,
          winnerId: null,
        });
      }
    }
  } else {
    championId = winners[0] ?? null;
  }

  // Distribute Copa prize money to clubs + trophy if owned club wins!
  const prizePerWin = round === 4 ? 3_200_000 : round === 3 ? 900_000 : round === 2 ? 450_000 : 220_000;
  let trophiesAsOwner = state.agent.trophiesAsOwner;
  let milestones = [...state.agent.milestones];
  let repDelta = 0;

  const winnerSet = new Set(winners);
  const clubs = state.clubs.map((c) => {
    if (!winnerSet.has(c.id)) return c;
    return {
      ...c,
      cash: c.cash + prizePerWin,
      fanSatisfaction: clamp(c.fanSatisfaction + (round === 4 ? 15 : 5), 0, 100),
    };
  });

  if (round === 4 && championId && state.ownedClubIds.includes(championId)) {
    const champ = clubMap.get(championId);
    trophiesAsOwner += 1;
    repDelta += 8;
    milestones = [
      {
        season: state.season,
        week,
        text: `CAMPEÃO DA COPA DO BRASIL como dono do ${champ?.name}! (+R$ 3,2M)`,
      },
      ...milestones,
    ].slice(0, 25);
  }

  const champClub = championId ? clubMap.get(championId) : null;
  const runnerClub = runnerUpId ? clubMap.get(runnerUpId) : null;

  const headline =
    round === 4 && champClub
      ? `${champClub.name} É CAMPEÃO DA COPA DO BRASIL!`
      : `Copa do Brasil: encerradas as ${label}!`;
  const body =
    round === 4 && champClub
      ? `Em grande final contra o ${runnerClub?.name ?? 'adversário'}, o ${champClub.name} levantou a taça nacional e embolsou R$ 3,2 milhões!`
      : `Os classificados das ${label} faturaram premiação da CBF e avançam na briga pelo título nacional.`;

  return {
    ...state,
    clubs,
    agent: {
      ...state.agent,
      trophiesAsOwner,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      milestones,
    },
    copaDoBrasil: {
      ...state.copaDoBrasil,
      currentRound: nextRound,
      matches: nextMatches,
      championId,
      runnerUpId,
    },
    news: [
      {
        id: uid('news'),
        season: state.season,
        week,
        category: 'copa' as const,
        highlight: round >= 3,
        headline,
        body,
      },
      ...state.news,
    ].slice(0, 50),
  };
}

export function maybeGenerateEuropeOffers(state: GameState): Offer[] {
  // STRICT TRANSFER WINDOWS: European clubs only bid during open transfer windows (or for free agents)!
  const isWindowOpen =
    state.week <= 4 || (state.week >= 16 && state.week <= 18) || state.week >= 30;
  const clients = state.players.filter(
    (p) =>
      p.isClient &&
      p.injuredWeeks === 0 &&
      (isWindowOpen || !p.clubId) &&
      (p.ovr >= 73 || (p.age <= 20 && p.pot >= 85 && p.ovr >= 69))
  );
  if (clients.length === 0) return [];

  const created: Offer[] = [];
  for (const client of clients) {
    const alreadyHasEuro = state.offers.some(
      (o) => o.playerId === client.id && o.isEurope
    );
    if (alreadyHasEuro) continue;
    const chance = client.ovr >= 78 ? 0.28 : 0.14;
    if (Math.random() > chance) continue;

    const candidateClubs = state.europeClubs.filter((ec) => ec.id !== client.clubId);
    if (candidateClubs.length === 0) continue;
    const euroClub = pick(candidateClubs);

    // Europe pays BIG in BRL! (1.35x - 1.75x market value!)
    const fee =
      Math.round((client.marketValue * (1.35 + Math.random() * 0.4)) / 100_000) * 100_000;
    const wage =
      Math.round(Math.max(client.monthlyWage * 2.2, 240_000) / 10_000) * 10_000;

    created.push({
      id: uid('off'),
      kind: 'europe_transfer',
      playerId: client.id,
      fromClubId: client.clubId,
      toClubId: euroClub.id,
      isEurope: true,
      transferFee: fee,
      monthlyWage: wage,
      contractSeasons: randInt(3, 4),
      signOnBonus: Math.max(120_000, Math.round((fee * 0.06) / 25_000) * 25_000),
      commissionPct: client.commissionPct,
      expiresWeek: state.week + 4,
      createdWeek: state.week,
    });
  }

  return created;
}
