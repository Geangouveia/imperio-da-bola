import {
  Club,
  EuropeClub,
  GameState,
  IntlCupMatch,
  IntlCupTeam,
  IntlTournamentState,
  NewsItem,
} from './types';
import { clamp, formatMoney, sortLeagueTable, uid } from './format';
import { pick, randInt } from './worldGen';

// =========================================================================
// CLUBES SUL-AMERICANOS, AFRICANOS, ASIÁTICOS, CONCACAF, OCEANIA & SELEÇÕES
// =========================================================================

const CONMEBOL_GUESTS: IntlCupTeam[] = [
  { id: 'con_riv', name: 'River Plate', shortName: 'RIV', country: 'Argentina', confederation: 'CONMEBOL', prestige: 88, primaryColor: '#ffffff', secondaryColor: '#dc2626' },
  { id: 'con_boc', name: 'Boca Juniors', shortName: 'BOC', country: 'Argentina', confederation: 'CONMEBOL', prestige: 86, primaryColor: '#1d4ed8', secondaryColor: '#facc15' },
  { id: 'con_rac', name: 'Racing Club', shortName: 'RAC', country: 'Argentina', confederation: 'CONMEBOL', prestige: 83, primaryColor: '#38bdf8', secondaryColor: '#ffffff' },
  { id: 'con_pen', name: 'Peñarol', shortName: 'PEN', country: 'Uruguai', confederation: 'CONMEBOL', prestige: 81, primaryColor: '#facc15', secondaryColor: '#111827' },
  { id: 'con_nac', name: 'Nacional (URU)', shortName: 'NAC', country: 'Uruguai', confederation: 'CONMEBOL', prestige: 80, primaryColor: '#ffffff', secondaryColor: '#1d4ed8' },
  { id: 'con_idv', name: 'Indep. del Valle', shortName: 'IDV', country: 'Equador', confederation: 'CONMEBOL', prestige: 82, primaryColor: '#1e3a8a', secondaryColor: '#111827' },
  { id: 'con_ldu', name: 'LDU Quito', shortName: 'LDU', country: 'Equador', confederation: 'CONMEBOL', prestige: 80, primaryColor: '#ffffff', secondaryColor: '#dc2626' },
  { id: 'con_col', name: 'Colo-Colo', shortName: 'COL', country: 'Chile', confederation: 'CONMEBOL', prestige: 79, primaryColor: '#ffffff', secondaryColor: '#111827' },
  { id: 'con_oli', name: 'Olimpia', shortName: 'OLI', country: 'Paraguai', confederation: 'CONMEBOL', prestige: 79, primaryColor: '#ffffff', secondaryColor: '#111827' },
  { id: 'con_atn', name: 'Atlético Nacional', shortName: 'ATN', country: 'Colômbia', confederation: 'CONMEBOL', prestige: 80, primaryColor: '#15803d', secondaryColor: '#ffffff' },
  { id: 'con_est', name: 'Estudiantes LP', shortName: 'EST', country: 'Argentina', confederation: 'CONMEBOL', prestige: 81, primaryColor: '#dc2626', secondaryColor: '#ffffff' },
  { id: 'con_cer', name: 'Cerro Porteño', shortName: 'CER', country: 'Paraguai', confederation: 'CONMEBOL', prestige: 77, primaryColor: '#dc2626', secondaryColor: '#1d4ed8' },
  { id: 'con_lib', name: 'Libertad', shortName: 'LIB', country: 'Paraguai', confederation: 'CONMEBOL', prestige: 78, primaryColor: '#111827', secondaryColor: '#ffffff' },
  { id: 'con_mil', name: 'Millonarios', shortName: 'MIL', country: 'Colômbia', confederation: 'CONMEBOL', prestige: 77, primaryColor: '#1d4ed8', secondaryColor: '#ffffff' },
];

const CAF_CHAMPS: IntlCupTeam[] = [
  { id: 'caf_ahl', name: 'Al Ahly (Egito)', shortName: 'AHL', country: 'Egito', confederation: 'CAF', prestige: 84, primaryColor: '#dc2626', secondaryColor: '#ffffff' },
  { id: 'caf_sun', name: 'Mamelodi Sundowns', shortName: 'SUN', country: 'África do Sul', confederation: 'CAF', prestige: 81, primaryColor: '#facc15', secondaryColor: '#15803d' },
  { id: 'caf_wyd', name: 'Wydad Casablanca', shortName: 'WYD', country: 'Marrocos', confederation: 'CAF', prestige: 80, primaryColor: '#dc2626', secondaryColor: '#ffffff' },
];

const AFC_CHAMPS: IntlCupTeam[] = [
  { id: 'afc_hil', name: 'Al-Hilal (AFC)', shortName: 'HIL', country: 'Arábia Saudita', confederation: 'AFC', prestige: 89, primaryColor: '#1d4ed8', secondaryColor: '#ffffff' },
  { id: 'afc_nas', name: 'Al-Nassr (AFC)', shortName: 'NAS', country: 'Arábia Saudita', confederation: 'AFC', prestige: 88, primaryColor: '#facc15', secondaryColor: '#1d4ed8' },
  { id: 'afc_ura', name: 'Urawa Red Diamonds', shortName: 'URA', country: 'Japão', confederation: 'AFC', prestige: 80, primaryColor: '#dc2626', secondaryColor: '#111827' },
];

const CONCACAF_CHAMPS: IntlCupTeam[] = [
  { id: 'cnc_mia', name: 'Inter Miami (CONCACAF)', shortName: 'MIA', country: 'EUA', confederation: 'CONCACAF', prestige: 86, primaryColor: '#f472b6', secondaryColor: '#111827' },
  { id: 'cnc_pac', name: 'Pachuca', shortName: 'PAC', country: 'México', confederation: 'CONCACAF', prestige: 82, primaryColor: '#1d4ed8', secondaryColor: '#ffffff' },
  { id: 'cnc_mty', name: 'Monterrey', shortName: 'MTY', country: 'México', confederation: 'CONCACAF', prestige: 83, primaryColor: '#1e3a8a', secondaryColor: '#ffffff' },
];

const OFC_CHAMP: IntlCupTeam = {
  id: 'ofc_auc',
  name: 'Auckland City',
  shortName: 'AUC',
  country: 'Nova Zelândia',
  confederation: 'OFC',
  prestige: 71,
  primaryColor: '#1e3a8a',
  secondaryColor: '#ffffff',
};

const NATIONAL_TEAMS_POOL: IntlCupTeam[] = [
  { id: 'nat_bra', name: 'Brasil 🇧🇷', shortName: 'BRA', country: 'Brasil', confederation: 'CONMEBOL', prestige: 93, primaryColor: '#facc15', secondaryColor: '#15803d' },
  { id: 'nat_arg', name: 'Argentina 🇦🇷', shortName: 'ARG', country: 'Argentina', confederation: 'CONMEBOL', prestige: 94, primaryColor: '#38bdf8', secondaryColor: '#ffffff' },
  { id: 'nat_fra', name: 'França 🇫🇷', shortName: 'FRA', country: 'França', confederation: 'UEFA', prestige: 94, primaryColor: '#1e3a8a', secondaryColor: '#dc2626' },
  { id: 'nat_esp', name: 'Espanha 🇪🇸', shortName: 'ESP', country: 'Espanha', confederation: 'UEFA', prestige: 93, primaryColor: '#dc2626', secondaryColor: '#facc15' },
  { id: 'nat_eng', name: 'Inglaterra 🏴󠁧󠁢󠁥󠁮󠁧󠁿', shortName: 'ENG', country: 'Inglaterra', confederation: 'UEFA', prestige: 91, primaryColor: '#ffffff', secondaryColor: '#dc2626' },
  { id: 'nat_ger', name: 'Alemanha 🇩🇪', shortName: 'GER', country: 'Alemanha', confederation: 'UEFA', prestige: 90, primaryColor: '#ffffff', secondaryColor: '#111827' },
  { id: 'nat_por', name: 'Portugal 🇵🇹', shortName: 'POR', country: 'Portugal', confederation: 'UEFA', prestige: 91, primaryColor: '#dc2626', secondaryColor: '#15803d' },
  { id: 'nat_ita', name: 'Itália 🇮🇹', shortName: 'ITA', country: 'Itália', confederation: 'UEFA', prestige: 88, primaryColor: '#1d4ed8', secondaryColor: '#ffffff' },
  { id: 'nat_uru', name: 'Uruguai 🇺🇾', shortName: 'URU', country: 'Uruguai', confederation: 'CONMEBOL', prestige: 88, primaryColor: '#38bdf8', secondaryColor: '#111827' },
  { id: 'nat_col', name: 'Colômbia 🇨🇴', shortName: 'COL', country: 'Colômbia', confederation: 'CONMEBOL', prestige: 87, primaryColor: '#facc15', secondaryColor: '#1d4ed8' },
  { id: 'nat_ned', name: 'Holanda 🇳🇱', shortName: 'NED', country: 'Holanda', confederation: 'UEFA', prestige: 89, primaryColor: '#f97316', secondaryColor: '#ffffff' },
  { id: 'nat_bel', name: 'Bélgica 🇧🇪', shortName: 'BEL', country: 'Bélgica', confederation: 'UEFA', prestige: 86, primaryColor: '#dc2626', secondaryColor: '#facc15' },
  { id: 'nat_mar', name: 'Marrocos 🇲🇦', shortName: 'MAR', country: 'Marrocos', confederation: 'CAF', prestige: 85, primaryColor: '#dc2626', secondaryColor: '#15803d' },
  { id: 'nat_jpn', name: 'Japão 🇯🇵', shortName: 'JPN', country: 'Japão', confederation: 'AFC', prestige: 84, primaryColor: '#1d4ed8', secondaryColor: '#ffffff' },
  { id: 'nat_usa', name: 'EUA 🇺🇸', shortName: 'USA', country: 'EUA', confederation: 'CONCACAF', prestige: 83, primaryColor: '#1e3a8a', secondaryColor: '#dc2626' },
  { id: 'nat_cro', name: 'Croácia 🇭🇷', shortName: 'CRO', country: 'Croácia', confederation: 'UEFA', prestige: 86, primaryColor: '#dc2626', secondaryColor: '#ffffff' },
];

function clubToCupTeam(c: Club): IntlCupTeam {
  return {
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    country: 'Brasil',
    confederation: 'CONMEBOL',
    prestige: c.prestige,
    primaryColor: c.primaryColor,
    secondaryColor: c.secondaryColor,
  };
}

function euroClubToCupTeam(c: EuropeClub): IntlCupTeam {
  return {
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    country: c.country,
    confederation: c.league === 'SAU' ? 'AFC' : c.league === 'USA' ? 'CONCACAF' : 'UEFA',
    prestige: c.prestige,
    primaryColor: c.primaryColor,
    secondaryColor: c.secondaryColor,
  };
}

function buildBracketMatches(teams: IntlCupTeam[], round: 1 | 2 | 3 | 4): IntlCupMatch[] {
  const shuffled = [...teams].sort(() => Math.random() - 0.5);
  const matches: IntlCupMatch[] = [];
  for (let i = 0; i < shuffled.length; i += 2) {
    if (!shuffled[i + 1]) break;
    matches.push({
      id: uid('icm'),
      round,
      home: shuffled[i],
      away: shuffled[i + 1],
      homeGoals: null,
      awayGoals: null,
      winner: null,
    });
  }
  return matches;
}

export function createSeasonInternationalTournaments(
  season: number,
  clubs: Club[],
  europeClubs: EuropeClub[]
): {
  libertadores: IntlTournamentState;
  sulAmericana: IntlTournamentState;
  championsLeague: IntlTournamentState;
  nationalTeamCup: IntlTournamentState | null;
} {
  const serieA = sortLeagueTable(clubs.filter((c) => c.division === 1));
  const libBr = serieA.slice(0, 6).map(clubToCupTeam);
  const sulBr = serieA.slice(6, 12).map(clubToCupTeam);

  const libTeams = [...libBr, ...CONMEBOL_GUESTS.slice(0, 10)];
  const sulTeams = [...sulBr, ...CONMEBOL_GUESTS.slice(4, 14)];

  const uefaTop = [...europeClubs]
    .filter((c) => c.league !== 'SAU' && c.league !== 'USA')
    .sort((a, b) => b.prestige - a.prestige)
    .slice(0, 16)
    .map(euroClubToCupTeam);

  // National Team Championship: World Cup every 4 years (2026, 2030, 2034...) & Continental Cup on even off-years (2028, 2032...)
  let nationalTeamCup: IntlTournamentState | null = null;
  if (season % 4 === 2) {
    // 2026, 2030, 2034 = Copa do Mundo FIFA!
    nationalTeamCup = {
      id: 'selecoes',
      name: `Copa do Mundo FIFA ${season}`,
      season,
      currentRound: 1,
      matches: buildBracketMatches(NATIONAL_TEAMS_POOL, 1),
      champion: null,
      runnerUp: null,
      prizeMoney: 0,
      active: true,
      calledUpClientNames: [],
    };
  } else if (season % 2 === 0) {
    // 2028, 2032 = Copa América & Torneio das Nações!
    nationalTeamCup = {
      id: 'selecoes',
      name: `Copa das Nações & América ${season}`,
      season,
      currentRound: 2,
      matches: buildBracketMatches(NATIONAL_TEAMS_POOL.slice(0, 8), 2),
      champion: null,
      runnerUp: null,
      prizeMoney: 0,
      active: true,
      calledUpClientNames: [],
    };
  }

  return {
    libertadores: {
      id: 'libertadores',
      name: `Copa Libertadores ${season}`,
      season,
      currentRound: 1,
      matches: buildBracketMatches(libTeams, 1),
      champion: null,
      runnerUp: null,
      prizeMoney: 8_500_000,
      active: true,
    },
    sulAmericana: {
      id: 'sulamericana',
      name: `Copa Sul-Americana ${season}`,
      season,
      currentRound: 1,
      matches: buildBracketMatches(sulTeams, 1),
      champion: null,
      runnerUp: null,
      prizeMoney: 3_600_000,
      active: true,
    },
    championsLeague: {
      id: 'champions',
      name: `UEFA Champions League ${season}`,
      season,
      currentRound: 1,
      matches: buildBracketMatches(uefaTop, 1),
      champion: null,
      runnerUp: null,
      prizeMoney: 14_000_000,
      active: true,
    },
    nationalTeamCup,
  };
}

function simulateTournamentRound(
  t: IntlTournamentState
): { updated: IntlTournamentState; finishedNow: boolean } {
  if (!t.active || t.currentRound >= 5) return { updated: t, finishedNow: false };
  const round = t.currentRound as 1 | 2 | 3 | 4;
  const roundMatches = t.matches.filter((m) => m.round === round);
  if (roundMatches.length === 0) return { updated: t, finishedNow: false };

  const winners: IntlCupTeam[] = [];
  let runnerUp: IntlCupTeam | null = t.runnerUp;

  const nextMatches = t.matches.map((m) => {
    if (m.round !== round) return m;
    const diff = m.home.prestige + 1.2 - m.away.prestige + (Math.random() * 14 - 7);
    const hg = clamp(Math.round(1.35 + diff * 0.08 + Math.random() * 1.4 - 0.6), 0, 5);
    const ag = clamp(Math.round(1.15 - diff * 0.08 + Math.random() * 1.4 - 0.6), 0, 5);

    let winner: IntlCupTeam;
    let penaltiesNote: string | undefined;
    if (hg > ag) {
      winner = m.home;
    } else if (ag > hg) {
      winner = m.away;
    } else {
      const hp = randInt(3, 5);
      const ap = hp === 5 ? 4 : hp + (Math.random() < 0.5 ? 1 : -1);
      winner = hp > ap ? m.home : m.away;
      penaltiesNote = `Pênaltis ${hp}x${Math.max(1, ap)}`;
    }
    winners.push(winner);
    if (round === 4) {
      runnerUp = winner.id === m.home.id ? m.away : m.home;
    }
    return { ...m, homeGoals: hg, awayGoals: ag, penaltiesNote, winner };
  });

  if (round === 4 || winners.length <= 1) {
    return {
      updated: {
        ...t,
        currentRound: 5,
        matches: nextMatches,
        champion: winners[0] ?? null,
        runnerUp,
        active: false,
      },
      finishedNow: true,
    };
  }

  const nextRound = (round + 1) as 2 | 3 | 4;
  const pairedNext: IntlCupMatch[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    if (!winners[i + 1]) break;
    pairedNext.push({
      id: uid('icm'),
      round: nextRound,
      home: winners[i],
      away: winners[i + 1],
      homeGoals: null,
      awayGoals: null,
      winner: null,
    });
  }

  return {
    updated: {
      ...t,
      currentRound: nextRound,
      matches: [...nextMatches, ...pairedNext],
    },
    finishedNow: false,
  };
}

function buildAnnualClubWorldCup(
  season: number,
  libChamp: IntlCupTeam | null,
  uclChamp: IntlCupTeam | null,
  sulChamp: IntlCupTeam | null,
  clubs: Club[],
  europeClubs: EuropeClub[]
): IntlTournamentState {
  const conmebol =
    libChamp ??
    clubToCupTeam(sortLeagueTable(clubs.filter((c) => c.division === 1))[0]);
  const uefa =
    uclChamp ??
    euroClubToCupTeam([...europeClubs].sort((a, b) => b.prestige - a.prestige)[0]);
  const caf = pick(CAF_CHAMPS);
  const afc = pick(AFC_CHAMPS);
  const concacaf = pick(CONCACAF_CHAMPS);
  const ofc = OFC_CHAMP;

  // Authentic FIFA Intercontinental / Club World Cup: Libertadores + Champions + CAF + AFC + CONCACAF + OFC + Sul-Americana + País-Sede!
  const extra1 =
    sulChamp && sulChamp.id !== conmebol.id
      ? sulChamp
      : pick(AFC_CHAMPS.filter((c) => c.id !== afc.id));
  const extra2 = pick(CAF_CHAMPS.filter((c) => c.id !== caf.id));
  const teams = [conmebol, uefa, caf, afc, concacaf, ofc, extra1, extra2].slice(0, 8);

  return {
    id: 'mundial',
    name: `Mundial de Clubes FIFA ${season}`,
    season,
    currentRound: 2, // Quartas -> Semis -> Final
    matches: buildBracketMatches(teams, 2),
    champion: null,
    runnerUp: null,
    prizeMoney: 11_000_000,
    active: true,
  };
}

function buildSuperClubWorldCup(
  season: number,
  qualifiedPool: IntlCupTeam[],
  clubs: Club[],
  europeClubs: EuropeClub[]
): IntlTournamentState {
  const byId = new Map<string, IntlCupTeam>();
  // Priority 1: All Libertadores/Champions winners over the last 4 years!
  for (const q of qualifiedPool) {
    byId.set(q.id, q);
  }
  // Priority 2: Top Europe, Brazil, Saudi, MLS & Africa clubs to fill 16 teams
  const fillers: IntlCupTeam[] = [
    ...europeClubs
      .filter((c) => c.league !== 'SAU' && c.league !== 'USA')
      .sort((a, b) => b.prestige - a.prestige)
      .slice(0, 8)
      .map(euroClubToCupTeam),
    ...sortLeagueTable(clubs.filter((c) => c.division === 1))
      .slice(0, 4)
      .map(clubToCupTeam),
    ...CAF_CHAMPS.slice(0, 2),
    ...AFC_CHAMPS.slice(0, 2),
    ...CONCACAF_CHAMPS.slice(0, 2),
    ...CONMEBOL_GUESTS.slice(0, 2),
  ];
  for (const f of fillers) {
    if (byId.size >= 16) break;
    if (!byId.has(f.id)) byId.set(f.id, f);
  }

  return {
    id: 'super_mundial',
    name: `🌟 SUPER MUNDIAL DE CLUBES FIFA ${season}`,
    season,
    currentRound: 1, // Oitavas -> Quartas -> Semis -> Final!
    matches: buildBracketMatches(Array.from(byId.values()).slice(0, 16), 1),
    champion: null,
    runnerUp: null,
    prizeMoney: 22_000_000,
    active: true,
  };
}

export function processWeeklyInternationalCups(state: GameState, week: number): GameState {
  let lib = state.libertadores ?? null;
  let sul = state.sulAmericana ?? null;
  let ucl = state.championsLeague ?? null;
  let mundial = state.clubWorldCup ?? null;
  let superMundial = state.superClubWorldCup ?? null;
  let natCup = state.nationalTeamCup ?? null;
  let superQuals = [...(state.superWorldCupQualifiedClubs ?? [])];
  let clubs = [...state.clubs];
  let players = [...state.players];
  let news: NewsItem[] = [...state.news];
  let financeLogs = [...state.financeLogs];
  let agent = { ...state.agent };

  const creditChampionIfDomestic = (t: IntlTournamentState) => {
    const champ = t.champion;
    if (!champ) return;

    // Record Libertadores & Champions winners for the 4-year Super Mundial!
    if (t.id === 'libertadores' || t.id === 'champions' || t.id === 'sulamericana') {
      if (!superQuals.some((q) => q.id === champ.id)) {
        superQuals = [champ, ...superQuals].slice(0, 12);
      }
    }

    const domClub = clubs.find((c) => c.id === champ.id);
    const isOwned = domClub && (state.ownedClubIds ?? []).includes(domClub.id);
    if (domClub && t.prizeMoney > 0) {
      clubs = clubs.map((c) =>
        c.id === domClub.id
          ? {
              ...c,
              cash: c.cash + t.prizeMoney,
              prestige: clamp(c.prestige + 3, 1, 100),
              fanSatisfaction: 100,
            }
          : c
      );
      if (isOwned) {
        agent = {
          ...agent,
          trophiesAsOwner: agent.trophiesAsOwner + 1,
          reputation: clamp(agent.reputation + (t.id === 'super_mundial' ? 12 : 7), 0, 100),
          milestones: [
            {
              season: state.season,
              week,
              text: `CAMPEÃO DA ${t.name.toUpperCase()} com o ${domClub.name}!`,
            },
            ...agent.milestones,
          ].slice(0, 25),
        };
        financeLogs = [
          {
            id: uid('fin'),
            season: state.season,
            week,
            label: `Prêmio Campeão ${t.name} (${domClub.shortName})`,
            amount: t.prizeMoney,
            scope: 'club' as const,
          },
          ...financeLogs,
        ];
      }
    }

    news = [
      {
        id: uid('news'),
        season: state.season,
        week,
        category: 'copa' as const,
        highlight: true,
        headline: `🏆 ${champ.name} É CAMPEÃO DA ${t.name.toUpperCase()}!`,
        body:
          t.id === 'libertadores'
            ? `Título continental épico! ${champ.name} garante vaga no Mundial de Clubes desta temporada e no próximo Super Mundial (4 em 4 anos)!`
            : t.id === 'champions'
              ? `Gigante europeu levanta a Orelhuda e carimba vaga direta no Mundial de Clubes da FIFA!`
              : t.id === 'mundial' || t.id === 'super_mundial'
                ? `${champ.name} vence ${t.runnerUp?.name ?? 'o rival'} na final e conquista o planeta (prêmio ${formatMoney(t.prizeMoney)})!`
                : `${champ.name} derrotou ${t.runnerUp?.name ?? 'o adversário'} na grande decisão!`,
      },
      ...news,
    ];
  };

  // Libertadores & Sul-Americana rounds: Weeks 9, 15, 21, 26
  if ([9, 15, 21, 26].includes(week)) {
    if (lib && lib.active) {
      const r = simulateTournamentRound(lib);
      lib = r.updated;
      if (r.finishedNow) creditChampionIfDomestic(lib);
    }
    if (sul && sul.active) {
      const r = simulateTournamentRound(sul);
      sul = r.updated;
      if (r.finishedNow) creditChampionIfDomestic(sul);
    }
  }

  // UEFA Champions League rounds: Weeks 10, 16, 22, 27
  if ([10, 16, 22, 27].includes(week)) {
    if (ucl && ucl.active) {
      const r = simulateTournamentRound(ucl);
      ucl = r.updated;
      if (r.finishedNow) creditChampionIfDomestic(ucl);
    }
  }

  // Annual Club World Cup (Mundial de Clubes FIFA): created Week 28 (Libertadores + Champions + CAF + AFC + CONCACAF + OFC!), played Weeks 29, 30, 31!
  if (week === 28 && !mundial) {
    mundial = buildAnnualClubWorldCup(
      state.season,
      lib?.champion ?? null,
      ucl?.champion ?? null,
      sul?.champion ?? null,
      clubs,
      state.europeClubs
    );
  }
  if ([29, 30, 31].includes(week) && mundial && mundial.active) {
    const r = simulateTournamentRound(mundial);
    mundial = r.updated;
    if (r.finishedNow) creditChampionIfDomestic(mundial);
  }

  // 4-Year SUPER MUNDIAL DE CLUBES FIFA (2029, 2033, 2037...): created Week 27, played Weeks 28, 29, 30, 31!
  const isSuperWorldCupYear = state.season >= 2029 && (state.season - 2029) % 4 === 0;
  if (isSuperWorldCupYear && week === 27 && !superMundial) {
    superMundial = buildSuperClubWorldCup(state.season, superQuals, clubs, state.europeClubs);
    news = [
      {
        id: uid('news'),
        season: state.season,
        week,
        category: 'copa' as const,
        highlight: true,
        headline: `🌟 COMEÇA O SUPER MUNDIAL DE CLUBES FIFA ${state.season}!`,
        body: `Os 16 maiores clubes do planeta (incluindo os campeões da Libertadores e Champions dos últimos 4 anos) disputam o título mais valioso do mundo!`,
      },
      ...news,
    ];
  }
  if ([28, 29, 30, 31].includes(week) && superMundial && superMundial.active) {
    const r = simulateTournamentRound(superMundial);
    superMundial = r.updated;
    if (r.finishedNow) creditChampionIfDomestic(superMundial);
  }

  // National Team Championship (Copa do Mundo / Copa das Nações): Weeks 13, 18, 23, 25 + Real Client Call-ups!
  if (natCup && natCup.active) {
    if (week === 13) {
      // Call up top eligible client players!
      const calledClients = players.filter(
        (p) => p.isClient && !p.retired && p.injuredWeeks === 0 && p.ovr >= 74
      );
      if (calledClients.length > 0) {
        const calledIds = new Set(calledClients.map((c) => c.id));
        players = players.map((p) => {
          if (!calledIds.has(p.id)) return p;
          const g = p.position === 'ATA' ? randInt(1, 3) : p.position === 'MEI' ? randInt(0, 2) : 0;
          return {
            ...p,
            nationalTeamCaps: (p.nationalTeamCaps ?? 0) + randInt(2, 5),
            nationalTeamGoals: (p.nationalTeamGoals ?? 0) + g,
            marketValue: Math.round((p.marketValue * 1.12) / 50_000) * 50_000,
            morale: clamp(p.morale + 10, 0, 100),
          };
        });
        natCup = {
          ...natCup,
          calledUpClientNames: calledClients.map((c) => c.name),
        };
        news = [
          {
            id: uid('news'),
            season: state.season,
            week,
            category: 'premio' as const,
            highlight: true,
            headline: `🌍 CONVOCADOS PARA A ${natCup.name.toUpperCase()}!`,
            body: `Seus agenciados ${calledClients.map((c) => c.name).join(', ')} foram convocados para defender suas seleções (+12% valor de mercado)!`,
          },
          ...news,
        ];
      }
    }

    if ([13, 18, 23, 25].includes(week)) {
      const r = simulateTournamentRound(natCup);
      natCup = r.updated;
      if (r.finishedNow && natCup.champion) {
        news = [
          {
            id: uid('news'),
            season: state.season,
            week,
            category: 'copa' as const,
            highlight: true,
            headline: `🏆 ${natCup.champion.name} CONQUISTA A ${natCup.name.toUpperCase()}!`,
            body: `Decisão emocionante contra ${natCup.runnerUp?.name ?? 'a rival'} entrou para a história do futebol de seleções!`,
          },
          ...news,
        ];
      }
    }
  }

  return {
    ...state,
    agent,
    clubs,
    players,
    libertadores: lib,
    sulAmericana: sul,
    championsLeague: ucl,
    clubWorldCup: mundial,
    superClubWorldCup: superMundial,
    nationalTeamCup: natCup,
    superWorldCupQualifiedClubs: superQuals,
    news: news.slice(0, 50),
    financeLogs: financeLogs.slice(0, 60),
  };
}
