import { ActiveEvent, GameState, OFFICE_CONFIG } from './types';
import { clamp, formatMoney, uid } from './format';
import { createYouthProspect, pick, randInt } from './worldGen';
import { addXp } from './negotiation';

export function maybeGenerateWeeklyEvent(state: GameState): ActiveEvent | null {
  if (state.activeEvent) return state.activeEvent;
  // ~70% chance every week so narrative RPG stays lively and fun!
  if (Math.random() > 0.72) return null;

  const clients = state.players.filter((p) => p.isClient);
  const ownedClub = state.ownedClubId
    ? state.clubs.find((c) => c.id === state.ownedClubId) ?? null
    : null;

  const pool: (() => ActiveEvent)[] = [];

  if (clients.length > 0) {
    const client = pick(clients);
    const clientClub = state.clubs.find((c) => c.id === client.clubId);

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

  return pick(pool)();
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

  let nextState: GameState = {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + cashDelta,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
    },
    clubs,
    players,
    scoutsRemaining: state.scoutsRemaining + extraScouts,
    financeLogs: financeLogs.slice(0, 60),
    news: news.slice(0, 40),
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
  return nextState;
}

export function dismissEvent(state: GameState): GameState {
  return {
    ...state,
    activeEvent: null,
  };
}

