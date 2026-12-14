import {
  CoachStyle,
  GameState,
  NewsItem,
  Offer,
  Player,
} from './types';
import { clamp, findAnyClub, formatMoney, getAbsoluteWeek, uid } from './format';
import { calculateMonthlyWage, generateCoach, pick, randInt } from './worldGen';

// =========================================================================
// 1. SISTEMA DE RELAÇÕES & INIMIZADES COM CLUBES (-100 a +100)
// =========================================================================

export function getClubRelation(state: GameState, clubId: string | null | undefined): number {
  if (!clubId) return 0;
  return state.clubRelations?.[clubId] ?? 0;
}

export function getClubRelationBadge(score: number): {
  label: string;
  colorClass: string;
} {
  if (score <= -60) {
    return {
      label: `🔥 Inimigo Declarado (${score})`,
      colorClass: 'bg-rose-600/30 border-rose-500/60 text-rose-200',
    };
  }
  if (score <= -25) {
    return {
      label: `⚔️ Inimizade (${score})`,
      colorClass: 'bg-rose-500/18 border-rose-400/45 text-rose-300',
    };
  }
  if (score <= -10) {
    return {
      label: `😒 Clima Tenso (${score})`,
      colorClass: 'bg-amber-500/15 border-amber-400/35 text-amber-200',
    };
  }
  if (score >= 35) {
    return {
      label: `🤝 Aliado (${score > 0 ? '+' : ''}${score})`,
      colorClass: 'bg-emerald-500/18 border-emerald-400/45 text-emerald-300',
    };
  }
  if (score >= 15) {
    return {
      label: `👍 Boa Relação (+${score})`,
      colorClass: 'bg-sky-500/15 border-sky-400/35 text-sky-200',
    };
  }
  return {
    label: `Neutro (${score})`,
    colorClass: 'bg-slate-800 border-slate-700 text-slate-300',
  };
}

export function adjustClubRelation(
  state: GameState,
  clubId: string,
  delta: number,
  reason: string
): { clubRelations: Record<string, number>; clubRelationReasons: Record<string, string>; newScore: number } {
  const prev = state.clubRelations?.[clubId] ?? 0;
  const newScore = clamp(prev + delta, -100, 100);
  return {
    newScore,
    clubRelations: {
      ...(state.clubRelations ?? {}),
      [clubId]: newScore,
    },
    clubRelationReasons: {
      ...(state.clubRelationReasons ?? {}),
      [clubId]: reason,
    },
  };
}

// =========================================================================
// 2. ENTREVISTAS DO EMPRESÁRIO NA IMPRENSA (CHAMAR A MÍDIA & CRIAR INIMIZADES!)
// =========================================================================

export type PressOutletId = 'tv_nacional' | 'tabloide_podcast' | 'setorista';
export type PressTopicId = 'demand_playtime' | 'attack_coach' | 'push_raise' | 'praise_club';

export interface PressOutletMeta {
  id: PressOutletId;
  name: string;
  emoji: string;
  desc: string;
  impactMult: number;
  enmityMult: number;
}

export const AGENT_PRESS_OUTLETS: PressOutletMeta[] = [
  {
    id: 'tv_nacional',
    name: 'Globo Esporte / ESPN',
    emoji: '📺',
    desc: 'Alta credibilidade e enorme alcance nacional/mundial. Risco equilibrado.',
    impactMult: 1.15,
    enmityMult: 1.0,
  },
  {
    id: 'tabloide_podcast',
    name: 'Podcast Polêmico / Tabloide (The Sun / Marca)',
    emoji: '🔥',
    desc: 'Explosão viral! Pressão máxima, mas quase sempre gera INIMIZADE pesada com o clube!',
    impactMult: 1.38,
    enmityMult: 1.55,
  },
  {
    id: 'setorista',
    name: 'Rádio & Portal Setorista do Clube',
    emoji: '📰',
    desc: 'Vai direto à torcida e aos bastidores do clube com menor risco de ruptura total.',
    impactMult: 0.9,
    enmityMult: 0.72,
  },
];

export const AGENT_PRESS_TOPICS: {
  id: PressTopicId;
  label: string;
  emoji: string;
  quotePreview: string;
  riskTag: string;
}[] = [
  {
    id: 'demand_playtime',
    label: 'Cobrar Titularidade ("Precisa Jogar Mais!")',
    emoji: '🔥',
    quotePreview: '“Meu atleta está sendo desperdiçado! Merece jogar mais minutos — se não valorizarem, vamos avaliar saída!”',
    riskTag: 'Pode virar titular absoluto OU gerar inimizade, venda/rescisão!',
  },
  {
    id: 'attack_coach',
    label: 'Detonar o Treinador em Público',
    emoji: '💣',
    quotePreview: '“O treinador não entende o futebol dele e está queimando a carreira do meu jogador!”',
    riskTag: 'ALTO RISCO! Cria inimizade grave com clube & técnico!',
  },
  {
    id: 'push_raise',
    label: 'Pressionar por Aumento / Valorização',
    emoji: '💰',
    quotePreview: '“Gigantes estão ligando toda semana. O clube precisa valorizar o salário dele agora!”',
    riskTag: 'Pode forçar renovação com aumento OU irritar a diretoria.',
  },
  {
    id: 'praise_club',
    label: 'Elogiar Clube, Técnico e Projeto',
    emoji: '🤝',
    quotePreview: '“Ele está muito feliz aqui, respeita o treinador e quer fazer história no clube!”',
    riskTag: 'Seguro • Melhora relação (ajuda a reparar inimizades!).',
  },
];

function buildQuickTransferOfferForPlayer(
  state: GameState,
  player: Player,
  excludeClubId: string
): Offer | null {
  if (player.isInEurope) {
    const euroCandidates = state.europeClubs.filter((ec) => ec.id !== excludeClubId);
    if (euroCandidates.length === 0) return null;
    const buyer = pick(euroCandidates);
    const fee = Math.round((player.marketValue * 0.92) / 100_000) * 100_000;
    const wage = Math.round(Math.max(player.monthlyWage * 0.95, 180_000) / 10_000) * 10_000;
    return {
      id: uid('off'),
      kind: 'europe_transfer',
      playerId: player.id,
      fromClubId: player.clubId,
      toClubId: buyer.id,
      isEurope: true,
      transferFee: fee,
      monthlyWage: wage,
      contractSeasons: 3,
      signOnBonus: Math.max(80_000, Math.round((fee * 0.04) / 10_000) * 10_000),
      commissionPct: player.commissionPct,
      expiresWeek: state.week + 4,
      createdWeek: state.week,
    };
  }
  const domCandidates = state.clubs.filter(
    (c) => c.id !== excludeClubId && c.id !== state.ownedClubId
  );
  if (domCandidates.length === 0) return null;
  const buyer = pick(domCandidates);
  const fee = Math.round((player.marketValue * 0.88) / 50_000) * 50_000;
  const wage = calculateMonthlyWage(Math.max(58, player.ovr), buyer.division);
  return {
    id: uid('off'),
    kind: 'transfer',
    playerId: player.id,
    fromClubId: player.clubId,
    toClubId: buyer.id,
    transferFee: fee,
    monthlyWage: wage,
    contractSeasons: 3,
    signOnBonus: Math.max(15_000, Math.round((Math.max(fee, 300_000) * 0.03) / 5_000) * 5_000),
    commissionPct: player.commissionPct,
    expiresWeek: state.week + 4,
    createdWeek: state.week,
  };
}

export function giveAgentPressInterviewAction(
  state: GameState,
  playerId: string,
  outletId: PressOutletId,
  topicId: PressTopicId
): { state: GameState; feedback: string; headline: string; tone: 'good' | 'bad' | 'mixed' } {
  const player = state.players.find((p) => p.id === playerId && p.isClient && !p.retired);
  if (!player) {
    return { state, feedback: 'Atleta não encontrado.', headline: '', tone: 'bad' };
  }
  if (!player.clubId) {
    return {
      state,
      feedback: `${player.name} está sem clube no momento — ofereça-o ao mercado antes de dar coletiva sobre o clube.`,
      headline: '',
      tone: 'bad',
    };
  }

  const nowAbs = getAbsoluteWeek(state.season, state.week);
  if (player.pressInterviewCooldownAbsWeek && nowAbs < player.pressInterviewCooldownAbsWeek) {
    const rem = player.pressInterviewCooldownAbsWeek - nowAbs;
    return {
      state,
      feedback: `Você já convocou coletiva sobre ${player.name} recentemente. Aguarde ${rem} semana(s) para falar novamente!`,
      headline: '',
      tone: 'bad',
    };
  }

  const club = findAnyClub(state, player.clubId);
  const clubName = club?.name ?? 'Clube';
  const outlet = AGENT_PRESS_OUTLETS.find((o) => o.id === outletId) ?? AGENT_PRESS_OUTLETS[0];
  const squad = state.players
    .filter((p) => p.clubId === player.clubId && !p.retired)
    .sort((a, b) => b.ovr - a.ovr);
  const rankInSquad = squad.findIndex((p) => p.id === player.id) + 1;
  const avgSquadOvr =
    squad.length > 0 ? squad.reduce((s, p) => s + p.ovr, 0) / squad.length : 70;

  // Does the agent actually have a strong case? (good OVR/form/rating or genuinely deserving more minutes!)
  const avgRating =
    player.seasonStats.matches > 0 ? player.seasonStats.ratingSum / player.seasonStats.matches : 6.7;
  const hasStrongCase =
    player.ovr >= avgSquadOvr - 1 ||
    player.form >= 76 ||
    avgRating >= 7.0 ||
    rankInSquad <= 8;

  const influenceBonus = state.agent.skills.influence * 0.025 + state.agent.reputation * 0.002;
  const curRel = getClubRelation(state, player.clubId);
  const relModifier = curRel <= -25 ? -0.18 : curRel >= 25 ? 0.1 : 0;

  let nextPlayers = [...state.players];
  let nextOffers = [...state.offers];
  let nextRelations = { ...(state.clubRelations ?? {}) };
  let nextReasons = { ...(state.clubRelationReasons ?? {}) };
  let repDelta = 0;
  let headline = '';
  let body = '';
  let feedback = '';
  let tone: 'good' | 'bad' | 'mixed' = 'mixed';

  // ---- TOPIC 4: PRAISE CLUB (Safe Diplomacy / Repair Enmity) ----
  if (topicId === 'praise_club') {
    const gain = Math.round(randInt(18, 26) * outlet.impactMult);
    const rel = adjustClubRelation(
      state,
      player.clubId,
      gain,
      `Elogiou publicamente o ${clubName} e o treinador na ${outlet.name}.`
    );
    nextRelations = rel.clubRelations;
    nextReasons = rel.clubRelationReasons;
    repDelta = 1;
    nextPlayers = nextPlayers.map((p) =>
      p.id === player.id
        ? {
            ...p,
            morale: clamp(p.morale + 8, 0, 100),
            loyalty: clamp(p.loyalty + 6, 0, 100),
            pressInterviewCooldownAbsWeek: nowAbs + 2,
          }
        : p
    );
    headline = `🤝 ${state.agent.name} elogia o ${clubName} na ${outlet.name} e blinda ${player.name}`;
    body = `Em entrevista à ${outlet.name}, o empresário afirmou que ${player.name} está 100% comprometido com o ${clubName} e elogiou o trabalho da comissão técnica. A diretoria adorou a postura (+${gain} Relação com ${clubName}).`;
    feedback = `✅ Entrevista diplomática! Relação com o ${clubName} subiu +${gain} (agora ${rel.newScore}) e ${player.name} ganhou +8 Moral!`;
    tone = 'good';
  }

  // ---- TOPIC 3: PUSH FOR RAISE / RENEWAL ----
  else if (topicId === 'push_raise') {
    const successChance = clamp(
      (hasStrongCase ? 0.56 : 0.28) + influenceBonus + relModifier,
      0.15,
      0.84
    );
    if (Math.random() < successChance) {
      const rel = adjustClubRelation(
        state,
        player.clubId,
        -Math.round(8 * outlet.enmityMult),
        `Pressionou a diretoria do ${clubName} por aumento salarial de ${player.name}.`
      );
      nextRelations = rel.clubRelations;
      nextReasons = rel.clubRelationReasons;
      const newWage = Math.round((player.monthlyWage * 1.24) / 2_000) * 2_000;
      const renewalOffer: Offer = {
        id: uid('off'),
        kind: 'renewal',
        playerId: player.id,
        fromClubId: player.clubId,
        toClubId: player.clubId,
        transferFee: 0,
        monthlyWage: newWage,
        contractSeasons: 3,
        signOnBonus: Math.max(25_000, Math.round((player.marketValue * 0.035) / 5_000) * 5_000),
        commissionPct: player.commissionPct,
        expiresWeek: state.week + 3,
        createdWeek: state.week,
      };
      nextOffers = [renewalOffer, ...nextOffers.filter((o) => !(o.playerId === player.id && o.kind === 'renewal'))];
      nextPlayers = nextPlayers.map((p) =>
        p.id === player.id
          ? {
              ...p,
              loyalty: clamp(p.loyalty + 10, 0, 100),
              morale: clamp(p.morale + 7, 0, 100),
              pressInterviewCooldownAbsWeek: nowAbs + 2,
            }
          : p
      );
      headline = `💰 PRESSÃO FUNCIONOU! ${clubName} oferece renovação com aumento para ${player.name}!`;
      body = `Após declaração forte de ${state.agent.name} na ${outlet.name}, a diretoria do ${clubName} correu para abrir mesa de renovação oferecendo ${formatMoney(newWage)}/mês!`;
      feedback = `✅ Gol de placa! O ${clubName} enviou proposta de renovação com aumento (${formatMoney(newWage)}/mês) para a aba Mercado → Ofertas!`;
      tone = 'good';
    } else {
      const drop = Math.round(randInt(24, 34) * outlet.enmityMult);
      const rel = adjustClubRelation(
        state,
        player.clubId,
        -drop,
        `Pressionou publicamente o ${clubName} por aumento na ${outlet.name} e irritou a diretoria.`
      );
      nextRelations = rel.clubRelations;
      nextReasons = rel.clubRelationReasons;
      nextPlayers = nextPlayers.map((p) =>
        p.id === player.id
          ? {
              ...p,
              morale: clamp(p.morale - 6, 0, 100),
              pressInterviewCooldownAbsWeek: nowAbs + 2,
            }
          : p
      );
      headline = `😠 ATRITO! Diretoria do ${clubName} rebate entrevista de ${state.agent.name}`;
      body = `O ${clubName} divulgou nota oficial criticando o empresário de ${player.name} por tentar negociar aumento pela imprensa (${outlet.name}). Relação com o clube despencou (${rel.newScore})!`;
      feedback = `⚠️ O ${clubName} não gostou da pressão! Relação com o clube caiu -${drop} (agora ${rel.newScore}).`;
      tone = 'bad';
    }
  }

  // ---- TOPIC 1 & 2: DEMAND PLAYTIME OR ATTACK COACH (HIGH DRAMA, ENMITY & REAL OUTCOMES!) ----
  else {
    const isAttack = topicId === 'attack_coach';
    const winChance = clamp(
      (hasStrongCase ? (isAttack ? 0.34 : 0.54) : isAttack ? 0.14 : 0.24) +
        influenceBonus +
        relModifier -
        (outletId === 'tabloide_podcast' ? 0.08 : 0),
      0.1,
      0.78
    );

    if (Math.random() < winChance) {
      // SUCCESS!! Coach listens (or yields to pressure) -> Guaranteed Starter + Player Evolves!!
      const ovrGain = player.ovr < player.pot && Math.random() < 0.65 ? 1 : 0;
      const smallEnmity = Math.round((isAttack ? 28 : 10) * outlet.enmityMult);
      const rel = adjustClubRelation(
        state,
        player.clubId,
        -smallEnmity,
        isAttack
          ? `Criticou o técnico do ${clubName} na ${outlet.name}, gerando atrito nos bastidores.`
          : `Pressionou o ${clubName} na ${outlet.name} por minutos para ${player.name}.`
      );
      nextRelations = rel.clubRelations;
      nextReasons = rel.clubRelationReasons;
      repDelta = 2;

      nextPlayers = nextPlayers.map((p) =>
        p.id === player.id
          ? {
              ...p,
              ovr: clamp(p.ovr + ovrGain, 50, 95),
              guaranteedStarterWeeks: 6,
              form: clamp(p.form + 12, 0, 100),
              morale: clamp(p.morale + 14, 0, 100),
              loyalty: clamp(p.loyalty + 14, 0, 100),
              pressInterviewCooldownAbsWeek: nowAbs + 2,
            }
          : p
      );

      headline = `🔥 DEU CERTO! Após entrevista de ${state.agent.name} na ${outlet.name}, ${player.name} ganha vaga de titular no ${clubName}!`;
      body = `Você tinha razão: a repercussão na ${outlet.name} convenceu a comissão técnica do ${clubName} a dar sequência real a ${player.name}. O atleta garantiu titularidade por 6 rodadas${ovrGain > 0 ? ', evoluiu +1 OVR' : ''} e disparou em Forma (+12) e Moral (+14)!`;
      feedback = `✅ O técnico escutou! ${player.name} ganhou vaga de TITULAR por 6 semanas${ovrGain > 0 ? ' e subiu +1 OVR' : ''} (+12 Forma, +14 Moral)!${isAttack ? ` (Atenção: relação c/ ${clubName} caiu -${smallEnmity})` : ''}`;
      tone = 'good';
    } else {
      // BACKFIRE!! Club & Coach FURIOUS -> REAL ENMITY + 1 of 3 dramatic consequences!
      const enmityDrop = Math.round(randInt(isAttack ? 42 : 30, isAttack ? 60 : 44) * outlet.enmityMult);
      const rel = adjustClubRelation(
        state,
        player.clubId,
        -enmityDrop,
        `Falou mal do treinador do ${clubName} na ${outlet.name} exigindo espaço para ${player.name}.`
      );
      nextRelations = rel.clubRelations;
      nextReasons = rel.clubRelationReasons;

      // Pick realistic dramatic fallout:
      // 0: Club puts player on transfer list (generates immediate exit offer!)
      // 1: Club terminates player's contract (becomes Free Agent!)
      // 2: Player hates the public drama (big loyalty hit — can even leave your agency!)
      const roll = Math.random();
      if (roll < 0.44) {
        // 1) Club puts player up for immediate sale!
        const exitOffer = buildQuickTransferOfferForPlayer(state, player, player.clubId);
        if (exitOffer) {
          nextOffers = [exitOffer, ...nextOffers];
        }
        nextPlayers = nextPlayers.map((p) =>
          p.id === player.id
            ? {
                ...p,
                morale: clamp(p.morale - 12, 0, 100),
                form: clamp(p.form - 6, 0, 100),
                pressInterviewCooldownAbsWeek: nowAbs + 2,
              }
            : p
        );
        const buyerName = exitOffer ? findAnyClub(state, exitOffer.toClubId)?.name ?? 'outro clube' : 'mercado';
        headline = `⚔️ GUERRA COM O ${clubName.toUpperCase()}! Clube se irrita com ${state.agent.name} e coloca ${player.name} à venda!`;
        body = `O técnico e a diretoria do ${clubName} detestaram a entrevista explosiva na ${outlet.name} e declararam INIMIZADE contra a ${state.agent.agencyName} (${rel.newScore}). O clube colocou ${player.name} na lista de transferências${exitOffer ? ` e o ${buyerName} já enviou proposta!` : '!'}`;
        feedback = `⚔️ INIMIZADE com o ${clubName} (${rel.newScore})! O clube se irritou e colocou ${player.name} à venda${exitOffer ? ` (proposta do ${buyerName} já está em Mercado → Ofertas!)` : '!'} `;
        tone = 'bad';
      } else if (roll < 0.72) {
        // 2) Club rescinds player's contract immediately!
        nextPlayers = nextPlayers.map((p) =>
          p.id === player.id
            ? {
                ...p,
                clubId: null,
                isInEurope: false,
                contractWeeksLeft: 0,
                morale: clamp(p.morale - 16, 0, 100),
                loyalty: clamp(p.loyalty - 10, 0, 100),
                pressInterviewCooldownAbsWeek: nowAbs + 2,
              }
            : p
        );
        headline = `💥 RESCISÃO! ${clubName} rompe contrato de ${player.name} após polêmica de ${state.agent.name} na ${outlet.name}!`;
        body = `A entrevista incendiária na ${outlet.name} foi a gota d'água: o ${clubName} declarou guerra à ${state.agent.agencyName} (${rel.newScore}) e rescindiu o contrato de ${player.name}, que agora está LIVRE NO MERCADO!`;
        feedback = `💥 BOMBA! O ${clubName} criou INIMIZADE (${rel.newScore}) e RESCINDIU o contrato de ${player.name} — ele agora está Livre no Mercado!`;
        tone = 'bad';
      } else {
        // 3) Player hates the public spectacle -> huge loyalty crash (may break contract with YOUR agency!)
        const nextLoyalty = clamp(player.loyalty - (isAttack ? 34 : 26), 0, 100);
        const leavesAgency = nextLoyalty < 28 || (player.personality === 'Leal' && isAttack);
        nextPlayers = nextPlayers.map((p) =>
          p.id === player.id
            ? {
                ...p,
                isClient: leavesAgency ? false : true,
                loyalty: nextLoyalty,
                morale: clamp(p.morale - 14, 0, 100),
                pressInterviewCooldownAbsWeek: nowAbs + 2,
              }
            : p
        );
        headline = leavesAgency
          ? `💔 ROMPIMENTO! ${player.name} DEMITE ${state.agent.name} após entrevista polêmica contra o ${clubName}!`
          : `😡 CLIMA PESADO! ${player.name} reprova entrevista de ${state.agent.name} contra o ${clubName}`;
        body = leavesAgency
          ? `Chocado com os ataques ao treinador do ${clubName} na ${outlet.name}, ${player.name} pediu desculpas ao elenco e RESCINDIU o agenciamento com a ${state.agent.agencyName}! E o ${clubName} agora é seu inimigo (${rel.newScore}).`
          : `${player.name} ficou furioso com a exposição na ${outlet.name} (-${isAttack ? 34 : 26} Lealdade), e a diretoria do ${clubName} criou inimizade contra você (${rel.newScore})!`;
        feedback = leavesAgency
          ? `💔 DESASTRE! ${player.name} odiou os ataques ao ${clubName} e RESCINDIU contrato com sua agência! (Inimizade c/ ${clubName}: ${rel.newScore})`
          : `⚠️ ${player.name} detestou a exposição (Lealdade caiu para ${nextLoyalty}%) e você criou INIMIZADE com o ${clubName} (${rel.newScore})!`;
        tone = 'bad';
      }
    }
  }

  const pressItem: NewsItem = {
    id: uid('news'),
    season: state.season,
    week: state.week,
    category: 'bastidores',
    highlight: true,
    headline,
    body,
  };

  return {
    state: {
      ...state,
      players: nextPlayers,
      offers: nextOffers,
      clubRelations: nextRelations,
      clubRelationReasons: nextReasons,
      agent: {
        ...state.agent,
        reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      },
      news: [pressItem, ...state.news].slice(0, 65),
    },
    feedback,
    headline,
    tone,
  };
}

// =========================================================================
// 3. AUTONOMIA TOTAL DO PRESIDENTE (TÉCNICO, ESPORRO, CONSELHOS & LIGA!)
// =========================================================================

function getManagedPresidentContext(state: GameState) {
  const exec = state.executivePresidency;
  if (exec && exec.isEurope) {
    const ec = state.europeClubs.find((c) => c.id === exec.clubId);
    if (!ec) return null;
    return {
      isEuropeExec: true as const,
      clubId: ec.id,
      clubName: ec.name,
      leagueLabel: ec.country,
      coachName: exec.coachName ?? 'Técnico Principal',
      coachRating: exec.coachRating ?? 85,
      coachStyle: exec.coachStyle ?? 'Equilibrado',
    };
  }
  const cid = state.ownedClubId ?? (!exec?.isEurope ? exec?.clubId : null);
  const dc = cid ? state.clubs.find((c) => c.id === cid) : null;
  if (!dc) return null;
  return {
    isEuropeExec: false as const,
    clubId: dc.id,
    clubName: dc.name,
    leagueLabel: 'CBF / Brasileirão',
    coachName: dc.coach.name,
    coachRating: dc.coach.rating,
    coachStyle: dc.coach.style,
  };
}

export function presidentAdviseCoachAction(
  state: GameState,
  targetStyle: CoachStyle
): { state: GameState; feedback: string } {
  const ctx = getManagedPresidentContext(state);
  if (!ctx) return { state, feedback: 'Você precisa ser presidente ou dono de um clube.' };
  if (state.presidentActionUsedThisWeek) {
    return { state, feedback: 'Você já tomou uma decisão de gabinete nesta semana. Avance a rodada!' };
  }

  // High-ego elite coaches sometimes resist direct tactical interference!
  const acceptChance = ctx.coachRating >= 88 ? 0.68 : 0.86;
  const accepted = Math.random() < acceptChance;

  if (accepted) {
    const replyText = `“Perfeito, Presidente ${state.agent.name}. Vou ajustar os treinos desta semana para jogarmos no estilo ${targetStyle} já na próxima rodada!”`;
    const nextState: GameState = {
      ...state,
      presidentActionUsedThisWeek: true,
      coachLastReply: {
        coachName: ctx.coachName,
        clubName: ctx.clubName,
        text: replyText,
        tone: 'positive',
      },
      clubs: ctx.isEuropeExec
        ? state.clubs
        : state.clubs.map((c) =>
            c.id === ctx.clubId
              ? {
                  ...c,
                  coach: { ...c.coach, style: targetStyle },
                  nextMatchBoost: (c.nextMatchBoost ?? 0) + 3,
                }
              : c
          ),
      executivePresidency:
        ctx.isEuropeExec && state.executivePresidency
          ? {
              ...state.executivePresidency,
              coachStyle: targetStyle,
              boardConfidence: clamp(state.executivePresidency.boardConfidence + 2, 0, 100),
            }
          : state.executivePresidency,
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          headline: `🧠 Alinhamento no ${ctx.clubName}: ${ctx.coachName} adota estilo ${targetStyle} a pedido do presidente`,
          body: `Após reunião tática com ${state.agent.name}, o treinador aceitou ajustar o modelo de jogo para ${targetStyle} (+3 Bônus Tático na rodada).`,
        },
        ...state.news,
      ].slice(0, 65),
    };
    return {
      state: nextState,
      feedback: `✅ ${ctx.coachName} acatou seu conselho! Estilo alterado para ${targetStyle} (+3 Bônus Tático)!`,
    };
  }

  // Coach resists!
  const replyText = `“Com todo respeito, Presidente, quem escala e define a tática aqui sou eu! Não vou mudar para ${targetStyle} sob pressão.”`;
  return {
    state: {
      ...state,
      presidentActionUsedThisWeek: true,
      coachLastReply: {
        coachName: ctx.coachName,
        clubName: ctx.clubName,
        text: replyText,
        tone: 'tense',
      },
      players: state.players.map((p) =>
        p.clubId === ctx.clubId ? { ...p, morale: clamp(p.morale - 4, 0, 100) } : p
      ),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          headline: `⚡ Ruído no CT: ${ctx.coachName} recusa interferência tática de ${state.agent.name} no ${ctx.clubName}`,
          body: `O treinador bateu o pé e manteve o estilo ${ctx.coachStyle}, gerando clima tenso nos bastidores do vestiário (-4 Moral do elenco).`,
        },
        ...state.news,
      ].slice(0, 65),
    },
    feedback: `⚠️ ${ctx.coachName} bateu o pé e recusou mudar para ${targetStyle}! (-4 Moral do elenco)`,
  };
}

export function presidentScoldCoachAction(
  state: GameState,
  severity: 'firme' | 'esporro'
): { state: GameState; feedback: string } {
  const ctx = getManagedPresidentContext(state);
  if (!ctx) return { state, feedback: 'Você precisa ser presidente ou dono de um clube.' };
  if (state.presidentActionUsedThisWeek) {
    return { state, feedback: 'Você já tomou uma decisão de gabinete nesta semana.' };
  }

  const isHarsh = severity === 'esporro';
  const wakeUpChance = isHarsh ? 0.56 : 0.72;

  if (Math.random() < wakeUpChance) {
    const replyText = isHarsh
      ? `“Você tem razão, Presidente... O time entrou desligado demais. Vou fechar o vestiário hoje e cobrar sangue nos olhos de todo mundo!”`
      : `“Recado recebido, Presidente. Vamos corrigir a postura e entregar uma resposta forte em campo!”`;

    return {
      state: {
        ...state,
        presidentActionUsedThisWeek: true,
        coachLastReply: {
          coachName: ctx.coachName,
          clubName: ctx.clubName,
          text: replyText,
          tone: 'tense',
        },
        clubs: ctx.isEuropeExec
          ? state.clubs
          : state.clubs.map((c) =>
              c.id === ctx.clubId
                ? {
                    ...c,
                    nextMatchBoost: (c.nextMatchBoost ?? 0) + (isHarsh ? 5.5 : 3.5),
                    fanSatisfaction: clamp(c.fanSatisfaction + 5, 0, 100),
                  }
                : c
            ),
        executivePresidency:
          ctx.isEuropeExec && state.executivePresidency
            ? {
                ...state.executivePresidency,
                fanSatisfaction: clamp((state.executivePresidency.fanSatisfaction ?? 72) + 6, 0, 100),
                boardConfidence: clamp(state.executivePresidency.boardConfidence + 3, 0, 100),
              }
            : state.executivePresidency,
        players: state.players.map((p) =>
          p.clubId === ctx.clubId
            ? { ...p, form: clamp(p.form + (isHarsh ? 8 : 5), 0, 100) }
            : p
        ),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: isHarsh,
            headline: isHarsh
              ? `📢 ESPORRO NO VESTIÁRIO! ${state.agent.name} cobra duro ${ctx.coachName} e elenco do ${ctx.clubName} reage!`
              : `🗣️ Cobrança firme de ${state.agent.name} sacode o CT do ${ctx.clubName}`,
            body: `A cobrança direta do presidente acordou comissão técnica e jogadores: o elenco respondeu com intensidade máxima nos treinos (+${isHarsh ? 8 : 5} Forma e bônus no próximo jogo!).`,
          },
          ...state.news,
        ].slice(0, 65),
      },
      feedback: `🔥 A cobrança funcionou! ${ctx.coachName} absorveu o esporro e o elenco reagiu (+${isHarsh ? 8 : 5} Forma e bônus na próxima rodada)!`,
    };
  }

  // Backfire! Harsh scolding can cause coach to walk out / leak huge dressing room crisis!
  const coachResigns = isHarsh && Math.random() < 0.35;
  const interimCoach = generateCoach(65, 75);
  const replyText = coachResigns
    ? `“Ninguém grita comigo na frente dos meus jogadores! Eu PEÇO DEMISSÃO agora mesmo — boa sorte comandando esse vestiário!”`
    : `“Se você continuar me expondo assim, vai perder o vestiário inteiro! Os jogadores já estão revoltados com esse clima!”`;

  return {
    state: {
      ...state,
      presidentActionUsedThisWeek: true,
      coachLastReply: {
        coachName: ctx.coachName,
        clubName: ctx.clubName,
        text: replyText,
        tone: 'angry',
      },
      clubs: ctx.isEuropeExec
        ? state.clubs
        : state.clubs.map((c) =>
            c.id === ctx.clubId
              ? {
                  ...c,
                  coach: coachResigns ? { ...interimCoach, name: `${interimCoach.name} (Interino)` } : c.coach,
                  nextMatchPenalty: (c.nextMatchPenalty ?? 0) + (coachResigns ? 4 : 2),
                  fanSatisfaction: clamp(c.fanSatisfaction - (coachResigns ? 10 : 6), 0, 100),
                }
              : c
          ),
      executivePresidency:
        ctx.isEuropeExec && state.executivePresidency
          ? {
              ...state.executivePresidency,
              coachName: coachResigns ? `${interimCoach.name} (Interino)` : state.executivePresidency.coachName,
              coachRating: coachResigns ? 74 : state.executivePresidency.coachRating,
              boardConfidence: clamp(
                state.executivePresidency.boardConfidence - (coachResigns ? 12 : 6),
                0,
                100
              ),
            }
          : state.executivePresidency,
      players: state.players.map((p) =>
        p.clubId === ctx.clubId ? { ...p, morale: clamp(p.morale - (coachResigns ? 14 : 9), 0, 100) } : p
      ),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          highlight: true,
          headline: coachResigns
            ? `💥 BOMBA! ${ctx.coachName} PEDE DEMISSÃO do ${ctx.clubName} após bate-boca pesado com ${state.agent.name}!`
            : `🔥 CRISE NO VESTIÁRIO! Bate-boca entre ${state.agent.name} e ${ctx.coachName} vaza na imprensa`,
          body: coachResigns
            ? `O esporro do presidente passou dos limites: ${ctx.coachName} entregou o cargo na hora e o clube assumiu com interino até contratar novo técnico!`
            : `Jogadores ficaram incomodados com a discussão acalorada no CT do ${ctx.clubName}, derrubando a moral do elenco (-9 Moral).`,
        },
        ...state.news,
      ].slice(0, 65),
    },
    feedback: coachResigns
      ? `💥 CRISE TOTAL! ${ctx.coachName} não engoliu o esporro e PEDIU DEMISSÃO do ${ctx.clubName}!`
      : `⚠️ O esporro pegou mal! ${ctx.coachName} rebateu e o vestiário ficou tenso (-9 Moral).`,
  };
}

export function presidentBackCoachAction(state: GameState): { state: GameState; feedback: string } {
  const ctx = getManagedPresidentContext(state);
  if (!ctx) return { state, feedback: 'Você precisa ser presidente ou dono de um clube.' };
  if (state.presidentActionUsedThisWeek) {
    return { state, feedback: 'Você já tomou uma decisão de gabinete nesta semana.' };
  }

  return {
    state: {
      ...state,
      presidentActionUsedThisWeek: true,
      coachLastReply: {
        coachName: ctx.coachName,
        clubName: ctx.clubName,
        text: `“Obrigado pela confiança pública, Presidente ${state.agent.name}! Isso blinda o vestiário e nos dá paz para trabalhar!”`,
        tone: 'positive',
      },
      players: state.players.map((p) =>
        p.clubId === ctx.clubId ? { ...p, morale: clamp(p.morale + 8, 0, 100) } : p
      ),
      clubs: ctx.isEuropeExec
        ? state.clubs
        : state.clubs.map((c) =>
            c.id === ctx.clubId
              ? { ...c, fanSatisfaction: clamp(c.fanSatisfaction + 4, 0, 100) }
              : c
          ),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          headline: `🛡️ ${state.agent.name} banca ${ctx.coachName} em coletiva no ${ctx.clubName}`,
          body: `O presidente deu respaldo total à comissão técnica, trazendo tranquilidade ao vestiário (+8 Moral do elenco).`,
        },
        ...state.news,
      ].slice(0, 65),
    },
    feedback: `✅ Você bancou ${ctx.coachName} publicamente! Elenco blindado (+8 Moral).`,
  };
}

export function presidentDirectCoachMessageAction(
  state: GameState,
  rawText: string
): { state: GameState; feedback: string } {
  const text = rawText.trim();
  if (!text) return { state, feedback: 'Digite um recado para o treinador.' };
  const lower = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/\b(esporro|vergonha|acorda|horrivel|pessimo|demit|rua|inaceitavel|cobrar|lixo)\b/.test(lower)) {
    return presidentScoldCoachAction(state, 'esporro');
  }
  if (/\b(atacar|ofensivo|pra cima|gols|pressao alta)\b/.test(lower)) {
    return presidentAdviseCoachAction(state, 'Ofensivo');
  }
  if (/\b(retranca|fechar|defesa|segurar|contra-ataque)\b/.test(lower)) {
    return presidentAdviseCoachAction(state, 'Retranca');
  }
  if (/\b(base|garotos|jovens|sub-20|formar)\b/.test(lower)) {
    return presidentAdviseCoachAction(state, 'Formador');
  }
  if (/\b(equilibrado|posse|controle|organiza)\b/.test(lower)) {
    return presidentAdviseCoachAction(state, 'Equilibrado');
  }
  if (/\b(parabens|confio|apoio|otimo|bancar|segue firme)\b/.test(lower)) {
    return presidentBackCoachAction(state);
  }
  return presidentScoldCoachAction(state, 'firme');
}

export function presidentAttackLeagueAction(
  state: GameState,
  target: 'arbitragem' | 'calendario' | 'rival'
): { state: GameState; feedback: string } {
  const ctx = getManagedPresidentContext(state);
  if (!ctx) return { state, feedback: 'Você precisa ser presidente ou dono de um clube.' };
  if (state.presidentActionUsedThisWeek) {
    return { state, feedback: 'Você já deu uma declaração oficial nesta semana.' };
  }

  const prevTension = state.leagueTension ?? 0;

  if (target === 'arbitragem') {
    const nextTension = clamp(prevTension + 28, 0, 100);
    const fine = ctx.isEuropeExec ? 260_000 : 95_000;
    const punished = nextTension >= 60;

    return {
      state: {
        ...state,
        presidentActionUsedThisWeek: true,
        leagueTension: nextTension,
        clubs: ctx.isEuropeExec
          ? state.clubs
          : state.clubs.map((c) =>
              c.id === ctx.clubId
                ? {
                    ...c,
                    cash: Math.max(0, c.cash - fine),
                    fanSatisfaction: clamp(c.fanSatisfaction + 12, 0, 100),
                    nextMatchPenalty: punished ? (c.nextMatchPenalty ?? 0) + 3.5 : c.nextMatchPenalty,
                  }
                : c
            ),
        europeClubs: ctx.isEuropeExec
          ? state.europeClubs.map((ec) =>
              ec.id === ctx.clubId ? { ...ec, budget: Math.max(0, ec.budget - fine) } : ec
            )
          : state.europeClubs,
        executivePresidency:
          ctx.isEuropeExec && state.executivePresidency
            ? {
                ...state.executivePresidency,
                fanSatisfaction: clamp((state.executivePresidency.fanSatisfaction ?? 72) + 12, 0, 100),
                boardConfidence: clamp(
                  state.executivePresidency.boardConfidence - (punished ? 8 : 3),
                  0,
                  100
                ),
              }
            : state.executivePresidency,
        players: state.players.map((p) =>
          p.clubId === ctx.clubId ? { ...p, morale: clamp(p.morale + 6, 0, 100) } : p
        ),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `🤬 COLETIVA EXPLOSIVA! ${state.agent.name} detona arbitragem e VAR da ${ctx.leagueLabel}!`,
            body: `O presidente do ${ctx.clubName} disparou contra a arbitragem ao vivo! A torcida foi ao delírio (+12 Torcida), mas o tribunal aplicou multa de ${formatMoney(fine)}${punished ? ' e PUNIÇÃO DISCIPLINAR de mando de campo na próxima rodada!' : ' e abriu inquérito disciplinar!'} (Tensão c/ Liga: ${nextTension}%)`,
          },
          ...state.news,
        ].slice(0, 65),
      },
      feedback: `🤬 Você detonou a arbitragem! +12 Torcida, mas levou multa de ${formatMoney(fine)}${punished ? ' + PUNIÇÃO na próxima rodada' : ''} (Tensão c/ Liga: ${nextTension}%)!`,
    };
  }

  if (target === 'calendario') {
    const nextTension = clamp(prevTension + 22, 0, 100);
    const wonSupport = Math.random() < 0.48;
    const bonusOrFine = ctx.isEuropeExec ? 350_000 : 120_000;

    return {
      state: {
        ...state,
        presidentActionUsedThisWeek: true,
        leagueTension: nextTension,
        agent: {
          ...state.agent,
          reputation: clamp(state.agent.reputation + 3, 0, 100),
        },
        clubs: ctx.isEuropeExec
          ? state.clubs
          : state.clubs.map((c) =>
              c.id === ctx.clubId
                ? {
                    ...c,
                    cash: Math.max(0, c.cash + (wonSupport ? bonusOrFine : -bonusOrFine)),
                    fanSatisfaction: clamp(c.fanSatisfaction + 8, 0, 100),
                  }
                : c
            ),
        executivePresidency:
          ctx.isEuropeExec && state.executivePresidency
            ? {
                ...state.executivePresidency,
                boardConfidence: clamp(
                  state.executivePresidency.boardConfidence + (wonSupport ? 4 : -6),
                  0,
                  100
                ),
              }
            : state.executivePresidency,
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `🔥 ${state.agent.name} critica organização e cotas da ${ctx.leagueLabel} em entrevista!`,
            body: wonSupport
              ? `Outros clubes apoiaram a fala firme do presidente do ${ctx.clubName}, gerando repasse extra de ${formatMoney(bonusOrFine)} e +3 Reputação!`
              : `A ${ctx.leagueLabel} não gostou nada dos ataques públicos e aplicou sanção administrativa de ${formatMoney(bonusOrFine)} ao ${ctx.clubName} (Tensão: ${nextTension}%).`,
          },
          ...state.news,
        ].slice(0, 65),
      },
      feedback: wonSupport
        ? `✅ Clubes apoiaram sua crítica à ${ctx.leagueLabel}! +${formatMoney(bonusOrFine)} para o ${ctx.clubName} e +3 Reputação!`
        : `⚠️ A ${ctx.leagueLabel} retaliou com multa de ${formatMoney(bonusOrFine)} (Tensão: ${nextTension}%), mas sua torcida vibrou (+8 Torcida)!`,
    };
  }

  // target === 'rival'
  const rivalPool: { id: string; name: string }[] = ctx.isEuropeExec
    ? state.europeClubs.filter((ec) => ec.id !== ctx.clubId)
    : state.clubs.filter((c) => c.id !== ctx.clubId);
  const rival = rivalPool.length > 0 ? pick(rivalPool) : null;
  const rel = rival
    ? adjustClubRelation(
        state,
        rival.id,
        -35,
        `Você provocou o ${rival.name} em coletiva como presidente do ${ctx.clubName}!`
      )
    : null;

  return {
    state: {
      ...state,
      presidentActionUsedThisWeek: true,
      clubRelations: rel ? rel.clubRelations : state.clubRelations,
      clubRelationReasons: rel ? rel.clubRelationReasons : state.clubRelationReasons,
      clubs: ctx.isEuropeExec
        ? state.clubs
        : state.clubs.map((c) =>
            c.id === ctx.clubId
              ? {
                  ...c,
                  fanSatisfaction: clamp(c.fanSatisfaction + 10, 0, 100),
                  nextMatchBoost: (c.nextMatchBoost ?? 0) + 2.5,
                }
              : c
          ),
      players: state.players.map((p) =>
        p.clubId === ctx.clubId ? { ...p, form: clamp(p.form + 6, 0, 100) } : p
      ),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'bastidores' as const,
          highlight: true,
          headline: `🥊 CLIMA QUENTE! ${state.agent.name} (${ctx.clubName}) provoca o ${rival?.name ?? 'rival'} na imprensa!`,
          body: `As farpas do presidente inflamam a torcida do ${ctx.clubName} (+10 Torcida, +6 Forma), mas criaram INIMIZADE direta com a diretoria do ${rival?.name ?? 'rival'}!`,
        },
        ...state.news,
      ].slice(0, 65),
    },
    feedback: `🥊 Provocação lançada contra o ${rival?.name ?? 'rival'}! +10 Torcida, +6 Forma e INIMIZADE aberta com eles!`,
  };
}

export function presidentDiplomacyLeagueAction(
  state: GameState
): { state: GameState; feedback: string } {
  const ctx = getManagedPresidentContext(state);
  if (!ctx) return { state, feedback: 'Você precisa ser presidente ou dono de um clube.' };
  const cost = ctx.isEuropeExec ? 120_000 : 45_000;
  const prevTension = state.leagueTension ?? 0;
  if (prevTension <= 0) {
    return { state, feedback: `Sua relação institucional com a ${ctx.leagueLabel} já está pacificada (0% tensão).` };
  }
  const nextTension = Math.max(0, prevTension - 35);

  return {
    state: {
      ...state,
      presidentActionUsedThisWeek: true,
      leagueTension: nextTension,
      clubs: ctx.isEuropeExec
        ? state.clubs
        : state.clubs.map((c) =>
            c.id === ctx.clubId ? { ...c, cash: Math.max(0, c.cash - cost) } : c
          ),
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'clube' as const,
          headline: `🏛️ Diplomacia: ${state.agent.name} se reúne com a ${ctx.leagueLabel} e reduz atritos`,
          body: `O encontro institucional acalmou os ânimos e reduziu a tensão disciplinar do ${ctx.clubName} para ${nextTension}%.`,
        },
        ...state.news,
      ].slice(0, 65),
    },
    feedback: `🏛️ Reunião institucional realizada (${formatMoney(cost)}). Tensão com a ${ctx.leagueLabel} caiu para ${nextTension}%!`,
  };
}
