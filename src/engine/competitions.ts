import {
  Club,
  CopaDoBrasilState,
  CupMatch,
  EuropeClub,
  EuropeLeagueId,
  GameState,
  Offer,
} from './types';
import { clamp, getClubSquadOvr, uid } from './format';
import { pick, randInt } from './worldGen';

export const EUROPE_LEAGUE_NAMES: Record<EuropeLeagueId, { name: string; flag: string }> = {
  ENG: { name: 'Premier League (ING)', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  ESP: { name: 'La Liga (ESP)', flag: '🇪🇸' },
  ITA: { name: 'Serie A (ITA)', flag: '🇮🇹' },
  EUR: { name: 'Elite Europeia (ALE/FRA/POR)', flag: '🇪🇺' },
};

const EUROPE_SEEDS: Omit<EuropeClub, 'table'>[] = [
  // Inglaterra
  { id: 'eur_mci', name: 'Manchester Sky FC', shortName: 'MCY', country: 'Inglaterra', league: 'ENG', primaryColor: '#38bdf8', secondaryColor: '#f8fafc', prestige: 96, budget: 180_000_000 },
  { id: 'eur_liv', name: 'Merseyside Red FC', shortName: 'MER', country: 'Inglaterra', league: 'ENG', primaryColor: '#dc2626', secondaryColor: '#f8fafc', prestige: 94, budget: 145_000_000 },
  { id: 'eur_ars', name: 'Norte de Londres FC', shortName: 'NLD', country: 'Inglaterra', league: 'ENG', primaryColor: '#ef4444', secondaryColor: '#ffffff', prestige: 93, budget: 140_000_000 },
  { id: 'eur_che', name: 'Londres Azul FC', shortName: 'LAZ', country: 'Inglaterra', league: 'ENG', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 90, budget: 165_000_000 },
  { id: 'eur_mun', name: 'Manchester Diabos', shortName: 'MDI', country: 'Inglaterra', league: 'ENG', primaryColor: '#b91c1c', secondaryColor: '#111827', prestige: 89, budget: 150_000_000 },
  { id: 'eur_new', name: 'Castelo Alvinegro', shortName: 'CAS', country: 'Inglaterra', league: 'ENG', primaryColor: '#18181b', secondaryColor: '#f8fafc', prestige: 86, budget: 135_000_000 },

  // Espanha
  { id: 'eur_rma', name: 'Real Madri Branco', shortName: 'RMB', country: 'Espanha', league: 'ESP', primaryColor: '#f8fafc', secondaryColor: '#eab308', prestige: 98, budget: 210_000_000 },
  { id: 'eur_bar', name: 'Catalunha Azul-Grená', shortName: 'CAT', country: 'Espanha', league: 'ESP', primaryColor: '#1e3a8a', secondaryColor: '#b91c1c', prestige: 95, budget: 155_000_000 },
  { id: 'eur_atm', name: 'Atlético Capital', shortName: 'ATC', country: 'Espanha', league: 'ESP', primaryColor: '#dc2626', secondaryColor: '#1d4ed8', prestige: 90, budget: 120_000_000 },
  { id: 'eur_sev', name: 'Andaluzia FC', shortName: 'AND', country: 'Espanha', league: 'ESP', primaryColor: '#ffffff', secondaryColor: '#dc2626', prestige: 84, budget: 75_000_000 },
  { id: 'eur_bet', name: 'Real Bétis Verde', shortName: 'RBV', country: 'Espanha', league: 'ESP', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 82, budget: 65_000_000 },
  { id: 'eur_vil', name: 'Submarino Amarelo', shortName: 'SUB', country: 'Espanha', league: 'ESP', primaryColor: '#facc15', secondaryColor: '#1e3a8a', prestige: 83, budget: 70_000_000 },

  // Itália
  { id: 'eur_int', name: 'Internazionale Milão', shortName: 'INT', country: 'Itália', league: 'ITA', primaryColor: '#1d4ed8', secondaryColor: '#0f172a', prestige: 93, budget: 125_000_000 },
  { id: 'eur_mil', name: 'AC Milão Rubro', shortName: 'MIL', country: 'Itália', league: 'ITA', primaryColor: '#dc2626', secondaryColor: '#111827', prestige: 91, budget: 110_000_000 },
  { id: 'eur_juv', name: 'Turim Alvinegra', shortName: 'TUR', country: 'Itália', league: 'ITA', primaryColor: '#111827', secondaryColor: '#f8fafc', prestige: 90, budget: 115_000_000 },
  { id: 'eur_nap', name: 'Nápoles Celeste', shortName: 'NAP', country: 'Itália', league: 'ITA', primaryColor: '#0284c7', secondaryColor: '#ffffff', prestige: 87, budget: 95_000_000 },
  { id: 'eur_rom', name: 'Loba Romana', shortName: 'ROM', country: 'Itália', league: 'ITA', primaryColor: '#991b1b', secondaryColor: '#f59e0b', prestige: 85, budget: 80_000_000 },
  { id: 'eur_ata', name: 'Bérgamo Nerazzurri', shortName: 'BER', country: 'Itália', league: 'ITA', primaryColor: '#2563eb', secondaryColor: '#0f172a', prestige: 84, budget: 75_000_000 },

  // Resto da Europa (Alemanha, França, Portugal)
  { id: 'eur_bay', name: 'Baviera Munique', shortName: 'BAV', country: 'Alemanha', league: 'EUR', primaryColor: '#dc2626', secondaryColor: '#f8fafc', prestige: 96, budget: 175_000_000 },
  { id: 'eur_psg', name: 'Paris Saint-Étoile', shortName: 'PSE', country: 'França', league: 'EUR', primaryColor: '#1e3a8a', secondaryColor: '#dc2626', prestige: 94, budget: 200_000_000 },
  { id: 'eur_dor', name: 'Muralha Amarela', shortName: 'MUR', country: 'Alemanha', league: 'EUR', primaryColor: '#eab308', secondaryColor: '#111827', prestige: 89, budget: 110_000_000 },
  { id: 'eur_ben', name: 'Águias de Lisboa', shortName: 'AGL', country: 'Portugal', league: 'EUR', primaryColor: '#dc2626', secondaryColor: '#ffffff', prestige: 86, budget: 85_000_000 },
  { id: 'eur_por', name: 'Dragões do Porto', shortName: 'DRP', country: 'Portugal', league: 'EUR', primaryColor: '#1d4ed8', secondaryColor: '#ffffff', prestige: 85, budget: 80_000_000 },
  { id: 'eur_spo', name: 'Leões de Alvalade', shortName: 'LEO', country: 'Portugal', league: 'EUR', primaryColor: '#15803d', secondaryColor: '#ffffff', prestige: 84, budget: 75_000_000 },
];

export function createEuropeClubs(): EuropeClub[] {
  return EUROPE_SEEDS.map((s) => ({
    ...s,
    table: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 },
  }));
}

export function simulateEuropeWeek(europeClubs: EuropeClub[]): EuropeClub[] {
  const byLeague = new Map<EuropeLeagueId, EuropeClub[]>();
  for (const c of europeClubs) {
    const arr = byLeague.get(c.league) ?? [];
    arr.push(c);
    byLeague.set(c.league, arr);
  }

  const updated: EuropeClub[] = [];

  byLeague.forEach((teams) => {
    const shuffled = [...teams].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffled.length; i += 2) {
      const home = shuffled[i];
      const away = shuffled[i + 1];
      if (!away) {
        updated.push(home);
        continue;
      }
      const diff = home.prestige + 2 - away.prestige + (Math.random() * 10 - 5);
      const hg = clamp(Math.round(1.3 + diff * 0.08 + Math.random() * 1.4 - 0.6), 0, 5);
      const ag = clamp(Math.round(1.0 - diff * 0.08 + Math.random() * 1.3 - 0.6), 0, 5);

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

  return updated;
}

export function createCopaDoBrasil(season: number, clubs: Club[]): CopaDoBrasilState {
  // 12 Série A + Top 4 Série B by prestige = 16 clubs in Oitavas de Final!
  const serieA = clubs.filter((c) => c.division === 1);
  const topSerieB = [...clubs.filter((c) => c.division === 2)]
    .sort((a, b) => b.prestige - a.prestige)
    .slice(0, 4);

  const entrants = [...serieA, ...topSerieB].sort(() => Math.random() - 0.5);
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

  if (round === 4 && championId && championId === state.ownedClubId) {
    const champ = clubMap.get(championId);
    trophiesAsOwner += 1;
    repDelta += 10;
    milestones = [
      {
        season: state.season,
        week,
        text: `CAMPEÃO DA COPA DO BRASIL como Presidente do ${champ?.name}! (+R$ 3,2M)`,
      },
      ...milestones,
    ].slice(0, 25);
  }

  const champClub = championId ? clubMap.get(championId) : null;
  const runnerClub = runnerUpId ? clubMap.get(runnerUpId) : null;

  const headline =
    round === 4 && champClub
      ? `🏆 ${champClub.name} É CAMPEÃO DA COPA DO BRASIL!`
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
    ].slice(0, 45),
  };
}

export function maybeGenerateEuropeOffers(state: GameState): Offer[] {
  const clients = state.players.filter(
    (p) =>
      p.isClient &&
      p.injuredWeeks === 0 &&
      (p.ovr >= 73 || (p.age <= 20 && p.pot >= 85 && p.ovr >= 69))
  );
  if (clients.length === 0) return [];

  const created: Offer[] = [];
  for (const client of clients) {
    const alreadyHasEuro = state.offers.some(
      (o) => o.playerId === client.id && o.isEurope
    );
    if (alreadyHasEuro) continue;
    // Higher chance for elite stars & hot young Brazilian wonderkids!
    const chance = client.ovr >= 78 ? 0.28 : 0.14;
    if (Math.random() > chance) continue;

    const candidateClubs = state.europeClubs.filter((ec) => ec.id !== client.clubId);
    if (candidateClubs.length === 0) continue;
    const euroClub = pick(candidateClubs);

    // Europe pays BIG in BRL! (1.35x - 1.75x market value!)
    const fee =
      Math.round((client.marketValue * (1.35 + Math.random() * 0.4)) / 100_000) * 100_000;
    const wage =
      Math.round((Math.max(client.monthlyWage * 2.2, 240_000)) / 10_000) * 10_000;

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
