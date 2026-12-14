import {
  GameState,
  NegotiationMode,
  NegotiationSession,
  NegotiationTerms,
  OFFICE_CONFIG,
  WEEKS_PER_SEASON,
} from './types';
import {
  clamp,
  findAnyClub,
  formatMoney,
  getAbsoluteWeek,
  isNegotiationBlocked,
  uid,
} from './format';
import { calculateMonthlyWage, pick } from './worldGen';
import { applyRivalPoachConsequences } from './v5Systems';
import { getRequiredReputationForPlayer } from './v7Systems';
import { buildWageDebateChat } from './v9Systems';
import { getPlayerMediaProfile, grantDynamicSkillReward } from './v10Systems';
import { appendTransferToPlayerHistory } from './v12Systems';
import {
  applyBlockedDreamClubConsequence,
  evaluatePlayerOpinionOnClub,
} from './v15Systems';
import { getClubRelation } from './v16Systems';

export function getNegotiationBlockKey(
  mode: NegotiationMode,
  playerId: string,
  clubId: string | null
): string {
  if (mode === 'sign_client') return `sign_${playerId}`;
  if (mode === 'renewal') return `renew_${playerId}`;
  if (mode === 'transfer') return `transfer_${playerId}_${clubId ?? 'any'}`;
  return `${mode}_${playerId}_${clubId ?? 'any'}`;
}

const DIRECTOR_NAMES = [
  'Marcos Brazão',
  'Alexandre Mattosinho',
  'Rodrigo Caetano Jr.',
  'Paulo Bracks',
  'Rui Costa Filho',
  'André Mazzuco',
  'Pedro Martins',
  'Bruno Spindel',
  'Edu Gasparini',
  'Marcelo Paz',
];

export function addXp(state: GameState, amount: number): GameState {
  let xp = state.agent.xp + amount;
  let level = state.agent.level;
  let skillPoints = state.agent.skillPoints;
  let threshold = level * 120;

  while (xp >= threshold) {
    xp -= threshold;
    level += 1;
    skillPoints += 1;
    threshold = level * 120;
  }

  return {
    ...state,
    agent: {
      ...state.agent,
      xp,
      level,
      skillPoints,
    },
  };
}

export function startNegotiation(
  state: GameState,
  mode: NegotiationMode,
  playerId: string,
  clubId: string | null = null,
  offerId?: string
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  // V7 Realistic Reputation Gate: signing high-OVR stars requires building a top-tier agency reputation!
  if (mode === 'sign_client') {
    const reqRep = getRequiredReputationForPlayer(player);
    if (state.agent.reputation < reqRep) {
      return state;
    }
  }

  const targetClub = findAnyClub(state, clubId ?? player.clubId);
  const blockKey = getNegotiationBlockKey(mode, playerId, targetClub?.id ?? clubId);
  if (isNegotiationBlocked(state, blockKey)) {
    return state;
  }
  // Clubs only negotiate contract renewal in the final year (<= 32 weeks) unless club sent an explicit offer
  if (mode === 'renewal' && !offerId && player.contractWeeksLeft > WEEKS_PER_SEASON) {
    return state;
  }

  const isTargetEurope = Boolean(
    targetClub && state.europeClubs.some((ec) => ec.id === targetClub.id)
  );
  const offer = offerId ? state.offers.find((o) => o.id === offerId) : undefined;

  const staffNegBonus = (state.agent.staff ?? []).reduce(
    (sum, s) =>
      sum +
      (s.role === 'Embaixador & Sócio'
        ? 2
        : s.role === 'Ajudante de Negociação' || s.role === 'Assistente Executivo'
          ? 1
          : 0),
    0
  );
  const negSkill = Math.min(17, state.agent.skills.negotiation + staffNegBonus);
  const repBonus = state.agent.reputation / 100;
  const sponsorsTargetClub = Boolean(
    targetClub && state.clubSponsorships.some((sp) => sp.clubId === targetClub.id)
  );
  const bettingSponsorsPlayer = Boolean(
    state.bettingCompany?.owned &&
      state.bettingCompany.sponsoredPlayerIds.includes(playerId)
  );

  let counterpartName = player.name;
  let counterpartRole = `${player.position} • ${player.age} anos`;
  let openingMsg = '';
  let terms: NegotiationTerms;
  let aiTarget: NegotiationSession['aiTarget'];
  let startPatience = 66 + negSkill * 2 + (sponsorsTargetClub ? 12 : 0) + (bettingSponsorsPlayer ? 12 : 0);

  if (mode === 'sign_client') {
    const isYoung = player.age <= 19;
    const rivalAgency = player.rivalAgencyId
      ? state.rivalAgencies.find((r) => r.id === player.rivalAgencyId) ?? null
      : null;

    counterpartName = isYoung ? `Família de ${player.name}` : player.name;
    counterpartRole = rivalAgency
      ? `⚠️ Agenciado pela rival ${rivalAgency.name}`
      : isYoung
        ? 'Pai e Representante Legal'
        : `Atleta Livre de Agência (${player.personality})`;

    const mediaProfile = getPlayerMediaProfile(player);
    // Poaching from a rival agency costs buyout premium (+55%+), reduced -35% if your betting company already sponsors him!
    const rawPoachMult = rivalAgency ? 1.58 + rivalAgency.rivalry / 180 : 1.0;
    const poachMult = bettingSponsorsPlayer ? Math.max(0.75, rawPoachMult * 0.65) : rawPoachMult;
    if (rivalAgency && !bettingSponsorsPlayer) startPatience = Math.max(50, startPatience - 12);

    const expectedBonus = Math.max(
      mediaProfile.minSigningBonus,
      Math.round(
        (player.marketValue *
          0.055 *
          mediaProfile.multiplier *
          poachMult *
          (1.2 - repBonus * 0.32)) /
          5_000
      ) * 5_000
    );
    const maxComm = clamp(
      Math.round(
        8 +
          negSkill * 0.42 +
          repBonus * 3 -
          (player.personality === 'Estrela' ? 2 : 0) -
          (mediaProfile.tier === 'icone_mundial' ? 2 : mediaProfile.tier === 'internacional' ? 1 : 0) -
          (rivalAgency ? 1 : 0)
      ),
      5,
      14
    );

    terms = {
      transferFee: 0,
      monthlyWage: player.monthlyWage,
      contractSeasons: 2,
      commissionPct: Math.min(maxComm, 9),
      signOnBonus: Math.round((expectedBonus * 0.85) / 5_000) * 5_000,
      releaseClause: player.releaseClause,
    };
    aiTarget = {
      transferFee: 0,
      monthlyWage: player.monthlyWage,
      contractSeasons: 2,
      commissionPct: maxComm,
      signOnBonus: expectedBonus,
    };
    const mediaTag =
      mediaProfile.tier === 'icone_mundial'
        ? ` [⭐ ${mediaProfile.label}: direitos de imagem milionários exigidos!]`
        : mediaProfile.tier === 'internacional'
          ? ` [🔥 ${mediaProfile.label}: forte valorização de imagem]`
          : mediaProfile.tier === 'nacional'
            ? ` [📢 ${mediaProfile.label}]`
            : '';
    openingMsg = rivalAgency
      ? `${bettingSponsorsPlayer ? `Como a sua casa de apostas (${state.bettingCompany.name}) já me patrocina, aceito te ouvir! ` : ''}Eu tenho contrato com a ${rivalAgency.name} (${rivalAgency.bossName}). Para quebrar a exclusividade, preciso de luvas fortes e comissão enxuta.${mediaTag}`
      : isYoung
        ? `Prazer, ${state.agent.name}. O ${player.name} tem muito futuro e já recebemos sondagens. Queremos luvas de assinatura justas e uma comissão dentro da realidade para entregar a carreira dele à ${state.agent.agencyName}.${mediaTag}`
        : `Fala, ${state.agent.name}. Ouvi falar da sua agência. Mostre números realistas na mesa que a gente fecha parceria.${mediaTag}`;
  } else if (mode === 'transfer') {
    const clubName = targetClub?.name ?? 'Clube Interessado';
    counterpartName = isTargetEurope ? 'Diretor Esportivo Europeu' : pick(DIRECTOR_NAMES);
    counterpartRole = isTargetEurope
      ? `Diretoria Internacional • ${clubName}`
      : `Diretor de Futebol • ${clubName}`;

    const baseFee = offer?.transferFee ?? Math.round((player.marketValue * 1.05) / 50_000) * 50_000;
    const targetDiv = targetClub && 'division' in targetClub ? targetClub.division : 1;
    const baseWage =
      offer?.monthlyWage ??
      calculateMonthlyWage(player.ovr + 2, targetDiv);
    const maxFee = Math.round((baseFee * (1.07 + negSkill * 0.013)) / 50_000) * 50_000;
    const maxWage = Math.round((baseWage * (1.09 + negSkill * 0.012)) / 2_000) * 2_000;
    const maxBonus = Math.round((baseFee * 0.045) / 10_000) * 10_000;
    const maxComm = clamp(Math.round(player.commissionPct + 1 + negSkill * 0.2), 6, 13);

    terms = {
      transferFee: baseFee,
      monthlyWage: baseWage,
      contractSeasons: offer?.contractSeasons ?? 3,
      commissionPct: offer?.commissionPct ?? player.commissionPct,
      signOnBonus: offer?.signOnBonus ?? Math.round((baseFee * 0.04) / 10_000) * 10_000,
      releaseClause: Math.round((baseFee * 1.6) / 100_000) * 100_000,
    };
    aiTarget = {
      transferFee: maxFee,
      monthlyWage: maxWage,
      contractSeasons: 3,
      commissionPct: maxComm,
      signOnBonus: Math.max(20_000, maxBonus),
    };
    openingMsg = `Bem-vindo, ${state.agent.name}. O ${clubName} quer muito contar com o ${player.name}. Colocamos nossa proposta inicial na mesa — até onde podemos chegar sem estourar o orçamento?${
      sponsorsTargetClub ? ' (Como sua empresa nos patrocina, temos excelente disposição!)' : ''
    }`;
  } else if (mode === 'renewal') {
    const clubName = targetClub?.name ?? 'Clube Atual';
    counterpartName = pick(DIRECTOR_NAMES);
    counterpartRole = `Executivo de Futebol • ${clubName}`;

    const baseWage = Math.round((player.monthlyWage * 1.08) / 2_000) * 2_000;
    const maxWage = Math.round((player.monthlyWage * (1.18 + negSkill * 0.014)) / 2_000) * 2_000;
    const maxBonus = Math.round((player.marketValue * 0.03) / 10_000) * 10_000;
    const maxComm = clamp(Math.round(player.commissionPct), 5, 12);

    terms = {
      transferFee: 0,
      monthlyWage: baseWage,
      contractSeasons: 3,
      commissionPct: player.commissionPct,
      signOnBonus: Math.round((maxBonus * 0.65) / 10_000) * 10_000,
      releaseClause: Math.round((player.marketValue * 1.65) / 100_000) * 100_000,
    };
    aiTarget = {
      transferFee: 0,
      monthlyWage: maxWage,
      contractSeasons: 3,
      commissionPct: maxComm,
      signOnBonus: Math.max(20_000, maxBonus),
    };
    openingMsg = `Queremos valorizar o ${player.name} e estender o vínculo dele no ${clubName}. Traga seus números para renovarmos logo e blindarmos o atleta.`;
  } else if (mode === 'club_buy_player') {
    const sellingClub = player.clubId
      ? state.clubs.find((c) => c.id === player.clubId)
      : null;
    const isOwnClient = player.isClient;
    counterpartName = sellingClub ? pick(DIRECTOR_NAMES) : player.name;
    counterpartRole = sellingClub
      ? `Diretor • ${sellingClub.name}`
      : 'Atleta Livre no Mercado';

    const askFee = sellingClub
      ? Math.round((player.marketValue * (isOwnClient ? 0.92 : 1.08)) / 50_000) * 50_000
      : 0;
    const minFee = sellingClub
      ? Math.round((askFee * (0.85 - negSkill * 0.015)) / 50_000) * 50_000
      : 0;
    const askWage = Math.round(
      (calculateMonthlyWage(player.ovr, targetClub && 'division' in targetClub ? targetClub.division : 2) * (isOwnClient ? 0.92 : 1.05)) /
        2_000
    ) * 2_000;

    if (isOwnClient) startPatience = 92;

    terms = {
      transferFee: Math.round((askFee * 0.9) / 50_000) * 50_000,
      monthlyWage: Math.round((askWage * 0.95) / 2_000) * 2_000,
      contractSeasons: 3,
      commissionPct: 0,
      signOnBonus: sellingClub ? 0 : Math.round((player.marketValue * 0.08) / 10_000) * 10_000,
      releaseClause: Math.round((player.marketValue * 1.7) / 100_000) * 100_000,
    };
    aiTarget = {
      transferFee: minFee,
      monthlyWage: Math.round((askWage * 0.9) / 2_000) * 2_000,
      contractSeasons: 2,
      commissionPct: 0,
      signOnBonus: sellingClub ? 0 : Math.round((player.marketValue * 0.05) / 10_000) * 10_000,
    };
    openingMsg = sellingClub
      ? `Presidente ${state.agent.name}! O ${player.name} é peça importante aqui no ${sellingClub.name}, mas por um valor justo podemos conversar.${isOwnClient ? ' Como você já agencia o atleta, ele faz força para ir ao seu clube!' : ''}`
      : `Estou livre no mercado, Presidente! Me apresente um bom salário e projeto que visto a camisa do seu clube hoje.`;
  } else {
    // club_sell_player
    const buyerName = targetClub?.name ?? 'Clube Comprador';
    counterpartName = pick(DIRECTOR_NAMES);
    counterpartRole = `Diretor de Futebol • ${buyerName}`;

    const initialOffer = Math.round((player.marketValue * 0.95) / 50_000) * 50_000;
    const maxFee = Math.round((player.marketValue * (1.22 + negSkill * 0.02)) / 50_000) * 50_000;

    terms = {
      transferFee: Math.round((player.marketValue * 1.1) / 50_000) * 50_000,
      monthlyWage: player.monthlyWage,
      contractSeasons: 3,
      commissionPct: 0,
      signOnBonus: 0,
      releaseClause: player.releaseClause,
    };
    aiTarget = {
      transferFee: maxFee,
      monthlyWage: player.monthlyWage,
      contractSeasons: 3,
      commissionPct: 0,
      signOnBonus: 0,
    };
    openingMsg = `Presidente ${state.agent.name}, queremos comprar o ${player.name} para o ${buyerName}. Começamos na casa de ${formatMoney(initialOffer)}. Qual é o seu preço?`;
  }

  // V15: Player's personal opinion & dream-club preference on this transfer/renewal!
  const playerOpinion =
    mode === 'transfer' || mode === 'renewal'
      ? evaluatePlayerOpinionOnClub(state, player, targetClub?.id ?? clubId, mode)
      : undefined;

  if (playerOpinion?.stance === 'dream') {
    startPatience += 14; // Jogador faz força nos bastidores para fechar com o clube dos sonhos!
  }

  // V16: Club Relations / Enmities directly impact negotiation patience & tone!
  const targetClubRelation = targetClub ? getClubRelation(state, targetClub.id) : 0;
  if (mode !== 'sign_client' && targetClubRelation <= -25) {
    startPatience -= Math.min(28, Math.round(Math.abs(targetClubRelation) * 0.45));
  } else if (mode !== 'sign_client' && targetClubRelation >= 30) {
    startPatience += 10;
  }

  const openingMessages: NegotiationSession['messages'] = [
    { sender: 'counterpart', text: openingMsg },
  ];
  if (mode !== 'sign_client' && targetClub && targetClubRelation <= -25) {
    openingMessages.push({
      sender: 'system',
      text: `⚔️ INIMIZADE COM ${targetClub.name.toUpperCase()} (${targetClubRelation}): A diretoria ainda está furiosa com suas declarações recentes na imprensa — a paciência na mesa começa bem reduzida!`,
    });
  } else if (mode !== 'sign_client' && targetClub && targetClubRelation >= 30) {
    openingMessages.push({
      sender: 'system',
      text: `🤝 ALIADO DO ${targetClub.name.toUpperCase()} (+${targetClubRelation}): Boa relação institucional garante +10 de paciência na mesa!`,
    });
  }
  if (playerOpinion && (mode === 'transfer' || mode === 'renewal')) {
    openingMessages.push({
      sender: 'system',
      text:
        playerOpinion.stance === 'dream'
          ? `🌟 OPINIÃO DE ${player.name.toUpperCase()} (CLUBE DOS SONHOS!): ${playerOpinion.quote}`
          : `🗣️ Opinião de ${player.name}: ${playerOpinion.quote}`,
    });
  }

  const session: NegotiationSession = {
    id: uid('neg'),
    mode,
    offerId,
    playerId,
    clubId: targetClub?.id ?? clubId,
    isEurope: isTargetEurope,
    counterpartName,
    counterpartRole,
    patience: clamp(startPatience, 60, 98),
    round: 1,
    tacticUsed: false,
    terms,
    aiTarget,
    messages: openingMessages,
    status: 'active',
    playerOpinion,
  };

  return {
    ...state,
    activeNegotiation: session,
  };
}

export function applyNegotiationTactic(
  state: GameState,
  tactic: 'leak_rival' | 'sport_project' | 'ultimatum'
): GameState {
  const neg = state.activeNegotiation;
  if (!neg || neg.status !== 'active' || neg.tacticUsed) return state;

  const { influence, negotiation } = state.agent.skills;
  let patience = neg.patience;
  const aiTarget = { ...neg.aiTarget };
  const messages = [...neg.messages];

  if (tactic === 'leak_rival') {
    const successChance = 0.45 + influence * 0.06;
    messages.push({
      sender: 'agent',
      text: 'Olha, preciso ser transparente: há um concorrente forte sondando essa operação ainda hoje.',
    });
    if (Math.random() < successChance) {
      if (neg.mode === 'club_buy_player') {
        aiTarget.transferFee = Math.round((aiTarget.transferFee * 0.9) / 50_000) * 50_000;
        aiTarget.monthlyWage = Math.round((aiTarget.monthlyWage * 0.92) / 2_000) * 2_000;
      } else {
        aiTarget.transferFee = Math.round((aiTarget.transferFee * 1.14) / 50_000) * 50_000;
        aiTarget.monthlyWage = Math.round((aiTarget.monthlyWage * 1.12) / 2_000) * 2_000;
        aiTarget.signOnBonus = Math.round((aiTarget.signOnBonus * 1.2) / 5_000) * 5_000;
        aiTarget.commissionPct = Math.min(20, aiTarget.commissionPct + 2);
      }
      patience = clamp(patience - 6, 10, 100);
      messages.push({
        sender: 'counterpart',
        text: 'Certo... não queremos perder esse negócio para rival. Vou abrir margem extra no orçamento.',
      });
    } else {
      patience = clamp(patience - 22, 0, 100);
      messages.push({
        sender: 'counterpart',
        text: 'Conheço esse jogo de blefe na imprensa. Isso só desgasta nossa conversa!',
      });
    }
  } else if (tactic === 'sport_project') {
    const gain = 14 + negotiation * 2;
    patience = clamp(patience + gain, 15, 100);
    if (neg.mode === 'sign_client') {
      aiTarget.signOnBonus = Math.round((aiTarget.signOnBonus * 0.85) / 5_000) * 5_000;
      aiTarget.commissionPct = Math.min(19, aiTarget.commissionPct + 2);
    } else if (neg.mode === 'club_buy_player') {
      aiTarget.monthlyWage = Math.round((aiTarget.monthlyWage * 0.92) / 2_000) * 2_000;
    } else {
      aiTarget.monthlyWage = Math.round((aiTarget.monthlyWage * 1.06) / 2_000) * 2_000;
    }
    messages.push({
      sender: 'agent',
      text: 'Mais do que números, estamos falando de um plano de carreira vitorioso que valoriza todo mundo.',
    });
    messages.push({
      sender: 'counterpart',
      text: 'Gostei da visão profissional! Você ganhou confiança aqui na mesa — podemos flexibilizar um pouco.',
    });
  } else {
    // ultimatum
    messages.push({
      sender: 'agent',
      text: 'Essa é minha última palavra. Pegar ou largar — vamos apertar as mãos agora?',
    });
    const ratio = computeDealScore(neg, neg.terms);
    if (ratio <= 1.08) {
      return acceptNegotiation(
        {
          ...state,
          activeNegotiation: {
            ...neg,
            tacticUsed: true,
            messages: [
              ...messages,
              {
                sender: 'counterpart',
                text: 'Você joga duro, mas fechou! Temos um acordo!',
              },
            ],
          },
        },
        neg.terms
      );
    }
    patience = clamp(patience - 35, 0, 100);
    messages.push({
      sender: 'counterpart',
      text: 'Não funciono na base da pressão com números fora da realidade!',
    });
  }

  const rejected = patience <= 0;
  if (rejected) {
    return cancelRejectedNegotiation(state, {
      ...neg,
      tacticUsed: true,
      patience: 0,
      aiTarget,
      messages: [
        ...messages,
        {
          sender: 'system',
          text: 'A outra parte perdeu a paciência e CANCELOU a negociação em definitivo.',
        },
      ],
      status: 'rejected',
    });
  }

  return {
    ...state,
    activeNegotiation: {
      ...neg,
      tacticUsed: true,
      patience,
      aiTarget,
      messages,
      status: 'active',
    },
  };
}

function cancelRejectedNegotiation(
  state: GameState,
  rejectedSession: NegotiationSession
): GameState {
  const blockKey = getNegotiationBlockKey(
    rejectedSession.mode,
    rejectedSession.playerId,
    rejectedSession.clubId
  );
  // Cancel permanently for the window / long cooldown (24 weeks)
  const blockUntil = getAbsoluteWeek(state.season, state.week) + 24;

  // Remove the rejected offer (and any offer from same club for this player) permanently!
  const remainingOffers = state.offers.filter((o) => {
    if (rejectedSession.offerId && o.id === rejectedSession.offerId) return false;
    if (
      o.playerId === rejectedSession.playerId &&
      rejectedSession.clubId &&
      o.toClubId === rejectedSession.clubId
    ) {
      return false;
    }
    return true;
  });

  // If sign_client failed, remove prospect from current scout list so they cannot be retried!
  const remainingScoutPool =
    rejectedSession.mode === 'sign_client'
      ? state.scoutPoolIds.filter((id) => id !== rejectedSession.playerId)
      : state.scoutPoolIds;

  let nextState: GameState = {
    ...state,
    offers: remainingOffers,
    scoutPoolIds: remainingScoutPool,
    blockedNegotiations: {
      ...(state.blockedNegotiations ?? {}),
      [blockKey]: blockUntil,
    },
    activeNegotiation: rejectedSession,
  };

  // V15: If this was a DREAM CLUB for the client and negotiation collapsed, player gets furious & strikes!
  if (rejectedSession.mode === 'transfer') {
    const crisis = applyBlockedDreamClubConsequence(
      nextState,
      rejectedSession.playerId,
      rejectedSession.clubId,
      'failed_negotiation'
    );
    if (crisis.triggered) {
      nextState = {
        ...crisis.state,
        activeNegotiation: {
          ...rejectedSession,
          messages: [
            ...rejectedSession.messages,
            { sender: 'system', text: crisis.feedback },
          ],
        },
      };
    }
  }

  return nextState;
}

export function rejectOfferAction(
  state: GameState,
  offerId: string
): { state: GameState; feedback: string } {
  const offer = state.offers.find((o) => o.id === offerId);
  const remaining = state.offers.filter((o) => o.id !== offerId);
  let nextState: GameState = { ...state, offers: remaining };
  if (offer && (offer.kind === 'transfer' || offer.kind === 'europe_transfer' || offer.kind === 'free_agent')) {
    const crisis = applyBlockedDreamClubConsequence(
      nextState,
      offer.playerId,
      offer.toClubId,
      'rejected_offer'
    );
    if (crisis.triggered) {
      return { state: crisis.state, feedback: crisis.feedback };
    }
  }
  return { state: nextState, feedback: 'Proposta recusada.' };
}

function computeDealScore(neg: NegotiationSession, terms: NegotiationTerms): number {
  // Score <= 1.0 means AI is happy to accept! Higher means agent is asking too much.
  const t = neg.aiTarget;
  if (neg.mode === 'sign_client') {
    const baseBonus = Math.max(15_000, t.signOnBonus);
    const offeredBonus = Math.max(5_000, terms.signOnBonus);
    const bonusRatio = baseBonus / offeredBonus;
    const commRatio = terms.commissionPct / Math.max(5, t.commissionPct);

    // V14: Allow commission > 20% (up to 35%), much harder to accept UNLESS compensated by very generous luvas!
    if (terms.commissionPct > 20) {
      const extraPct = terms.commissionPct - 20; // 1..15
      const requiredBonusMult = 1.65 + extraPct * 0.24; // e.g. 25% -> 2.85x luvas, 30% -> 4.05x luvas
      const actualBonusMult = offeredBonus / baseBonus;
      const highCommRatio = requiredBonusMult / Math.max(0.25, actualBonusMult);
      return Math.max(0.88, highCommRatio * 0.78 + commRatio * 0.14);
    }

    return bonusRatio * 0.55 + commRatio * 0.45;
  }
  if (neg.mode === 'transfer') {
    const feeRatio = t.transferFee > 0 ? terms.transferFee / t.transferFee : 1;
    const wageRatio = terms.monthlyWage / Math.max(10_000, t.monthlyWage);
    const commRatio = terms.commissionPct / Math.max(8, t.commissionPct);
    const bonusRatio = t.signOnBonus > 0 ? terms.signOnBonus / t.signOnBonus : 1;
    return feeRatio * 0.35 + wageRatio * 0.32 + commRatio * 0.2 + bonusRatio * 0.13;
  }
  if (neg.mode === 'renewal') {
    const wageRatio = terms.monthlyWage / Math.max(10_000, t.monthlyWage);
    const commRatio = terms.commissionPct / Math.max(8, t.commissionPct);
    const bonusRatio = t.signOnBonus > 0 ? terms.signOnBonus / t.signOnBonus : 1;
    return wageRatio * 0.52 + commRatio * 0.25 + bonusRatio * 0.23;
  }
  if (neg.mode === 'club_buy_player') {
    // Here agent WANTS LOWER fee & wage, so AI wants terms >= aiTarget
    const feeRatio = t.transferFee > 0 ? t.transferFee / Math.max(50_000, terms.transferFee) : 1;
    const wageRatio = t.monthlyWage / Math.max(8_000, terms.monthlyWage);
    return feeRatio * 0.58 + wageRatio * 0.42;
  }
  // club_sell_player
  return terms.transferFee / Math.max(100_000, t.transferFee);
}

export function submitNegotiationTerms(
  state: GameState,
  terms: NegotiationTerms
): GameState {
  const neg = state.activeNegotiation;
  if (!neg || neg.status !== 'active') return state;

  // Affordability checks before submitting
  if (neg.mode === 'sign_client') {
    const clientCount = state.players.filter((p) => p.isClient).length;
    const maxClients = OFFICE_CONFIG[state.agent.officeLevel].maxClients;
    if (clientCount >= maxClients) {
      return {
        ...state,
        activeNegotiation: {
          ...neg,
          messages: [
            ...neg.messages,
            {
              sender: 'system',
              text: `Seu escritório atingiu o limite de ${maxClients} atletas. Evolua a agência primeiro!`,
            },
          ],
        },
      };
    }
    if (terms.signOnBonus > state.agent.cash) {
      return {
        ...state,
        activeNegotiation: {
          ...neg,
          messages: [
            ...neg.messages,
            {
              sender: 'system',
              text: `Caixa insuficiente! Você tem ${formatMoney(state.agent.cash)} disponíveis.`,
            },
          ],
        },
      };
    }
  }

  const managedClubId =
    state.ownedClubId ?? (!state.executivePresidency?.isEurope ? state.executivePresidency?.clubId : null);
  if (neg.mode === 'club_buy_player' && managedClubId) {
    const myClub = state.clubs.find((c) => c.id === managedClubId);
    const totalUpfront = terms.transferFee + terms.signOnBonus;
    if (myClub && totalUpfront > myClub.cash) {
      return {
        ...state,
        activeNegotiation: {
          ...neg,
          messages: [
            ...neg.messages,
            {
              sender: 'system',
              text: `O caixa do ${myClub.name} tem apenas ${formatMoney(myClub.cash)}. Faça um aporte ou baixe o valor!`,
            },
          ],
        },
      };
    }
  }

  const score = computeDealScore(neg, terms);
  const agentSummary =
    neg.mode === 'sign_client'
      ? `Proposta: ${terms.commissionPct}% de comissão e ${formatMoney(terms.signOnBonus)} de luvas.`
      : neg.mode === 'club_buy_player'
        ? `Oferta do clube: ${terms.transferFee > 0 ? `${formatMoney(terms.transferFee)} de passe + ` : ''}${formatMoney(terms.monthlyWage)}/mês (${terms.contractSeasons} temp.).`
        : neg.mode === 'club_sell_player'
          ? `Pedida pela venda: ${formatMoney(terms.transferFee)}.`
          : `Contraproposta: ${terms.transferFee > 0 ? `Passe ${formatMoney(terms.transferFee)}, ` : ''}Salário ${formatMoney(terms.monthlyWage)}/mês, Luvas ${formatMoney(terms.signOnBonus)}, Comissão ${terms.commissionPct}%.`;

  const messages = [...neg.messages, { sender: 'agent' as const, text: agentSummary }];

  if (score <= 1.01) {
    return acceptNegotiation(
      {
        ...state,
        activeNegotiation: {
          ...neg,
          terms,
          messages: [
            ...messages,
            {
              sender: 'counterpart',
              text: pick([
                'Excelente! Números justos para todos. Pode mandar redigir o contrato!',
                'Acordo fechado! É um prazer fazer negócios com você.',
                'Bateu no nosso teto, mas vale o investimento. Negócio fechado!',
              ]),
            },
          ],
        },
      },
      terms
    );
  }

  const overAsk = score - 1.0;
  // Tighter real-world negotiation patience decay!
  const patienceLoss = clamp(Math.round(18 + overAsk * 82), 14, 54);
  const newPatience = clamp(neg.patience - patienceLoss, 0, 100);

  if (newPatience <= 0) {
    return cancelRejectedNegotiation(state, {
      ...neg,
      terms,
      round: neg.round + 1,
      patience: 0,
      status: 'rejected',
      messages: [
        ...messages,
        {
          sender: 'counterpart',
          text: 'Chega! Negociação CANCELADA em definitivo — não voltamos mais à mesa!',
        },
        {
          sender: 'system',
          text: 'Negociação cancelada definitivamente. Não será possível tentar novamente.',
        },
      ],
    });
  }

  // Generate helpful, natural hint feedback
  let feedback = 'Ainda está pesado para a gente. Tente melhorar um pouco as condições.';
  if (neg.mode === 'sign_client') {
    if (terms.signOnBonus < neg.aiTarget.signOnBonus * 0.9) {
      feedback = 'As luvas de assinatura ainda estão baixas para fechar exclusividade.';
    } else if (terms.commissionPct > neg.aiTarget.commissionPct) {
      feedback = `Essa comissão de ${terms.commissionPct}% está alta demais. Se reduzir um pouco, fechamos!`;
    }
  } else if (neg.mode === 'club_buy_player') {
    if (neg.aiTarget.transferFee > 0 && terms.transferFee < neg.aiTarget.transferFee) {
      feedback = 'O valor da transferência ainda está abaixo do que aceitamos liberar o atleta.';
    } else {
      feedback = 'O salário mensal precisa subir um pouco para convencer o jogador.';
    }
  } else if (neg.mode === 'club_sell_player') {
    feedback = `Esse valor de ${formatMoney(terms.transferFee)} foge do nosso orçamento. Baixe a pedida!`;
  } else {
    if (neg.aiTarget.transferFee > 0 && terms.transferFee > neg.aiTarget.transferFee * 1.04) {
      feedback = 'O valor do passe passou do nosso limite. Dá para ajustar isso?';
    } else if (terms.monthlyWage > neg.aiTarget.monthlyWage * 1.04) {
      feedback = 'Esse salário quebra o vestiário e o teto salarial do clube!';
    } else if (terms.commissionPct > neg.aiTarget.commissionPct) {
      feedback = 'A sua comissão está puxada demais! Reduza alguns pontos percentuais.';
    } else {
      feedback = 'Estamos muito perto! Um pequeno ajuste nas luvas ou salário e fechamos.';
    }
  }

  return {
    ...state,
    activeNegotiation: {
      ...neg,
      terms,
      round: neg.round + 1,
      patience: newPatience,
      messages: [...messages, { sender: 'counterpart', text: feedback }],
    },
  };
}

function acceptNegotiation(state: GameState, terms: NegotiationTerms): GameState {
  const neg = state.activeNegotiation;
  if (!neg) return state;

  const player = state.players.find((p) => p.id === neg.playerId);
  if (!player) return state;

  const targetClub = findAnyClub(state, neg.clubId);
  const isTargetEurope = Boolean(
    targetClub && state.europeClubs.some((ec) => ec.id === targetClub.id)
  );
  const oldClub = findAnyClub(state, player.clubId);

  let cashDelta = 0;
  let repDelta = 2;
  let xpGain = 35;
  let resultSummary = '';
  let newsHeadline = '';
  let newsBody = '';
  let newsCategory: 'mercado' | 'europa' = 'mercado';
  let financeLogs = [...state.financeLogs];
  let clubs = [...state.clubs];
  let players = [...state.players];
  let loans = [...state.loans];
  let rivalAgencies = [...state.rivalAgencies];
  let extraNews = [...state.news];
  let offers = neg.offerId
    ? state.offers.filter((o) => o.id !== neg.offerId)
    : [...state.offers];
  let totalCommissions = state.agent.totalCommissions;
  let milestones = [...state.agent.milestones];

  if (neg.mode === 'sign_client') {
    cashDelta = -terms.signOnBonus;
    repDelta = 2;
    xpGain = 35;

    let poachMsg = '';
    if (player.rivalAgencyId) {
      const poach = applyRivalPoachConsequences(state, player, player.rivalAgencyId);
      rivalAgencies = poach.rivalAgencies;
      repDelta -= poach.repPenalty;
      if (poach.newsItem) {
        extraNews = [poach.newsItem, ...extraNews];
      }
      poachMsg = ' ⚔️ Você tirou o atleta de uma agência rival (rivalidade subiu +28%)!';
    }

    players = players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            isClient: true,
            rivalAgencyId: null,
            commissionPct: terms.commissionPct,
            loyalty: clamp(p.loyalty + 15, 65, 95),
            scoutLevel: 2,
          }
        : p
    );
    resultSummary = `${player.name} agora faz parte da ${state.agent.agencyName} (${terms.commissionPct}% comissão).${poachMsg}`;
    newsHeadline = player.rivalAgencyId
      ? ''
      : `${state.agent.agencyName} assina com ${player.name}`;
    newsBody = `O empresário ${state.agent.name} fechou contrato de agenciamento com ${player.name} (${player.ovr} OVR), pagando ${formatMoney(terms.signOnBonus)} em luvas.`;
    if (terms.signOnBonus > 0) {
      financeLogs = [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Luvas de agenciamento: ${player.name}`,
          amount: -terms.signOnBonus,
          scope: 'agency',
        },
        ...financeLogs,
      ];
    }
  } else if (neg.mode === 'transfer' && targetClub) {
    // Realistic FIFA agency commission + 25% taxes/legal fees!
    const grossCommission = Math.round(
      terms.transferFee * (Math.min(12, terms.commissionPct) / 100) * 0.65 +
        terms.signOnBonus * 0.15
    );
    const commissionEarned = Math.round(grossCommission * 0.68); // V13: 32% IRPJ, ISS e taxas FIFA/jurídicas
    let loanPaidOffNote = '';
    let netCommission = commissionEarned;

    // Auto-deduct bank loan if this player's pass was pledged as collateral!
    const pledgedLoan = loans.find(
      (l) => l.collateralPlayerId === player.id && l.autoDeductFromSale
    );
    if (pledgedLoan && netCommission > 0) {
      const deducted = Math.min(netCommission, pledgedLoan.remainingBalance);
      netCommission -= deducted;
      const remaining = pledgedLoan.remainingBalance - deducted;
      loans =
        remaining <= 0
          ? loans.filter((l) => l.id !== pledgedLoan.id)
          : loans.map((l) =>
              l.id === pledgedLoan.id ? { ...l, remainingBalance: remaining } : l
            );
      loanPaidOffNote =
        remaining <= 0
          ? ` (${formatMoney(deducted)} quitou seu empréstimo no ${pledgedLoan.bankName}!)`
          : ` (${formatMoney(deducted)} abateu sua dívida no ${pledgedLoan.bankName}.)`;
    }

    cashDelta = netCommission;
    totalCommissions += commissionEarned;
    repDelta = isTargetEurope
      ? 6
      : 'division' in targetClub && targetClub.division === 1
        ? 3
        : 2;
    xpGain = isTargetEurope ? 120 : 70;
    if (isTargetEurope) newsCategory = 'europa';

    players = players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            clubId: targetClub.id,
            isInEurope: isTargetEurope,
            monthlyWage: terms.monthlyWage,
            contractWeeksLeft: terms.contractSeasons * WEEKS_PER_SEASON,
            releaseClause: Math.max(terms.releaseClause, Math.round(terms.transferFee * 1.45)),
            commissionPct: terms.commissionPct,
            morale: clamp(p.morale + (neg.playerOpinion?.stance === 'dream' ? 25 : isTargetEurope ? 20 : 14), 0, 100),
            loyalty: clamp(p.loyalty + (neg.playerOpinion?.stance === 'dream' ? 20 : isTargetEurope ? 16 : 10), 0, 100),
            refusesToPlay: false,
            transferFrustrationWeeks: 0,
            frustratedClubName: undefined,
            marketValue: Math.max(p.marketValue, Math.round(terms.transferFee * 0.95)),
            careerHistory: appendTransferToPlayerHistory(
              state,
              p,
              oldClub?.name ?? 'Livre',
              targetClub.name,
              terms.transferFee
            ),
          }
        : p
    );

    // Update domestic clubs cash
    clubs = clubs.map((c) => {
      if (!isTargetEurope && c.id === targetClub.id) {
        return { ...c, cash: Math.max(0, c.cash - terms.transferFee - terms.signOnBonus) };
      }
      if (oldClub && c.id === oldClub.id) {
        return { ...c, cash: c.cash + terms.transferFee };
      }
      return c;
    });

    // Clear other pending offers for this player
    offers = offers.filter((o) => o.playerId !== player.id);

    resultSummary = `${player.name} transferido para ${targetClub.name}${
      isTargetEurope ? ' (EUROPA!)' : ''
    }! Comissão líquida: ${formatMoney(netCommission)}.${loanPaidOffNote}`;
    newsHeadline = isTargetEurope
      ? `✈️ VENDA EUROPEIA! ${player.name} fecha com ${targetClub.name}!`
      : `OFICIAL: ${player.name} é o novo reforço do ${targetClub.name}!`;
    newsBody = `Em negócio conduzido por ${state.agent.name}, o ${targetClub.name} investiu ${formatMoney(terms.transferFee)} e fechou vínculo de ${terms.contractSeasons} temporada(s) com salário de ${formatMoney(terms.monthlyWage)}/mês.`;
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: `Comissão transferência: ${player.name} → ${targetClub.shortName}`,
        amount: netCommission,
        scope: 'agency' as const,
      },
      ...financeLogs,
    ];
    if (isTargetEurope || terms.transferFee >= 4_000_000) {
      milestones = [
        {
          season: state.season,
          week: state.week,
          text: isTargetEurope
            ? `Vendeu ${player.name} para a Europa (${targetClub.name}) por ${formatMoney(terms.transferFee)}!`
            : `Fechou transferência milionária de ${player.name} para ${targetClub.name} (${formatMoney(terms.transferFee)}).`,
        },
        ...milestones,
      ];
    }
  } else if (neg.mode === 'renewal') {
    const renewalCommission = Math.round(
      (terms.signOnBonus * (terms.commissionPct / 100) +
        terms.monthlyWage * 0.85 * (terms.commissionPct / 100)) *
        0.78
    );
    cashDelta = renewalCommission;
    totalCommissions += renewalCommission;
    repDelta = 3;
    xpGain = 45;

    players = players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            monthlyWage: terms.monthlyWage,
            contractWeeksLeft: terms.contractSeasons * WEEKS_PER_SEASON,
            releaseClause: terms.releaseClause,
            commissionPct: terms.commissionPct,
            morale: clamp(p.morale + 10, 0, 100),
            loyalty: clamp(p.loyalty + 8, 0, 100),
          }
        : p
    );

    resultSummary = `Contrato renovado! Comissão de ${formatMoney(renewalCommission)} na conta.`;
    newsHeadline = `${player.name} renova contrato com ${oldClub?.name ?? 'seu clube'}`;
    newsBody = `Agenciado por ${state.agent.name}, o atleta garantiu aumento para ${formatMoney(terms.monthlyWage)}/mês por ${terms.contractSeasons} temporadas.`;
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: `Comissão renovação: ${player.name}`,
        amount: renewalCommission,
        scope: 'agency',
      },
      ...financeLogs,
    ];
  } else if (neg.mode === 'club_buy_player' && (state.ownedClubId || (!state.executivePresidency?.isEurope && state.executivePresidency?.clubId))) {
    const activeCid = state.ownedClubId ?? state.executivePresidency?.clubId;
    const myClub = clubs.find((c) => c.id === activeCid);
    if (myClub) {
      const totalCost = terms.transferFee + terms.signOnBonus;
      clubs = clubs.map((c) => {
        if (c.id === myClub.id) {
          return {
            ...c,
            cash: c.cash - totalCost,
            fanSatisfaction: clamp(c.fanSatisfaction + (player.ovr >= 72 ? 8 : 4), 0, 100),
          };
        }
        if (oldClub && c.id === oldClub.id) {
          return { ...c, cash: c.cash + terms.transferFee };
        }
        return c;
      });
      players = players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              clubId: myClub.id,
              monthlyWage: terms.monthlyWage,
              contractWeeksLeft: terms.contractSeasons * WEEKS_PER_SEASON,
              morale: clamp(p.morale + 10, 0, 100),
            }
          : p
      );
      repDelta = 3;
      xpGain = 55;
      resultSummary = `${player.name} contratado para o ${myClub.name} por ${formatMoney(totalCost)}!`;
      newsHeadline = `${myClub.name} anuncia contratação de ${player.name}!`;
      newsBody = `Sob comando do presidente ${state.agent.name}, o ${myClub.name} reforça o elenco com ${player.name} (${player.ovr} OVR).`;
      financeLogs = [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Contratação: ${player.name}`,
          amount: -totalCost,
          scope: 'club',
        },
        ...financeLogs,
      ];
    }
  } else if (neg.mode === 'club_sell_player' && (state.ownedClubId || (!state.executivePresidency?.isEurope && state.executivePresidency?.clubId)) && targetClub) {
    const activeCid = state.ownedClubId ?? state.executivePresidency?.clubId;
    const myClub = clubs.find((c) => c.id === activeCid);
    if (myClub) {
      clubs = clubs.map((c) => {
        if (c.id === myClub.id) {
          return {
            ...c,
            cash: c.cash + terms.transferFee,
            fanSatisfaction: clamp(c.fanSatisfaction - (player.ovr >= 73 ? 5 : 1), 0, 100),
          };
        }
        if (c.id === targetClub.id) {
          return { ...c, cash: Math.max(0, c.cash - terms.transferFee) };
        }
        return c;
      });
      players = players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              clubId: targetClub.id,
              contractWeeksLeft: 3 * WEEKS_PER_SEASON,
            }
          : p
      );
      repDelta = 2;
      xpGain = 45;
      resultSummary = `${player.name} vendido ao ${targetClub.name} por ${formatMoney(terms.transferFee)}!`;
      newsHeadline = `${myClub.name} fecha venda de ${player.name} ao ${targetClub.name}`;
      newsBody = `A negociação rendeu ${formatMoney(terms.transferFee)} aos cofres do ${myClub.name}.`;
      financeLogs = [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Venda de atleta: ${player.name}`,
          amount: terms.transferFee,
          scope: 'club',
        },
        ...financeLogs,
      ];
    }
  }

  // V9: Calibrated wage satisfaction check -> opens INTERACTIVE FREE-TEXT CHAT instead of rigid 3-button popup!
  let wageDebateChat = state.activePlayerChat;
  if ((neg.mode === 'transfer' || neg.mode === 'renewal') && player.isClient) {
    const targetDiv =
      targetClub && 'division' in targetClub ? targetClub.division : 1;
    const personalityMult =
      player.personality === 'Estrela'
        ? 1.08
        : player.personality === 'Ambicioso'
          ? 1.02
          : 0.92;
    const flexMult = neg.playerOpinion?.salaryFlexibility ?? 1.0;
    const expectedWage = Math.max(
      Math.round(player.monthlyWage * 0.96 * flexMult),
      Math.round(calculateMonthlyWage(player.ovr, targetDiv) * personalityMult * flexMult)
    );

    // If going to a DREAM CLUB, player willingly accepts even a low salary without fighting you!
    // If RELUCTANT to go to this club, player is much stricter about salary!
    const threshold =
      neg.playerOpinion?.stance === 'reluctant' ? 0.94 : 0.78;
    if (neg.playerOpinion?.stance !== 'dream' && terms.monthlyWage < expectedWage * threshold) {
      const compBonus = Math.max(
        18_000,
        Math.round((Math.max(cashDelta, 50_000) * 0.28) / 5_000) * 5_000
      );
      wageDebateChat = buildWageDebateChat(
        state,
        player,
        terms.monthlyWage,
        expectedWage,
        compBonus,
        targetClub?.name ?? 'o novo clube'
      );
    }
  }

  let nextState: GameState = {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + cashDelta,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      totalCommissions,
      dealsClosed: state.agent.dealsClosed + 1,
      milestones: milestones.slice(0, 25),
    },
    clubs,
    players,
    offers,
    loans,
    rivalAgencies,
    activePlayerChat: wageDebateChat,
    financeLogs: financeLogs.slice(0, 60),
    news: newsHeadline
      ? [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: newsCategory,
            highlight: true,
            headline: newsHeadline,
            body: newsBody,
          },
          ...extraNews,
        ].slice(0, 45)
      : extraNews.slice(0, 45),
    activeNegotiation: {
      ...neg,
      terms,
      status: 'accepted',
      resultSummary,
    },
  };

  nextState = addXp(nextState, xpGain);
  const skillBoost = grantDynamicSkillReward(nextState, 'negotiation', 0.25, 0.25);
  nextState = skillBoost.state;
  if (skillBoost.rewardNote && nextState.activeNegotiation) {
    nextState = {
      ...nextState,
      activeNegotiation: {
        ...nextState.activeNegotiation,
        resultSummary: `${nextState.activeNegotiation.resultSummary ?? ''} • ⚡ Bônus RPG: ${skillBoost.rewardNote}!`,
      },
    };
  }
  return nextState;
}

export function closeNegotiation(state: GameState): GameState {
  return {
    ...state,
    activeNegotiation: null,
  };
}
