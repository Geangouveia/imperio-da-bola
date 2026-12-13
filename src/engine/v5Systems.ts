import {
  ActiveEvent,
  GameState,
  MatchRecord,
  NewsItem,
  Player,
  PresidencyCampaignState,
  RivalAgency,
} from './types';
import {
  clamp,
  findAnyClub,
  formatMoney,
  getAvgRating,
  getDivisionLetter,
  sortLeagueTable,
  uid,
} from './format';
import { pick, randInt } from './worldGen';
import { acceptGiantPresidencyAction } from './v3Systems';

// =========================================================================
// 1. AGÊNCIAS RIVAIS & ALICIAMENTO DE ATLETAS DE OUTRAS AGÊNCIAS
// =========================================================================

export function createRivalAgencies(): RivalAgency[] {
  return [
    { id: 'ag_mendes', name: 'Gestifute Global', bossName: 'Jorge Mendão', prestige: 95, rivalry: 6, poachedByPlayer: 0 },
    { id: 'ag_stellar', name: 'CAA Stellar Sports', bossName: 'Jonathan Barnett Jr.', prestige: 94, rivalry: 5, poachedByPlayer: 0 },
    { id: 'ag_pimenta', name: 'Prime Football FIFA', bossName: 'Rafaela Pimenta Jr.', prestige: 92, rivalry: 5, poachedByPlayer: 0 },
    { id: 'ag_wasserman', name: 'Wasserman World Football', bossName: 'Casey Wasserman', prestige: 91, rivalry: 4, poachedByPlayer: 0 },
    { id: 'ag_rocnation', name: 'Roc Nation Sports Brasil', bossName: 'Frederico Pena', prestige: 90, rivalry: 7, poachedByPlayer: 0 },
    { id: 'ag_zahavi', name: 'Gol International FIFA', bossName: 'Pini Zahavi', prestige: 89, rivalry: 8, poachedByPlayer: 0 },
    { id: 'ag_berto', name: 'Bertolucci & Partners', bossName: 'Giuliano Bertoni', prestige: 88, rivalry: 9, poachedByPlayer: 0 },
    { id: 'ag_cury', name: 'Cury Talent Brasil', bossName: 'André Curioso', prestige: 85, rivalry: 10, poachedByPlayer: 0 },
    { id: 'ag_tfm', name: 'TFM Elite Management', bossName: 'Thiago Freitas', prestige: 83, rivalry: 6, poachedByPlayer: 0 },
    { id: 'ag_rogon', name: 'Rogon International', bossName: 'Roger Wittmann', prestige: 82, rivalry: 6, poachedByPlayer: 0 },
    { id: 'ag_elenko', name: 'Elenko Sports BR', bossName: 'Fernando Garcia', prestige: 80, rivalry: 7, poachedByPlayer: 0 },
    { id: 'ag_un1que', name: 'Un1que Football', bossName: 'Nick Arcuri', prestige: 79, rivalry: 5, poachedByPlayer: 0 },
    { id: 'ag_sampa', name: 'Sampaio Pro Sports', bossName: 'Wagner Ribeiro Neto', prestige: 77, rivalry: 6, poachedByPlayer: 0 },
    { id: 'ag_base', name: 'Base Forte Agenciamento', bossName: 'Eduardo Braga', prestige: 72, rivalry: 4, poachedByPlayer: 0 },
  ];
}

export function assignRivalAgenciesToPlayers(
  players: Player[],
  agencies: RivalAgency[]
): Player[] {
  return players.map((p) => {
    if (p.isClient || p.rivalAgencyId !== undefined) return p;
    // ~72% of players already have a rival agent; ~28% are unrepresented!
    if (Math.random() > 0.72) {
      return { ...p, rivalAgencyId: null };
    }
    const pool =
      p.ovr >= 82
        ? agencies.slice(0, 6)
        : p.ovr >= 74
          ? agencies.slice(2, 10)
          : agencies.slice(6);
    const ag = pick(pool.length > 0 ? pool : agencies);
    return { ...p, rivalAgencyId: ag.id };
  });
}

// Called when player steals a client from a rival agency!
export function applyRivalPoachConsequences(
  state: GameState,
  player: Player,
  rivalAgencyId: string
): {
  rivalAgencies: RivalAgency[];
  repPenalty: number;
  newsItem: NewsItem | null;
} {
  const rival = state.rivalAgencies.find((r) => r.id === rivalAgencyId);
  if (!rival) {
    return { rivalAgencies: state.rivalAgencies, repPenalty: 0, newsItem: null };
  }

  const nextRivalry = clamp(rival.rivalry + 28, 0, 100);
  const updatedAgencies = state.rivalAgencies.map((r) =>
    r.id === rivalAgencyId
      ? { ...r, rivalry: nextRivalry, poachedByPlayer: r.poachedByPlayer + 1 }
      : r
  );

  const newsItem: NewsItem = {
    id: uid('news'),
    season: state.season,
    week: state.week,
    category: 'bastidores',
    highlight: true,
    headline: `⚔️ GUERRA DE AGÊNCIAS! ${state.agent.name} toma ${player.name} da ${rival.name}!`,
    body: `${rival.bossName} disparou contra ${state.agent.agencyName} por aliciamento nos bastidores! Clima de desconforto e rivalidade atingiu ${nextRivalry}% no mercado.`,
  };

  return {
    rivalAgencies: updatedAgencies,
    repPenalty: 2, // Mild ethical discomfort in the market
    newsItem,
  };
}

// =========================================================================
// 2. IMPRENSA DINÂMICA E REALISTA TODA SEMANA (CLUBES, JOGADORES, BASTIDORES)
// =========================================================================

export function generateRichWeeklyPressNews(
  state: GameState,
  recentMatches: MatchRecord[]
): NewsItem[] {
  const items: NewsItem[] = [];
  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));

  // 1. Matchday Drama / Upset / Crisis News
  if (recentMatches.length > 0) {
    // Check biggest upset or biggest blowout in Série A/B
    const scored = recentMatches
      .map((m) => {
        const h = clubMap.get(m.homeId);
        const a = clubMap.get(m.awayId);
        const goalDiff = Math.abs(m.homeGoals - m.awayGoals);
        const upset =
          h && a
            ? (m.homeGoals > m.awayGoals && a.prestige - h.prestige >= 7) ||
              (m.awayGoals > m.homeGoals && h.prestige - a.prestige >= 7)
            : false;
        return { m, h, a, goalDiff, upset };
      })
      .sort((x, y) => Number(y.upset) - Number(x.upset) || y.goalDiff - x.goalDiff);

    const top = scored[0];
    if (top?.h && top?.a) {
      if (top.upset) {
        items.push({
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'rodada',
          headline: `⚡ ZEBRA NA SÉRIE ${getDivisionLetter(top.m.division)}! ${top.h.name} ${top.m.homeGoals}x${top.m.awayGoals} ${top.a.name}`,
          body: `Resultado surpreendente agitou a tabela da Série ${getDivisionLetter(top.m.division)} e gerou forte cobrança da torcida derrotada.`,
        });
      } else if (top.goalDiff >= 3) {
        const winner = top.m.homeGoals > top.m.awayGoals ? top.h : top.a;
        const loser = top.m.homeGoals > top.m.awayGoals ? top.a : top.h;
        items.push({
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'rodada',
          headline: `🔥 GOLEADA! ${winner.name} atropela ${loser.name} (${top.m.homeGoals}x${top.m.awayGoals})`,
          body: `Atuação de gala na Série ${getDivisionLetter(top.m.division)} coloca o técnico do ${loser.name} na corda bamba!`,
        });
      }
    }

    // Check struggling giant in crisis (3+ losses in last 5)
    const strugglingGiant = state.clubs.find(
      (c) =>
        c.division === 1 &&
        c.prestige >= 82 &&
        c.lastResults.filter((r) => r === 'D').length >= 3
    );
    if (strugglingGiant && Math.random() < 0.45) {
      items.push({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'clube',
        headline: `🚨 CRISE NO ${strugglingGiant.name.toUpperCase()}! Torcida protesta na porta do CT`,
        body: `Com sequência ruim no Brasileirão, diretoria do ${strugglingGiant.name} avalia demitir ${strugglingGiant.coach.name} e buscar reforços na janela.`,
      });
    }
  }

  // 2. Player Spotlight / Top Scorer / Europe News
  const hotPlayers = state.players
    .filter((p) => !p.retired && p.seasonStats.goals >= 4)
    .sort((a, b) => b.seasonStats.goals - a.seasonStats.goals);

  if (hotPlayers.length > 0 && Math.random() < 0.65) {
    const star = pick(hotPlayers.slice(0, 6));
    const cl = findAnyClub(state, star.clubId);
    items.push({
      id: uid('news'),
      season: state.season,
      week: state.week,
      category: 'rodada',
      headline: `⭐ Fase iluminada! ${star.name} já soma ${star.seasonStats.goals} gols pelo ${cl?.name ?? 'clube'}`,
      body: `Com média ★${getAvgRating(star)} na temporada, o ${star.position} desperta atenção de seleções e gigantes do mercado.`,
    });
  } else if (state.europeClubs.length > 0 && Math.random() < 0.55) {
    const leaguePick = pick(['ENG', 'ESP', 'ITA'] as const);
    const leader = [...state.europeClubs.filter((c) => c.league === leaguePick)].sort(
      (a, b) => b.table.points - a.table.points
    )[0];
    const leagueLabel =
      leaguePick === 'ENG' ? 'Premier League' : leaguePick === 'ESP' ? 'La Liga' : 'Campeonato Italiano';
    if (leader && leader.table.played > 0) {
      items.push({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'europa',
        headline: `🌍 ${leagueLabel}: ${leader.name} lidera com ${leader.table.points} pontos`,
        body: `Clubes europeus já mapeiam talentos brasileiros de destaque para investir pesado na próxima janela internacional.`,
      });
    }
  }

  // 3. Rival Agency Tension News
  const hostileRival = state.rivalAgencies.find((r) => r.rivalry >= 45);
  if (hostileRival && Math.random() < 0.32) {
    items.push({
      id: uid('news'),
      season: state.season,
      week: state.week,
      category: 'bastidores',
      headline: `🔥 ${hostileRival.bossName} (${hostileRival.name}) critica ${state.agent.agencyName}`,
      body: `"Eles não respeitam a ética do mercado e vivem rondando atletas alheios", disparou o empresário rival em entrevista.`,
    });
  }

  return items.slice(0, 2);
}

// =========================================================================
// 3. CONVOCAÇÃO OFICIAL DA SELEÇÃO BRASILEIRA (DATA FIFA — SEM. 10 E 23!)
// =========================================================================

const NATIONAL_OPPONENTS = [
  { name: 'Argentina', strength: 86 },
  { name: 'França', strength: 87 },
  { name: 'Espanha', strength: 86 },
  { name: 'Inglaterra', strength: 85 },
  { name: 'Uruguai', strength: 82 },
  { name: 'Colômbia', strength: 81 },
  { name: 'Alemanha', strength: 84 },
  { name: 'Portugal', strength: 85 },
];

export function runNationalTeamCallup(state: GameState, week: number): GameState {
  if (week !== 10 && week !== 23) return state;

  // Pick top 15 eligible players (favoring OVR + Form + Goals)
  const eligible = state.players
    .filter((p) => !p.retired && p.injuredWeeks === 0 && p.ovr >= 73)
    .sort((a, b) => {
      const scoreA = a.ovr * 1.4 + a.form * 0.25 + a.seasonStats.goals * 1.2;
      const scoreB = b.ovr * 1.4 + b.form * 0.25 + b.seasonStats.goals * 1.2;
      return scoreB - scoreA;
    });

  const squad = eligible.slice(0, 14);
  if (squad.length === 0) return state;

  const squadIds = new Set(squad.map((p) => p.id));
  const opp = pick(NATIONAL_OPPONENTS);
  const brGoals = randInt(1, 4);
  const oppGoals = randInt(0, 2);

  // Assign international goalscorers
  const goalMap = new Map<string, number>();
  const attackers = squad.filter((p) => p.position === 'ATA' || p.position === 'MEI');
  for (let g = 0; g < brGoals; g++) {
    const sc = pick(attackers.length > 0 ? attackers : squad);
    goalMap.set(sc.id, (goalMap.get(sc.id) ?? 0) + 1);
  }

  const calledClients: Player[] = [];
  const players = state.players.map((p) => {
    if (!squadIds.has(p.id)) return p;
    const isDebut = (p.nationalTeamCaps ?? 0) === 0;
    const goalsScored = goalMap.get(p.id) ?? 0;
    const valMult = isDebut ? 1.14 : 1.05 + goalsScored * 0.04;
    const updated: Player = {
      ...p,
      nationalTeamCaps: (p.nationalTeamCaps ?? 0) + 1,
      nationalTeamGoals: (p.nationalTeamGoals ?? 0) + goalsScored,
      marketValue: Math.round((p.marketValue * valMult) / 50_000) * 50_000,
      morale: clamp(p.morale + 10, 0, 100),
      monthlySponsor: p.isClient ? p.monthlySponsor + (isDebut ? 12_000 : 4_000) : p.monthlySponsor,
    };
    if (p.isClient) calledClients.push(updated);
    return updated;
  });

  const headline =
    calledClients.length > 0
      ? `🇧🇷 CONVOCADOS! ${calledClients.map((c) => c.name).join(', ')} na Seleção Brasileira!`
      : `🇧🇷 Data FIFA: Brasil ${brGoals} x ${oppGoals} ${opp.name}`;

  const body =
    calledClients.length > 0
      ? `Na vitória/duelo Brasil ${brGoals} x ${oppGoals} ${opp.name}, seus atletas brilharam com a Amarelinha e tiveram forte valorização no valor de mercado e patrocínios!`
      : `A Seleção Brasileira entrou em campo pela Data FIFA contra ${opp.name} (${brGoals}x${oppGoals}). Evolua seus atletas para OVR 74+ para vê-los convocados!`;

  return {
    ...state,
    players,
    agent: {
      ...state.agent,
      reputation: clamp(state.agent.reputation + (calledClients.length > 0 ? 4 : 0), 0, 100),
    },
    news: [
      {
        id: uid('news'),
        season: state.season,
        week,
        category: 'premio' as const,
        highlight: calledClients.length > 0,
        headline,
        body,
      },
      ...state.news,
    ].slice(0, 45),
  };
}

// =========================================================================
// 4. PREMIAÇÕES MUNDIAIS (BOLA DE OURO MUNDIAL + PRÊMIOS INDIVIDUAIS!)
// =========================================================================

export function applyEndOfSeasonGlobalAwards(state: GameState): {
  players: Player[];
  worldBestPlayer: { playerId: string; name: string; clubName: string; ovr: number; isClient: boolean };
  bestYoungPlayer: { playerId: string; name: string; clubName: string; age: number; isClient: boolean };
  bestGoalkeeper: { playerId: string; name: string; clubName: string; ovr: number; isClient: boolean };
  premierChampion: string;
  laLigaChampion: string;
  bundesligaChampion: string;
  serieAItaliaChampion: string;
  saudiChampion: string;
  mlsChampion: string;
} {
  const activePlayers = state.players.filter((p) => !p.retired);

  // 1. Melhor Jogador do Mundo (Bola de Ouro Mundial!)
  const worldCandidates = [...activePlayers].sort((a, b) => {
    const scoreA =
      a.ovr * 2.2 +
      (a.isInEurope ? 8 : 0) +
      a.seasonStats.goals * 0.9 +
      getAvgRating(a) * 3.5 +
      (a.nationalTeamCaps ?? 0) * 0.8 +
      Math.random() * 4;
    const scoreB =
      b.ovr * 2.2 +
      (b.isInEurope ? 8 : 0) +
      b.seasonStats.goals * 0.9 +
      getAvgRating(b) * 3.5 +
      (b.nationalTeamCaps ?? 0) * 0.8 +
      Math.random() * 4;
    return scoreB - scoreA;
  });
  const worldWinner = worldCandidates[0];

  // 2. Revelação do Ano (Sub-21 no Brasil/Europa)
  const youngWinner =
    [...activePlayers]
      .filter((p) => p.age <= 21)
      .sort(
        (a, b) =>
          b.ovr * 1.8 + b.seasonStats.goals * 1.1 - (a.ovr * 1.8 + a.seasonStats.goals * 1.1)
      )[0] ?? worldWinner;

  // 3. Luva de Ouro (Melhor Goleiro)
  const gkWinner =
    [...activePlayers]
      .filter((p) => p.position === 'GOL')
      .sort((a, b) => b.ovr + getAvgRating(b) * 2 - (a.ovr + getAvgRating(a) * 2))[0] ??
    worldWinner;

  // 4. Craque do Brasileirão (Série A)
  const domClubMap = new Map(state.clubs.map((c) => [c.id, c]));
  const brWinner = [...activePlayers]
    .filter((p) => p.clubId && domClubMap.get(p.clubId)?.division === 1)
    .sort(
      (a, b) =>
        getAvgRating(b) * 4 + b.seasonStats.goals * 0.9 + b.ovr * 0.5 -
        (getAvgRating(a) * 4 + a.seasonStats.goals * 0.9 + a.ovr * 0.5)
    )[0];

  // Apply HUGE market value boosts & award badges to winners!
  const players = state.players.map((p) => {
    let mult = 1;
    const newAwards = [...(p.awards ?? [])];

    if (worldWinner && p.id === worldWinner.id) {
      mult *= 1.45; // +45% value for World's Best Player!!
      newAwards.unshift(`🌍 Melhor do Mundo ${state.season}`);
    }
    if (brWinner && p.id === brWinner.id) {
      mult *= 1.28; // +28% value for Craque do Brasileirão!
      newAwards.unshift(`🏆 Craque do Brasil ${state.season}`);
    }
    if (youngWinner && p.id === youngWinner.id) {
      mult *= 1.3; // +30% value for Revelação!
      newAwards.unshift(`🌟 Revelação ${state.season}`);
    }
    if (gkWinner && p.id === gkWinner.id) {
      mult *= 1.22; // +22% value for Luva de Ouro!
      newAwards.unshift(`🧤 Luva de Ouro ${state.season}`);
    }

    if (mult === 1) return p;
    const boostedVal = Math.round((p.marketValue * mult) / 50_000) * 50_000;
    return {
      ...p,
      marketValue: boostedVal,
      releaseClause: Math.round((boostedVal * 1.55) / 100_000) * 100_000,
      awards: newAwards.slice(0, 8),
    };
  });

  const topEuro = (league: 'ENG' | 'ESP' | 'GER' | 'ITA' | 'SAU' | 'USA') =>
    [...state.europeClubs.filter((c) => c.league === league)].sort(
      (a, b) => b.table.points - a.table.points
    )[0]?.name ?? 'N/A';

  return {
    players,
    worldBestPlayer: {
      playerId: worldWinner.id,
      name: worldWinner.name,
      clubName: findAnyClub(state, worldWinner.clubId)?.name ?? 'Livre',
      ovr: worldWinner.ovr,
      isClient: worldWinner.isClient,
    },
    bestYoungPlayer: {
      playerId: youngWinner.id,
      name: youngWinner.name,
      clubName: findAnyClub(state, youngWinner.clubId)?.name ?? 'Livre',
      age: youngWinner.age,
      isClient: youngWinner.isClient,
    },
    bestGoalkeeper: {
      playerId: gkWinner.id,
      name: gkWinner.name,
      clubName: findAnyClub(state, gkWinner.clubId)?.name ?? 'Livre',
      ovr: gkWinner.ovr,
      isClient: gkWinner.isClient,
    },
    premierChampion: topEuro('ENG'),
    laLigaChampion: topEuro('ESP'),
    bundesligaChampion: topEuro('GER'),
    serieAItaliaChampion: topEuro('ITA'),
    saudiChampion: topEuro('SAU'),
    mlsChampion: topEuro('USA'),
  };
}

// =========================================================================
// 5. PRESIDÊNCIA DE GIGANTES: ENTREVISTA COM CEOs + ELEIÇÃO DO CONSELHO!
// =========================================================================

export interface InterviewQuestion {
  asker: string;
  question: string;
  options: {
    id: string;
    label: string;
    scoreDelta: number;
    reaction: string;
  }[];
}

export const CEO_INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    asker: 'CEO do Conselho Executivo',
    question:
      '"Como você pretende equilibrar contratações de estrelas globais com o Fair Play Financeiro e a saúde do caixa do clube?"',
    options: [
      {
        id: 'balanced_growth',
        label: 'Unir base forte, receitas de arena/shows e contratações cirúrgicas',
        scoreDelta: 24,
        reaction: 'Os CEOs acenaram em aprovação — visão moderna e sustentável!',
      },
      {
        id: 'spend_all',
        label: 'Gastar todo o caixa em galácticos já na primeira semana!',
        scoreDelta: 6,
        reaction: 'O diretor financeiro franziu a testa com o risco de endividamento.',
      },
      {
        id: 'only_youth',
        label: 'Vender as estrelas e jogar apenas com garotos de 18 anos',
        scoreDelta: 10,
        reaction: 'Os conselheiros duvidaram se isso garante títulos imediatos.',
      },
    ],
  },
  {
    asker: 'Presidente do Conselho Deliberativo',
    question:
      '"Você construiu fama como empresário de jogadores. Como garante aos sócios que não haverá conflito de interesses ao assumir o clube?"',
    options: [
      {
        id: 'full_resign_audit',
        label: 'Renúncia total à agência + auditoria independente em cada transferência',
        scoreDelta: 26,
        reaction: 'Aplausos na sala! Transparência total conquistou os votos indecisos.',
      },
      {
        id: 'trust_me',
        label: 'Minha palavra basta — conheço todo mundo no futebol!',
        scoreDelta: 8,
        reaction: 'Parte do conselho achou a resposta arrogante e pouco institucional.',
      },
      {
        id: 'family_run',
        label: 'Vou passar a agência para um parente administrar por fora',
        scoreDelta: -10,
        reaction: 'VAIAS! Os CEOs odiaram a ideia de conflito de interesse disfarçado!',
      },
    ],
  },
  {
    asker: 'Diretor de Futebol & Representante dos Sócios',
    question:
      '"Qual é o seu compromisso de resultado na primeira temporada se vencer a eleição hoje?"',
    options: [
      {
        id: 'ambitious_smart',
        label: 'Brigar por títulos com futebol dominante e estádio sempre lotado!',
        scoreDelta: 24,
        reaction: 'Discurso firme e realista — a chapa de oposição sentiu o golpe!',
      },
      {
        id: 'modest_safe',
        label: 'Apenas arrumar a casa e ficar no meio da tabela',
        scoreDelta: 4,
        reaction: 'Os sócios de um gigante esperam muito mais ambição!',
      },
      {
        id: 'impossible_promise',
        label: 'Prometo vencer 100% dos jogos sem empatar nenhum!',
        scoreDelta: 9,
        reaction: 'Alguns riram — soou populista demais para os investidores.',
      },
    ],
  },
];

const OPPONENT_NAMES = [
  'Rodolfo Landim Jr.',
  'Florentino Varga',
  'Khaldoon Al-Mansoor',
  'Leila Monteiro',
  'Joan Laporta Filho',
  'Marco Aurélio Cunha Neto',
];

export function startPresidencyCampaignAction(
  state: GameState,
  inviteId: string
): { state: GameState; feedback: string } {
  const invite = state.presidentInvites.find((i) => i.id === inviteId);
  if (!invite) return { state, feedback: 'Convite não encontrado.' };
  if (state.executivePresidency) {
    return { state, feedback: 'Você já preside um clube gigante!' };
  }
  const blockedUntil = state.failedElections?.[invite.clubId];
  if (blockedUntil && state.season < blockedUntil) {
    return {
      state,
      feedback: `Você perdeu a última eleição no ${invite.clubName}. Poderá se candidatar novamente na Temporada ${blockedUntil}!`,
    };
  }
  if (state.agent.reputation < invite.minReputation) {
    return {
      state,
      feedback: `Reputação insuficiente! O ${invite.clubName} exige Reputação mínima ${invite.minReputation} (sua: ${state.agent.reputation}).`,
    };
  }
  if (state.agent.dealsClosed < invite.minDealsClosed) {
    return {
      state,
      feedback: `Currículo curto! O conselho exige pelo menos ${invite.minDealsClosed} negócios fechados (você tem ${state.agent.dealsClosed}).`,
    };
  }
  if (state.agent.cash < invite.campaignCost) {
    return {
      state,
      feedback: `A taxa de registro e campanha eleitoral custa ${formatMoney(invite.campaignCost)}.`,
    };
  }

  const campaign: PresidencyCampaignState = {
    inviteId: invite.id,
    clubId: invite.clubId,
    clubName: invite.clubName,
    isEurope: invite.isEurope,
    stage: 'interview',
    questionIndex: 0,
    ceoScore: 22 + Math.floor(state.agent.skills.influence * 1.5),
    opponentName: pick(OPPONENT_NAMES),
    feedbackLog: [
      `Campanha oficializada no ${invite.clubName}! Você vai encarar 3 perguntas dos CEOs antes da votação do Conselho contra ${pick(OPPONENT_NAMES)}.`,
    ],
  };

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - invite.campaignCost,
      },
      activeCampaign: campaign,
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Campanha eleitoral: ${invite.clubName}`,
          amount: -invite.campaignCost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `🏛️ Candidatura registrada no ${invite.clubName}! Encare a entrevista com os CEOs!`,
  };
}

export function answerCeoInterviewAction(
  state: GameState,
  optionId: string
): GameState {
  const camp = state.activeCampaign;
  if (!camp || camp.stage !== 'interview') return state;

  const q = CEO_INTERVIEW_QUESTIONS[camp.questionIndex];
  const opt = q?.options.find((o) => o.id === optionId);
  if (!opt) return state;

  const nextScore = clamp(camp.ceoScore + opt.scoreDelta, 5, 100);
  const nextLog = [...camp.feedbackLog, `Pergunta ${camp.questionIndex + 1}: ${opt.reaction}`];
  const nextIndex = camp.questionIndex + 1;

  // Still more questions?
  if (nextIndex < CEO_INTERVIEW_QUESTIONS.length) {
    return {
      ...state,
      activeCampaign: {
        ...camp,
        questionIndex: nextIndex,
        ceoScore: nextScore,
        feedbackLog: nextLog,
      },
    };
  }

  // FINAL STAGE: ELECTION COUNTING!
  // Tough realistic formula: needs great CEO interview + high reputation + influence!
  const repFactor = (state.agent.reputation - 55) * 0.35;
  const influenceFactor = state.agent.skills.influence * 1.1;
  const trophyBonus = state.agent.trophiesAsOwner * 4;
  const randomness = randInt(-6, 6);

  const playerVotePct = clamp(
    Math.round(nextScore * 0.56 + repFactor + influenceFactor + trophyBonus + randomness),
    18,
    78
  );
  const opponentVotePct = 100 - playerVotePct;
  const won = playerVotePct > 50;

  let nextState: GameState = {
    ...state,
    activeCampaign: {
      ...camp,
      stage: 'election_result',
      ceoScore: nextScore,
      feedbackLog: nextLog,
      playerVotePct,
      opponentVotePct,
      won,
    },
  };

  if (won) {
    // Officially assume giant club presidency (resigning agency!)
    nextState = acceptGiantPresidencyAction(nextState, camp.inviteId).state;
    nextState = {
      ...nextState,
      activeCampaign: {
        ...camp,
        stage: 'election_result',
        ceoScore: nextScore,
        feedbackLog: nextLog,
        playerVotePct,
        opponentVotePct,
        won: true,
      },
    };
  } else {
    // Lost election! Blocked until next season + press headline
    nextState = {
      ...nextState,
      agent: {
        ...nextState.agent,
        reputation: clamp(nextState.agent.reputation - 3, 0, 100),
      },
      failedElections: {
        ...(nextState.failedElections ?? {}),
        [camp.clubId]: state.season + 1,
      },
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          highlight: true,
          headline: `🗳️ DERROTA NAS URNAS! ${state.agent.name} perde eleição no ${camp.clubName} (${playerVotePct}%)`,
          body: `O candidato ${camp.opponentName} venceu com ${opponentVotePct}% dos votos do conselho e barrou a entrada do empresário.`,
        },
        ...nextState.news,
      ].slice(0, 45),
    };
  }

  return nextState;
}

export function closePresidencyCampaign(state: GameState): GameState {
  return {
    ...state,
    activeCampaign: null,
  };
}

// Also build an active Rival Agency Retaliation RPG event!
export function maybeBuildRivalRetaliationEvent(state: GameState): ActiveEvent | null {
  const hostile = state.rivalAgencies.find((r) => r.rivalry >= 45);
  const clients = state.players.filter((p) => p.isClient && !p.retired);
  if (!hostile || clients.length === 0 || Math.random() > 0.25) return null;

  const target = pick(clients);
  return {
    id: uid('evt'),
    templateId: 'rival_war_retaliation',
    category: 'agencia',
    title: `⚔️ Retaliação da ${hostile.name}!`,
    speaker: hostile.bossName,
    speakerRole: `Dono da ${hostile.name} (Rivalidade ${hostile.rivalry}%)`,
    playerId: target.id,
    amount: 45_000,
    description: `"Você achou que podia roubar atletas da ${hostile.name} sem troco, ${state.agent.name}?! Agora estamos oferecendo contrato milionário para tirar ${target.name} de você e queimando seu nome nos clubes!"`,
    choices: [
      {
        id: 'counter_bonus',
        label: `Blindar ${target.name} com luvas extras (R$ 45 mil)`,
        hint: 'Anula o ataque rival e garante +18 Lealdade',
        cost: 45_000,
        tone: 'money',
      },
      {
        id: 'truce_talk',
        label: 'Propor pacto de não-agressão entre agências',
        hint: 'Reduz -25 Rivalidade e acalma o mercado',
        tone: 'safe',
      },
      {
        id: 'war_press',
        label: 'Ir para a guerra aberta na imprensa!',
        hint: 'Arriscado: pode dar +5 Reputação ou perder lealdade do atleta',
        tone: 'aggressive',
      },
    ],
  };
}

