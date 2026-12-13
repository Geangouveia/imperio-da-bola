import {
  Division,
  FootballBet,
  GameState,
  MatchRecord,
  OFFICE_CONFIG,
} from './types';
import {
  clamp,
  findAnyClub,
  formatMoney,
  getClubSquadOvr,
  getSeasonPhase,
  hasEncryptedPhone,
  sortLeagueTable,
  uid,
} from './format';
import { addXp } from './negotiation';
import { buildCheatDiscoveredEvent } from './lifestyle';
import { pick, randInt } from './worldGen';

// =========================================================================
// 1. CASA DE APOSTAS (FUTEBOL + CAVALOS + CORRUPÇÃO / CORPO MOLE)
// =========================================================================

export interface BettingFixture {
  homeId: string;
  awayId: string;
  division: Division;
  round: number;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
}

export function getNextRoundFixturesForBetting(
  state: GameState,
  division: Division
): BettingFixture[] {
  // Determine next match round
  const nextWeek = state.week + 1;
  const phase = getSeasonPhase(nextWeek);
  const round = phase.matchRound;
  if (!round) return [];

  const schedule =
    division === 1
      ? state.scheduleA
      : division === 2
        ? state.scheduleB
        : division === 3
          ? state.scheduleC
          : state.scheduleD;
  const pairs = schedule[round - 1];
  if (!pairs) return [];

  return pairs.map(([homeId, awayId]) => {
    const hOvr = getClubSquadOvr(homeId, state.players) + 2;
    const aOvr = getClubSquadOvr(awayId, state.players);
    const diff = clamp(hOvr - aOvr, -16, 16);

    const homeProb = clamp(0.42 + diff * 0.022, 0.14, 0.76);
    const drawProb = clamp(0.28 - Math.abs(diff) * 0.005, 0.16, 0.3);
    const awayProb = Math.max(0.1, 1 - homeProb - drawProb);

    const toOdds = (p: number) => Number(clamp(0.92 / p, 1.2, 7.5).toFixed(2));
    return {
      homeId,
      awayId,
      division,
      round,
      homeOdds: toOdds(homeProb),
      drawOdds: toOdds(drawProb),
      awayOdds: toOdds(awayProb),
    };
  });
}

export function placeFootballBetAction(
  state: GameState,
  fixture: BettingFixture,
  pickChoice: 'home' | 'draw' | 'away',
  stake: number
): { state: GameState; feedback: string } {
  if (state.agent.cash < stake) {
    return { state, feedback: `Caixa insuficiente para apostar ${formatMoney(stake)}.` };
  }
  if (state.activeBets.length >= 4) {
    return { state, feedback: 'Máximo de 4 bilhetes ativos por rodada na ImpérioBet.' };
  }

  const odds =
    pickChoice === 'home'
      ? fixture.homeOdds
      : pickChoice === 'draw'
        ? fixture.drawOdds
        : fixture.awayOdds;

  const bet: FootballBet = {
    id: uid('bet'),
    homeId: fixture.homeId,
    awayId: fixture.awayId,
    division: fixture.division,
    pick: pickChoice,
    odds,
    stake,
    weekPlaced: state.week,
    round: fixture.round,
  };

  const home = state.clubs.find((c) => c.id === fixture.homeId);
  const away = state.clubs.find((c) => c.id === fixture.awayId);
  const pickLabel =
    pickChoice === 'home'
      ? `Vitória ${home?.shortName}`
      : pickChoice === 'away'
        ? `Vitória ${away?.shortName}`
        : 'Empate';

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - stake },
      activeBets: [bet, ...state.activeBets],
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Aposta ImpérioBet (${pickLabel} @${odds})`,
          amount: -stake,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Bilhete registrado: ${pickLabel} (${odds}x) — retorno potencial ${formatMoney(Math.round(stake * odds))}!`,
  };
}

export function settleFootballBets(
  state: GameState,
  matches: MatchRecord[]
): GameState {
  if (state.activeBets.length === 0 || matches.length === 0) return state;

  let totalWon = 0;
  let winsCount = 0;
  let lostCount = 0;
  const remainingBets: FootballBet[] = [];
  let financeLogs = [...state.financeLogs];
  let news = [...state.news];

  for (const bet of state.activeBets) {
    const match = matches.find(
      (m) => m.homeId === bet.homeId && m.awayId === bet.awayId && m.round === bet.round
    );
    if (!match) {
      if (bet.weekPlaced + 2 >= state.week) {
        remainingBets.push(bet);
      }
      continue;
    }

    const result: 'home' | 'draw' | 'away' =
      match.homeGoals > match.awayGoals
        ? 'home'
        : match.homeGoals < match.awayGoals
          ? 'away'
          : 'draw';

    if (result === bet.pick) {
      const payout = Math.round(bet.stake * bet.odds);
      totalWon += payout;
      winsCount += 1;
      financeLogs = [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Prêmio ImpérioBet (${bet.odds}x)`,
          amount: payout,
          scope: 'agency' as const,
        },
        ...financeLogs,
      ];
    } else {
      lostCount += 1;
    }
  }

  if (winsCount > 0 || lostCount > 0) {
    news = [
      {
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'vida' as const,
        highlight: totalWon >= 200_000,
        headline:
          winsCount > 0
            ? `🎰 GREEN na ImpérioBet! Você faturou ${formatMoney(totalWon)}!`
            : `🎰 Red nas apostas da rodada (${lostCount} bilhete(s) perdidos).`,
        body: `Resultado da rodada na casa de apostas: ${winsCount} acerto(s) e ${lostCount} erro(s).`,
      },
      ...news,
    ].slice(0, 45);
  }

  return {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + totalWon,
    },
    activeBets: remainingBets,
    financeLogs: financeLogs.slice(0, 60),
    news,
  };
}

export const HORSE_RACE_CARD = [
  { name: 'Cometa Dourado', odds: 1.9, power: 82 },
  { name: 'Vento de Prata', odds: 3.1, power: 75 },
  { name: 'Fúria da Noite', odds: 4.8, power: 69 },
  { name: 'Zebra do Prado', odds: 7.5, power: 62 },
];

export function betOnHorseRaceAction(
  state: GameState,
  horseIdx: number,
  stake: number
): { state: GameState; feedback: string } {
  if (state.horseBetDoneThisWeek) {
    return { state, feedback: 'O páreo oficial desta semana já aconteceu! Avance a semana para o próximo.' };
  }
  if (state.agent.cash < stake) {
    return { state, feedback: `Caixa insuficiente para apostar ${formatMoney(stake)}.` };
  }
  const chosen = HORSE_RACE_CARD[horseIdx];
  if (!chosen) return { state, feedback: 'Cavalo inválido.' };

  const scores = HORSE_RACE_CARD.map((h, i) => ({
    idx: i,
    name: h.name,
    odds: h.odds,
    score: h.power + Math.random() * 28,
  })).sort((a, b) => b.score - a.score);

  const winner = scores[0];
  const won = winner.idx === horseIdx;
  const payout = won ? Math.round(stake * chosen.odds) : 0;
  const net = payout - stake;

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash + net },
      horseBetDoneThisWeek: true,
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: won
            ? `Aposta Hipódromo: ${chosen.name} (${chosen.odds}x)`
            : `Aposta Hipódromo perdida (${chosen.name})`,
          amount: net,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: won
      ? `🐎 VITÓRIA NO PHOTO-FINISH! ${winner.name} venceu o páreo e você ganhou ${formatMoney(payout)} (${chosen.odds}x)!`
      : `🐎 ${winner.name} venceu o páreo! Seu cavalo (${chosen.name}) ficou em ${
          scores.findIndex((s) => s.idx === horseIdx) + 1
        }º lugar.`,
  };
}

// =========================================================================
// 2. CORRUPÇÃO / MANIPULAÇÃO ("FAZER CORPO MOLE")
// =========================================================================

export function orderPlayerSabotageAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient);
  if (!player || !player.clubId) {
    return { state, feedback: 'Selecione um cliente que esteja atuando em um clube.' };
  }
  if (player.sabotageNextMatch) {
    return { state, feedback: `${player.name} já está combinado para fazer corpo mole na próxima rodada!` };
  }

  const bribe = Math.max(
    180_000,
    Math.round((player.marketValue * 0.14) / 20_000) * 20_000
  );

  // Honest/Professional players can reject or even fire you!
  const acceptChance =
    player.personality === 'Polêmico'
      ? 0.9
      : player.personality === 'Ambicioso'
        ? 0.72
        : player.personality === 'Estrela'
          ? 0.55
          : 0.3;

  if (Math.random() > acceptChance) {
    const quit = Math.random() < 0.45;
    return {
      state: {
        ...state,
        agent: {
          ...state.agent,
          reputation: clamp(state.agent.reputation - 5, 0, 100),
          corruptionRisk: clamp((state.agent.corruptionRisk ?? 0) + 12, 0, 100),
        },
        players: state.players.map((p) =>
          p.id === player.id
            ? {
                ...p,
                isClient: quit ? false : true,
                loyalty: clamp(p.loyalty - 35, 5, 100),
              }
            : p
        ),
      },
      feedback: quit
        ? `🚨 ${player.name} ficou REVOLTADO com a proposta de corpo mole e ROMPEU contrato com você! (-5 Rep)`
        : `${player.name} recusou fazer corpo mole e perdeu confiança em você! (-35 Lealdade)`,
    };
  }

  const encrypted = hasEncryptedPhone(state);
  const pfShieldActive = (state.agent.pfProtectionWeeks ?? 0) > 0;
  const rawHeat = encrypted ? 14 : 26;
  const heatGain = pfShieldActive ? Math.max(4, Math.round(rawHeat * 0.35)) : rawHeat;

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash + bribe,
        corruptionRisk: clamp((state.agent.corruptionRisk ?? 0) + heatGain, 0, 100),
      },
      players: state.players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              sabotageNextMatch: true,
              morale: clamp(p.morale - 8, 10, 100),
            }
          : p
      ),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Acordo clandestino ("corpo mole" ${player.name})`,
          amount: bribe,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `💰 Esquema fechado! +${formatMoney(bribe)} na conta. ${player.name} fará corpo mole na próxima rodada! (Risco PF: +${heatGain}%${
      pfShieldActive
        ? ` — 🛡️ Blindagem PF (${state.agent.pfBribedOfficerName ?? 'Contato'}) cobriu seus rastros!`
        : encrypted
          ? ' — protegido pelo Vertu!'
          : ''
    })`,
  };
}

// =========================================================================
// 3. PRESIDÊNCIA EXECUTIVA DE GIGANTES (RENÚNCIA À AGÊNCIA + RISCO DEMISSÃO)
// =========================================================================

export function acceptGiantPresidencyAction(
  state: GameState,
  inviteId: string
): { state: GameState; feedback: string } {
  const invite = state.presidentInvites.find((i) => i.id === inviteId);
  if (!invite) return { state, feedback: 'Convite indisponível.' };
  if (state.agent.reputation < invite.minReputation) {
    return {
      state,
      feedback: `O conselho do ${invite.clubName} exige Reputação mínima ${invite.minReputation} (atual: ${state.agent.reputation}).`,
    };
  }
  if (state.executivePresidency) {
    return { state, feedback: 'Você já está exercendo a presidência executiva de um clube!' };
  }

  // Must RESIGN the agency! All clients are released and office closed until returning/fired
  const releasedPlayers = state.players.map((p) =>
    p.isClient ? { ...p, isClient: false } : p
  );

  // If owned one or more domestic clubs, liquidate shares cleanly at 95%
  let liquidationCash = 0;
  const clubs = state.clubs.map((c) => {
    if ((c.id === state.ownedClubId || state.ownedClubIds.includes(c.id)) && c.sharesOwned > 0) {
      liquidationCash += Math.round(c.valuation * (c.sharesOwned / 100) * 0.95);
      return { ...c, sharesOwned: 0 };
    }
    return c;
  });

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash + liquidationCash,
          agencyResigned: true,
          reputation: clamp(state.agent.reputation + 10, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `RENUNCIOU À AGÊNCIA para assumir como Presidente do ${invite.clubName}!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        clubs,
        players: releasedPlayers,
        offers: [],
        ownedClubId: null,
        ownedClubIds: [],
        executivePresidency: {
          clubId: invite.clubId,
          isEurope: invite.isEurope,
          weeklySalary: invite.weeklySalary,
          boardConfidence: 74,
          weeksInCharge: 0,
          stadiumPromoUsedThisWeek: false,
          showHostedThisWeek: false,
          pitchOps: {
            grassQuality: invite.isEurope ? 84 : 74,
            irrigationLevel: invite.isEurope ? 4 : 2,
            drainageLevel: invite.isEurope ? 4 : 2,
            lightingLevel: invite.isEurope ? 4 : 2,
            pitchStyle: 'padrao',
            maintainedThisWeek: false,
          },
          deptStaff: [],
          stadiumLevel: invite.isEurope ? 4 : 3,
          trainingLevel: invite.isEurope ? 4 : 3,
          youthLevel: invite.isEurope ? 4 : 3,
          ticketPrice: invite.isEurope ? 165 : 85,
          fanSatisfaction: 74,
          coachName: invite.isEurope ? 'Carlo Ancelotti' : 'Abel Ferreira',
          coachRating: invite.isEurope ? 91 : 82,
          coachStyle: 'Ofensivo',
          fanActionDoneThisWeek: false,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: invite.isEurope ? ('europa' as const) : ('clube' as const),
            highlight: true,
            headline: `🚨 BOMBA! ${state.agent.name} renuncia à agência e assume o ${invite.clubName}!`,
            body: `O novo Presidente Executivo recebe ${formatMoney(invite.weeklySalary)}/sem e terá cobrança máxima da diretoria — resultados ruins podem gerar demissão!`,
          },
          ...state.news,
        ].slice(0, 45),
      },
      150
    ),
    feedback: `👑 Você renunciou à agência e assumiu como Presidente do ${invite.clubName}! Mantenha o time no topo ou será demitido!`,
  };
}

export function resignExecutivePresidencyAction(state: GameState): { state: GameState; feedback: string } {
  const exec = state.executivePresidency;
  if (!exec) return { state, feedback: 'Você não ocupa presidência executiva.' };
  const club = findAnyClub(state, exec.clubId);

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        agencyResigned: false,
        officeLevel: 1,
        milestones: [
          {
            season: state.season,
            week: state.week,
            text: `Pediu demissão do ${club?.name ?? 'clube'} e reabriu sua agência do zero.`,
          },
          ...state.agent.milestones,
        ].slice(0, 25),
      },
      executivePresidency: null,
      scoutsRemaining: OFFICE_CONFIG[1].scoutsPerWeek,
    },
    feedback: `Você deixou o ${club?.name ?? 'clube'} e recomeçou sua empresa de agenciamento do zero (Escritório Nv.1)!`,
  };
}

export function evaluateExecutivePresidencyWeekly(
  state: GameState,
  recentMatches: MatchRecord[]
): GameState {
  const exec = state.executivePresidency;
  if (!exec) return state;

  const club = findAnyClub(state, exec.clubId);
  if (!club) return state;

  let confidenceDelta = 0;

  if (exec.isEurope && 'league' in club) {
    const leagueTable = [...state.europeClubs.filter((c) => c.league === club.league)].sort(
      (a, b) => b.table.points - a.table.points
    );
    const rank = leagueTable.findIndex((c) => c.id === club.id) + 1;
    if (club.table.played >= 3) {
      if (rank === 1) confidenceDelta = +4;
      else if (rank === 2) confidenceDelta = +1;
      else if (rank <= 4) confidenceDelta = -4;
      else confidenceDelta = -9;
    }
  } else if ('division' in club) {
    const match = recentMatches.find(
      (m) => m.homeId === club.id || m.awayId === club.id
    );
    if (match) {
      const myG = match.homeId === club.id ? match.homeGoals : match.awayGoals;
      const opG = match.homeId === club.id ? match.awayGoals : match.homeGoals;
      confidenceDelta += myG > opG ? 4 : myG === opG ? -1 : -7;
    }
    const table = sortLeagueTable(state.clubs.filter((c) => c.division === club.division));
    const rank = table.findIndex((c) => c.id === club.id) + 1;
    if (club.table.played >= 4 && rank > 5) {
      confidenceDelta -= 3;
    }
  }

  const nextConfidence = clamp(exec.boardConfidence + confidenceDelta, 0, 100);
  const salaryEarned = exec.weeklySalary;

  // FIRED IF CONFIDENCE DROPS BELOW 20!
  if (nextConfidence < 20) {
    return {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash + salaryEarned,
        agencyResigned: false,
        officeLevel: 1, // Restart agency from scratch!
        reputation: clamp(state.agent.reputation - 15, 5, 100),
        milestones: [
          {
            season: state.season,
            week: state.week,
            text: `DEMITIDO da presidência do ${club.name}! Teve que recomeçar a agência do zero.`,
          },
          ...state.agent.milestones,
        ].slice(0, 25),
      },
      executivePresidency: null,
      scoutsRemaining: OFFICE_CONFIG[1].scoutsPerWeek,
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          highlight: true,
          headline: `💥 DEMITIDO! ${club.name} dispensa ${state.agent.name}!`,
          body: `Após campanha abaixo do esperado, o conselho demitiu ${state.agent.name}. Agora ele terá que reconstruir sua empresa de agenciamento do zero!`,
        },
        ...state.news,
      ].slice(0, 45),
      activeEvent: {
        id: uid('evt'),
        templateId: 'fired_from_giant',
        category: 'presidente',
        title: `💥 Você Foi DEMITIDO do ${club.name}!`,
        speaker: `Conselho de Administração • ${club.name}`,
        speakerRole: 'Demissão Imediata',
        description: `"Os resultados em campo não corresponderam ao tamanho do ${club.name}. O conselho decidiu encerrar seu mandato hoje. Como você renunciou à sua antiga agência, terá que recomeçar sua empresa do ZERO!"`,
        choices: [
          {
            id: 'rebuild',
            label: 'Engolir o orgulho e reabrir a agência do zero',
            hint: 'Volta para Escritório Nv. 1 sem atletas na carteira (-15 Reputação)',
            tone: 'safe',
          },
        ],
      },
    };
  }

  return {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + salaryEarned,
    },
    executivePresidency: {
      ...exec,
      boardConfidence: nextConfidence,
      weeksInCharge: exec.weeksInCharge + 1,
      stadiumPromoUsedThisWeek: false,
      showHostedThisWeek: false,
    },
  };
}

// =========================================================================
// 4. SHOWS, PROMOÇÕES DE TORCIDA & EVENTOS NO ESTÁDIO (DONO OU PRESIDENTE!)
// =========================================================================

export function hostClubEventAction(
  state: GameState,
  eventType: 'promo_tickets' | 'mega_show' | 'fan_fest' | 'stadium_tour'
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId ?? state.executivePresidency?.clubId ?? null;
  if (!clubId) return { state, feedback: 'Você precisa ser Dono ou Presidente de um clube.' };
  if (state.clubEventUsedThisWeek) {
    return { state, feedback: 'Você já realizou um grande evento no estádio esta semana!' };
  }

  const domClub = state.clubs.find((c) => c.id === clubId);
  const eurClub = state.europeClubs.find((c) => c.id === clubId);

  if (eurClub && state.executivePresidency) {
    // Actions for European Giant President (boost board confidence & budget!)
    let confGain = 0;
    let budgetDelta = 0;
    let msg = '';
    if (eventType === 'promo_tickets') {
      confGain = 6;
      budgetDelta = -200_000;
      msg = `🎟️ Promoção de ingressos lotou o estádio do ${eurClub.name}! (+6 Confiança da Diretoria)`;
    } else if (eventType === 'mega_show') {
      const profit = randInt(1_200_000, 2_800_000);
      confGain = 5;
      budgetDelta = profit;
      msg = `🎤 Mega Show Internacional na arena do ${eurClub.name} lucrou +${formatMoney(profit)}!`;
    } else if (eventType === 'fan_fest') {
      confGain = 7;
      budgetDelta = 350_000;
      msg = `🎉 Fan Fest Mundial do ${eurClub.name} explodiu nas redes! (+7 Confiança)`;
    } else {
      confGain = 4;
      budgetDelta = 600_000;
      msg = `🏟️ Tour VIP & Evento Corporativo rendeu +${formatMoney(600_000)} ao ${eurClub.name}!`;
    }

    return {
      state: {
        ...state,
        clubEventUsedThisWeek: true,
        europeClubs: state.europeClubs.map((ec) =>
          ec.id === eurClub.id ? { ...ec, budget: ec.budget + budgetDelta } : ec
        ),
        executivePresidency: {
          ...state.executivePresidency,
          boardConfidence: clamp(state.executivePresidency.boardConfidence + confGain, 0, 100),
        },
      },
      feedback: msg,
    };
  }

  if (!domClub) return { state, feedback: 'Clube não encontrado.' };

  let cashDelta = 0;
  let fanDelta = 0;
  let sponsorDelta = 0;
  let moraleDelta = 0;
  let msg = '';
  let headline = '';

  if (eventType === 'promo_tickets') {
    cashDelta = -35_000;
    fanDelta = 14;
    moraleDelta = 7;
    msg = `🎟️ Promoção de ingressos populares lotou o estádio do ${domClub.name}! +14 Torcida e +7 Moral do elenco!`;
    headline = `${domClub.name} faz promoção de ingressos e torcida esgota bilheteria!`;
  } else if (eventType === 'mega_show') {
    const showCost = 140_000;
    if (domClub.cash < showCost) {
      return { state, feedback: `Produção do mega show custa ${formatMoney(showCost)} do caixa do clube.` };
    }
    const gross = Math.round((320_000 + domClub.stadiumLevel * 240_000) * (0.85 + Math.random() * 0.4));
    cashDelta = gross - showCost;
    fanDelta = 5;
    msg = `🎤 MEGA SHOW LOTADO na arena do ${domClub.name}! Lucro líquido de +${formatMoney(cashDelta)} nos cofres!`;
    headline = `Show histórico no estádio do ${domClub.name} rende ${formatMoney(cashDelta)} ao clube!`;
  } else if (eventType === 'fan_fest') {
    const cost = 70_000;
    if (domClub.cash < cost) {
      return { state, feedback: `Campanha Sócio-Torcedor custa ${formatMoney(cost)} do caixa do clube.` };
    }
    cashDelta = -cost;
    sponsorDelta = 12_000 + domClub.stadiumLevel * 5_000;
    fanDelta = 10;
    msg = `🎉 Campanha Sócio-Torcedor bombou! Receita fixa semanal do clube subiu +${formatMoney(sponsorDelta)}/sem!`;
    headline = `Onda de novos sócios-torcedores turbina finanças do ${domClub.name}!`;
  } else {
    const revenue = 110_000 + domClub.stadiumLevel * 65_000;
    cashDelta = revenue;
    fanDelta = 4;
    msg = `🏟️ Evento Corporativo & Tour no Estádio rendeu +${formatMoney(revenue)} ao ${domClub.name}!`;
    headline = `${domClub.name} lucra com eventos corporativos e visitas guiadas na arena.`;
  }

  return {
    state: addXp(
      {
        ...state,
        clubEventUsedThisWeek: true,
        clubs: state.clubs.map((c) =>
          c.id === domClub.id
            ? {
                ...c,
                cash: c.cash + cashDelta,
                fanSatisfaction: clamp(c.fanSatisfaction + fanDelta, 0, 100),
                weeklySponsor: c.weeklySponsor + sponsorDelta,
              }
            : c
        ),
        executivePresidency: state.executivePresidency
          ? {
              ...state.executivePresidency,
              boardConfidence: clamp(state.executivePresidency.boardConfidence + 4, 0, 100),
            }
          : null,
        players:
          moraleDelta > 0
            ? state.players.map((p) =>
                p.clubId === domClub.id ? { ...p, morale: clamp(p.morale + moraleDelta, 0, 100) } : p
              )
            : state.players,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline,
            body: msg,
          },
          ...state.news,
        ].slice(0, 45),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Evento no estádio (${domClub.shortName})`,
            amount: cashDelta,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      20
    ),
    feedback: msg,
  };
}

// =========================================================================
// 5. BALADAS & FESTAS VIP COM JOGADORES (RISCO DE PROBLEMA COM A MULHER!)
// =========================================================================

export function hostPlayerPartyAction(
  state: GameState,
  scale: 'resenha_casal' | 'balada' | 'festa_mansao'
): { state: GameState; feedback: string } {
  if (state.partyHostedThisWeek) {
    return { state, feedback: 'Você já organizou uma confraternização/festa esta semana!' };
  }
  const cost = scale === 'festa_mansao' ? 85_000 : scale === 'balada' ? 25_000 : 18_000;
  if (state.agent.cash < cost) {
    return { state, feedback: `Você precisa de ${formatMoney(cost)} para organizar esse evento.` };
  }

  const loyaltyGain = scale === 'festa_mansao' ? 15 : scale === 'balada' ? 10 : 7;
  const moraleGain = scale === 'festa_mansao' ? 14 : scale === 'balada' ? 9 : 8;
  const formHit = scale === 'festa_mansao' ? 4 : scale === 'balada' ? 2 : 0;
  const repGain = scale === 'festa_mansao' ? 3 : scale === 'balada' ? 1 : 1;

  const updatedPlayers = state.players.map((p) =>
    p.isClient
      ? {
          ...p,
          loyalty: clamp(p.loyalty + loyaltyGain, 0, 100),
          morale: clamp(p.morale + moraleGain, 0, 100),
          form: clamp(p.form - formHit, 25, 100),
        }
      : p
  );

  const encrypted = hasEncryptedPhone(state);
  let partner = state.partner;
  let triggerEvent = state.activeEvent;
  let partnerWarning = '';

  if (partner) {
    if (scale === 'resenha_casal') {
      // Convidou a esposa/namorada junto! Clima ótimo, zero briga!
      partner = {
        ...partner,
        affection: clamp(partner.affection + 10, 0, 100),
        suspicion: clamp(partner.suspicion - 10, 0, 100),
      };
      partnerWarning = ` ❤️ ${partner.name} adorou participar da resenha com os jogadores (+10 Afeto)!`;
    } else {
      // Balada VIP ou Mega Festa: convivência natural — a esposa NÃO pega direto toda vez!
      const suspGain = scale === 'festa_mansao' ? (encrypted ? 12 : 20) : encrypted ? 6 : 12;
      const nextSusp = clamp(partner.suspicion + suspGain, 0, 100);
      partner = {
        ...partner,
        suspicion: nextSusp,
        affection: clamp(partner.affection - (scale === 'festa_mansao' ? 4 : 2), 5, 100),
      };
      // Chance bem mais equilibrada e realista (12%–16% na balada, ~26% na mega festa)
      const blowupChance =
        (scale === 'festa_mansao' ? 0.25 : 0.13) * (partner.jealousy / 70) * (encrypted ? 0.55 : 1);

      if (Math.random() < blowupChance) {
        triggerEvent = buildCheatDiscoveredEvent(state, partner);
        partnerWarning = ` 🚨 Vazou foto da festa nos stories e ${partner.name} ficou furiosa!`;
      } else {
        partnerWarning = ` (Tudo tranquilo em casa — desconfiança atual: ${nextSusp}%.)`;
      }
    }
  }

  return {
    state: {
      ...state,
      partyHostedThisWeek: true,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        reputation: clamp(state.agent.reputation + repGain, 0, 100),
      },
      players: updatedPlayers,
      partner,
      activeEvent: triggerEvent,
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'vida' as const,
          headline:
            scale === 'resenha_casal'
              ? `🥩 Churrasco de integração de ${state.agent.name} une atletas e famílias!`
              : scale === 'festa_mansao'
                ? `🥂 Festa VIP de ${state.agent.name} reúne craques até o amanhecer!`
                : `🎶 ${state.agent.name} fecha camarote em balada com seus atletas`,
          body:
            scale === 'resenha_casal'
              ? `Evento familiar fortaleceu o vestiário e rendeu elogios pela união da agência.`
              : `Clima de resenha aumentou o entrosamento e a lealdade dos atletas.`,
        },
        ...state.news,
      ].slice(0, 45),
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label:
            scale === 'resenha_casal'
              ? 'Churrasco / Resenha com atletas e família'
              : scale === 'festa_mansao'
                ? 'Mega Festa VIP com atletas'
                : 'Camarote em balada com atletas',
          amount: -cost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback:
      scale === 'resenha_casal'
        ? `🥩 Resenha excelente! Atletas ganharam +${loyaltyGain} Lealdade e +${moraleGain} Moral.${partnerWarning}`
        : `🥂 Noitada top! Atletas ganharam +${loyaltyGain} Lealdade e +${moraleGain} Moral.${partnerWarning}`,
  };
}

// =========================================================================
// 6. PATROCÍNIO DA EMPRESA A CLUBES (V4)
// =========================================================================

export function getClubSponsorshipCost(division: Division): { cost: number; repGain: number } {
  if (division === 1) return { cost: 1_150_000, repGain: 9 };
  if (division === 2) return { cost: 480_000, repGain: 6 };
  if (division === 3) return { cost: 220_000, repGain: 4 };
  return { cost: 90_000, repGain: 3 };
}

export function sponsorClubAction(
  state: GameState,
  clubId: string
): { state: GameState; feedback: string } {
  if (state.agent.agencyResigned) {
    return { state, feedback: 'Sua agência está pausada enquanto você preside um clube gigante.' };
  }
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };
  if (state.clubSponsorships.some((s) => s.clubId === clubId)) {
    return { state, feedback: `A ${state.agent.agencyName} já patrocina o ${club.name}!` };
  }
  if (state.clubSponsorships.length >= 3) {
    return { state, feedback: 'Limite de 3 clubes patrocinados simultaneamente atingido.' };
  }

  const { cost, repGain } = getClubSponsorshipCost(club.division);
  if (state.agent.cash < cost) {
    return { state, feedback: `Caixa insuficiente (${formatMoney(cost)} necessários para patrocinar o ${club.name}).` };
  }

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - cost,
          reputation: clamp(state.agent.reputation + repGain, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `A ${state.agent.agencyName} tornou-se patrocinadora oficial do ${club.name}!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? { ...c, cash: c.cash + cost, fanSatisfaction: clamp(c.fanSatisfaction + 5, 0, 100) }
            : c
        ),
        clubSponsorships: [
          {
            id: uid('csp'),
            clubId: club.id,
            clubName: club.name,
            division: club.division,
            costPaid: cost,
            seasonsRemaining: 1,
            repPerSeason: repGain,
          },
          ...state.clubSponsorships,
        ],
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `💼 ${state.agent.agencyName} estampa sua marca na camisa do ${club.name}!`,
            body: `O patrocínio de ${formatMoney(cost)} reforça o caixa do ${club.name} e dá grande exposição e prestígio à agência de ${state.agent.name}.`,
          },
          ...state.news,
        ].slice(0, 45),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Patrocínio ao clube: ${club.name}`,
            amount: -cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      45
    ),
    feedback: `💼 Marca estampada no ${club.name}! +${repGain} Reputação e +14 Paciência ao negociar com o clube!`,
  };
}


