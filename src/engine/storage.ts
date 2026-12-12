import { GameState, OFFICE_CONFIG } from './types';
import { createCopaDoBrasil, createEuropeClubs } from './competitions';
import {
  createInitialHaras,
  generateAgencySponsorOffers,
  generateDatingPool,
  generateHorseMarket,
} from './lifestyle';

const SAVE_KEY = 'imperio_da_bola_save_v1';

export function migrateGameState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<GameState>;
  if (!Array.isArray(obj.clubs) || !Array.isArray(obj.players) || !obj.agent) {
    return null;
  }

  const clubs = obj.clubs;
  const europeClubs =
    Array.isArray(obj.europeClubs) && obj.europeClubs.length > 0
      ? obj.europeClubs
      : createEuropeClubs();
  const copaDoBrasil =
    obj.copaDoBrasil && Array.isArray(obj.copaDoBrasil.matches)
      ? obj.copaDoBrasil
      : createCopaDoBrasil(obj.season ?? 2026, clubs);

  const migrated: GameState = {
    version: 2,
    started: obj.started ?? true,
    season: obj.season ?? 2026,
    week: obj.week ?? 1,
    agent: {
      ...obj.agent,
      divorces: obj.agent.divorces ?? 0,
    },
    clubs,
    europeClubs,
    copaDoBrasil,
    players: obj.players,
    offers: Array.isArray(obj.offers) ? obj.offers : [],
    activeEvent: obj.activeEvent ?? null,
    activeNegotiation: obj.activeNegotiation ?? null,
    news: Array.isArray(obj.news) ? obj.news : [],
    financeLogs: Array.isArray(obj.financeLogs) ? obj.financeLogs : [],
    recentMatches: Array.isArray(obj.recentMatches) ? obj.recentMatches : [],
    scheduleA: obj.scheduleA ?? [],
    scheduleB: obj.scheduleB ?? [],
    scoutPoolIds: obj.scoutPoolIds ?? [],
    scoutsRemaining:
      obj.scoutsRemaining ?? OFFICE_CONFIG[obj.agent.officeLevel || 1].scoutsPerWeek,
    ownedClubId: obj.ownedClubId ?? null,
    seasonSummary: obj.seasonSummary ?? null,
    coachMarket: obj.coachMarket ?? [],
    loans: Array.isArray(obj.loans) ? obj.loans : [],
    assets: Array.isArray(obj.assets) ? obj.assets : [],
    haras: obj.haras ?? createInitialHaras(),
    horses: Array.isArray(obj.horses) ? obj.horses : [],
    horseMarket:
      Array.isArray(obj.horseMarket) && obj.horseMarket.length > 0
        ? obj.horseMarket
        : generateHorseMarket(5),
    partner: obj.partner ?? null,
    datingPool:
      Array.isArray(obj.datingPool) && obj.datingPool.length > 0
        ? obj.datingPool
        : generateDatingPool(),
    agencySponsors: Array.isArray(obj.agencySponsors) ? obj.agencySponsors : [],
    sponsorOffers: Array.isArray(obj.sponsorOffers) ? obj.sponsorOffers : [],
  };

  if (migrated.sponsorOffers.length === 0 && migrated.agencySponsors.length < 3) {
    migrated.sponsorOffers = generateAgencySponsorOffers(migrated);
  }

  return migrated;
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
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
