import { ActiveEvent, AgencyStaffMember, GameState, OFFICE_CONFIG, Offer, Player } from './types';
import { clamp, findAnyClub, formatMoney, hasEncryptedPhone, uid } from './format';
import { createYouthProspect, pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { generateDatingPool } from './lifestyle';
import { maybeBuildRivalRetaliationEvent } from './v5Systems';
import { createClubPresident } from './v7Systems';
import { pickInauguralPresidentSponsor } from './v9Systems';
import { grantDynamicSkillReward } from './v10Systems';
import { buildReferredStaffMember } from './v12Systems';
import { openChildChatAction } from './v13ChildSystems';

export function buildRetirementEvent(state: GameState, vet: Player): ActiveEvent {
  const club = findAnyClub(state, vet.clubId);
  const isPresidingClub = Boolean(
    vet.clubId && (state.ownedClubId === vet.clubId || state.executivePresidency?.clubId === vet.clubId)
  );
  const canHireToAgency = !state.agent.agencyResigned;

  const choices: ActiveEvent['choices'] = [
    {
      id: 'convince_play',
      label: 'Convencer a jogar mais 1 temporada ("Você ainda decide!")',
      hint: 'Chance baseada em Negociação e Lealdade — adia a aposentadoria em 1 ano!',
      tone: 'bold',
    },
    {
      id: 'promise_coach_staff',
      label: isPresidingClub
        ? `Prometer cargo na Comissão Técnica do ${club?.name ?? 'Clube'}`
        : `Intermediar cargo na Comissão Técnica + curso de técnico`,
      hint: 'Ele aposenta em paz, vira auxiliar/técnico e fortalece permanentemente o clube!',
      tone: 'safe',
    },
  ];

  if (canHireToAgency) {
    choices.push({
      id: 'hire_agency_staff',
      label: `Convidar para ser Ajudante / Olheiro na ${state.agent.agencyName}`,
      hint: 'Ele se aposenta e entra na sua equipe fixa (+1 Olheiro ou +Negociação toda semana!)',
      cost: 45_000,
      tone: 'money',
    });
  }

  choices.push({
    id: 'farewell_match',
    label: 'Respeitar a decisão e organizar Jogo de Despedida',
    hint: 'Homenagem emocionante: +5 Reputação e encerramento com honra!',
    tone: 'safe',
  });

  return {
    id: uid('evt'),
    templateId: 'player_retirement_decision',
    category: 'atleta',
    title: `👟 Aposentadoria: ${vet.name} (${vet.age} anos)`,
    speaker: vet.name,
    speakerRole: `${vet.position} • ${club?.name ?? 'Veterano'}`,
    playerId: vet.id,
    clubId: vet.clubId ?? undefined,
    description: `"${state.agent.name}, quero falar olhando no seu olho. Já tenho ${vet.age} anos, o joelho pesa depois dos jogos e pensei em anunciar minha aposentadoria no fim da temporada. O que você acha que devo fazer?"`,
    choices,
  };
}

export function maybeGenerateWeeklyEvent(state: GameState): ActiveEvent | null {
  if (state.activeEvent) return state.activeEvent;
  // ~70% chance every week so narrative RPG stays lively and fun!
  if (Math.random() > 0.72) return null;

  const clients = state.players.filter((p) => p.isClient);
  const ownedClub = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId) ?? null
    : null;

  const pool: (() => ActiveEvent)[] = [];
  // V12 ZERO-REPETITION GUARD: blocks every template already used this season OR in the last 14 global events!
  const blockedTemplates = new Set([
    ...(state.usedEventTemplatesThisSeason ?? []),
    ...(state.recentEventHistory ?? []),
  ]);

  // Priority: Operação da Polícia Federal se o risco de corrupção estiver alto (BLOQUEADA se blindado por propina PF ou já ocorreu!)
  const corrRisk = state.agent.corruptionRisk ?? 0;
  const pfShielded = (state.agent.pfProtectionWeeks ?? 0) > 0;
  if (
    !pfShielded &&
    !blockedTemplates.has('federal_police_raid') &&
    corrRisk >= 45 &&
    Math.random() < (corrRisk - 30) / 100
  ) {
    return {
      id: uid('evt'),
      templateId: 'federal_police_raid',
      category: 'imprensa',
      title: '🚔 Operação Penalidade Máxima (PF)!',
      speaker: 'Delegado da Polícia Federal',
      speakerRole: 'Mandado de Busca e Apreensão',
      amount: 320_000,
      description: `Investigadores do Ministério Público e da Polícia Federal bateram na sua agência investigando indícios de manipulação de jogos ("corpo mole"). Como você reage?`,
      choices: [
        {
          id: 'bribe_delegate_now',
          label: 'Subornar o Delegado da Operação na hora (R$ 180 mil em espécie)',
          hint: 'Se aceitar, abafa o mandado na hora e garante blindagem; se recusar, escândalo pesado!',
          cost: 180_000,
          tone: 'bold',
        },
        {
          id: 'top_lawyers',
          label: 'Contratar banca de advogados milionária (R$ 320 mil)',
          hint: 'Arquiva o inquérito e zera o risco, mas dói no bolso!',
          cost: 320_000,
          tone: 'money',
        },
        {
          id: 'plea_deal',
          label: 'Fazer acordo de delação e pagar multa leve (R$ 90 mil)',
          hint: 'Zera risco, mas -12 Reputação no mercado da bola',
          cost: 90_000,
          tone: 'safe',
        },
        {
          id: 'deny_all',
          label: 'Negar tudo e enfrentar o processo no STJD',
          hint: 'Arriscado: pode levar multa pesada e perder muita reputação',
          tone: 'aggressive',
        },
      ],
    };
  }

  // Priority 2: Rival Agency Retaliation when hostility is high (>= 45) — NEVER repeats!
  const rivalAttack = maybeBuildRivalRetaliationEvent(state);
  if (rivalAttack && !blockedTemplates.has(rivalAttack.templateId)) return rivalAttack;

  if (clients.length > 0) {
    const client = pick(clients);
    const clientClub = findAnyClub(state, client.clubId);

    // 0-V3-A. COLETIVA DE IMPRENSA — JOGADOR NÃO SABE O QUE FALAR!
    const questions = [
      `"Você começou no banco nos últimos jogos e a torcida chiou. O clima com o técnico do ${clientClub?.name ?? 'clube'} azedou?"`,
      `"Surgiram rumores de que você quer forçar saída para o maior rival. Isso é verdade?"`,
      `"A torcida vaiou o elenco na saída de campo hoje. Você acha a cobrança exagerada?"`,
    ];
    const pressQuestion = pick(questions);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'press_conference_coach',
      category: 'imprensa',
      title: '🎙️ Coletiva ao Vivo: Ajude seu Atleta!',
      speaker: client.name,
      speakerRole: `Na Coletiva de Imprensa • ${clientClub?.name ?? 'Clube'}`,
      playerId: client.id,
      description: `Repórter perguntou ao vivo: ${pressQuestion} — ${client.name} travou, olhou desesperado para você nos bastidores e pediu ajuda sobre o que responder! Escolha a fala dele:`,
      choices: [
        {
          id: 'diplomatic',
          label: '"Respeito o treinador, a torcida e foco 100% em ajudar em campo!"',
          hint: 'Resposta madura: elogiada por todos (+Moral, +Reputação)',
          tone: 'safe',
        },
        {
          id: 'arrogant_bad',
          label: '"Quem não vê meu valor não entende de bola — clubes maiores me querem!"',
          hint: 'CUIDADO: palavras mal escolhidas podem complicar muito o jogador!',
          tone: 'aggressive',
        },
        {
          id: 'romario_bold',
          label: '"Quem manda aqui é a bola na rede — aguardem o próximo jogo!"',
          hint: 'Estilo ousado: pode viralizar (+15% valor) ou virar polêmica!',
          tone: 'bold',
        },
      ],
    }));

    // 0-V3-B. CORRUPÇÃO PESADA — PAGAR PARA O TIME PERDER ("CORPO MOLE")!
    if (client.clubId && !client.isInEurope) {
      pool.push(() => ({
        id: uid('evt'),
        templateId: 'match_fixing_throw',
        category: 'imprensa',
        title: '🕶️ Suborno: Fazer "Corpo Mole" para Perder!',
        speaker: 'Emissário do Submundo',
        speakerRole: 'Proposta de Corrupção',
        playerId: client.id,
        amount: 380_000,
        description: `Um grupo de apostadores ilegais oferece R$ 380 mil à vista para você instruir ${client.name} a fazer "corpo mole" no próximo jogo e prejudicar o ${clientClub?.name ?? 'time dele'}. O que você faz?`,
        choices: [
          {
            id: 'accept_throw',
            label: 'Aceitar R$ 380 mil e mandar fazer corpo mole',
            hint: 'Time dele enfraquece na próxima rodada, mas sobe muito o risco da PF!',
            tone: 'aggressive',
          },
          {
            id: 'demand_more',
            label: 'Exigir R$ 580 mil pelo risco dobrado',
            hint: 'Mais dinheiro sujo, altíssimo risco de exposição e investigação!',
            tone: 'money',
          },
          {
            id: 'refuse_clean',
            label: 'Recusar e denunciar o esquema ao Ministério Público',
            hint: '+7 Reputação e reduz risco de investigação!',
            tone: 'safe',
          },
        ],
      }));
    }

    // 0A. CRISE DE ALCOOLISMO (Evento aleatório profundo!)
    if ((client.alcoholStatus ?? 'none') === 'none' || client.alcoholStatus === 'early') {
      pool.push(() => ({
        id: uid('evt'),
        templateId: 'player_alcohol_crisis',
        category: 'atleta',
        title: '🍷 Alerta Grave: Vício em Álcool',
        speaker: `Treinador do ${clientClub?.name ?? 'Clube'}`,
        speakerRole: 'Ligação Confidencial',
        playerId: client.id,
        amount: 65_000,
        description: `"${state.agent.name}, precisamos conversar em off. O ${client.name} chegou com cheiro de álcool no treino pela terceira vez no mês. Ele está se afundando na bebida e o clube já fala em rescisão. Como você vai agir?"`,
        choices: [
          {
            id: 'rehab_vip',
            label: 'Internar em clínica particular de ponta (R$ 65 mil)',
            hint: 'Inicia recuperação séria, blinda carreira e gera +25 Lealdade',
            cost: 65_000,
            tone: 'money',
          },
          {
            id: 'family_therapy',
            label: 'Reunir família + psicólogo esportivo (R$ 20 mil)',
            hint: 'Mais barato, chance moderada de iniciar a cura',
            cost: 20_000,
            tone: 'safe',
          },
          {
            id: 'cover_up',
            label: 'Acobertar e dizer que era virose',
            hint: 'Sem custo agora, mas o vício pode se agravar e derrubar o OVR!',
            tone: 'aggressive',
          },
          {
            id: 'drop_client',
            label: 'Romper contrato para proteger a agência',
            hint: 'Você perde o atleta imediatamente, mas evita escândalos',
            tone: 'aggressive',
          },
        ],
      }));
    }

    // 0B. VOLTA POR CIMA DO ATLETA EM RECUPERAÇÃO
    const recoveringClient = clients.find((c) => c.alcoholStatus === 'recovering');
    if (recoveringClient) {
      pool.push(() => ({
        id: uid('evt'),
        templateId: 'player_alcohol_recovery',
        category: 'atleta',
        title: '💚 Superação no Futebol!',
        speaker: recoveringClient.name,
        speakerRole: 'Em Recuperação',
        playerId: recoveringClient.id,
        description: `"Chefe, completei meses sóbrio graças à sua ajuda! Voltei a treinar com 100% de foco e minha família está chorando de orgulho. Quero dar uma entrevista agradecendo a você!"`,
        choices: [
          {
            id: 'public_story',
            label: 'Fazer documentário emocionante na TV',
            hint: '+6 Reputação, +2 OVR de retomada e valorização no mercado!',
            tone: 'bold',
          },
          {
            id: 'keep_private',
            label: 'Manter discreto e focar em campo',
            hint: '+2 OVR, +15 Moral e +15 Lealdade sem exposição',
            tone: 'safe',
          },
        ],
      }));
    }

    // 0C. OLHEIRO EUROPEU NA ARQUIBANCADA!
    if (client.ovr >= 68 && !client.isInEurope && state.europeClubs.length > 0) {
      const euro = pick(state.europeClubs);
      pool.push(() => ({
        id: uid('evt'),
        templateId: 'europe_scout_visit',
        category: 'europa',
        title: `✈️ Olheiro Europeu no Estádio!`,
        speaker: `Olheiro Chefe • ${euro.name}`,
        speakerRole: `${euro.country} • Liga Europeia`,
        playerId: client.id,
        clubId: euro.id,
        amount: 35_000,
        description: `O diretor de captação do ${euro.name} (${euro.country}) desembarcou no Brasil para observar ${client.name} de perto! Ele pediu uma reunião privada com você.`,
        choices: [
          {
            id: 'vip_pitch',
            label: 'Recepção VIP + dossiê completo (R$ 35 mil)',
            hint: 'Gera proposta oficial europeia na aba Mercado!',
            cost: 35_000,
            tone: 'money',
          },
          {
            id: 'direct_meeting',
            label: 'Apresentar vídeos no escritório',
            hint: 'Boa chance de gerar oferta europeia sem custo',
            tone: 'bold',
          },
          {
            id: 'wait_grow',
            label: 'Dizer que ainda não é hora de sair',
            hint: 'Atleta valoriza +8% e clube brasileiro elogia',
            tone: 'safe',
          },
        ],
      }));
    }

    // 0D. ESQUEMA ILEGAL DE APOSTAS (TENTAÇÃO DE CARTÃO)
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'betting_scandal',
      category: 'imprensa',
      title: '⚠️ Proposta Obscura de Apostadores!',
      speaker: 'Contato Desconhecido',
      speakerRole: 'Mensagem Criptografada',
      playerId: client.id,
      amount: 180_000,
      description: `Um aliciador de apostas ilegais ofereceu R$ 180 mil em dinheiro vivo se você convencer ${client.name} a tomar um cartão amarelo no próximo jogo.`,
      choices: [
        {
          id: 'report_cbf',
          label: 'Denunciar imediatamente à CBF e Polícia!',
          hint: '+6 Reputação, +10 Moral e blindagem ética total',
          tone: 'safe',
        },
        {
          id: 'block_ignore',
          label: 'Bloquear o número e alertar o atleta',
          hint: '+2 Reputação e +6 Lealdade',
          tone: 'safe',
        },
        {
          id: 'accept_dirty',
          label: 'Aceitar o dinheiro escondido (+R$ 180 mil)',
          hint: 'EXTREMO RISCO: se a polícia descobrir, multa pesada e -20 Reputação!',
          tone: 'aggressive',
        },
      ],
    }));

    // 0E. CONVOCAÇÃO PARA A SELEÇÃO BRASILEIRA!
    if (client.ovr >= 74) {
      pool.push(() => ({
        id: uid('evt'),
        templateId: 'national_team_call',
        category: 'imprensa',
        title: '🇧🇷 Convocado para a Seleção Brasileira!',
        speaker: 'Assessoria da CBF',
        speakerRole: 'Convocação Oficial',
        playerId: client.id,
        description: `${client.name} foi convocado para defender a Seleção Brasileira! O telefone da sua agência não para de tocar com marcas e clubes estrangeiros!`,
        choices: [
          {
            id: 'monetize_call',
            label: 'Explorar comercialmente na mídia',
            hint: '+R$ 140 mil de ações publicitárias + valorização de 18%!',
            tone: 'money',
          },
          {
            id: 'focus_shirt',
            label: 'Focar na preparação esportiva',
            hint: '+1 OVR, +12 Forma e +15% Valor de Mercado!',
            tone: 'bold',
          },
        ],
      }));
    }

    // 1. Assédio de empresário rival
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'rival_poaching',
      category: 'atleta',
      title: 'Assédio nos Bastidores!',
      speaker: client.name,
      speakerRole: `Seu Agenciado • ${clientClub?.name ?? 'Livre'}`,
      playerId: client.id,
      amount: Math.max(25_000, Math.round((client.marketValue * 0.03) / 5_000) * 5_000),
      description: `"Chefe, preciso ser sincero: um megaempresário me ligou oferecendo bônus e contatos na Europa se eu romper com a ${state.agent.agencyName}. O que você me diz?"`,
      choices: [
        {
          id: 'bonus',
          label: 'Cobrir com bônus de fidelidade',
          hint: 'Custa caixa, mas blinda a lealdade do atleta',
          cost: Math.max(25_000, Math.round((client.marketValue * 0.03) / 5_000) * 5_000),
          tone: 'money',
        },
        {
          id: 'talk',
          label: 'Conversa franca sobre o projeto',
          hint: 'Depende da sua Influência e lealdade atual',
          tone: 'safe',
        },
        {
          id: 'expose',
          label: 'Expor o aliciamento na imprensa',
          hint: 'Arriscado: ganha fama ou irrita o jogador',
          tone: 'aggressive',
        },
      ],
    }));

    // 2. Polêmica na noite
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'nightclub_drama',
      category: 'imprensa',
      title: 'Flagra na Madrugada!',
      speaker: 'Léo Dias do Esporte',
      speakerRole: 'Colunista Esportivo',
      playerId: client.id,
      amount: 35_000,
      description: `Vazou vídeo de ${client.name} saindo de uma festa às 4h da manhã na véspera do treino! A diretoria do ${clientClub?.name ?? 'clube'} está furiosa e os portais já ligam para a sua assessoria.`,
      choices: [
        {
          id: 'crisis_pr',
          label: 'Contratar gestão de crise (R$ 35 mil)',
          hint: 'Abafa a polêmica e protege valor de mercado',
          cost: 35_000,
          tone: 'money',
        },
        {
          id: 'defend',
          label: 'Defender o atleta publicamente',
          hint: 'Aumenta lealdade, pode custar reputação',
          tone: 'bold',
        },
        {
          id: 'discipline',
          label: 'Dar bronca dura e nota de desculpas',
          hint: 'Clube aprova e atleta foca, mas perde moral',
          tone: 'safe',
        },
      ],
    }));

    // 3. Patrocínio polêmico / marca esportiva
    pool.push(() => {
      const sponsorVal = Math.max(12_000, Math.round((client.ovr * 450) / 2_000) * 2_000);
      return {
        id: uid('evt'),
        templateId: 'sponsor_offer',
        category: 'patrocinio',
        title: 'Contrato de Patrocínio Pessoal',
        speaker: 'Diretoria Comercial • BetRelâmpago',
        speakerRole: 'Proposta Publicitária',
        playerId: client.id,
        amount: sponsorVal,
        description: `Uma marca agressiva de apostas quer ${client.name} como garoto-propaganda pagando ${formatMoney(sponsorVal)}/mês + luvas imediatas, mas o público conservador pode chiar.`,
        choices: [
          {
            id: 'accept_big',
            label: 'Fechar o contrato milionário',
            hint: `Receita mensal + luvas agora, leve risco de imagem`,
            tone: 'money',
          },
          {
            id: 'negotiate_clean',
            label: 'Trocar por marca esportiva tradicional',
            hint: 'Valor menor, mas +Reputação e +Moral',
            tone: 'safe',
          },
          {
            id: 'decline',
            label: 'Recusar para manter foco em campo',
            hint: 'Atleta evolui forma e disciplina',
            tone: 'bold',
          },
        ],
      };
    });

    // 4. Plantar rumor na imprensa
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'press_leak',
      category: 'imprensa',
      title: 'Vazamento Estratégico?',
      speaker: 'Jorge Nicola Jr.',
      speakerRole: 'Repórter de Mercado',
      playerId: client.id,
      description: `"E aí, ${state.agent.name}! Se você me der um furo sobre clubes grandes sondando ${client.name}, eu coloco no ar hoje à noite. Pode valorizar o passe dele na hora!"`,
      choices: [
        {
          id: 'leak',
          label: 'Plantar rumor de interesse europeu',
          hint: 'Pode subir valor de mercado (+15%) ou queimar credibilidade',
          tone: 'bold',
        },
        {
          id: 'honest',
          label: 'Dar entrevista sóbria elogiando a fase',
          hint: 'Ganho seguro de reputação e moral',
          tone: 'safe',
        },
        {
          id: 'ignore',
          label: 'Manter silêncio absoluto',
          hint: 'Sem riscos, mantém relação estável com clubes',
          tone: 'safe',
        },
      ],
    }));

    // 5. Especialista médico / recuperação física
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'personal_trainer',
      category: 'atleta',
      title: 'Preparação de Alto Nível',
      speaker: client.name,
      speakerRole: 'Atleta Agenciado',
      playerId: client.id,
      amount: 45_000,
      description: `${client.name} quer montar uma equipe particular de fisiologia e nutrição fora do clube para explodir fisicamente nesta temporada, mas pediu apoio da agência.`,
      choices: [
        {
          id: 'fund',
          label: 'Bancar o staff particular (R$ 45 mil)',
          hint: '+OVR ou +Forma e grande salto de Lealdade!',
          cost: 45_000,
          tone: 'money',
        },
        {
          id: 'split',
          label: 'Dividir custos 50/50 (R$ 22,5 mil)',
          hint: 'Bom custo-benefício em forma e moral',
          cost: 22_500,
          tone: 'safe',
        },
        {
          id: 'refuse',
          label: 'Dizer para usar a estrutura do clube',
          hint: 'Economiza caixa, mas frustra o atleta',
          tone: 'aggressive',
        },
      ],
    }));

    // 6. Família pedindo ajuda
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'family_request',
      category: 'atleta',
      title: 'Pedido da Família',
      speaker: `Mãe de ${client.name}`,
      speakerRole: 'Família do Atleta',
      playerId: client.id,
      amount: 40_000,
      description: `"Oi ${state.agent.name}, desculpa incomodar. Estamos reformando a casa da família e precisávamos de um adiantamento de R$ 40 mil. O ${client.name} confia muito em você."`,
      choices: [
        {
          id: 'gift',
          label: 'Ajudar sem cobrar juros (R$ 40 mil)',
          hint: '+22 Lealdade e +Moral gigantesco',
          cost: 40_000,
          tone: 'money',
        },
        {
          id: 'contract_link',
          label: 'Liberar em troca de +2% na comissão',
          hint: 'Custa R$ 40 mil, mas aumenta sua fatia futura!',
          cost: 40_000,
          tone: 'bold',
        },
        {
          id: 'decline',
          label: 'Recusar com educação',
          hint: 'Preserva caixa, pequena queda na lealdade',
          tone: 'safe',
        },
      ],
    }));
  }

  // 7. Peneira escondida — nova joia!
  const clientCount = clients.length;
  const maxClients = OFFICE_CONFIG[state.agent.officeLevel].maxClients;
  if (clientCount < maxClients) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'hidden_gem',
      category: 'agencia',
      title: 'Joia Escondida na Várzea!',
      speaker: 'Seu Olheiro de Confiança',
      speakerRole: 'Relatório Confidencial',
      amount: 55_000,
      description: `"Chefe, acabei de ver um garoto de 17 anos destruindo num torneio sub-20 no interior! Ninguém grande descobriu ainda. Por R$ 55 mil de ajuda de custo à família, ele assina exclusividade com a gente agora!"`,
      choices: [
        {
          id: 'sign_now',
          label: 'Assinar exclusividade agora (R$ 55 mil)',
          hint: 'Novo jovem talento direto para sua carteira!',
          cost: 55_000,
          tone: 'money',
        },
        {
          id: 'tip_club',
          label: 'Indicar a um clube por comissão rápida',
          hint: 'Sem custo: ganha R$ 30 mil de taxa de indicação',
          tone: 'safe',
        },
        {
          id: 'pass',
          label: 'Deixar passar desta vez',
          hint: 'Sem custos nem riscos',
          tone: 'safe',
        },
      ],
    }));
  }

  // 8. Convite para Podcast Esportivo
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'podcast_invite',
    category: 'imprensa',
    title: 'Convite para Podcast Viral',
    speaker: 'Resenha da Bola Podcast',
    speakerRole: '500 mil ouvintes ao vivo',
    description: `Você foi convidado para contar os bastidores do mercado da bola no maior podcast esportivo do Brasil. Como vai se posicionar no microfone?`,
    choices: [
      {
        id: 'provocative',
        label: 'Mandar recados fortes e falar de valores',
        hint: 'Alto potencial de fama (+Reputação) ou polêmica',
        tone: 'aggressive',
      },
      {
        id: 'professional',
        label: 'Mostrar visão moderna de gestão',
        hint: '+Reputação estável e +XP de carreira',
        tone: 'safe',
      },
      {
        id: 'promote_clients',
        label: 'Usar a vitrine para elogiar seus atletas',
        hint: 'Todos os seus clientes ganham +Moral e +Lealdade',
        tone: 'bold',
      },
    ],
  }));

  // 9. Jantar com Presidente de Clube
  const bigClub = pick(state.clubs.filter((c) => c.division === 1));
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'president_dinner',
    category: 'clube',
    title: 'Jantar nos Bastidores da Série A',
    speaker: `Presidente do ${bigClub.name}`,
    speakerRole: 'Networking de Alto Nível',
    clubId: bigClub.id,
    amount: 30_000,
    description: `Você recebeu convite para um jantar reservado com dirigentes do ${bigClub.name} e investidores do futebol brasileiro.`,
    choices: [
      {
        id: 'host',
        label: 'Pagar a mesa VIP e impressionar (R$ 30 mil)',
        hint: '+Reputação e +Influência nos bastidores',
        cost: 30_000,
        tone: 'money',
      },
      {
        id: 'pitch',
        label: 'Ir focado em negócios e apresentar atletas',
        hint: 'Chance de gerar bônus de consultoria',
        tone: 'bold',
      },
      {
        id: 'skip',
        label: 'Agradecer e focar no escritório',
        hint: '+1 ponto de olheiro extra na semana',
        tone: 'safe',
      },
    ],
  }));

  // 9B. PARCERIA RELÂMPAGO PARA O EMPRESÁRIO
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'agency_flash_deal',
    category: 'patrocinio',
    title: '💼 Parceria Comercial para Você!',
    speaker: 'Diretor de Marketing • Grife Milano',
    speakerRole: 'Proposta de Imagem Pessoal',
    amount: 75_000,
    description: `Uma marca famosa de ternos e acessórios de luxo quer vestir você nas entrevistas de TV e mesas de negociação pagando R$ 75 mil à vista!`,
    choices: [
      {
        id: 'sign_flash',
        label: 'Aceitar parceria e gravar campanha',
        hint: '+R$ 75 mil na conta e +3 Reputação!',
        tone: 'money',
      },
      {
        id: 'include_clients',
        label: 'Incluir seus atletas na campanha',
        hint: '+R$ 45 mil + todos os atletas ganham +8 Moral e +5 Lealdade',
        tone: 'bold',
      },
    ],
  }));

  // 9B2. ENTREVISTA AO VIVO COM O EMPRESÁRIO SOBRE RUMORES! (V4)
  const rumorClient = clients.length > 0 ? pick(clients) : null;
  const rumorGiant = pick([...state.clubs.filter((c) => c.division === 1), ...state.europeClubs.slice(0, 6)]);
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'agent_live_interview',
    category: 'imprensa',
    title: '📺 Entrevista ao Vivo: Rumores no Ar!',
    speaker: 'Apresentador • Mesa Esportiva TV',
    speakerRole: 'Programa Ao Vivo em Rede Nacional',
    playerId: rumorClient?.id,
    clubId: rumorGiant.id,
    description: rumorClient
      ? `"${state.agent.name}, obrigado por nos receber ao vivo! Corre um rumor fortíssimo nos bastidores de que o ${rumorGiant.name} vai abrir os cofres por ${rumorClient.name} na próxima janela. O que há de verdade nisso?"`
      : `"${state.agent.name}, você virou um dos nomes mais comentados nos bastidores! Há rumores de que sua empresa prepara uma bomba no mercado envolvendo o ${rumorGiant.name}. Confirma?"`,
    choices: [
      {
        id: 'confirm_hype',
        label: '"Onde há fumaça, há fogo — estamos ouvindo projetos gigantes!"',
        hint: 'Inflaciona rumores (+12% Valor do atleta + mídia), leve risco de irritar o clube atual',
        tone: 'bold',
      },
      {
        id: 'deny_classy',
        label: '"Tudo especulação! Respeitamos os contratos vigentes."',
        hint: '+4 Reputação e ótimo relacionamento com diretorias de clubes',
        tone: 'safe',
      },
      {
        id: 'provoke_rivals',
        label: '"Quem quiser craque nosso vai ter que pagar o preço da Europa!"',
        hint: 'Alto risco: pode dar +6 Reputação e +XP ou gerar críticas pesadas',
        tone: 'aggressive',
      },
    ],
  }));

  // 9B3. RUMOR DE BASTIDORES — PORTAL DE TRANSFERÊNCIAS (V4)
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'rumor_mill_exclusive',
    category: 'imprensa',
    title: '📰 Portal de Rumores Quer um Furo Seu!',
    speaker: 'Editor • Central do Mercado',
    speakerRole: 'Página com 4M de seguidores',
    playerId: rumorClient?.id,
    description: `O portal mais lido de transferências do Brasil quer publicar uma matéria especial sobre os bastidores da ${state.agent.agencyName} e rumores quentes da próxima janela. Qual será sua linha?`,
    choices: [
      {
        id: 'feed_rumor',
        label: 'Soltar rumor de investidores europeus de olho na sua agência',
        hint: 'Pode render +5 Reputação e valorizar seus clientes em +6%!',
        tone: 'bold',
      },
      {
        id: 'paid_column',
        label: 'Cobrar cachê por entrevista exclusiva',
        hint: '+R$ 40 mil no caixa e +2 Reputação',
        tone: 'money',
      },
      {
        id: 'stay_low',
        label: 'Recusar entrevista e trabalhar nos bastidores',
        hint: '+1 ação extra de olheiro esta semana',
        tone: 'safe',
      },
    ],
  }));

  // 9C. LEILÃO SECRETO DE CAVALO (QUANDO POSSUI HARAS)
  if (state.haras.owned && state.horses.length < state.haras.maxHorses) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'horse_vip_auction',
      category: 'vida',
      title: '🐎 Leilão Secreto de Puro-Sangue!',
      speaker: 'Leiloeiro do Haras Imperial',
      speakerRole: 'Convite Restrito',
      amount: 160_000,
      description: `Um criador tradicional está se desfazendo em sigilo de um potro Puro-Sangue Inglês de linhagem campeã (Potencial 92+) por R$ 160 mil — metade do valor real!`,
      choices: [
        {
          id: 'buy_horse_deal',
          label: 'Arrematar o potro campeão (R$ 160 mil)',
          hint: 'Novo cavalo de elite direto no seu Haras!',
          cost: 160_000,
          tone: 'money',
        },
        {
          id: 'skip_auction',
          label: 'Passar o lance desta vez',
          hint: 'Preserva o caixa da agência',
          tone: 'safe',
        },
      ],
    }));
  }

  // 9D. V7 — JOGADOR PEDINDO AJUDA PESSOAL / FINANCEIRA
  if (clients.length > 0) {
    const helpClient = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_personal_help',
      category: 'atleta',
      title: `Pedido de Ajuda Pessoal: ${helpClient.name}`,
      speaker: helpClient.name,
      speakerRole: 'Conversa Particular no Escritório',
      playerId: helpClient.id,
      amount: 45_000,
      description: `"Chefe, tô passando por um aperto pessoal sério — a casa da minha mãe está indo a leilão por dívida antiga e preciso de R$ 45 mil urgente. Só confio em você para pedir isso."`,
      choices: [
        {
          id: 'help_full_gift',
          label: 'Pagar os R$ 45 mil e salvar a casa da mãe dele',
          hint: 'Gesto humano gigante: +24 Lealdade, +12 Moral e +4 Reputação nos bastidores!',
          cost: 45_000,
          tone: 'money',
        },
        {
          id: 'help_installment',
          label: 'Adiantar R$ 20 mil e negociar parcelamento com o banco',
          hint: '+10 Lealdade e +2 Reputação com custo menor',
          cost: 20_000,
          tone: 'safe',
        },
        {
          id: 'refuse_help',
          label: 'Recusar ("Negócios são negócios, não sou banco")',
          hint: 'Sem custo, mas -22 Lealdade e -3 Reputação se vazar no vestiário',
          tone: 'aggressive',
        },
      ],
    }));

    // 9E. V7 — ACIDENTE DE CARRO GRAVE COM ATLETA!
    const crashClient = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'car_accident_crisis',
      category: 'atleta',
      title: `Emergência: Acidente de Carro com ${crashClient.name}!`,
      speaker: 'Hospital Sírio-Esportivo',
      speakerRole: 'Ligação de Madrugada',
      playerId: crashClient.id,
      amount: 75_000,
      description: `${crashClient.name} perdeu o controle do carro na volta de um evento de madrugada! Ele teve escoriações e o caso já chegou aos portais de notícia. Como você conduz a crise?`,
      choices: [
        {
          id: 'vip_hospital_pr',
          label: 'Pagar hospital particular + advogados + nota oficial (R$ 75 mil)',
          hint: 'Recuperação rápida (só 1 semana fora), +18 Lealdade e +4 Reputação pela postura!',
          cost: 75_000,
          tone: 'money',
        },
        {
          id: 'public_support',
          label: 'Ir pessoalmente ao hospital e dar coletiva transparente (R$ 25 mil)',
          hint: '2 semanas fora, +12 Lealdade e +3 Reputação pela transparência',
          cost: 25_000,
          tone: 'safe',
        },
        {
          id: 'distance_self',
          label: 'Afastar a agência para evitar arranhar a imagem',
          hint: '4 semanas lesionado, -25 Lealdade e -4 Reputação no mercado',
          tone: 'aggressive',
        },
      ],
    }));
  }

  // 9F. V7 — EMERGÊNCIA FAMILIAR (CIRURGIA DE PARENTE DO EMPRESÁRIO OU ATLETA)
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'family_medical_emergency',
    category: 'vida',
    title: 'Urgência na Família: Cirurgia Particular',
    speaker: state.partner ? state.partner.name : 'Familiar Próximo',
    speakerRole: 'Ligação Urgente',
    amount: 55_000,
    description: `Um familiar muito próximo sofreu uma complicação de saúde e precisa de cirurgia particular imediata (R$ 55 mil) para não entrar na fila de espera. Como você age?`,
    choices: [
      {
        id: 'pay_best_hospital',
        label: 'Custear o melhor hospital imediatamente (R$ 55 mil)',
        hint: '+5 Reputação, +15 Afeto familiar e alívio emocional (-12 Estresse)',
        cost: 55_000,
        tone: 'money',
      },
      {
        id: 'use_contacts',
        label: 'Usar contatos médicos do futebol + pagar R$ 20 mil',
        hint: 'Resolve bem com economia (+2 Reputação, -6 Estresse)',
        cost: 20_000,
        tone: 'safe',
      },
      {
        id: 'prioritize_work',
        label: 'Dizer que o caixa está travado em negócios agora',
        hint: 'Preserva caixa, mas +18 Estresse e -3 Reputação pessoal',
        tone: 'aggressive',
      },
    ],
  }));

  // 9G. V7 — CLUBE ENTRANDO EM FALÊNCIA OFERECENDO AÇÕES OU COMPRA COM MEGA DESCONTO!
  const strugglingClubs = state.clubs.filter(
    (c) =>
      !state.ownedClubIds.includes(c.id) &&
      c.sharesOwned < 80 &&
      c.division >= 2
  );
  if (strugglingClubs.length > 0 && !state.executivePresidency) {
    const distressed = pick(strugglingClubs);
    const shareCost = Math.max(
      140_000,
      Math.round((distressed.valuation * 0.25 * 0.52) / 10_000) * 10_000
    );
    const buyoutCost = Math.max(
      480_000,
      Math.round((distressed.valuation * ((100 - distressed.sharesOwned) / 100) * 0.62) / 10_000) * 10_000
    );
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'bankrupt_club_offer',
      category: 'clube',
      title: `Clube em Falência Busca Sócio: ${distressed.name}!`,
      speaker: `Interventor Judicial • ${distressed.name}`,
      speakerRole: `Série ${distressed.division === 2 ? 'B' : distressed.division === 3 ? 'C' : 'D'} • Crise Grave`,
      clubId: distressed.id,
      amount: buyoutCost,
      description: `O ${distressed.name} está à beira da falência com salários atrasados e bloqueio judicial! A diretoria procurou você em sigilo oferecendo entrada emergencial muito abaixo do valor de mercado (${formatMoney(distressed.valuation)}):`,
      choices: [
        {
          id: 'buy_distressed_100',
          label: `Comprar 100% do ${distressed.name} em liquidação (${formatMoney(buyoutCost)})`,
          hint: '38% de desconto! Você assume o clube agora com animação SAF e ganha +5 Reputação!',
          cost: buyoutCost,
          tone: 'money',
        },
        {
          id: 'buy_distressed_25',
          label: `Virar acionista com +25% das ações (${formatMoney(shareCost)})`,
          hint: 'Quase metade do preço! Rende dividendos semanais + 3 Reputação!',
          cost: shareCost,
          tone: 'bold',
        },
        {
          id: 'decline_bankrupt_club',
          label: 'Recusar — risco financeiro alto demais agora',
          hint: 'Preserva seu capital para outras oportunidades',
          tone: 'safe',
        },
      ],
    }));
  }

  // 9H. V7 — ENTREVISTA EM PODCAST / PROGRAMA ESPORTIVO (ACELERA REPUTAÇÃO CONFORME ESCOLHA!)
  pool.push(() => ({
    id: uid('evt'),
    templateId: 'podcast_interview_rep',
    category: 'imprensa',
    title: 'Convite: Entrevista ao Vivo no Maior Podcast de Futebol!',
    speaker: 'Apresentador • PodBola Nacional',
    speakerRole: 'Transmissão ao Vivo (2M audiência)',
    description: `Você foi convidado para falar durante 2 horas sobre gestão de carreiras, mercado da bola e bastidores dos clubes. Sua postura aqui pode alavancar ou derrubar sua Reputação no país:`,
    choices: [
      {
        id: 'visionary_speech',
        label: 'Falar com transparência sobre formação de jovens e ética no mercado',
        hint: 'Escolha de alto prestígio: +6 Reputação (ajuda a destravar astros!) e +XP',
        tone: 'safe',
      },
      {
        id: 'bold_predictions',
        label: 'Cravar bastidores quentes e desafiar agências rivais ao vivo',
        hint: 'Alto risco: pode viralizar (+9 Reputação) ou gerar rejeição (-4 Rep)!',
        tone: 'bold',
      },
      {
        id: 'arrogant_flex',
        label: 'Ostentar carros, dinheiro e dizer que manda nos clubes',
        hint: 'Polêmica instantânea: +R$ 35 mil em publis, mas -6 Reputação com clubes!',
        tone: 'aggressive',
      },
    ],
  }));

  // 9I. V8 — NOVOS EVENTOS DRAMÁTICOS E DE ALTO IMPACTO DENTRO DE CAMPO (1x POR TEMPORADA!)
  if (clients.length > 0) {
    const cDrug = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_drug_addiction',
      category: 'atleta',
      title: `Escândalo no Antidoping / Drogas: ${cDrug.name}!`,
      speaker: 'Departamento Médico & STJD',
      speakerRole: 'Notificação Urgente',
      playerId: cDrug.id,
      amount: 120_000,
      description: `${cDrug.name} se envolveu com substâncias ilícitas fora de campo e o exame surpresa acendeu o alerta vermelho! Ele corre risco de suspensão longa (até 1 ano), queda brutal ou até pedir aposentadoria precoce — fazendo você perder seu investimento!`,
      choices: [
        {
          id: 'drug_rehab_full',
          label: 'Internação sigilosa de ponta + defesa jurídica (R$ 120 mil)',
          hint: 'Afastado por 6 semanas para tratamento completo, salva a carreira e gera +20 Lealdade!',
          cost: 120_000,
          tone: 'money',
        },
        {
          id: 'drug_basic_help',
          label: 'Apoio ambulatorial + afastamento de 16 semanas (R$ 40 mil)',
          hint: 'Mais barato, mas fica metade da temporada fora e perde -2 OVR',
          cost: 40_000,
          tone: 'safe',
        },
        {
          id: 'drug_abandon',
          label: 'Deixar ele enfrentar sozinho o tribunal',
          hint: 'PERIGO: suspensão de 1 ano (32 sem) ou aposentadoria precoce definitiva (perde todo o investimento!)',
          tone: 'aggressive',
        },
      ],
    }));

    const cBurn = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_burnout_sabbatical',
      category: 'atleta',
      title: `Crise Psicológica: ${cBurn.name} Pede Afastamento!`,
      speaker: cBurn.name,
      speakerRole: 'Esgotamento Mental',
      playerId: cBurn.id,
      amount: 35_000,
      description: `"Chefe, eu não aguento mais a pressão das redes sociais e das críticas. Pensei seriamente em largar o futebol e me aposentar agora, mesmo novo. Preciso de ajuda ou de um tempo fora..."`,
      choices: [
        {
          id: 'burnout_care',
          label: 'Bancá-lo com equipe psicológica + pausa de 4 semanas (R$ 35 mil)',
          hint: 'Salva a carreira! Volta renovado com +6 semanas Motivado e +4 Reputação!',
          cost: 35_000,
          tone: 'safe',
        },
        {
          id: 'burnout_long_pause',
          label: 'Conceder licença longa de 12 semanas junto à família',
          hint: 'Sem custo, recupera saúde mental e lealdade (+15), mas fica 12 semanas sem jogar',
          tone: 'bold',
        },
        {
          id: 'burnout_force_play',
          label: 'Pressionar para continuar jogando ("Você tem contrato!")',
          hint: 'RISCO REAL: 45% de chance dele se aposentar na hora (você perde o investimento!)',
          tone: 'aggressive',
        },
      ],
    }));

    const cTrag = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_fatal_tragedy',
      category: 'atleta',
      title: `EMERGÊNCIA EXTREMA: Problema Cardíaco Súbito de ${cTrag.name}!`,
      speaker: 'UTI Hospitalar',
      speakerRole: 'Risco de Vida e Carreira',
      playerId: cTrag.id,
      amount: 140_000,
      description: `Durante um treino intenso, ${cTrag.name} sofreu uma arritmia cardíaca gravíssima e foi levado às pressas para a UTI! A equipe médica exige decisão imediata sobre a cirurgia de ponta no exterior:`,
      choices: [
        {
          id: 'emergency_top_surgery',
          label: 'Autorizar cirurgia de ponta com especialistas (R$ 140 mil)',
          hint: 'Salva a vida dele! Afastamento de 1 ano (32 semanas), +8 Reputação e lealdade máxima (100%)!',
          cost: 140_000,
          tone: 'money',
        },
        {
          id: 'standard_care_risk',
          label: 'Aguardar protocolo público / padrão do clube',
          hint: 'RISCO TRÁGICO: 50% de encerramento definitivo da carreira/perda trágica (você perde todo o investimento!)',
          tone: 'aggressive',
        },
      ],
    }));

    const cGamb = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_gambling_addiction',
      category: 'atleta',
      title: `Vício em Cassino Online: Dívida de ${cGamb.name}`,
      speaker: cGamb.name,
      speakerRole: 'Ligação Desesperada',
      playerId: cGamb.id,
      amount: 60_000,
      description: `${cGamb.name} confessa estar viciado em jogos de azar online, devendo R$ 60 mil e perdendo o sono antes dos jogos — seu futebol em campo despencou.`,
      choices: [
        {
          id: 'gamble_rehab_pay',
          label: 'Quitar a dívida + terapia contra compulsão (R$ 60 mil)',
          hint: 'Recupera o foco em campo (+16 Moral, +14 Forma, +4 semanas Motivado e +3 Rep)!',
          cost: 60_000,
          tone: 'money',
        },
        {
          id: 'gamble_counsel',
          label: 'Bloquear contas dele e colocar mentor financeiro (R$ 15 mil)',
          hint: 'Afastado 3 semanas para se reestruturar, salva o rendimento a médio prazo',
          cost: 15_000,
          tone: 'safe',
        },
        {
          id: 'gamble_ignore',
          label: 'Ignorar ("Problema pessoal seu")',
          hint: 'Vício piora em campo: -2 OVR, -25 Moral e -20 Lealdade',
          tone: 'aggressive',
        },
      ],
    }));

    const cMent = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_position_mentor',
      category: 'atleta',
      title: `Mentoria de Lenda da Posição para ${cMent.name}!`,
      speaker: 'Ídolo Histórico da Seleção',
      speakerRole: `Ex-craque (${cMent.position})`,
      playerId: cMent.id,
      amount: 55_000,
      description: `Um ex-jogador lendário na posição de ${cMent.position} elogiou ${cMent.name} e ofereceu 1 mês de mentoria individual focada em posicionamento, tomada de decisão e finalização!`,
      choices: [
        {
          id: 'hire_legend_mentor',
          label: 'Contratar a mentoria da lenda (R$ 55 mil)',
          hint: 'Evolução imediata: +2 OVR, +6 semanas Motivado (muito mais gols/notas!) e valorização forte!',
          cost: 55_000,
          tone: 'money',
        },
        {
          id: 'decline_mentor',
          label: 'Agradecer e manter treino do clube',
          hint: 'Sem custo; +5 Moral pelo elogio público',
          tone: 'safe',
        },
      ],
    }));

    const cFam = pick(clients);
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'player_family_reunion_crisis',
      category: 'atleta',
      title: `Crise Familiar: Esposa & Filho de ${cFam.name}`,
      speaker: cFam.name,
      speakerRole: 'Problema Doméstico Grave',
      playerId: cFam.id,
      amount: 30_000,
      description: `${cFam.name} está passando por uma separação turbulenta e briga judicial pela guarda do filho, chegando abatido aos treinos. Ele pede seu conselho e suporte:`,
      choices: [
        {
          id: 'family_mediation',
          label: 'Contratar advogados de família e mediador (R$ 30 mil)',
          hint: 'Acordo amigável! Cabeça tranquila volta a render: +18 Moral, +5 semanas Motivado e +1 OVR se jovem!',
          cost: 30_000,
          tone: 'safe',
        },
        {
          id: 'family_talk_only',
          label: 'Dar suporte emocional e liberar 2 dias com o filho',
          hint: 'Sem custo: +12 Lealdade e +10 Moral',
          tone: 'bold',
        },
        {
          id: 'family_cold',
          label: 'Mandar esquecer a família e focar só no clube',
          hint: 'Desempenho despenca: -20 Moral, -15 Forma e -18 Lealdade',
          tone: 'aggressive',
        },
      ],
    }));
  }

  // 10-12. Eventos exclusivos do MODO PRESIDENTE / DONO DE CLUBE!
  if (ownedClub) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'owner_fans_protest',
      category: 'presidente',
      title: 'Pressão da Torcida no CT!',
      speaker: 'Líder da Torcida Organizada',
      speakerRole: `Arquibancada • ${ownedClub.name}`,
      clubId: ownedClub.id,
      amount: 120_000,
      description: `Torcedores apareceram na porta do CT do ${ownedClub.name} cobrando mais raça, ingressos populares e comprometimento com o acesso/título!`,
      choices: [
        {
          id: 'open_gates',
          label: 'Promover treino aberto + ingresso popular',
          hint: '+14 Satisfação da Torcida, pequeno custo de bilheteria',
          tone: 'safe',
        },
        {
          id: 'bicho',
          label: 'Prometer "bicho" gordo ao elenco (R$ 120 mil do clube)',
          hint: 'Moral do elenco dispara + torcida vibra',
          tone: 'money',
        },
        {
          id: 'firm',
          label: 'Discurso firme: "Quem manda aqui sou eu!"',
          hint: '+Reputação pessoal, risco de perder apoio da torcida',
          tone: 'aggressive',
        },
      ],
    }));

    pool.push(() => ({
      id: uid('evt'),
      templateId: 'owner_naming_rights',
      category: 'presidente',
      title: 'Proposta de Patrocínio Máster!',
      speaker: 'Grupo Energia Brasil',
      speakerRole: 'Investidor Corporativo',
      clubId: ownedClub.id,
      amount: ownedClub.division === 1 ? 650_000 : 320_000,
      description: `Uma multinacional quer estampar a camisa do ${ownedClub.name} com um aporte imediato de ${formatMoney(ownedClub.division === 1 ? 650_000 : 320_000)} nos cofres do clube!`,
      choices: [
        {
          id: 'cash_now',
          label: 'Pegar todo o aporte no caixa do clube',
          hint: 'Fortalece finanças do clube para contratações',
          tone: 'money',
        },
        {
          id: 'weekly_boost',
          label: 'Converter em receita semanal recorrente',
          hint: 'Aumenta receita fixa do clube toda semana',
          tone: 'safe',
        },
        {
          id: 'split_agency',
          label: 'Cobrar 15% de intermediação para sua agência',
          hint: 'Dinheiro na sua conta pessoal, leve queda na torcida',
          tone: 'bold',
        },
      ],
    }));

    pool.push(() => ({
      id: uid('evt'),
      templateId: 'owner_conflict_press',
      category: 'presidente',
      title: 'Polêmica: Empresário e Presidente?',
      speaker: 'Mesa Redonda Nacional',
      speakerRole: 'Debate na TV',
      clubId: ownedClub.id,
      description: `Comentaristas questionam o fato de ${state.agent.name} comandar o ${ownedClub.name} e, ao mesmo tempo, gerir a agência ${state.agent.agencyName}. A CBF observa.`,
      choices: [
        {
          id: 'transparency',
          label: 'Publicar portal de transparência do clube',
          hint: '+Reputação e +Satisfação da torcida',
          tone: 'safe',
        },
        {
          id: 'clapback',
          label: 'Responder ao vivo: "O futebol moderno é assim!"',
          hint: 'Ganha muita mídia e influência',
          tone: 'bold',
        },
      ],
    }));
  }

  // V12 ANTI-REPETITION RULE: Never repeat ANY random event in the same season OR across last 14 events!
  const candidates = pool.map((fn) => fn()).filter((e) => !blockedTemplates.has(e.templateId));
  if (candidates.length === 0) return null;
  return pick(candidates);
}

export function resolveEventChoice(state: GameState, choiceId: string): GameState {
  const evt = state.activeEvent;
  if (!evt || evt.resolved) return state;

  const choice = evt.choices.find((c) => c.id === choiceId);
  if (!choice) return state;

  // Check affordability for agency cost choices
  if (choice.cost && choice.cost > state.agent.cash) {
    return state;
  }

  let cashDelta = 0;
  let repDelta = 0;
  let xpGain = 25;
  let extraScouts = 0;
  let players = [...state.players];
  let clubs = [...state.clubs];
  let offers = [...state.offers];
  let horses = [...state.horses];
  let partner = state.partner;
  let datingPool = state.datingPool;
  let divorcesDelta = 0;
  let corruptionDelta = 0;
  let clientsLostDelta = 0;
  let newStaff: AgencyStaffMember[] = [...(state.agent.staff ?? [])];
  let newChildren = [...(state.agent.children ?? [])];
  let openChildChatId: string | null = null;
  let clubStaffBonuses = { ...(state.clubStaffBonuses ?? {}) };
  let coachMarket = [...state.coachMarket];
  let rivalAgencies = [...state.rivalAgencies];
  let financeLogs = [...state.financeLogs];
  let news = [...state.news];
  let outcomeTitle = 'Decisão Tomada';
  let outcomeText = '';
  const tags: { label: string; positive: boolean }[] = [];

  const player = evt.playerId ? players.find((p) => p.id === evt.playerId) : undefined;
  const ownedClub = state.ownedClubId
    ? clubs.find((c) => c.id === state.ownedClubId)
    : undefined;

  const updatePlayer = (id: string, fn: (p: typeof players[number]) => typeof players[number]) => {
    players = players.map((p) => (p.id === id ? fn(p) : p));
  };

  switch (evt.templateId) {
    case 'rival_poaching': {
      const cost = evt.amount ?? 30_000;
      if (choiceId === 'bonus' && player) {
        cashDelta -= cost;
        updatePlayer(player.id, (p) => ({
          ...p,
          loyalty: clamp(p.loyalty + 20, 0, 100),
          morale: clamp(p.morale + 10, 0, 100),
        }));
        outcomeTitle = 'Lealdade Blindada!';
        outcomeText = `${player.name} recusou o rival na hora e jurou fidelidade à ${state.agent.agencyName}.`;
        tags.push({ label: `-${formatMoney(cost)}`, positive: false }, { label: '+20 Lealdade', positive: true });
      } else if (choiceId === 'talk' && player) {
        const ok = player.loyalty + state.agent.skills.influence * 5 >= 72;
        if (ok) {
          repDelta += 2;
          updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty + 10, 0, 100) }));
          outcomeTitle = 'Relação Fortalecida';
          outcomeText = `Sua conversa convenceu ${player.name} de que você realmente se importa com a carreira dele.`;
          tags.push({ label: '+10 Lealdade', positive: true }, { label: '+2 Reputação', positive: true });
        } else {
          updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty - 16, 0, 100) }));
          outcomeTitle = 'Dúvida no Ar...';
          outcomeText = `${player.name} ouviu, mas pareceu balançado pela oferta do rival. Fique de olho nele!`;
          tags.push({ label: '-16 Lealdade', positive: false });
        }
      } else if (player) {
        if (Math.random() < 0.55 + state.agent.skills.influence * 0.04) {
          repDelta += 4;
          updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty + 6, 0, 100) }));
          outcomeTitle = 'Rival Desmascarado!';
          outcomeText = `A imprensa comprou sua versão e queimou o empresário concorrente no mercado!`;
          tags.push({ label: '+4 Reputação', positive: true }, { label: '+6 Lealdade', positive: true });
        } else {
          repDelta -= 2;
          updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty - 10, 0, 100) }));
          outcomeTitle = 'Tiro Pela Culatra';
          outcomeText = `${player.name} não gostou de ver o nome dele envolvido em briga pública de bastidores.`;
          tags.push({ label: '-10 Lealdade', positive: false }, { label: '-2 Reputação', positive: false });
        }
      }
      break;
    }

    case 'nightclub_drama': {
      if (choiceId === 'crisis_pr' && player) {
        cashDelta -= 35_000;
        repDelta += 2;
        updatePlayer(player.id, (p) => ({ ...p, morale: clamp(p.morale + 5, 0, 100), loyalty: clamp(p.loyalty + 8, 0, 100) }));
        outcomeTitle = 'Crise Neutralizada';
        outcomeText = `Sua assessoria virou a narrativa com ação social no dia seguinte. O mercado nem sentiu!`;
        tags.push({ label: '-R$ 35 mil', positive: false }, { label: '+8 Lealdade', positive: true });
      } else if (choiceId === 'defend' && player) {
        repDelta -= 2;
        updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty + 14, 0, 100), form: clamp(p.form - 4, 0, 100) }));
        outcomeTitle = 'Blindagem ao Atleta';
        outcomeText = `Os comentaristas criticaram, mas ${player.name} ficou eternamente grato pelo seu apoio.`;
        tags.push({ label: '+14 Lealdade', positive: true }, { label: '-2 Reputação', positive: false });
      } else if (player) {
        repDelta += 3;
        updatePlayer(player.id, (p) => ({ ...p, morale: clamp(p.morale - 6, 0, 100), form: clamp(p.form + 7, 0, 100) }));
        outcomeTitle = 'Postura Profissional';
        outcomeText = `O clube elogiou sua firmeza. ${player.name} pediu desculpas e voltou voando aos treinos.`;
        tags.push({ label: '+3 Reputação', positive: true }, { label: '+7 Forma', positive: true });
      }
      break;
    }

    case 'sponsor_offer': {
      const val = evt.amount ?? 15_000;
      if (choiceId === 'accept_big' && player) {
        const lump = Math.round(val * 2.5);
        cashDelta += lump;
        repDelta -= 1;
        updatePlayer(player.id, (p) => ({ ...p, monthlySponsor: p.monthlySponsor + val }));
        outcomeTitle = 'Patrocínio Fechado!';
        outcomeText = `${player.name} fechou com a BetRelâmpago! Sua agência já embolsou ${formatMoney(lump)} de bônus inicial + renda recorrente.`;
        tags.push({ label: `+${formatMoney(lump)}`, positive: true }, { label: `+${formatMoney(val)}/mês patrocínio`, positive: true });
      } else if (choiceId === 'negotiate_clean' && player) {
        const smaller = Math.round(val * 0.6);
        const lump = Math.round(smaller * 1.5);
        cashDelta += lump;
        repDelta += 3;
        updatePlayer(player.id, (p) => ({
          ...p,
          monthlySponsor: p.monthlySponsor + smaller,
          morale: clamp(p.morale + 6, 0, 100),
        }));
        outcomeTitle = 'Marca de Prestígio';
        outcomeText = `Você garantiu contrato com uma fornecedora esportiva renomada — menos dinheiro imediato, muito mais prestígio!`;
        tags.push({ label: `+${formatMoney(lump)}`, positive: true }, { label: '+3 Reputação', positive: true });
      } else if (player) {
        updatePlayer(player.id, (p) => ({ ...p, form: clamp(p.form + 9, 0, 100), loyalty: clamp(p.loyalty + 5, 0, 100) }));
        outcomeTitle = 'Foco Total no Campo';
        outcomeText = `${player.name} respeitou sua orientação e focou 100% em evoluir dentro das quatro linhas.`;
        tags.push({ label: '+9 Forma', positive: true }, { label: '+5 Lealdade', positive: true });
      }
      break;
    }

    case 'press_leak': {
      if (choiceId === 'leak' && player) {
        if (Math.random() < 0.62 + state.agent.skills.influence * 0.03) {
          const boost = Math.round(player.marketValue * 0.14);
          updatePlayer(player.id, (p) => ({ ...p, marketValue: p.marketValue + boost, morale: clamp(p.morale + 8, 0, 100) }));
          outcomeTitle = 'Mercado Inflacionado!';
          outcomeText = `A notícia bombou nas redes! O valor de mercado de ${player.name} saltou ${formatMoney(boost)}!`;
          tags.push({ label: `+${formatMoney(boost)} Valor`, positive: true }, { label: '+8 Moral', positive: true });
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'bastidores',
              headline: `Olheiros europeus monitoram ${player.name}`,
              body: `Segundo informações de bastidores, o destaque agenciado por ${state.agent.name} entrou no radar do exterior e se valorizou.`,
            },
            ...news,
          ];
        } else {
          repDelta -= 3;
          outcomeTitle = 'Desmentido ao Vivo';
          outcomeText = `Outro jornalista desmentiu o rumor horas depois, arranhando um pouco a fama da agência.`;
          tags.push({ label: '-3 Reputação', positive: false });
        }
      } else if (choiceId === 'honest' && player) {
        repDelta += 2;
        updatePlayer(player.id, (p) => ({ ...p, morale: clamp(p.morale + 7, 0, 100) }));
        outcomeTitle = 'Entrevista Elogiada';
        outcomeText = `A imprensa destacou sua serenidade e o ótimo trabalho com ${player.name}.`;
        tags.push({ label: '+2 Reputação', positive: true }, { label: '+7 Moral', positive: true });
      } else {
        repDelta += 1;
        outcomeTitle = 'Trabalho Silencioso';
        outcomeText = `Diretores de clubes apreciam agentes discretos. Tudo sob controle.`;
        tags.push({ label: '+1 Reputação', positive: true });
      }
      break;
    }

    case 'personal_trainer': {
      if (choiceId === 'fund' && player) {
        cashDelta -= 45_000;
        const canGrow = player.ovr < player.pot;
        updatePlayer(player.id, (p) => ({
          ...p,
          ovr: canGrow ? p.ovr + 1 : p.ovr,
          form: clamp(p.form + 14, 0, 100),
          loyalty: clamp(p.loyalty + 18, 0, 100),
        }));
        outcomeTitle = canGrow ? 'Evolução Explosiva (+1 OVR)!' : 'Forma Física Impecável!';
        outcomeText = `O investimento rendeu frutos imediatos! ${player.name} está voando baixo nos treinos.`;
        tags.push(
          { label: '-R$ 45 mil', positive: false },
          { label: canGrow ? '+1 OVR' : '+14 Forma', positive: true },
          { label: '+18 Lealdade', positive: true }
        );
      } else if (choiceId === 'split' && player) {
        cashDelta -= 22_500;
        updatePlayer(player.id, (p) => ({
          ...p,
          form: clamp(p.form + 10, 0, 100),
          loyalty: clamp(p.loyalty + 8, 0, 100),
        }));
        outcomeTitle = 'Parceria Equilibrada';
        outcomeText = `${player.name} topou rachar os custos e melhorou bem o rendimento físico.`;
        tags.push({ label: '-R$ 22,5 mil', positive: false }, { label: '+10 Forma', positive: true });
      } else if (player) {
        updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty - 8, 0, 100), morale: clamp(p.morale - 6, 0, 100) }));
        outcomeTitle = 'Atleta Contrariado';
        outcomeText = `${player.name} aceitou, mas comentou com amigos que esperava mais apoio da agência.`;
        tags.push({ label: '-8 Lealdade', positive: false });
      }
      break;
    }

    case 'family_request': {
      if (choiceId === 'gift' && player) {
        cashDelta -= 40_000;
        updatePlayer(player.id, (p) => ({
          ...p,
          loyalty: clamp(p.loyalty + 22, 0, 100),
          morale: clamp(p.morale + 12, 0, 100),
        }));
        outcomeTitle = 'Gratidão Eterna';
        outcomeText = `A família ficou emocionada! ${player.name} disse que só sai da sua agência quando se aposentar.`;
        tags.push({ label: '-R$ 40 mil', positive: false }, { label: '+22 Lealdade', positive: true });
      } else if (choiceId === 'contract_link' && player) {
        cashDelta -= 40_000;
        updatePlayer(player.id, (p) => ({
          ...p,
          commissionPct: Math.min(20, p.commissionPct + 2),
          loyalty: clamp(p.loyalty + 5, 0, 100),
        }));
        outcomeTitle = 'Acordo Comercial Fechado';
        outcomeText = `Você ajudou a família e ainda elevou sua comissão sobre ${player.name} em +2%!`;
        tags.push({ label: '-R$ 40 mil', positive: false }, { label: '+2% Comissão', positive: true });
      } else if (player) {
        updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty - 7, 0, 100) }));
        outcomeTitle = 'Limites Profissionais';
        outcomeText = `Você explicou que prefere não misturar negócios e finanças pessoais.`;
        tags.push({ label: '-7 Lealdade', positive: false });
      }
      break;
    }

    case 'hidden_gem': {
      if (choiceId === 'sign_now') {
        cashDelta -= 55_000;
        const gem = createYouthProspect(null, 61, 68);
        gem.age = 17;
        gem.pot = randInt(82, 92);
        gem.isClient = true;
        gem.commissionPct = 15;
        gem.loyalty = 90;
        gem.scoutLevel = 2;
        players = [gem, ...players];
        repDelta += 3;
        xpGain += 30;
        outcomeTitle = `Joia Descoberta: ${gem.name}!`;
        outcomeText = `${gem.name} (${gem.position}, 17 anos, ${gem.ovr} OVR / ${gem.pot} POT) assinou exclusividade de 15% com sua agência! Já pode oferecê-lo a clubes.`;
        tags.push({ label: '-R$ 55 mil', positive: false }, { label: `Novo Cliente (${gem.pot} POT!)`, positive: true });
      } else if (choiceId === 'tip_club') {
        cashDelta += 30_000;
        repDelta += 1;
        outcomeTitle = 'Taxa de Indicação';
        outcomeText = `Um clube da Série B adorou a indicação e depositou R$ 30 mil na conta da agência.`;
        tags.push({ label: '+R$ 30 mil', positive: true });
      } else {
        outcomeTitle = 'Oportunidade Dispensada';
        outcomeText = `Você preferiu guardar o caixa para oportunidades mais maduras.`;
        tags.push({ label: 'Caixa preservado', positive: true });
      }
      break;
    }

    case 'podcast_invite': {
      if (choiceId === 'provocative') {
        if (Math.random() < 0.65) {
          repDelta += 6;
          xpGain += 25;
          outcomeTitle = 'Viralizou no Brasil Todo!';
          outcomeText = `Seus cortes bateram 3 milhões de visualizações! Sua marca cresceu muito no mercado.`;
          tags.push({ label: '+6 Reputação', positive: true }, { label: '+50 XP', positive: true });
        } else {
          repDelta -= 3;
          outcomeTitle = 'Polêmica Desnecessária';
          outcomeText = `Alguns dirigentes não gostaram do tom arrogante das suas declarações.`;
          tags.push({ label: '-3 Reputação', positive: false });
        }
      } else if (choiceId === 'professional') {
        repDelta += 3;
        xpGain += 25;
        outcomeTitle = 'Autoridade no Assunto';
        outcomeText = `Você passou credibilidade e chamou atenção de atletas e investidores.`;
        tags.push({ label: '+3 Reputação', positive: true }, { label: '+50 XP', positive: true });
      } else {
        players = players.map((p) =>
          p.isClient
            ? {
                ...p,
                morale: clamp(p.morale + 10, 0, 100),
                loyalty: clamp(p.loyalty + 8, 0, 100),
              }
            : p
        );
        outcomeTitle = 'Elenco Motivado!';
        outcomeText = `Todos os seus atletas adoraram ser elogiados ao vivo e retribuíram com mais confiança!`;
        tags.push({ label: '+10 Moral (todos clientes)', positive: true }, { label: '+8 Lealdade', positive: true });
      }
      break;
    }

    case 'president_dinner': {
      if (choiceId === 'host') {
        cashDelta -= 30_000;
        repDelta += 5;
        xpGain += 30;
        outcomeTitle = 'Portas Abertas na Elite!';
        outcomeText = `Você bancou um jantar memorável e agora tem o WhatsApp direto dos principais dirigentes.`;
        tags.push({ label: '-R$ 30 mil', positive: false }, { label: '+5 Reputação', positive: true });
      } else if (choiceId === 'pitch') {
        const fee = 45_000;
        cashDelta += fee;
        repDelta += 2;
        outcomeTitle = 'Consultoria Fechada';
        outcomeText = `Durante o jantar, você fechou uma consultoria pontual de mercado que rendeu R$ 45 mil.`;
        tags.push({ label: '+R$ 45 mil', positive: true }, { label: '+2 Reputação', positive: true });
      } else {
        extraScouts = 2;
        outcomeTitle = 'Olho no Campo';
        outcomeText = `Enquanto os outros jantavam, sua equipe analisou vídeos e liberou +2 ações de olheiro.`;
        tags.push({ label: '+2 Ações de Olheiro', positive: true });
      }
      break;
    }

    case 'owner_fans_protest': {
      if (ownedClub) {
        if (choiceId === 'open_gates') {
          clubs = clubs.map((c) =>
            c.id === ownedClub.id
              ? { ...c, cash: Math.max(0, c.cash - 35_000), fanSatisfaction: clamp(c.fanSatisfaction + 14, 0, 100) }
              : c
          );
          outcomeTitle = 'Paz com a Arquibancada';
          outcomeText = `A torcida lotou o treino aberto e voltou a cantar o nome do time!`;
          tags.push({ label: '+14 Torcida', positive: true }, { label: '-R$ 35 mil (Clube)', positive: false });
        } else if (choiceId === 'bicho') {
          clubs = clubs.map((c) =>
            c.id === ownedClub.id
              ? { ...c, cash: Math.max(0, c.cash - 120_000), fanSatisfaction: clamp(c.fanSatisfaction + 8, 0, 100) }
              : c
          );
          players = players.map((p) =>
            p.clubId === ownedClub.id ? { ...p, morale: clamp(p.morale + 14, 0, 100), form: clamp(p.form + 8, 0, 100) } : p
          );
          outcomeTitle = 'Vestiário Pegando Fogo!';
          outcomeText = `O elenco vibrou com a premiação extra e prometeu raça total nos próximos jogos.`;
          tags.push({ label: '+14 Moral do Elenco', positive: true }, { label: '-R$ 120 mil (Clube)', positive: false });
        } else {
          repDelta += 3;
          clubs = clubs.map((c) =>
            c.id === ownedClub.id
              ? { ...c, fanSatisfaction: clamp(c.fanSatisfaction - 8, 0, 100) }
              : c
          );
          outcomeTitle = 'Pulso Firme';
          outcomeText = `Você impôs autoridade como presidente, mas parte da arquibancada ficou chiando.`;
          tags.push({ label: '+3 Reputação', positive: true }, { label: '-8 Torcida', positive: false });
        }
      }
      break;
    }

    case 'owner_naming_rights': {
      const amount = evt.amount ?? 320_000;
      if (ownedClub) {
        if (choiceId === 'cash_now') {
          clubs = clubs.map((c) =>
            c.id === ownedClub.id ? { ...c, cash: c.cash + amount } : c
          );
          financeLogs = [
            {
              id: uid('fin'),
              season: state.season,
              week: state.week,
              label: 'Patrocínio Máster (Aporte)',
              amount,
              scope: 'club',
            },
            ...financeLogs,
          ];
          outcomeTitle = 'Cofres do Clube Reforçados!';
          outcomeText = `${formatMoney(amount)} entraram direto na conta do ${ownedClub.name}!`;
          tags.push({ label: `+${formatMoney(amount)} (Clube)`, positive: true });
        } else if (choiceId === 'weekly_boost') {
          const weeklyBoost = Math.round(amount / 18);
          clubs = clubs.map((c) =>
            c.id === ownedClub.id
              ? { ...c, weeklySponsor: c.weeklySponsor + weeklyBoost, fanSatisfaction: clamp(c.fanSatisfaction + 5, 0, 100) }
              : c
          );
          outcomeTitle = 'Receita Recorrente Garantida!';
          outcomeText = `O patrocínio vai injetar +${formatMoney(weeklyBoost)} por semana no ${ownedClub.name}!`;
          tags.push({ label: `+${formatMoney(weeklyBoost)}/sem (Clube)`, positive: true });
        } else {
          const cut = Math.round(amount * 0.15);
          const clubPart = amount - cut;
          cashDelta += cut;
          clubs = clubs.map((c) =>
            c.id === ownedClub.id
              ? { ...c, cash: c.cash + clubPart, fanSatisfaction: clamp(c.fanSatisfaction - 4, 0, 100) }
              : c
          );
          outcomeTitle = 'Lucro Duplo!';
          outcomeText = `Sua agência faturou ${formatMoney(cut)} de intermediação e o clube recebeu ${formatMoney(clubPart)}.`;
          tags.push({ label: `+${formatMoney(cut)} (Agência)`, positive: true }, { label: `+${formatMoney(clubPart)} (Clube)`, positive: true });
        }
      }
      break;
    }

    case 'owner_conflict_press': {
      if (ownedClub) {
        if (choiceId === 'transparency') {
          repDelta += 4;
          clubs = clubs.map((c) =>
            c.id === ownedClub.id
              ? { ...c, fanSatisfaction: clamp(c.fanSatisfaction + 7, 0, 100) }
              : c
          );
          outcomeTitle = 'Gestão Exemplar';
          outcomeText = `A transparência calou os críticos e rendeu elogios da imprensa especializada.`;
          tags.push({ label: '+4 Reputação', positive: true }, { label: '+7 Torcida', positive: true });
        } else {
          repDelta += 5;
          xpGain += 25;
          outcomeTitle = 'Personalidade Forte!';
          outcomeText = `Sua resposta virou manchete nacional e elevou ainda mais seu poder nos bastidores.`;
          tags.push({ label: '+5 Reputação', positive: true }, { label: '+50 XP', positive: true });
        }
      }
      break;
    }

    case 'player_alcohol_crisis': {
      if (player) {
        if (choiceId === 'rehab_vip') {
          cashDelta -= 65_000;
          repDelta += 3;
          updatePlayer(player.id, (p) => ({
            ...p,
            alcoholStatus: 'recovering',
            injuredWeeks: Math.max(p.injuredWeeks, 3),
            loyalty: clamp(p.loyalty + 25, 0, 100),
            morale: clamp(p.morale + 10, 0, 100),
          }));
          outcomeTitle = 'Tratamento de Ponta Iniciado!';
          outcomeText = `${player.name} aceitou a internação sigilosa na clínica VIP. Ficará 3 semanas fora, mas prometeu dar a volta por cima por você!`;
          tags.push(
            { label: '-R$ 65 mil', positive: false },
            { label: 'Em Recuperação', positive: true },
            { label: '+25 Lealdade', positive: true }
          );
        } else if (choiceId === 'family_therapy') {
          cashDelta -= 20_000;
          const ok = Math.random() < 0.55 + state.agent.skills.influence * 0.04;
          if (ok) {
            updatePlayer(player.id, (p) => ({
              ...p,
              alcoholStatus: 'recovering',
              loyalty: clamp(p.loyalty + 14, 0, 100),
            }));
            outcomeTitle = 'Apoio Familiar Funcionou!';
            outcomeText = `Com a família por perto e psicólogo semanal, ${player.name} começou a largar a bebida.`;
            tags.push({ label: '-R$ 20 mil', positive: false }, { label: 'Em Recuperação', positive: true }, { label: '+14 Lealdade', positive: true });
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              alcoholStatus: 'severe',
              form: clamp(p.form - 14, 20, 100),
            }));
            outcomeTitle = 'Recaída Preocupante';
            outcomeText = `A conversa não bastou — ${player.name} voltou a beber pesado e perdeu ritmo de jogo.`;
            tags.push({ label: '-R$ 20 mil', positive: false }, { label: 'Vício Grave', positive: false }, { label: '-14 Forma', positive: false });
          }
        } else if (choiceId === 'cover_up') {
          updatePlayer(player.id, (p) => ({
            ...p,
            alcoholStatus: 'severe',
            ovr: Math.max(52, p.ovr - 2),
            form: clamp(p.form - 20, 20, 100),
          }));
          repDelta -= 3;
          outcomeTitle = 'Problema Saiu do Controle!';
          outcomeText = `Acobertar piorou o quadro: ${player.name} perdeu 2 pontos de OVR e a imprensa começou a suspeitar!`;
          tags.push({ label: '-2 OVR', positive: false }, { label: 'Vício Grave', positive: false }, { label: '-3 Reputação', positive: false });
        } else {
          updatePlayer(player.id, (p) => ({ ...p, isClient: false }));
          repDelta += 1;
          outcomeTitle = 'Vínculo Encerrado';
          outcomeText = `Você optou por proteger a agência e encerrou a representação de ${player.name}.`;
          tags.push({ label: 'Atleta dispensado', positive: false }, { label: '+1 Reputação', positive: true });
        }
      }
      break;
    }

    case 'player_alcohol_recovery': {
      if (player) {
        const gainOvr = Math.min(2, Math.max(1, player.pot - player.ovr));
        updatePlayer(player.id, (p) => ({
          ...p,
          alcoholStatus: 'none',
          ovr: clamp(p.ovr + gainOvr, 50, 94),
          form: clamp(p.form + 18, 0, 100),
          morale: clamp(p.morale + 18, 0, 100),
          loyalty: 100,
          marketValue: Math.round(p.marketValue * 1.18),
        }));
        if (choiceId === 'public_story') {
          repDelta += 6;
          outcomeTitle = 'História Inspirou o País!';
          outcomeText = `O documentário sobre a volta por cima de ${player.name} emocionou milhões de torcedores. Seu nome foi aplaudido no futebol inteiro!`;
          tags.push({ label: `+${gainOvr} OVR`, positive: true }, { label: '+6 Reputação', positive: true }, { label: 'Curado!', positive: true });
        } else {
          repDelta += 2;
          outcomeTitle = 'Renascido em Campo!';
          outcomeText = `${player.name} superou o vício com discrição e voltou voando nos gramados!`;
          tags.push({ label: `+${gainOvr} OVR`, positive: true }, { label: 'Lealdade 100%', positive: true }, { label: 'Curado!', positive: true });
        }
      }
      break;
    }

    case 'cheat_discovered': {
      const p = partner;
      const alimony = evt.amount ?? 120_000;
      const isMarried = p?.status === 'casada';

      if (choiceId === 'beg_gift' && p) {
        const giftCost = Math.round(alimony * 0.45);
        cashDelta -= giftCost;
        const forgiveChance = Math.max(0.18, 0.85 - p.jealousy / 120);
        if (Math.random() < forgiveChance) {
          partner = { ...p, affection: 32, suspicion: 45, unexposedCheats: 0 };
          outcomeTitle = 'Perdoado por um Fio!';
          outcomeText = `Depois de muita briga e um presente caríssimo, ${p.name} aceitou te dar uma ÚLTIMA chance. Mas ela está de olho em cada passo seu!`;
          tags.push({ label: `-${formatMoney(giftCost)}`, positive: false }, { label: 'Relação salva', positive: true });
        } else {
          const splitCost = isMarried ? alimony : 0;
          cashDelta -= splitCost;
          repDelta -= 6;
          if (isMarried) divorcesDelta += 1;
          partner = null;
          datingPool = generateDatingPool();
          outcomeTitle = isMarried ? 'Divórcio Litigioso!' : 'Ela Não Perdoou!';
          outcomeText = `${p.name} jogou o presente no chão, anunciou o fim nas redes sociais${
            isMarried ? ` e levou ${formatMoney(splitCost)} na Justiça!` : ' e queimou sua imagem!'
          }`;
          tags.push(
            { label: `-${formatMoney(giftCost + splitCost)}`, positive: false },
            { label: '-6 Reputação', positive: false },
            { label: isMarried ? 'Divorciado' : 'Solteiro', positive: false }
          );
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'vida' as const,
              highlight: true,
              headline: `💥 ESCÂNDALO: ${p.name} expõe traição de ${state.agent.name}!`,
              body: `A separação do empresário virou o assunto mais comentado da semana nos portais de celebridades e esporte.`,
            },
            ...news,
          ];
        }
      } else if (choiceId === 'deny' && p) {
        const gaslightOk = Math.random() < 0.15 + state.agent.skills.influence * 0.03;
        if (gaslightOk) {
          partner = { ...p, affection: clamp(p.affection - 20, 15, 100), suspicion: 80, unexposedCheats: 0 };
          outcomeTitle = 'Você Enganou... Por Enquanto';
          outcomeText = `Com muita lábia você inventou uma desculpa convincente, mas ${p.name} continua extremamente desconfiada!`;
          tags.push({ label: 'Desconfiança 80%', positive: false });
        } else {
          const heavySplit = isMarried ? Math.round(alimony * 1.25) : 40_000;
          cashDelta -= heavySplit;
          repDelta -= 12;
          if (isMarried) divorcesDelta += 1;
          partner = null;
          datingPool = generateDatingPool();
          outcomeTitle = 'Escândalo Nacional!';
          outcomeText = `A mentira só enfureceu ainda mais ${p.name}! Ela vazou prints, áudios e cobrou ${formatMoney(heavySplit)} na Justiça!`;
          tags.push(
            { label: `-${formatMoney(heavySplit)}`, positive: false },
            { label: '-12 Reputação', positive: false }
          );
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'vida' as const,
              highlight: true,
              headline: `🚨 BARRACO! Áudios expõem traição de ${state.agent.name}`,
              body: `Empresário sofre baque milionário na partilha de bens e forte desgaste de imagem.`,
            },
            ...news,
          ];
        }
      } else if (p) {
        const splitCost = isMarried ? alimony : 0;
        cashDelta -= splitCost;
        repDelta -= 3;
        if (isMarried) divorcesDelta += 1;
        partner = null;
        datingPool = generateDatingPool();
        outcomeTitle = isMarried ? 'Divórcio Assinado' : 'Relacionamento Encerrado';
        outcomeText = isMarried
          ? `Você assumiu o erro e assinou o divórcio amigável com ${p.name}, pagando ${formatMoney(splitCost)} na partilha.`
          : `Vocês terminaram sem barraco público. Você voltou a ficar solteiro.`;
        tags.push(
          ...(splitCost > 0 ? [{ label: `-${formatMoney(splitCost)}`, positive: false }] : []),
          { label: '-3 Reputação', positive: false }
        );
      }
      break;
    }

    case 'europe_scout_visit': {
      const euro = state.europeClubs.find((ec) => ec.id === evt.clubId);
      if (player && euro) {
        const makeOffer = () => {
          const fee = Math.round((player.marketValue * 1.55) / 100_000) * 100_000;
          const newOffer: Offer = {
            id: uid('off'),
            kind: 'europe_transfer',
            playerId: player.id,
            fromClubId: player.clubId,
            toClubId: euro.id,
            isEurope: true,
            transferFee: fee,
            monthlyWage: Math.max(260_000, Math.round((player.monthlyWage * 2.4) / 10_000) * 10_000),
            contractSeasons: 4,
            signOnBonus: Math.max(150_000, Math.round((fee * 0.06) / 25_000) * 25_000),
            commissionPct: player.commissionPct,
            expiresWeek: state.week + 4,
            createdWeek: state.week,
          };
          offers = [newOffer, ...offers];
        };

        if (choiceId === 'vip_pitch') {
          cashDelta -= 35_000;
          makeOffer();
          repDelta += 3;
          outcomeTitle = `Proposta Europeia na Mesa!`;
          outcomeText = `O ${euro.name} ficou encantado e enviou uma proposta milionária oficial por ${player.name}! Confira na aba Mercado → Propostas!`;
          tags.push({ label: '-R$ 35 mil', positive: false }, { label: `Oferta do ${euro.shortName}!`, positive: true });
        } else if (choiceId === 'direct_meeting') {
          if (Math.random() < 0.65) {
            makeOffer();
            outcomeTitle = 'Eles Mordem a Isca!';
            outcomeText = `O ${euro.name} aprovou os números e enviou proposta oficial por ${player.name} na aba Mercado!`;
            tags.push({ label: `Oferta Europeia!`, positive: true });
          } else {
            updatePlayer(player.id, (p) => ({ ...p, marketValue: Math.round(p.marketValue * 1.1) }));
            outcomeTitle = 'No Radar Europeu';
            outcomeText = `O olheiro gostou e prometeu voltar na próxima janela. Só o rumor já valorizou o passe em +10%!`;
            tags.push({ label: '+10% Valor de Mercado', positive: true });
          }
        } else {
          updatePlayer(player.id, (p) => ({ ...p, marketValue: Math.round(p.marketValue * 1.08), morale: clamp(p.morale + 6, 0, 100) }));
          outcomeTitle = 'Valorização Estratégica';
          outcomeText = `Segurar a joia aumentou o desejo do mercado. ${player.name} se valorizou!`;
          tags.push({ label: '+8% Valor', positive: true });
        }
      }
      break;
    }

    case 'betting_scandal': {
      if (choiceId === 'report_cbf' && player) {
        repDelta += 6;
        updatePlayer(player.id, (p) => ({ ...p, morale: clamp(p.morale + 10, 0, 100) }));
        outcomeTitle = 'Exemplo de Integridade!';
        outcomeText = `A CBF elogiou publicamente sua denúncia. Sua credibilidade disparou entre clubes e patrocinadores!`;
        tags.push({ label: '+6 Reputação', positive: true }, { label: '+10 Moral', positive: true });
      } else if (choiceId === 'block_ignore' && player) {
        repDelta += 2;
        updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty + 6, 0, 100) }));
        outcomeTitle = 'Longe de Encrenca';
        outcomeText = `Você orientou ${player.name} a ficar longe de aliciadores. Tudo seguro.`;
        tags.push({ label: '+2 Reputação', positive: true }, { label: '+6 Lealdade', positive: true });
      } else if (player) {
        if (Math.random() < 0.42) {
          cashDelta += 180_000;
          outcomeTitle = 'Dinheiro Sujo no Bolso...';
          outcomeText = `Ninguém percebeu o cartão suspeito e R$ 180 mil caíram na sua conta. Mas isso pode cobrar caro um dia.`;
          tags.push({ label: '+R$ 180 mil', positive: true });
        } else {
          cashDelta -= 220_000;
          repDelta -= 18;
          updatePlayer(player.id, (p) => ({ ...p, injuredWeeks: 4, morale: clamp(p.morale - 25, 10, 100), loyalty: clamp(p.loyalty - 30, 5, 100) }));
          outcomeTitle = '🚨 OPERAÇÃO POLICIAL!';
          outcomeText = `O esquema foi grampeado! Multa pesadíssima de R$ 220 mil, suspensão de 4 semanas para ${player.name} e queda brutal na sua reputação!`;
          tags.push({ label: '-R$ 220 mil Multa', positive: false }, { label: '-18 Reputação', positive: false });
        }
      }
      break;
    }

    case 'national_team_call': {
      if (player) {
        if (choiceId === 'monetize_call') {
          cashDelta += 140_000;
          repDelta += 5;
          updatePlayer(player.id, (p) => ({
            ...p,
            marketValue: Math.round(p.marketValue * 1.18),
            monthlySponsor: p.monthlySponsor + 18_000,
          }));
          outcomeTitle = 'Fenômeno de Marketing!';
          outcomeText = `A convocação de ${player.name} rendeu R$ 140 mil imediatos em ações e +18% de valorização!`;
          tags.push({ label: '+R$ 140 mil', positive: true }, { label: '+18% Passe', positive: true }, { label: '+5 Reputação', positive: true });
        } else {
          repDelta += 4;
          updatePlayer(player.id, (p) => ({
            ...p,
            ovr: p.ovr < p.pot ? p.ovr + 1 : p.ovr,
            form: 95,
            marketValue: Math.round(p.marketValue * 1.15),
          }));
          outcomeTitle = 'Brilhou com a Amarelinha!';
          outcomeText = `${player.name} voltou da Seleção voando baixo (+1 OVR e forma máxima)!`;
          tags.push({ label: '+1 OVR', positive: true }, { label: '+15% Passe', positive: true });
        }
      }
      break;
    }

    case 'agency_flash_deal': {
      if (choiceId === 'sign_flash') {
        cashDelta += 75_000;
        repDelta += 3;
        outcomeTitle = 'Campanha de Sucesso!';
        outcomeText = `Você estampou revistas de negócios e recebeu R$ 75 mil da Grife Milano!`;
        tags.push({ label: '+R$ 75 mil', positive: true }, { label: '+3 Reputação', positive: true });
      } else {
        cashDelta += 45_000;
        repDelta += 2;
        players = players.map((p) =>
          p.isClient
            ? { ...p, morale: clamp(p.morale + 8, 0, 100), loyalty: clamp(p.loyalty + 5, 0, 100) }
            : p
        );
        outcomeTitle = 'Agência Unida no Holofote!';
        outcomeText = `Seus atletas adoraram participar do ensaio de luxo — mais caixa e vestiário feliz!`;
        tags.push({ label: '+R$ 45 mil', positive: true }, { label: '+8 Moral (todos)', positive: true });
      }
      break;
    }

    case 'horse_vip_auction': {
      if (choiceId === 'buy_horse_deal') {
        cashDelta -= 160_000;
        horses = [
          {
            id: uid('hrs'),
            name: 'Soberano Imperial',
            breed: 'Puro-Sangue Inglês',
            age: 3,
            peakStartAge: 3,
            peakEndAge: 5,
            maxAge: 7,
            peakYears: 3,
            speed: 78,
            stamina: 76,
            potential: 94,
            value: 340_000,
            wins: 1,
            races: 2,
            trainedThisWeek: false,
            racedThisWeek: false,
            mood: 92,
          },
          ...horses,
        ];
        outcomeTitle = 'Potro Prodígio no Haras!';
        outcomeText = `Você arrematou Soberano Imperial (Potencial 94, valor real R$ 340 mil)! Coloque-o para treinar na aba Império → Haras!`;
        tags.push({ label: '-R$ 160 mil', positive: false }, { label: 'Cavalo POT 94!', positive: true });
      } else {
        outcomeTitle = 'Lance Passado';
        outcomeText = `Você segurou o caixa para investir no futebol.`;
        tags.push({ label: 'Caixa preservado', positive: true });
      }
      break;
    }

    case 'press_conference_coach': {
      if (player) {
        if (choiceId === 'diplomatic') {
          repDelta += 3;
          updatePlayer(player.id, (p) => ({
            ...p,
            morale: clamp(p.morale + 10, 0, 100),
            loyalty: clamp(p.loyalty + 8, 0, 100),
            marketValue: Math.round(p.marketValue * 1.06),
          }));
          outcomeTitle = 'Coletiva Impecável!';
          outcomeText = `${player.name} repetiu exatamente o que você orientou! Os comentaristas aplaudiram a maturidade e a torcida abraçou o jogador!`;
          tags.push({ label: '+10 Moral', positive: true }, { label: '+3 Reputação', positive: true }, { label: '+6% Valor', positive: true });
        } else if (choiceId === 'arrogant_bad') {
          repDelta -= 4;
          updatePlayer(player.id, (p) => ({
            ...p,
            morale: clamp(p.morale - 18, 10, 100),
            form: clamp(p.form - 10, 20, 100),
            loyalty: clamp(p.loyalty - 14, 5, 100),
            marketValue: Math.round(p.marketValue * 0.88),
          }));
          outcomeTitle = '💥 O Jogador se Complicou ao Vivo!';
          outcomeText = `A fala pegou MUITO mal! A diretoria multou ${player.name}, a torcida vaiou nas redes e ele te culpou pelo conselho desastroso!`;
          tags.push(
            { label: '-18 Moral', positive: false },
            { label: '-12% Valor', positive: false },
            { label: '-14 Lealdade', positive: false },
            { label: '-4 Reputação', positive: false }
          );
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'bastidores' as const,
              highlight: true,
              headline: `🎙️ POLÊMICA! ${player.name} dispara na coletiva e irrita diretoria`,
              body: `Declaração infeliz mal assessorada derrubou o clima do atleta no clube e gerou multa interna.`,
            },
            ...news,
          ];
        } else {
          if (Math.random() < 0.54 + state.agent.skills.influence * 0.03) {
            repDelta += 4;
            updatePlayer(player.id, (p) => ({
              ...p,
              form: clamp(p.form + 12, 0, 100),
              morale: clamp(p.morale + 12, 0, 100),
              marketValue: Math.round(p.marketValue * 1.15),
            }));
            outcomeTitle = '🔥 Viralizou como Mito!';
            outcomeText = `A frase ousada de ${player.name} bateu 5 milhões de views! Torcida foi à loucura e o passe valorizou +15%!`;
            tags.push({ label: '+15% Valor', positive: true }, { label: '+12 Forma', positive: true }, { label: '+4 Reputação', positive: true });
          } else {
            repDelta -= 3;
            updatePlayer(player.id, (p) => ({
              ...p,
              morale: clamp(p.morale - 12, 10, 100),
              loyalty: clamp(p.loyalty - 8, 10, 100),
            }));
            outcomeTitle = 'Virou Meme Negativo!';
            outcomeText = `A imprensa detonou a marra de ${player.name} e a pressão em cima dele triplicou!`;
            tags.push({ label: '-12 Moral', positive: false }, { label: '-3 Reputação', positive: false });
          }
        }
      }
      break;
    }

    case 'match_fixing_throw': {
      if (player) {
        const encrypted = hasEncryptedPhone(state);
        if (choiceId === 'accept_throw' || choiceId === 'demand_more') {
          const payout = choiceId === 'demand_more' ? 580_000 : 380_000;
          const heat = (choiceId === 'demand_more' ? 40 : 28) * (encrypted ? 0.65 : 1);
          const playerAgrees = player.personality !== 'Profissional' || Math.random() < 0.4;

          if (playerAgrees) {
            cashDelta += payout;
            corruptionDelta += Math.round(heat);
            updatePlayer(player.id, (p) => ({
              ...p,
              sabotageNextMatch: true,
              morale: clamp(p.morale - 10, 10, 100),
            }));
            outcomeTitle = '🕶️ Esquema de "Corpo Mole" Fechado!';
            outcomeText = `${formatMoney(payout)} caíram via conta laranja. ${player.name} vai fazer corpo mole na próxima partida para prejudicar o time! Cuidado com a Polícia Federal!`;
            tags.push(
              { label: `+${formatMoney(payout)}`, positive: true },
              { label: `+${Math.round(heat)}% Risco PF`, positive: false }
            );
          } else {
            repDelta -= 5;
            corruptionDelta += 14;
            updatePlayer(player.id, (p) => ({
              ...p,
              loyalty: clamp(p.loyalty - 35, 5, 100),
            }));
            outcomeTitle = 'Atleta Recusou Sujar a Carreira!';
            outcomeText = `${player.name} ficou indignado com seu pedido de corpo mole e ameaçou te denunciar!`;
            tags.push({ label: '-35 Lealdade', positive: false }, { label: '-5 Reputação', positive: false });
          }
        } else {
          repDelta += 7;
          corruptionDelta -= 20;
          outcomeTitle = 'Denúncia Aplaudida!';
          outcomeText = `Você entregou o emissário às autoridades. O futebol brasileiro reconheceu sua integridade!`;
          tags.push({ label: '+7 Reputação', positive: true }, { label: 'Risco PF reduzido', positive: true });
        }
      }
      break;
    }

    case 'federal_police_raid': {
      if (choiceId === 'bribe_delegate_now') {
        const accepted = Math.random() < clamp(0.62 + state.agent.skills.influence * 0.02, 0.55, 0.9);
        if (accepted) {
          cashDelta -= 180_000;
          corruptionDelta = -(state.agent.corruptionRisk ?? 50);
          outcomeTitle = '🕵️ Mandado Engavetado no Sigilo!';
          outcomeText = `O delegado aceitou a mala de R$ 180 mil, "extraviou" os grampos e encerrou a diligência sem nenhum jornalista ficar sabendo!`;
          tags.push({ label: '-R$ 180 mil', positive: false }, { label: 'Risco PF Zerado!', positive: true });
        } else {
          cashDelta -= 420_000;
          repDelta -= 18;
          corruptionDelta = -(state.agent.corruptionRisk ?? 50);
          outcomeTitle = '🚨 Tentativa de Suborno Flagrada!';
          outcomeText = `O delegado gravou sua proposta de propina! Multa brutal de R$ 420 mil e manchete negativa no país inteiro!`;
          tags.push({ label: '-R$ 420 mil', positive: false }, { label: '-18 Reputação', positive: false });
        }
      } else if (choiceId === 'top_lawyers') {
        cashDelta -= 320_000;
        corruptionDelta = -(state.agent.corruptionRisk ?? 50);
        outcomeTitle = 'Inquérito Arquivado!';
        outcomeText = `Os advogados encontraram nulidades no grampo e encerraram a investigação. Sua ficha voltou a ficar limpa, mas custou caro!`;
        tags.push({ label: '-R$ 320 mil', positive: false }, { label: 'Risco PF Zerado', positive: true });
      } else if (choiceId === 'plea_deal') {
        cashDelta -= 90_000;
        repDelta -= 12;
        corruptionDelta = -(state.agent.corruptionRisk ?? 50);
        outcomeTitle = 'Delação Assinada';
        outcomeText = `Você evitou punição maior entregando outros contatos, mas sua fama no mercado ficou muito arranhada.`;
        tags.push({ label: '-R$ 90 mil', positive: false }, { label: '-12 Reputação', positive: false });
      } else {
        const fine = 450_000;
        cashDelta -= fine;
        repDelta -= 22;
        corruptionDelta = -(state.agent.corruptionRisk ?? 50);
        outcomeTitle = '🚨 Condenado no STJD!';
        outcomeText = `A defesa falhou! Multa pesadíssima de ${formatMoney(fine)} e escândalo em todos os telejornais!`;
        tags.push({ label: `-${formatMoney(fine)}`, positive: false }, { label: '-22 Reputação', positive: false });
      }
      break;
    }

    case 'fired_from_giant': {
      outcomeTitle = 'Recomeço do Zero';
      outcomeText = `Você fechou as portas da diretoria e abriu novamente seu Home Office. Hora de dar a volta por cima no mercado da bola!`;
      tags.push({ label: 'Agência Reaberta (Nv.1)', positive: true });
      break;
    }

    case 'low_wage_complaint': {
      if (player) {
        const compBonus = evt.amount ?? 30_000;
        if (choiceId === 'cut_commission') {
          updatePlayer(player.id, (p) => ({
            ...p,
            commissionPct: Math.max(5, p.commissionPct - 3),
            loyalty: clamp(p.loyalty + 6, 0, 100),
            morale: clamp(p.morale + 5, 0, 100),
          }));
          outcomeTitle = 'Crise Contornada';
          outcomeText = `Você abriu mão de 3% da sua comissão futura. ${player.name} reconheceu o gesto e decidiu continuar na ${state.agent.agencyName}.`;
          tags.push({ label: '-3% Comissão', positive: false }, { label: 'Contrato mantido!', positive: true });
        } else if (choiceId === 'pay_out_pocket') {
          cashDelta -= compBonus;
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty + 15, 0, 100),
            morale: clamp(p.morale + 12, 0, 100),
          }));
          outcomeTitle = 'Bônus Compensatório Pago!';
          outcomeText = `${player.name} ficou impressionado por você tirar ${formatMoney(compBonus)} do próprio bolso e reforçou a parceria!`;
          tags.push({ label: `-${formatMoney(compBonus)}`, positive: false }, { label: '+15 Lealdade', positive: true });
        } else {
          // High risk of terminating contract with the agency!
          const resignChance =
            player.personality === 'Estrela' || player.personality === 'Ambicioso'
              ? 0.82
              : 0.62;
          if (Math.random() < resignChance) {
            clientsLostDelta += 1;
            repDelta -= 3;
            updatePlayer(player.id, (p) => ({ ...p, isClient: false, loyalty: 20 }));
            offers = offers.filter((o) => o.playerId !== player.id);
            outcomeTitle = '💥 RESCISÃO COM SUA AGÊNCIA!';
            outcomeText = `Faltou jogo de cintura! ${player.name} disse que você só pensa na própria comissão e RESCINDIU contrato com a ${state.agent.agencyName}!`;
            tags.push({ label: 'Perdeu o Cliente!', positive: false }, { label: '-3 Reputação', positive: false });
            news = [
              {
                id: uid('news'),
                season: state.season,
                week: state.week,
                category: 'bastidores' as const,
                highlight: true,
                headline: `💥 ${player.name} rompe com ${state.agent.name} após salário abaixo do esperado!`,
                body: `Insatisfeito com os valores fechados em seu último contrato, o atleta anunciou saída da ${state.agent.agencyName}.`,
              },
              ...news,
            ];
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              loyalty: clamp(p.loyalty - 25, 10, 100),
              morale: clamp(p.morale - 15, 10, 100),
            }));
            outcomeTitle = 'Ficou, Mas Muito Insatisfeito';
            outcomeText = `${player.name} engoliu a seco desta vez, mas a relação ficou por um fio (-25 Lealdade).`;
            tags.push({ label: '-25 Lealdade', positive: false }, { label: '-15 Moral', positive: false });
          }
        }
      }
      break;
    }

    case 'agent_live_interview': {
      if (choiceId === 'confirm_hype') {
        repDelta += 3;
        if (player) {
          updatePlayer(player.id, (p) => ({
            ...p,
            marketValue: Math.round(p.marketValue * 1.12),
            morale: clamp(p.morale + 7, 0, 100),
          }));
        }
        outcomeTitle = 'Incendiou o Mercado da Bola!';
        outcomeText = `Sua entrevista ao vivo virou capa de todos os portais esportivos! Os rumores valorizaram seus ativos na hora!`;
        tags.push(
          { label: '+3 Reputação', positive: true },
          ...(player ? [{ label: `+12% Passe (${player.name.split(' ')[0]})`, positive: true }] : [])
        );
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'bastidores' as const,
            highlight: true,
            headline: `📺 "${state.agent.name} agita mercado ao vivo e confirma sondagens!"`,
            body: `Declaração do empresário repercutiu em todo o país e aqueceu rumores para a próxima janela.`,
          },
          ...news,
        ];
      } else if (choiceId === 'deny_classy') {
        repDelta += 4;
        xpGain += 20;
        outcomeTitle = 'Postura de Executivo';
        outcomeText = `Dirigentes elogiaram sua elegância e ética diante das câmeras!`;
        tags.push({ label: '+4 Reputação', positive: true }, { label: '+45 XP', positive: true });
      } else {
        if (Math.random() < 0.58 + state.agent.skills.influence * 0.03) {
          repDelta += 6;
          xpGain += 30;
          outcomeTitle = 'Frase Viralizou no País!';
          outcomeText = `Sua confiança intimidou rivais e elevou o patamar da ${state.agent.agencyName}!`;
          tags.push({ label: '+6 Reputação', positive: true }, { label: '+55 XP', positive: true });
        } else {
          repDelta -= 3;
          outcomeTitle = 'Repercussão Negativa';
          outcomeText = `Comentaristas acharam a declaração arrogante demais e criticaram sua postura.`;
          tags.push({ label: '-3 Reputação', positive: false });
        }
      }
      break;
    }

    case 'rumor_mill_exclusive': {
      if (choiceId === 'feed_rumor') {
        repDelta += 4;
        players = players.map((p) =>
          p.isClient ? { ...p, marketValue: Math.round(p.marketValue * 1.06) } : p
        );
        outcomeTitle = 'Rumores Bombando!';
        outcomeText = `A matéria especial valorizou toda a carteira da ${state.agent.agencyName} em +6%!`;
        tags.push({ label: '+4 Reputação', positive: true }, { label: '+6% Valor (Carteira)', positive: true });
      } else if (choiceId === 'paid_column') {
        cashDelta += 40_000;
        repDelta += 2;
        outcomeTitle = 'Exclusiva Bem Paga!';
        outcomeText = `Você faturou R$ 40 mil de cachê e promoveu sua marca para milhões de torcedores.`;
        tags.push({ label: '+R$ 40 mil', positive: true }, { label: '+2 Reputação', positive: true });
      } else {
        extraScouts = 1;
        outcomeTitle = 'Foco no Trabalho';
        outcomeText = `Você manteve sigilo total e liberou +1 ação de olheiro para sua equipe.`;
        tags.push({ label: '+1 Ação Olheiro', positive: true });
      }
      break;
    }

    case 'player_retirement_decision': {
      if (player) {
        if (choiceId === 'convince_play') {
          const ok = Math.random() < 0.55 + state.agent.skills.negotiation * 0.04 + (player.loyalty / 300);
          if (ok) {
            updatePlayer(player.id, (p) => ({
              ...p,
              retirementDelayed: true,
              morale: clamp(p.morale + 14, 0, 100),
              loyalty: clamp(p.loyalty + 12, 0, 100),
            }));
            outcomeTitle = '🔥 "Mais Uma Temporada, Chefe!"';
            outcomeText = `Suas palavras reacenderam a chama competitiva de ${player.name}! Ele decidiu adiar a aposentadoria e jogar mais 1 ano!`;
            tags.push({ label: '+1 Temporada Ativo!', positive: true }, { label: '+14 Moral', positive: true });
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              retired: true,
              isClient: false,
              clubId: null,
            }));
            outcomeTitle = 'Decisão Irrevogável';
            outcomeText = `${player.name} agradeceu o carinho, mas disse que o corpo chegou ao limite e anunciou sua aposentadoria oficial.`;
            tags.push({ label: 'Aposentou-se', positive: false });
          }
        } else if (choiceId === 'promise_coach_staff') {
          const targetClubId = player.clubId ?? state.ownedClubId ?? state.executivePresidency?.clubId;
          if (targetClubId) {
            clubStaffBonuses[targetClubId] = (clubStaffBonuses[targetClubId] ?? 0) + 2;
          }
          // Also becomes an available coach on the coach market!
          coachMarket = [
            {
              id: uid('coach'),
              name: player.name,
              rating: clamp(player.ovr - 4, 68, 86),
              style: 'Formador' as const,
              monthlyWage: Math.max(25_000, Math.round(player.monthlyWage * 0.45)),
              morale: 92,
            },
            ...coachMarket,
          ].slice(0, 6);
          updatePlayer(player.id, (p) => ({
            ...p,
            retired: true,
            isClient: false,
            clubId: null,
          }));
          repDelta += 5;
          outcomeTitle = '📋 Novo Membro da Comissão Técnica!';
          outcomeText = `${player.name} pendurou as chuteiras emocionado para iniciar carreira na comissão técnica (+2 força de comissão para o clube e disponível como técnico no mercado)!`;
          tags.push(
            { label: '+2 Bônus Comissão', positive: true },
            { label: 'Novo Técnico!', positive: true },
            { label: '+5 Reputação', positive: true }
          );
        } else if (choiceId === 'hire_agency_staff') {
          cashDelta -= 45_000;
          const role =
            Math.random() < 0.5 ? ('Olheiro Ex-Atleta' as const) : ('Ajudante de Negociação' as const);
          newStaff = [
            {
              id: uid('stf'),
              name: player.name,
              role,
              bonusText:
                role === 'Olheiro Ex-Atleta'
                  ? '+1 ação de olheiro toda semana'
                  : '+1 Negociação e +4 paciência na mesa',
              weeklySalary: 7_500,
              hiredSeason: state.season,
            },
            ...newStaff,
          ];
          updatePlayer(player.id, (p) => ({
            ...p,
            retired: true,
            isClient: false,
            clubId: null,
          }));
          repDelta += 6;
          outcomeTitle = `🤝 ${player.name} Agora Trabalha na Sua Empresa!`;
          outcomeText = `O ex-jogador encerrou a carreira nos gramados e assumiu como ${role} na ${state.agent.agencyName}!`;
          tags.push(
            { label: '-R$ 45 mil', positive: false },
            { label: `Staff: ${role}`, positive: true },
            { label: '+6 Reputação', positive: true }
          );
        } else {
          updatePlayer(player.id, (p) => ({
            ...p,
            retired: true,
            isClient: false,
            clubId: null,
          }));
          repDelta += 5;
          outcomeTitle = '🏟️ Jogo de Despedida Histórico!';
          outcomeText = `Estádio lotado e aplausos de pé para ${player.name}! Uma despedida digna de ídolo.`;
          tags.push({ label: '+5 Reputação', positive: true }, { label: 'Lenda Aposentada', positive: true });
        }
      }
      break;
    }

    case 'rival_war_retaliation': {
      if (player) {
        if (choiceId === 'counter_bonus') {
          cashDelta -= 45_000;
          updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty + 18, 0, 100) }));
          outcomeTitle = 'Ataque Neutralizado!';
          outcomeText = `Você cobriu a investida rival e blindou ${player.name} na ${state.agent.agencyName}!`;
          tags.push({ label: '-R$ 45 mil', positive: false }, { label: '+18 Lealdade', positive: true });
        } else if (choiceId === 'truce_talk') {
          rivalAgencies = rivalAgencies.map((r) => ({
            ...r,
            rivalry: clamp(r.rivalry - 25, 0, 100),
          }));
          outcomeTitle = 'Trégua nos Bastidores';
          outcomeText = `As agências concordaram em baixar a guarda e respeitar as carteiras por enquanto.`;
          tags.push({ label: '-25 Rivalidade', positive: true });
        } else {
          if (Math.random() < 0.52 + state.agent.skills.influence * 0.03) {
            repDelta += 5;
            outcomeTitle = 'Você Ganhou a Guerra na Mídia!';
            outcomeText = `Sua resposta dura colocou o rival na defensiva e rendeu respeito no mercado!`;
            tags.push({ label: '+5 Reputação', positive: true });
          } else {
            updatePlayer(player.id, (p) => ({ ...p, loyalty: clamp(p.loyalty - 16, 10, 100) }));
            repDelta -= 2;
            outcomeTitle = 'Desgaste nos Bastidores';
            outcomeText = `A troca de farpas incomodou ${player.name} e clubes parceiros.`;
            tags.push({ label: '-16 Lealdade', positive: false }, { label: '-2 Reputação', positive: false });
          }
        }
      }
      break;
    }

    // ==================== V7 NEW EVENT HANDLERS ====================
    case 'club_member_election': {
      const targetClub = evt.clubId ? clubs.find((c) => c.id === evt.clubId) : null;
      if (targetClub) {
        if (choiceId === 'accept_commercial_member' || choiceId === 'accept_football_member') {
          const style = choiceId === 'accept_commercial_member' ? 'Comercial' : 'Futebol';
          const elected = createClubPresident(state.season, 74, 88, style, true);
          const inauguralDeal = pickInauguralPresidentSponsor(targetClub, elected);
          clubs = clubs.map((c) =>
            c.id === targetClub.id
              ? {
                  ...c,
                  cash: c.cash + (inauguralDeal?.upfrontBonus ?? 0),
                  president: elected,
                  sponsorDeals: inauguralDeal
                    ? [...(c.sponsorDeals ?? []), inauguralDeal]
                    : c.sponsorDeals ?? [],
                  nextElectionSeason: state.season + 2,
                  fanSatisfaction: clamp(c.fanSatisfaction + (style === 'Comercial' ? 14 : 12), 0, 100),
                }
              : c
          );
          repDelta += style === 'Comercial' ? 4 : 3;
          xpGain = 55;
          outcomeTitle = `Eleição Concluída no ${targetClub.name}!`;
          outcomeText = inauguralDeal
            ? `Os sócios elegeram ${elected.name} (${elected.style}, Nv.${elected.rating}) por 2 temporadas! Logo na posse, ele já fechou patrocínio com ${inauguralDeal.brand} (+${formatMoney(inauguralDeal.weeklyIncome)}/sem)!`
            : `Os sócios elegeram ${elected.name} (${elected.style}, Nv.${elected.rating}) para um mandato de 2 temporadas! A torcida elogiou seu respeito democrático.`;
          tags.push(
            { label: `Presidente: ${elected.name}`, positive: true },
            { label: '+12+ Torcida', positive: true },
            { label: `+${style === 'Comercial' ? 4 : 3} Reputação`, positive: true }
          );
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'clube',
              highlight: true,
              headline: `Sócios elegem ${elected.name} como Presidente do ${targetClub.name}!`,
              body: `Com aval do proprietário ${state.agent.name}, a eleição bienal teve recorde de votos e elevou o astral da torcida.`,
            },
            ...news,
          ];
        } else {
          clubs = clubs.map((c) =>
            c.id === targetClub.id
              ? {
                  ...c,
                  nextElectionSeason: state.season + 2,
                  fanSatisfaction: clamp(c.fanSatisfaction - 14, 10, 100),
                }
              : c
          );
          repDelta -= 3;
          outcomeTitle = 'Eleição Vetada pela SAF!';
          outcomeText = `Você manteve seu comando direto/nomeado sem passar pelo voto dos sócios. Parte da torcida protestou nas redes sociais.`;
          tags.push({ label: '-14 Torcida', positive: false }, { label: '-3 Reputação', positive: false });
        }
      }
      break;
    }

    case 'player_personal_help': {
      if (player) {
        if (choiceId === 'help_full_gift') {
          cashDelta -= 45_000;
          repDelta += 4;
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty + 24, 0, 100),
            morale: clamp(p.morale + 12, 0, 100),
          }));
          outcomeTitle = 'Gratidão Eterna!';
          outcomeText = `Você quitou a casa da mãe de ${player.name}. A história correu nos vestiários e reforçou sua fama de empresário humano e confiável!`;
          tags.push(
            { label: '-R$ 45 mil', positive: false },
            { label: '+24 Lealdade', positive: true },
            { label: '+4 Reputação', positive: true }
          );
        } else if (choiceId === 'help_installment') {
          cashDelta -= 20_000;
          repDelta += 2;
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty + 10, 0, 100),
            morale: clamp(p.morale + 5, 0, 100),
          }));
          outcomeTitle = 'Acordo Equilibrado';
          outcomeText = `Você ajudou ${player.name} a renegociar o débito e segurou as pontas sem comprometer tanto o caixa.`;
          tags.push({ label: '-R$ 20 mil', positive: false }, { label: '+10 Lealdade', positive: true }, { label: '+2 Rep', positive: true });
        } else {
          repDelta -= 3;
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty - 22, 5, 100),
            morale: clamp(p.morale - 10, 10, 100),
          }));
          outcomeTitle = 'Clima Pesado na Carteira';
          outcomeText = `${player.name} saiu abalado do escritório e confidenciou a colegas que se sentiu abandonado.`;
          tags.push({ label: '-22 Lealdade', positive: false }, { label: '-3 Reputação', positive: false });
        }
      }
      break;
    }

    case 'car_accident_crisis': {
      if (player) {
        if (choiceId === 'vip_hospital_pr') {
          cashDelta -= 75_000;
          repDelta += 4;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 1),
            loyalty: clamp(p.loyalty + 18, 0, 100),
          }));
          outcomeTitle = 'Crise Controlada com Profissionalismo!';
          outcomeText = `${player.name} recebeu atendimento de ponta e volta em apenas 1 semana. A imprensa elogiou o suporte imediato da ${state.agent.agencyName}.`;
          tags.push({ label: '-R$ 75 mil', positive: false }, { label: '+18 Lealdade', positive: true }, { label: '+4 Rep', positive: true });
        } else if (choiceId === 'public_support') {
          cashDelta -= 25_000;
          repDelta += 3;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 2),
            loyalty: clamp(p.loyalty + 12, 0, 100),
          }));
          outcomeTitle = 'Postura Transparente';
          outcomeText = `Você ficou ao lado de ${player.name} no hospital e encarou as câmeras com seriedade. Ele desfalca o time por 2 semanas, mas confia em você.`;
          tags.push({ label: '-R$ 25 mil', positive: false }, { label: '+12 Lealdade', positive: true }, { label: '+3 Rep', positive: true });
        } else {
          repDelta -= 4;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 4),
            loyalty: clamp(p.loyalty - 25, 5, 100),
            morale: clamp(p.morale - 15, 10, 100),
          }));
          outcomeTitle = 'Abandono Criticado na Mídia';
          outcomeText = `${player.name} ficará 4 semanas fora e sua omissão no momento crítico repercutiu mal entre atletas e clubes.`;
          tags.push({ label: '4 sem fora', positive: false }, { label: '-25 Lealdade', positive: false }, { label: '-4 Rep', positive: false });
        }
      }
      break;
    }

    case 'family_medical_emergency': {
      if (choiceId === 'pay_best_hospital') {
        cashDelta -= 55_000;
        repDelta += 5;
        if (partner) partner = { ...partner, affection: clamp(partner.affection + 15, 0, 100) };
        outcomeTitle = 'Cirurgia Bem-Sucedida!';
        outcomeText = `Tudo correu perfeitamente no melhor hospital da cidade. A família agradeceu emocionada e sua imagem humana ganhou enorme respeito!`;
        tags.push({ label: '-R$ 55 mil', positive: false }, { label: '+5 Reputação', positive: true });
      } else if (choiceId === 'use_contacts') {
        cashDelta -= 20_000;
        repDelta += 2;
        outcomeTitle = 'Rede de Contatos Funcionou!';
        outcomeText = `Médicos ligados ao futebol agendaram a cirurgia rapidamente e tudo correu bem.`;
        tags.push({ label: '-R$ 20 mil', positive: false }, { label: '+2 Reputação', positive: true });
      } else {
        repDelta -= 3;
        if (partner) partner = { ...partner, affection: clamp(partner.affection - 12, 5, 100) };
        outcomeTitle = 'Tensão na Família';
        outcomeText = `A cirurgia atrasou e gerou mágoa em casa. Dinheiro não resolve tudo quando falta presença.`;
        tags.push({ label: '-3 Reputação', positive: false });
      }
      break;
    }

    case 'bankrupt_club_offer': {
      const targetClub = evt.clubId ? clubs.find((c) => c.id === evt.clubId) : null;
      if (targetClub && choiceId === 'buy_distressed_100') {
        const buyoutCost = choice.cost ?? 500_000;
        cashDelta -= buyoutCost;
        repDelta += 5;
        clubs = clubs.map((c) =>
          c.id === targetClub.id
            ? {
                ...c,
                sharesOwned: 100,
                cash: Math.max(c.cash, 450_000),
                nextElectionSeason: state.season + 2,
                fanSatisfaction: clamp(c.fanSatisfaction + 18, 0, 100),
              }
            : c
        );
        outcomeTitle = `RESGATE HISTÓRICO: Você Comprou o ${targetClub.name}!`;
        outcomeText = `Você salvou o ${targetClub.name} da falência comprando 100% da SAF com 38% de desconto! A torcida foi à loucura!`;
        tags.push({ label: `-${formatMoney(buyoutCost)}`, positive: false }, { label: `100% ${targetClub.shortName}`, positive: true }, { label: '+5 Reputação', positive: true });
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'clube',
            highlight: true,
            headline: `SALVADOR! ${state.agent.name} compra o ${targetClub.name} à beira da falência!`,
            body: `O empresário assumiu 100% do clube em liquidação judicial e evitou o fechamento das portas!`,
          },
          ...news,
        ];
      } else if (targetClub && choiceId === 'buy_distressed_25') {
        const shareCost = choice.cost ?? 150_000;
        cashDelta -= shareCost;
        repDelta += 3;
        const nextShares = Math.min(90, targetClub.sharesOwned + 25);
        clubs = clubs.map((c) =>
          c.id === targetClub.id
            ? { ...c, sharesOwned: nextShares, cash: c.cash + Math.round(shareCost * 0.5) }
            : c
        );
        outcomeTitle = `Novo Acionista do ${targetClub.name}!`;
        outcomeText = `Você adquiriu +25% das ações por preço de liquidação (agora detém ${nextShares}%) e passou a receber dividendos semanais!`;
        tags.push({ label: `-${formatMoney(shareCost)}`, positive: false }, { label: `+25% ${targetClub.shortName}`, positive: true }, { label: '+3 Rep', positive: true });
      } else {
        outcomeTitle = 'Oportunidade Recusada';
        outcomeText = `Você preferiu não se envolver na crise financeira do ${targetClub?.name ?? 'clube'} neste momento.`;
      }
      break;
    }

    // ==================== V8 DEEP PLAYER TALK & DRAMATIC EVENTS ====================
    case 'player_deep_talk': {
      if (player) {
        if (choiceId === 'family_support_pack') {
          cashDelta -= 15_000;
          repDelta += 2;
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty + 18, 0, 100),
            morale: clamp(p.morale + 16, 0, 100),
            form: clamp(p.form + 10, 0, 100),
            motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 5),
            substanceStatus: p.substanceStatus === 'burnout' ? 'recovering' : p.substanceStatus,
          }));
          outcomeTitle = `${player.name} Saiu Renovado da Conversa!`;
          outcomeText = `O acolhimento à família e o apoio psicológico tiraram um peso gigante das costas de ${player.name}. Ele prometeu voar dentro de campo nas próximas 5 semanas!`;
          tags.push(
            { label: '-R$ 15 mil', positive: false },
            { label: 'Motivado (5 sem)', positive: true },
            { label: '+18 Lealdade', positive: true },
            { label: '+16 Moral', positive: true }
          );
        } else if (choiceId === 'personal_position_coach') {
          cashDelta -= 28_000;
          const grew = player.ovr < player.pot && Math.random() < 0.65;
          const nextOvr = grew ? player.ovr + 1 : player.ovr;
          updatePlayer(player.id, (p) => ({
            ...p,
            ovr: nextOvr,
            marketValue: grew ? Math.round((p.marketValue * 1.12) / 50_000) * 50_000 : p.marketValue,
            loyalty: clamp(p.loyalty + 14, 0, 100),
            morale: clamp(p.morale + 12, 0, 100),
            form: clamp(p.form + 14, 0, 100),
            motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 6),
          }));
          outcomeTitle = grew ? `EVOLUÇÃO! ${player.name} Subiu para OVR ${nextOvr}!` : `Preparação de Elite Ativada!`;
          outcomeText = grew
            ? `O trabalho específico da posição já deu resultado imediato: ${player.name} evoluiu +1 OVR e entra voando para brigar entre os melhores da posição!`
            : `${player.name} absorveu cada detalhe dos vídeos e está voando (+6 semanas Motivado para marcar mais gols e notas altas)!`;
          tags.push(
            { label: '-R$ 28 mil', positive: false },
            { label: 'Motivado (6 sem)', positive: true },
            ...(grew ? [{ label: '+1 OVR!', positive: true }] : [{ label: '+14 Forma', positive: true }])
          );
        } else if (choiceId === 'heart_to_heart') {
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty + 10, 0, 100),
            morale: clamp(p.morale + 10, 0, 100),
            form: clamp(p.form + 6, 0, 100),
            motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 3),
          }));
          outcomeTitle = 'Confiança Recuperada!';
          outcomeText = `A conversa franca aproximou vocês ainda mais. ${player.name} agradeceu por ser ouvido e garantiu entrega total nos próximos jogos!`;
          tags.push({ label: 'Motivado (3 sem)', positive: true }, { label: '+10 Lealdade', positive: true }, { label: '+10 Moral', positive: true });
        } else {
          if (Math.random() < 0.5) {
            updatePlayer(player.id, (p) => ({
              ...p,
              form: clamp(p.form + 12, 0, 100),
              motivatedWeeks: Math.max(p.motivatedWeeks ?? 0, 3),
              loyalty: clamp(p.loyalty - 4, 5, 100),
            }));
            outcomeTitle = 'Choque de Realidade Funcionou!';
            outcomeText = `A cobrança dura acordou o lado competitivo de ${player.name}! Ele entrou mordido nos treinos.`;
            tags.push({ label: '+12 Forma', positive: true }, { label: 'Motivado (3 sem)', positive: true });
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              loyalty: clamp(p.loyalty - 14, 5, 100),
              morale: clamp(p.morale - 10, 10, 100),
            }));
            outcomeTitle = 'Atleta Magoado';
            outcomeText = `${player.name} esperava empatia no desabafo e se fechou após a cobrança fria.`;
            tags.push({ label: '-14 Lealdade', positive: false }, { label: '-10 Moral', positive: false });
          }
        }
      }
      break;
    }

    case 'player_drug_addiction': {
      if (player) {
        if (choiceId === 'drug_rehab_full') {
          cashDelta -= 120_000;
          repDelta += 3;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 6),
            substanceStatus: 'recovering',
            loyalty: clamp(p.loyalty + 20, 0, 100),
          }));
          outcomeTitle = 'Carreira Salva pela Reabilitação!';
          outcomeText = `${player.name} cumpriu 6 semanas de tratamento sigiloso, evitou suspensão de 1 ano e voltou grato à sua agência.`;
          tags.push({ label: '-R$ 120 mil', positive: false }, { label: '6 sem fora', positive: false }, { label: '+20 Lealdade', positive: true });
        } else if (choiceId === 'drug_basic_help') {
          cashDelta -= 40_000;
          updatePlayer(player.id, (p) => ({
            ...p,
            ovr: clamp(p.ovr - 2, 50, 94),
            injuredWeeks: Math.max(p.injuredWeeks, 16),
            substanceStatus: 'drugs',
          }));
          outcomeTitle = 'Suspensão Longa (16 Semanas)';
          outcomeText = `${player.name} ficará meio ano afastado para tratamento e perdeu ritmo técnico (-2 OVR).`;
          tags.push({ label: '-R$ 40 mil', positive: false }, { label: '16 sem fora', positive: false }, { label: '-2 OVR', positive: false });
        } else {
          const retires = Math.random() < 0.45;
          if (retires) {
            clientsLostDelta += 1;
            repDelta -= 4;
            updatePlayer(player.id, (p) => ({
              ...p,
              isClient: false,
              clubId: null,
              retired: true,
              substanceStatus: 'drugs',
            }));
            outcomeTitle = `PERDA TOTAL: ${player.name} Abandonou o Futebol!`;
            outcomeText = `Sem amparo, ${player.name} pegou gancho pesado no STJD e anunciou aposentadoria precoce. Você perdeu todo o investimento feito nele!`;
            tags.push({ label: 'Aposentou-se!', positive: false }, { label: '-4 Reputação', positive: false });
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              injuredWeeks: 32,
              ovr: clamp(p.ovr - 4, 50, 94),
              loyalty: clamp(p.loyalty - 30, 5, 100),
              substanceStatus: 'drugs',
            }));
            outcomeTitle = 'Suspensão de 1 Ano Inteiro (32 Semanas)!';
            outcomeText = `${player.name} foi suspenso por 1 temporada inteira no antidoping e despencou de valor de mercado!`;
            tags.push({ label: '1 ano suspenso', positive: false }, { label: '-4 OVR', positive: false });
          }
        }
      }
      break;
    }

    case 'player_burnout_sabbatical': {
      if (player) {
        if (choiceId === 'burnout_care') {
          cashDelta -= 35_000;
          repDelta += 4;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 4),
            loyalty: clamp(p.loyalty + 22, 0, 100),
            morale: clamp(p.morale + 25, 0, 100),
            motivatedWeeks: 6,
            substanceStatus: 'recovering',
          }));
          outcomeTitle = 'Volta por Cima Inspiradora!';
          outcomeText = `Após 4 semanas de pausa e terapia, ${player.name} superou a crise e volta voando com sede de futebol!`;
          tags.push({ label: '-R$ 35 mil', positive: false }, { label: '4 sem pausa', positive: false }, { label: '+4 Rep', positive: true });
        } else if (choiceId === 'burnout_long_pause') {
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 12),
            loyalty: clamp(p.loyalty + 15, 0, 100),
            morale: clamp(p.morale + 18, 0, 100),
          }));
          outcomeTitle = 'Licença Familiar Concedida';
          outcomeText = `${player.name} tirou 12 semanas longe dos holofotes para cuidar da mente e preservou o vínculo com você.`;
          tags.push({ label: '12 sem licença', positive: false }, { label: '+15 Lealdade', positive: true });
        } else {
          if (Math.random() < 0.45) {
            clientsLostDelta += 1;
            repDelta -= 3;
            updatePlayer(player.id, (p) => ({ ...p, isClient: false, clubId: null, retired: true }));
            outcomeTitle = `${player.name} Pendurou as Chuteiras!`;
            outcomeText = `Pressionado no pior momento, ${player.name} rescindiu tudo e se aposentou precocemente. Investimento perdido.`;
            tags.push({ label: 'Aposentadoria precoce', positive: false }, { label: '-3 Rep', positive: false });
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              morale: clamp(p.morale - 22, 10, 100),
              form: clamp(p.form - 18, 20, 100),
              loyalty: clamp(p.loyalty - 20, 5, 100),
              substanceStatus: 'burnout',
            }));
            outcomeTitle = 'Rendimento em Queda Livre';
            outcomeText = `${player.name} continuou jogando no sacrifício, mas está irreconhecível em campo.`;
            tags.push({ label: '-22 Moral', positive: false }, { label: '-18 Forma', positive: false });
          }
        }
      }
      break;
    }

    case 'player_fatal_tragedy': {
      if (player) {
        if (choiceId === 'emergency_top_surgery') {
          cashDelta -= 140_000;
          repDelta += 8;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: 32,
            loyalty: 100,
            morale: clamp(p.morale + 20, 0, 100),
          }));
          outcomeTitle = `VIDA SALVA! Cirurgia de ${player.name} Foi um Sucesso!`;
          outcomeText = `A cirurgia de ponta salvou a vida de ${player.name}! Ele ficará 1 ano (32 semanas) em recuperação, mas o mundo do futebol aplaudiu sua atitude heroica (+8 Reputação)!`;
          tags.push({ label: '-R$ 140 mil', positive: false }, { label: '1 ano recup.', positive: false }, { label: '+8 Reputação', positive: true }, { label: 'Lealdade 100%', positive: true });
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'vida',
              highlight: true,
              headline: `HERÓI! ${state.agent.name} banca cirurgia milionária e salva ${player.name}!`,
              body: `Após susto cardíaco no treino, o empresário não mediu esforços para garantir a melhor equipe médica do país.`,
            },
            ...news,
          ];
        } else {
          if (Math.random() < 0.5) {
            clientsLostDelta += 1;
            repDelta -= 5;
            updatePlayer(player.id, (p) => ({
              ...p,
              isClient: false,
              clubId: null,
              retired: true,
              deceased: true,
            }));
            outcomeTitle = `LUTO NO FUTEBOL: Tragédia com ${player.name}`;
            outcomeText = `Infelizmente houve complicações graves sem a equipe de ponta e ${player.name} não resistiu / encerrou tragicamente sua trajetória. Todo o futebol está de luto e você perdeu integralmente o investimento feito no atleta.`;
            tags.push({ label: 'Perda trágica do atleta', positive: false }, { label: '-5 Reputação', positive: false });
            news = [
              {
                id: uid('news'),
                season: state.season,
                week: state.week,
                category: 'vida',
                highlight: true,
                headline: `LUTO NO FUTEBOL: Tragédia encerra história de ${player.name}`,
                body: `Clubes e torcedores prestam homenagens após complicação cardíaca súbita do atleta.`,
              },
              ...news,
            ];
          } else {
            updatePlayer(player.id, (p) => ({
              ...p,
              isClient: false,
              clubId: null,
              retired: true,
            }));
            clientsLostDelta += 1;
            outcomeTitle = 'Sobreviveu, mas Aposentadoria Obrigatória';
            outcomeText = `${player.name} sobreviveu ao susto, mas os médicos proibiram definitivamente a prática de futebol profissional. Investimento encerrado.`;
            tags.push({ label: 'Aposentadoria médica', positive: false });
          }
        }
      }
      break;
    }

    case 'player_gambling_addiction': {
      if (player) {
        if (choiceId === 'gamble_rehab_pay') {
          cashDelta -= 60_000;
          repDelta += 3;
          updatePlayer(player.id, (p) => ({
            ...p,
            morale: clamp(p.morale + 16, 0, 100),
            form: clamp(p.form + 14, 0, 100),
            loyalty: clamp(p.loyalty + 20, 0, 100),
            motivatedWeeks: 4,
            substanceStatus: 'recovering',
          }));
          outcomeTitle = 'Dívida Quitada e Foco Recuperado!';
          outcomeText = `${player.name} se livrou dos agiotas e voltou a brilhar nos treinos com cabeça limpa!`;
          tags.push({ label: '-R$ 60 mil', positive: false }, { label: 'Motivado (4 sem)', positive: true }, { label: '+3 Rep', positive: true });
        } else if (choiceId === 'gamble_counsel') {
          cashDelta -= 15_000;
          updatePlayer(player.id, (p) => ({
            ...p,
            injuredWeeks: Math.max(p.injuredWeeks, 3),
            loyalty: clamp(p.loyalty + 10, 0, 100),
            substanceStatus: 'recovering',
          }));
          outcomeTitle = 'Reeducação Financeira Iniciada';
          outcomeText = `${player.name} ficou 3 semanas afastado reorganizando a vida e voltou sob controle.`;
          tags.push({ label: '-R$ 15 mil', positive: false }, { label: '3 sem fora', positive: false });
        } else {
          updatePlayer(player.id, (p) => ({
            ...p,
            ovr: clamp(p.ovr - 2, 50, 94),
            morale: clamp(p.morale - 25, 10, 100),
            loyalty: clamp(p.loyalty - 20, 5, 100),
            substanceStatus: 'gambling',
          }));
          outcomeTitle = 'Queda Brusca em Campo';
          outcomeText = `As dívidas continuaram tirando o sono de ${player.name} e seu desempenho em campo despencou (-2 OVR).`;
          tags.push({ label: '-2 OVR', positive: false }, { label: '-25 Moral', positive: false });
        }
      }
      break;
    }

    case 'player_position_mentor': {
      if (player) {
        if (choiceId === 'hire_legend_mentor') {
          cashDelta -= 55_000;
          const nextOvr = clamp(player.ovr + 2, 50, Math.max(player.pot, 94));
          updatePlayer(player.id, (p) => ({
            ...p,
            ovr: nextOvr,
            pot: Math.max(p.pot, nextOvr),
            marketValue: Math.round((p.marketValue * 1.24) / 50_000) * 50_000,
            form: clamp(p.form + 15, 0, 100),
            motivatedWeeks: 6,
          }));
          outcomeTitle = `SALTO DE QUALIDADE! ${player.name} (+2 OVR)!`;
          outcomeText = `A mentoria do ídolo transformou o jogo de ${player.name}! Ele subiu para OVR ${nextOvr} e está pronto para dominar a posição!`;
          tags.push({ label: '-R$ 55 mil', positive: false }, { label: '+2 OVR!', positive: true }, { label: 'Motivado (6 sem)', positive: true });
        } else {
          updatePlayer(player.id, (p) => ({ ...p, morale: clamp(p.morale + 5, 0, 100) }));
          outcomeTitle = 'Elogio Reconhecido';
          outcomeText = `${player.name} ficou feliz com o reconhecimento da lenda.`;
          tags.push({ label: '+5 Moral', positive: true });
        }
      }
      break;
    }

    case 'player_family_reunion_crisis': {
      if (player) {
        if (choiceId === 'family_mediation') {
          cashDelta -= 30_000;
          const boostOvr = player.age <= 25 && player.ovr < player.pot;
          updatePlayer(player.id, (p) => ({
            ...p,
            ovr: boostOvr ? p.ovr + 1 : p.ovr,
            morale: clamp(p.morale + 18, 0, 100),
            form: clamp(p.form + 12, 0, 100),
            loyalty: clamp(p.loyalty + 20, 0, 100),
            motivatedWeeks: 5,
          }));
          outcomeTitle = 'Paz em Casa, Gols em Campo!';
          outcomeText = `O acordo amigável garantiu a convivência com o filho! ${player.name} voltou a sorrir e está imparável nos jogos!`;
          tags.push({ label: '-R$ 30 mil', positive: false }, { label: 'Motivado (5 sem)', positive: true }, ...(boostOvr ? [{ label: '+1 OVR', positive: true }] : []));
        } else if (choiceId === 'family_talk_only') {
          updatePlayer(player.id, (p) => ({
            ...p,
            loyalty: clamp(p.loyalty + 12, 0, 100),
            morale: clamp(p.morale + 10, 0, 100),
          }));
          outcomeTitle = 'Apoio Valorizado';
          outcomeText = `Os dias com o filho trouxeram alívio emocional a ${player.name}.`;
          tags.push({ label: '+12 Lealdade', positive: true }, { label: '+10 Moral', positive: true });
        } else {
          updatePlayer(player.id, (p) => ({
            ...p,
            morale: clamp(p.morale - 20, 10, 100),
            form: clamp(p.form - 15, 20, 100),
            loyalty: clamp(p.loyalty - 18, 5, 100),
          }));
          outcomeTitle = 'Crise Afeta Dentro de Campo';
          outcomeText = `${player.name} jogou desconcentrado e perdeu espaço no time titular.`;
          tags.push({ label: '-20 Moral', positive: false }, { label: '-15 Forma', positive: false });
        }
      }
      break;
    }

    case 'podcast_interview_rep': {
      if (choiceId === 'visionary_speech') {
        repDelta += 6;
        xpGain = 50;
        outcomeTitle = 'Entrevista Aplaudida em Todo o País!';
        outcomeText = `Dirigentes, técnicos e atletas elogiaram sua visão moderna e transparente. Sua reputação deu um grande salto!`;
        tags.push({ label: '+6 Reputação', positive: true }, { label: '+50 XP', positive: true });
      } else if (choiceId === 'bold_predictions') {
        if (Math.random() < 0.56 + state.agent.skills.influence * 0.035) {
          repDelta += 9;
          xpGain = 60;
          outcomeTitle = 'Viralizou! Você Dominou os Trending Topics!';
          outcomeText = `Suas análises ousadas acertaram na mosca e colocaram a ${state.agent.agencyName} no centro das atenções!`;
          tags.push({ label: '+9 Reputação', positive: true });
        } else {
          repDelta -= 4;
          outcomeTitle = 'Tiro pela Culatra ao Vivo';
          outcomeText = `Suas declarações irritaram dirigentes de clubes grandes e renderam críticas nos programas esportivos.`;
          tags.push({ label: '-4 Reputação', positive: false });
        }
      } else {
        cashDelta += 35_000;
        repDelta -= 6;
        outcomeTitle = 'Cliques Altos, Prestígio em Queda';
        outcomeText = `Marcas pagaram R$ 35 mil pelo corte viral, mas clubes sérios torceram o nariz para a ostentação exagerada.`;
        tags.push({ label: '+R$ 35 mil', positive: true }, { label: '-6 Reputação', positive: false });
      }
      break;
    }

    // ===== V10: CONFLITO DE CAMPANHA DE PATROCINADOR (CLUBE × MARCA!) =====
    case 'sponsor_campaign_conflict': {
      const targetClub = evt.clubId ? clubs.find((c) => c.id === evt.clubId) : null;
      const bonus = evt.amount ?? 320_000;
      const fine = Math.round((bonus * 0.48) / 10_000) * 10_000;
      const brand = evt.extraName ?? 'Patrocinador';

      if (targetClub) {
        if (choiceId === 'release_for_campaign') {
          clubs = clubs.map((c) =>
            c.id === targetClub.id
              ? {
                  ...c,
                  cash: c.cash + bonus,
                  nextMatchPenalty: (c.nextMatchPenalty ?? 0) + 7.5,
                  fanSatisfaction: clamp(c.fanSatisfaction - 4, 0, 100),
                  coach: { ...c.coach, morale: clamp(c.coach.morale - 10, 15, 100) },
                }
              : c
          );
          xpGain = 35;
          repDelta += 1;
          financeLogs = [
            {
              id: uid('fin'),
              season: state.season,
              week: state.week,
              label: `Campanha ${brand} (${targetClub.shortName})`,
              amount: bonus,
              scope: 'club' as const,
            },
            ...financeLogs,
          ];
          news = [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'clube' as const,
              headline: `📺 ${targetClub.name} libera titulares para campanha da ${brand} e técnico reclama!`,
              body: `Os cofres do clube receberam ${formatMoney(bonus)}, mas a comissão técnica teme desgaste físico na próxima partida.`,
            },
            ...news,
          ];
          outcomeTitle = `Caixa Cheio, Elenco Desgastado`;
          outcomeText = `Os titulares gravaram a campanha da ${brand} por 2 dias e renderam ${formatMoney(bonus)} ao ${targetClub.name}. Porém, perderam o treino tático e chegam muito desgastados para o próximo jogo!`;
          tags.push(
            { label: `+${formatMoney(bonus)} Clube`, positive: true },
            { label: 'Desgaste no Próximo Jogo', positive: false },
            { label: '-10 Moral Técnico', positive: false }
          );
        } else if (choiceId === 'refuse_protect_squad') {
          const dropDeal = Math.random() < 0.28;
          clubs = clubs.map((c) => {
            if (c.id !== targetClub.id) return c;
            const deals = c.sponsorDeals ?? [];
            const nextDeals = dropDeal
              ? deals.filter((d) => d.brand !== brand)
              : deals.map((d) =>
                  d.brand === brand
                    ? { ...d, weeklyIncome: Math.max(15_000, Math.round(d.weeklyIncome * 0.85)) }
                    : d
                );
            return {
              ...c,
              cash: c.cash - fine,
              nextMatchBoost: (c.nextMatchBoost ?? 0) + 6.5,
              fanSatisfaction: clamp(c.fanSatisfaction + 8, 0, 100),
              coach: { ...c.coach, morale: clamp(c.coach.morale + 10, 15, 100) },
              sponsorDeals: nextDeals,
            };
          });
          xpGain = 35;
          repDelta += 2;
          financeLogs = [
            {
              id: uid('fin'),
              season: state.season,
              week: state.week,
              label: `Multa contratual ${brand} (${targetClub.shortName})`,
              amount: -fine,
              scope: 'club' as const,
            },
            ...financeLogs,
          ];
          outcomeTitle = dropDeal
            ? `Elenco Blindado, mas ${brand} Rompeu o Contrato!`
            : `Foco Total em Campo (Multa de ${formatMoney(fine)})`;
          outcomeText = dropDeal
            ? `O técnico e a torcida aplaudiram sua postura firme pelo futebol (+Força no próximo jogo!), mas a ${brand} aplicou a multa e rescindiu o patrocínio!`
            : `O elenco treinou completo e chega voando para a rodada! Em contrapartida, a ${brand} cobrou multa de ${formatMoney(fine)} e cortou 15% do repasse semanal.`;
          tags.push(
            { label: '+Força no Próximo Jogo', positive: true },
            { label: '+8 Torcida', positive: true },
            { label: `-${formatMoney(fine)} Multa`, positive: false },
            { label: dropDeal ? 'Contrato Rescindido!' : '-15% Repasse Marca', positive: false }
          );
        } else {
          // negotiate_compromise
          const score = state.agent.skills.negotiation * 4 + state.agent.skills.influence * 3;
          const success = Math.random() * 100 < clamp(38 + score, 35, 88);
          if (success) {
            const halfBonus = Math.round((bonus * 0.55) / 10_000) * 10_000;
            clubs = clubs.map((c) =>
              c.id === targetClub.id
                ? {
                    ...c,
                    cash: c.cash + halfBonus,
                    nextMatchBoost: (c.nextMatchBoost ?? 0) + 2,
                    fanSatisfaction: clamp(c.fanSatisfaction + 4, 0, 100),
                  }
                : c
            );
            xpGain = 55;
            repDelta += 3;
            outcomeTitle = 'Diplomacia de Mestre!';
            outcomeText = `Você convenceu a ${brand} a gravar em apenas um turno pós-treino com 1 titular e 2 reservas! O ${targetClub.name} faturou ${formatMoney(halfBonus)} e manteve o elenco 100% focado!`;
            tags.push(
              { label: `+${formatMoney(halfBonus)} Clube`, positive: true },
              { label: 'Sem Perda no Jogo', positive: true },
              { label: '+3 Reputação', positive: true }
            );
          } else {
            const minorFine = Math.round((fine * 0.5) / 10_000) * 10_000;
            clubs = clubs.map((c) =>
              c.id === targetClub.id
                ? {
                    ...c,
                    cash: c.cash - minorFine,
                    nextMatchPenalty: (c.nextMatchPenalty ?? 0) + 3,
                  }
                : c
            );
            xpGain = 25;
            outcomeTitle = 'Acordo Mal Costurado';
            outcomeText = `A ${brand} não engoliu o improviso e cobrou taxa de reagendamento de ${formatMoney(minorFine)}, enquanto a agenda corrida atrapalhou o último treino.`;
            tags.push(
              { label: `-${formatMoney(minorFine)} Clube`, positive: false },
              { label: 'Leve Desgaste', positive: false }
            );
          }
        }
      }
      break;
    }

    // ===== V11: EVENTOS ALEATÓRIOS DA ESPOSA EXIGINDO SAÍDAS & ATENÇÃO =====
    case 'spouse_demand_date': {
      if (partner) {
        if (choiceId === 'fancy_night') {
          cashDelta -= 18_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 22, 0, 100),
            suspicion: clamp(partner.suspicion - 18, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 30;
          outcomeTitle = `Noite Inesquecível com ${partner.name}!`;
          outcomeText = `Você desligou o telefone do clube e proporcionou um jantar romântico de cinema. ${partner.name} voltou apaixonada e radiante!`;
          tags.push(
            { label: '+22 Afeto', positive: true },
            { label: '-18 Desconfiança', positive: true },
            { label: '-R$ 18 mil', positive: false }
          );
        } else if (choiceId === 'cozy_cinema') {
          cashDelta -= 4_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 12, 0, 100),
            suspicion: clamp(partner.suspicion - 10, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 22;
          outcomeTitle = `Programinha Perfeito a Dois`;
          outcomeText = `Cinema, pipoca e jantar tranquilo sem câmeras nem cobranças. ${partner.name} adorou ver que você priorizou o casal!`;
          tags.push({ label: '+12 Afeto', positive: true }, { label: '-10 Desconfiança', positive: true });
        } else {
          cashDelta += 25_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection - 18, 0, 100),
            suspicion: clamp(partner.suspicion + 16, 0, 100),
          };
          outcomeTitle = `Clima Pesado em Casa`;
          outcomeText = `Você fechou um detalhe comercial (+R$ 25 mil), mas ${partner.name} tirou o vestido chorando de raiva por ser deixada em segundo plano!`;
          tags.push(
            { label: '+R$ 25 mil', positive: true },
            { label: '-18 Afeto', positive: false },
            { label: '+16 Desconfiança', positive: false }
          );
        }
      }
      break;
    }

    case 'spouse_demand_trip': {
      if (partner) {
        if (choiceId === 'luxury_weekend') {
          cashDelta -= 85_000;
          repDelta += 2;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 28, 0, 100),
            suspicion: clamp(partner.suspicion - 26, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 35;
          outcomeTitle = `Fim de Semana de Cinema!`;
          outcomeText = `Jatinho, resort paradisíaco e fotos lindas nas redes! ${partner.name} ficou encantada e o casamento ganhou fôlego novo!`;
          tags.push(
            { label: '+28 Afeto', positive: true },
            { label: '-26 Desconfiança', positive: true },
            { label: '+2 Reputação', positive: true }
          );
        } else if (choiceId === 'beach_pousada') {
          cashDelta -= 22_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 16, 0, 100),
            suspicion: clamp(partner.suspicion - 14, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 25;
          outcomeTitle = `Escapada Romântica na Praia`;
          outcomeText = `Um fim de semana leve, pé na areia e longe da pressão da torcida. ${partner.name} amou a surpresa!`;
          tags.push({ label: '+16 Afeto', positive: true }, { label: '-14 Desconfiança', positive: true });
        } else {
          partner = {
            ...partner,
            affection: clamp(partner.affection - 16, 0, 100),
            suspicion: clamp(partner.suspicion + 15, 0, 100),
          };
          if (state.ownedClubId) {
            clubs = clubs.map((c) =>
              c.id === state.ownedClubId ? { ...c, nextMatchBoost: (c.nextMatchBoost ?? 0) + 4 } : c
            );
          }
          outcomeTitle = `Prioridade no Futebol, Crise em Casa`;
          outcomeText = `Você ficou no CT acompanhando o time de perto, mas ${partner.name} fechou a cara e passou a semana inteira sem falar com você.`;
          tags.push(
            { label: '-16 Afeto', positive: false },
            { label: '+15 Desconfiança', positive: false },
            ...(state.ownedClubId ? [{ label: '+4 Força Próximo Jogo', positive: true }] : [])
          );
        }
      }
      break;
    }

    case 'spouse_demand_gala': {
      if (partner) {
        if (choiceId === 'vip_gala_table') {
          cashDelta -= 65_000;
          repDelta += 4;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 22, 0, 100),
            suspicion: clamp(partner.suspicion - 15, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 40;
          outcomeTitle = `Casal Destaque no Baile de Gala!`;
          outcomeText = `Vocês brilharam no tapete vermelho! Dirigentes e patrocinadores elogiaram sua elegância e ${partner.name} se sentiu uma rainha.`;
          tags.push(
            { label: '+22 Afeto', positive: true },
            { label: '+4 Reputação', positive: true },
            { label: '-R$ 65 mil', positive: false }
          );
        } else if (choiceId === 'modest_gala') {
          cashDelta -= 15_000;
          repDelta += 2;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 12, 0, 100),
            suspicion: clamp(partner.suspicion - 8, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 25;
          outcomeTitle = `Presença Elegante no Baile`;
          outcomeText = `Sem exageros financeiros, vocês curtiram a festa juntos e ainda renderam ótimo networking!`;
          tags.push({ label: '+12 Afeto', positive: true }, { label: '+2 Reputação', positive: true });
        } else {
          cashDelta -= 3_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection - 20, 0, 100),
            suspicion: clamp(partner.suspicion + 20, 0, 100),
          };
          outcomeTitle = `Climão Total no Casamento`;
          outcomeText = `${partner.name} foi sozinha ao baile, ouviu fofocas sobre você e voltou exigindo explicações!`;
          tags.push({ label: '-20 Afeto', positive: false }, { label: '+20 Desconfiança', positive: false });
        }
      }
      break;
    }

    case 'spouse_demand_home_night': {
      if (partner) {
        if (choiceId === 'disconnect_all_night') {
          partner = {
            ...partner,
            affection: clamp(partner.affection + 18, 0, 100),
            suspicion: clamp(partner.suspicion - 16, 0, 100),
            datedThisWeek: true,
          };
          xpGain = 28;
          outcomeTitle = `Conexão Verdadeira em Casa`;
          outcomeText = `Celular no modo avião, conversa boa até tarde e clima leve! O relacionamento ficou muito mais sólido.`;
          tags.push({ label: '+18 Afeto', positive: true }, { label: '-16 Desconfiança', positive: true });
        } else if (choiceId === 'stay_checking_phone') {
          cashDelta += 18_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection + 5, 0, 100),
            suspicion: clamp(partner.suspicion + 5, 0, 100),
          };
          outcomeTitle = `Jantar Dividido com o Celular`;
          outcomeText = `Você aproveitou um pouco com ela e ainda garantiu R$ 18 mil num negócio rápido, mas ela estranhou tantas mensagens.`;
          tags.push({ label: '+R$ 18 mil', positive: true }, { label: '+5 Afeto', positive: true }, { label: '+5 Desconfiança', positive: false });
        } else {
          cashDelta += 45_000;
          partner = {
            ...partner,
            affection: clamp(partner.affection - 16, 0, 100),
            suspicion: clamp(partner.suspicion + 14, 0, 100),
          };
          outcomeTitle = `Jantar Abandonado na Mesa`;
          outcomeText = `Você saiu correndo e fechou R$ 45 mil, mas deixou ${partner.name} sozinha com o vinho na mesa — péssimo para o casamento!`;
          tags.push({ label: '+R$ 45 mil', positive: true }, { label: '-16 Afeto', positive: false }, { label: '+14 Desconfiança', positive: false });
        }
      }
      break;
    }

    // ===== V12: AUTONOMIA DOS SÓCIOS / EMBAIXADORES (INVESTIMENTO, NEGOCIAÇÃO COM GIGANTES & INDICAÇÃO) =====
    case 'partner_capital_injection': {
      const amt = evt.amount ?? 1_500_000;
      const pName = evt.extraName ?? 'Seu Sócio';
      if (choiceId === 'accept_capital_share') {
        cashDelta += amt;
        repDelta += 4;
        xpGain = 50;
        outcomeTitle = `Aporte Milionário de ${pName}!`;
        outcomeText = `${pName} transferiu ${formatMoney(amt)} do próprio bolso para o caixa da ${state.agent.agencyName}! O mercado inteiro repercutiu a força financeira da sua sociedade!`;
        tags.push({ label: `+${formatMoney(amt)}`, positive: true }, { label: '+4 Reputação', positive: true });
      } else if (choiceId === 'accept_invest_club_project') {
        const netIn = Math.round(amt * 0.8);
        cashDelta += netIn;
        repDelta += 6;
        extraScouts += 3;
        xpGain = 55;
        outcomeTitle = `Expansão Acelerada com ${pName}!`;
        outcomeText = `${formatMoney(netIn)} entraram no caixa e o restante financiou uma campanha global + 3 novos olheiros!`;
        tags.push(
          { label: `+${formatMoney(netIn)}`, positive: true },
          { label: '+6 Reputação', positive: true },
          { label: '+3 Olheiros', positive: true }
        );
      } else {
        repDelta += 2;
        xpGain = 35;
        outcomeTitle = 'Controle 100% Mantido';
        outcomeText = `${pName} admirou sua independência e reforçou o compromisso como parceiro de confiança.`;
        tags.push({ label: '+2 Reputação', positive: true });
      }
      break;
    }

    case 'partner_club_deal': {
      const [pName, clubName] = (evt.extraName ?? 'Sócio|Barcelona').split('|');
      const dealVal = evt.amount ?? 1_200_000;
      if (choiceId === 'sign_commercial_partnership') {
        cashDelta += dealVal;
        repDelta += 6;
        xpGain = 65;
        outcomeTitle = `Parceria Fechada com o ${clubName}!`;
        outcomeText = `Graças ao prestígio de ${pName}, a ${state.agent.agencyName} fechou contrato estratégico com o ${clubName} e faturou ${formatMoney(dealVal)} imediatos!`;
        tags.push({ label: `+${formatMoney(dealVal)}`, positive: true }, { label: '+6 Reputação', positive: true });
      } else if (choiceId === 'open_sponsor_bridge') {
        repDelta += 8;
        xpGain = 70;
        outcomeTitle = `Portas Abertas no ${clubName}!`;
        outcomeText = `A diretoria do ${clubName} recebeu você e ${pName} com tapete vermelho! Sua reputação disparou no futebol mundial!`;
        tags.push({ label: '+8 Reputação', positive: true }, { label: 'Prestígio Global', positive: true });
      } else {
        const baseOvr = Math.max(70, Math.min(82, 74 + Math.round(state.agent.reputation * 0.08)));
        const wonderkid = createYouthProspect(
          evt.clubId ?? null,
          baseOvr - 2,
          baseOvr + 2
        );
        const signedKid: Player = {
          ...wonderkid,
          isClient: true,
          clubId: evt.clubId ?? null,
          isInEurope: Boolean(evt.clubId && evt.clubId.startsWith('eur_')),
          loyalty: 86,
          friendship: 72,
          scoutLevel: 2,
          careerHistory: [
            {
              period: `Temp. ${state.season}`,
              clubName,
              matches: 0,
              goals: 0,
              assists: 0,
              note: `Indicado pessoalmente por ${pName}`,
            },
          ],
        };
        players = [signedKid, ...players];
        repDelta += 3;
        xpGain = 60;
        outcomeTitle = `Joia Exclusiva do ${clubName}!`;
        outcomeText = `${pName} convenceu a promessa ${signedKid.name} (${signedKid.age}a, OVR ${signedKid.ovr}/POT ${signedKid.pot}) a assinar direto com a sua agência!`;
        tags.push(
          { label: `Novo Cliente: ${signedKid.name}`, positive: true },
          { label: `POT ${signedKid.pot}`, positive: true }
        );
      }
      break;
    }

    case 'partner_staff_referral': {
      const recName = evt.extraName ?? 'Executivo Indicado';
      const cost = evt.amount ?? 100_000;
      if (choiceId === 'hire_referral') {
        cashDelta -= cost;
        newStaff = [buildReferredStaffMember(recName, state.season), ...newStaff];
        repDelta += 3;
        xpGain = 45;
        outcomeTitle = `${recName} Contratado!`;
        outcomeText = `A equipe da ${state.agent.agencyName} cresceu! ${recName} já começa trazendo +R$ 22 mil/sem em negócios, +1 Olheiro e +1 Negociação!`;
        tags.push({ label: '+1 Sócio/Assistente', positive: true }, { label: '+R$ 22k/sem', positive: true });
      } else if (choiceId === 'freelance_trial') {
        cashDelta -= 25_000;
        extraScouts += 3;
        repDelta += 2;
        xpGain = 30;
        outcomeTitle = 'Consultoria Pontual Ativada';
        outcomeText = `${recName} entregou relatórios quentes de mercado (+3 Olheiros esta semana)!`;
        tags.push({ label: '+3 Olheiros', positive: true }, { label: '+2 Reputação', positive: true });
      } else {
        outcomeTitle = 'Equipe Mantida Enxuta';
        outcomeText = `Você agradeceu a indicação e manteve os custos fixos controlados.`;
      }
      break;
    }

    // ===== V13: DEEP CHILDREN IMMERSION EVENTS =====
    case 'child_refuses_succession': {
      const cid = evt.extraName ?? '';
      const child = newChildren.find((c) => c.id === cid);
      const cname = child?.name ?? 'Seu filho(a)';
      if (choiceId === 'open_child_talk') {
        openChildChatId = cid;
        xpGain = 25;
        outcomeTitle = `Conversa Aberta com ${cname}`;
        outcomeText = `Você deixou o celular de lado para conversar frente a frente com ${cname} sobre futuro e sucessão.`;
      } else if (choiceId === 'support_child_dream') {
        cashDelta -= 60_000;
        newChildren = newChildren.map((c) =>
          c.id === cid
            ? {
                ...c,
                bond: clamp((c.bond ?? 65) + 20, 0, 100),
                attention: clamp((c.attention ?? 65) + 18, 0, 100),
                upbringing: clamp((c.upbringing ?? 60) + 10, 0, 100),
                wantsToInherit: false,
              }
            : c
        );
        repDelta += 2;
        xpGain = 35;
        outcomeTitle = `Sonho de ${cname} Apoiado!`;
        outcomeText = `${cname} se emocionou com o seu apoio e investimento de R$ 60 mil na própria vocação! O vínculo familiar ficou inabalável!`;
        tags.push({ label: '+20 Vínculo', positive: true }, { label: '+10 Criação', positive: true });
      } else {
        newChildren = newChildren.map((c) =>
          c.id === cid
            ? {
                ...c,
                bond: clamp((c.bond ?? 65) - 25, 0, 100),
                upbringing: clamp((c.upbringing ?? 60) - 10, 0, 100),
                wantsToInherit: false,
                status: c.status === 'saudavel' && Math.random() < 0.45 ? 'rebelde' : c.status,
              }
            : c
        );
        outcomeTitle = `Clima Pesado em Casa!`;
        outcomeText = `${cname} se revoltou com a imposição e bateu a porta do quarto: "Eu não vou viver o seu sonho à força!"`;
        tags.push({ label: '-25 Vínculo', positive: false }, { label: 'Risco Rebeldia', positive: false });
      }
      break;
    }

    case 'child_sibling_rivalry': {
      const [cid1, cid2] = (evt.extraName ?? '|').split('|');
      if (choiceId === 'merit_council') {
        newChildren = newChildren.map((c) => ({
          ...c,
          bond: clamp((c.bond ?? 65) + 12, 0, 100),
          upbringing: clamp((c.upbringing ?? 60) + 8, 0, 100),
        }));
        repDelta += 2;
        xpGain = 35;
        outcomeTitle = 'Conselho Familiar Uniu os Irmãos!';
        outcomeText = `Sua mediação justa acabou com a briga e ensinou meritocracia e respeito entre os filhos!`;
        tags.push({ label: '+12 Vínculo Todos', positive: true }, { label: '+8 Criação', positive: true });
      } else if (choiceId === 'name_first_heir') {
        newChildren = newChildren.map((c) =>
          c.id === cid1
            ? { ...c, bond: clamp((c.bond ?? 65) + 15, 0, 100), wantsToInherit: true }
            : c.id === cid2
              ? { ...c, bond: clamp((c.bond ?? 65) - 18, 0, 100), wantsToInherit: false }
              : c
        );
        outcomeTitle = 'Sucessor Anunciado — Clima Dividido';
        outcomeText = `O filho escolhido ficou motivado, mas o irmão se sentiu deixado de lado na família.`;
        tags.push({ label: 'Herdeiro Definido', positive: true }, { label: '-18 Vínculo Irmão', positive: false });
      } else {
        newChildren = newChildren.map((c) => ({
          ...c,
          bond: clamp((c.bond ?? 65) - 10, 0, 100),
        }));
        outcomeTitle = 'Distanciamento em Casa';
        outcomeText = `A falta de mediação deixou o clima frio entre os filhos durante toda a semana.`;
        tags.push({ label: '-10 Vínculo Todos', positive: false });
      }
      break;
    }

    case 'child_startup_pitch': {
      const cid = evt.extraName ?? '';
      const child = newChildren.find((c) => c.id === cid);
      const cname = child?.name ?? 'Seu filho(a)';
      if (choiceId === 'fund_project') {
        cashDelta -= 120_000;
        const success = Math.random() < 0.65;
        if (success) {
          const returnAmt = 260_000;
          cashDelta += returnAmt;
          newChildren = newChildren.map((c) =>
            c.id === cid
              ? {
                  ...c,
                  bond: clamp((c.bond ?? 65) + 18, 0, 100),
                  upbringing: clamp((c.upbringing ?? 60) + 14, 0, 100),
                  helpsAgency: true,
                }
              : c
          );
          repDelta += 3;
          outcomeTitle = `Projeto de ${cname} Bombou!`;
          outcomeText = `A startup esportiva de ${cname} atraiu clientes rápido, retornou +R$ 260 mil (lucro líquido +R$ 140 mil) e agora colabora direto com a sua agência!`;
          tags.push({ label: '+R$ 140k Lucro', positive: true }, { label: '+18 Vínculo', positive: true });
        } else {
          newChildren = newChildren.map((c) =>
            c.id === cid
              ? {
                  ...c,
                  bond: clamp((c.bond ?? 65) + 12, 0, 100),
                  upbringing: clamp((c.upbringing ?? 60) + 10, 0, 100),
                }
              : c
          );
          outcomeTitle = `Lição Empreendedora com ${cname}`;
          outcomeText = `O projeto ainda não deu lucro financeiro (-R$ 120 mil), mas ${cname} amadureceu muito com a experiência e agradeceu sua confiança!`;
          tags.push({ label: '-R$ 120k', positive: false }, { label: '+12 Vínculo', positive: true });
        }
      } else if (choiceId === 'mentor_only') {
        newChildren = newChildren.map((c) =>
          c.id === cid
            ? { ...c, bond: clamp((c.bond ?? 65) + 8, 0, 100), upbringing: clamp((c.upbringing ?? 60) + 10, 0, 100) }
            : c
        );
        outcomeTitle = 'Mentoria de Valor';
        outcomeText = `Você orientou ${cname} a conquistar clientes próprios sem dinheiro fácil — grande lição de vida!`;
        tags.push({ label: '+8 Vínculo', positive: true }, { label: '+10 Criação', positive: true });
      } else {
        newChildren = newChildren.map((c) =>
          c.id === cid ? { ...c, bond: clamp((c.bond ?? 65) - 12, 0, 100) } : c
        );
        outcomeTitle = 'Projeto Recusado';
        outcomeText = `${cname} guardou a apresentação decepcionado(a).`;
        tags.push({ label: '-12 Vínculo', positive: false });
      }
      break;
    }

    case 'child_media_pressure': {
      const cid = evt.extraName ?? '';
      const child = newChildren.find((c) => c.id === cid);
      const cname = child?.name ?? 'Seu filho(a)';
      if (choiceId === 'protect_family_privately') {
        cashDelta -= 25_000;
        repDelta += 2;
        newChildren = newChildren.map((c) =>
          c.id === cid ? { ...c, bond: clamp((c.bond ?? 65) + 16, 0, 100), attention: clamp((c.attention ?? 65) + 12, 0, 100) } : c
        );
        outcomeTitle = `Família Blindada!`;
        outcomeText = `Seus advogados tiraram a postagem do ar e você passou a noite acolhendo ${cname}. O vínculo cresceu muito!`;
        tags.push({ label: '+16 Vínculo', positive: true }, { label: '+2 Reputação', positive: true });
      } else if (choiceId === 'public_interview_together') {
        repDelta += 3;
        newChildren = newChildren.map((c) =>
          c.id === cid ? { ...c, bond: clamp((c.bond ?? 65) + 10, 0, 100) } : c
        );
        outcomeTitle = 'Entrevista Conquistou o Público!';
        outcomeText = `A sinceridade e humildade de vocês dois virou o jogo nas redes sociais!`;
        tags.push({ label: '+10 Vínculo', positive: true }, { label: '+3 Reputação', positive: true });
      } else {
        newChildren = newChildren.map((c) =>
          c.id === cid ? { ...c, bond: clamp((c.bond ?? 65) - 14, 0, 100) } : c
        );
        outcomeTitle = 'Frieza Machucou';
        outcomeText = `${cname} se sentiu sozinho(a) diante dos ataques virtuais.`;
        tags.push({ label: '-14 Vínculo', positive: false });
      }
      break;
    }

    case 'child_academic_honor': {
      const cid = evt.extraName ?? '';
      const child = newChildren.find((c) => c.id === cid);
      const cname = child?.name ?? 'Seu filho(a)';
      if (choiceId === 'celebrate_and_invite') {
        extraScouts += 2;
        newChildren = newChildren.map((c) =>
          c.id === cid
            ? {
                ...c,
                bond: clamp((c.bond ?? 65) + 14, 0, 100),
                upbringing: clamp((c.upbringing ?? 60) + 10, 0, 100),
                wantsToInherit: true,
                helpsAgency: c.age >= 15 ? true : c.helpsAgency,
              }
            : c
        );
        outcomeTitle = `Orgulho da Família!`;
        outcomeText = `${cname} brilhou ao acompanhar suas reuniões e se empolgou com a possibilidade de liderar a ${state.agent.agencyName} no futuro! (+2 Olheiros)`;
        tags.push({ label: '+14 Vínculo', positive: true }, { label: 'Interesse em Herdar!', positive: true });
      } else {
        cashDelta -= 15_000;
        newChildren = newChildren.map((c) =>
          c.id === cid ? { ...c, bond: clamp((c.bond ?? 65) + 4, 0, 100) } : c
        );
        outcomeTitle = 'Presente Enviado';
        outcomeText = `${cname} agradeceu o presente, mas sentiu falta da sua presença pessoal.`;
        tags.push({ label: '+4 Vínculo', positive: true });
      }
      break;
    }

    // ===== V14: ACTIVE PLAYER-PARTNER CONTRIBUTIONS (WHILE STILL PLAYING!) =====
    case 'active_partner_youth_tip': {
      const [pName, cName] = (evt.extraName ?? 'Sócio-Atleta|Clube').split('|');
      // Mark this partner as having contributed this season (1x per 1-2 seasons!)
      if (evt.playerId) {
        players = players.map((p) =>
          p.id === evt.playerId ? { ...p, lastActivePartnerSeason: state.season } : p
        );
      }
      if (choiceId === 'sign_partner_kid') {
        cashDelta -= 35_000;
        const kid = createYouthProspect(evt.clubId ?? null, 63, 72);
        kid.age = 17;
        kid.pot = clamp(randInt(83, 92), kid.ovr + 12, 93);
        const signedKid: Player = {
          ...kid,
          isClient: true,
          commissionPct: 12,
          loyalty: 86,
          friendship: 74,
          scoutLevel: 2,
          isInEurope: Boolean(evt.clubId && evt.clubId.startsWith('eur_')),
        };
        players = [signedKid, ...players];
        repDelta += 3;
        xpGain = 55;
        outcomeTitle = `Joia Indicada por ${pName} Contratada!`;
        outcomeText = `Graças à indicação de bastidores de ${pName} no ${cName}, você fechou com ${signedKid.name} (17a, OVR ${signedKid.ovr} / POT ${signedKid.pot}) antes dos rivais!`;
        tags.push(
          { label: `Novo Atleta: ${signedKid.name}`, positive: true },
          { label: `POT ${signedKid.pot}`, positive: true }
        );
      } else {
        extraScouts += 3;
        repDelta += 2;
        xpGain = 25;
        outcomeTitle = 'Olheiros Acionados!';
        outcomeText = `Você agradeceu a dica de ${pName} e liberou +3 Olheiros extras para monitorar a base do ${cName}!`;
        tags.push({ label: '+3 Olheiros', positive: true }, { label: '+2 Reputação', positive: true });
      }
      break;
    }

    case 'active_partner_investment': {
      const pName = evt.extraName ?? 'Sócio-Atleta';
      const amount = evt.amount ?? 350_000;
      if (evt.playerId) {
        players = players.map((p) =>
          p.id === evt.playerId
            ? {
                ...p,
                lastActivePartnerSeason: state.season,
                friendship: clamp((p.friendship ?? 70) + (choiceId === 'accept_player_partner_cash' ? 10 : 15), 0, 100),
              }
            : p
        );
      }
      if (choiceId === 'accept_player_partner_cash') {
        cashDelta += amount;
        repDelta += 3;
        xpGain = 50;
        outcomeTitle = `Aporte de ${pName} Recebido!`;
        outcomeText = `${pName} transferiu ${formatMoney(amount)} para o caixa da ${state.agent.agencyName}! A sociedade está cada vez mais forte!`;
        tags.push({ label: `+${formatMoney(amount)}`, positive: true }, { label: '+3 Reputação', positive: true });
      } else {
        repDelta += 3;
        xpGain = 35;
        outcomeTitle = 'Amizade Fortalecida!';
        outcomeText = `${pName} admirou sua postura de não depender do dinheiro dele (+15 Amizade, +3 Reputação)!`;
        tags.push({ label: '+15 Amizade', positive: true }, { label: '+3 Reputação', positive: true });
      }
      break;
    }
  }

  if (cashDelta !== 0) {
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: `Evento: ${evt.title}`,
        amount: cashDelta,
        scope: 'agency',
      },
      ...financeLogs,
    ];
  }

  const boughtDistressedClubId =
    evt.templateId === 'bankrupt_club_offer' && choiceId === 'buy_distressed_100' && evt.clubId
      ? evt.clubId
      : null;

  const nextOwnedClubIds = boughtDistressedClubId
    ? Array.from(new Set([...(state.ownedClubIds ?? []), boughtDistressedClubId]))
    : state.ownedClubIds;

  const nextUsedTemplates =
    evt.templateId === 'player_deep_talk'
      ? state.usedEventTemplatesThisSeason ?? []
      : Array.from(new Set([...(state.usedEventTemplatesThisSeason ?? []), evt.templateId]));

  const nextRecentHistory =
    evt.templateId === 'player_deep_talk'
      ? state.recentEventHistory ?? []
      : [
          evt.templateId,
          ...(state.recentEventHistory ?? []).filter((id) => id !== evt.templateId),
        ].slice(0, 14);

  let nextState: GameState = {
    ...state,
    usedEventTemplatesThisSeason: nextUsedTemplates,
    recentEventHistory: nextRecentHistory,
    ownedClubId: boughtDistressedClubId ?? state.ownedClubId,
    ownedClubIds: nextOwnedClubIds,
    lastPurchasedClubId: boughtDistressedClubId ?? state.lastPurchasedClubId,
    agent: {
      ...state.agent,
      cash: state.agent.cash + cashDelta,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      divorces: state.agent.divorces + divorcesDelta,
      clientsLost: state.agent.clientsLost + clientsLostDelta,
      corruptionRisk: clamp((state.agent.corruptionRisk ?? 0) + corruptionDelta, 0, 100),
      staff: newStaff,
      children: newChildren,
    },
    clubs,
    players,
    offers,
    horses,
    partner,
    datingPool,
    coachMarket,
    clubStaffBonuses,
    rivalAgencies,
    scoutsRemaining: state.scoutsRemaining + extraScouts,
    financeLogs: financeLogs.slice(0, 60),
    news: news.slice(0, 45),
    activeEvent: {
      ...evt,
      resolved: {
        choiceLabel: choice.label,
        outcomeTitle,
        outcomeText,
        tags,
      },
    },
  };

  nextState = addXp(nextState, xpGain);
  if (xpGain >= 20) {
    const preferred =
      evt.category === 'imprensa' || evt.category === 'patrocinio'
        ? 'influence'
        : evt.category === 'clube' || evt.category === 'presidente'
          ? 'management'
          : evt.category === 'atleta'
            ? 'negotiation'
            : undefined;
    const dyn = grantDynamicSkillReward(nextState, preferred, 0.28, 0.28);
    nextState = dyn.state;
    if (dyn.rewardNote && nextState.activeEvent?.resolved) {
      nextState = {
        ...nextState,
        activeEvent: {
          ...nextState.activeEvent,
          resolved: {
            ...nextState.activeEvent.resolved,
            tags: [
              ...nextState.activeEvent.resolved.tags,
              { label: `⚡ ${dyn.rewardNote}`, positive: true },
            ],
          },
        },
      };
    }
  }
  if (openChildChatId) {
    const opened = openChildChatAction({ ...nextState, activeEvent: null }, openChildChatId);
    return opened.state;
  }
  return nextState;
}

export function dismissEvent(state: GameState): GameState {
  return {
    ...state,
    activeEvent: null,
  };
}

