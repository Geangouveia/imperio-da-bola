import {
  ActiveEvent,
  AgencyStaffMember,
  GameState,
  Player,
  PlayerChatSession,
} from './types';
import { clamp, findAnyClub, formatMoney, getAbsoluteWeek, hasEncryptedPhone, uid } from './format';
import { pick } from './worldGen';
import { addXp } from './negotiation';
import { getDefaultVices } from './v6Systems';

// =========================================================================
// 1. SUBORNO À POLÍCIA FEDERAL (SUBMUNDO DA MANIPULAÇÃO)
// =========================================================================

export interface PfOfficerProfile {
  id: string;
  name: string;
  rank: string;
  specialty: string;
  cost: number;
  riskReduction: number;
  shieldWeeks: number;
  baseAcceptChance: number; // 0..1
  trapRiskLabel: string;
}

export const PF_OFFICERS_CATALOG: PfOfficerProfile[] = [
  {
    id: 'pf_claudio',
    name: 'Cláudio Braga',
    rank: 'Escrivão Federal',
    specialty: 'Vaza datas de diligências e atrasa o inquérito na gaveta',
    cost: 65_000,
    riskReduction: 18,
    shieldWeeks: 3,
    baseAcceptChance: 0.88,
    trapRiskLabel: 'Risco Baixo',
  },
  {
    id: 'pf_rodrigo',
    name: 'Rodrigo Vasconcelos',
    rank: 'Agente de Campo',
    specialty: 'Desvia grampos telefônicos e cobre depósitos em apostas',
    cost: 160_000,
    riskReduction: 35,
    shieldWeeks: 5,
    baseAcceptChance: 0.82,
    trapRiskLabel: 'Risco Moderado',
  },
  {
    id: 'pf_beatriz',
    name: 'Beatriz Fonseca',
    rank: 'Inspetora de Inteligência (COAF)',
    specialty: 'Blinda movimentações bancárias e alerta sobre operações',
    cost: 320_000,
    riskReduction: 55,
    shieldWeeks: 7,
    baseAcceptChance: 0.77,
    trapRiskLabel: 'Risco Moderado',
  },
  {
    id: 'pf_henrique',
    name: 'Henrique Peixoto',
    rank: 'Delegado Adjunto (Força-Tarefa)',
    specialty: 'Arquiva provas de manipulação de resultados e libera fraudes',
    cost: 580_000,
    riskReduction: 80,
    shieldWeeks: 10,
    baseAcceptChance: 0.72,
    trapRiskLabel: 'Alto Retorno',
  },
  {
    id: 'pf_marco',
    name: 'Marco Aurélio Teles',
    rank: 'Superintendente em Brasília',
    specialty: 'Zera 100% da ficha e garante 14 semanas de blindagem total!',
    cost: 1_100_000,
    riskReduction: 100,
    shieldWeeks: 14,
    baseAcceptChance: 0.68,
    trapRiskLabel: 'Cúpula Máxima',
  },
];

export function bribePfOfficerAction(
  state: GameState,
  officerId: string
): { state: GameState; feedback: string } {
  if (state.pfBribedThisWeek) {
    return {
      state,
      feedback: 'Você já negociou propina com contatos da Polícia Federal nesta semana! Aguarde a próxima rodada.',
    };
  }
  const officer = PF_OFFICERS_CATALOG.find((o) => o.id === officerId);
  if (!officer) return { state, feedback: 'Contato policial não encontrado.' };

  if (state.agent.cash < officer.cost) {
    return {
      state,
      feedback: `Você precisa de ${formatMoney(officer.cost)} em espécie para abordar ${officer.rank} ${officer.name}.`,
    };
  }

  const encrypted = hasEncryptedPhone(state);
  const infBonus = state.agent.skills.influence * 0.015;
  const negBonus = state.agent.skills.negotiation * 0.01;
  const acceptChance = clamp(
    officer.baseAcceptChance + infBonus + negBonus + (encrypted ? 0.08 : 0),
    0.55,
    0.96
  );

  const accepted = Math.random() < acceptChance;

  if (!accepted) {
    // Policial honesto / operação armadilha!
    const nextRisk = clamp((state.agent.corruptionRisk ?? 0) + 18, 0, 100);
    return {
      state: {
        ...state,
        pfBribedThisWeek: true,
        agent: {
          ...state.agent,
          reputation: clamp(state.agent.reputation - 3, 0, 100),
          corruptionRisk: nextRisk,
        },
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'bastidores' as const,
            highlight: true,
            headline: `🚨 BASTIDORES: ${officer.rank} ${officer.name} recusa oferta suspeita no futebol!`,
            body: `Intermediários ligados a ${state.agent.name} tentaram abafar investigações, mas o agente recusou e elevou o alerta da PF (${nextRisk}%).`,
          },
          ...state.news,
        ].slice(0, 50),
      },
      feedback: `🚨 PERIGO! ${officer.rank} ${officer.name} recusou o suborno e aumentou o alerta da PF para ${nextRisk}%!`,
    };
  }

  const nextRisk = clamp((state.agent.corruptionRisk ?? 0) - officer.riskReduction, 0, 100);
  const nextShield = Math.max(state.agent.pfProtectionWeeks ?? 0, officer.shieldWeeks);

  return {
    state: addXp(
      {
        ...state,
        pfBribedThisWeek: true,
        agent: {
          ...state.agent,
          cash: state.agent.cash - officer.cost,
          corruptionRisk: nextRisk,
          pfProtectionWeeks: nextShield,
          pfBribedOfficerName: `${officer.rank} ${officer.name}`,
        },
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Propina sigilosa (${officer.rank} ${officer.name})`,
            amount: -officer.cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      25
    ),
    feedback: `🕵️ Acordo fechado com ${officer.rank} ${officer.name}! Risco PF caiu para ${nextRisk}% e você tem ${nextShield} semanas de blindagem ativa para operar fraudes!`,
  };
}

// =========================================================================
// 2. MAIS INTERAÇÕES COM A ESPOSA + EVENTOS ALEATÓRIOS EXIGINDO SAÍDAS!
// =========================================================================

export function extendedCoupleActivityAction(
  state: GameState,
  kind: 'yacht_trip' | 'vip_show' | 'renew_vows' | 'country_weekend'
): { state: GameState; feedback: string } {
  const p = state.partner;
  if (!p) return { state, feedback: 'Você precisa estar namorando ou casado para isso.' };
  if (p.datedThisWeek) {
    return { state, feedback: 'Você já dedicou um programa especial ao casal nesta semana.' };
  }

  const cfg = {
    yacht_trip: {
      cost: 45_000,
      aff: 22,
      susp: 18,
      stress: 18,
      rep: 1,
      childBoost: 0,
      msg: `🌅 Passeio de lancha a dois inesquecível com ${p.name}! +22 Afeto e estresse despencou!`,
    },
    vip_show: {
      cost: 22_000,
      aff: 15,
      susp: 12,
      stress: 10,
      rep: 1,
      childBoost: 0,
      msg: `🎭 Noite VIP no teatro/show com ${p.name}! +15 Afeto e +1 Reputação social!`,
    },
    renew_vows: {
      cost: 95_000,
      aff: 30,
      susp: 28,
      stress: 14,
      rep: 2,
      childBoost: 8,
      msg: `💎 Surpresa de joalheria & renovação de votos com ${p.name}! +30 Afeto e relacionamento blindado!`,
    },
    country_weekend: {
      cost: 15_000,
      aff: 16,
      susp: 10,
      stress: 16,
      rep: 0,
      childBoost: 15,
      msg: `🏡 Fim de semana tranquilo no campo/haras com ${p.name} e a família! +16 Afeto e +15 Atenção nos filhos!`,
    },
  }[kind];

  if (state.agent.cash < cfg.cost) {
    return { state, feedback: `Este programa custa ${formatMoney(cfg.cost)}.` };
  }

  const v = state.agent.vices ?? getDefaultVices();
  const nextChildren =
    cfg.childBoost > 0
      ? (state.agent.children ?? []).map((ch) =>
          ch.status === 'falecido'
            ? ch
            : {
                ...ch,
                attention: clamp((ch.attention ?? 65) + cfg.childBoost, 0, 100),
                upbringing: clamp((ch.upbringing ?? 58) + 3, 0, 100),
              }
        )
      : state.agent.children;

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - cfg.cost,
          reputation: clamp(state.agent.reputation + cfg.rep, 0, 100),
          children: nextChildren,
          vices: { ...v, stress: clamp(v.stress - cfg.stress, 0, 100) },
        },
        partner: {
          ...p,
          affection: clamp(p.affection + cfg.aff, 0, 100),
          suspicion: clamp(p.suspicion - cfg.susp, 0, 100),
          datedThisWeek: true,
        },
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Programa especial com ${p.name}`,
            amount: -cfg.cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      20
    ),
    feedback: cfg.msg,
  };
}

export function maybeBuildSpouseDemandEvent(state: GameState): ActiveEvent | null {
  const p = state.partner;
  if (!p) return null;

  const used = new Set(state.usedEventTemplatesThisSeason ?? []);
  const roleLabel = p.status === 'casada' ? 'Sua Esposa' : 'Sua Namorada';
  const club = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId)
    : null;
  const contextWord = club ? `o ${club.name}` : `a ${state.agent.agencyName}`;

  const candidates: ActiveEvent[] = [];

  if (!used.has('spouse_demand_date')) {
    candidates.push({
      id: uid('evt'),
      templateId: 'spouse_demand_date',
      category: 'vida',
      title: `❤️ ${p.name} Exige uma Saída Hoje!`,
      speaker: p.name,
      speakerRole: roleLabel,
      description: `"${state.agent.name}, chega de ficar grudado no celular resolvendo coisa de ${contextWord}! Eu já me arrumei toda — você vai sair comigo hoje à noite ou vai me trocar pelo futebol de novo?"`,
      choices: [
        {
          id: 'fancy_night',
          label: 'Largar tudo e levá-la num restaurante estrelado + champanhe (R$ 18k)',
          hint: '+22 Afeto, -18 Desconfiança e alivia seu estresse!',
          cost: 18_000,
          tone: 'money',
        },
        {
          id: 'cozy_cinema',
          label: 'Fazer cinema + jantar acolhedor só os dois (R$ 4k)',
          hint: '+12 Afeto e -10 Desconfiança gastando pouco!',
          cost: 4_000,
          tone: 'safe',
        },
        {
          id: 'skip_for_football',
          label: 'Dizer que tem reunião urgente do clube e remarcar',
          hint: 'Ganha +R$ 25 mil focado no trabalho, mas ela fica magoada (-18 Afeto, +16 Desconfiança)!',
          tone: 'aggressive',
        },
      ],
    });
  }

  if (!used.has('spouse_demand_trip')) {
    candidates.push({
      id: uid('evt'),
      templateId: 'spouse_demand_trip',
      category: 'vida',
      title: `✈️ ${p.name} Quer Viajar Neste Fim de Semana!`,
      speaker: p.name,
      speakerRole: roleLabel,
      description: `"Todas as minhas amigas estão postando fotos de viagem e você só vive enfurnado em estádio e reunião de ${contextWord}! Quero um fim de semana romântico com você agora!"`,
      choices: [
        {
          id: 'luxury_weekend',
          label: 'Fechar jatinho & resort 5 estrelas para o casal (R$ 85k)',
          hint: '+28 Afeto, -26 Desconfiança e +2 Reputação nas colunas sociais!',
          cost: 85_000,
          tone: 'money',
        },
        {
          id: 'beach_pousada',
          label: 'Escapada romântica de carro para pousada na praia (R$ 22k)',
          hint: '+16 Afeto e -14 Desconfiança com ótimo custo-benefício!',
          cost: 22_000,
          tone: 'safe',
        },
        {
          id: 'refuse_trip',
          label: 'Recusar por causa da rodada decisiva do campeonato',
          hint: 'Mantém foco total (+4 Força se tiver clube), mas -16 Afeto e +15 Desconfiança!',
          tone: 'bold',
        },
      ],
    });
  }

  if (!used.has('spouse_demand_gala')) {
    candidates.push({
      id: uid('evt'),
      templateId: 'spouse_demand_gala',
      category: 'vida',
      title: `💃 Baile de Gala com ${p.name}!`,
      speaker: p.name,
      speakerRole: roleLabel,
      description: `"Fomos convidados para o Baile de Gala beneficente mais comentado do ano! Quero comprar um vestido deslumbrante e desfilar no tapete vermelho de braços dados com você!"`,
      choices: [
        {
          id: 'vip_gala_table',
          label: 'Comprar vestido de grife + patrocinar mesa VIP no Baile (R$ 65k)',
          hint: '+22 Afeto, +4 Reputação com empresários e chance de evoluir atributo RPG!',
          cost: 65_000,
          tone: 'money',
        },
        {
          id: 'modest_gala',
          label: 'Ir elegante ao baile sem ostentar demais (R$ 15k)',
          hint: '+12 Afeto e +2 Reputação!',
          cost: 15_000,
          tone: 'safe',
        },
        {
          id: 'send_alone',
          label: 'Mandar ela sozinha com motorista particular (R$ 3k)',
          hint: '-20 Afeto e +20 Desconfiança — ela vai ficar furiosa!',
          cost: 3_000,
          tone: 'aggressive',
        },
      ],
    });
  }

  if (!used.has('spouse_demand_home_night')) {
    candidates.push({
      id: uid('evt'),
      templateId: 'spouse_demand_home_night',
      category: 'vida',
      title: `🍷 Noite Romântica em Casa com ${p.name}`,
      speaker: p.name,
      speakerRole: roleLabel,
      description: `"Preparei seu prato favorito e abri um vinho especial! Quero que você desligue o celular hoje para conversarmos sobre nós dois, nossos sonhos e a família."`,
      choices: [
        {
          id: 'disconnect_all_night',
          label: 'Desligar o celular e aproveitar a noite inteira juntos',
          hint: '+18 Afeto, -16 Desconfiança, -20 Estresse e +8 Saúde!',
          tone: 'safe',
        },
        {
          id: 'stay_checking_phone',
          label: 'Ficar em casa, mas dando uma olhada nas mensagens de negócios',
          hint: '+5 Afeto e +R$ 18 mil fechando detalhe rápido, leve +5 Desconfiança.',
          tone: 'bold',
        },
        {
          id: 'leave_for_deal',
          label: 'Sair correndo no meio do jantar para um negócio de última hora',
          hint: '+R$ 45 mil no caixa, mas estraga a noite (-16 Afeto, +14 Desconfiança)!',
          tone: 'aggressive',
        },
      ],
    });
  }

  if (candidates.length === 0) return null;
  return pick(candidates);
}

// =========================================================================
// 3. AMIZADE COM JOGADORES + PRESENTES + CHAT DA BET + CONVITE P/ EMPRESA!
// =========================================================================

export function getPlayerFriendship(player: Player, isBetSponsored = false): number {
  if (typeof player.friendship === 'number') return clamp(player.friendship, 0, 100);
  if (player.isClient) return clamp(Math.round(player.loyalty * 0.55) + (isBetSponsored ? 18 : 0), 15, 95);
  if (isBetSponsored) return 28;
  return 10;
}

export const PLAYER_GIFT_CATALOG = [
  {
    id: 'camarote_resenha' as const,
    label: '🥂 Resenha & Camarote VIP',
    cost: 25_000,
    friendshipGain: 14,
    moraleGain: 6,
    desc: 'Encontro descontraído para estreitar os laços (+14 Amizade).',
  },
  {
    id: 'relogio_suico' as const,
    label: '⌚ Presente: Relógio Suíço',
    cost: 55_000,
    friendshipGain: 22,
    moraleGain: 8,
    desc: 'Presente exclusivo de luxo (+22 Amizade).',
  },
  {
    id: 'supercarro_iate' as const,
    label: '🏎️ Supercarro / Festa no Iate',
    cost: 180_000,
    friendshipGain: 38,
    moraleGain: 14,
    desc: 'Gesto de patrão que transforma craques em irmãos (+38 Amizade +1 Rep)!',
  },
];

export type PlayerGiftId = (typeof PLAYER_GIFT_CATALOG)[number]['id'];

export function givePlayerGiftAction(
  state: GameState,
  playerId: string,
  giftId: PlayerGiftId
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && !p.retired);
  if (!player) return { state, feedback: 'Jogador não encontrado.' };

  const gifted = state.giftedPlayerIdsThisWeek ?? [];
  if (gifted.includes(playerId)) {
    return {
      state,
      feedback: `Você já presenteou ${player.name} nesta semana! Avance a semana para enviar outro mimo.`,
    };
  }

  const gift = PLAYER_GIFT_CATALOG.find((g) => g.id === giftId);
  if (!gift) return { state, feedback: 'Presente inválido.' };
  if (state.agent.cash < gift.cost) {
    return { state, feedback: `Você precisa de ${formatMoney(gift.cost)} para dar esse presente.` };
  }

  const isBetSponsored = Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(playerId));
  const currFriend = getPlayerFriendship(player, isBetSponsored);
  const nextFriend = clamp(currFriend + gift.friendshipGain, 0, 100);

  return {
    state: addXp(
      {
        ...state,
        giftedPlayerIdsThisWeek: [...gifted, playerId],
        agent: {
          ...state.agent,
          cash: state.agent.cash - gift.cost,
          reputation: clamp(
            state.agent.reputation + (giftId === 'supercarro_iate' ? 1 : 0),
            0,
            100
          ),
        },
        players: state.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                friendship: nextFriend,
                loyalty: clamp(p.loyalty + Math.round(gift.friendshipGain * 0.45), 0, 100),
                morale: clamp(p.morale + gift.moraleGain, 0, 100),
              }
            : p
        ),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Presente p/ ${player.name}: ${gift.label}`,
            amount: -gift.cost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      15
    ),
    feedback: `🎁 ${player.name} adorou o presente! Amizade subiu para ${nextFriend}%${
      nextFriend >= 75 ? ' (Intimidade altíssima — já pode convidá-lo p/ trabalhar com você!)' : '!'
    }`,
  };
}

export function openBetSponsoredChatAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado.' };

  const isBetSponsored = Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(playerId));
  if (!isBetSponsored && !player.isClient) {
    return {
      state,
      feedback: 'Patrocine este atleta pela sua Casa de Apostas (ou agencie-o) para abrir linha direta com ele!',
    };
  }

  // V12: Cooldown de 3 semanas entre conversas com o mesmo atleta!
  const nowAbs = getAbsoluteWeek(state.season, state.week);
  if (typeof player.lastChatAbsWeek === 'number' && nowAbs - player.lastChatAbsWeek < 3) {
    const left = 3 - (nowAbs - player.lastChatAbsWeek);
    return {
      state,
      feedback: `Você já conversou com ${player.name} recentemente! Aguarde ${left} ${left === 1 ? 'semana' : 'semanas'} para conversar novamente.`,
    };
  }

  const club = findAnyClub(state, player.clubId);
  const friend = getPlayerFriendship(player, isBetSponsored);
  const betName = state.bettingCompany?.owned ? state.bettingCompany.name : state.agent.agencyName;

  const opener =
    friend >= 70
      ? `Fala meu irmão ${state.agent.name}! Que moral falar contigo — nossa parceria na ${betName} tá voando! O que você tá planejando pra gente?`
      : `E aí ${state.agent.name}! Tudo certo por aqui no ${club?.name ?? 'clube'}. Os comerciais da ${betName} ficaram top! Sobre o que queria conversar comigo?`;

  const session: PlayerChatSession = {
    id: uid('chat'),
    playerId: player.id,
    context: 'bet_sponsor_chat',
    title: `Linha Direta • ${player.name} (${betName})`,
    persuasion: clamp(Math.round(friend * 0.75) + 15, 30, 88),
    turnsUsed: 0,
    maxTurns: 4,
    usedTopics: [],
    status: 'active',
    messages: [
      {
        id: uid('msg'),
        sender: 'system',
        text: `Amizade atual com ${player.name}: ${friend}%. Digite livremente para fortalecer a amizade, falar sobre o futuro, ou até convidá-lo para se aposentar e trabalhar ao seu lado na ${state.agent.agencyName}!`,
      },
      {
        id: uid('msg'),
        sender: 'player',
        text: opener,
      },
    ],
  };

  return {
    state: {
      ...state,
      players: state.players.map((p) =>
        p.id === player.id ? { ...p, lastChatAbsWeek: nowAbs } : p
      ),
      activePlayerChat: session,
    },
    feedback: `Conversa aberta com ${player.name} (Amizade ${friend}%)!`,
  };
}

export function invitePlayerToRetireAndJoinStaffAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  if (state.agent.agencyResigned) {
    return { state, feedback: 'Sua agência está pausada enquanto você preside um clube executivo.' };
  }
  const player = state.players.find((p) => p.id === playerId && !p.retired);
  if (!player) return { state, feedback: 'Atleta já aposentado ou não encontrado.' };

  const isBetSponsored = Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(playerId));
  if (!isBetSponsored && !player.isClient) {
    return {
      state,
      feedback: `Patrocine ${player.name} na sua Casa de Apostas ou seja o empresário dele para fazer esse convite pessoal!`,
    };
  }

  // V12: Jogadores muito jovens recusam se aposentar; probabilidade cresce conforme idade avança (33, 35, 36, 38+)!
  if (player.age <= 27) {
    return {
      state,
      feedback: `${player.name} (${player.age} anos): "Tá maluco, chefe?! Tenho só ${player.age} anos e toda uma carreira pela frente nos gramados! Só penso em pendurar as chuteiras depois dos 32+ anos!"`,
    };
  }

  const friend = getPlayerFriendship(player, isBetSponsored);
  if (friend < 50) {
    return {
      state,
      feedback: `${player.name}: "Calma chefe, a gente precisa estreitar mais nossa amizade (atual ${friend}% / mín. 50%)! Me chama pra conversar a cada 3 semanas, manda presentes ou trabalha comigo primeiro!"`,
    };
  }

  const isLegend = player.ovr >= 84;
  const signCost = isLegend ? 260_000 : 95_000;
  if (state.agent.cash < signCost) {
    return {
      state,
      feedback: `Para estruturar a sociedade/cargo executivo de ${player.name}, você precisa de ${formatMoney(signCost)}.`,
    };
  }

  // Acceptance chance scales strictly with Age (32 -> 33 -> 35 -> 36 -> 38+) + Friendship!
  const ageFactor =
    player.age >= 38
      ? 52
      : player.age >= 36
        ? 40
        : player.age >= 35
          ? 32
          : player.age >= 33
            ? 18
            : player.age === 32
              ? 4
              : -30; // 28..31 muito difícil aceitar!
  const chance = clamp(
    (friend - 45) * 0.95 + ageFactor + state.agent.skills.influence * 1.2,
    5,
    95
  );

  if (Math.random() * 100 > chance) {
    const nextFriend = clamp(friend - 4, 0, 100);
    return {
      state: {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId ? { ...p, friendship: nextFriend } : p
        ),
      },
      feedback: `${player.name} sorriu mas recusou por enquanto (chance era ${Math.round(chance)}%): "${
        player.age < 32
          ? `Ainda tenho muita lenha pra queimar em campo com ${player.age} anos, irmão! Aumenta mais nossa amizade (atual ${friend}%) e conversa comigo depois!`
          : `Fiquei balançado, meu amigo, mas quero jogar mais um pouco! Aumenta nossa amizade acima de 80% que eu topo virar seu braço direito!`
      }"`,
    };
  }

  // ACCEPTED!! Player retires and joins your agency as Partner / Assistant!
  const weeklyIncomeBonus = isLegend
    ? Math.round((28_000 + (player.ovr - 83) * 11_000) / 1_000) * 1_000
    : 16_000;
  const weeklySalary = isLegend ? 18_000 : 7_000;

  const prevClub = findAnyClub(state, player.clubId);
  const newStaffMember: AgencyStaffMember = {
    id: uid('stf'),
    name: player.name,
    role: isLegend ? 'Embaixador & Sócio' : 'Assistente Executivo',
    bonusText: isLegend
      ? `+2 Olheiros, +2 Negociação & +${formatMoney(weeklyIncomeBonus)}/sem em prestígio global!`
      : `+1 Olheiro, +1 Negociação & +${formatMoney(weeklyIncomeBonus)}/sem de suporte comercial!`,
    weeklySalary,
    weeklyIncomeBonus,
    ovr: player.ovr,
    fameTier: player.ovr >= 86 ? 'lenda' : player.ovr >= 79 ? 'estrela' : 'veterano',
    formerClubId: player.clubId,
    formerClubName: prevClub?.name ?? null,
    hiredSeason: state.season,
  };

  const repBoost = isLegend ? 10 : 4;

  return {
    state: addXp(
      {
        ...state,
        activePlayerChat:
          state.activePlayerChat?.playerId === playerId ? null : state.activePlayerChat,
        agent: {
          ...state.agent,
          cash: state.agent.cash - signCost,
          reputation: clamp(state.agent.reputation + repBoost, 0, 100),
          staff: [newStaffMember, ...(state.agent.staff ?? [])],
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `Convenceu ${player.name} (Amizade ${friend}%) a se aposentar e entrar na ${state.agent.agencyName} como ${newStaffMember.role}!`,
            },
            ...state.agent.milestones,
          ].slice(0, 25),
        },
        bettingCompany: {
          ...state.bettingCompany,
          sponsoredPlayerIds: state.bettingCompany.sponsoredPlayerIds.filter((id) => id !== playerId),
        },
        players: state.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                retired: true,
                clubId: null,
                isClient: false,
                friendship: 100,
              }
            : p
        ),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'bastidores' as const,
            highlight: true,
            headline: isLegend
              ? `💣 BOMBA MUNDIAL! ${player.name} se aposenta para ser ${newStaffMember.role} de ${state.agent.name}!`
              : `🤝 ${player.name} pendura as chuteiras e vira braço direito na ${state.agent.agencyName}!`,
            body: `Pela enorme amizade construída com ${state.agent.name}, ${player.name} deixa ${prevClub?.name ?? 'os gramados'} para ajudar diretamente a empresa (+${formatMoney(weeklyIncomeBonus)}/sem e +${repBoost} Reputação)!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Sociedade / Cargo Executivo: ${player.name}`,
            amount: -signCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      isLegend ? 110 : 55
    ),
    feedback: `🎉 HISTÓRICO! ${player.name} aceitou seu convite, anunciou a aposentadoria e agora trabalha ao seu lado na ${state.agent.agencyName} como ${newStaffMember.role}! (+${repBoost} Rep, +${formatMoney(weeklyIncomeBonus)}/sem!)`,
  };
}
