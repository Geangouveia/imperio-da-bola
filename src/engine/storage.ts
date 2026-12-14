import { ClubPitchOps, GameState, OFFICE_CONFIG, SaveSlotMeta, WEEKS_PER_SEASON } from './types';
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
const ACTIVE_SLOT_KEY = 'imperio_da_bola_active_slot_v1';
const SLOTS_META_KEY = 'imperio_da_bola_slots_meta_v1';
const IDB_NAME = 'imperio_da_bola_idb_v1';
const IDB_STORE = 'saves';

export const SAVE_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

function getLocalSlotKey(slotId: string): string {
  return slotId === 'slot_1' ? SAVE_KEY : `imperio_da_bola_${slotId}`;
}

export interface SaveResult {
  ok: boolean;
  bytes: number;
  savedAt: number;
  mode: 'indexeddb+local' | 'indexeddb' | 'local' | 'error';
  error?: string;
}

export function createDefaultPitchOps(level = 2): ClubPitchOps {
  return {
    grassQuality: 78,
    irrigationLevel: Math.min(5, Math.max(1, level)),
    drainageLevel: Math.min(5, Math.max(1, level)),
    lightingLevel: Math.min(5, Math.max(1, level)),
    pitchStyle: 'padrao',
    maintainedThisWeek: false,
  };
}

/**
 * V13 CRITICAL SAVE FIX:
 * Prevents unbounded player & metadata bloat across 10+ seasons (age 26 -> 36 -> 60+).
 * Previously, expired NPC contracts accumulated ~210 free agents per season until JSON hit ~2.5MB
 * (~5MB UTF-16 in Safari localStorage) around age 36, causing silent QuotaExceededError!
 */
export function pruneStateForSave(state: GameState): GameState {
  const nowAbs = (state.season - 1) * WEEKS_PER_SEASON + state.week;
  const keepIds = new Set<string>([
    ...(state.scoutPoolIds ?? []),
    ...(state.bettingCompany?.sponsoredPlayerIds ?? []),
    ...(state.offers ?? []).map((o) => o.playerId),
    ...(state.loans ?? []).map((l) => l.collateralPlayerId).filter((x): x is string => Boolean(x)),
  ]);
  if (state.activeNegotiation?.playerId) keepIds.add(state.activeNegotiation.playerId);
  if (state.activePlayerChat?.playerId) keepIds.add(state.activePlayerChat.playerId);
  if (state.activePresidentTalk?.playerId) keepIds.add(state.activePresidentTalk.playerId);
  if (state.activeEvent?.playerId) keepIds.add(state.activeEvent.playerId);

  const essentialPlayers = [];
  const freeAgentPool = [];
  for (const p of state.players) {
    if (p.retired && !p.isClient && !keepIds.has(p.id)) continue;
    if (p.isClient || p.clubId !== null || keepIds.has(p.id)) {
      essentialPlayers.push(p);
    } else {
      freeAgentPool.push(p);
    }
  }

  // Keep top 40 unattached free agents by OVR + POT (prevents +200/season memory leak!)
  freeAgentPool.sort((a, b) => b.ovr * 1.3 + b.pot - (a.ovr * 1.3 + a.pot));
  const keptFreeAgents = freeAgentPool.slice(0, 40);

  const compactedPlayers = [...essentialPlayers, ...keptFreeAgents].map((p) => {
    const isManagedClubPlayer =
      p.clubId !== null &&
      (p.clubId === state.ownedClubId || p.clubId === state.executivePresidency?.clubId);
    if (p.isClient || isManagedClubPlayer) {
      return {
        ...p,
        ovrHistory: p.ovrHistory && p.ovrHistory.length > 18 ? p.ovrHistory.slice(-18) : p.ovrHistory,
        careerHistory:
          p.careerHistory && p.careerHistory.length > 16 ? p.careerHistory.slice(-16) : p.careerHistory,
        recentMatchLogs:
          p.recentMatchLogs && p.recentMatchLogs.length > 10
            ? p.recentMatchLogs.slice(0, 10)
            : p.recentMatchLogs,
      };
    }
    if (p.isRealPlayer) {
      return {
        ...p,
        ovrHistory: p.ovrHistory && p.ovrHistory.length > 18 ? p.ovrHistory.slice(-18) : p.ovrHistory,
        careerHistory:
          p.careerHistory && p.careerHistory.length > 16 ? p.careerHistory.slice(-16) : p.careerHistory,
        recentMatchLogs:
          p.recentMatchLogs && p.recentMatchLogs.length > 5
            ? p.recentMatchLogs.slice(0, 5)
            : p.recentMatchLogs,
      };
    }
    return {
      ...p,
      ovrHistory: p.ovrHistory && p.ovrHistory.length > 3 ? p.ovrHistory.slice(-3) : p.ovrHistory,
      careerHistory: undefined,
      recentMatchLogs: undefined,
    };
  });

  // Prune expired cooldown maps
  const nextBlocked: Record<string, number> = {};
  for (const [k, until] of Object.entries(state.blockedNegotiations ?? {})) {
    if (until > nowAbs) nextBlocked[k] = until;
  }
  const nextBuyoutCooldowns: Record<string, number> = {};
  for (const [k, until] of Object.entries(state.clubBuyoutCooldowns ?? {})) {
    if (until > nowAbs) nextBuyoutCooldowns[k] = until;
  }

  return {
    ...state,
    players: compactedPlayers,
    blockedNegotiations: nextBlocked,
    clubBuyoutCooldowns: nextBuyoutCooldowns,
    news: (state.news ?? []).slice(0, 45),
    financeLogs: (state.financeLogs ?? []).slice(0, 60),
    agent: {
      ...state.agent,
      milestones: (state.agent.milestones ?? []).slice(0, 30),
    },
  };
}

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

  // Inject newly added real players ONLY ONCE when migrating up to V14 (so existing saves get Fluminense/Ligue1/LigaPT/ARG real squads without ever re-cloning retired players!)
  if ((obj.version ?? 1) < 14) {
    const validIds = new Set([...clubs.map((c) => c.id), ...europeClubs.map((e) => e.id)]);
    const existingNames = new Set(players.map((p) => p.name.toLowerCase()));
    const missingRealOnes = createRealPlayersList(clubs, europeClubs).filter(
      (rp) => rp.clubId && validIds.has(rp.clubId) && !existingNames.has(rp.name.toLowerCase())
    );
    if (missingRealOnes.length > 0) {
      players = [...missingRealOnes, ...players];
    }
  }

  // Ensure clubs have V7–V13 fields initialized
  clubs = clubs.map((c) => ({
    ...c,
    weeklyPromoIncome: c.weeklyPromoIncome ?? 0,
    ticketPromoBoostWeeks: c.ticketPromoBoostWeeks ?? 0,
    ticketPrice: c.ticketPrice ?? getIdealTicketPrice(c.division),
    parkingLevel: c.parkingLevel ?? 1,
    medicalLevel: c.medicalLevel ?? 1,
    storeLevel: c.storeLevel ?? 1,
    sponsorDeals: Array.isArray(c.sponsorDeals) ? c.sponsorDeals : [],
    pitchOps: c.pitchOps ?? createDefaultPitchOps(c.division === 1 ? 3 : c.division === 2 ? 2 : 1),
    deptStaff: Array.isArray(c.deptStaff) ? c.deptStaff : [],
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
    version: 14,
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
        ? obj.agent.children.map((ch, idx) => ({
            ...ch,
            school: ch.school ?? (ch.age >= 5 ? 'publica' : 'nenhuma'),
            attention: ch.attention ?? 68,
            upbringing: ch.upbringing ?? 60,
            status: ch.status ?? 'saudavel',
            caredThisWeek: ch.caredThisWeek ?? false,
            helpsAgency: ch.helpsAgency ?? false,
            ambition:
              ch.ambition ??
              (['herdeiro', 'tecnologia', 'musica_arte', 'jogador'] as const)[idx % 4],
            personality:
              ch.personality ??
              (['ambicioso', 'sonhador', 'estudioso', 'carismatico'] as const)[idx % 4],
            wantsToInherit: ch.wantsToInherit ?? idx === 0,
            bond: ch.bond ?? Math.max(45, ch.attention ?? 68),
            talkedThisWeek: ch.talkedThisWeek ?? false,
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
    executivePresidency: obj.executivePresidency
      ? {
          ...obj.executivePresidency,
          pitchOps:
            obj.executivePresidency.pitchOps ??
            createDefaultPitchOps(obj.executivePresidency.isEurope ? 4 : 3),
          deptStaff: Array.isArray(obj.executivePresidency.deptStaff)
            ? obj.executivePresidency.deptStaff
            : [],
          stadiumLevel:
            obj.executivePresidency.stadiumLevel ?? (obj.executivePresidency.isEurope ? 4 : 3),
          trainingLevel:
            obj.executivePresidency.trainingLevel ?? (obj.executivePresidency.isEurope ? 4 : 3),
          youthLevel:
            obj.executivePresidency.youthLevel ?? (obj.executivePresidency.isEurope ? 4 : 3),
          ticketPrice:
            obj.executivePresidency.ticketPrice ?? (obj.executivePresidency.isEurope ? 160 : 85),
          fanSatisfaction: obj.executivePresidency.fanSatisfaction ?? 72,
          coachName: obj.executivePresidency.coachName ?? 'Carlo Ancelotti Jr.',
          coachRating:
            obj.executivePresidency.coachRating ?? (obj.executivePresidency.isEurope ? 88 : 78),
          coachStyle: obj.executivePresidency.coachStyle ?? 'Ofensivo',
          fanActionDoneThisWeek: obj.executivePresidency.fanActionDoneThisWeek ?? false,
        }
      : null,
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
    activePresidentTalk: null,
    activeChildChat: null,
    activeBrandNegotiation: null,
    clubRelations: obj.clubRelations && typeof obj.clubRelations === 'object' ? obj.clubRelations : {},
    clubRelationReasons:
      obj.clubRelationReasons && typeof obj.clubRelationReasons === 'object'
        ? obj.clubRelationReasons
        : {},
    leagueTension: obj.leagueTension ?? 0,
    presidentActionUsedThisWeek: obj.presidentActionUsedThisWeek ?? false,
    coachLastReply: obj.coachLastReply ?? null,
    lastSavedAt: obj.lastSavedAt ?? Date.now(),
    saveSlotId: obj.saveSlotId ?? 'slot_1',
    insolventWeeks: obj.insolventWeeks ?? 0,
  };

  if (migrated.sponsorOffers.length < 4 && migrated.agencySponsors.length < 6) {
    migrated.sponsorOffers = generateAgencySponsorOffers(migrated);
  }

  return pruneStateForSave(migrated);
}

// ===== INDEXEDDB HIGH-CAPACITY MULTI-SLOT PERSISTENCE (5 SLOTS + BACKUP) =====
function openSaveDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdbSlot(
  slotId: string,
  payload: string,
  clearBackup = false
): Promise<boolean> {
  const db = await openSaveDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (clearBackup) {
        // Explicit new career / overwrite / import: wipe stale backups so old career NEVER resurrects!
        store.delete(`${slotId}_backup`);
        if (slotId === 'slot_1') {
          store.delete('primary');
          store.delete('backup');
        }
        store.put(payload, slotId);
      } else {
        const getPrev = store.get(slotId);
        getPrev.onsuccess = () => {
          if (typeof getPrev.result === 'string' && getPrev.result.length > 100) {
            store.put(getPrev.result, `${slotId}_backup`);
          }
          store.put(payload, slotId);
          // Clean up legacy V13 keys once slot_1 is actively saved so they never shadow slot_1
          if (slotId === 'slot_1') {
            store.delete('primary');
            store.delete('backup');
          }
        };
      }
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function writeIdbRawKey(key: string, value: string): Promise<void> {
  const db = await openSaveDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function readIdbKey(key: string): Promise<string | null> {
  const db = await openSaveDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        db.close();
        resolve(typeof req.result === 'string' ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function deleteIdbSlot(slotId: string): Promise<void> {
  const db = await openSaveDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.delete(slotId);
      store.delete(`${slotId}_backup`);
      if (slotId === 'slot_1') {
        store.delete('primary');
        store.delete('backup');
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function buildSlotMeta(state: GameState, slotId: string, savedAt: number): SaveSlotMeta {
  const idx = Math.max(1, SAVE_SLOT_IDS.indexOf(slotId as SaveSlotId) + 1);
  const owned = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId)?.name ?? null
    : state.executivePresidency
      ? state.clubs.find((c) => c.id === state.executivePresidency!.clubId)?.name ??
        state.europeClubs.find((c) => c.id === state.executivePresidency!.clubId)?.name ??
        null
      : null;
  return {
    slotId,
    slotIndex: idx,
    agentName: state.agent.name,
    agencyName: state.agent.agencyName,
    season: state.season,
    week: state.week,
    age: state.agent.age,
    cash: state.agent.cash,
    reputation: state.agent.reputation,
    clientsCount: state.players.filter((p) => p.isClient).length,
    ownedClubName: owned,
    savedAt,
  };
}

function readMetaMap(): Record<string, SaveSlotMeta> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(SLOTS_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMetaMap(map: Record<string, SaveSlotMeta>): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SLOTS_META_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

export function getActiveSlotId(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(ACTIVE_SLOT_KEY);
      if (saved && (SAVE_SLOT_IDS as readonly string[]).includes(saved)) {
        return saved;
      }
    }
  } catch {
    // ignore
  }
  return 'slot_1';
}

export function setActiveSlotId(slotId: string): void {
  if (!(SAVE_SLOT_IDS as readonly string[]).includes(slotId)) return;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    }
  } catch {
    // ignore
  }
  if (typeof indexedDB !== 'undefined') {
    void writeIdbRawKey('__active_slot__', slotId);
  }
}

export async function getActiveSlotIdAsync(): Promise<string> {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(ACTIVE_SLOT_KEY);
      if (saved && (SAVE_SLOT_IDS as readonly string[]).includes(saved)) {
        return saved;
      }
    }
  } catch {
    // ignore
  }
  const idbSlot = await readIdbKey('__active_slot__');
  if (idbSlot && (SAVE_SLOT_IDS as readonly string[]).includes(idbSlot)) {
    return idbSlot;
  }
  return 'slot_1';
}

export function listSaveSlots(): (SaveSlotMeta | null)[] {
  const metaMap = readMetaMap();
  // Auto-detect any localStorage slot save whose metadata wasn't indexed yet
  if (typeof localStorage !== 'undefined') {
    let dirty = false;
    for (const slotId of SAVE_SLOT_IDS) {
      if (!metaMap[slotId]) {
        const raw = localStorage.getItem(getLocalSlotKey(slotId));
        if (raw) {
          try {
            const parsed = migrateGameState(JSON.parse(raw));
            if (parsed) {
              metaMap[slotId] = buildSlotMeta(parsed, slotId, parsed.lastSavedAt ?? Date.now());
              dirty = true;
            }
          } catch {
            // ignore
          }
        }
      }
    }
    if (dirty) writeMetaMap(metaMap);
  }
  return SAVE_SLOT_IDS.map((id) => metaMap[id] ?? null);
}

export async function listSaveSlotsAsync(): Promise<(SaveSlotMeta | null)[]> {
  const metaMap = readMetaMap();
  for (const slotId of SAVE_SLOT_IDS) {
    try {
      // Read ONLY the primary IDB record for this slot (fall back to legacy 'primary' ONLY if slot_1 doesn't exist yet)
      let idbRaw = await readIdbKey(slotId);
      if (!idbRaw && slotId === 'slot_1' && !metaMap.slot_1) {
        idbRaw = await readIdbKey('primary');
      }
      if (idbRaw) {
        const parsed = migrateGameState(JSON.parse(idbRaw));
        if (parsed) {
          const idbSavedAt = parsed.lastSavedAt ?? 0;
          const idbMeta = buildSlotMeta(parsed, slotId, idbSavedAt || Date.now());
          const prev = metaMap[slotId];
          // ONLY replace metadata if missing or strictly NEWER by timestamp (never let an older career shadow a newer one!)
          if (!prev || idbSavedAt > (prev.savedAt ?? 0)) {
            metaMap[slotId] = idbMeta;
          }
        }
      }
    } catch {
      // ignore
    }
  }
  writeMetaMap(metaMap);
  return SAVE_SLOT_IDS.map((id) => metaMap[id] ?? null);
}

export function findFirstEmptySlotId(): string {
  const slots = listSaveSlots();
  const emptyIdx = slots.findIndex((s) => s === null);
  return emptyIdx >= 0 ? SAVE_SLOT_IDS[emptyIdx] : SAVE_SLOT_IDS[0];
}

let lastSaveResult: SaveResult = {
  ok: true,
  bytes: 0,
  savedAt: 0,
  mode: 'local',
};

export function getLastSaveResult(): SaveResult {
  return lastSaveResult;
}

export function saveGameToSlot(
  state: GameState,
  explicitSlotId?: string,
  options?: { clearBackup?: boolean }
): SaveResult {
  const slotId = explicitSlotId ?? state.saveSlotId ?? getActiveSlotId();
  setActiveSlotId(slotId);
  const savedAt = Date.now();
  const compacted = pruneStateForSave({ ...state, saveSlotId: slotId, lastSavedAt: savedAt });
  let payload = JSON.stringify(compacted);
  let localOk = false;
  let errMsg: string | undefined;

  // Update lightweight 5-slot index first (always tiny < 2 KB!)
  const metaMap = readMetaMap();
  metaMap[slotId] = buildSlotMeta(compacted, slotId, savedAt);
  writeMetaMap(metaMap);

  if (typeof localStorage !== 'undefined') {
    const localKey = getLocalSlotKey(slotId);
    try {
      localStorage.setItem(localKey, payload);
      localOk = true;
    } catch (e) {
      // Free space from OTHER localStorage slot copies (IndexedDB still holds ALL 5 slots safely!)
      try {
        for (const otherId of SAVE_SLOT_IDS) {
          if (otherId !== slotId) {
            localStorage.removeItem(getLocalSlotKey(otherId));
          }
        }
        localStorage.setItem(localKey, payload);
        localOk = true;
      } catch {
        // Emergency ultra-compact pass if device storage is extremely tight
        try {
          const ultraCompact: GameState = {
            ...compacted,
            seasonMatches: (compacted.seasonMatches ?? []).slice(-120),
            news: (compacted.news ?? []).slice(0, 25),
            financeLogs: (compacted.financeLogs ?? []).slice(0, 30),
          };
          const smallPayload = JSON.stringify(ultraCompact);
          localStorage.setItem(localKey, smallPayload);
          localOk = true;
          payload = smallPayload;
        } catch {
          errMsg = e instanceof Error ? e.message : 'QuotaExceededError';
        }
      }
    }
  }

  // Always save FULL compacted state to IndexedDB for this exact slot (100+ MB quota across all 5 slots!)
  const hasIdb = typeof indexedDB !== 'undefined';
  if (hasIdb) {
    void writeIdbSlot(slotId, payload, Boolean(options?.clearBackup)).then((idbOk) => {
      if (idbOk) {
        lastSaveResult = {
          ok: true,
          bytes: payload.length,
          savedAt,
          mode: localOk ? 'indexeddb+local' : 'indexeddb',
        };
      }
    });
  }

  lastSaveResult = {
    ok: localOk || hasIdb,
    bytes: payload.length,
    savedAt,
    mode: localOk ? (hasIdb ? 'indexeddb+local' : 'local') : hasIdb ? 'indexeddb' : 'error',
    error: localOk ? undefined : errMsg,
  };
  return lastSaveResult;
}

export function saveGame(state: GameState): SaveResult {
  return saveGameToSlot(state, state.saveSlotId ?? getActiveSlotId());
}

export function loadGameFromSlot(explicitSlotId?: string): GameState | null {
  const slotId = explicitSlotId ?? getActiveSlotId();
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(getLocalSlotKey(slotId));
    if (!raw) return null;
    const m = migrateGameState(JSON.parse(raw));
    return m ? { ...m, saveSlotId: slotId } : null;
  } catch {
    return null;
  }
}

export function loadGame(): GameState | null {
  const activeId = getActiveSlotId();
  const active = loadGameFromSlot(activeId);
  if (active) return active;
  // IMPORTANT V16.1 FIX: If the active slot exists in metadata (meaning it's stored in IndexedDB!),
  // do NOT silently jump to another slot like slot_1! Let async startup load the EXACT active slot!
  const metaMap = readMetaMap();
  if (metaMap[activeId]) {
    return null;
  }
  // Only fall back if active slot truly doesn't exist — pick the MOST RECENTLY SAVED occupied slot!
  const occupied = SAVE_SLOT_IDS.map((id) => ({
    id,
    savedAt: metaMap[id]?.savedAt ?? 0,
    state: loadGameFromSlot(id),
  }))
    .filter((x): x is { id: SaveSlotId; savedAt: number; state: GameState } => Boolean(x.state))
    .sort((a, b) => (b.state.lastSavedAt ?? b.savedAt) - (a.state.lastSavedAt ?? a.savedAt));
  return occupied[0]?.state ?? null;
}

function getProgressRank(s: GameState): number {
  return (s.season ?? 2026) * 1000 + (s.week ?? 1) * 10 + (s.agent?.age ?? 26);
}

/**
 * Pure read of a specific slot across BOTH localStorage and IndexedDB!
 * - Always prefers the NEWEST save by `lastSavedAt` timestamp (never resurrects an older career just because it had a higher season!).
 * - Only touches `_backup` or legacy keys if BOTH primary localStorage and primary IDB are missing/corrupted!
 * - NEVER mutates `activeSlotId` or overwrites storage while reading!
 */
export async function loadGameFromSlotAsync(explicitSlotId?: string): Promise<GameState | null> {
  const slotId = explicitSlotId ?? (await getActiveSlotIdAsync());
  const primaryCandidates: GameState[] = [];

  const fromLocal = loadGameFromSlot(slotId);
  if (fromLocal) primaryCandidates.push(fromLocal);

  try {
    const idbPrimaryRaw = await readIdbKey(slotId);
    if (idbPrimaryRaw) {
      const m = migrateGameState(JSON.parse(idbPrimaryRaw));
      if (m) primaryCandidates.push({ ...m, saveSlotId: slotId });
    }
  } catch {
    // ignore corrupt primary
  }

  // Only inspect backup/legacy keys if NO primary save exists for this slot!
  if (primaryCandidates.length === 0) {
    const fallbackKeys =
      slotId === 'slot_1' ? ['primary', 'slot_1_backup', 'backup'] : [`${slotId}_backup`];
    for (const k of fallbackKeys) {
      try {
        const raw = await readIdbKey(k);
        if (raw) {
          const m = migrateGameState(JSON.parse(raw));
          if (m) {
            primaryCandidates.push({ ...m, saveSlotId: slotId });
            break;
          }
        }
      } catch {
        // ignore corrupt backup
      }
    }
  }

  if (primaryCandidates.length === 0) return null;

  // ALWAYS pick the most recently saved copy (timestamp first, progress rank only as tie-breaker)!
  primaryCandidates.sort((a, b) => {
    const tsDiff = (b.lastSavedAt ?? 0) - (a.lastSavedAt ?? 0);
    if (tsDiff !== 0) return tsDiff;
    return getProgressRank(b) - getProgressRank(a);
  });

  return { ...primaryCandidates[0], saveSlotId: slotId };
}

/**
 * Deterministic startup resolver:
 * 1. Refreshes metadata for all 5 slots from localStorage + IndexedDB.
 * 2. Loads the EXACT last active slot (checked in localStorage + IndexedDB).
 * 3. Only if that slot is genuinely empty/deleted, loads the most recently played slot by `savedAt`.
 */
export async function resolveStartupCareerAsync(): Promise<{
  slotId: string;
  state: GameState | null;
  slots: (SaveSlotMeta | null)[];
}> {
  const slots = await listSaveSlotsAsync();
  const preferredSlotId = await getActiveSlotIdAsync();
  const preferredState = await loadGameFromSlotAsync(preferredSlotId);
  if (preferredState) {
    return { slotId: preferredSlotId, state: preferredState, slots };
  }

  // Preferred slot is empty/deleted -> find the most recently saved occupied slot!
  const rankedSlots = slots
    .filter((m): m is SaveSlotMeta => Boolean(m))
    .sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));

  for (const meta of rankedSlots) {
    const loaded = await loadGameFromSlotAsync(meta.slotId);
    if (loaded) {
      setActiveSlotId(meta.slotId);
      return { slotId: meta.slotId, state: loaded, slots };
    }
  }

  return { slotId: preferredSlotId, state: null, slots };
}

export async function loadBestGameAsync(): Promise<GameState | null> {
  const res = await resolveStartupCareerAsync();
  return res.state;
}

export function deleteSaveSlot(slotId: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(getLocalSlotKey(slotId));
    }
  } catch {
    // ignore
  }
  const metaMap = readMetaMap();
  delete metaMap[slotId];
  writeMetaMap(metaMap);
  void deleteIdbSlot(slotId);

  // If the deleted slot was the active slot, point activeSlotId to the most recent remaining slot (if any)
  if (getActiveSlotId() === slotId) {
    const nextRecent = Object.values(metaMap).sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))[0];
    if (nextRecent) {
      setActiveSlotId(nextRecent.slotId);
    }
  }
}

export function clearSave(): void {
  deleteSaveSlot(getActiveSlotId());
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(pruneStateForSave(state));
}

export function importSaveJson(rawText: string, explicitSlotId?: string): GameState | null {
  try {
    const trimmed = rawText.trim();
    if (!trimmed) return null;
    const parsed = JSON.parse(trimmed);
    const migrated = migrateGameState(parsed);
    if (!migrated) return null;
    const targetSlot = explicitSlotId ?? findFirstEmptySlotId();
    const stamped = { ...migrated, saveSlotId: targetSlot };
    saveGameToSlot(stamped, targetSlot, { clearBackup: true });
    return stamped;
  } catch {
    return null;
  }
}
