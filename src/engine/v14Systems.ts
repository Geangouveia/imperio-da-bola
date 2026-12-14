import {
  ActiveEvent,
  BrandSponsorCategory,
  GameState,
  NewsItem,
  Player,
  PlayerBrandSponsor,
  WEEKS_PER_SEASON,
} from './types';
import { clamp, findAnyClub, formatMoney, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { getPlayerFriendship } from './v11Systems';

// =========================================================================
// 1. PATROCÍNIOS REAIS INDIVIDUAIS DE ATLETAS (NIKE, ADIDAS, APPLE, GLOBO, RED BULL...)
// =========================================================================

export interface RealBrandTemplate {
  id: string;
  brand: string;
  category: BrandSponsorCategory;
  categoryLabel: string;
  emoji: string;
  minOvr: number;
  baseMonthlyValue: number; // Valor mensal base para o jogador (escala com OVR & fama!)
  tagline: string;
}

export const BRAND_CATEGORY_LABELS: Record<BrandSponsorCategory, string> = {
  esportivo: '👟 Roupas & Material Esportivo',
  alimentos: '🍔 Alimentos & Bebidas',
  tecnologia_tv: '📺 Tecnologia, TV & Streaming',
};

export const REAL_PLAYER_BRANDS: RealBrandTemplate[] = [
  // Roupas & Material Esportivo
  { id: 'br_nike', brand: 'Nike', category: 'esportivo', categoryLabel: 'Material Esportivo', emoji: '✔️', minOvr: 77, baseMonthlyValue: 135_000, tagline: 'Chuteiras exclusivas e campanha global' },
  { id: 'br_adidas', brand: 'Adidas', category: 'esportivo', categoryLabel: 'Material Esportivo', emoji: '👟', minOvr: 75, baseMonthlyValue: 125_000, tagline: 'Linha Predator & presença mundial' },
  { id: 'br_puma', brand: 'Puma', category: 'esportivo', categoryLabel: 'Material Esportivo', emoji: '🐆', minOvr: 70, baseMonthlyValue: 92_000, tagline: 'Embaixador oficial de chuteiras & moda' },
  { id: 'br_lacoste', brand: 'Lacoste', category: 'esportivo', categoryLabel: 'Moda & Lifestyle', emoji: '🐊', minOvr: 72, baseMonthlyValue: 86_000, tagline: 'Coleção casual e eventos VIP' },
  { id: 'br_nb', brand: 'New Balance', category: 'esportivo', categoryLabel: 'Material Esportivo', emoji: '👟', minOvr: 66, baseMonthlyValue: 64_000, tagline: 'Linha esportiva de alta performance' },
  { id: 'br_ua', brand: 'Under Armour', category: 'esportivo', categoryLabel: 'Roupas Esportivas', emoji: '🛡️', minOvr: 62, baseMonthlyValue: 46_000, tagline: 'Roupas de treino e academia' },
  { id: 'br_umbro', brand: 'Umbro', category: 'esportivo', categoryLabel: 'Material Esportivo', emoji: '⚽', minOvr: 55, baseMonthlyValue: 26_000, tagline: 'Clássica no futebol brasileiro' },
  { id: 'br_penalty', brand: 'Penalty', category: 'esportivo', categoryLabel: 'Material Nacional', emoji: '🥅', minOvr: 48, baseMonthlyValue: 16_000, tagline: 'Entrada acessível para promessas da base' },

  // Alimentos & Bebidas
  { id: 'br_redbull', brand: 'Red Bull', category: 'alimentos', categoryLabel: 'Bebidas Energéticas', emoji: '🐂', minOvr: 76, baseMonthlyValue: 118_000, tagline: 'Conteúdo viral e eventos esportivos' },
  { id: 'br_coca', brand: 'Coca-Cola', category: 'alimentos', categoryLabel: 'Bebidas Globais', emoji: '🥤', minOvr: 74, baseMonthlyValue: 110_000, tagline: 'Comercial de TV em horário nobre' },
  { id: 'br_mcdonalds', brand: "McDonald's", category: 'alimentos', categoryLabel: 'Fast-Food', emoji: '🍔', minOvr: 69, baseMonthlyValue: 82_000, tagline: 'Combo assinado pelo atleta nas lojas' },
  { id: 'br_nestle', brand: 'Nestlé', category: 'alimentos', categoryLabel: 'Alimentação & Nutrição', emoji: '🍫', minOvr: 67, baseMonthlyValue: 70_000, tagline: 'Linha esportiva e família' },
  { id: 'br_bk', brand: 'Burger King', category: 'alimentos', categoryLabel: 'Fast-Food', emoji: '👑', minOvr: 63, baseMonthlyValue: 54_000, tagline: 'Campanhas bem-humoradas nas redes' },
  { id: 'br_gatorade', brand: 'Gatorade', category: 'alimentos', categoryLabel: 'Isotônicos', emoji: '⚡', minOvr: 59, baseMonthlyValue: 40_000, tagline: 'Hidratação oficial dentro de campo' },
  { id: 'br_guarana', brand: 'Guaraná Antarctica', category: 'alimentos', categoryLabel: 'Bebidas Brasil', emoji: '🇧🇷', minOvr: 54, baseMonthlyValue: 26_000, tagline: 'Sabor do futebol brasileiro' },
  { id: 'br_acai', brand: 'Açaí Power Regional', category: 'alimentos', categoryLabel: 'Alimentação Local', emoji: '🥣', minOvr: 48, baseMonthlyValue: 14_000, tagline: 'Patrocínio modesto para início de carreira' },

  // Tecnologia, TV & Streaming
  { id: 'br_apple', brand: 'Apple', category: 'tecnologia_tv', categoryLabel: 'Tecnologia Global', emoji: '🍎', minOvr: 79, baseMonthlyValue: 155_000, tagline: 'iPhone & Beats na chegada ao estádio' },
  { id: 'br_netflix', brand: 'Netflix', category: 'tecnologia_tv', categoryLabel: 'TV & Streaming', emoji: '🎬', minOvr: 75, baseMonthlyValue: 115_000, tagline: 'Documentário e ações de estreia' },
  { id: 'br_samsung', brand: 'Samsung', category: 'tecnologia_tv', categoryLabel: 'Tecnologia & TV', emoji: '📱', minOvr: 72, baseMonthlyValue: 100_000, tagline: 'Galaxy & Smart TVs em campanhas' },
  { id: 'br_sony', brand: 'Sony PlayStation', category: 'tecnologia_tv', categoryLabel: 'Games & Tecnologia', emoji: '🎮', minOvr: 70, baseMonthlyValue: 92_000, tagline: 'Lives de futebol digital e comerciais' },
  { id: 'br_globo', brand: 'Globo / SporTV', category: 'tecnologia_tv', categoryLabel: 'Televisão', emoji: '📺', minOvr: 66, baseMonthlyValue: 78_000, tagline: 'Vinhetas, quadros e chamadas na TV aberta' },
  { id: 'br_meli', brand: 'Mercado Livre', category: 'tecnologia_tv', categoryLabel: 'E-commerce Tech', emoji: '📦', minOvr: 60, baseMonthlyValue: 48_000, tagline: 'Entregas rápidas & campanhas de Copa' },
  { id: 'br_nubank', brand: 'Nubank', category: 'tecnologia_tv', categoryLabel: 'Banco Digital Tech', emoji: '💜', minOvr: 55, baseMonthlyValue: 28_000, tagline: 'Parceria digital p/ jovens atletas' },
  { id: 'br_radio', brand: 'Canal Esporte Local', category: 'tecnologia_tv', categoryLabel: 'TV & Rádio Regional', emoji: '📻', minOvr: 48, baseMonthlyValue: 15_000, tagline: 'Chamadas regionais para revelar novos nomes' },
];

function stableBrandHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Curva SUPER REALISTA de patrocínio baseada em OVR + IDADE + DIVISÃO/LIGA + EXPERIÊNCIA:
 * - 17 anos OVR 55 (base/Série D): R$ 1.500 – R$ 3.500/mês
 * - 17 anos OVR 72 (promessa Série A): R$ 8.000 – R$ 22.000/mês (SEM Nike/Apple de R$ 200k!)
 * - 17 anos OVR 81 (fenômeno geracional): R$ 40.000 – R$ 85.000/mês (teto real p/ sub-18!)
 * - 25 anos OVR 81 (titular Série A/Seleção): R$ 135.000 – R$ 280.000/mês
 * - 26 anos OVR 89 (astro Europa): R$ 340.000 – R$ 720.000/mês
 */
export function calculateOvrScaledBrandMonthly(
  baseBrandTier: number,
  player: Player,
  agencyRep: number,
  influenceSkill: number,
  state?: GameState
): number {
  const ovr = clamp(player.ovr, 45, 96);
  let ovrScale: number;
  if (ovr <= 55) {
    ovrScale = 0.08 + Math.max(0, ovr - 48) * 0.02;
  } else if (ovr <= 65) {
    ovrScale = 0.22 + (ovr - 55) * 0.04;
  } else if (ovr <= 75) {
    ovrScale = 0.62 + (ovr - 65) * 0.085;
  } else if (ovr <= 82) {
    ovrScale = 1.47 + (ovr - 75) * 0.18;
  } else {
    ovrScale = 2.73 + (ovr - 82) * 0.34;
  }

  // V16 REALISM: Age & Maturity Factor (a 17-year-old does NOT make R$ 200k+/month from Nike!)
  let ageFactor = 1.0;
  if (player.age <= 17) {
    ageFactor = 0.22;
  } else if (player.age === 18) {
    ageFactor = 0.34;
  } else if (player.age === 19) {
    ageFactor = 0.52;
  } else if (player.age === 20) {
    ageFactor = 0.68;
  } else if (player.age === 21) {
    ageFactor = 0.84;
  } else if (player.age >= 35) {
    ageFactor = player.ovr >= 83 && player.isRealPlayer ? 0.92 : 0.72;
  }

  // V16 REALISM: Professional Experience Factor (proven pro matches vs rookie)
  const totalMatches = player.careerMatches + player.seasonStats.matches;
  const expFactor =
    totalMatches < 10 ? 0.68 : totalMatches < 25 ? 0.84 : totalMatches < 50 ? 0.94 : 1.0;

  // V16 REALISM: Club Division / League Visibility Factor
  let leagueFactor = 1.0;
  if (!player.clubId) {
    leagueFactor = 0.35; // Sem clube não gera exposição de TV
  } else if (player.isInEurope) {
    leagueFactor = 1.24;
  } else if (state) {
    const domClub = state.clubs.find((c) => c.id === player.clubId);
    if (domClub) {
      leagueFactor =
        domClub.division === 1
          ? 1.0
          : domClub.division === 2
            ? 0.72
            : domClub.division === 3
              ? 0.52
              : 0.38;
    }
  }

  const brandFactor = clamp(baseBrandTier / 70_000, 0.35, 2.1);
  const performanceBonus =
    1 +
    Math.min(0.24, player.seasonStats.goals * 0.012 + player.seasonStats.assists * 0.009) +
    ((player.nationalTeamCaps ?? 0) > 0 ? 0.16 : 0) +
    (player.isRealPlayer && ovr >= 82 && player.age >= 20 ? 0.1 : 0);
  const agentInfluenceBonus = 1 + (agencyRep / 100) * 0.1 + influenceSkill * 0.012;

  let raw =
    58_000 *
    ovrScale *
    ageFactor *
    expFactor *
    leagueFactor *
    brandFactor *
    performanceBonus *
    agentInfluenceBonus;

  // Realistic hard caps for U-18 / U-19 players so a 17yo NEVER gets absurd veteran superstar money!
  if (player.age <= 17) {
    const u17Cap = ovr >= 80 ? 75_000 : ovr >= 72 ? 24_000 : ovr >= 64 ? 10_000 : 4_500;
    raw = Math.min(raw, u17Cap);
  } else if (player.age === 18) {
    const u18Cap = ovr >= 80 ? 115_000 : ovr >= 72 ? 42_000 : ovr >= 64 ? 16_000 : 7_000;
    raw = Math.min(raw, u18Cap);
  }

  if (raw < 10_000) return Math.max(1_500, Math.round(raw / 500) * 500);
  if (raw < 60_000) return Math.round(raw / 2_000) * 2_000;
  return Math.round(raw / 5_000) * 5_000;
}

export function getBrandOfferedDurationWeeks(
  brandId: string,
  minOvr: number,
  player: Player,
  season: number
): number {
  const h = stableBrandHash(`${brandId}_${player.id}_${season}`) % 100;
  if (player.age >= 35) return h < 45 ? 16 : 32;
  if (minOvr >= 74 && player.ovr >= 78) {
    if (h < 20) return 32;
    if (h < 72) return 64;
    return 96;
  }
  if (minOvr >= 64) return h < 55 ? 32 : 64;
  return h < 45 ? 16 : 32;
}

export function formatSponsorDuration(weeks: number): string {
  if (weeks <= 16) return '6 meses (16 sem.)';
  if (weeks <= 32) return '1 temporada (32 sem.)';
  if (weeks <= 64) return '2 temporadas (64 sem.)';
  return '3 temporadas (96 sem.)';
}

export interface ComputedBrandOffer extends RealBrandTemplate {
  monthlyValue: number;
  agentMonthlyCut: number;
  agentWeeklyCut: number;
  offeredWeeks: number;
  offeredDurationLabel: string;
  eligible: boolean;
  lockReason?: string;
  alreadyHasCategory: boolean;
  alreadySignedBrand: boolean;
}

export function getPlayerBrandOffers(
  state: GameState,
  player: Player
): ComputedBrandOffer[] {
  const activeDeals = player.brandSponsors ?? [];
  const usedCategories = new Set(activeDeals.map((d) => d.category));
  const usedBrands = new Set(activeDeals.map((d) => d.brand));
  const totalProMatches = player.careerMatches + player.seasonStats.matches;

  return REAL_PLAYER_BRANDS.map((tpl) => {
    const monthlyValue = calculateOvrScaledBrandMonthly(
      tpl.baseMonthlyValue,
      player,
      state.agent.reputation,
      state.agent.skills.influence,
      state
    );
    const agentMonthlyCut = Math.round(monthlyValue * (player.commissionPct / 100));
    const agentWeeklyCut = Math.round(agentMonthlyCut / 4);
    const offeredWeeks = getBrandOfferedDurationWeeks(tpl.id, tpl.minOvr, player, state.season);
    const effectiveMinOvr = Math.max(48, tpl.minOvr - Math.floor(state.agent.skills.influence / 4));

    // V16 Realism gates: Global mega-brands (Nike, Adidas, Apple, Red Bull, Coca-Cola, Netflix)
    // require adult professional stature (19+ years OR generational phenomenon OVR 82+ with 20+ pro matches)!
    const isMegaBrand = tpl.minOvr >= 74;
    const isMidBrand = tpl.minOvr >= 66 && tpl.minOvr < 74;

    let eligible = true;
    let lockReason: string | undefined;

    if (player.ovr < effectiveMinOvr) {
      eligible = false;
      lockReason = `Exige OVR ${effectiveMinOvr}+`;
    } else if (isMegaBrand && player.age < 19 && !(player.ovr >= 82 && totalProMatches >= 20)) {
      eligible = false;
      lockReason = `Marca global exige 19+ anos (ou fenômeno OVR 82+ c/ 20J)`;
    } else if (isMegaBrand && totalProMatches < 15) {
      eligible = false;
      lockReason = `Exige 15+ jogos prof. (atual: ${totalProMatches}J)`;
    } else if (isMidBrand && player.age <= 17 && player.ovr < 74) {
      eligible = false;
      lockReason = `Exige 18+ anos ou OVR 74+ para fechar`;
    }

    return {
      ...tpl,
      monthlyValue,
      agentMonthlyCut,
      agentWeeklyCut,
      offeredWeeks,
      offeredDurationLabel: formatSponsorDuration(offeredWeeks),
      eligible,
      lockReason,
      alreadyHasCategory: usedCategories.has(tpl.category),
      alreadySignedBrand: usedBrands.has(tpl.brand),
    };
  });
}

export function signPlayerBrandSponsorAction(
  state: GameState,
  playerId: string,
  brandId: string,
  explicitDurationWeeks?: number
): { state: GameState; feedback: string } {
  const player = state.players.find((p) => p.id === playerId && p.isClient && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado na sua carteira.' };

  const offers = getPlayerBrandOffers(state, player);
  const chosen = offers.find((o) => o.id === brandId);
  if (!chosen) return { state, feedback: 'Marca não encontrada.' };
  if (chosen.alreadySignedBrand) {
    return { state, feedback: `${player.name} já é patrocinado pela ${chosen.brand}!` };
  }
  if (chosen.alreadyHasCategory) {
    return {
      state,
      feedback: `${player.name} já possui contrato ativo na categoria "${BRAND_CATEGORY_LABELS[chosen.category]}". Aguarde o vencimento para trocar de marca!`,
    };
  }
  if (!chosen.eligible) {
    return {
      state,
      feedback: `A ${chosen.brand} exige atleta com nível mais alto (OVR ${chosen.minOvr}+) ou mais Influência da sua agência!`,
    };
  }

  const weeks = explicitDurationWeeks ?? chosen.offeredWeeks;
  const durationLabel = formatSponsorDuration(weeks);
  const newDeal: PlayerBrandSponsor = {
    id: uid('pbs'),
    brand: chosen.brand,
    category: chosen.category,
    monthlyValue: chosen.monthlyValue,
    agentCommissionPct: player.commissionPct,
    weeksRemaining: weeks,
    totalWeeks: weeks,
    signedSeason: state.season,
  };

  const nextDeals = [...(player.brandSponsors ?? []), newDeal];
  const nextMonthlySponsor = nextDeals.reduce((sum, d) => sum + d.monthlyValue, 0);

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          reputation: clamp(state.agent.reputation + 1, 0, 100),
        },
        players: state.players.map((p) =>
          p.id === player.id
            ? {
                ...p,
                brandSponsors: nextDeals,
                monthlySponsor: nextMonthlySponsor,
                loyalty: clamp(p.loyalty + 7, 0, 100),
                morale: clamp(p.morale + 5, 0, 100),
                friendship: clamp((p.friendship ?? 20) + 6, 0, 100),
              }
            : p
        ),
        news: [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'mercado' as const,
            highlight: chosen.monthlyValue >= 100_000,
            headline: `📣 ${player.name} fecha patrocínio oficial com a ${chosen.brand}!`,
            body: `Intermediado por ${state.agent.name}, o contrato de ${durationLabel} paga ${formatMoney(chosen.monthlyValue)}/mês ao atleta — rendendo ${player.commissionPct}% (${formatMoney(chosen.agentMonthlyCut)}/mês) à ${state.agent.agencyName}!`,
          },
          ...state.news,
        ].slice(0, 65),
      },
      25
    ),
    feedback: `✅ ${chosen.brand} fechada para ${player.name}! Jogador recebe ${formatMoney(chosen.monthlyValue)}/mês por ${durationLabel} e sua agência fatura ${player.commissionPct}% (${formatMoney(chosen.agentMonthlyCut)}/mês)!`,
  };
}

export function tickWeeklyPlayerBrandSponsors(state: GameState): GameState {
  const expiredNotices: NewsItem[] = [];
  const nextPlayers = state.players.map((p) => {
    if (!p.brandSponsors || p.brandSponsors.length === 0) return p;
    const remaining: PlayerBrandSponsor[] = [];
    for (const deal of p.brandSponsors) {
      if (deal.weeksRemaining - 1 <= 0) {
        if (p.isClient) {
          expiredNotices.push({
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'mercado',
            headline: `📝 Contrato de ${p.name} com a ${deal.brand} encerrou`,
            body: `O patrocínio de ${formatMoney(deal.monthlyValue)}/mês chegou ao fim. Abra o painel de Patrocínios do atleta para fechar com uma nova marca!`,
          });
        }
      } else {
        remaining.push({ ...deal, weeksRemaining: deal.weeksRemaining - 1 });
      }
    }
    const nextMonthly = remaining.reduce((s, d) => s + d.monthlyValue, 0);
    return {
      ...p,
      brandSponsors: remaining,
      monthlySponsor: nextMonthly,
    };
  });

  return {
    ...state,
    players: nextPlayers,
    news: [...expiredNotices, ...state.news].slice(0, 65),
  };
}

// =========================================================================
// 2. SÓCIO-ATLETA EM ATIVIDADE (CONTRIBUI & INDICA JOIAS MESMO JOGANDO!)
// =========================================================================

export function inviteActivePlayerAsPartnerAction(
  state: GameState,
  playerId: string
): { state: GameState; feedback: string } {
  if (state.agent.agencyResigned) {
    return { state, feedback: 'Você renunciou à agência para presidir um clube.' };
  }
  const player = state.players.find((p) => p.id === playerId && !p.retired);
  if (!player) return { state, feedback: 'Atleta não encontrado.' };
  if (player.isActiveCompanyPartner) {
    return { state, feedback: `${player.name} já é Sócio-Atleta ativo da ${state.agent.agencyName}!` };
  }

  const isSponsoredByBet = Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(player.id));
  const friendship = getPlayerFriendship(player, isSponsoredByBet);

  if (friendship < 65) {
    return {
      state,
      feedback: `Amizade com ${player.name} está em ${friendship}%. Alcance pelo menos 65% de Amizade (conversando ou presenteando) para convidá-lo a ser Sócio-Atleta enquanto ainda joga!`,
    };
  }

  const formalizationCost = 40_000;
  if (state.agent.cash < formalizationCost) {
    return {
      state,
      feedback: `O contrato societário custa ${formatMoney(formalizationCost)} em cartório/jurídico.`,
    };
  }

  // Acceptance chance scales smoothly with friendship (65% -> ~62%, 85%+ -> ~95%)
  const acceptChance = clamp(0.42 + (friendship - 55) * 0.016 + state.agent.skills.influence * 0.015, 0.5, 0.98);
  if (Math.random() > acceptChance) {
    return {
      state: {
        ...state,
        players: state.players.map((p) =>
          p.id === player.id ? { ...p, friendship: clamp(friendship + 3, 0, 100) } : p
        ),
      },
      feedback: `${player.name} ficou lisonjeado com o convite, mas disse que quer focar mais um pouco no clube antes de entrar como sócio. Aumente a amizade (${friendship}%) e tente novamente!`,
    };
  }

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash - formalizationCost,
          reputation: clamp(state.agent.reputation + 4, 0, 100),
          milestones: [
            {
              season: state.season,
              week: state.week,
              text: `${player.name} entrou como Sócio-Atleta da ${state.agent.agencyName} mesmo em atividade!`,
            },
            ...state.agent.milestones,
          ].slice(0, 30),
        },
        players: state.players.map((p) =>
          p.id === player.id
            ? {
                ...p,
                isActiveCompanyPartner: true,
                friendship: clamp(friendship + 10, 0, 100),
                loyalty: clamp(p.loyalty + 15, 0, 100),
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
            headline: `🤝 PARCERIA DE PESO! ${player.name} vira sócio da ${state.agent.agencyName} mesmo ainda jogando!`,
            body: `Com forte amizade nos bastidores, ${player.name} se junta como Sócio-Atleta da empresa de ${state.agent.name} — poderá fazer aportes financeiros e indicar garotos da base de seu clube!`,
          },
          ...state.news,
        ].slice(0, 65),
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Sociedade Atleta Ativo: ${player.name}`,
            amount: -formalizationCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      45
    ),
    feedback: `🎉 ${player.name} ACEITOU ser Sócio-Atleta da ${state.agent.agencyName} mesmo jogando! De tempos em tempos ele poderá aportar dinheiro e indicar joias da base do clube dele!`,
  };
}

/**
 * Generates an autonomous contribution event from an active Player-Partner (e.g. Yuri Alberto!)
 * Strictly limited to at most once every 1–2 seasons per partner so it feels realistic & special!
 */
export function maybeBuildActivePlayerPartnerEvent(state: GameState): ActiveEvent | null {
  if (state.agent.agencyResigned) return null;

  const eligiblePartners = state.players.filter(
    (p) =>
      p.isActiveCompanyPartner &&
      !p.retired &&
      (p.lastActivePartnerSeason === undefined || state.season - p.lastActivePartnerSeason >= 1)
  );
  if (eligiblePartners.length === 0) return null;

  const blocked = new Set([
    ...(state.usedEventTemplatesThisSeason ?? []),
    ...(state.recentEventHistory ?? []),
  ]);

  const partner = pick(eligiblePartners);
  const club = findAnyClub(state, partner.clubId);
  const clubName = club?.name ?? 'seu clube atual';

  const pool: (() => ActiveEvent)[] = [];

  if (!blocked.has('active_partner_youth_tip')) {
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'active_partner_youth_tip',
      category: 'atleta',
      title: `💎 ${partner.name} Indicou um Garoto da Base do ${clubName}!`,
      speaker: partner.name,
      speakerRole: `Sócio-Atleta em Atividade • ${clubName}`,
      playerId: partner.id,
      clubId: partner.clubId ?? undefined,
      extraName: `${partner.name}|${clubName}`,
      description: `"Fala ${state.agent.name}! No treino coletivo de hoje aqui no ${clubName}, subiu um garoto de 17 anos da base que acabou com o treino! Nenhuma agência fechou com ele ainda — já falei de você para o pai dele. Quer fechar agora?"`,
      choices: [
        {
          id: 'sign_partner_kid',
          label: `Fechar com a joia indicada por ${partner.name} (Luvas R$ 35 mil)`,
          hint: 'Assina direto uma promessa de 17 anos com alto potencial (POT 83–92) p/ sua carteira!',
          cost: 35_000,
          tone: 'bold',
        },
        {
          id: 'scout_only_kid',
          label: 'Agradecer a dica e mandar olheiros observarem primeiro (+3 Olheiros)',
          hint: 'Sem custo; você ganha +3 Olheiros extras e +2 Reputação!',
          tone: 'safe',
        },
      ],
    }));
  }

  if (!blocked.has('active_partner_investment')) {
    const baseAmt =
      partner.ovr >= 85
        ? randInt(1_400_000, 2_800_000)
        : partner.ovr >= 78
          ? randInt(420_000, 980_000)
          : randInt(150_000, 380_000);
    const amount = Math.round(baseAmt / 10_000) * 10_000;
    pool.push(() => ({
      id: uid('evt'),
      templateId: 'active_partner_investment',
      category: 'agencia',
      title: `💰 ${partner.name} Quer Aportar ${formatMoney(amount)} na Empresa!`,
      speaker: partner.name,
      speakerRole: `Sócio-Atleta em Atividade • ${clubName}`,
      playerId: partner.id,
      amount,
      extraName: partner.name,
      description: `"Salve, ${state.agent.name}! Acabei de receber minhas premiações e direitos de imagem no ${clubName}. Como sou sócio da ${state.agent.agencyName} e confio 100% no seu trabalho, quero investir ${formatMoney(amount)} do meu bolso para ajudarmos a empresa a crescer!"`,
      choices: [
        {
          id: 'accept_player_partner_cash',
          label: `Aceitar aporte de ${formatMoney(amount)} no caixa da agência`,
          hint: `Entra +${formatMoney(amount)} imediatos + 3 Reputação e +10 Amizade!`,
          tone: 'money',
        },
        {
          id: 'decline_player_partner_cash',
          label: 'Agradecer e dizer para ele guardar o dinheiro dele',
          hint: 'Sem entrada financeira, mas eleva +15 Amizade e +3 Reputação!',
          tone: 'safe',
        },
      ],
    }));
  }

  if (pool.length === 0) return null;
  return pick(pool)();
}

// =========================================================================
// 3. JORNALISMO ESPORTIVO DETALHADO COM CONSEQUÊNCIAS REAIS EM CAMPO!
// =========================================================================

export function generateDetailedJournalismAndEffects(state: GameState): {
  players: Player[];
  news: NewsItem[];
} {
  const activePlayers = state.players.filter((p) => !p.retired && p.clubId && p.ovr >= 68);
  if (activePlayers.length < 4) {
    return { players: state.players, news: [] };
  }

  // Prefer real players and clients so headlines feel alive and recognizable (e.g. Yuri Alberto, Ganso, Pedro, Vini Jr!)
  const spotlightPool = activePlayers.filter((p) => p.isRealPlayer || p.isClient);
  const pickPool = spotlightPool.length >= 4 ? spotlightPool : activePlayers;

  const extraNews: NewsItem[] = [];
  const formAdjust = new Map<string, { formDelta: number; moraleDelta: number }>();

  // Story 1: Off-pitch drama that ACTUALLY hurts next match performance (e.g. seen at mall / late night!)
  if (Math.random() < 0.72) {
    const culprit = pick(pickPool);
    const club = findAnyClub(state, culprit.clubId);
    const cName = club?.name ?? 'seu clube';
    const scenarios = [
      {
        headline: `🛍️ BASTIDORES: ${culprit.name} é flagrado passeando no shopping até tarde antes de treino no ${cName}!`,
        body: `Torcedores fotografaram ${culprit.name} em um shopping de luxo horas antes da reapresentação no CT do ${cName}. O episódio gerou incômodo na comissão técnica, rendeu advertência interna e derrubou o foco do atleta para a rodada (-10 Forma, -6 Moral).`,
        formDelta: -10,
        moraleDelta: -6,
      },
      {
        headline: `🌃 POLÊMICA NA NOITE: ${culprit.name} chega atrasado no CT do ${cName} após festa`,
        body: `Segundo apuração da imprensa esportiva, ${culprit.name} perdeu o início do treino tático no ${cName} e levou bronca pesada no vestiário. O rendimento físico deve cair na próxima partida (-9 Forma, -7 Moral).`,
        formDelta: -9,
        moraleDelta: -7,
      },
      {
        headline: `⚡ BATE-BOCA NO TREINO! ${culprit.name} discute feio com companheiro no ${cName}`,
        body: `Um carrinho mais forte no coletivo do ${cName} terminou em discussão acalorada envolvendo ${culprit.name}. A diretoria abafou o caso, mas o clima no vestiário ficou tenso (-7 Forma, -8 Moral).`,
        formDelta: -7,
        moraleDelta: -8,
      },
    ];
    const sc = pick(scenarios);
    formAdjust.set(culprit.id, { formDelta: sc.formDelta, moraleDelta: sc.moraleDelta });
    extraNews.push({
      id: uid('news'),
      season: state.season,
      week: state.week,
      category: 'bastidores',
      highlight: Boolean(culprit.isClient),
      headline: sc.headline,
      body: sc.body,
    });
  }

  // Story 2: Brilliant training / leadership story that ACTUALLY boosts performance!
  if (Math.random() < 0.78) {
    const hero = pick(pickPool.filter((p) => !formAdjust.has(p.id)));
    if (hero) {
      const club = findAnyClub(state, hero.clubId);
      const cName = club?.name ?? 'seu clube';
      const positiveStories = [
        {
          headline: `🔥 SHOW NO CT! ${hero.name} arrebenta no coletivo do ${cName} e empolga comissão técnica`,
          body: `Com intensidade máxima e jogadas de efeito nos treinos da semana no ${cName}, ${hero.name} recebeu elogios públicos do treinador e chega voando para o próximo compromisso (+8 Forma, +6 Moral)!`,
          formDelta: 8,
          moraleDelta: 6,
        },
        {
          headline: `👏 LIDERANÇA! ${hero.name} reúne elenco do ${cName} e faz discurso forte antes da rodada`,
          body: `Em momento importante da temporada, ${hero.name} tomou a frente no vestiário do ${cName}, motivou os jovens da base e foi ovacionado pela torcida na saída do treino (+7 Forma, +8 Moral).`,
          formDelta: 7,
          moraleDelta: 8,
        },
        {
          headline: `💪 FOCO TOTAL: ${hero.name} faz treinos extras de finalização no ${cName}`,
          body: `Depois do expediente oficial no CT do ${cName}, ${hero.name} ficou mais uma hora aperfeiçoando chutes e posicionamento. Analistas preveem grande atuação na próxima rodada (+9 Forma, +4 Moral).`,
          formDelta: 9,
          moraleDelta: 4,
        },
      ];
      const st = pick(positiveStories);
      formAdjust.set(hero.id, { formDelta: st.formDelta, moraleDelta: st.moraleDelta });
      extraNews.push({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'rodada',
        highlight: Boolean(hero.isClient),
        headline: st.headline,
        body: st.body,
      });
    }
  }

  // Story 3: Transfer rumor / market buzz story!
  if (Math.random() < 0.65) {
    const target = pick(pickPool.filter((p) => !formAdjust.has(p.id)));
    if (target) {
      const club = findAnyClub(state, target.clubId);
      const foreignSuitors = ['Premier League', 'La Liga', 'Serie A Italiana', 'Ligue 1', 'Liga Portugal', 'Saudi Pro League'];
      const suitor = pick(foreignSuitors);
      extraNews.push({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'mercado',
        headline: `👀 OLHEIROS NA ARQUIBANCADA! Clubes da ${suitor} monitoram ${target.name} (${club?.shortName ?? 'BR'})`,
        body: `Representantes europeus estiveram presentes no último jogo acompanhando ${target.name} (${target.age} anos, avaliado em ${formatMoney(target.marketValue)}). Uma proposta oficial pode esquentar a próxima janela de transferências!`,
      });
    }
  }

  const updatedPlayers =
    formAdjust.size > 0
      ? state.players.map((p) => {
          const adj = formAdjust.get(p.id);
          if (!adj) return p;
          return {
            ...p,
            form: clamp(p.form + adj.formDelta, 20, 100),
            morale: clamp(p.morale + adj.moraleDelta, 15, 100),
          };
        })
      : state.players;

  return { players: updatedPlayers, news: extraNews };
}
