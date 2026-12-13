import { GameState, OFFICE_CONFIG } from './types';
import { createCopaDoBrasil, createEuropeClubs } from './competitions';
import {
  createInitialHaras,
  generateAgencySponsorOffers,
  generateDatingPool,
  generateHorseMarket,
} from './lifestyle';
import {
  CLUB_SEEDS,
  buildClubFromSeed,
  createPlayerForClub,
  createPresidentInvites,
  createRealPlayersList,
  generateRoundRobinSchedule,
} from './worldGen';
import { assignRivalAgenciesToPlayers, createRivalAgencies } from './v5Systems';
import { getDefaultVices } from './v6Systems';
import { createClubPresidentMarket, HORSE_BREED_PROFILES } from './v7Systems';
import { createInitialRacingTeam, getIdealTicketPrice } from './v8Systems';
import { createSeasonInternationalTournaments } from './v12Competitions';

const SAVE_KEY = 'imperio_da_bola_save_v1';

const LEGACY_CLUB_RENAME: Record<string, { name: string; shortName: string; city: string }> = {
  clb_fla: { name: 'Flamengo', shortName: 'FLA', city: 'Rio de Janeiro' },
  clb_pal: { name: 'Palmeiras', shortName: 'PAL', city: 'São Paulo' },
  clb_gal: { name: 'Atlético-MG', shortName: 'CAM', city: 'Belo Horizonte' },
  clb_bot: { name: 'Botafogo', shortName: 'BOT', city: 'Rio de Janeiro' },
  clb_trp: { name: 'São Paulo', shortName: 'SAO', city: 'São Paulo' },
  clb_col: { name: 'Internacional', shortName: 'INT', city: 'Porto Alegre' },
  clb_imo: { name: 'Grêmio', shortName: 'GRE', city: 'Porto Alegre' },
  clb_tim: { name: 'Corinthians', shortName: 'COR', city: 'São Paulo' },
  clb_rap: { name: 'Cruzeiro', shortName: 'CRU', city: 'Belo Horizonte' },
  clb_esq: { name: 'Bahia', shortName: 'BAH', city: 'Salvador' },
  clb_fur: { name: 'Athletico-PR', shortName: 'CAP', city: 'Curitiba' },
  clb_lea: { name: 'Fortaleza', shortName: 'FOR', city: 'Fortaleza' },
  clb_pxe: { name: 'Santos', shortName: 'SAN', city: 'Santos' },
  clb_colina: { name: 'Vasco da Gama', shortName: 'VAS', city: 'Rio de Janeiro' },
  clb_ilha: { name: 'Sport Recife', shortName: 'SPT', city: 'Recife' },
  clb_cox: { name: 'Coritiba', shortName: 'CFC', city: 'Curitiba' },
  clb_esm: { name: 'Goiás', shortName: 'GOI', city: 'Goiânia' },
  clb_tig: { name: 'Criciúma', shortName: 'CRI', city: 'Criciúma' },
  clb_bug: { name: 'Ceará', shortName: 'CEA', city: 'Fortaleza' },
  clb_dou: { name: 'Vitória', shortName: 'VIT', city: 'Salvador' },
  clb_tub: { name: 'Juventude', shortName: 'JUV', city: 'Caxias do Sul' },
  clb_agu: { name: 'América-MG', shortName: 'AMG', city: 'Belo Horizonte' },
  clb_lob: { name: 'RB Bragantino', shortName: 'RBB', city: 'Bragança Paulista' },
  clb_int: { name: 'Fluminense', shortName: 'FLU', city: 'Rio de Janeiro' },
};

export function migrateGameState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<GameState>;
  if (!Array.isArray(obj.clubs) || !Array.isArray(obj.players) || !obj.agent) {
    return null;
  }

  let clubs = [...obj.clubs];
  let players = [...obj.players];

  // Upgrade clubs from v1/v2 to v3 (real names + Séries C and D!)
  const hasSerieC = clubs.some((c) => c.division === 3);
  const hasSerieD = clubs.some((c) => c.division === 4);
  if (!hasSerieC || !hasSerieD) {
    const existingIds = new Set(clubs.map((c) => c.id));
    clubs = clubs.map((c) => {
      const legacy = LEGACY_CLUB_RENAME[c.id];
      return legacy
        ? { ...c, name: legacy.name, shortName: legacy.shortName, city: legacy.city }
        : c;
    });
    const usedNames = new Set(clubs.map((c) => c.name));
    for (const targetDiv of [3, 4] as const) {
      let countInDiv = clubs.filter((c) => c.division === targetDiv).length;
      for (const seed of CLUB_SEEDS) {
        if (countInDiv >= 12) break;
        if (existingIds.has(seed.id) || usedNames.has(seed.name)) continue;
        if (seed.division === targetDiv || (seed.division >= 3 && countInDiv < 12)) {
          const newClub = buildClubFromSeed({ ...seed, division: targetDiv });
          clubs.push(newClub);
          existingIds.add(newClub.id);
          usedNames.add(newClub.name);
          countInDiv++;
          (['GOL', 'GOL', 'ZAG', 'ZAG', 'ZAG', 'LAT', 'LAT', 'MEI', 'MEI', 'MEI', 'ATA', 'ATA'] as const).forEach(
            (pos) => players.push(createPlayerForClub(newClub, pos))
          );
        }
      }
    }
  }

  // Upgrade Europe clubs to full 38-club real roster (Premier League 10, La Liga 10, Serie A Italiana 10, Outros 8)
  const realEuroSeed = createEuropeClubs();
  const euroMap = new Map(realEuroSeed.map((ec) => [ec.id, ec]));
  let europeClubs =
    Array.isArray(obj.europeClubs) && obj.europeClubs.length > 0
      ? obj.europeClubs.map((ec) => {
          const r = euroMap.get(ec.id);
          return r ? { ...ec, name: r.name, shortName: r.shortName, league: r.league, country: r.country } : ec;
        })
      : [...realEuroSeed];
  const existingEuroIds = new Set(europeClubs.map((ec) => ec.id));
  for (const seed of realEuroSeed) {
    if (!existingEuroIds.has(seed.id)) {
      europeClubs.push(seed);
    }
  }

  // Inject any missing real players from V7 expanded 230+ catalog (so legacy saves get ALL real players!)
  const validIds = new Set([...clubs.map((c) => c.id), ...europeClubs.map((e) => e.id)]);
  const existingNames = new Set(players.map((p) => p.name.toLowerCase()));
  const missingRealOnes = createRealPlayersList(clubs, europeClubs).filter(
    (rp) => rp.clubId && validIds.has(rp.clubId) && !existingNames.has(rp.name.toLowerCase())
  );
  if (missingRealOnes.length > 0) {
    players = [...missingRealOnes, ...players];
  }

  // Ensure clubs have V7 president / promo fields initialized
  clubs = clubs.map((c) => ({
    ...c,
    weeklyPromoIncome: c.weeklyPromoIncome ?? 0,
    ticketPromoBoostWeeks: c.ticketPromoBoostWeeks ?? 0,
    ticketPrice: c.ticketPrice ?? getIdealTicketPrice(c.division),
    parkingLevel: c.parkingLevel ?? 1,
    medicalLevel: c.medicalLevel ?? 1,
    storeLevel: c.storeLevel ?? 1,
    sponsorDeals: Array.isArray(c.sponsorDeals) ? c.sponsorDeals : [],
    president: c.president ?? null,
    nextElectionSeason:
      c.sharesOwned >= 100 && !c.nextElectionSeason ? (obj.season ?? 2026) + 2 : c.nextElectionSeason,
  }));

  // Ensure existing horses get V7 breed peak/lifespan fields
  const normalizeHorses = (arr: GameState['horses'] | undefined) =>
    Array.isArray(arr)
      ? arr.map((h) => {
          const prof = HORSE_BREED_PROFILES[h.breed] ?? HORSE_BREED_PROFILES['Árabe Imperial'];
          return {
            ...h,
            peakStartAge: h.peakStartAge ?? prof.peakStartAge,
            peakEndAge: h.peakEndAge ?? prof.peakEndAge,
            maxAge: h.maxAge ?? prof.maxAge,
            peakYears: h.peakYears ?? prof.peakYears,
          };
        })
      : [];

  const copaDoBrasil =
    obj.copaDoBrasil && Array.isArray(obj.copaDoBrasil.matches)
      ? obj.copaDoBrasil
      : createCopaDoBrasil(obj.season ?? 2026, clubs);

  const serieCIds = clubs.filter((c) => c.division === 3).map((c) => c.id);
  const serieDIds = clubs.filter((c) => c.division === 4).map((c) => c.id);

  const baseRivals = createRivalAgencies();
  const existingRivals = Array.isArray(obj.rivalAgencies) ? obj.rivalAgencies : [];
  const existingRivalIds = new Set(existingRivals.map((r) => r.id));
  const rivalAgencies = [
    ...existingRivals,
    ...baseRivals.filter((r) => !existingRivalIds.has(r.id)),
  ];
  players = assignRivalAgenciesToPlayers(players, rivalAgencies);

  const ownedClubIds =
    Array.isArray(obj.ownedClubIds) && obj.ownedClubIds.length > 0
      ? obj.ownedClubIds
      : obj.ownedClubId
        ? [obj.ownedClubId]
        : [];

  const defaultIntlCups = createSeasonInternationalTournaments(
    obj.season ?? 2026,
    clubs,
    europeClubs
  );

  const migrated: GameState = {
    version: 12,
    started: obj.started ?? true,
    season: obj.season ?? 2026,
    week: obj.week ?? 1,
    agent: {
      ...obj.agent,
      age: obj.agent.age ?? 28,
      divorces: obj.agent.divorces ?? 0,
      agencyResigned: obj.agent.agencyResigned ?? false,
      corruptionRisk: obj.agent.corruptionRisk ?? 0,
      pfProtectionWeeks: obj.agent.pfProtectionWeeks ?? 0,
      pfBribedOfficerName: obj.agent.pfBribedOfficerName ?? null,
      staff: Array.isArray(obj.agent.staff) ? obj.agent.staff : [],
      children: Array.isArray(obj.agent.children)
        ? obj.agent.children.map((ch) => ({
            ...ch,
            school: ch.school ?? (ch.age >= 5 ? 'publica' : 'nenhuma'),
            attention: ch.attention ?? 68,
            upbringing: ch.upbringing ?? 60,
            status: ch.status ?? 'saudavel',
            caredThisWeek: ch.caredThisWeek ?? false,
            helpsAgency: ch.helpsAgency ?? false,
          }))
        : [],
      vices: { ...getDefaultVices(), ...(obj.agent.vices ?? {}) },
      generation: obj.agent.generation ?? 1,
    },
    clubs,
    europeClubs,
    copaDoBrasil,
    players,
    offers: Array.isArray(obj.offers) ? obj.offers : [],
    activeEvent: obj.activeEvent ?? null,
    activeNegotiation: obj.activeNegotiation ?? null,
    news: Array.isArray(obj.news) ? obj.news : [],
    financeLogs: Array.isArray(obj.financeLogs) ? obj.financeLogs : [],
    recentMatches: Array.isArray(obj.recentMatches) ? obj.recentMatches : [],
    scheduleA: obj.scheduleA ?? [],
    scheduleB: obj.scheduleB ?? [],
    scheduleC:
      Array.isArray(obj.scheduleC) && obj.scheduleC.length > 0
        ? obj.scheduleC
        : serieCIds.length >= 2
          ? generateRoundRobinSchedule(serieCIds)
          : [],
    scheduleD:
      Array.isArray(obj.scheduleD) && obj.scheduleD.length > 0
        ? obj.scheduleD
        : serieDIds.length >= 2
          ? generateRoundRobinSchedule(serieDIds)
          : [],
    scoutPoolIds: obj.scoutPoolIds ?? [],
    scoutsRemaining:
      obj.scoutsRemaining ?? OFFICE_CONFIG[obj.agent.officeLevel || 1].scoutsPerWeek,
    ownedClubId: obj.ownedClubId ?? null,
    ownedClubIds,
    executivePresidency: obj.executivePresidency ?? null,
    presidentInvites: createPresidentInvites(),
    clubEventUsedThisWeek: obj.clubEventUsedThisWeek ?? false,
    seasonSummary: obj.seasonSummary ?? null,
    coachMarket: obj.coachMarket ?? [],
    presidentMarket:
      Array.isArray(obj.presidentMarket) && obj.presidentMarket.length > 0
        ? obj.presidentMarket
        : createClubPresidentMarket(obj.season ?? 2026),
    loans: Array.isArray(obj.loans) ? obj.loans : [],
    assets: Array.isArray(obj.assets) ? obj.assets : [],
    haras: obj.haras ?? createInitialHaras(),
    horses: normalizeHorses(obj.horses),
    horseMarket:
      Array.isArray(obj.horseMarket) && obj.horseMarket.length > 0
        ? normalizeHorses(obj.horseMarket)
        : generateHorseMarket(6),
    partner: obj.partner ?? null,
    datingPool:
      Array.isArray(obj.datingPool) && obj.datingPool.length > 0
        ? obj.datingPool
        : generateDatingPool(),
    agencySponsors: Array.isArray(obj.agencySponsors) ? obj.agencySponsors : [],
    sponsorOffers: Array.isArray(obj.sponsorOffers) ? obj.sponsorOffers : [],
    activeBets: Array.isArray(obj.activeBets) ? obj.activeBets : [],
    horseBetDoneThisWeek: obj.horseBetDoneThisWeek ?? false,
    partyHostedThisWeek: obj.partyHostedThisWeek ?? false,
    blockedNegotiations:
      obj.blockedNegotiations && typeof obj.blockedNegotiations === 'object'
        ? obj.blockedNegotiations
        : {},
    clubSponsorships: Array.isArray(obj.clubSponsorships) ? obj.clubSponsorships : [],
    clubStaffBonuses:
      obj.clubStaffBonuses && typeof obj.clubStaffBonuses === 'object'
        ? obj.clubStaffBonuses
        : {},
    rivalAgencies,
    activeCampaign: obj.activeCampaign ?? null,
    failedElections:
      obj.failedElections && typeof obj.failedElections === 'object'
        ? obj.failedElections
        : {},
    bettingCompany: obj.bettingCompany ?? {
      owned: false,
      name: '',
      level: 0,
      weeklyProfit: 0,
      sponsoredPlayerIds: [],
    },
    agencyHistory:
      Array.isArray(obj.agencyHistory) && obj.agencyHistory.length > 0
        ? obj.agencyHistory
        : [
            {
              generation: 1,
              ownerName: obj.agent.name,
              startSeason: 2026,
              ageStart: obj.agent.age ?? 28,
              outcome: 'No comando da empresa',
              dealsClosed: obj.agent.dealsClosed ?? 0,
              trophies: obj.agent.trophiesAsOwner ?? 0,
            },
          ],
    lotteryPlayedThisWeek: obj.lotteryPlayedThisWeek ?? false,
    lastPurchasedClubId: null,
    bankrupt: obj.bankrupt ?? false,
    bankruptReason: obj.bankruptReason,
    usedEventTemplatesThisSeason: Array.isArray(obj.usedEventTemplatesThisSeason)
      ? obj.usedEventTemplatesThisSeason
      : [],
    clubBuyoutCooldowns:
      obj.clubBuyoutCooldowns && typeof obj.clubBuyoutCooldowns === 'object'
        ? obj.clubBuyoutCooldowns
        : {},
    lastBuyoutVoteResult: null,
    sideBusinesses: Array.isArray(obj.sideBusinesses) ? obj.sideBusinesses : [],
    racingTeam: obj.racingTeam ?? createInitialRacingTeam(),
    f1BetDoneThisWeek: obj.f1BetDoneThisWeek ?? false,
    nationalTeamPresidency: obj.nationalTeamPresidency ?? null,
    nationalTeamElectionCooldowns:
      obj.nationalTeamElectionCooldowns && typeof obj.nationalTeamElectionCooldowns === 'object'
        ? obj.nationalTeamElectionCooldowns
        : {},
    activePlayerChat: null,
    europeRecentMatches: Array.isArray(obj.europeRecentMatches) ? obj.europeRecentMatches : [],
    clubSponsorOffers: Array.isArray(obj.clubSponsorOffers) ? obj.clubSponsorOffers : [],
    activeF1Race: null,
    randomTrainingDoneThisWeek: obj.randomTrainingDoneThisWeek ?? false,
    pfBribedThisWeek: obj.pfBribedThisWeek ?? false,
    giftedPlayerIdsThisWeek: Array.isArray(obj.giftedPlayerIdsThisWeek)
      ? obj.giftedPlayerIdsThisWeek
      : [],
    executiveAdvisorId: obj.executiveAdvisorId ?? 'adv_renato',
    seasonMatches: Array.isArray(obj.seasonMatches) ? obj.seasonMatches : [],
    recentEventHistory: Array.isArray(obj.recentEventHistory) ? obj.recentEventHistory : [],
    libertadores: obj.libertadores ?? defaultIntlCups.libertadores,
    sulAmericana: obj.sulAmericana ?? defaultIntlCups.sulAmericana,
    championsLeague: obj.championsLeague ?? defaultIntlCups.championsLeague,
    clubWorldCup: obj.clubWorldCup ?? null,
    superClubWorldCup: obj.superClubWorldCup ?? null,
    nationalTeamCup: obj.nationalTeamCup !== undefined ? obj.nationalTeamCup : defaultIntlCups.nationalTeamCup,
    superWorldCupQualifiedClubs: Array.isArray(obj.superWorldCupQualifiedClubs)
      ? obj.superWorldCupQualifiedClubs
      : [],
  };

  if (migrated.sponsorOffers.length < 4 && migrated.agencySponsors.length < 6) {
    migrated.sponsorOffers = generateAgencySponsorOffers(migrated);
  }

  return migrated;
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota error
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrateGameState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state);
}

export function importSaveJson(rawText: string): GameState | null {
  try {
    const trimmed = rawText.trim();
    if (!trimmed) return null;
    const parsed = JSON.parse(trimmed);
    const migrated = migrateGameState(parsed);
    if (!migrated) return null;
    saveGame(migrated);
    return migrated;
  } catch {
    return null;
  }
}
