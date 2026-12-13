import {
  ActiveEvent,
  AgentChild,
  ChildAmbition,
  ChildChatSession,
  ChildPersonality,
  GameState,
} from './types';
import { clamp, formatMoney, uid } from './format';
import { pick } from './worldGen';
import { addXp } from './negotiation';

export const CHILD_AMBITION_META: Record<
  ChildAmbition,
  { label: string; dreamText: string; emoji: string }
> = {
  herdeiro: {
    label: 'Futuro CEO da Agência',
    dreamText: 'seguir seus passos no comando da agência esportiva',
    emoji: '💼',
  },
  jogador: {
    label: 'Sonha ser Jogador(a)',
    dreamText: 'tentar carreira nos gramados em vez de ficar no escritório',
    emoji: '⚽',
  },
  musica_arte: {
    label: 'Música & Produção Artística',
    dreamText: 'abrir uma produtora musical e viver de arte',
    emoji: '🎵',
  },
  tecnologia: {
    label: 'Tecnologia & Startups',
    dreamText: 'criar uma startup de tecnologia e dados',
    emoji: '💻',
  },
  medicina: {
    label: 'Medicina & Saúde',
    dreamText: 'cursar medicina e construir carreira própria',
    emoji: '🩺',
  },
  indeciso: {
    label: 'Ainda Descobrindo',
    dreamText: 'descobrir qual caminho realmente faz sentido para a vida',
    emoji: '🧭',
  },
};

export function createInitialChildTraits(existingChildrenCount: number): {
  ambition: ChildAmbition;
  personality: ChildPersonality;
  wantsToInherit: boolean;
  bond: number;
} {
  const ambitions: ChildAmbition[] = [
    'herdeiro',
    'tecnologia',
    'musica_arte',
    'jogador',
    'medicina',
    'indeciso',
  ];
  const personalities: ChildPersonality[] = [
    'ambicioso',
    'sonhador',
    'estudioso',
    'carismatico',
    'rebelde',
  ];
  // Guarantee varied ambitions across siblings (e.g., if you have 2 or 3 kids, at least one resists inheriting!)
  const ambition =
    existingChildrenCount === 0
      ? Math.random() < 0.5
        ? 'herdeiro'
        : pick(['tecnologia', 'jogador', 'indeciso'] as ChildAmbition[])
      : pick(ambitions.filter((a) => a !== 'herdeiro' || Math.random() < 0.28));
  const personality = pick(personalities);
  const wantsToInherit = ambition === 'herdeiro' && personality !== 'rebelde';
  return { ambition, personality, wantsToInherit, bond: 76 };
}

// =========================================================================
// 1. CHAT INTERATIVO PROFUNDO COM FILHOS (CONVERSA LIVRE + SUCESSÃO!)
// =========================================================================

export function openChildChatAction(
  state: GameState,
  childId: string
): { state: GameState; feedback: string } {
  const child = (state.agent.children ?? []).find((c) => c.id === childId);
  if (!child) return { state, feedback: 'Filho(a) não encontrado(a).' };
  if (child.status === 'falecido') {
    return { state, feedback: 'Não é possível conversar.' };
  }
  if (child.age < 5) {
    return {
      state,
      feedback: `${child.name} ainda tem apenas ${child.age} ano(s). A partir dos 5 anos vocês já podem ter conversas sérias!`,
    };
  }

  const ambition: ChildAmbition = child.ambition ?? 'indeciso';
  const wantsToInherit = child.wantsToInherit ?? ambition === 'herdeiro';
  const bond = child.bond ?? child.attention ?? 68;
  const meta = CHILD_AMBITION_META[ambition];

  const opening = !wantsToInherit
    ? `"Oi! Que bom que você separou um tempo pra gente conversar de verdade. Olha, eu sei que você construiu a ${state.agent.agencyName} com muito suor, mas preciso ser sincero(a): eu não sei se quero assumir a empresa. Meu sonho mesmo é ${meta.dreamText}..."`
    : `"Oi! Estava esperando a gente conversar! Tenho acompanhado seus negócios na ${state.agent.agencyName} e quero aprender mais sobre como liderar a empresa no futuro — o que você quer conversar hoje?"`;

  const session: ChildChatSession = {
    id: uid('cchat'),
    childId: child.id,
    childName: child.name,
    childAge: child.age,
    ambition,
    wantsToInherit,
    bond,
    persuasionToInherit: wantsToInherit ? 82 : clamp(Math.round(bond * 0.48 + (child.upbringing ?? 60) * 0.2), 18, 58),
    turnsUsed: 0,
    maxTurns: 5,
    status: 'active',
    messages: [
      {
        id: uid('ccm'),
        sender: 'system',
        text: `🏠 Conversa em Família com ${child.name} (${child.age} anos) • Vocação: ${meta.emoji} ${meta.label} • ${
          wantsToInherit ? '✅ Quer assumir a empresa' : '⚠️ Ainda NÃO quer assumir a empresa'
        }`,
      },
      {
        id: uid('ccm'),
        sender: 'child',
        emotion: wantsToInherit ? 'Empolgado(a)' : 'Sincero(a)',
        text: opening,
      },
    ],
  };

  return {
    state: {
      ...state,
      activeChildChat: session,
    },
    feedback: `💬 Conversa aberta com ${child.name}!`,
  };
}

export function sendChildChatMessageAction(state: GameState, rawText: string): GameState {
  const session = state.activeChildChat;
  if (!session || session.status !== 'active') return state;
  const child = (state.agent.children ?? []).find((c) => c.id === session.childId);
  if (!child) return { ...state, activeChildChat: null };

  const text = rawText.trim();
  if (!text) return state;
  const low = text.toLowerCase();

  const mentionsForce = /(obrigad|tem que|mando|sem discuss|larga isso|besteira|eu pago|obedece|vai assumir sim|deixa de)/.test(low);
  const mentionsVision = /(empresa|ag[eê]ncia|legado|s[oó]ci|moderniz|seu jeito|lider|juntos|tecnologia|gest[aã]o|herdeir|comandar|ensinar|futuro)/.test(low);
  const mentionsSupport = /(apoio|orgulho|te amo|feliz|sonho|respeito|liberdade|caminho pr[oó]prio|sempre vou estar|escolher)/.test(low);
  const mentionsAdvice = /(estudo|foco|conselho|responsabilidade|equil[ií]brio|experi[eê]ncia|aprender|calma|tempo)/.test(low);

  let bondDelta = 0;
  let persuasionDelta = 0;
  let upbringingDelta = 0;
  let emotion = 'Pensativo(a)';
  let reply = '';
  let deltaNote = '';
  let nextStatus: ChildChatSession['status'] = 'active';
  let nextWantsToInherit = session.wantsToInherit;
  let outcomeSummary: string | undefined;

  if (mentionsForce) {
    bondDelta = -16;
    persuasionDelta = -22;
    upbringingDelta = -5;
    emotion = 'Magoado(a)';
    nextWantsToInherit = false;
    reply = `"Você nunca me escuta! A empresa é o SEU sonho, não uma prisão pra mim! Quanto mais você tentar me obrigar, menos eu quero chegar perto desse escritório!"`;
    deltaNote = '-16 Vínculo • Resistiu à sucessão!';
    if (session.bond - 16 <= 35 || session.turnsUsed + 1 >= session.maxTurns) {
      nextStatus = 'strained';
      outcomeSummary = `A cobrança autoritária afastou ${child.name}. Você precisará reconstruir o vínculo com paciência.`;
    }
  } else if (mentionsSupport && !mentionsVision) {
    bondDelta = 15;
    upbringingDelta = 8;
    persuasionDelta = 12; // Respect paradoxically opens their heart too!
    emotion = 'Emocionado(a)';
    reply = `"Sério mesmo?! Eu tinha medo de você ficar decepcionado(a) comigo... Saber que você respeita meu sonho significa o mundo pra mim! Mesmo seguindo meu caminho, sempre vou torcer e ajudar quando precisar!"`;
    deltaNote = '+15 Vínculo • +8 Criação • Confiança máxima!';
    if (session.turnsUsed >= 1 && !session.wantsToInherit) {
      nextStatus = 'supported_dream';
      outcomeSummary = `Você apoiou o sonho de ${child.name}! O vínculo familiar disparou (+15) e ele(a) cresceu com segurança.`;
    }
  } else if (mentionsVision) {
    const gentleTouch = mentionsSupport || mentionsAdvice;
    bondDelta = gentleTouch ? 11 : 5;
    upbringingDelta = 7;
    persuasionDelta = gentleTouch ? 26 : 16;
    const nextPersuasion = clamp(session.persuasionToInherit + persuasionDelta, 0, 100);
    if (!session.wantsToInherit && nextPersuasion >= 72) {
      emotion = 'Inspirado(a)';
      nextWantsToInherit = true;
      nextStatus = 'convinced_heir';
      reply = `"Sabe que falando desse jeito faz muito sentido?! Se eu puder modernizar a ${state.agent.agencyName} com a minha visão e aprendermos juntos sem pressão... EU TOPO! Quero me preparar para assumir a empresa no futuro!"`;
      deltaNote = '🎉 CONVENCIDO(A)! Agora aceita ser seu herdeiro na empresa!';
      outcomeSummary = `${child.name} mudou de ideia e decidiu se preparar para assumir a ${state.agent.agencyName} no futuro!`;
    } else {
      emotion = 'Curioso(a)';
      reply = `"Hmm... nunca tinha pensado em unir minhas ideias com o que a ${state.agent.agencyName} faz no futebol. Mas ainda tenho receio de perder minha liberdade — me conta mais sobre como a gente trabalharia juntos?"`;
      deltaNote = `+${persuasionDelta} Abertura p/ Sucessão • +${bondDelta} Vínculo`;
    }
  } else if (mentionsAdvice) {
    bondDelta = 9;
    upbringingDelta = 10;
    persuasionDelta = 11;
    emotion = 'Atento(a)';
    reply = `"Obrigado pelo conselho! Às vezes eu fico perdido(a) com tanta cobrança por carregar seu sobrenome, mas conversar assim me ajuda a manter os pés no chão."`;
    deltaNote = '+9 Vínculo • +10 Criação';
  } else {
    bondDelta = 7;
    upbringingDelta = 4;
    persuasionDelta = 6;
    emotion = 'Sorridente';
    reply = `"Gostei muito de conversar com você hoje! Faz diferença quando você larga o celular das negociações um pouco pra me ouvir de verdade."`;
    deltaNote = '+7 Vínculo • +4 Criação';
  }

  const nextTurns = session.turnsUsed + 1;
  const nextBond = clamp(session.bond + bondDelta, 5, 100);
  const nextPersuasion = clamp(session.persuasionToInherit + persuasionDelta, 0, 100);

  if (nextStatus === 'active' && nextTurns >= session.maxTurns) {
    nextStatus = 'closed';
    outcomeSummary = `Boa conversa em família com ${child.name} (Vínculo: ${nextBond}%).`;
  }

  const updatedChildren: AgentChild[] = (state.agent.children ?? []).map((c) => {
    if (c.id !== child.id) return c;
    return {
      ...c,
      bond: nextBond,
      attention: clamp((c.attention ?? 68) + Math.max(4, bondDelta), 5, 100),
      upbringing: clamp((c.upbringing ?? 60) + upbringingDelta, 5, 100),
      wantsToInherit: nextWantsToInherit,
      ambition: nextStatus === 'convinced_heir' ? 'herdeiro' : c.ambition,
      helpsAgency: nextStatus === 'convinced_heir' && c.age >= 15 ? true : c.helpsAgency,
      talkedThisWeek: true,
    };
  });

  return addXp(
    {
      ...state,
      agent: {
        ...state.agent,
        children: updatedChildren,
      },
      activeChildChat: {
        ...session,
        bond: nextBond,
        wantsToInherit: nextWantsToInherit,
        persuasionToInherit: nextPersuasion,
        turnsUsed: nextTurns,
        status: nextStatus,
        outcomeSummary,
        messages: [
          ...session.messages,
          { id: uid('ccm'), sender: 'parent', text },
          { id: uid('ccm'), sender: 'child', emotion, text: reply, deltaNote },
        ],
      },
    },
    nextStatus === 'convinced_heir' ? 35 : 10
  );
}

export function closeChildChatAction(state: GameState): GameState {
  return { ...state, activeChildChat: null };
}

// =========================================================================
// 2. EVENTOS ALEATÓRIOS PROFUNDOS SOBRE OS FILHOS (ZERO REPETIÇÃO!)
// =========================================================================

export function maybeBuildChildImmersionEvent(state: GameState): ActiveEvent | null {
  const living = (state.agent.children ?? []).filter(
    (c) => c.status !== 'falecido' && c.age >= 8
  );
  if (living.length === 0) return null;

  const blocked = new Set([
    ...(state.usedEventTemplatesThisSeason ?? []),
    ...(state.recentEventHistory ?? []),
  ]);

  const pool: (() => ActiveEvent)[] = [];

  // 1. Child refuses to inherit the company!
  const reluctant = living.find((c) => c.age >= 12 && !(c.wantsToInherit ?? false));
  if (reluctant && !blocked.has('child_refuses_succession')) {
    const meta = CHILD_AMBITION_META[reluctant.ambition ?? 'tecnologia'];
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'child_refuses_succession',
      category: 'vida',
      title: `🏠 ${reluctant.name} Não Quer Assumir a Empresa!`,
      speaker: reluctant.name,
      speakerRole: `Seu(Sua) Filho(a) • ${reluctant.age} anos`,
      extraName: reluctant.id,
      description: `No jantar em família, ${reluctant.name} respirou fundo e abriu o jogo: "Eu sei que você sonha em me ver comandando a ${state.agent.agencyName}, mas não quero assumir a empresa! Quero ${meta.dreamText}!" Como você reage?`,
      choices: [
        {
          id: 'open_child_talk',
          label: `Sentar agora para uma conversa franca com ${reluctant.name} (Abre Chat Livre!)`,
          hint: 'Ouça seu filho e tente construir uma ponte ou convencê-lo no diálogo real!',
          tone: 'bold',
        },
        {
          id: 'support_child_dream',
          label: 'Apoiar o sonho dele(a) de coração e investir R$ 60 mil na vocação',
          hint: 'Vínculo familiar vai às alturas (+20 Vínculo, +10 Criação), mas ele(a) segue caminho próprio.',
          cost: 60_000,
          tone: 'safe',
        },
        {
          id: 'pressure_inherit',
          label: 'Exigir que abandone essa ideia e comece a trabalhar na agência amanhã',
          hint: 'Risco alto! Pode gerar revolta, afastar o filho (-25 Vínculo) e deixá-lo rebelde.',
          tone: 'aggressive',
        },
      ],
    }));
  }

  // 2. Sibling Rivalry over Succession (when you have 2+ children age 11+!)
  const olderSiblings = living.filter((c) => c.age >= 11);
  if (olderSiblings.length >= 2 && !blocked.has('child_sibling_rivalry')) {
    const [c1, c2] = olderSiblings;
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'child_sibling_rivalry',
      category: 'vida',
      title: `⚔️ Clima Tenso Entre Irmãos: ${c1.name} × ${c2.name}`,
      speaker: 'Reunião em Casa',
      speakerRole: `${olderSiblings.length} filhos na família`,
      extraName: `${c1.id}|${c2.id}`,
      description: `Estava rolando uma discussão séria na sala entre ${c1.name} (${c1.age}a) e ${c2.name} (${c2.age}a) sobre quem você favorece mais e quem realmente merece assumir o legado da ${state.agent.agencyName}! Como pai/mãe e empresário, qual sua postura?`,
      choices: [
        {
          id: 'merit_council',
          label: 'Criar conselho familiar: ambos podem ter papéis ou escolher o próprio caminho com mérito',
          hint: '+12 Vínculo e +8 Criação para todos os filhos! Paz em casa e +2 Gestão.',
          tone: 'safe',
        },
        {
          id: 'name_first_heir',
          label: `Anunciar ${c1.name} como principal sucessor(a) desde já`,
          hint: `${c1.name} se motiva p/ herdar (+15 Vínculo), mas ${c2.name} se sente preterido (-18 Vínculo)!`,
          tone: 'bold',
        },
        {
          id: 'ignore_siblings',
          label: 'Dizer que está ocupado com transferências e deixar eles se resolverem sozinhos',
          hint: 'Clima esfria em casa (-10 Vínculo com todos os filhos).',
          tone: 'aggressive',
        },
      ],
    }));
  }

  // 3. Child Startup / Project Pitch
  const teen = living.find((c) => c.age >= 14);
  if (teen && !blocked.has('child_startup_pitch')) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'child_startup_pitch',
      category: 'vida',
      title: `💡 ${teen.name} Pede Investimento em Projeto Próprio!`,
      speaker: teen.name,
      speakerRole: `Filho(a) • ${teen.age} anos`,
      extraName: teen.id,
      amount: 120_000,
      description: `${teen.name} montou uma apresentação profissional para você: quer R$ 120 mil para lançar um projeto próprio de scouting digital e mídia esportiva com colegas da faculdade/escola!`,
      choices: [
        {
          id: 'fund_project',
          label: 'Investir R$ 120 mil e mentorar o projeto juntos!',
          hint: 'Chance de retorno financeiro + enorme crescimento (+16 Vínculo, +12 Criação, pode virar sócio!).',
          cost: 120_000,
          tone: 'money',
        },
        {
          id: 'mentor_only',
          label: 'Dar mentoria gratuita e apresentar contatos, mas sem dinheiro fácil',
          hint: 'Ensina valor do trabalho (+8 Vínculo, +10 Criação, sem gastar caixa).',
          tone: 'safe',
        },
        {
          id: 'reject_pitch',
          label: 'Recusar dizendo que é perda de tempo e mandar focar só nos estudos',
          hint: 'Desanima o filho (-12 Vínculo).',
          tone: 'aggressive',
        },
      ],
    }));
  }

  // 4. Media Pressure on Millionaire's Child
  const anyKid = pick(living);
  if (!blocked.has('child_media_pressure')) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'child_media_pressure',
      category: 'vida',
      title: `📸 Paparazzi e Redes Sociais Atacam ${anyKid.name}!`,
      speaker: anyKid.name,
      speakerRole: `Filho(a) • ${anyKid.age} anos`,
      extraName: anyKid.id,
      description: `Um perfil de fofoca viralizou fotos de ${anyKid.name} criticando a vida de luxo da família após uma negociação polêmica sua no futebol. Seu filho(a) chegou abalado(a) em casa!`,
      choices: [
        {
          id: 'protect_family_privately',
          label: 'Desligar o celular, passar a noite apoiando seu filho(a) e acionar jurídico contra o perfil',
          hint: 'Gasta R$ 25 mil no jurídico, mas blinda o emocional (+16 Vínculo, +2 Reputação).',
          cost: 25_000,
          tone: 'safe',
        },
        {
          id: 'public_interview_together',
          label: 'Dar entrevista juntos mostrando humildade e união da família',
          hint: 'Acalma as redes (+10 Vínculo, +3 Reputação)!',
          tone: 'bold',
        },
        {
          id: 'tell_toughen_up',
          label: 'Dizer que fama tem preço e que precisa engolir o choro',
          hint: 'Machuca o emocional (-14 Vínculo).',
          tone: 'aggressive',
        },
      ],
    }));
  }

  // 5. Academic / Sports Management Honor
  if (anyKid.age >= 11 && !blocked.has('child_academic_honor')) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'child_academic_honor',
      category: 'vida',
      title: `🎓 Orgulho em Casa: ${anyKid.name} Se Destaca nos Estudos!`,
      speaker: 'Coordenação Escolar / Universitária',
      speakerRole: `Desempenho de ${anyKid.name}`,
      extraName: anyKid.id,
      description: `${anyKid.name} ganhou destaque na feira de liderança e gestão esportiva e ainda mapeou um jovem talento promissor nos campeonatos juvenis!`,
      choices: [
        {
          id: 'celebrate_and_invite',
          label: 'Comemorar em família e convidá-lo(a) para acompanhar suas reuniões na agência!',
          hint: '+14 Vínculo, +10 Criação, +2 Olheiros extras e aumenta muito o interesse em suceder você!',
          tone: 'bold',
        },
        {
          id: 'send_gift_busy',
          label: 'Mandar um presente caro (R$ 15 mil), mas continuar focado no escritório',
          hint: '+4 Vínculo, perde chance de aproximar o filho dos negócios.',
          cost: 15_000,
          tone: 'safe',
        },
      ],
    }));
  }

  if (pool.length === 0) return null;
  return pick(pool)();
}
