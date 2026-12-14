import {
  BrandNegotiationSession,
  GameState,
  Player,
  PlayerBrandSponsor,
  PlayerClubOpinion,
} from './types';
import { clamp, findAnyClub, formatMoney, uid } from './format';
import {
  REAL_PLAYER_BRANDS,
  calculateOvrScaledBrandMonthly,
  formatSponsorDuration,
  getBrandOfferedDurationWeeks,
} from './v14Systems';

export {
  calculateOvrScaledBrandMonthly,
  formatSponsorDuration,
  getBrandOfferedDurationWeeks,
};

function addAgentXpLocal(state: GameState, amount: number): GameState {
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
    agent: { ...state.agent, xp, level, skillPoints },
  };
}

// =========================================================================
// 1. ESCALA REALISTA DE PATROCÍNIO POR OVR + PRAZO OFERECIDO PELA EMPRESA!
// =========================================================================

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getPlayerCommercialTier(ovr: number): {
  label: string;
  colorClass: string;
  hint: string;
} {
  if (ovr >= 86) {
    return {
      label: 'Ícone Mundial',
      colorClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
      hint: 'Contratos milionários com marcas globais (R$ 320k–900k/mês)',
    };
  }
  if (ovr >= 80) {
    return {
      label: 'Craque Premium',
      colorClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
      hint: 'Marcas de elite disputam o atleta (R$ 130k–300k/mês)',
    };
  }
  if (ovr >= 74) {
    return {
      label: 'Destaque Nacional',
      colorClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
      hint: 'Boas propostas comerciais (R$ 55k–135k/mês)',
    };
  }
  if (ovr >= 66) {
    return {
      label: 'Titular em Ascensão',
      colorClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
      hint: 'Valores médios de mercado (R$ 20k–55k/mês)',
    };
  }
  if (ovr >= 58) {
    return {
      label: 'Jogador Regional',
      colorClass: 'bg-slate-700/60 text-slate-200 border-slate-600/60',
      hint: 'Cachês modestos de início (R$ 7k–20k/mês)',
    };
  }
  return {
    label: 'Promessa da Base (OVR Baixo)',
    colorClass: 'bg-slate-800 text-slate-400 border-slate-700',
    hint: 'Apenas marcas locais pagando pouco (R$ 2k–7k/mês) até evoluir',
  };
}

// =========================================================================
// 2. CHAT IA INTERATIVO: EMPRESÁRIO × DIRETOR DE MARKETING DA EMPRESA!
// =========================================================================

const BRAND_DIRECTORS: Record<string, { name: string; role: string }> = {
  br_nike: { name: 'Camila Duarte', role: 'Diretora de Marketing • Nike Brasil' },
  br_adidas: { name: 'Henrique Becker', role: 'Head de Sports Marketing • Adidas' },
  br_puma: { name: 'Juliana Vasconcelos', role: 'Gerente de Atletas • Puma' },
  br_lacoste: { name: 'Pierre Laurent', role: 'Diretor de Lifestyle • Lacoste' },
  br_nb: { name: 'Lucas Farias', role: 'Executivo Comercial • New Balance' },
  br_ua: { name: 'Rafael Medeiros', role: 'Coord. de Patrocínios • Under Armour' },
  br_umbro: { name: 'Rodrigo Tavares', role: 'Gerente Comercial • Umbro' },
  br_penalty: { name: 'Marcelo Nogueira', role: 'Supervisor Regional • Penalty' },
  br_redbull: { name: 'Diogo Ferraz', role: 'Head de Talentos • Red Bull' },
  br_coca: { name: 'Fernanda Campos', role: 'Diretora de Campanhas • Coca-Cola' },
  br_mcdonalds: { name: 'Thiago Ribeiro', role: 'Diretor de Mídia • McDonald\'s' },
  br_nestle: { name: 'Beatriz Monteiro', role: 'Gerente de Marca • Nestlé' },
  br_bk: { name: 'Gustavo Santana', role: 'Executivo de Marketing • Burger King' },
  br_gatorade: { name: 'Renato Azevedo', role: 'Head Esportivo • Gatorade' },
  br_guarana: { name: 'Carla Peixoto', role: 'Gerente de Patrocínios • Guaraná Antarctica' },
  br_acai: { name: 'Bruno Leal', role: 'Dono Comercial • Açaí Power Regional' },
  br_apple: { name: 'Sofia Mendes', role: 'Diretora de Embaixadores • Apple' },
  br_netflix: { name: 'André Lemos', role: 'Head de Conteúdo • Netflix' },
  br_samsung: { name: 'Daniel Kwon', role: 'VP de Marketing • Samsung' },
  br_sony: { name: 'Marina Costa', role: 'Diretora PlayStation • Sony' },
  br_globo: { name: 'Eduardo Bittencourt', role: 'Executivo Comercial • Globo / SporTV' },
  br_meli: { name: 'Patrícia Rocha', role: 'Head de Patrocínios • Mercado Livre' },
  br_nubank: { name: 'Felipe Barreto', role: 'Gerente de Parcerias • Nubank' },
  br_radio: { name: 'Júlio César', role: 'Diretor Comercial • Canal Esporte Local' },
};

export function startBrandNegotiationAction(
  state: GameState,
  playerId: string,
  brandId: string
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado na sua carteira.' };

  const tpl = REAL_PLAYER_BRANDS.find((b) => b.id === brandId);
  if (!tpl) return { state, feedback: 'Marca não encontrada.' };

  if (player.ovr < tpl.minOvr) {
    return {
      state,
      feedback: `A ${tpl.brand} só abre negociação para atletas com OVR ${tpl.minOvr}+ (${player.name} tem OVR ${player.ovr}).`,
    };
  }

  const existing = player.brandSponsors ?? [];
  if (existing.some((d) => d.category === tpl.category)) {
    return {
      state,
      feedback: `${player.name} já possui patrocinador ativo na categoria ${tpl.categoryLabel}. Aguarde o contrato vencer!`,
    };
  }

  const baseMonthly = calculateOvrScaledBrandMonthly(
    tpl.baseMonthlyValue,
    player,
    state.agent.reputation,
    state.agent.skills.influence
  );
  // Company opens slightly below their ceiling (~84%) so skillful negotiation pays off!
  const openingMonthly =
    baseMonthly < 12_000
      ? Math.max(2_000, Math.round((baseMonthly * 0.85) / 500) * 500)
      : Math.round((baseMonthly * 0.85) / 2_000) * 2_000;

  const negBonus = state.agent.skills.negotiation * 0.015 + state.agent.skills.influence * 0.012;
  const maxMonthly =
    baseMonthly < 12_000
      ? Math.round((baseMonthly * (1.22 + negBonus)) / 500) * 500
      : Math.round((baseMonthly * (1.22 + negBonus)) / 2_000) * 2_000;

  const offeredWeeks = getBrandOfferedDurationWeeks(tpl.id, tpl.minOvr, player, state.season);
  const startAgentPct = player.commissionPct;
  // Brand can accept up to +5..+8% extra agency activation fee depending on agent skills!
  const maxAgentPct = clamp(
    Math.round(startAgentPct + 4 + Math.floor(state.agent.skills.influence / 3)),
    startAgentPct,
    38
  );

  const dir = BRAND_DIRECTORS[tpl.id] ?? {
    name: 'Roberto Almeida',
    role: `Diretor Comercial • ${tpl.brand}`,
  };
  const club = findAnyClub(state, player.clubId);
  const statsPhrase =
    player.seasonStats.matches > 0
      ? ` acompanhamos os ${player.seasonStats.matches} jogos (${player.seasonStats.goals}G, ${player.seasonStats.assists}A) dele${club ? ` pelo ${club.name}` : ''}`
      : ` acompanhamos o momento dele${club ? ` no ${club.name}` : ''}`;

  const tierComment =
    player.ovr >= 80
      ? `Ele é um atleta de alto calibre (OVR ${player.ovr}), então separamos um orçamento premium.`
      : player.ovr >= 68
        ? `Com o nível atual dele (OVR ${player.ovr}), temos uma proposta sólida de mercado.`
        : `Como ele ainda está em desenvolvimento (OVR ${player.ovr}), nossa oferta inicial é conservadora para testar o retorno comercial.`;

  const openingText = `Olá, ${state.agent.name}! Aqui é ${dir.name}, da ${tpl.brand}. Nós${statsPhrase}. ${tierComment} Nossa proposta inicial para o ${player.name} é de ${formatMoney(openingMonthly)}/mês por ${formatSponsorDuration(offeredWeeks)}, mantendo sua fatia de ${startAgentPct}% (${formatMoney(Math.round(openingMonthly * (startAgentPct / 100)))}/mês para a ${state.agent.agencyName}). O que você propõe?`;

  const session: BrandNegotiationSession = {
    id: uid('bneg'),
    playerId: player.id,
    brandId: tpl.id,
    brandName: tpl.brand,
    brandEmoji: tpl.emoji,
    category: tpl.category,
    categoryLabel: tpl.categoryLabel,
    directorName: dir.name,
    directorRole: dir.role,
    status: 'active',
    patience: clamp(72 + state.agent.skills.negotiation * 2, 65, 95),
    round: 1,
    currentMonthlyValue: openingMonthly,
    currentDurationWeeks: offeredWeeks,
    currentAgentPct: startAgentPct,
    maxMonthlyValue: maxMonthly,
    maxAgentPct,
    preferredDurationWeeks: offeredWeeks,
    messages: [
      {
        sender: 'system',
        text: `💼 Sala Comercial Aberta • ${tpl.brand} propõe ${formatMoney(openingMonthly)}/mês • Prazo: ${formatSponsorDuration(offeredWeeks)} • Sua comissão: ${startAgentPct}%`,
      },
      { sender: 'brand', text: openingText },
    ],
  };

  return {
    state: {
      ...state,
      activeBrandNegotiation: session,
    },
    feedback: `Reunião aberta com ${dir.name} (${tpl.brand})!`,
  };
}

function parseMoneyFromText(raw: string): number | null {
  const s = raw.toLowerCase();
  // Match patterns like "250 mil", "250k", "1.5m", "1,2 milhão", "r$ 120.000"
  const mMilhao = s.match(/(\d+(?:[.,]\d+)?)\s*(?:milh[aãõo]es?|milh[aã]o|m\b)/);
  if (mMilhao) {
    const n = parseFloat(mMilhao[1].replace(',', '.'));
    if (!Number.isNaN(n) && n > 0) return Math.round(n * 1_000_000);
  }
  const mMil = s.match(/(\d+(?:[.,]\d+)?)\s*(?:mil|k\b)/);
  if (mMil) {
    const n = parseFloat(mMil[1].replace(',', '.'));
    if (!Number.isNaN(n) && n > 0) return Math.round(n * 1_000);
  }
  const mPlain = s.match(/(?:r\$\s*)(\d{1,3}(?:\.\d{3})+|\d{4,7})/);
  if (mPlain) {
    const n = parseInt(mPlain[1].replace(/\./g, ''), 10);
    if (!Number.isNaN(n) && n >= 1_000) return n;
  }
  return null;
}

function parsePctFromText(raw: string): number | null {
  const m = raw.match(/(\d{1,2})\s*%/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return !Number.isNaN(n) && n >= 5 && n <= 60 ? n : null;
}

function parseDurationWeeksFromText(raw: string): number | null {
  const s = raw.toLowerCase();
  if (/6\s*mes|meia\s*temp|curto/.test(s)) return 16;
  if (/(?:^|\D)1\s*(?:temp|ano)/.test(s) || /uma\s*temp/.test(s)) return 32;
  if (/(?:^|\D)2\s*(?:temp|anos?)/.test(s) || /duas\s*temp/.test(s)) return 64;
  if (/(?:^|\D)3\s*(?:temp|anos?)/.test(s) || /tr[eê]s\s*temp|longo\s*prazo/.test(s)) return 96;
  return null;
}

export function sendBrandNegotiationMessageAction(
  state: GameState,
  rawText: string
): GameState {
  const neg = state.activeBrandNegotiation;
  if (!neg || neg.status !== 'active') return state;
  const trimmed = rawText.trim();
  if (!trimmed) return state;

  const player = state.players.find((p) => p.id === neg.playerId);
  if (!player) return state;

  const lower = trimmed
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Quick acceptance via chat text!
  if (
    /\b(fechado|fechar|aceito|combinado|pode assinar|vamos assinar|topo|acordo fechado)\b/.test(
      lower
    ) &&
    !/nao\s+aceito|nao\s+fecho/.test(lower)
  ) {
    const withMsg: GameState = {
      ...state,
      activeBrandNegotiation: {
        ...neg,
        messages: [...neg.messages, { sender: 'agent', text: trimmed }],
      },
    };
    return acceptBrandNegotiationAction(withMsg).state;
  }

  let nextVal = neg.currentMonthlyValue;
  let nextWeeks = neg.currentDurationWeeks;
  let nextPct = neg.currentAgentPct;
  let nextMaxVal = neg.maxMonthlyValue;
  let nextPatience = neg.patience;

  const replies: string[] = [];
  const stepUnit = nextVal < 12_000 ? 500 : nextVal < 60_000 ? 2_000 : 5_000;

  const isRude = /\b(ridiculo|piada|lixo|idiota|roubo|absurdo|palhacada|vergonha|esmol)/.test(lower);
  const isPolite = /\b(parceria|juntos|projeto|obrigado|por favor|excelente|construir|imagem)\b/.test(lower);
  const usesStats =
    /\b(gols?|artilheiro|assist|selecao|titulo|overall|ovr|craque|estrela|midia|redes|camisa|torcida|jogando muito|fase)\b/.test(
      lower
    );
  const citesRival =
    /\b(concorrente|outra marca|proposta|nike|adidas|puma|red bull|apple|samsung|rival)\b/.test(
      lower
    );

  if (isRude) {
    nextPatience -= 26;
    replies.push(
      `Peço respeito na mesa, ${state.agent.name}. A ${neg.brandName} tem padrão corporativo e não negocia nesse tom.`
    );
  }

  if (isPolite) {
    nextPatience = clamp(nextPatience + 6, 0, 100);
  }

  if (usesStats) {
    const realBoost =
      player.ovr >= 78 || player.seasonStats.goals >= 5 || player.seasonStats.assists >= 4;
    if (realBoost) {
      nextMaxVal = Math.round((nextMaxVal * 1.07) / stepUnit) * stepUnit;
      nextPatience = clamp(nextPatience + 4, 0, 100);
      replies.push(
        `Você tem um bom ponto: o ${player.name} (OVR ${player.ovr}${player.seasonStats.goals > 0 ? `, ${player.seasonStats.goals} gols na temporada` : ''}) gera ótima visibilidade. Consegui liberar mais margem com o financeiro.`
      );
    } else {
      nextPatience -= 5;
      replies.push(
        `Entendo o potencial do ${player.name}, mas os números atuais dele ainda não justificam pagar patamar de superestrela.`
      );
    }
  }

  if (citesRival) {
    const bluffSuccess = Math.random() < 0.52 + state.agent.skills.influence * 0.035;
    if (bluffSuccess) {
      nextMaxVal = Math.round((nextMaxVal * 1.08) / stepUnit) * stepUnit;
      nextPatience -= 6;
      replies.push(
        `Não queremos perder o ${player.name} para a concorrência! Vou esticar um pouco o teto da campanha para fecharmos hoje.`
      );
    } else {
      nextPatience -= 16;
      replies.push(
        `Se a concorrência está pagando tudo isso, fique à vontade para assinar lá. Nós trabalhamos dentro do nosso orçamento.`
      );
    }
  }

  // 1) Value negotiation (explicit money amount OR asking for higher value)
  const askedMoney = parseMoneyFromText(trimmed);
  const asksHigherMoney =
    askedMoney !== null ||
    /\b(aumenta|subir|mais dinheiro|valor maior|pouco|baixo|melhorar|dobrar|reajuste|cache|mensal)\b/.test(
      lower
    );

  if (asksHigherMoney) {
    const targetAsk =
      askedMoney !== null
        ? askedMoney
        : Math.round((nextVal * 1.2) / stepUnit) * stepUnit;

    if (targetAsk <= nextVal) {
      replies.push(
        `Nosso valor já está em ${formatMoney(nextVal)}/mês — podemos fechar agora mesmo nesse patamar!`
      );
    } else if (targetAsk <= nextMaxVal) {
      // Meet halfway or accept if close
      const newVal =
        targetAsk <= nextVal * 1.12
          ? Math.round(targetAsk / stepUnit) * stepUnit
          : Math.round(((nextVal + targetAsk) / 2) / stepUnit) * stepUnit;
      nextVal = Math.min(nextMaxVal, Math.max(nextVal + stepUnit, newVal));
      nextPatience -= 8;
      replies.push(
        `Consigo melhorar a oferta para ${formatMoney(nextVal)}/mês para o ${player.name}. Já está bem atraente para o nível dele!`
      );
    } else if (targetAsk <= nextMaxVal * 1.38) {
      // Slightly over ceiling -> move closer to ceiling and warn
      const newVal = Math.round(((nextVal + nextMaxVal) / 2) / stepUnit) * stepUnit;
      nextVal = Math.min(nextMaxVal, Math.max(nextVal, newVal));
      nextPatience -= 14;
      replies.push(
        `${formatMoney(targetAsk)}/mês passa do que a matriz aprovou para OVR ${player.ovr}. O máximo que consigo avançar agora é ${formatMoney(nextVal)}/mês.`
      );
    } else {
      // Way too greedy!
      nextPatience -= 22;
      replies.push(
        `${formatMoney(targetAsk)}/mês está totalmente fora da realidade comercial do ${player.name}! Se continuarmos nesse ritmo, vou encerrar a proposta.`
      );
    }
  }

  // 2) Commission / Agency percentage negotiation
  const askedPct = parsePctFromText(trimmed);
  const asksHigherPct =
    askedPct !== null ||
    /\b(porcentagem|percentual|comissao|fatia|taxa|agencia|fee)\b/.test(lower);

  if (asksHigherPct) {
    const desiredPct = askedPct !== null ? askedPct : nextPct + 3;
    if (desiredPct <= nextPct) {
      replies.push(`Sua porcentagem já está garantida em ${nextPct}% sobre o contrato.`);
    } else if (desiredPct <= neg.maxAgentPct) {
      nextPct = desiredPct;
      nextPatience -= 9;
      replies.push(
        `Tudo bem! Como taxa de agenciamento e ativação de marca, aprovamos subir sua comissão para ${nextPct}% (${formatMoney(Math.round(nextVal * (nextPct / 100)))}/mês para a ${state.agent.agencyName}).`
      );
    } else if (desiredPct <= neg.maxAgentPct + 5) {
      nextPct = neg.maxAgentPct;
      nextPatience -= 15;
      replies.push(
        `${desiredPct}% é alto demais para compliance. O teto absoluto que podemos pagar de comissão à sua agência é ${nextPct}%.`
      );
    } else {
      nextPatience -= 22;
      replies.push(
        `Pedir ${desiredPct}% de comissão trava qualquer departamento jurídico! Nosso teto não passa de ${neg.maxAgentPct}%.`
      );
    }
  }

  // 3) Contract duration negotiation
  const askedWeeks = parseDurationWeeksFromText(trimmed);
  const asksDuration =
    askedWeeks !== null || /\b(prazo|tempo|duracao|temporada|meses|anos)\b/.test(lower);

  if (asksDuration) {
    const targetW =
      askedWeeks !== null
        ? askedWeeks
        : nextWeeks === 32
          ? 64
          : nextWeeks === 64
            ? 32
            : 32;
    if (targetW === nextWeeks) {
      replies.push(`Já estamos trabalhando com o prazo de ${formatSponsorDuration(nextWeeks)}.`);
    } else {
      nextWeeks = targetW;
      // Longer commitment gives slight monthly bonus; shorter deal trims slightly!
      if (targetW > neg.preferredDurationWeeks) {
        const bonus = Math.round((nextVal * 0.05) / stepUnit) * stepUnit;
        nextVal = Math.min(nextMaxVal, nextVal + bonus);
        nextPatience -= 5;
        replies.push(
          `Fechar por ${formatSponsorDuration(nextWeeks)} nos dá segurança de campanha — ajustei o prazo e subi para ${formatMoney(nextVal)}/mês!`
        );
      } else {
        nextPatience -= 10;
        replies.push(
          `Nosso plano original era ${formatSponsorDuration(neg.preferredDurationWeeks)}, mas aceito ajustar para ${formatSponsorDuration(nextWeeks)} mantendo ${formatMoney(nextVal)}/mês.`
        );
      }
    }
  }

  if (replies.length === 0) {
    nextPatience -= 6;
    replies.push(
      `Entendi, ${state.agent.name}. No momento nossa proposta está em ${formatMoney(nextVal)}/mês por ${formatSponsorDuration(nextWeeks)} com ${nextPct}% para sua agência. Você quer pedir um valor específico, ajustar sua % ou o prazo, ou já podemos assinar?`
    );
  }

  nextPatience = clamp(nextPatience, 0, 100);
  const nextMessages = [
    ...neg.messages,
    { sender: 'agent' as const, text: trimmed },
    { sender: 'brand' as const, text: replies.join(' ') },
  ];

  if (nextPatience <= 0) {
    return {
      ...state,
      activeBrandNegotiation: {
        ...neg,
        patience: 0,
        round: neg.round + 1,
        status: 'rejected',
        currentMonthlyValue: nextVal,
        currentDurationWeeks: nextWeeks,
        currentAgentPct: nextPct,
        maxMonthlyValue: nextMaxVal,
        messages: [
          ...nextMessages,
          {
            sender: 'system',
            text: `❌ ${neg.directorName} (${neg.brandName}) perdeu a paciência e retirou a proposta comercial da mesa!`,
          },
        ],
      },
    };
  }

  return {
    ...state,
    activeBrandNegotiation: {
      ...neg,
      patience: nextPatience,
      round: neg.round + 1,
      currentMonthlyValue: nextVal,
      currentDurationWeeks: nextWeeks,
      currentAgentPct: nextPct,
      maxMonthlyValue: nextMaxVal,
      messages: nextMessages,
    },
  };
}

export function acceptBrandNegotiationAction(state: GameState): {
  state: GameState;
  feedback: string;
} {
  const neg = state.activeBrandNegotiation;
  if (!neg || neg.status !== 'active') {
    return { state, feedback: 'Nenhuma negociação ativa com marca.' };
  }
  const player = state.players.find((p) => p.id === neg.playerId && p.isClient);
  if (!player) {
    return {
      state: { ...state, activeBrandNegotiation: null },
      feedback: 'Atleta não encontrado.',
    };
  }

  const newDeal: PlayerBrandSponsor = {
    id: uid('pbs'),
    brand: neg.brandName,
    category: neg.category,
    monthlyValue: neg.currentMonthlyValue,
    agentCommissionPct: neg.currentAgentPct,
    weeksRemaining: neg.currentDurationWeeks,
    totalWeeks: neg.currentDurationWeeks,
    signedSeason: state.season,
  };

  const existing = (player.brandSponsors ?? []).filter((d) => d.category !== neg.category);
  const updatedDeals = [...existing, newDeal];
  const nextMonthlySponsor = updatedDeals.reduce((s, d) => s + d.monthlyValue, 0);
  const agentMonthlyCut = Math.round(neg.currentMonthlyValue * (neg.currentAgentPct / 100));

  const summary = `${neg.brandName} fechada para ${player.name}! ${formatMoney(neg.currentMonthlyValue)}/mês por ${formatSponsorDuration(neg.currentDurationWeeks)} • Sua comissão negociada: ${neg.currentAgentPct}% (+${formatMoney(agentMonthlyCut)}/mês)!`;

  const updatedState = addAgentXpLocal(
    {
      ...state,
      players: state.players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              brandSponsors: updatedDeals,
              monthlySponsor: nextMonthlySponsor,
              morale: clamp(p.morale + 7, 0, 100),
              loyalty: clamp(p.loyalty + 6, 0, 100),
            }
          : p
      ),
      agent: {
        ...state.agent,
        reputation: clamp(state.agent.reputation + (neg.currentMonthlyValue >= 100_000 ? 2 : 1), 0, 100),
      },
      news: [
        {
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'mercado' as const,
          highlight: neg.currentMonthlyValue >= 100_000,
          headline: `📣 ${player.name} assina patrocínio oficial com a ${neg.brandName}!`,
          body: `Após reunião comercial conduzida por ${state.agent.name} com ${neg.directorName}, o atleta fechou por ${formatSponsorDuration(neg.currentDurationWeeks)} recebendo ${formatMoney(neg.currentMonthlyValue)}/mês (comissão de ${neg.currentAgentPct}% = ${formatMoney(agentMonthlyCut)}/mês para a ${state.agent.agencyName})!`,
        },
        ...state.news,
      ].slice(0, 65),
      activeBrandNegotiation: {
        ...neg,
        status: 'accepted',
        resultSummary: summary,
        messages: [
          ...neg.messages,
          {
            sender: 'brand',
            text: `Negócio fechado, ${state.agent.name}! É um prazer ter o ${player.name} na família ${neg.brandName} pelos próximos ${formatSponsorDuration(neg.currentDurationWeeks)}. Contrato assinado!`,
          },
          { sender: 'system', text: `✅ ${summary}` },
        ],
      },
    },
    32
  );

  return {
    state: updatedState,
    feedback: `✅ ${summary}`,
  };
}

export function closeBrandNegotiationAction(state: GameState): GameState {
  return { ...state, activeBrandNegotiation: null };
}

// =========================================================================
// 3. CLUBES DE PREFERÊNCIA / SONHO DO JOGADOR + OPINIÃO NA MESA + CRISE!
// =========================================================================

const DREAM_BR_IDS = [
  'clb_fla',
  'clb_pal',
  'clb_cor',
  'clb_sao',
  'clb_flu',
  'clb_bot',
  'clb_cam',
  'clb_int',
  'clb_gre',
  'clb_cru',
  'clb_san',
  'clb_vas',
];

const DREAM_WORLD_IDS = [
  'eur_rma',
  'eur_bar',
  'eur_mci',
  'eur_liv',
  'eur_ars',
  'eur_che',
  'eur_bay',
  'eur_psg',
  'eur_int',
  'eur_mil',
  'eur_juv',
  'sau_hil',
  'usa_mia',
];

/**
 * Retorna (de forma determinística e realista) 2 clubes dos sonhos/preferência para o atleta!
 */
export function getPlayerPreferredClubIds(state: GameState, player: Player): string[] {
  if (player.preferredClubIds && player.preferredClubIds.length > 0) {
    return player.preferredClubIds;
  }

  const validBr = DREAM_BR_IDS.filter(
    (id) => id !== player.clubId && state.clubs.some((c) => c.id === id)
  );
  const validWorld = DREAM_WORLD_IDS.filter(
    (id) => id !== player.clubId && state.europeClubs.some((c) => c.id === id)
  );

  const h = stableHash(`${player.name}_${player.position}`);
  const picks: string[] = [];

  if (player.isInEurope) {
    if (validWorld.length > 0) picks.push(validWorld[h % validWorld.length]);
    if (validBr.length > 0) picks.push(validBr[(h >> 3) % validBr.length]);
  } else if (player.ovr >= 72 || player.pot >= 83) {
    // Promessas/craques no Brasil sonham com 1 gigante brasileiro e 1 gigante mundial!
    if (validBr.length > 0) picks.push(validBr[h % validBr.length]);
    if (validWorld.length > 0) picks.push(validWorld[(h >> 4) % validWorld.length]);
  } else {
    // Atletas de Série B/C/D sonham com grandes clubes brasileiros!
    if (validBr.length > 0) picks.push(validBr[h % validBr.length]);
    if (validBr.length > 1) picks.push(validBr[(h + 5) % validBr.length]);
  }

  return Array.from(new Set(picks)).slice(0, 2);
}

export function evaluatePlayerOpinionOnClub(
  state: GameState,
  player: Player,
  targetClubId: string | null,
  mode: 'transfer' | 'renewal' | 'sign_client' | 'club_buy_player' | 'club_sell_player'
): PlayerClubOpinion {
  const prefIds = getPlayerPreferredClubIds(state, player);
  const preferredClubNames = prefIds
    .map((id) => findAnyClub(state, id)?.name)
    .filter((n): n is string => Boolean(n));

  const targetClub = findAnyClub(state, targetClubId);
  const currentClub = findAnyClub(state, player.clubId);

  if (mode === 'renewal') {
    const happyHere = player.morale >= 65 && !player.refusesToPlay;
    return {
      stance: happyHere ? 'eager' : 'neutral',
      preferredClubNames,
      salaryFlexibility: happyHere ? 0.92 : 1.08,
      quote: happyHere
        ? `"Estou adaptado aqui no ${currentClub?.name ?? 'clube'}, chefe! Se valorizarem meu salário eu renovo com prazer."`
        : `"Olha, ${state.agent.name}, não sei se quero ficar muito tempo... Meu sonho mesmo é jogar em ${preferredClubNames.join(' ou ') || 'um gigante'}, então só renovo se pagarem muito bem."`,
    };
  }

  if (!targetClub) {
    return {
      stance: 'neutral',
      preferredClubNames,
      salaryFlexibility: 1.0,
      quote: `"Confio no seu trabalho, chefe. Vamos ouvir os números."`,
    };
  }

  // 1) DREAM CLUB!!
  if (prefIds.includes(targetClub.id)) {
    return {
      stance: 'dream',
      preferredClubNames,
      salaryFlexibility: 0.62, // Aceita salário até 38% abaixo só para realizar o sonho!
      quote: `"CHEFE, É O ${targetClub.name.toUpperCase()}!! Sempre foi meu sonho vestir essa camisa! Mesmo que o salário venha abaixo do ideal, EU QUERO MUITO IR! Se você melar essa transferência eu vou ficar muito revoltado!"`,
    };
  }

  // Compare club prestige & tier
  const curPrestige = currentClub ? currentClub.prestige : 55;
  const targetPrestige = targetClub.prestige;
  const isStepUp = targetPrestige >= curPrestige + 7 || ('league' in targetClub && !player.isInEurope);
  const isStepDown = Boolean(currentClub && targetPrestige <= curPrestige - 8);

  if (isStepUp) {
    return {
      stance: 'eager',
      preferredClubNames,
      salaryFlexibility: 0.88,
      quote: `"O ${targetClub.name} é um baita salto na minha carreira! Quero ir sim, só garanta um salário justo para mim."`,
    };
  }

  if (isStepDown) {
    return {
      stance: 'reluctant',
      preferredClubNames,
      salaryFlexibility: 1.24,
      quote: `"Sinceramente, chefe, eu NÃO queria ir para o ${targetClub.name}... Prefiro esperar ${preferredClubNames[0] ?? 'um clube maior'}. Só aceito se pagarem um salário muito acima do meu atual!"`,
    };
  }

  return {
    stance: 'neutral',
    preferredClubNames,
    salaryFlexibility: 1.0,
    quote: `"O ${targetClub.name} tem um projeto interessante. Meu sonho mesmo é ${preferredClubNames[0] ?? 'chegar à elite'}, mas se a proposta salarial for boa eu topo ir!"`,
  };
}

/**
 * Quando o empresário RECUSA ou DEIXA MELAR a negociação com um CLUBE DOS SONHOS do atleta:
 * O jogador fica furioso, se recusa a jogar/treinar bem, perde moral/lealdade e cria crise na mídia!
 */
export function applyBlockedDreamClubConsequence(
  state: GameState,
  playerId: string,
  blockedClubId: string | null,
  reason: 'rejected_offer' | 'failed_negotiation'
): { state: GameState; triggered: boolean; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient && !p.retired);
  const blockedClub = findAnyClub(state, blockedClubId);
  if (!player || !blockedClub) {
    return { state, triggered: false, feedback: '' };
  }

  const prefIds = getPlayerPreferredClubIds(state, player);
  if (!prefIds.includes(blockedClub.id)) {
    return { state, triggered: false, feedback: '' };
  }

  const nextLoyalty = clamp(player.loyalty - 24, 5, 100);
  const nextMorale = clamp(player.morale - 28, 10, 100);
  const nextForm = clamp(player.form - 16, 20, 100);
  const actionTxt =
    reason === 'rejected_offer'
      ? `você recusou a oferta do ${blockedClub.name}`
      : `a negociação com o ${blockedClub.name} melou na mesa`;

  const headline = `🚨 CRISE! ${player.name} se revolta após ida ao ${blockedClub.name} melar e cria problema no clube!`;
  const body = `${player.name} sonhava vestir a camisa do ${blockedClub.name}, mas ficou furioso quando ${actionTxt}. O atleta faltou ao treino, se recusou a entrar em campo nas próximas rodadas e ameaça romper com a ${state.agent.agencyName}!`;

  return {
    triggered: true,
    feedback: `🚨 REVOLTA! ${player.name} queria MUITO ir para o ${blockedClub.name}! Ele ficou furioso, se recusa a jogar e perdeu -24 Lealdade e -28 Moral!`,
    state: {
      ...state,
      players: state.players.map((p) =>
        p.id === player.id
          ? {
              ...p,
              preferredClubIds: prefIds,
              loyalty: nextLoyalty,
              morale: nextMorale,
              form: nextForm,
              transferFrustrationWeeks: 5,
              refusesToPlay: true,
              frustratedClubName: blockedClub.name,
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
          headline,
          body,
        },
        ...state.news,
      ].slice(0, 65),
    },
  };
}
