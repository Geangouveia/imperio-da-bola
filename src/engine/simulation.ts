import {
  AgentSkills,
  Club,
  Division,
  GameState,
  MatchRecord,
  OFFICE_CONFIG,
  Offer,
  Player,
  SeasonAwardSummary,
  WEEKS_PER_SEASON,
} from './types';
import {
  clamp,
  formatMoney,
  getAvgRating,
  getClubSquadOvr,
  getDivisionLetter,
  getSeasonPhase,
  isNegotiationBlocked,
  sortLeagueTable,
  uid,
} from './format';
import {
  buildScoutPool,
  calculateMonthlyWage,
  calculatePlayerValue,
  createCoachMarket,
  createYouthProspect,
  generateRoundRobinSchedule,
  pick,
  randInt,
} from './worldGen';
import { buildRetirementEvent, maybeGenerateWeeklyEvent } from './events';
import { addXp, getNegotiationBlockKey } from './negotiation';
import { pruneStateForSave } from './storage';
import {
  createCopaDoBrasil,
  maybeGenerateEuropeOffers,
  simulateCopaRound,
  simulateEuropeWeek,
} from './competitions';
import {
  ASSET_CATALOG,
  buildCheatDiscoveredEvent,
  generateAgencySponsorOffers,
  generateDatingPool,
  generateHorseMarket,
} from './lifestyle';
import {
  evaluateExecutivePresidencyWeekly,
  settleFootballBets,
} from './v3Systems';
import {
  applyEndOfSeasonGlobalAwards,
  generateRichWeeklyPressNews,
  runNationalTeamCallup,
} from './v5Systems';
import {
  getClubOwnershipMinRep,
  processWeeklyVicesAndBankruptcy,
} from './v6Systems';
import {
  buildClubMemberElectionEvent,
  createClubPresidentMarket,
} from './v7Systems';
import {
  computeTicketEconomics,
  processWeeklySideBusinesses,
} from './v8Systems';
import { generateClubSponsorOffersForClub } from './v9Systems';
import {
  buildSponsorCampaignConflictEvent,
  processWeeklyChildrenLife,
} from './v10Systems';
import { maybeBuildSpouseDemandEvent } from './v11Systems';
import {
  getActiveAdvisor,
  maybeBuildPartnerInitiativeEvent,
  recordSeasonEndPlayerSnapshots,
} from './v12Systems';
import {
  createSeasonInternationalTournaments,
  processWeeklyInternationalCups,
} from './v12Competitions';
import { processWeeklyClubOpsAndTalks } from './v13PresidentSystems';
import { maybeBuildChildImmersionEvent } from './v13ChildSystems';
import {
  generateDetailedJournalismAndEffects,
  maybeBuildActivePlayerPartnerEvent,
  tickWeeklyPlayerBrandSponsors,
} from './v14Systems';
import { getPlayerPreferredClubIds } from './v15Systems';

function simulateMatch(
  home: Club,
  away: Club,
  players: Player[],
  division: Division,
  round: number,
  staffBonuses: Record<string, number> = {}
): {
  record: MatchRecord;
  updatedHome: Club;
  updatedAway: Club;
  playerUpdates: Map<string, Partial<Player>>;
} {
  // Include 11 starters + up to 3 substitutes (prioritizing guaranteed starters & eligible clients!)
  const pickMatchdaySquad = (clubId: string): Player[] => {
    const eligible = players
      .filter((p) => p.clubId === clubId && !p.retired && p.injuredWeeks === 0 && !p.refusesToPlay)
      .sort((a, b) => {
        const aStar = (a.guaranteedStarterWeeks ?? 0) > 0 ? 1 : 0;
        const bStar = (b.guaranteedStarterWeeks ?? 0) > 0 ? 1 : 0;
        if (aStar !== bStar) return bStar - aStar;
        if (a.isClient !== b.isClient) return a.isClient ? -1 : 1;
        return b.ovr - a.ovr;
      });
    return eligible.slice(0, 14);
  };
  const homeSquad = pickMatchdaySquad(home.id);
  const awaySquad = pickMatchdaySquad(away.id);

  const homeAvg =
    homeSquad.length > 0
      ? homeSquad.reduce((s, p) => s + p.ovr, 0) / homeSquad.length
      : 60;
  const awayAvg =
    awaySquad.length > 0
      ? awaySquad.reduce((s, p) => s + p.ovr, 0) / awaySquad.length
      : 60;

  const homeSabotaged = homeSquad.some((p) => p.sabotageNextMatch);
  const awaySabotaged = awaySquad.some((p) => p.sabotageNextMatch);

  const homePower =
    homeAvg +
    home.coach.rating * 0.12 +
    home.trainingLevel * 0.45 +
    (staffBonuses[home.id] ?? 0) +
    (home.nextMatchBoost ?? 0) -
    (home.nextMatchPenalty ?? 0) +
    2.4 -
    (homeSabotaged ? 9.5 : 0) +
    (Math.random() * 8 - 4);
  const awayPower =
    awayAvg +
    away.coach.rating * 0.12 +
    away.trainingLevel * 0.45 +
    (staffBonuses[away.id] ?? 0) +
    (away.nextMatchBoost ?? 0) -
    (away.nextMatchPenalty ?? 0) -
    (awaySabotaged ? 9.5 : 0) +
    (Math.random() * 8 - 4);

  const styleModHome =
    home.coach.style === 'Ofensivo' ? 0.35 : home.coach.style === 'Retranca' ? -0.25 : 0;
  const styleModAway =
    away.coach.style === 'Ofensivo' ? 0.35 : away.coach.style === 'Retranca' ? -0.25 : 0;

  const diff = homePower - awayPower;
  const homeExpected = clamp(1.25 + diff * 0.085 + styleModHome, 0.25, 3.4);
  const awayExpected = clamp(0.95 - diff * 0.085 + styleModAway, 0.2, 3.1);

  const sampleGoals = (lambda: number): number => {
    let g = 0;
    for (let i = 0; i < 5; i++) {
      if (Math.random() < lambda / 4.2) g += 1;
    }
    return g;
  };

  const homeGoals = sampleGoals(homeExpected);
  const awayGoals = sampleGoals(awayExpected);

  const homeRes: 'V' | 'E' | 'D' =
    homeGoals > awayGoals ? 'V' : homeGoals === awayGoals ? 'E' : 'D';
  const awayRes: 'V' | 'E' | 'D' =
    awayGoals > homeGoals ? 'V' : awayGoals === homeGoals ? 'E' : 'D';

  const applyTable = (c: Club, gf: number, ga: number, res: 'V' | 'E' | 'D'): Club => ({
    ...c,
    nextMatchBoost: 0,
    nextMatchPenalty: 0,
    table: {
      played: c.table.played + 1,
      won: c.table.won + (res === 'V' ? 1 : 0),
      drawn: c.table.drawn + (res === 'E' ? 1 : 0),
      lost: c.table.lost + (res === 'D' ? 1 : 0),
      gf: c.table.gf + gf,
      ga: c.table.ga + ga,
      points: c.table.points + (res === 'V' ? 3 : res === 'E' ? 1 : 0),
    },
    lastResults: [res, ...c.lastResults].slice(0, 5),
    fanSatisfaction: clamp(
      c.fanSatisfaction + (res === 'V' ? 2 : res === 'D' ? -2 : 0),
      15,
      100
    ),
  });

  const playerUpdates = new Map<string, Partial<Player>>();

  const assignSquadStats = (
    squad: Player[],
    goalsScored: number,
    goalsConceded: number,
    res: 'V' | 'E' | 'D',
    opponentShort: string,
    isHome: boolean
  ) => {
    const goalCount = new Map<string, number>();
    const assistCount = new Map<string, number>();

    const attackers = squad.filter((p) => p.position === 'ATA' || p.position === 'MEI');
    const scorersPool = attackers.length > 0 ? attackers : squad;

    for (let g = 0; g < goalsScored; g++) {
      if (scorersPool.length === 0) break;
      const weighted = scorersPool.flatMap((p) => {
        const base = p.position === 'ATA' ? 3 : p.position === 'MEI' ? 2 : 1;
        const motBonus = (p.motivatedWeeks ?? 0) > 0 ? 2 : 0;
        const crisisPenalty = p.substanceStatus === 'drugs' || p.substanceStatus === 'gambling' ? -1 : 0;
        const count = Math.max(1, base + motBonus + crisisPenalty);
        return Array(count).fill(p) as Player[];
      });
      const scorer = pick(weighted);
      goalCount.set(scorer.id, (goalCount.get(scorer.id) ?? 0) + 1);

      const assisters = squad.filter((p) => p.id !== scorer.id && p.position !== 'GOL');
      if (assisters.length > 0 && Math.random() < 0.72) {
        const assister = pick(assisters);
        assistCount.set(assister.id, (assistCount.get(assister.id) ?? 0) + 1);
      }
    }

    const scoreStr = isHome
      ? `${goalsScored}x${goalsConceded}`
      : `${goalsConceded}x${goalsScored}`;

    for (const p of squad) {
      const g = goalCount.get(p.id) ?? 0;
      const a = assistCount.get(p.id) ?? 0;
      const motRatingBoost =
        ((p.motivatedWeeks ?? 0) > 0 ? 0.55 : 0) +
        ((p.guaranteedStarterWeeks ?? 0) > 0 ? 0.45 : 0);
      const crisisRatingDrop =
        p.substanceStatus === 'drugs' || p.substanceStatus === 'gambling' || p.substanceStatus === 'burnout'
          ? -0.6
          : 0;
      const baseRating =
        6.3 +
        motRatingBoost +
        crisisRatingDrop +
        (res === 'V' ? 0.45 : res === 'D' ? -0.35 : 0.05) +
        g * 0.9 +
        a * 0.5 +
        (Math.random() * 1.2 - 0.6);
      const rating = p.sabotageNextMatch
        ? 4.2
        : clamp(Number(baseRating.toFixed(1)), 5.0, 9.8);
      const injured = Math.random() < 0.012 ? randInt(2, 4) : 0;

      const matchLog = {
        round,
        opponent: opponentShort,
        score: scoreStr,
        result: res,
        goals: g,
        assists: a,
        rating,
        isHome,
      };
      const prevLogs = p.recentMatchLogs ?? [];

      playerUpdates.set(p.id, {
        sabotageNextMatch: false,
        seasonStats: {
          matches: p.seasonStats.matches + 1,
          goals: p.seasonStats.goals + g,
          assists: p.seasonStats.assists + a,
          ratingSum: Number((p.seasonStats.ratingSum + rating).toFixed(1)),
        },
        careerMatches: p.careerMatches + 1,
        careerGoals: p.careerGoals + g,
        careerAssists: (p.careerAssists ?? 0) + a,
        recentMatchLogs: [matchLog, ...prevLogs].slice(0, 10),
        form: clamp(p.form + (rating >= 7.2 ? 4 : rating <= 5.9 ? -4 : 0), 30, 100),
        morale: clamp(p.morale + (res === 'V' ? 2 : res === 'D' ? -2 : 0) + g * 2, 20, 100),
        injuredWeeks: injured > 0 ? injured : p.injuredWeeks,
      });
    }
  };

  assignSquadStats(homeSquad, homeGoals, awayGoals, homeRes, away.shortName, true);
  assignSquadStats(awaySquad, awayGoals, homeGoals, awayRes, home.shortName, false);

  return {
    record: { homeId: home.id, awayId: away.id, homeGoals, awayGoals, division, round },
    updatedHome: applyTable(home, homeGoals, awayGoals, homeRes),
    updatedAway: applyTable(away, awayGoals, homeGoals, awayRes),
    playerUpdates,
  };
}

function generateClientOffers(state: GameState): Offer[] {
  const phase = getSeasonPhase(state.week);
  const activeOffers = state.offers.filter((o) => {
    if (o.expiresWeek < state.week) return false;
    // Drop expired transfer offers when transfer window closes (unless free_agent or renewal)
    if (!phase.isWindowOpen && (o.kind === 'transfer' || o.kind === 'europe_transfer')) {
      return false;
    }
    return true;
  });
  const newOffers: Offer[] = [...activeOffers];

  const clients = state.players.filter((p) => p.isClient && !p.retired && p.injuredWeeks === 0);

  for (const client of clients) {
    const existingForClient = newOffers.filter((o) => o.playerId === client.id).length;
    if (existingForClient >= 2) continue;

    // REALISTIC CONTRACT RENEWAL: Club only offers renewal near contract end (<= 24 weeks / ~9 months left!)
    if (
      client.clubId &&
      client.contractWeeksLeft <= 24 &&
      !isNegotiationBlocked(state, getNegotiationBlockKey('renewal', client.id, client.clubId)) &&
      Math.random() < 0.42
    ) {
      const club = state.clubs.find((c) => c.id === client.clubId);
      if (club) {
        newOffers.push({
          id: uid('off'),
          kind: 'renewal',
          playerId: client.id,
          fromClubId: club.id,
          toClubId: club.id,
          transferFee: 0,
          monthlyWage: Math.round((client.monthlyWage * 1.18) / 2_000) * 2_000,
          contractSeasons: 3,
          signOnBonus: Math.max(20_000, Math.round((client.marketValue * 0.03) / 10_000) * 10_000),
          commissionPct: client.commissionPct,
          expiresWeek: state.week + 3,
          createdWeek: state.week,
        });
        continue;
      }
    }

    // STRICT TRANSFER WINDOWS: Contracted players ONLY receive transfer offers during open windows!
    // Free agents (clubId === null) can receive offers anytime!
    const offerChance = !client.clubId
      ? 0.58
      : phase.isWindowOpen
        ? 0.36 + (client.form >= 76 ? 0.14 : 0)
        : 0;

    if (offerChance > 0 && Math.random() < offerChance) {
      const suitableClubs = state.clubs.filter((c) => {
        if (c.id === client.clubId) return false;
        if (c.id === state.ownedClubId) return false;
        if (isNegotiationBlocked(state, getNegotiationBlockKey('transfer', client.id, c.id))) {
          return false;
        }
        const targetDiv: Division = client.ovr >= 72 ? 1 : client.ovr >= 64 ? 2 : client.ovr >= 58 ? 3 : 4;
        if (client.ovr >= 75 && c.division !== 1) return false;
        if (client.ovr <= 62 && c.division === 1 && client.pot < 84) return false;
        if (client.clubId && c.cash < client.marketValue * 0.75) return false;
        return c.division === targetDiv || Math.random() < 0.3;
      });

      if (suitableClubs.length > 0) {
        // V15: Give real chance for a player's DREAM CLUB to make an offer so the agent faces authentic career choices!
        const prefIds = getPlayerPreferredClubIds(state, client);
        const dreamCandidates = suitableClubs.filter((c) => prefIds.includes(c.id));
        const buyer =
          dreamCandidates.length > 0 && Math.random() < 0.42
            ? pick(dreamCandidates)
            : pick(suitableClubs);
        const fee = client.clubId
          ? Math.round((client.marketValue * (0.95 + Math.random() * 0.28)) / 50_000) * 50_000
          : 0;
        const wage = calculateMonthlyWage(Math.max(client.ovr + 1, 60), buyer.division);

        newOffers.push({
          id: uid('off'),
          kind: client.clubId ? 'transfer' : 'free_agent',
          playerId: client.id,
          fromClubId: client.clubId,
          toClubId: buyer.id,
          transferFee: fee,
          monthlyWage: wage,
          contractSeasons: randInt(2, 4),
          signOnBonus: Math.max(15_000, Math.round((Math.max(fee, client.marketValue) * 0.04) / 10_000) * 10_000),
          commissionPct: client.commissionPct,
          expiresWeek: state.week + 3,
          createdWeek: state.week,
        });
      }
    }
  }

  return newOffers;
}

export function computeSeasonSummary(state: GameState): SeasonAwardSummary {
  const tableA = sortLeagueTable(state.clubs.filter((c) => c.division === 1));
  const tableB = sortLeagueTable(state.clubs.filter((c) => c.division === 2));

  const serieAChampionId = tableA[0].id;
  const serieBChampionId = tableB[0].id;
  const promotedIds = tableB.slice(0, 3).map((c) => c.id);
  const relegatedIds = tableA.slice(-3).map((c) => c.id);

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));

  const divAPlayers = state.players.filter(
    (p) => p.clubId && clubMap.get(p.clubId)?.division === 1
  );
  const divBPlayers = state.players.filter(
    (p) => p.clubId && clubMap.get(p.clubId)?.division === 2
  );

  const topA = [...divAPlayers].sort((a, b) => b.seasonStats.goals - a.seasonStats.goals)[0];
  const topB = [...divBPlayers].sort((a, b) => b.seasonStats.goals - a.seasonStats.goals)[0];
  const mvpA = [...divAPlayers]
    .filter((p) => p.seasonStats.matches >= 10)
    .sort((a, b) => getAvgRating(b) - getAvgRating(a))[0] ?? topA;

  const clients = state.players.filter((p) => p.isClient);
  const clientHighlights = clients.map((c) => {
    const estDelta =
      c.age <= 23 && c.ovr < c.pot
        ? randInt(1, Math.min(4, c.pot - c.ovr))
        : c.age >= 31
          ? -randInt(1, 2)
          : 0;
    return {
      name: c.name,
      ovrDelta: estDelta,
      newOvr: clamp(c.ovr + estDelta, 50, 94),
      goals: c.seasonStats.goals,
      value: c.marketValue,
    };
  });

  let ownedClubSummary: SeasonAwardSummary['ownedClubSummary'];
  if (state.ownedClubId) {
    const club = clubMap.get(state.ownedClubId);
    if (club) {
      const divTable = club.division === 1 ? tableA : tableB;
      const pos = divTable.findIndex((c) => c.id === club.id) + 1;
      let status = 'Temporada regular';
      let dividend = 120_000;
      if (club.division === 1 && pos === 1) {
        status = 'CAMPEÃO BRASILEIRO!';
        dividend = 1_500_000;
      } else if (club.division === 1 && pos <= 4) {
        status = 'Classificado no G4!';
        dividend = 650_000;
      } else if (club.division === 1 && pos >= 10) {
        status = 'Rebaixado à Série B';
        dividend = 0;
      } else if (club.division === 2 && pos === 1) {
        status = 'CAMPEÃO DA SÉRIE B + ACESSO!';
        dividend = 750_000;
      } else if (club.division === 2 && pos <= 3) {
        status = 'ACESSO CONQUISTADO À SÉRIE A!';
        dividend = 480_000;
      }
      ownedClubSummary = {
        clubName: club.name,
        division: club.division,
        position: pos,
        status,
        dividend,
      };
    }
  }

  return {
    season: state.season,
    serieAChampionId,
    serieBChampionId,
    copaChampionId: state.copaDoBrasil.championId,
    promotedIds,
    relegatedIds,
    topScorerA: {
      playerId: topA?.id ?? '',
      name: topA?.name ?? 'N/A',
      clubName: topA?.clubId ? clubMap.get(topA.clubId)?.name ?? '' : '',
      goals: topA?.seasonStats.goals ?? 0,
    },
    topScorerB: {
      playerId: topB?.id ?? '',
      name: topB?.name ?? 'N/A',
      clubName: topB?.clubId ? clubMap.get(topB.clubId)?.name ?? '' : '',
      goals: topB?.seasonStats.goals ?? 0,
    },
    mvpA: {
      playerId: mvpA?.id ?? '',
      name: mvpA?.name ?? 'N/A',
      clubName: mvpA?.clubId ? clubMap.get(mvpA.clubId)?.name ?? '' : '',
      avgRating: mvpA ? getAvgRating(mvpA) : 7.0,
    },
    clientHighlights,
    ownedClubSummary,
  };
}

export function advanceWeek(state: GameState): GameState {
  if (
    state.activeEvent ||
    state.activeNegotiation ||
    state.seasonSummary ||
    (state.activePlayerChat && state.activePlayerChat.context === 'wage_debate') ||
    (state.activeF1Race && state.activeF1Race.stage !== 'finished')
  ) {
    return state;
  }

  // End of season ceremony trigger + Global Awards (World Best Player, Revelação, Luva de Ouro -> huge value surges!)
  if (state.week >= WEEKS_PER_SEASON) {
    const awards = applyEndOfSeasonGlobalAwards(state);
    const updatedForSummary = { ...state, players: awards.players };
    const summary = computeSeasonSummary(updatedForSummary);
    return {
      ...updatedForSummary,
      seasonSummary: {
        ...summary,
        worldBestPlayer: awards.worldBestPlayer,
        bestYoungPlayer: awards.bestYoungPlayer,
        bestGoalkeeper: awards.bestGoalkeeper,
        premierChampion: awards.premierChampion,
        laLigaChampion: awards.laLigaChampion,
        bundesligaChampion: awards.bundesligaChampion,
        serieAItaliaChampion: awards.serieAItaliaChampion,
        saudiChampion: awards.saudiChampion,
        mlsChampion: awards.mlsChampion,
      },
    };
  }

  const nextWeek = state.week + 1;
  const phase = getSeasonPhase(nextWeek);

  let clubs = [...state.clubs];
  let players = state.players.map((p) => ({
    ...p,
    talkedThisWeek: false,
    offeredThisWeek: false,
    injuredWeeks: Math.max(0, p.injuredWeeks - 1),
    contractWeeksLeft: p.clubId ? Math.max(0, p.contractWeeksLeft - 1) : 0,
  }));

  let recentMatches: MatchRecord[] = [];
  let news = [...state.news];
  let financeLogs = [...state.financeLogs];

  // 1. Simulate league matches if match round!
  if (phase.matchRound !== null) {
    const roundIdx = phase.matchRound - 1;
    const clubMap = new Map(clubs.map((c) => [c.id, c]));
    const allPlayerUpdates = new Map<string, Partial<Player>>();

    const runFixtures = (fixtures: [string, string][] | undefined, div: Division) => {
      if (!fixtures) return;
      for (const [homeId, awayId] of fixtures) {
        const home = clubMap.get(homeId);
        const away = clubMap.get(awayId);
        if (!home || !away) continue;
        const result = simulateMatch(
          home,
          away,
          players,
          div,
          phase.matchRound!,
          state.clubStaffBonuses ?? {}
        );
        clubMap.set(homeId, result.updatedHome);
        clubMap.set(awayId, result.updatedAway);
        recentMatches.push(result.record);
        result.playerUpdates.forEach((upd, pid) => allPlayerUpdates.set(pid, upd));
      }
    };

    runFixtures(state.scheduleA[roundIdx], 1);
    runFixtures(state.scheduleB[roundIdx], 2);
    runFixtures(state.scheduleC[roundIdx], 3);
    runFixtures(state.scheduleD[roundIdx], 4);

    clubs = Array.from(clubMap.values());
    players = players.map((p) => {
      const upd = allPlayerUpdates.get(p.id);
      return upd ? { ...p, ...upd } : p;
    });

    // Publish round headline if owned/presided club or big upset
    const managedId = state.ownedClubId ?? (!state.executivePresidency?.isEurope ? state.executivePresidency?.clubId : null);
    if (managedId) {
      const myMatch = recentMatches.find(
        (m) => m.homeId === managedId || m.awayId === managedId
      );
      if (myMatch) {
        const h = clubMap.get(myMatch.homeId)!;
        const a = clubMap.get(myMatch.awayId)!;
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: nextWeek,
            category: 'clube' as const,
            headline: `Rodada ${phase.matchRound}: ${h.shortName} ${myMatch.homeGoals} x ${myMatch.awayGoals} ${a.shortName}`,
            body: `Pela Série ${getDivisionLetter(myMatch.division)}, o seu clube entrou em campo sob os olhos da torcida.`,
          },
          ...news,
        ];
      }
    } else if (phase.matchRound === 11 || phase.matchRound === 22) {
      const leaderA = sortLeagueTable(clubs.filter((c) => c.division === 1))[0];
      const leaderB = sortLeagueTable(clubs.filter((c) => c.division === 2))[0];
      news = [
        {
          id: uid('news'),
          season: state.season,
          week: nextWeek,
          category: 'rodada',
          highlight: true,
          headline:
            phase.matchRound === 22
              ? `FIM DE CAMPEONATO! ${leaderA.name} conquista a Série A!`
              : `Fim do 1º Turno: ${leaderA.name} lidera a Série A`,
          body:
            phase.matchRound === 22
              ? `${leaderA.name} levantou a taça da elite e o ${leaderB.name} foi campeão da Série B! Janela pós-temporada aberta.`
              : `Na Série B, o ${leaderB.name} fecha o primeiro turno na liderança. Janela do meio do ano abre na próxima semana!`,
        },
        ...news,
      ];
    }
  }

  // 2. Expiring contracts turn into Free Agents + decrement blocked-dream frustration weeks
  players = players.map((p) => {
    let nextP = p;
    if (nextP.clubId && nextP.contractWeeksLeft === 0) {
      nextP = { ...nextP, clubId: null };
    }
    if ((nextP.transferFrustrationWeeks ?? 0) > 0) {
      const rem = (nextP.transferFrustrationWeeks ?? 0) - 1;
      nextP = {
        ...nextP,
        transferFrustrationWeeks: rem,
        refusesToPlay: rem > 0,
        frustratedClubName: rem > 0 ? nextP.frustratedClubName : undefined,
      };
    }
    if ((nextP.guaranteedStarterWeeks ?? 0) > 0) {
      nextP = {
        ...nextP,
        guaranteedStarterWeeks: Math.max(0, (nextP.guaranteedStarterWeeks ?? 0) - 1),
      };
    }
    return nextP;
  });

  // 3. Weekly Agency Finances (uses exact negotiated % on each brand sponsor contract!)
  const clients = players.filter((p) => p.isClient);
  const salaryCommWeekly = Math.round(
    clients.reduce(
      (sum, c) => sum + (c.clubId ? (c.monthlyWage * (c.commissionPct / 100)) / 5 : 0),
      0
    )
  );
  const sponsorCommWeekly = Math.round(
    clients.reduce((sum, c) => {
      if (c.brandSponsors && c.brandSponsors.length > 0) {
        const fromBrands = c.brandSponsors.reduce(
          (bSum, d) => bSum + (d.monthlyValue * ((d.agentCommissionPct ?? c.commissionPct) / 100)) / 4,
          0
        );
        return sum + fromBrands;
      }
      return sum + (c.monthlySponsor * (c.commissionPct / 100)) / 4;
    }, 0)
  );

  // Minority share dividends
  const shareDividends = Math.round(
    clubs.reduce((sum, c) => {
      if (c.sharesOwned > 0 && c.sharesOwned < 100) {
        const weeklyClubProfit = c.division === 1 ? 45_000 + c.prestige * 550 : 18_000 + c.prestige * 250;
        return sum + weeklyClubProfit * (c.sharesOwned / 100);
      }
      return sum;
    }, 0)
  );

  const officeCost = state.agent.agencyResigned
    ? 0
    : OFFICE_CONFIG[state.agent.officeLevel].weeklyCost;
  const mgmtDiscount = Math.min(0.35, state.agent.skills.management * 0.035);
  const finalOfficeCost = Math.round(officeCost * (1 - mgmtDiscount));

  // V2: Lifestyle rents, upkeeps, haras upkeep, agency sponsors, and bank loan installments!
  const assetRent = state.assets.reduce((s, a) => s + a.weeklyRent, 0);
  const assetUpkeep = state.assets.reduce((s, a) => s + a.weeklyUpkeep, 0);
  const harasUpkeep = state.haras.owned ? state.haras.weeklyUpkeep : 0;
  const bettingCoProfit = state.bettingCompany?.owned ? state.bettingCompany.weeklyProfit : 0;
  const f1Net = state.racingTeam?.owned
    ? state.racingTeam.weeklySponsor - state.racingTeam.weeklyUpkeep
    : 0;
  const natTeamSalary = state.nationalTeamPresidency?.weeklySalary ?? 0;
  const advisorWage = getActiveAdvisor(state).weeklySalary;
  const staffWages = (state.agent.staff ?? []).reduce((s, st) => s + st.weeklySalary, 0);
  const staffCommercialIncome = (state.agent.staff ?? []).reduce(
    (s, st) => s + (st.weeklyIncomeBonus ?? 0),
    0
  );
  const extraStaffScouts = (state.agent.staff ?? []).reduce(
    (sum, st) =>
      sum +
      (st.role === 'Embaixador & Sócio'
        ? 2
        : st.role === 'Olheiro Ex-Atleta' || st.role === 'Assistente Executivo'
          ? 1
          : 0),
    0
  );

  let sponsorAgencyIncome = 0;
  const nextAgencySponsors = state.agencySponsors
    .map((sp) => {
      sponsorAgencyIncome += sp.weeklyIncome;
      return { ...sp, weeksRemaining: sp.weeksRemaining - 1 };
    })
    .filter((sp) => sp.weeksRemaining > 0);

  let loanPaymentsTotal = 0;
  let repLoanPenalty = 0;
  const nextLoans = state.loans
    .map((loan) => {
      const weeklyInterest = Math.round(loan.remainingBalance * loan.weeklyInterestRate);
      const scheduledPrincipal = Math.round(loan.principal / loan.totalWeeks);
      const totalDue = Math.min(
        loan.remainingBalance + weeklyInterest,
        scheduledPrincipal + weeklyInterest
      );
      loanPaymentsTotal += totalDue;
      const nextBal = Math.max(0, loan.remainingBalance + weeklyInterest - totalDue);
      const nextWeeks = Math.max(0, loan.weeksRemaining - 1);
      if (nextWeeks === 0 && nextBal > 0) {
        repLoanPenalty += 2;
      }
      return {
        ...loan,
        remainingBalance: nextBal,
        weeksRemaining: nextWeeks,
      };
    })
    .filter((l) => l.remainingBalance > 0);

  const netAgencyWeekly =
    salaryCommWeekly +
    sponsorCommWeekly +
    sponsorAgencyIncome +
    staffCommercialIncome +
    bettingCoProfit +
    f1Net +
    natTeamSalary +
    shareDividends +
    assetRent -
    finalOfficeCost -
    staffWages -
    advisorWage -
    assetUpkeep -
    harasUpkeep -
    loanPaymentsTotal;

  if (nextWeek % 4 === 0 || Math.abs(netAgencyWeekly) >= 15_000) {
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: nextWeek,
        label: `Balanço semanal (Receitas${loanPaymentsTotal > 0 ? ' - Banco' : ''} - Custos)`,
        amount: netAgencyWeekly,
        scope: 'agency' as const,
      },
      ...financeLogs,
    ];
  }

  // 4. Owned Club(s) Weekly Finances (Multi-Club Holding!)
  const ownedSet = new Set(
    state.ownedClubIds?.length ? state.ownedClubIds : state.ownedClubId ? [state.ownedClubId] : []
  );
  if (ownedSet.size > 0) {
    clubs = clubs.map((c) => {
      if (!ownedSet.has(c.id)) return c;
      const squad = players.filter((p) => p.clubId === c.id);
      const presWageWeekly = c.president ? Math.round(c.president.monthlyWage / 4) : 0;
      const weeklyWages = Math.round(
        squad.reduce((s, p) => s + p.monthlyWage / 4, 0) + c.coach.monthlyWage / 4 + presWageWeekly
      );
      const presMult = 1 + (c.president?.commercialBonus ?? 0);
      const ticketEco = computeTicketEconomics(c);
      const promoBoost =
        (c.ticketPromoBoostWeeks ?? 0) > 0
          ? Math.round((30_000 + c.stadiumLevel * 26_000) * presMult)
          : 0;
      const playedHome = recentMatches.some((m) => m.homeId === c.id);
      const matchdayRevenue = playedHome
        ? ticketEco.matchdayRevenue
        : Math.round((c.division === 1 ? 28_000 : 14_000) * c.stadiumLevel * presMult);

      const dealsWeekly = (c.sponsorDeals ?? []).reduce((s, d) => s + d.weeklyIncome, 0);
      const sponsorWithPres = Math.round(
        (c.weeklySponsor + (c.weeklyPromoIncome ?? 0) + dealsWeekly) * presMult
      );
      const clubNet = matchdayRevenue + promoBoost + sponsorWithPres - weeklyWages;
      if (playedHome || nextWeek % 4 === 0) {
        financeLogs = [
          {
            id: uid('fin'),
            season: state.season,
            week: nextWeek,
            label: playedHome
              ? `Bilheteria (${ticketEco.occupancyPct}% • R$${ticketEco.price}) + Patrocínios - Folha (${c.shortName})`
              : `Balanço semanal do clube (${c.shortName})`,
            amount: clubNet,
            scope: 'club' as const,
          },
          ...financeLogs,
        ];
      }
      const nextFanSat = clamp(
        c.fanSatisfaction +
          (playedHome ? ticketEco.weeklyFanDelta : 0) +
          (c.president && nextWeek % 4 === 0 ? c.president.fanBonus : 0),
        10,
        100
      );

      // V9: Advance New Stadium Construction weekly until inauguration!
      let nextProject = c.newStadiumProject ?? null;
      let nextCustomName = c.customStadiumName;
      let nextCustomCap = c.customStadiumCapacity;
      let nextStadLv = c.stadiumLevel;
      let nextVal = c.valuation;
      if (nextProject && nextProject.stage === 'building') {
        const rem = nextProject.weeksRemaining - 1;
        if (rem <= 0) {
          nextCustomName = nextProject.arenaName;
          nextCustomCap = nextProject.targetCapacity;
          nextStadLv = 5;
          nextVal = c.valuation + Math.round(nextProject.buildCost * 0.95);
          nextProject = { ...nextProject, stage: 'completed', weeksRemaining: 0 };
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: nextWeek,
              category: 'clube' as const,
              highlight: true,
              headline: `INAUGURAÇÃO HISTÓRICA! ${nextCustomName} (${nextCustomCap.toLocaleString('pt-BR')} lugares) abre as portas no ${c.name}!`,
              body: `A nova arena própria do ${c.name} foi concluída! A capacidade do estádio explodiu e o valor de mercado do clube disparou!`,
            },
            ...news,
          ];
        } else {
          nextProject = { ...nextProject, weeksRemaining: rem };
        }
      }

      return {
        ...c,
        cash: c.cash + clubNet,
        valuation: nextVal,
        stadiumLevel: nextStadLv,
        customStadiumName: nextCustomName,
        customStadiumCapacity: nextCustomCap,
        newStadiumProject: nextProject,
        ticketPromoBoostWeeks: Math.max(0, (c.ticketPromoBoostWeeks ?? 0) - 1),
        fanSatisfaction: nextFanSat,
      };
    });
  }

  // 5. Mid-season OVR growth for hot young players & Loyalty check for clients
  let clientsLost = state.agent.clientsLost;
  players = players.map((p) => {
    let nextP =
      (p.motivatedWeeks ?? 0) > 0
        ? { ...p, motivatedWeeks: Math.max(0, (p.motivatedWeeks ?? 0) - 1) }
        : p;
    // Young players with good form (or motivated by agent!) can tick +1 OVR during the season
    const growthChance = (p.motivatedWeeks ?? 0) > 0 ? 0.16 : 0.06;
    if (p.age <= 24 && p.ovr < p.pot && p.form >= 74 && Math.random() < growthChance) {
      const club = clubs.find((c) => c.id === p.clubId);
      const ctBonus = club ? club.trainingLevel * 0.015 : 0;
      if (Math.random() < 0.45 + ctBonus) {
        const newOvr = p.ovr + 1;
        nextP = {
          ...nextP,
          ovr: newOvr,
          marketValue: calculatePlayerValue(newOvr, p.pot, p.age),
        };
      }
    }

    // Alcohol problem weekly drift
    if (nextP.alcoholStatus === 'severe') {
      nextP = {
        ...nextP,
        form: clamp(nextP.form - 4, 20, 100),
        morale: clamp(nextP.morale - 3, 15, 100),
      };
    }

    // Client loyalty check
    if (nextP.isClient) {
      let loyaltyDelta = 0;
      if (!nextP.clubId) loyaltyDelta -= 3; // Unemployed client gets impatient!
      if (nextP.morale < 45) loyaltyDelta -= 2;
      if (nextP.morale >= 80) loyaltyDelta += 1;
      const newLoyalty = clamp(nextP.loyalty + loyaltyDelta, 0, 100);
      if (newLoyalty <= 12 && Math.random() < 0.45) {
        clientsLost += 1;
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: nextWeek,
            category: 'bastidores',
            highlight: true,
            headline: `${nextP.name} rompe contrato com ${state.agent.agencyName}!`,
            body: `Insatisfeito com os rumos da carreira, o atleta decidiu encerrar o vínculo com ${state.agent.name}.`,
          },
          ...news,
        ];
        return { ...nextP, isClient: false, loyalty: 50 };
      }
      return { ...nextP, loyalty: newLoyalty };
    }
    return nextP;
  });

  // 6. Refresh window announcements & scout pool every 4 weeks
  if (nextWeek === 16) {
    news = [
      {
        id: uid('news'),
        season: state.season,
        week: nextWeek,
        category: 'mercado',
        highlight: true,
        headline: 'Janela do Meio de Temporada ABERTA!',
        body: 'Clubes vão às compras nas próximas 3 semanas. Hora de lucrar com transferências!',
      },
      ...news,
    ];
  }

  // V9: Update Europe Leagues, distribute European goals/assists AND save weekly European match scores!
  let nextEuropeClubs = state.europeClubs;
  let europeRecentMatches = state.europeRecentMatches ?? [];
  if (phase.matchRound !== null) {
    const euroSim = simulateEuropeWeek(state.europeClubs, players);
    nextEuropeClubs = euroSim.europeClubs;
    players = euroSim.players;
    europeRecentMatches = euroSim.recentMatches;
  }

  const nextHorses = state.horses.map((h) => ({
    ...h,
    trainedThisWeek: false,
    racedThisWeek: false,
    mood: clamp(h.mood + randInt(-3, 3), 50, 100),
  }));

  let nextPartner = state.partner
    ? {
        ...state.partner,
        weeksTogether: state.partner.weeksTogether + 1,
        datedThisWeek: false,
        affection: clamp(
          state.partner.affection + (state.partner.datedThisWeek ? 0 : -2),
          10,
          100
        ),
      }
    : null;

  const betSponsoredSet = new Set(state.bettingCompany?.sponsoredPlayerIds ?? []);
  players = players.map((p) => {
    if (p.retired) return p;
    if (p.isClient || betSponsoredSet.has(p.id)) {
      const currF = p.friendship ?? (p.isClient ? Math.round(p.loyalty * 0.55) : 25);
      return {
        ...p,
        friendship: clamp(currF + (p.isClient ? 2 : 1), 0, 100),
      };
    }
    return p;
  });

  const nextPfWeeks = Math.max(0, (state.agent.pfProtectionWeeks ?? 0) - 1);

  let nextState: GameState = {
    ...state,
    week: nextWeek,
    agent: {
      ...state.agent,
      cash: state.agent.cash + netAgencyWeekly,
      reputation: clamp(state.agent.reputation - repLoanPenalty, 0, 100),
      pfProtectionWeeks: nextPfWeeks,
      pfBribedOfficerName: nextPfWeeks > 0 ? state.agent.pfBribedOfficerName : null,
      totalCommissions: state.agent.totalCommissions + salaryCommWeekly + sponsorCommWeekly,
      clientsLost,
    },
    clubs,
    europeClubs: nextEuropeClubs,
    europeRecentMatches,
    clubSponsorOffers:
      state.ownedClubId && ((state.clubSponsorOffers?.length ?? 0) < 3 || nextWeek % 6 === 1)
        ? generateClubSponsorOffersForClub(
            clubs.find((c) => c.id === state.ownedClubId) ?? clubs[0]
          )
        : state.clubSponsorOffers ?? [],
    players,
    loans: nextLoans,
    horses: nextHorses,
    horseMarket: nextWeek % 5 === 1 ? generateHorseMarket(6) : state.horseMarket,
    partner: nextPartner,
    agencySponsors: nextAgencySponsors,
    sponsorOffers:
      nextWeek % 6 === 1 ? generateAgencySponsorOffers({ ...state, agencySponsors: nextAgencySponsors }) : state.sponsorOffers,
    recentMatches,
    seasonMatches: [...(state.seasonMatches ?? []), ...recentMatches],
    news: news.slice(0, 45),
    financeLogs: financeLogs.slice(0, 60),
    scoutsRemaining: OFFICE_CONFIG[state.agent.officeLevel].scoutsPerWeek + extraStaffScouts,
    scoutPoolIds:
      nextWeek % 4 === 1
        ? buildScoutPool(
            players.filter((p) => !isNegotiationBlocked(state, getNegotiationBlockKey('sign_client', p.id, null))),
            8
          )
        : state.scoutPoolIds,
    coachMarket: nextWeek % 8 === 1 ? createCoachMarket() : state.coachMarket,
    clubEventUsedThisWeek: false,
    horseBetDoneThisWeek: false,
    partyHostedThisWeek: false,
    lotteryPlayedThisWeek: false,
    f1BetDoneThisWeek: false,
    randomTrainingDoneThisWeek: false,
    pfBribedThisWeek: false,
    giftedPlayerIdsThisWeek: [],
    presidentActionUsedThisWeek: false,
    leagueTension: Math.max(0, (state.leagueTension ?? 0) - 2),
    racingTeam: state.racingTeam
      ? {
          ...state.racingTeam,
          racedThisWeek: false,
          cars: state.racingTeam.cars.map((car) => ({ ...car, upgradedThisWeek: false })),
        }
      : state.racingTeam,
    nationalTeamPresidency: state.nationalTeamPresidency
      ? { ...state.nationalTeamPresidency, friendlyDoneThisWeek: false }
      : null,
  };

  // V8: Process weekly Side Businesses (profit/loss, attention decay & business bankruptcy!)
  nextState = processWeeklySideBusinesses(nextState);

  // V10: Process weekly Children Life (tuition, attention, upbringing, addiction crises, agency support!)
  nextState = processWeeklyChildrenLife(nextState);

  // V6/V10: Process personal vices (alcohol/smoking/drugs/gambling) & bankruptcy check!
  nextState = processWeeklyVicesAndBankruptcy(nextState);
  if (nextState.bankrupt) {
    return nextState;
  }

  // Settle ImpérioBet Football Bets from simulated round!
  nextState = settleFootballBets(nextState, recentMatches);

  // Evaluate Executive Presidency (Manchester City / Real Madrid / Flamengo) — pays salary & checks firing!
  nextState = evaluateExecutivePresidencyWeekly(nextState, recentMatches);
  if (nextState.activeEvent) {
    return nextState;
  }

  // Simulate Copa do Brasil knockout round on scheduled weeks (7, 12, 21, 27)
  nextState = simulateCopaRound(nextState, nextWeek);

  // V12: Libertadores, Sul-Americana, Champions League, Mundial Anual, Super Mundial (4 anos) & Copa de Seleções!
  nextState = processWeeklyInternationalCups(nextState, nextWeek);

  // V13: Process pending FM/FIFA player agent responses, club staff salaries & pitch/irrigation maintenance!
  nextState = processWeeklyClubOpsAndTalks(nextState);

  // V14: Tick weekly real player brand sponsors (Nike, Adidas, Apple, Globo...) & rich sports journalism with on-pitch effects!
  nextState = tickWeeklyPlayerBrandSponsors(nextState);
  const v14Press = generateDetailedJournalismAndEffects(nextState);
  if (v14Press.news.length > 0) {
    nextState = {
      ...nextState,
      players: v14Press.players,
      news: [...v14Press.news, ...nextState.news].slice(0, 65),
    };
  }

  // V5: Run Official Seleção Brasileira Data FIFA Call-Up on Weeks 10 & 23!
  nextState = runNationalTeamCallup(nextState, nextWeek);

  // V5: Generate rich realistic weekly sports press news (clubs, upsets, crises, Europe, scorers, rivalries!)
  const extraPress = generateRichWeeklyPressNews(nextState, recentMatches);
  if (extraPress.length > 0) {
    nextState = {
      ...nextState,
      news: [...extraPress, ...nextState.news].slice(0, 50),
    };
  }

  // Generate fresh domestic + European transfer/renewal offers (only if agency active!)
  if (!nextState.agent.agencyResigned) {
    const domesticOffers = generateClientOffers(nextState);
    const europeOffers = maybeGenerateEuropeOffers({ ...nextState, offers: domesticOffers });
    nextState = {
      ...nextState,
      offers: [...europeOffers, ...domesticOffers],
    };
  }

  // Check if Partner discovers an unexposed affair!
  if (nextState.partner && nextState.partner.unexposedCheats > 0) {
    const discoverChance =
      (nextState.partner.jealousy / 100) * 0.14 +
      (nextState.partner.suspicion / 100) * 0.22;
    if (Math.random() < discoverChance) {
      nextState = {
        ...nextState,
        activeEvent: buildCheatDiscoveredEvent(nextState, nextState.partner),
      };
      return nextState;
    }
  }

  // Check if a veteran (client or owned/presided club player age >= 33) wants to retire! (Weeks 24-31)
  if (nextWeek >= 24 && nextWeek <= 31 && !nextState.activeEvent) {
    const activeManagedClub =
      nextState.ownedClubId ?? nextState.executivePresidency?.clubId ?? null;
    const retiringVet = nextState.players.find(
      (p) =>
        !p.retired &&
        !p.retirementDelayed &&
        p.age >= 33 &&
        (p.isClient || (activeManagedClub && p.clubId === activeManagedClub))
    );
    if (retiringVet && Math.random() < (retiringVet.age >= 35 ? 0.55 : 0.25)) {
      nextState = {
        ...nextState,
        activeEvent: buildRetirementEvent(nextState, retiringVet),
      };
      return nextState;
    }
  }

  // V7: Biennial Member Election in Owned Clubs (every 2 seasons on week 2!)
  if (nextWeek === 2 && !nextState.activeEvent && nextState.ownedClubIds.length > 0) {
    const dueClub = nextState.clubs.find(
      (c) =>
        nextState.ownedClubIds.includes(c.id) &&
        c.nextElectionSeason !== undefined &&
        nextState.season >= c.nextElectionSeason
    );
    if (dueClub) {
      return {
        ...nextState,
        activeEvent: buildClubMemberElectionEvent(nextState, dueClub),
      };
    }
  }

  // V10: Club Sponsor Campaign Conflict (Club x Brand dilemma for CEO/Owner!)
  if (
    !nextState.activeEvent &&
    nextState.ownedClubIds.length > 0 &&
    !(nextState.usedEventTemplatesThisSeason ?? []).includes('sponsor_campaign_conflict') &&
    phase.matchRound !== null &&
    Math.random() < 0.22
  ) {
    const sponsoredOwnedClub = nextState.clubs.find(
      (c) => nextState.ownedClubIds.includes(c.id) && (c.sponsorDeals?.length ?? 0) > 0
    );
    if (sponsoredOwnedClub && sponsoredOwnedClub.sponsorDeals && sponsoredOwnedClub.sponsorDeals.length > 0) {
      const deal = pick(sponsoredOwnedClub.sponsorDeals);
      return {
        ...nextState,
        activeEvent: buildSponsorCampaignConflictEvent(nextState, sponsoredOwnedClub, deal),
        usedEventTemplatesThisSeason: Array.from(
          new Set([...(nextState.usedEventTemplatesThisSeason ?? []), 'sponsor_campaign_conflict'])
        ),
      };
    }
  }

  // V14: Active Player-Partner Contribution Event (e.g. Yuri Alberto recommends a youth gem or invests — 1x per 1-2 seasons!)
  if (
    !nextState.activeEvent &&
    nextState.players.some((p) => p.isActiveCompanyPartner && !p.retired) &&
    Math.random() < 0.14
  ) {
    const activePartnerEvt = maybeBuildActivePlayerPartnerEvent(nextState);
    if (activePartnerEvt) {
      return {
        ...nextState,
        activeEvent: activePartnerEvt,
        usedEventTemplatesThisSeason: Array.from(
          new Set([...(nextState.usedEventTemplatesThisSeason ?? []), activePartnerEvt.templateId])
        ),
        recentEventHistory: [
          activePartnerEvt.templateId,
          ...(nextState.recentEventHistory ?? []).filter((id) => id !== activePartnerEvt.templateId),
        ].slice(0, 14),
      };
    }
  }

  // V12: Autonomous Partner / Ambassador Initiative (Messi -> Barcelona deal, capital injection, referral!)
  if (
    !nextState.activeEvent &&
    (nextState.agent.staff?.length ?? 0) > 0 &&
    Math.random() < 0.25
  ) {
    const partnerEvt = maybeBuildPartnerInitiativeEvent(nextState);
    if (partnerEvt) {
      return {
        ...nextState,
        activeEvent: partnerEvt,
        usedEventTemplatesThisSeason: Array.from(
          new Set([...(nextState.usedEventTemplatesThisSeason ?? []), partnerEvt.templateId])
        ),
        recentEventHistory: [
          partnerEvt.templateId,
          ...(nextState.recentEventHistory ?? []).filter((id) => id !== partnerEvt.templateId),
        ].slice(0, 14),
      };
    }
  }

  // V13: Deep Children Immersion Events (refuses to inherit, sibling rivalry, startup pitch, media pressure!)
  if (
    !nextState.activeEvent &&
    (nextState.agent.children ?? []).some((c) => c.status !== 'falecido' && c.age >= 8) &&
    Math.random() < 0.24
  ) {
    const childEvt = maybeBuildChildImmersionEvent(nextState);
    if (childEvt) {
      return {
        ...nextState,
        activeEvent: childEvt,
        usedEventTemplatesThisSeason: Array.from(
          new Set([...(nextState.usedEventTemplatesThisSeason ?? []), childEvt.templateId])
        ),
        recentEventHistory: [
          childEvt.templateId,
          ...(nextState.recentEventHistory ?? []).filter((id) => id !== childEvt.templateId),
        ].slice(0, 14),
      };
    }
  }

  // V11: Spontaneous Wife / Partner Demand Event (while you're busy running club/agency!)
  if (!nextState.activeEvent && nextState.partner && Math.random() < 0.22) {
    const spouseEvt = maybeBuildSpouseDemandEvent(nextState);
    const recentHist = new Set(nextState.recentEventHistory ?? []);
    if (spouseEvt && !recentHist.has(spouseEvt.templateId)) {
      return {
        ...nextState,
        activeEvent: spouseEvt,
        usedEventTemplatesThisSeason: Array.from(
          new Set([...(nextState.usedEventTemplatesThisSeason ?? []), spouseEvt.templateId])
        ),
        recentEventHistory: [
          spouseEvt.templateId,
          ...(nextState.recentEventHistory ?? []).filter((id) => id !== spouseEvt.templateId),
        ].slice(0, 14),
      };
    }
  }

  // Trigger Narrative RPG Event (V12: record templateId in BOTH seasonal & cross-season history!)
  const weeklyEvent = maybeGenerateWeeklyEvent(nextState);
  if (weeklyEvent) {
    nextState = {
      ...nextState,
      activeEvent: weeklyEvent,
      usedEventTemplatesThisSeason: Array.from(
        new Set([...(nextState.usedEventTemplatesThisSeason ?? []), weeklyEvent.templateId])
      ),
      recentEventHistory: [
        weeklyEvent.templateId,
        ...(nextState.recentEventHistory ?? []).filter((id) => id !== weeklyEvent.templateId),
      ].slice(0, 14),
    };
  }

  return nextState;
}

export function advanceMultipleWeeks(
  state: GameState,
  targetWeeks: number,
  pauseOnEvents = false
): { state: GameState; feedback: string; weeksAdvanced: number } {
  const maxSteps = Math.max(1, Math.min(WEEKS_PER_SEASON + 2, targetWeeks));
  let cur = state;
  let advanced = 0;
  let stopReason: string | null = null;
  let skippedEvents = 0;

  for (let i = 0; i < maxSteps; i++) {
    if (cur.bankrupt || cur.seasonSummary) {
      break;
    }
    if (
      pauseOnEvents &&
      (cur.activeEvent ||
        cur.activeNegotiation ||
        cur.activePlayerChat ||
        cur.activePresidentTalk ||
        cur.activeChildChat ||
        cur.activeCampaign ||
        cur.activeF1Race)
    ) {
      break;
    }

    // When skipping directly without pauses, dismiss routine popups so the jump finishes!
    const prepared = !pauseOnEvents
      ? {
          ...cur,
          activeEvent: null,
          activePlayerChat: null,
          activePresidentTalk: null,
          activeChildChat: null,
        }
      : cur;

    const next = advanceWeek(prepared);
    cur = next;
    advanced += 1;

    if (cur.bankrupt) {
      stopReason = 'Alerta de falência!';
      break;
    }
    if (cur.seasonSummary) {
      stopReason = `Temporada ${cur.season} encerrada!`;
      break;
    }
    if (cur.activeEvent) {
      if (pauseOnEvents) {
        stopReason = `Evento aguardando decisão (${cur.activeEvent.title})`;
        break;
      }
      // On the last week of a short skip (<= 4 weeks), keep no modal blocking; count skipped
      skippedEvents += 1;
      cur = { ...cur, activeEvent: null };
    }
    if (pauseOnEvents && (cur.activePlayerChat || cur.activeNegotiation || cur.activeCampaign || cur.lastPurchasedClubId)) {
      stopReason = 'Decisão importante aguardando você!';
      break;
    }
  }

  const label = advanced === 1 ? '1 semana' : `${advanced} semanas`;
  const skipNote = skippedEvents > 0 ? ` (${skippedEvents} evento(s) rotineiro(s) pulado(s))` : '';
  const feedback = stopReason
    ? `⏩ Avançou ${label}: ${stopReason}`
    : `⏩ Avançou ${label} → Temp. ${cur.season} • Sem ${cur.week}/${WEEKS_PER_SEASON}${skipNote}!`;

  return { state: cur, feedback, weeksAdvanced: advanced };
}

export function skipSeasonsAction(
  state: GameState,
  seasonsToSkip: 1 | 2
): { state: GameState; feedback: string; seasonsCompleted: number } {
  let cur: GameState = {
    ...state,
    activeEvent: null,
    activePlayerChat: null,
    activePresidentTalk: null,
    activeChildChat: null,
    activeNegotiation: null,
    activeCampaign: null,
    activeF1Race: null,
  };
  let completed = 0;
  const startAge = cur.agent.age;

  for (let s = 0; s < seasonsToSkip; s++) {
    if (cur.bankrupt) break;
    // Finish current season if not already at seasonSummary
    let safety = 0;
    while (!cur.seasonSummary && !cur.bankrupt && safety < WEEKS_PER_SEASON + 4) {
      cur = advanceWeek({
        ...cur,
        activeEvent: null,
        activePlayerChat: null,
        activePresidentTalk: null,
        activeChildChat: null,
      });
      safety++;
    }
    if (cur.bankrupt) break;
    if (cur.seasonSummary) {
      cur = startNextSeason(cur);
      completed += 1;
    }
  }

  if (cur.bankrupt) {
    return {
      state: cur,
      feedback: `🚨 Simulação interrompida na Temp. ${cur.season}: alerta de falência!`,
      seasonsCompleted: completed,
    };
  }

  return {
    state: cur,
    feedback: `⚡ Pulou ${completed} temporada(s)! Agora: Temp. ${cur.season} (Idade ${startAge}→${cur.agent.age}a) • Caixa ${formatMoney(cur.agent.cash)}!`,
    seasonsCompleted: completed,
  };
}

export function startNextSeason(state: GameState): GameState {
  const summary = state.seasonSummary;
  if (!summary) return state;

  const tableA = sortLeagueTable(state.clubs.filter((c) => c.division === 1));
  const tableB = sortLeagueTable(state.clubs.filter((c) => c.division === 2));
  const tableC = sortLeagueTable(state.clubs.filter((c) => c.division === 3));
  const tableD = sortLeagueTable(state.clubs.filter((c) => c.division === 4));

  const upToA = new Set(tableB.slice(0, 3).map((c) => c.id));
  const downToB = new Set(tableA.slice(-3).map((c) => c.id));
  const upToB = new Set(tableC.slice(0, 3).map((c) => c.id));
  const downToC = new Set(tableB.slice(-3).map((c) => c.id));
  const upToC = new Set(tableD.slice(0, 3).map((c) => c.id));
  const downToD = new Set(tableC.slice(-3).map((c) => c.id));

  let agentCash = state.agent.cash;
  let trophiesAsOwner = state.agent.trophiesAsOwner;
  let milestones = [...state.agent.milestones];
  let repDelta = 2;

  // Apply 4-tier promotions, relegations, club valuations, and reset tables
  const clubs: Club[] = state.clubs.map((c) => {
    let division = c.division;
    let prestige = c.prestige;
    let valuation = c.valuation;
    let cash = c.cash;

    if (upToA.has(c.id)) {
      division = 1;
      prestige = clamp(prestige + 5, 44, 96);
      valuation = Math.round((valuation * 1.45) / 100_000) * 100_000;
      cash += 1_800_000;
    } else if (downToB.has(c.id)) {
      division = 2;
      prestige = clamp(prestige - 5, 44, 96);
      valuation = Math.round((valuation * 0.72) / 100_000) * 100_000;
    } else if (upToB.has(c.id)) {
      division = 2;
      prestige = clamp(prestige + 4, 44, 96);
      valuation = Math.round((valuation * 1.35) / 100_000) * 100_000;
      cash += 750_000;
    } else if (downToC.has(c.id)) {
      division = 3;
      prestige = clamp(prestige - 4, 44, 96);
      valuation = Math.round((valuation * 0.78) / 100_000) * 100_000;
    } else if (upToC.has(c.id)) {
      division = 3;
      prestige = clamp(prestige + 3, 44, 96);
      valuation = Math.round((valuation * 1.3) / 100_000) * 100_000;
      cash += 350_000;
    } else if (downToD.has(c.id)) {
      division = 4;
      prestige = clamp(prestige - 3, 44, 96);
      valuation = Math.round((valuation * 0.8) / 100_000) * 100_000;
    }

    if (c.id === summary.serieAChampionId) {
      cash += 3_500_000;
      prestige = clamp(prestige + 3, 45, 96);
      if (c.id === state.ownedClubId) {
        trophiesAsOwner += 1;
        repDelta += 12;
        milestones = [
          {
            season: state.season,
            week: 32,
            text: `CAMPEÃO DA SÉRIE A como Presidente do ${c.name}!`,
          },
          ...milestones,
        ];
      }
    } else if (c.id === summary.serieBChampionId) {
      cash += 1_200_000;
      if (c.id === state.ownedClubId) {
        trophiesAsOwner += 1;
        repDelta += 7;
        milestones = [
          {
            season: state.season,
            week: 32,
            text: `CAMPEÃO DA SÉRIE B e acesso como Presidente do ${c.name}!`,
          },
          ...milestones,
        ];
      }
    }

    const boardGoal: Club['boardGoal'] =
      division === 1
        ? prestige >= 84
          ? 'Título'
          : prestige >= 77
            ? 'G4 / Acesso'
            : 'Meio de Tabela'
        : prestige >= 64
          ? 'G4 / Acesso'
          : prestige >= 55
            ? 'Meio de Tabela'
            : 'Permanência';

    return {
      ...c,
      division,
      prestige,
      valuation,
      cash,
      boardGoal,
      weeklySponsor:
        Math.round((prestige * prestige * (division === 1 ? 60 : 25)) / 1_000) * 1_000,
      sponsorDeals: (c.sponsorDeals ?? [])
        .map((d) => ({ ...d, seasonsRemaining: d.seasonsRemaining - 1 }))
        .filter((d) => d.seasonsRemaining > 0),
      table: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 },
      lastResults: [],
    };
  });

  if (summary.ownedClubSummary && summary.ownedClubSummary.dividend > 0) {
    agentCash += summary.ownedClubSummary.dividend;
  }

  const clubMap = new Map(clubs.map((c) => [c.id, c]));

  // Age players, grow young stars, decline veterans, retire 36+ unless delayed!
  let players: Player[] = state.players
    .filter((p) => !p.retired && (p.age < 36 || p.isClient || p.retirementDelayed))
    .map((p) => {
      const nextAge = p.age + 1;
      const club = p.clubId ? clubMap.get(p.clubId) : undefined;
      const ctBoost = club ? Math.floor(club.trainingLevel / 2) : 0;
      let ovrDelta = 0;

      if (nextAge <= 23 && p.ovr < p.pot) {
        ovrDelta = randInt(1, Math.min(4 + ctBoost, p.pot - p.ovr));
      } else if (nextAge <= 26 && p.ovr < p.pot) {
        ovrDelta = randInt(0, Math.min(2, p.pot - p.ovr));
      } else if (nextAge >= 31) {
        ovrDelta = -randInt(1, nextAge >= 34 ? 3 : 2);
      }

      const nextOvr = clamp(p.ovr + ovrDelta, 50, 94);
      const nextVal = calculatePlayerValue(nextOvr, p.pot, nextAge);

      return {
        ...p,
        age: nextAge,
        ovr: nextOvr,
        marketValue: nextVal,
        releaseClause: Math.round((nextVal * 1.45) / 100_000) * 100_000,
        seasonStats: { matches: 0, goals: 0, assists: 0, ratingSum: 0 },
        recentMatchLogs: [],
        form: clamp(Math.round((p.form + 70) / 2), 55, 85),
        retirementDelayed: false,
        talkedThisWeek: false,
        offeredThisWeek: false,
      };
    });

  // Inject new generation of 17-19yo prospects across clubs and free agency!
  for (const club of clubs) {
    const squadCount = players.filter((p) => p.clubId === club.id).length;
    if (squadCount < 14) {
      const needed = 14 - squadCount;
      for (let i = 0; i < needed; i++) {
        players.push(createYouthProspect(club.id, 55 + club.youthLevel, 64 + club.youthLevel * 2));
      }
    }
  }
  for (let i = 0; i < 10; i++) {
    players.push(createYouthProspect(null, 56, 68));
  }

  const nextSeason = state.season + 1;
  const serieAIds = clubs.filter((c) => c.division === 1).map((c) => c.id);
  const serieBIds = clubs.filter((c) => c.division === 2).map((c) => c.id);
  const serieCIds = clubs.filter((c) => c.division === 3).map((c) => c.id);
  const serieDIds = clubs.filter((c) => c.division === 4).map((c) => c.id);

  // V2 annual updates: asset appreciation, horse aging, fresh Copa do Brasil & Europe tables!
  const nextAssets = state.assets.map((a) => {
    const tpl = ASSET_CATALOG.find((c) => c.id === a.catalogId);
    const rate = tpl?.appreciationPerSeason ?? 0.05;
    return {
      ...a,
      currentValue: Math.max(50_000, Math.round((a.currentValue * (1 + rate)) / 5_000) * 5_000),
    };
  });

  const retiredHorses = state.horses.filter((h) => h.age + 1 > (h.maxAge ?? 11));
  const nextHorses = state.horses
    .filter((h) => h.age + 1 <= (h.maxAge ?? 11))
    .map((h) => ({ ...h, age: h.age + 1, trainedThisWeek: false, racedThisWeek: false }));
  const horseRetirementNews = retiredHorses.map((h) => ({
    id: uid('news'),
    season: nextSeason,
    week: 1,
    category: 'vida' as const,
    headline: `${h.name} (${h.breed}) se aposentou das pistas aos ${h.age + 1} anos!`,
    body: `Após ${h.races} corridas e ${h.wins} vitórias, o cavalo encerrou o ciclo de vida útil nas corridas do Haras.`,
  }));

  const resetEuropeClubs = state.europeClubs.map((ec) => ({
    ...ec,
    table: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 },
  }));

  // Process annual Club Sponsorships exposure bonus & expiration
  const nextClubSponsorships = state.clubSponsorships
    .map((sp) => {
      if (upToA.has(sp.clubId) || sp.clubId === summary.serieAChampionId) {
        repDelta += 4;
      }
      return { ...sp, seasonsRemaining: sp.seasonsRemaining - 1 };
    })
    .filter((sp) => sp.seasonsRemaining > 0);

  // V8: End 2-year National Team Presidency term if reached endSeason!
  const natPresEnded =
    state.nationalTeamPresidency && nextSeason >= state.nationalTeamPresidency.endSeason
      ? state.nationalTeamPresidency
      : null;
  const nextNatPres = natPresEnded ? null : state.nationalTeamPresidency;
  if (natPresEnded) {
    milestones = [
      {
        season: state.season,
        week: 32,
        text: `Encerrou mandato de 2 anos como Presidente da ${natPresEnded.nationName} (${natPresEnded.matchesWon}V em ${natPresEnded.matchesPlayed}J, ${natPresEnded.trophies} taça(s))!`,
      },
      ...milestones,
    ];
  }

  const playersWithHistory = recordSeasonEndPlayerSnapshots(state, players);
  const nextIntlCups = createSeasonInternationalTournaments(nextSeason, clubs, resetEuropeClubs);

  return pruneStateForSave({
    ...state,
    season: nextSeason,
    week: 1,
    usedEventTemplatesThisSeason: [], // Seasonal set resets; recentEventHistory still prevents back-to-back repeats!
    nationalTeamPresidency: nextNatPres,
    f1BetDoneThisWeek: false,
    randomTrainingDoneThisWeek: false,
    pfBribedThisWeek: false,
    giftedPlayerIdsThisWeek: [],
    presidentActionUsedThisWeek: false,
    leagueTension: Math.max(0, (state.leagueTension ?? 0) - 2),
    libertadores: nextIntlCups.libertadores,
    sulAmericana: nextIntlCups.sulAmericana,
    championsLeague: nextIntlCups.championsLeague,
    clubWorldCup: null,
    superClubWorldCup: null,
    nationalTeamCup: nextIntlCups.nationalTeamCup,
    seasonMatches: [],
    racingTeam: state.racingTeam
      ? {
          ...state.racingTeam,
          racedThisWeek: false,
          seasonPoints: 0,
          podiumsThisSeason: 0,
          winsThisSeason: 0,
        }
      : state.racingTeam,
    agent: {
      ...state.agent,
      age: (state.agent.age ?? 28) + 1,
      children: (state.agent.children ?? []).map((ch) =>
        ch.status === 'falecido' ? ch : { ...ch, age: ch.age + 1 }
      ),
      cash: agentCash,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      trophiesAsOwner,
      milestones: milestones.slice(0, 25),
    },
    clubs,
    europeClubs: resetEuropeClubs,
    copaDoBrasil: createCopaDoBrasil(nextSeason, clubs),
    players: playersWithHistory,
    assets: nextAssets,
    horses: nextHorses,
    horseMarket: generateHorseMarket(6),
    datingPool: state.partner ? state.datingPool : generateDatingPool(),
    sponsorOffers: generateAgencySponsorOffers(state),
    clubSponsorships: nextClubSponsorships,
    offers: [],
    recentMatches: [],
    seasonSummary: null,
    scheduleA: generateRoundRobinSchedule(serieAIds),
    scheduleB: generateRoundRobinSchedule(serieBIds),
    scheduleC: generateRoundRobinSchedule(serieCIds),
    scheduleD: generateRoundRobinSchedule(serieDIds),
    activeBets: [],
    clubEventUsedThisWeek: false,
    horseBetDoneThisWeek: false,
    partyHostedThisWeek: false,
    scoutPoolIds: buildScoutPool(players, 8),
    scoutsRemaining:
      OFFICE_CONFIG[state.agent.officeLevel].scoutsPerWeek +
      (state.agent.staff ?? []).filter((s) => s.role === 'Olheiro Ex-Atleta').length,
    coachMarket: createCoachMarket(),
    presidentMarket: createClubPresidentMarket(nextSeason),
    news: [
      ...horseRetirementNews,
      {
        id: uid('news'),
        season: nextSeason,
        week: 1,
        category: 'premio' as const,
        highlight: true,
        headline: `Começa a Temporada ${nextSeason}! Copa do Brasil e Ligas Europeias prontas!`,
        body: `Novas promessas de 17 anos subiram para o profissional, seus imóveis valorizaram e o mercado está aberto!`,
      },
      ...state.news,
    ].slice(0, 45),
  });
}

// ===== INTERACTIVE AGENT & CLUB ACTIONS =====

export function scoutPlayerAction(state: GameState, playerId: string): GameState {
  if (state.scoutsRemaining <= 0) return state;
  const target = state.players.find((p) => p.id === playerId);
  if (!target || target.scoutLevel >= 2) return state;

  const instantFull = state.agent.skills.scouting >= 5;
  const nextLevel: 0 | 1 | 2 = instantFull ? 2 : target.scoutLevel === 0 ? 1 : 2;

  const nextState: GameState = {
    ...state,
    scoutsRemaining: state.scoutsRemaining - 1,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, scoutLevel: nextLevel } : p
    ),
  };

  return addXp(nextState, 15);
}

export function refreshScoutPoolAction(state: GameState): GameState {
  const cost = 15_000;
  if (state.agent.cash < cost) return state;
  return {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash - cost,
    },
    scoutPoolIds: buildScoutPool(state.players, 8),
    financeLogs: [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: 'Viagem de olheiros (novo relatório)',
        amount: -cost,
        scope: 'agency' as const,
      },
      ...state.financeLogs,
    ].slice(0, 60),
  };
}

export function talkToClientAction(
  state: GameState,
  playerId: string,
  topic: 'praise' | 'motivate' | 'sponsor_hunt'
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient);
  if (!player || player.talkedThisWeek) {
    return { state, feedback: 'Você já conversou com este atleta nesta semana.' };
  }

  let feedback = '';
  let players = [...state.players];
  let cashDelta = 0;

  if (topic === 'praise') {
    const calmedWeeks = Math.max(0, (player.transferFrustrationWeeks ?? 0) - 2);
    players = players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            loyalty: clamp(p.loyalty + 9, 0, 100),
            morale: clamp(p.morale + 5, 0, 100),
            transferFrustrationWeeks: calmedWeeks,
            refusesToPlay: calmedWeeks > 0 ? p.refusesToPlay : false,
            frustratedClubName: calmedWeeks > 0 ? p.frustratedClubName : undefined,
            talkedThisWeek: true,
          }
        : p
    );
    feedback = player.refusesToPlay && calmedWeeks === 0
      ? `${player.name} aceitou suas desculpas, encerrou a greve e voltou a treinar com o grupo! (+9 Lealdade)`
      : `${player.name} sorriu com o apoio: +9 Lealdade e +5 Moral!`;
  } else if (topic === 'motivate') {
    const calmedWeeks = Math.max(0, (player.transferFrustrationWeeks ?? 0) - 2);
    players = players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            form: clamp(p.form + 7, 0, 100),
            morale: clamp(p.morale + 7, 0, 100),
            loyalty: clamp(p.loyalty + 3, 0, 100),
            transferFrustrationWeeks: calmedWeeks,
            refusesToPlay: calmedWeeks > 0 ? p.refusesToPlay : false,
            frustratedClubName: calmedWeeks > 0 ? p.frustratedClubName : undefined,
            talkedThisWeek: true,
          }
        : p
    );
    feedback = player.refusesToPlay && calmedWeeks === 0
      ? `Conversa firme motivou ${player.name} a encerrar o boicote e voltar a jogar!`
      : `Conversa motivacional deu gás a ${player.name}: +7 Forma e +7 Moral!`;
  } else {
    // sponsor_hunt
    const chance = 0.35 + state.agent.skills.influence * 0.06 + state.agent.reputation * 0.004;
    if (Math.random() < chance) {
      const monthlyDeal = Math.max(6_000, Math.round((player.ovr * 240) / 2_000) * 2_000);
      const upfront = Math.round(monthlyDeal * 0.8);
      cashDelta += upfront;
      players = players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              monthlySponsor: p.monthlySponsor + monthlyDeal,
              loyalty: clamp(p.loyalty + 7, 0, 100),
              talkedThisWeek: true,
            }
          : p
      );
      feedback = `Patrocínio fechado para ${player.name}! +${formatMoney(monthlyDeal)}/mês e ${formatMoney(upfront)} de bônus agora!`;
    } else {
      players = players.map((p) =>
        p.id === playerId ? { ...p, talkedThisWeek: true } : p
      );
      feedback = `As marcas gostaram do perfil de ${player.name}, mas pediram mais destaque em campo antes de fechar.`;
    }
  }

  let nextState: GameState = {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + cashDelta,
    },
    players,
  };
  nextState = addXp(nextState, 12);
  return { state: nextState, feedback };
}

export function offerClientToMarketAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient);
  if (!player || player.offeredThisWeek) {
    return { state, feedback: 'Você já ofereceu este atleta ao mercado esta semana.' };
  }

  const phase = getSeasonPhase(state.week);
  // STRICT TRANSFER WINDOW CHECK for contracted players!
  if (player.clubId && !phase.isWindowOpen) {
    const nextWin = state.week < 16 ? 16 : 30;
    return {
      state,
      feedback: `Janela de transferências FECHADA! Só é possível negociar transferências nas Semanas 1–4, 16–18 e 30–32 (próxima na Sem. ${nextWin}).`,
    };
  }

  const candidates = state.clubs.filter((c) => {
    if (c.id === player.clubId || c.id === state.ownedClubId) return false;
    if (isNegotiationBlocked(state, getNegotiationBlockKey('transfer', player.id, c.id))) {
      return false;
    }
    if (player.ovr >= 74 && c.division !== 1) return false;
    if (player.ovr <= 63 && c.division === 1 && player.pot < 82) return false;
    if (player.clubId && c.cash < player.marketValue * 0.7) return false;
    return true;
  });

  const chance =
    (phase.isWindowOpen ? 0.78 : 0.45) + state.agent.skills.influence * 0.04;

  const updatedPlayers = state.players.map((p) =>
    p.id === playerId ? { ...p, offeredThisWeek: true } : p
  );

  if (candidates.length === 0 || Math.random() > chance) {
    return {
      state: { ...state, players: updatedPlayers },
      feedback: `Você ligou para vários diretores, mas nenhum clube apresentou proposta formal por ${player.name} agora.`,
    };
  }

  const buyer = pick(candidates);
  const fee = player.clubId
    ? Math.round((player.marketValue * (0.95 + Math.random() * 0.22)) / 50_000) * 50_000
    : 0;
  const newOffer: Offer = {
    id: uid('off'),
    kind: player.clubId ? 'transfer' : 'free_agent',
    playerId: player.id,
    fromClubId: player.clubId,
    toClubId: buyer.id,
    transferFee: fee,
    monthlyWage: calculateMonthlyWage(Math.max(player.ovr + 1, 60), buyer.division),
    contractSeasons: randInt(2, 4),
    signOnBonus: Math.max(
      15_000,
      Math.round((Math.max(fee, player.marketValue) * 0.04) / 10_000) * 10_000
    ),
    commissionPct: player.commissionPct,
    expiresWeek: state.week + 3,
    createdWeek: state.week,
  };

  return {
    state: {
      ...state,
      players: updatedPlayers,
      offers: [newOffer, ...state.offers],
    },
    feedback: `${buyer.name} mordeu a isca e enviou proposta oficial por ${player.name}! Veja na aba Mercado.`,
  };
}

export function releaseClientAction(state: GameState, playerId: string): GameState {
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, isClient: false } : p
    ),
    offers: state.offers.filter((o) => o.playerId !== playerId),
  };
}

export function upgradeOfficeAction(state: GameState): GameState {
  const current = OFFICE_CONFIG[state.agent.officeLevel];
  if (!current || state.agent.officeLevel >= 10) return state;
  if (state.agent.cash < current.upgradeCost) return state;

  const nextLevel = state.agent.officeLevel + 1;
  const nextCfg = OFFICE_CONFIG[nextLevel];

  return addXp(
    {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - current.upgradeCost,
        officeLevel: nextLevel,
        reputation: clamp(state.agent.reputation + 6, 0, 100),
        milestones: [
          {
            season: state.season,
            week: state.week,
            text: `Expandiu a agência para "${nextCfg.name}" (até ${nextCfg.maxClients} atletas).`,
          },
          ...state.agent.milestones,
        ].slice(0, 25),
      },
      scoutsRemaining: nextCfg.scoutsPerWeek,
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Upgrade escritório: ${nextCfg.name}`,
          amount: -current.upgradeCost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    50
  );
}

export function upgradeAgentSkillAction(
  state: GameState,
  skill: keyof AgentSkills
): GameState {
  if (state.agent.skillPoints <= 0) return state;
  if (state.agent.skills[skill] >= 15) return state;

  return {
    ...state,
    agent: {
      ...state.agent,
      skillPoints: state.agent.skillPoints - 1,
      skills: {
        ...state.agent.skills,
        [skill]: state.agent.skills[skill] + 1,
      },
    },
  };
}

// ===== CLUB OWNERSHIP & PRESIDENT ACTIONS =====

export function buyClubSharesAction(
  state: GameState,
  clubId: string,
  pctToBuy: number
): { state: GameState; feedback: string } {
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  const actualPct = Math.min(pctToBuy, 100 - club.sharesOwned);
  if (actualPct <= 0) return { state, feedback: 'Você já possui 100% deste clube.' };

  const willBecomeOwner = club.sharesOwned + actualPct >= 100;
  // V6 MULTI-CLUB HOLDING: Can buy as many clubs as desired as long as you meet reputation & cash!
  if (willBecomeOwner) {
    const minRep = getClubOwnershipMinRep(club.division);
    if (state.agent.reputation < minRep) {
      return {
        state,
        feedback: `Para assumir 100% de um clube da Série ${getDivisionLetter(club.division)}, sua empresa precisa de Reputação mínima ${minRep} (sua: ${state.agent.reputation}).`,
      };
    }
  }

  const cost = Math.round((club.valuation * (actualPct / 100)) / 10_000) * 10_000;
  if (state.agent.cash < cost) {
    return {
      state,
      feedback: `Caixa insuficiente! Você precisa de ${formatMoney(cost)}.`,
    };
  }

  const nextClubs = state.clubs.map((c) =>
    c.id === clubId
      ? {
          ...c,
          sharesOwned: c.sharesOwned + actualPct,
          nextElectionSeason: willBecomeOwner ? state.season + 2 : c.nextElectionSeason,
        }
      : c
  );

  const milestones = willBecomeOwner
    ? [
        {
          season: state.season,
          week: state.week,
          text: `COMPROU 100% DO ${club.name} e assumiu como Presidente!`,
        },
        ...state.agent.milestones,
      ]
    : state.agent.milestones;

  const news = willBecomeOwner
    ? [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          highlight: true,
          headline: `HISTÓRICO! ${state.agent.name} compra o ${club.name}!`,
          body: `O empresário adquiriu o controle total do ${club.name} e assume imediatamente a presidência do clube!`,
        },
        ...state.news,
      ]
    : state.news;

  const nextState = addXp(
    {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        reputation: clamp(state.agent.reputation + (willBecomeOwner ? 6 : 1), 0, 100),
        milestones: milestones.slice(0, 25),
      },
      clubs: nextClubs,
      ownedClubId: willBecomeOwner ? club.id : state.ownedClubId,
      ownedClubIds: willBecomeOwner
        ? Array.from(new Set([...(state.ownedClubIds ?? []), club.id]))
        : state.ownedClubIds ?? [],
      lastPurchasedClubId: willBecomeOwner ? club.id : state.lastPurchasedClubId,
      news: news.slice(0, 45),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: willBecomeOwner
            ? `Aquisição total do clube: ${club.name}`
            : `Compra de ${actualPct}% ações: ${club.shortName}`,
          amount: -cost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    willBecomeOwner ? 120 : 25
  );

  return {
    state: nextState,
    feedback: willBecomeOwner
      ? `Parabéns, Presidente! Você agora é dono de 100% do ${club.name}!`
      : `Você comprou ${actualPct}% do ${club.name} por ${formatMoney(cost)} e já recebe dividendos semanais!`,
  };
}

export function sellClubSharesAction(
  state: GameState,
  clubId: string,
  pctToSell: number
): { state: GameState; feedback: string } {
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club || club.sharesOwned <= 0) {
    return { state, feedback: 'Sem ações para vender.' };
  }

  const actualPct = Math.min(pctToSell, club.sharesOwned);
  // 5% transaction discount when liquidating shares
  const proceeds = Math.round((club.valuation * (actualPct / 100) * 0.95) / 10_000) * 10_000;
  const remaining = club.sharesOwned - actualPct;

  const nextOwnedIds =
    remaining < 100
      ? (state.ownedClubIds ?? []).filter((id) => id !== clubId)
      : state.ownedClubIds ?? [];

  const nextState: GameState = {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + proceeds,
    },
    clubs: state.clubs.map((c) =>
      c.id === clubId ? { ...c, sharesOwned: remaining } : c
    ),
    ownedClubIds: nextOwnedIds,
    ownedClubId:
      state.ownedClubId === clubId && remaining < 100
        ? nextOwnedIds[0] ?? null
        : state.ownedClubId,
    financeLogs: [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: `Venda de ${actualPct}% ações: ${club.shortName}`,
        amount: proceeds,
        scope: 'agency' as const,
      },
      ...state.financeLogs,
    ].slice(0, 60),
  };

  return {
    state: nextState,
    feedback: `Você vendeu ${actualPct}% do ${club.name} e recebeu ${formatMoney(proceeds)}!`,
  };
}

export function getFacilityUpgradeCost(level: number): number {
  const costs: Record<number, number> = {
    1: 650_000,
    2: 1_650_000,
    3: 3_800_000,
    4: 8_500_000,
  };
  return costs[level] ?? 0;
}

export function upgradeClubFacilityAction(
  state: GameState,
  facility: 'stadium' | 'training' | 'youth'
): { state: GameState; feedback: string } {
  const managedId =
    state.ownedClubId ?? (!state.executivePresidency?.isEurope ? state.executivePresidency?.clubId : null);
  if (!managedId) return { state, feedback: 'Você não preside um clube.' };
  const club = state.clubs.find((c) => c.id === managedId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  const currentLevel =
    facility === 'stadium'
      ? club.stadiumLevel
      : facility === 'training'
        ? club.trainingLevel
        : club.youthLevel;

  if (currentLevel >= 5) return { state, feedback: 'Infraestrutura já está no nível máximo!' };
  const cost = getFacilityUpgradeCost(currentLevel);
  if (club.cash < cost) {
    return {
      state,
      feedback: `Caixa do clube insuficiente (${formatMoney(cost)} necessários). Faça um aporte pessoal se quiser!`,
    };
  }

  const labels = { stadium: 'Estádio', training: 'Centro de Treinamento', youth: 'Categorias de Base' };
  const nextClubs = state.clubs.map((c) => {
    if (c.id !== club.id) return c;
    return {
      ...c,
      cash: c.cash - cost,
      valuation: c.valuation + Math.round(cost * 0.85),
      fanSatisfaction: clamp(c.fanSatisfaction + 5, 0, 100),
      stadiumLevel: facility === 'stadium' ? c.stadiumLevel + 1 : c.stadiumLevel,
      trainingLevel: facility === 'training' ? c.trainingLevel + 1 : c.trainingLevel,
      youthLevel: facility === 'youth' ? c.youthLevel + 1 : c.youthLevel,
    };
  });

  return {
    state: addXp(
      {
        ...state,
        clubs: nextClubs,
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Obra no clube: ${labels[facility]} Nv.${currentLevel + 1}`,
            amount: -cost,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      35
    ),
    feedback: `${labels[facility]} do ${club.name} evoluído para o Nível ${currentLevel + 1}!`,
  };
}

export function hireClubCoachAction(
  state: GameState,
  coachId: string
): { state: GameState; feedback: string } {
  const managedId =
    state.ownedClubId ?? (!state.executivePresidency?.isEurope ? state.executivePresidency?.clubId : null);
  if (!managedId) return { state, feedback: 'Você não preside um clube.' };
  const club = state.clubs.find((c) => c.id === managedId);
  const coach = state.coachMarket.find((c) => c.id === coachId);
  if (!club || !coach) return { state, feedback: 'Técnico indisponível.' };

  const signingFee = coach.monthlyWage * 2;
  if (club.cash < signingFee) {
    return { state, feedback: `O clube precisa de ${formatMoney(signingFee)} para multa/luvas do técnico.` };
  }

  return {
    state: {
      ...state,
      clubs: state.clubs.map((c) =>
        c.id === club.id
          ? {
              ...c,
              cash: c.cash - signingFee,
              coach,
              fanSatisfaction: clamp(c.fanSatisfaction + (coach.rating >= 76 ? 7 : 3), 0, 100),
            }
          : c
      ),
      coachMarket: state.coachMarket.filter((c) => c.id !== coachId),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Contratação técnico: ${coach.name}`,
          amount: -signingFee,
          scope: 'club' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `${coach.name} (${coach.rating} OVR • ${coach.style}) é o novo comandante do ${club.name}!`,
  };
}

export function transferClubFundsAction(
  state: GameState,
  amount: number,
  direction: 'inject' | 'withdraw'
): { state: GameState; feedback: string } {
  if (!state.ownedClubId) return { state, feedback: 'Você não preside um clube.' };
  const club = state.clubs.find((c) => c.id === state.ownedClubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  if (direction === 'inject') {
    if (state.agent.cash < amount) {
      return { state, feedback: 'Caixa da agência insuficiente para este aporte.' };
    }
    return {
      state: {
        ...state,
        agent: { ...state.agent, cash: state.agent.cash - amount },
        clubs: state.clubs.map((c) =>
          c.id === club.id ? { ...c, cash: c.cash + amount } : c
        ),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Aporte pessoal no ${club.shortName}`,
            amount: -amount,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      feedback: `Você injetou ${formatMoney(amount)} da sua agência no caixa do ${club.name}!`,
    };
  }

  if (club.cash < amount) {
    return { state, feedback: 'O caixa do clube não tem esse valor disponível.' };
  }
  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash + amount },
      clubs: state.clubs.map((c) =>
        c.id === club.id
          ? { ...c, cash: c.cash - amount, fanSatisfaction: clamp(c.fanSatisfaction - 4, 0, 100) }
          : c
      ),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Retirada de dividendos do ${club.shortName}`,
          amount,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Você retirou ${formatMoney(amount)} de dividendos do ${club.name}.`,
  };
}

export function promoteYouthTalentAction(state: GameState): { state: GameState; feedback: string } {
  const managedId =
    state.ownedClubId ?? (!state.executivePresidency?.isEurope ? state.executivePresidency?.clubId : null);
  if (!managedId) return { state, feedback: 'Você não preside um clube.' };
  const club = state.clubs.find((c) => c.id === managedId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  const cost = 90_000;
  if (club.cash < cost) {
    return { state, feedback: `Peneira da base custa ${formatMoney(cost)} do caixa do clube.` };
  }

  const minOvr = 56 + club.youthLevel * 2;
  const maxOvr = 62 + club.youthLevel * 3;
  const kid = createYouthProspect(club.id, minOvr, maxOvr);
  kid.age = 17;
  kid.pot = clamp(kid.ovr + randInt(12, 18 + club.youthLevel * 2), kid.ovr + 8, 94);
  kid.scoutLevel = 2;
  kid.marketValue = calculatePlayerValue(kid.ovr, kid.pot, kid.age);

  return {
    state: {
      ...state,
      clubs: state.clubs.map((c) =>
        c.id === club.id ? { ...c, cash: c.cash - cost } : c
      ),
      players: [kid, ...state.players],
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          highlight: true,
          headline: `Base do ${club.name} revela ${kid.name} (17 anos)!`,
          body: `O jovem ${kid.position} (${kid.ovr} OVR / ${kid.pot} POT) subiu ao profissional e já pode ser agenciado por você!`,
        },
        ...state.news,
      ].slice(0, 40),
    },
    feedback: `Joia revelada! ${kid.name} (${kid.position}, ${kid.ovr} OVR / ${kid.pot} POT) subiu para o elenco do ${club.name}!`,
  };
}

export function getClubWeeklyNetEstimate(club: Club, players: Player[]): {
  income: number;
  expenses: number;
  net: number;
  squadOvr: number;
} {
  const squad = players.filter((p) => p.clubId === club.id);
  const presWage = club.president ? Math.round(club.president.monthlyWage / 4) : 0;
  const wages = Math.round(
    squad.reduce((s, p) => s + p.monthlyWage / 4, 0) + club.coach.monthlyWage / 4 + presWage
  );
  const presMult = 1 + (club.president?.commercialBonus ?? 0);
  const ticketEco = computeTicketEconomics(club);
  const avgMatchday = Math.round(ticketEco.matchdayRevenue * 0.55);
  const promoBoost =
    (club.ticketPromoBoostWeeks ?? 0) > 0
      ? Math.round((30_000 + club.stadiumLevel * 26_000) * presMult)
      : 0;
  const dealsWeekly = (club.sponsorDeals ?? []).reduce((s, d) => s + d.weeklyIncome, 0);
  const fixedRev = Math.round(
    (club.weeklySponsor + (club.weeklyPromoIncome ?? 0) + dealsWeekly) * presMult
  );
  const income = fixedRev + avgMatchday + promoBoost;
  return {
    income,
    expenses: wages,
    net: income - wages,
    squadOvr: getClubSquadOvr(club.id, players),
  };
}
