import {
  Club,
  ClubSponsorDeal,
  ClubSponsorSlot,
  GameState,
  Player,
  PlayerChatSession,
} from './types';
import { clamp, findAnyClub, formatMoney, getAbsoluteWeek, getDivisionLetter, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { computeTicketEconomics } from './v8Systems';
import { getPlayerFriendship } from './v11Systems';
import { getActiveAdvisor, getAdvisorNoiseWarning } from './v12Systems';

export const BET_SPONSOR_CHAT_QUICK_PROMPTS = [
  'Nossa parceria na Bet tá incrível! Conta comigo como amigo dentro e fora de campo!',
  'Tô pensando no seu pós-carreira: quando quiser se aposentar, quero você como sócio e assistente ao meu lado na empresa!',
  'Você é referência mundial! Quero fortalecer nossa amizade cada vez mais.',
  'Se quiser mudar de ares, vem pra minha agência que a gente domina o mercado juntos!',
];

// =========================================================================
// 1. CHAT INTERATIVO LIVRE COM O JOGADOR (DEBATE DE SALÁRIO & CONVERSA LIVRE)
// =========================================================================

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function buildWageDebateChat(
  state: GameState,
  player: Player,
  negotiatedWage: number,
  expectedWage: number,
  compBonus: number,
  clubName: string
): PlayerChatSession {
  const startPersuasion = clamp(
    28 + Math.round(player.loyalty * 0.25) + state.agent.skills.negotiation * 2,
    25,
    58
  );

  return {
    id: uid('chat'),
    playerId: player.id,
    context: 'wage_debate',
    title: `Conversa com ${player.name} sobre o Salário`,
    negotiatedWage,
    expectedWage,
    compBonus,
    persuasion: startPersuasion,
    turnsUsed: 0,
    maxTurns: 4,
    usedTopics: [],
    status: 'active',
    messages: [
      {
        id: uid('msg'),
        sender: 'system',
        text: `Contrato fechado com ${clubName} por ${formatMoney(negotiatedWage)}/mês. Converse abaixo com ${player.name} para explicar a negociação e convencê-lo!`,
      },
      {
        id: uid('msg'),
        sender: 'player',
        text: `Fala ${state.agent.name}, acabei de ver os valores aqui... fechou em ${formatMoney(negotiatedWage)}/mês no ${clubName}, abaixo dos ${formatMoney(expectedWage)}/mês que eu imaginava. Me explica direito o que aconteceu na mesa?`,
      },
    ],
  };
}

export function openCareerChatAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado.' };

  const nowAbs = getAbsoluteWeek(state.season, state.week);
  if (typeof player.lastChatAbsWeek === 'number' && nowAbs - player.lastChatAbsWeek < 3) {
    const left = 3 - (nowAbs - player.lastChatAbsWeek);
    return {
      state,
      feedback: `Você já conversou com ${player.name} recentemente! Aguarde ${left} ${left === 1 ? 'semana' : 'semanas'} para conversar novamente.`,
    };
  }

  const club = findAnyClub(state, player.clubId);

  const openers = [
    `E aí chefe! Que bom falar contigo. Como você tá vendo meu momento aqui no ${club?.name ?? 'mercado'}?`,
    `Fala ${state.agent.name}! Tava mesmo querendo trocar uma ideia sobre meu futebol, meus gols e meus próximos passos.`,
    `Chefe, tô aqui no vestiário! Pode mandar a real: o que você acha que eu preciso focar agora pra subir de nível?`,
  ];

  const session: PlayerChatSession = {
    id: uid('chat'),
    playerId: player.id,
    context: 'career_chat',
    title: `Chat Direto • ${player.name}`,
    persuasion: clamp(45 + Math.round(player.loyalty * 0.2), 40, 70),
    turnsUsed: 0,
    maxTurns: 4,
    usedTopics: [],
    status: 'active',
    messages: [
      {
        id: uid('msg'),
        sender: 'system',
        text: `Chat particular aberto com ${player.name}. Digite livremente ou use uma sugestão para conversar, motivar e alinhar a carreira!`,
      },
      {
        id: uid('msg'),
        sender: 'player',
        text: pick(openers),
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
    feedback: `Chat aberto com ${player.name}.`,
  };
}

export const WAGE_CHAT_QUICK_PROMPTS = [
  'O clube bateu no teto salarial e não aceitava pagar mais agora, mas é sua chance de ser titular e jogar vitrine!',
  'Aceita essa temporada pra arrebentar em campo — na próxima janela vamos dobrar seu salário ou ir pra Europa!',
  'Vou correr atrás de um patrocínio pessoal forte pra compensar a diferença fora de campo.',
  'Confia no meu trabalho, irmão. Pensei no melhor projeto esportivo pra você crescer e chegar na Seleção!',
];

export const CAREER_CHAT_QUICK_PROMPTS = [
  'Você tem bola pra ser o melhor da sua posição! Confio 100% em você, vai pra cima e faz mais gols!',
  'Como estão as coisas em casa com sua família? Qualquer problema pode contar comigo, tô fechado contigo.',
  'Mantém o foco nos treinos essa semana que clubes grandes e da Europa estão te observando de perto!',
  'Vamos buscar novos patrocínios pra sua imagem crescer ainda mais nessa temporada!',
];

export function sendPlayerChatMessageAction(
  state: GameState,
  rawText: string
): GameState {
  const chat = state.activePlayerChat;
  if (!chat || chat.status !== 'active') return state;
  const trimmed = rawText.trim();
  if (!trimmed) return state;

  const player = state.players.find((p) => p.id === chat.playerId);
  if (!player) return state;

  const norm = normalizeText(trimmed);
  const skillBoost = Math.round(
    (state.agent.skills.negotiation + state.agent.skills.influence) * 1.1
  );

  let delta = 0;
  let friendshipDelta = 0;
  let topicTag = 'general';
  let reply = '';
  let sponsorBoost = 0;
  const isBetChat = chat.context === 'bet_sponsor_chat';
  const isBetSponsored = Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(player.id));
  const currFriendship = getPlayerFriendship(player, isBetSponsored);

  // Detect rude / dismissive language
  const rudeWords = ['cala a boca', 'lixo', 'idiota', 'foda', 'tanto faz', 'problema seu', 'sai fora', 'nao ligo', 'reclama menos', 'bosta'];
  const isRude = rudeWords.some((w) => norm.includes(w));

  if (isRude) {
    delta = -24;
    friendshipDelta = -12;
    topicTag = 'rude';
    reply = `Pô ${state.agent.name}, respeito acima de tudo! Eu confio em você e você me responde desse jeito?! Assim fica difícil manter parceria.`;
  } else if (
    isBetChat &&
    ['aposent', 'pendura', 'trabalh', 'empresa', 'assistente', 'socio', 'meu lado', 'pos-carreira', 'diretoria'].some(
      (kw) => norm.includes(kw)
    )
  ) {
    topicTag = 'retire_pitch';
    friendshipDelta = 10;
    delta = 22 + skillBoost;
    reply =
      currFriendship >= 60
        ? `Caramba ${state.agent.name}, confio demais em você (nossa amizade já chegou a ${clamp(currFriendship + 10, 0, 100)}%)! Trabalhar ao seu lado na ${state.agent.agencyName} mexe muito comigo — toque em "Convidar p/ Aposentar & Trabalhar Comigo" aqui embaixo pra fecharmos!`
        : `Convite de peso hein ${state.agent.name}! A ideia de trabalhar na ${state.agent.agencyName} é bem legal, mas ainda precisamos estreitar mais nossa amizade (atual ${clamp(currFriendship + 10, 0, 100)}%). Me manda uns presentes ou chama pra umas resenhas que eu topo conversar sério!`;
  } else {
    // Check rich thematic arguments
    const topics: {
      key: string;
      keywords: string[];
      gain: number;
      replyWage: string;
      replyCareer: string;
      sponsorAdd?: number;
    }[] = [
      {
        key: 'club_cap',
        keywords: ['teto', 'clube nao', 'nao aceit', 'limite', 'unico jeito', 'orcamento', 'dificil', 'apertado', 'maximo', 'recus'],
        gain: 24,
        replyWage: `Entendi... se o clube realmente travou no teto e não tinha margem nenhuma, faz mais sentido. Pelo menos você brigou até o limite lá dentro.`,
        replyCareer: `Verdade chefe, o mercado tá puxado mesmo. O importante é a gente trabalhar com inteligência e aproveitar cada brecha!`,
      },
      {
        key: 'sport_project',
        keywords: ['titular', 'vitrine', 'jogar', 'minutos', 'campo', 'crescer', 'evoluir', 'selecao', 'europa', 'futuro', 'projeto', 'mostrar'],
        gain: 28,
        replyWage: `Pensando pelo lado esportivo você tem razão! Jogando de titular e aparecendo bem, meu passe dispara e logo chegam propostas muito maiores.`,
        replyCareer: `É isso que eu precisava ouvir! Vou entrar mordido nos treinos e nos jogos pra virar referência na minha posição!`,
      },
      {
        key: 'sponsor_promise',
        keywords: ['patrocinio', 'marca', 'publicidade', 'imagem', 'compensar', 'comercial', 'publi', 'contrato fora'],
        gain: 25,
        replyWage: `Opa, aí sim! Se você fechar um patrocínio pessoal bacana pra complementar minha renda mensal, eu topo esse salário tranquilo!`,
        replyCareer: `Fechado! Vamos fortalecer minha imagem fora de campo também — isso ajuda muito na moral e nas finanças!`,
        sponsorAdd: 9_000,
      },
      {
        key: 'future_raise',
        keywords: ['proxima janela', 'dobrar', 'aumentar', 'renovar', 'renovacao', 'bonus', 'meta', 'gols', 'depois', 'prometo', 'valorizar'],
        gain: 24,
        replyWage: `Beleza, vou cobrar essa palavra hein! Vou meter bola na rede essa temporada pra você chegar na próxima janela exigindo o dobro!`,
        replyCareer: `Pode deixar comigo! Se eu mantiver regularidade e fizer gols, na próxima janela a gente arrebenta!`,
      },
      {
        key: 'human_trust',
        keywords: ['familia', 'esposa', 'filho', 'confia', 'irmao', 'parceiro', 'amigo', 'junto', 'calma', 'apoio', 'desculpa', 'entendo', 'respeito'],
        gain: 22,
        replyWage: `Valeu por falar olhando no olho e ser transparente comigo, ${state.agent.name}. Sei que você sempre quer o melhor pra mim e pra minha família.`,
        replyCareer: `Obrigado de verdade por se importar comigo além das quatro linhas, chefe. Tô com a cabeça muito mais leve pra jogar!`,
      },
    ];

    const matched = topics.find((t) => t.keywords.some((kw) => norm.includes(kw)));
    if (matched) {
      topicTag = matched.key;
      const alreadyUsed = chat.usedTopics.includes(matched.key);
      delta = alreadyUsed ? Math.round(matched.gain * 0.45) : matched.gain + skillBoost;
      reply = chat.context === 'wage_debate' ? matched.replyWage : matched.replyCareer;
      if (alreadyUsed) {
        reply = `Você já tinha falado desse ponto, mas entendo o que você quer dizer... ${reply}`;
      }
      sponsorBoost = matched.sponsorAdd ?? 0;
      friendshipDelta = isBetChat ? (alreadyUsed ? 5 : 12) : 5;
    } else {
      // Thoughtful custom free-text message!
      const lenScore = trimmed.length >= 35 ? 24 : trimmed.length >= 16 ? 18 : 11;
      delta = lenScore + Math.round(skillBoost * 0.7);
      friendshipDelta = isBetChat ? 9 : 4;
      topicTag = `free_${chat.turnsUsed}`;
      reply =
        chat.context === 'wage_debate'
          ? `Faz sentido o que você explicou, ${state.agent.name}. Tô digerindo ainda, mas dá pra ver que você tem um plano pensado pra minha carreira.`
          : isBetChat
            ? `Que moral trocar ideia contigo, ${state.agent.name}! Nossa parceria na Bet e nossa amizade só crescem — pode contar comigo!`
            : `Gostei da conversa, chefe! Falar aberto assim me dá muito mais confiança pra entregar resultado em campo!`;
    }
  }

  const nextPersuasion = clamp(chat.persuasion + delta, 0, 100);
  const nextTurns = chat.turnsUsed + 1;
  const nextUsedTopics = Array.from(new Set([...chat.usedTopics, topicTag]));
  const nextFriendship = clamp(currFriendship + friendshipDelta, 0, 100);

  let nextStatus: PlayerChatSession['status'] = 'active';
  let outcomeSummary: string | undefined;
  let updatedPlayers =
    friendshipDelta !== 0
      ? state.players.map((p) => (p.id === player.id ? { ...p, friendship: nextFriendship } : p))
      : state.players;
  let repDelta = 0;

  if (nextPersuasion >= 75 && !isBetChat) {
    nextStatus = 'convinced';
    if (chat.context === 'wage_debate') {
      outcomeSummary = `${player.name} entendeu sua explicação, aceitou o contrato sem ressentimentos e manteve 100% da parceria! (+10 Lealdade, +10 Moral, Motivado 3 sem)`;
      updatedPlayers = updatedPlayers.map((p) =>
        p.id === player.id
          ? {
              ...p,
              loyalty: clamp(p.loyalty + 10, 0, 100),
              morale: clamp(p.morale + 10, 0, 100),
              motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 3),
              monthlySponsor: p.monthlySponsor + sponsorBoost,
            }
          : p
      );
      repDelta = 1;
    } else {
      outcomeSummary = `Ótima conversa com ${player.name}! Ele saiu motivado para crescer e marcar mais gols! (+12 Lealdade, +12 Moral, +8 Forma, Motivado 4 sem)`;
      updatedPlayers = updatedPlayers.map((p) =>
        p.id === player.id
          ? {
              ...p,
              loyalty: clamp(p.loyalty + 12, 0, 100),
              morale: clamp(p.morale + 12, 0, 100),
              form: clamp(p.form + 8, 0, 100),
              motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 4),
              monthlySponsor: p.monthlySponsor + sponsorBoost,
              talkedThisWeek: true,
            }
          : p
      );
    }
  } else if (nextTurns >= chat.maxTurns) {
    if (chat.context === 'wage_debate') {
      if (nextPersuasion >= 52) {
        nextStatus = 'compromised';
        outcomeSummary = `${player.name} ainda ficou um pouco ressabiado, mas aceitou seguir com você pela confiança construída (-6 Lealdade, vínculo preservado!).`;
        updatedPlayers = updatedPlayers.map((p) =>
          p.id === player.id
            ? { ...p, loyalty: clamp(p.loyalty - 6, 15, 100), morale: clamp(p.morale - 4, 20, 100) }
            : p
        );
      } else {
        nextStatus = 'failed';
        outcomeSummary = `A conversa esquentou e ${player.name} não aceitou os argumentos — ele decidiu encerrar o agenciamento com a ${state.agent.agencyName}.`;
        updatedPlayers = updatedPlayers.map((p) =>
          p.id === player.id ? { ...p, isClient: false, loyalty: 30 } : p
        );
        repDelta = -2;
      }
    } else if (isBetChat) {
      nextStatus = 'convinced';
      outcomeSummary = `Resenha fechada com ${player.name}! Amizade atual: ${nextFriendship}% (envie presentes ou clique em "Convidar p/ Aposentar & Trabalhar Comigo"!).`;
      updatedPlayers = updatedPlayers.map((p) =>
        p.id === player.id
          ? { ...p, friendship: clamp(nextFriendship + 4, 0, 100), morale: clamp(p.morale + 6, 0, 100) }
          : p
      );
    } else {
      nextStatus = 'convinced';
      outcomeSummary = `Conversa encerrada em bom clima com ${player.name} (+6 Moral, +6 Lealdade).`;
      updatedPlayers = updatedPlayers.map((p) =>
        p.id === player.id
          ? {
              ...p,
              loyalty: clamp(p.loyalty + 6, 0, 100),
              morale: clamp(p.morale + 6, 0, 100),
              talkedThisWeek: true,
            }
          : p
      );
    }
  }

  const nextMessages = [
    ...chat.messages,
    { id: uid('msg'), sender: 'agent' as const, text: trimmed },
    {
      id: uid('msg'),
      sender: 'player' as const,
      text:
        nextStatus === 'convinced' && chat.context === 'wage_debate'
          ? `${reply} Fechado chefe, você me convenceu — tô 100% fechado contigo e vou dar o sangue em campo!`
          : reply,
      deltaNote: isBetChat
        ? `${friendshipDelta >= 0 ? '+' : ''}${friendshipDelta}% amizade (agora ${nextFriendship}%)`
        : delta >= 0
          ? `+${delta}% convencimento`
          : `${delta}% convencimento`,
    },
  ];

  return addXp(
    {
      ...state,
      agent: {
        ...state.agent,
        reputation: clamp(state.agent.reputation + repDelta, 0, 100),
        clientsLost: state.agent.clientsLost + (nextStatus === 'failed' ? 1 : 0),
      },
      players: updatedPlayers,
      activePlayerChat: {
        ...chat,
        persuasion: nextPersuasion,
        turnsUsed: nextTurns,
        usedTopics: nextUsedTopics,
        messages: nextMessages,
        status: nextStatus,
        outcomeSummary,
      },
    },
    nextStatus === 'convinced' ? 20 : 5
  );
}

export function resolveWageChatWithConcessionAction(
  state: GameState,
  kind: 'cut_comm' | 'pay_bonus'
): GameState {
  const chat = state.activePlayerChat;
  if (!chat || chat.status !== 'active' || chat.context !== 'wage_debate') return state;
  const player = state.players.find((p) => p.id === chat.playerId);
  if (!player) return state;

  if (kind === 'pay_bonus') {
    const bonus = chat.compBonus ?? 25_000;
    if (state.agent.cash < bonus) return state;
    return {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - bonus },
      players: state.players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              loyalty: clamp(p.loyalty + 16, 0, 100),
              morale: clamp(p.morale + 14, 0, 100),
              motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 4),
            }
          : p
      ),
      activePlayerChat: {
        ...chat,
        persuasion: 100,
        status: 'convinced',
        messages: [
          ...chat.messages,
          { id: uid('msg'), sender: 'agent', text: `Vou te pagar um bônus de ${formatMoney(bonus)} do meu próprio caixa para valorizar nossa parceria!` },
          { id: uid('msg'), sender: 'player', text: `Atitude de gigante, ${state.agent.name}! Com um empresário desses eu vou voar em campo!` },
        ],
        outcomeSummary: `Você pagou ${formatMoney(bonus)} de luvas extras. ${player.name} ficou super motivado (+16 Lealdade, +14 Moral)!`,
      },
    };
  }

  return {
    ...state,
    players: state.players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            commissionPct: Math.max(5, p.commissionPct - 2),
            loyalty: clamp(p.loyalty + 10, 0, 100),
            morale: clamp(p.morale + 8, 0, 100),
          }
        : p
    ),
    activePlayerChat: {
      ...chat,
      persuasion: 95,
      status: 'convinced',
      messages: [
        ...chat.messages,
        { id: uid('msg'), sender: 'agent', text: `Para te mostrar que tô do seu lado, vou reduzir em 2% a minha comissão futura sobre seus ganhos.` },
        { id: uid('msg'), sender: 'player', text: `Aí sim chefe, gesto justo! Bora focar 100% no futebol agora.` },
      ],
      outcomeSummary: `Comissão reduzida em -2%. ${player.name} ficou satisfeito e manteve o contrato!`,
    },
  };
}

export function closePlayerChatAction(state: GameState): GameState {
  return { ...state, activePlayerChat: null };
}

// =========================================================================
// 2. INFRAESTRUTURA EXPANDIDA DO CLUBE + TERRENO & CONSTRUÇÃO DE NOVO ESTÁDIO
// =========================================================================

export function getExtraFacilityUpgradeCost(level: number): number {
  const costs: Record<number, number> = {
    1: 420_000,
    2: 1_050_000,
    3: 2_400_000,
    4: 5_200_000,
  };
  return costs[level] ?? 0;
}

export function upgradeClubExtraFacilityAction(
  state: GameState,
  facility: 'parking' | 'medical' | 'store'
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId;
  if (!clubId) return { state, feedback: 'Você precisa ser dono de um clube.' };
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };

  const curr =
    facility === 'parking'
      ? club.parkingLevel ?? 1
      : facility === 'medical'
        ? club.medicalLevel ?? 1
        : club.storeLevel ?? 1;

  if (curr >= 5) return { state, feedback: 'Esta estrutura já está no nível máximo (Nv.5)!' };
  const cost = getExtraFacilityUpgradeCost(curr);
  if (club.cash < cost) {
    return { state, feedback: `Caixa do ${club.name} insuficiente (${formatMoney(cost)} necessários).` };
  }

  const labels = {
    parking: 'Estacionamento & Acesso VIP',
    medical: 'Depto. Médico & Fisiologia',
    store: 'Loja Oficial & Museu',
  };
  const weeklyIncomeAdd = facility === 'store' ? 16_000 : facility === 'parking' ? 12_000 : 0;

  return {
    state: addXp(
      {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? {
                ...c,
                cash: c.cash - cost,
                valuation: c.valuation + Math.round(cost * 0.8),
                weeklyPromoIncome: (c.weeklyPromoIncome ?? 0) + weeklyIncomeAdd,
                fanSatisfaction: clamp(c.fanSatisfaction + 4, 0, 100),
                parkingLevel: facility === 'parking' ? curr + 1 : c.parkingLevel ?? 1,
                medicalLevel: facility === 'medical' ? curr + 1 : c.medicalLevel ?? 1,
                storeLevel: facility === 'store' ? curr + 1 : c.storeLevel ?? 1,
              }
            : c
        ),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Obra: ${labels[facility]} Nv.${curr + 1} (${club.shortName})`,
            amount: -cost,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      25
    ),
    feedback: `${labels[facility]} do ${club.name} evoluído para Nv.${curr + 1}!${
      weeklyIncomeAdd > 0 ? ` (+${formatMoney(weeklyIncomeAdd)}/sem fixos)` : ' (Menos lesões e recuperação mais rápida!)'
    }`,
  };
}

export const STADIUM_LAND_TIERS = [
  {
    id: 'land_62k',
    tierName: 'Terreno Arena Moderna (62.000 lugares)',
    targetCapacity: 62_000,
    landCost: 4_500_000,
    buildCost: 9_800_000,
    buildWeeks: 14,
  },
  {
    id: 'land_92k',
    tierName: 'Mega Terreno Metropolitano (92.000 lugares)',
    targetCapacity: 92_000,
    landCost: 9_600_000,
    buildCost: 21_000_000,
    buildWeeks: 18,
  },
  {
    id: 'land_115k',
    tierName: 'Complexo Arena Padrão Copa (115.000 lugares)',
    targetCapacity: 115_000,
    landCost: 17_500_000,
    buildCost: 38_000_000,
    buildWeeks: 22,
  },
];

export function buyStadiumLandAction(
  state: GameState,
  tierIdx: number,
  arenaNameInput?: string
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId;
  if (!clubId) return { state, feedback: 'Compre um clube primeiro.' };
  const club = state.clubs.find((c) => c.id === clubId);
  const tier = STADIUM_LAND_TIERS[tierIdx];
  if (!club || !tier) return { state, feedback: 'Terreno inválido.' };
  if (club.newStadiumProject && club.newStadiumProject.stage !== 'completed') {
    return { state, feedback: 'Já existe um terreno/obra de Nova Arena em andamento neste clube!' };
  }
  if (club.cash < tier.landCost) {
    return { state, feedback: `O clube precisa de ${formatMoney(tier.landCost)} em caixa para comprar o terreno.` };
  }

  const arenaName = arenaNameInput?.trim() || `Arena ${club.name}`;
  return {
    state: addXp(
      {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? {
                ...c,
                cash: c.cash - tier.landCost,
                valuation: c.valuation + Math.round(tier.landCost * 0.9),
                fanSatisfaction: clamp(c.fanSatisfaction + 8, 0, 100),
                newStadiumProject: {
                  tierName: tier.tierName,
                  arenaName,
                  targetCapacity: tier.targetCapacity,
                  landCost: tier.landCost,
                  buildCost: tier.buildCost,
                  stage: 'land_bought',
                  weeksRemaining: tier.buildWeeks,
                  totalBuildWeeks: tier.buildWeeks,
                },
              }
            : c
        ),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `${club.name} compra terreno para construir a "${arenaName}" (${tier.targetCapacity.toLocaleString('pt-BR')} lugares)!`,
            body: `A torcida vibra com o anúncio do terreno próprio! Próximo passo: iniciar a obra da nova arena.`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Terreno Nova Arena (${club.shortName})`,
            amount: -tier.landCost,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      45
    ),
    feedback: `Terreno da "${arenaName}" comprado! Agora clique em "Iniciar Construção" quando tiver ${formatMoney(tier.buildCost)} no caixa do clube!`,
  };
}

export function startNewStadiumConstructionAction(
  state: GameState
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId;
  if (!clubId) return { state, feedback: 'Nenhum clube selecionado.' };
  const club = state.clubs.find((c) => c.id === clubId);
  const proj = club?.newStadiumProject;
  if (!club || !proj || proj.stage !== 'land_bought') {
    return { state, feedback: 'Compre o terreno da nova arena primeiro!' };
  }
  if (club.cash < proj.buildCost) {
    return {
      state,
      feedback: `Caixa do ${club.name} insuficiente para iniciar a obra (${formatMoney(proj.buildCost)} necessários).`,
    };
  }

  return {
    state: addXp(
      {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? {
                ...c,
                cash: c.cash - proj.buildCost,
                fanSatisfaction: clamp(c.fanSatisfaction + 10, 0, 100),
                newStadiumProject: { ...proj, stage: 'building' },
              }
            : c
        ),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            highlight: true,
            headline: `OBRAS INICIADAS! ${proj.arenaName} do ${club.name} fica pronta em ${proj.totalBuildWeeks} semanas!`,
            body: `Com investimento de ${formatMoney(proj.buildCost)}, a arena para ${proj.targetCapacity.toLocaleString('pt-BR')} torcedores será um marco no futebol brasileiro!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Construção ${proj.arenaName}`,
            amount: -proj.buildCost,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      60
    ),
    feedback: `Construção da ${proj.arenaName} iniciada! Fica pronta em ${proj.totalBuildWeeks} semanas!`,
  };
}

// =========================================================================
// 3. PATROCINADORES DO CLUBE (DONO OU PRESIDENTE ESCOLHE PARA RENTABILIDADE!)
// =========================================================================

const CLUB_SPONSOR_BRANDS: Record<ClubSponsorSlot, string[]> = {
  master: ['Banco Horizonte', 'SuperBet Brasil', 'Energia Nacional', 'FlyBrasil Linhas Aéreas', 'TechPay Global', 'Crefisa Prime'],
  kit: ['Nike Brasil', 'Adidas Sports', 'Puma Pro', 'Umbro Classic', 'New Balance FC', 'Kappa Italia'],
  sleeve: ['Zé Delivery Express', 'AutoSeguros BR', 'MegaFibra Internet', 'Construtora Atlas', 'Mercado Fácil'],
  naming: ['Arena NeoQuímica', 'Arena Allianz Prime', 'Arena MorumBIS Plus', 'Arena Itaú Park', 'Arena Mercado Livre'],
};

export const SPONSOR_SLOT_LABELS: Record<ClubSponsorSlot, string> = {
  master: 'Patrocínio Máster (Peito)',
  kit: 'Material Esportivo (Uniforme)',
  sleeve: 'Mangas & Calção',
  naming: 'Naming Rights do Estádio',
};

export function generateClubSponsorOffersForClub(club: Club): ClubSponsorDeal[] {
  const divMult = club.division === 1 ? 1.7 : club.division === 2 ? 1.0 : club.division === 3 ? 0.58 : 0.36;
  const presRatingMult = club.president
    ? 0.82 + (club.president.rating / 100) * 0.45 + (club.president.style === 'Comercial' ? 0.16 : 0)
    : 1.0;

  const slots: { slot: ClubSponsorSlot; baseWeekly: number; baseUpfront: number }[] = [
    { slot: 'master', baseWeekly: 58_000, baseUpfront: 280_000 },
    { slot: 'kit', baseWeekly: 36_000, baseUpfront: 190_000 },
    { slot: 'sleeve', baseWeekly: 24_000, baseUpfront: 110_000 },
    { slot: 'naming', baseWeekly: 48_000, baseUpfront: 320_000 },
  ];

  const offers: ClubSponsorDeal[] = [];
  for (const s of slots) {
    // 2 proposals per slot so owner can compare higher weekly vs higher upfront!
    const brands = [...CLUB_SPONSOR_BRANDS[s.slot]].sort(() => Math.random() - 0.5).slice(0, 2);
    brands.forEach((brand, idx) => {
      const variance = idx === 0 ? 1.12 : 0.94;
      const weekly = Math.max(
        6_000,
        Math.round((s.baseWeekly * divMult * presRatingMult * variance * (0.9 + Math.random() * 0.22)) / 1_000) * 1_000
      );
      const upfront = Math.max(
        25_000,
        Math.round((s.baseUpfront * divMult * presRatingMult * (idx === 1 ? 1.25 : 0.85)) / 5_000) * 5_000
      );
      offers.push({
        id: uid('csp'),
        slot: s.slot,
        brand,
        weeklyIncome: weekly,
        upfrontBonus: upfront,
        seasonsRemaining: randInt(2, 3),
        chosenBy: 'owner',
      });
    });
  }
  return offers;
}

export function signClubSponsorDealAction(
  state: GameState,
  offerOrId: ClubSponsorDeal | string
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId;
  if (!clubId) return { state, feedback: 'Nenhum clube selecionado.' };
  const club = state.clubs.find((c) => c.id === clubId);
  const offer =
    typeof offerOrId === 'string'
      ? (state.clubSponsorOffers ?? []).find((o) => o.id === offerOrId)
      : offerOrId;
  if (!club || !offer) return { state, feedback: 'Proposta de patrocínio indisponível.' };

  const prevDeals = (club.sponsorDeals ?? []).filter((d) => d.slot !== offer.slot);
  const nextDeals: ClubSponsorDeal[] = [...prevDeals, { ...offer, chosenBy: 'owner' }];

  return {
    state: addXp(
      {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? {
                ...c,
                cash: c.cash + offer.upfrontBonus,
                sponsorDeals: nextDeals,
              }
            : c
        ),
        clubSponsorOffers: (state.clubSponsorOffers ?? []).filter((o) => o.id !== offer.id),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline: `${club.name} assina ${SPONSOR_SLOT_LABELS[offer.slot]} com ${offer.brand}!`,
            body: `O acordo rende luvas de ${formatMoney(offer.upfrontBonus)} + ${formatMoney(offer.weeklyIncome)}/sem nos cofres do clube!`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Luvas Patrocínio ${offer.brand} (${club.shortName})`,
            amount: offer.upfrontBonus,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      20
    ),
    feedback: `${offer.brand} fechado no ${club.shortName}! +${formatMoney(offer.upfrontBonus)} à vista e +${formatMoney(offer.weeklyIncome)}/sem!`,
  };
}

export function pickInauguralPresidentSponsor(
  club: Club,
  pres: { rating: number; style: string }
): ClubSponsorDeal | null {
  const slots: ClubSponsorSlot[] = ['master', 'kit', 'sleeve', 'naming'];
  const existingSlots = new Set((club.sponsorDeals ?? []).map((d) => d.slot));
  const firstOpen = slots.find((s) => !existingSlots.has(s));
  if (!firstOpen) return null;
  const offers = generateClubSponsorOffersForClub(club).filter((o) => o.slot === firstOpen);
  if (offers.length === 0) return null;
  const chosen =
    pres.rating >= 76 || pres.style === 'Comercial'
      ? [...offers].sort((a, b) => b.weeklyIncome - a.weeklyIncome)[0]
      : pick(offers);
  const extraMult = pres.style === 'Comercial' ? 1.15 : pres.rating < 68 ? 0.85 : 1.0;
  return {
    ...chosen,
    weeklyIncome: Math.round((chosen.weeklyIncome * extraMult) / 1_000) * 1_000,
    upfrontBonus: Math.round((chosen.upfrontBonus * extraMult) / 5_000) * 5_000,
    chosenBy: 'president',
  };
}

export function delegateSponsorsToPresidentAction(
  state: GameState
): { state: GameState; feedback: string } {
  const clubId = state.ownedClubId;
  if (!clubId) return { state, feedback: 'Nenhum clube selecionado.' };
  const club = state.clubs.find((c) => c.id === clubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };
  if (!club.president) {
    return {
      state,
      feedback: 'Contrate um Presidente Executivo primeiro na aba Presidente para delegar os patrocínios!',
    };
  }

  const offers = generateClubSponsorOffersForClub(club);
  const slots: ClubSponsorSlot[] = ['master', 'kit', 'sleeve', 'naming'];
  const existingSlots = new Set((club.sponsorDeals ?? []).map((d) => d.slot));
  const newDeals: ClubSponsorDeal[] = [...(club.sponsorDeals ?? [])];
  let totalUpfront = 0;
  let totalWeekly = 0;
  let signedCount = 0;

  // Smart/high-rated president picks the BEST offer; weaker president picks randomly!
  const pres = club.president;
  for (const slot of slots) {
    if (existingSlots.has(slot)) continue;
    const slotOffers = offers.filter((o) => o.slot === slot);
    if (slotOffers.length === 0) continue;
    const chosen =
      pres.rating >= 76 || pres.style === 'Comercial'
        ? [...slotOffers].sort((a, b) => b.weeklyIncome - a.weeklyIncome)[0]
        : pick(slotOffers);

    // Commercial presidents negotiate an extra +15% bonus!
    const extraMult = pres.style === 'Comercial' ? 1.15 : pres.rating < 68 ? 0.85 : 1.0;
    const finalDeal: ClubSponsorDeal = {
      ...chosen,
      weeklyIncome: Math.round((chosen.weeklyIncome * extraMult) / 1_000) * 1_000,
      upfrontBonus: Math.round((chosen.upfrontBonus * extraMult) / 5_000) * 5_000,
      chosenBy: 'president',
    };
    newDeals.push(finalDeal);
    totalUpfront += finalDeal.upfrontBonus;
    totalWeekly += finalDeal.weeklyIncome;
    signedCount++;
  }

  if (signedCount === 0) {
    return { state, feedback: `Todos os 4 espaços comerciais do ${club.name} já estão preenchidos!` };
  }

  return {
    state: addXp(
      {
        ...state,
        clubs: state.clubs.map((c) =>
          c.id === club.id
            ? { ...c, cash: c.cash + totalUpfront, sponsorDeals: newDeals }
            : c
        ),
        clubSponsorOffers: generateClubSponsorOffersForClub(club),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube' as const,
            headline: `Presidente ${pres.name} fecha ${signedCount} patrocínio(s) para o ${club.name}!`,
            body: `O pacote comercial trouxe ${formatMoney(totalUpfront)} em luvas e +${formatMoney(totalWeekly)}/sem aos cofres do clube.`,
          },
          ...state.news,
        ].slice(0, 50),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Pacote Patrocínios Pres. ${pres.name} (${club.shortName})`,
            amount: totalUpfront,
            scope: 'club' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      25
    ),
    feedback: `Presidente ${pres.name} fechou ${signedCount} patrocínio(s): +${formatMoney(totalUpfront)} à vista e +${formatMoney(totalWeekly)}/sem!`,
  };
}

// =========================================================================
// 4. ASSESSOR EXECUTIVO / AJUDANTE PESSOAL (RELATÓRIOS & CONSELHOS REAIS!)
// =========================================================================

export interface AdvisorNote {
  id: string;
  severity: 'urgent' | 'tip' | 'opportunity';
  title: string;
  body: string;
  targetTab: 'home' | 'clients' | 'market' | 'club' | 'agency';
}

export function generateAdvisorBriefing(state: GameState): AdvisorNote[] {
  const notes: AdvisorNote[] = [];
  const advisor = getActiveAdvisor(state);

  const noiseTip = getAdvisorNoiseWarning(advisor);
  if (noiseTip) {
    notes.push({
      id: `adv_noise_${advisor.id}`,
      severity: 'tip',
      title: `Palpite de ${advisor.name} (Precisão ${Math.round(advisor.accuracy * 100)}%)`,
      body: noiseTip,
      targetTab: 'home',
    });
  }

  // 1. Audit EVERY owned club: cashflow, president quality, ticket price, empty sponsor slots, stadium!
  const ownedClubs = state.clubs.filter((c) => (state.ownedClubIds ?? []).includes(c.id));
  for (const club of ownedClubs) {
    const squad = state.players.filter((p) => p.clubId === club.id);
    const presWage = club.president ? Math.round(club.president.monthlyWage / 4) : 0;
    const weeklyExpenses = Math.round(
      squad.reduce((s, p) => s + p.monthlyWage / 4, 0) + club.coach.monthlyWage / 4 + presWage
    );
    const dealsWeekly = (club.sponsorDeals ?? []).reduce((s, d) => s + d.weeklyIncome, 0);
    const eco = computeTicketEconomics(club);
    const presMult = 1 + (club.president?.commercialBonus ?? 0);
    const estIncome =
      Math.round((club.weeklySponsor + (club.weeklyPromoIncome ?? 0) + dealsWeekly) * presMult) +
      Math.round(eco.matchdayRevenue * 0.55);
    const net = estIncome - weeklyExpenses;

    if (net < 0) {
      notes.push({
        id: `adv_club_loss_${club.id}`,
        severity: 'urgent',
        title: `Alerta Financeiro no ${club.name}`,
        body: club.president
          ? `Chefe, o ${club.name} está arrecadando ${formatMoney(estIncome)}/sem contra ${formatMoney(weeklyExpenses)}/sem de folha (déficit de ${formatMoney(net)}/sem). O presidente ${club.president.name} (Nv.${club.president.rating}, ${club.president.style}) não está gerando retorno suficiente — eu aconselharia trocá-lo por um perfil Comercial ou assinar novos patrocinadores!`
          : `Chefe, o ${club.name} está fechando no vermelho (${formatMoney(net)}/sem). Recomendo contratar um Presidente Comercial, fechar os 4 espaços de patrocínio ou ajustar o preço do ingresso!`,
        targetTab: 'club',
      });
    } else if (club.president && club.president.rating < 70 && club.division <= 2) {
      notes.push({
        id: `adv_weak_pres_${club.id}`,
        severity: 'tip',
        title: `Avaliação do Presidente do ${club.name}`,
        body: `O ${club.name} arrecada ${formatMoney(estIncome)}/sem, mas o presidente ${club.president.name} (Nv.${club.president.rating}) está abaixo do porte da Série ${getDivisionLetter(club.division)}. Trocar por um executivo Nv.80+ pode multiplicar a receita!`,
        targetTab: 'club',
      });
    } else {
      notes.push({
        id: `adv_club_ok_${club.id}`,
        severity: 'opportunity',
        title: `Balanço Positivo: ${club.name}`,
        body: `O ${club.name} está saudável arrecadando ~${formatMoney(estIncome)}/sem (saldo líquido +${formatMoney(net)}/sem, ocupação de estádio ${eco.occupancyPct}%).`,
        targetTab: 'club',
      });
    }

    if ((club.sponsorDeals?.length ?? 0) < 4) {
      notes.push({
        id: `adv_spon_${club.id}`,
        severity: 'tip',
        title: `Patrocinadores vagos no ${club.name}`,
        body: `O ${club.name} tem ${4 - (club.sponsorDeals?.length ?? 0)} espaço(s) comercial(is) vazio(s) na camisa/estádio. Escolha os patrocinadores ou delegue ao presidente na aba Patrocínios!`,
        targetTab: 'club',
      });
    }

    if (eco.occupancyPct < 52) {
      notes.push({
        id: `adv_tkt_${club.id}`,
        severity: 'urgent',
        title: `Estádio vazio no ${club.name} (${eco.occupancyPct}%)`,
        body: `O ingresso de R$ ${eco.price} está afastando a torcida! Reduzir para perto de R$ ${eco.idealPrice} vai lotar a arquibancada e subir a satisfação.`,
        targetTab: 'club',
      });
    }
  }

  // 2. Side businesses at risk
  const riskyBiz = (state.sideBusinesses ?? []).find((b) => b.attention < 40 || b.health < 45);
  if (riskyBiz) {
    notes.push({
      id: `adv_biz_${riskyBiz.id}`,
      severity: 'urgent',
      title: `Empresa ${riskyBiz.name} em risco!`,
      body: `A atenção da ${riskyBiz.name} caiu para ${riskyBiz.attention}% (Saúde ${riskyBiz.health}%). Dê atenção esta semana em Império → Empresas para evitar falência!`,
      targetTab: 'agency',
    });
  }

  // 3. Hot client / low loyalty client advice
  const clients = state.players.filter((p) => p.isClient && !p.retired);
  const unhappy = clients.find((c) => c.loyalty < 45 || c.morale < 50);
  if (unhappy) {
    notes.push({
      id: `adv_ply_${unhappy.id}`,
      severity: 'urgent',
      title: `Converse com ${unhappy.name}`,
      body: `${unhappy.name} está com moral/lealdade baixa (${unhappy.loyalty}%). Abra o Chat Direto na aba Atletas para motivá-lo antes que ele peça rescisão!`,
      targetTab: 'clients',
    });
  } else {
    const hotStar = [...clients].sort((a, b) => b.seasonStats.goals - a.seasonStats.goals)[0];
    if (hotStar && hotStar.seasonStats.goals >= 4) {
      notes.push({
        id: `adv_hot_${hotStar.id}`,
        severity: 'opportunity',
        title: `Craque em alta: ${hotStar.name}`,
        body: `${hotStar.name} soma ${hotStar.seasonStats.goals} gols na temporada (valor ${formatMoney(hotStar.marketValue)}). Excelente momento para negociar aumento ou esperar proposta europeia!`,
        targetTab: 'clients',
      });
    }
  }

  // 4. General starter tip if list is short
  if (notes.length < 2) {
    notes.push({
      id: 'adv_general_rep',
      severity: 'tip',
      title: 'Estratégia da Semana',
      body:
        state.agent.reputation < 48
          ? `Sua reputação está em ${state.agent.reputation}. Foque em entrevistas estratégicas, conversas no chat com seus atletas e garimpe promessas jovens para destravar craques maiores!`
          : `Sua reputação (${state.agent.reputation}) já abre portas grandes! Considere diversificar em Empresas Paralelas ou propor compra de um clube na Bolsa.`,
      targetTab: 'market',
    });
  }

  return notes.slice(0, 4);
}
