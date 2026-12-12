import { Club, EuropeClub, GameState, Player, WEEKS_PER_SEASON } from './types';

export type AnyClub = Club | EuropeClub;

export function findAnyClub(state: GameState, clubId: string | null | undefined): AnyClub | null {
  if (!clubId) return null;
  return (
    state.clubs.find((c) => c.id === clubId) ??
    state.europeClubs.find((c) => c.id === clubId) ??
    null
  );
}

export function getLifestylePrestige(state: GameState): number {
  const assetsPts = state.assets.reduce((s, a) => s + a.prestigeBonus, 0);
  const harasPts = state.haras.owned ? state.haras.level * 12 : 0;
  const horsesPts = state.horses.reduce((s, h) => s + Math.floor(h.wins * 3), 0);
  return assetsPts + harasPts + horsesPts;
}

export function getDivisionLetter(div: 1 | 2 | 3 | 4): string {
  return div === 1 ? 'A' : div === 2 ? 'B' : div === 3 ? 'C' : 'D';
}

export function hasEncryptedPhone(state: GameState): boolean {
  return state.assets.some((a) => a.catalogId === 'phone_vertu');
}

export function getAbsoluteWeek(season: number, week: number): number {
  return season * WEEKS_PER_SEASON + week;
}

export function isNegotiationBlocked(state: GameState, key: string): boolean {
  const until = state.blockedNegotiations?.[key];
  if (!until) return false;
  return getAbsoluteWeek(state.season, state.week) < until;
}

export function formatContractRemaining(weeksLeft: number): string {
  if (weeksLeft <= 0) return 'Sem contrato';
  const years = Math.floor(weeksLeft / WEEKS_PER_SEASON);
  const remWeeks = weeksLeft % WEEKS_PER_SEASON;
  const months = Math.max(0, Math.round((remWeeks / WEEKS_PER_SEASON) * 12));
  if (years === 0) {
    return months <= 1 ? 'Último mês!' : `${months} meses`;
  }
  return months > 0 ? `${years}a ${months}m` : `${years} ano${years > 1 ? 's' : ''}`;
}

export function getTransferWindowStatus(week: number): {
  open: boolean;
  label: string;
  detail: string;
} {
  if (week <= 4) {
    return { open: true, label: 'Janela de Verão ABERTA', detail: `Fecha após Sem. 4` };
  }
  if (week >= 16 && week <= 18) {
    return { open: true, label: 'Janela de Inverno ABERTA', detail: `Fecha após Sem. 18` };
  }
  if (week >= 30) {
    return { open: true, label: 'Janela Pós-Temp. ABERTA', detail: `Até Sem. 32` };
  }
  const nextOpen = week < 16 ? 16 : 30;
  return {
    open: false,
    label: 'Janela FECHADA',
    detail: `Próxima janela na Sem. ${nextOpen}`,
  };
}

export function formatMoney(value: number, compact = true): string {
  const neg = value < 0;
  const abs = Math.abs(Math.round(value));
  let formatted: string;

  if (compact) {
    if (abs >= 1_000_000_000) {
      formatted = `R$ ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} B`;
    } else if (abs >= 1_000_000) {
      formatted = `R$ ${(abs / 1_000_000).toFixed(2).replace('.', ',')} M`;
    } else if (abs >= 10_000) {
      formatted = `R$ ${(abs / 1_000).toFixed(1).replace('.', ',').replace(',0', '')} mil`;
    } else {
      formatted = `R$ ${abs.toLocaleString('pt-BR')}`;
    }
  } else {
    formatted = `R$ ${abs.toLocaleString('pt-BR')}`;
  }

  return neg ? `-${formatted}` : formatted;
}

export function getSeasonPhase(week: number): {
  label: string;
  isWindowOpen: boolean;
  matchRound: number | null;
  badgeColor: string;
} {
  if (week <= 4) {
    return {
      label: 'Janela de Verão',
      isWindowOpen: true,
      matchRound: null,
      badgeColor: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
    };
  }
  if (week >= 5 && week <= 15) {
    return {
      label: `1º Turno • Rodada ${week - 4}`,
      isWindowOpen: false,
      matchRound: week - 4,
      badgeColor: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
    };
  }
  if (week >= 16 && week <= 18) {
    return {
      label: 'Janela do Meio do Ano',
      isWindowOpen: true,
      matchRound: null,
      badgeColor: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    };
  }
  if (week >= 19 && week <= 29) {
    return {
      label: `2º Turno • Rodada ${week - 7}`,
      isWindowOpen: false,
      matchRound: week - 7,
      badgeColor: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
    };
  }
  return {
    label: week === WEEKS_PER_SEASON ? 'Encerramento da Temporada' : 'Pós-Temporada & Premiações',
    isWindowOpen: true,
    matchRound: null,
    badgeColor: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
  };
}

export function getOvrBadgeStyle(ovr: number): string {
  if (ovr >= 82) return 'bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-emerald-500/30';
  if (ovr >= 75) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-amber-500/25';
  if (ovr >= 67) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-950 shadow-slate-400/20';
  return 'bg-gradient-to-br from-orange-400/80 to-amber-800 text-white shadow-orange-900/25';
}

export function getPositionStyle(pos: Player['position']): string {
  switch (pos) {
    case 'GOL':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'ZAG':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'LAT':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    case 'MEI':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'ATA':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
}

export function getAvgRating(player: Player): number {
  if (player.seasonStats.matches === 0) return 0;
  return Number((player.seasonStats.ratingSum / player.seasonStats.matches).toFixed(1));
}

export function sortLeagueTable(clubs: Club[]): Club[] {
  return [...clubs].sort((a, b) => {
    if (b.table.points !== a.table.points) return b.table.points - a.table.points;
    if (b.table.won !== a.table.won) return b.table.won - a.table.won;
    const gdA = a.table.gf - a.table.ga;
    const gdB = b.table.gf - b.table.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.table.gf !== a.table.gf) return b.table.gf - a.table.gf;
    return a.name.localeCompare(b.name);
  });
}

export function getClubSquadOvr(clubId: string, players: Player[]): number {
  const squad = players
    .filter((p) => p.clubId === clubId && p.injuredWeeks === 0)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 11);
  if (squad.length === 0) return 58;
  return Math.round(squad.reduce((acc, p) => acc + p.ovr, 0) / squad.length);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

