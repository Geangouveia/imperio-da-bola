import {
  ActiveEvent,
  GameState,
  MatchRecord,
  NewsItem,
  Player,
  PresidencyCampaignState,
  PresidencyTier,
  PresidentInvite,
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
  id: string;
  asker: string;
  question: string;
  options: {
    id: string;
    label: string;
    scoreDelta: number;
    reaction: string;
  }[];
}

export const BOARD_INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q_ffp',
    asker: 'CFO & Comitê de Fair Play Financeiro',
    question:
      '"Como você vai equilibrar contratações de impacto com o teto do Fair Play Financeiro sem quebrar o fluxo de caixa do clube?"',
    options: [
      {
        id: 'ffp_spend_all',
        label: 'Fazer empréstimos bancários pesados e comprar 4 estrelas já nesta janela',
        scoreDelta: -10,
        reaction: 'O CFO fechou a pasta irritado — risco grave de punição esportiva e dívida!',
      },
      {
        id: 'ffp_balanced',
        label: 'Receita recorrente de arena/patrocínios + base estruturada e compras cirúrgicas',
        scoreDelta: 11,
        reaction: 'Excelente! O comitê financeiro elogiou a disciplina e sustentabilidade.',
      },
      {
        id: 'ffp_only_youth',
        label: 'Vender metade dos titulares imediatamente e jogar só com sub-20',
        scoreDelta: -3,
        reaction: 'Os conselheiros temem queda técnica brusca e revolta nas arquibancadas.',
      },
    ],
  },
  {
    id: 'q_conflict',
    asker: 'Presidente do Conselho Deliberativo',
    question:
      '"Você construiu carreira como empresário de atletas. Que garantias institucionais dará aos sócios contra conflito de interesses?"',
    options: [
      {
        id: 'conf_full_audit',
        label: 'Renúncia formal à agência + compliance independente auditando cada negociação',
        scoreDelta: 12,
        reaction: 'Aplausos no conselho! Transparência total ganhou os votos indecisos.',
      },
      {
        id: 'conf_trust',
        label: 'Minha palavra basta — conheço o mercado melhor do que qualquer auditor',
        scoreDelta: -5,
        reaction: 'Soou arrogante; conselheiros mais conservadores ficaram desconfiados.',
      },
      {
        id: 'conf_relative',
        label: 'Passar minha agência para um parente administrar nos bastidores',
        scoreDelta: -14,
        reaction: 'VAIAS! O conselho rejeitou duramente qualquer conflito disfarçado!',
      },
    ],
  },
  {
    id: 'q_dressing_room',
    asker: 'Diretor de Futebol & Ídolo Histórico',
    question:
      '"Um craque titular absoluto chega atrasado em dois treinos antes de um clássico decisivo e ameaça ir à imprensa se for barrado. O que você faz?"',
    options: [
      {
        id: 'dr_private_firm',
        label: 'Reunião fechada com treinador e atleta: multa interna disciplinar, mas proteção pública ao vestiário',
        scoreDelta: 11,
        reaction: 'Liderança madura! Autoridade sem transformar o vestiário em circo midiático.',
      },
      {
        id: 'dr_ignore',
        label: 'Fingir que nada aconteceu porque precisamos dos gols dele no clássico',
        scoreDelta: -9,
        reaction: 'O ídolo balançou a cabeça: "Isso destrói o respeito de todo o elenco!"',
      },
      {
        id: 'dr_public_fight',
        label: 'Dar coletiva detonando o jogador ao vivo na TV para mostrar quem manda',
        scoreDelta: -7,
        reaction: 'Os diretores alertaram que isso desvaloriza o passe e racha o vestiário.',
      },
    ],
  },
  {
    id: 'q_crisis',
    asker: 'Representante das Torcidas & Sócios',
    question:
      '"O time perde 3 partidas seguidas, a torcida protesta no CT e a imprensa pede a cabeça do técnico. Qual é a sua postura como Presidente?"',
    options: [
      {
        id: 'cr_panic_fire',
        label: 'Demitir o treinador no vestiário mesmo antes da coletiva para acalmar as redes',
        scoreDelta: -8,
        reaction: 'Conselho reprovou: gestão por impulso nas redes sociais custa caro.',
      },
      {
        id: 'cr_eval_data',
        label: 'Avaliar desempenho interno com Diretor Esportivo, blindar elenco e só trocar com substituto planejado',
        scoreDelta: 11,
        reaction: 'Os executivos aprovaram o sangue frio e o planejamento profissional!',
      },
      {
        id: 'cr_blame_fans',
        label: 'Criticar publicamente a torcida por não apoiar o clube nas derrotas',
        scoreDelta: -12,
        reaction: 'PÉSSIMA REAÇÃO! Comprar briga com a arquibancada afundou sua aprovação!',
      },
    ],
  },
  {
    id: 'q_stadium_pitch',
    asker: 'Diretor de Operações & Infraestrutura',
    question:
      '"O estádio precisa de modernização no gramado, irrigação e camarotes VIP, mas o departamento de futebol pede reforços imediatos. Como priorizar?"',
    options: [
      {
        id: 'st_phased',
        label: 'Plano em fases: irrigação e gramado agora (reduz lesões) + reforma de arena financiada por naming rights',
        scoreDelta: 11,
        reaction: 'Visão de CEO de elite! Resolve performance em campo sem asfixiar o caixa.',
      },
      {
        id: 'st_ignore_pitch',
        label: 'Esquecer gramado e estádio; torcida só quer saber de contratação bombástica',
        scoreDelta: -7,
        reaction: 'Departamento médico alertou que gramado ruim causa lesões milionárias.',
      },
      {
        id: 'st_halt_football',
        label: 'Congelar contratações por 3 anos para construir camarotes de luxo',
        scoreDelta: -4,
        reaction: 'Risco esportivo alto demais — sem resultado em campo a arena esvazia.',
      },
    ],
  },
  {
    id: 'q_global_brand',
    asker: 'VP de Marketing & Direitos Comerciais',
    question:
      '"Como você pretende multiplicar as receitas comerciais e internacionais do clube nos próximos dois anos?"',
    options: [
      {
        id: 'mk_jack_tickets',
        label: 'Triplicar o preço de todos os ingressos populares imediatamente',
        scoreDelta: -11,
        reaction: 'Conselheiros protestaram: esvazia o estádio e afasta a alma da torcida!',
      },
      {
        id: 'mk_ecosystem',
        label: 'Segmentar ingressos (popular + camarotes), eventos na arena, sócio-torcedor e turnês/patrocínios globais',
        scoreDelta: 11,
        reaction: 'O VP de Marketing anotou tudo — estratégia comercial impecável!',
      },
      {
        id: 'mk_wait',
        label: 'Esperar apenas pela cota tradicional de TV e venda eventual de jogadores',
        scoreDelta: -6,
        reaction: 'Modelo ultrapassado — o conselho busca expansão moderna de receitas.',
      },
    ],
  },
  {
    id: 'q_veteran_idol',
    asker: 'Comitê de Contratos & Elenco',
    question:
      '"Um ídolo de 34 anos entra no último ano de contrato exigindo 4 anos de renovação com o maior salário do elenco. Qual sua estratégia?"',
    options: [
      {
        id: 'vet_perf_clause',
        label: 'Propor 1+1 ano com salário-base equilibrado + bônus altos por jogos, gols e títulos + plano pós-carreira',
        scoreDelta: 12,
        reaction: 'Brilhante! Respeita o ídolo protegendo o orçamento do clube.',
      },
      {
        id: 'vet_give_all',
        label: 'Assinar os 4 anos com salário recorde para evitar qualquer desgaste na imprensa',
        scoreDelta: -8,
        reaction: 'O diretor financeiro alertou que isso engessa a folha por anos!',
      },
      {
        id: 'vet_bench_force',
        label: 'Afastar o ídolo para treinar separado até ele aceitar reduzir o salário à força',
        scoreDelta: -10,
        reaction: 'O vestiário e a torcida odiariam essa falta de respeito com um ídolo.',
      },
    ],
  },
  {
    id: 'q_academy_vs_stars',
    asker: 'Chefe de Scout & Categorias de Base',
    question:
      '"Qual o equilíbrio ideal entre formar joias da base e contratar jogadores prontos no mercado?"',
    options: [
      {
        id: 'ac_hybrid',
        label: 'Espinha dorsal experiente aliada à transição real de 3 a 4 joias da base por temporada com scout global',
        scoreDelta: 11,
        reaction: 'Aprovado em unanimidade — modelo dos clubes mais vencedores do planeta!',
      },
      {
        id: 'ac_sell_kids',
        label: 'Vender toda joia de 17 anos na primeira proposta para comprar veteranos de 32 anos',
        scoreDelta: -8,
        reaction: 'O chefe da base reprovou: "Assim nunca teremos retorno esportivo nem financeiro!"',
      },
      {
        id: 'ac_no_transfers',
        label: 'Proibir contratações externas e depender 100% da base',
        scoreDelta: -3,
        reaction: 'Idealista demais para um clube pressionado por resultados imediatos.',
      },
    ],
  },
  {
    id: 'q_media_leaks',
    asker: 'Diretor de Comunicação & Compliance',
    question:
      '"Um jornalista influente vaza valores confidenciais de uma negociação sigilosa e pressiona por uma entrevista exclusiva. Como reagir?"',
    options: [
      {
        id: 'md_calm_audit',
        label: 'Manter silêncio institucional na negociação, investigar vazamento interno e falar só com contrato assinado',
        scoreDelta: 10,
        reaction: 'Postura de clube grande! Protegeu o poder de barganha nas tratativas.',
      },
      {
        id: 'md_leak_more',
        label: 'Vazar salários do rival em retaliação para desviar o assunto',
        scoreDelta: -9,
        reaction: 'O conselho considerou a atitude amadora e perigosa juridicamente.',
      },
      {
        id: 'md_confirm_live',
        label: 'Confirmar todos os números ao vivo na TV para ganhar curtidas da torcida',
        scoreDelta: -8,
        reaction: 'Isso inflaciona o passe do jogador e pode melar a contratação na hora!',
      },
    ],
  },
  {
    id: 'q_first_year_goal',
    asker: 'Conselho Geral dos Sócios & Acionistas',
    question:
      '"Para encerrar esta sabatina: qual é o seu compromisso concreto de resultado na primeira temporada se vencer a eleição hoje?"',
    options: [
      {
        id: 'fg_realistic_ambition',
        label: 'Brigar pelo topo das competições com futebol competitivo, casa cheia e gestão auditada!',
        scoreDelta: 11,
        reaction: 'Discurso firme, ambicioso e realista — a chapa de oposição sentiu o golpe!',
      },
      {
        id: 'fg_modest',
        label: 'Apenas arrumar a papelada sem prometer briga por objetivos esportivos',
        scoreDelta: -6,
        reaction: 'Os sócios esperam muito mais garra e ambição esportiva!',
      },
      {
        id: 'fg_populist',
        label: 'Prometo vencer 100% dos jogos do ano sem empatar ou perder nenhum!',
        scoreDelta: -7,
        reaction: 'Os CEOs riram — promessa populista sem credibilidade profissional.',
      },
    ],
  },
];

export const CEO_INTERVIEW_QUESTIONS = BOARD_INTERVIEW_QUESTIONS;

export function getTierInterviewConfig(tier: PresidencyTier): {
  totalQuestions: number;
  minPassScore: number;
  baseScore: number;
  label: string;
} {
  if (tier === 'gigante_mundial') {
    return { totalQuestions: 10, minPassScore: 80, baseScore: 14, label: 'Sabatina Rígida • Gigante Mundial' };
  }
  if (tier === 'serie_a') {
    return { totalQuestions: 7, minPassScore: 70, baseScore: 22, label: 'Entrevista Forte • Clube Série A' };
  }
  if (tier === 'serie_bc') {
    return { totalQuestions: 5, minPassScore: 60, baseScore: 30, label: 'Entrevista Mediana • Série B/C' };
  }
  return { totalQuestions: 3, minPassScore: 50, baseScore: 38, label: 'Conversa Direta • Série D' };
}

export function getCampaignQuestion(
  camp: PresidencyCampaignState
): InterviewQuestion | null {
  const ids = camp.questionIds;
  if (ids && ids.length > 0) {
    const qid = ids[camp.questionIndex];
    return BOARD_INTERVIEW_QUESTIONS.find((q) => q.id === qid) ?? null;
  }
  return BOARD_INTERVIEW_QUESTIONS[camp.questionIndex] ?? null;
}

const OPPONENT_NAMES = [
  'Rodolfo Landim Jr.',
  'Florentino Varga',
  'Khaldoon Al-Mansoor',
  'Leila Monteiro',
  'Joan Laporta Filho',
  'Marco Aurélio Cunha Neto',
  'Bap Teixeira',
  'Mário Bittencourt Neto',
];

function launchPresidencyCampaignInternal(
  state: GameState,
  invite: PresidentInvite
): { state: GameState; feedback: string } {
  if (state.executivePresidency) {
    return { state, feedback: 'Você já preside um clube!' };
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

  const tier: PresidencyTier =
    invite.tier ?? (invite.isEurope ? 'gigante_mundial' : 'serie_a');
  const cfg = getTierInterviewConfig(tier);
  const selectedIds = BOARD_INTERVIEW_QUESTIONS.slice(0, cfg.totalQuestions).map((q) => q.id);
  const opponentName = pick(OPPONENT_NAMES);

  const hasInvite = state.presidentInvites.some((i) => i.id === invite.id);
  const nextInvites = hasInvite ? state.presidentInvites : [...state.presidentInvites, invite];

  const campaign: PresidencyCampaignState = {
    inviteId: invite.id,
    clubId: invite.clubId,
    clubName: invite.clubName,
    isEurope: invite.isEurope,
    tier,
    totalQuestions: cfg.totalQuestions,
    minPassScore: cfg.minPassScore,
    questionIds: selectedIds,
    stage: 'interview',
    questionIndex: 0,
    ceoScore: clamp(cfg.baseScore + Math.floor(state.agent.skills.influence * 0.9), 10, 48),
    opponentName,
    feedbackLog: [
      `${cfg.label} no ${invite.clubName}! Você encarará ${cfg.totalQuestions} perguntas rigorosas (meta mínima: ${cfg.minPassScore}/100) antes da votação contra ${opponentName}.`,
    ],
  };

  return {
    state: {
      ...state,
      presidentInvites: nextInvites,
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
    feedback: `🏛️ Candidatura registrada no ${invite.clubName}! Encare as ${cfg.totalQuestions} perguntas da sabatina!`,
  };
}

export function startPresidencyCampaignAction(
  state: GameState,
  inviteId: string
): { state: GameState; feedback: string } {
  const invite = state.presidentInvites.find((i) => i.id === inviteId);
  if (!invite) return { state, feedback: 'Convite não encontrado.' };
  return launchPresidencyCampaignInternal(state, invite);
}

export function startDomesticClubPresidencyCampaignAction(
  state: GameState,
  clubId: string
): { state: GameState; feedback: string } {
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  const tier: PresidencyTier =
    club.division === 1 ? 'serie_a' : club.division <= 3 ? 'serie_bc' : 'serie_d';
  const minRep =
    club.division === 1 ? 68 : club.division === 2 ? 46 : club.division === 3 ? 34 : 20;
  const minDeals =
    club.division === 1 ? 8 : club.division === 2 ? 5 : club.division === 3 ? 3 : 1;
  const campaignCost =
    club.division === 1 ? 320_000 : club.division === 2 ? 140_000 : club.division === 3 ? 65_000 : 28_000;
  const weeklySalary =
    club.division === 1 ? 85_000 : club.division === 2 ? 42_000 : club.division === 3 ? 22_000 : 12_000;

  const existing = state.presidentInvites.find((i) => i.clubId === club.id);
  const invite: PresidentInvite = existing ?? {
    id: `inv_dom_${club.id}`,
    clubId: club.id,
    clubName: club.name,
    isEurope: false,
    tier,
    weeklySalary,
    transferBudget: Math.max(club.cash, club.division === 1 ? 18_000_000 : 2_000_000),
    minReputation: minRep,
    minDealsClosed: minDeals,
    campaignCost,
    targetDescription: `${getTierInterviewConfig(tier).totalQuestions} perguntas • Exige Rep ${minRep} e ${minDeals}+ negócios`,
  };

  return launchPresidencyCampaignInternal(state, invite);
}

export function answerCeoInterviewAction(
  state: GameState,
  optionId: string
): GameState {
  const camp = state.activeCampaign;
  if (!camp || camp.stage !== 'interview') return state;

  const q = getCampaignQuestion(camp);
  const opt = q?.options.find((o) => o.id === optionId);
  if (!opt) return state;

  const totalQs = camp.totalQuestions ?? camp.questionIds?.length ?? BOARD_INTERVIEW_QUESTIONS.length;
  const tier: PresidencyTier = camp.tier ?? (camp.isEurope ? 'gigante_mundial' : 'serie_a');
  const cfg = getTierInterviewConfig(tier);

  const stepScale = totalQs <= 3 ? 1.85 : totalQs <= 5 ? 1.35 : totalQs <= 7 ? 1.1 : 0.85;
  const scaledDelta = Math.round(opt.scoreDelta * stepScale);
  const nextScore = clamp(camp.ceoScore + scaledDelta, 0, 100);
  const nextLog = [...camp.feedbackLog, `P${camp.questionIndex + 1}/${totalQs}: ${opt.reaction}`];
  const nextIndex = camp.questionIndex + 1;

  if (nextIndex < totalQs) {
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

  const minPass = camp.minPassScore ?? cfg.minPassScore;
  const passedBoard = nextScore >= minPass;

  const repBonus =
    (state.agent.reputation - (tier === 'gigante_mundial' ? 75 : tier === 'serie_a' ? 60 : 35)) *
    0.25;
  const influenceFactor = state.agent.skills.influence * 0.85;
  const trophyBonus = state.agent.trophiesAsOwner * 3;
  const randomness = randInt(-5, 5);

  let playerVotePct = clamp(
    Math.round(nextScore * 0.62 + repBonus + influenceFactor + trophyBonus + randomness),
    14,
    82
  );
  if (!passedBoard && playerVotePct > 48) {
    playerVotePct = clamp(Math.round(nextScore * 0.55), 18, 47);
  }
  const opponentVotePct = 100 - playerVotePct;
  const won = passedBoard && playerVotePct > 50;

  let nextState: GameState = {
    ...state,
    activeCampaign: {
      ...camp,
      stage: 'election_result',
      ceoScore: nextScore,
      feedbackLog: [
        ...nextLog,
        passedBoard
          ? `✅ Aprovado na sabatina (${nextScore}/${minPass} mín.)! Urnas abertas...`
          : `❌ Reprovado na sabatina rigorosa (${nextScore}/100 — mínimo exigido: ${minPass}/100)!`,
      ],
      playerVotePct,
      opponentVotePct,
      won,
    },
  };

  if (won) {
    nextState = acceptGiantPresidencyAction(nextState, camp.inviteId).state;
    nextState = {
      ...nextState,
      activeCampaign: {
        ...camp,
        stage: 'election_result',
        ceoScore: nextScore,
        feedbackLog: nextState.activeCampaign?.feedbackLog ?? nextLog,
        playerVotePct,
        opponentVotePct,
        won: true,
      },
    };
  } else {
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
          body: passedBoard
            ? `O candidato ${camp.opponentName} venceu com ${opponentVotePct}% dos votos do conselho.`
            : `O conselho reprovou o candidato na entrevista técnica (${nextScore}/${minPass} exigidos) e elegeu ${camp.opponentName}.`,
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

