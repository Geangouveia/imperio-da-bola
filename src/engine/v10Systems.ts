import {
  ActiveEvent,
  AgentChild,
  AgentSkills,
  AgentVices,
  ChildLifeStatus,
  ChildSchoolTier,
  Club,
  ClubSponsorDeal,
  F1LiveRaceState,
  GameState,
  Player,
} from './types';
import { clamp, formatMoney, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';
import { getDefaultVices } from './v6Systems';
import { getRacingCarPower } from './v8Systems';

// =========================================================================
// 1. CUSTO MIDIÁTICO REALISTA PARA CONTRATAR JOGADORES FAMOSOS
// =========================================================================

const GLOBAL_MEDIA_ICONS = new Set([
  'Cristiano Ronaldo',
  'Lionel Messi',
  'Neymar Jr.',
  'Kylian Mbappé',
  'Vinícius Júnior',
  'Erling Haaland',
  'Jude Bellingham',
  'Lamine Yamal',
  'Mohamed Salah',
  'Karim Benzema',
  'Luis Suárez',
  'Harry Kane',
  'Kevin De Bruyne',
  'Robert Lewandowski',
  'Rodri',
  'Rodrygo',
  'Raphinha',
  'Pedri',
  'Florian Wirtz',
  'Bukayo Saka',
  'Cole Palmer',
  'Endrick',
  'Estêvão',
  'Federico Valverde',
  'Jamal Musiala',
  'Lautaro Martínez',
  'Khvicha Kvaratskhelia',
  'Sadio Mané',
  'Riyad Mahrez',
  'N\'Golo Kanté',
  'Marco Reus',
]);

const NATIONAL_MEDIA_STARS = new Set([
  'Gabigol',
  'Memphis Depay',
  'Hulk',
  'Arrascaeta',
  'Philippe Coutinho',
  'Lucas Moura',
  'Oscar',
  'Vitor Roque',
  'Dudu',
  'Pedro',
  'Gerson',
  'Bruno Henrique',
  'Thiago Silva',
  'Paulo Henrique Ganso',
  'Jhon Arias',
  'Yuri Alberto',
  'Rodrigo Garro',
  'Veiga',
  'Weverson',
  'Luiz Henrique',
  'Igor Jesus',
  'Thiago Almada',
  'Savarino',
  'Paulinho',
  'Matheus Pereira',
  'Cássio',
  'Alan Patrick',
  'Rafael Borré',
  'Martin Braithwaite',
  'Franco Cristaldo',
  'Dimitri Payet',
  'Pablo Vegetti',
  'Roberto Firmino',
  'Malcom',
  'Aleksandar Mitrović',
  'Sergio Busquets',
  'Jordi Alba',
]);

export interface MediaStarProfile {
  tier: 'normal' | 'nacional' | 'internacional' | 'icone_mundial';
  label: string;
  multiplier: number;
  minSigningBonus: number;
  estimatedSignCost: number;
}

export function getPlayerMediaProfile(
  player: Pick<Player, 'name' | 'ovr' | 'pot' | 'marketValue' | 'personality' | 'isInEurope' | 'awards'>
): MediaStarProfile {
  const isGlobalIcon =
    GLOBAL_MEDIA_ICONS.has(player.name) ||
    player.ovr >= 89 ||
    (player.awards?.length ?? 0) >= 2;
  const isIntlStar =
    !isGlobalIcon &&
    (player.ovr >= 85 ||
      (player.isInEurope && player.ovr >= 83 && player.personality === 'Estrela'));
  const isNationalMedia =
    !isGlobalIcon &&
    !isIntlStar &&
    (NATIONAL_MEDIA_STARS.has(player.name) ||
      player.ovr >= 79 ||
      (player.personality === 'Estrela' && player.ovr >= 75));

  let tier: MediaStarProfile['tier'] = 'normal';
  let label = 'Padrão de Mercado';
  let multiplier = 1.0;
  let minSigningBonus = 25_000;

  if (isGlobalIcon) {
    tier = 'icone_mundial';
    label = 'Ícone Mundial (Altíssima Mídia)';
    multiplier = 4.2;
    minSigningBonus = 8_500_000;
  } else if (isIntlStar) {
    tier = 'internacional';
    label = 'Astro Internacional Midiático';
    multiplier = 2.6;
    minSigningBonus = 2_400_000;
  } else if (isNationalMedia) {
    tier = 'nacional';
    label = 'Estrela Midiática Nacional';
    multiplier = 1.75;
    minSigningBonus = 480_000;
  }

  const baseRaw = Math.round((player.marketValue * 0.055 * multiplier) / 5_000) * 5_000;
  const estimatedSignCost = Math.max(minSigningBonus, baseRaw);

  return {
    tier,
    label,
    multiplier,
    minSigningBonus,
    estimatedSignCost,
  };
}

// =========================================================================
// 2. EVOLUÇÃO DINÂMICA DE ATRIBUTOS (ATÉ NV.15) + DESAFIO ALEATÓRIO SEMANAL
// =========================================================================

export const SKILL_LABELS: Record<keyof AgentSkills, string> = {
  negotiation: 'Negociação',
  scouting: 'Olheiro',
  influence: 'Influência',
  management: 'Gestão',
};

export function grantDynamicSkillReward(
  state: GameState,
  preferredSkill?: keyof AgentSkills,
  directChance = 0.28,
  pointChance = 0.22
): { state: GameState; rewardNote: string | null } {
  const skills = state.agent.skills;
  const allKeys: (keyof AgentSkills)[] = ['negotiation', 'scouting', 'influence', 'management'];
  const nonMaxKeys = allKeys.filter((k) => skills[k] < 15);
  if (nonMaxKeys.length === 0) return { state, rewardNote: null };

  const roll = Math.random();
  if (roll < directChance) {
    const target =
      preferredSkill && skills[preferredSkill] < 15
        ? preferredSkill
        : pick(nonMaxKeys);
    const nextVal = skills[target] + 1;
    return {
      state: {
        ...state,
        agent: {
          ...state.agent,
          skills: { ...skills, [target]: nextVal },
        },
      },
      rewardNote: `+1 ${SKILL_LABELS[target]} (Nv.${nextVal})`,
    };
  }

  if (roll < directChance + pointChance) {
    return {
      state: {
        ...state,
        agent: {
          ...state.agent,
          skillPoints: state.agent.skillPoints + 1,
        },
      },
      rewardNote: '+1 Ponto de Atributo RPG',
    };
  }

  return { state, rewardNote: null };
}

interface RandomTrainingScenario {
  title: string;
  body: string;
  skillA: keyof AgentSkills;
  skillB: keyof AgentSkills;
}

const RANDOM_TRAINING_SCENARIOS: RandomTrainingScenario[] = [
  {
    title: 'Congresso Internacional de Agentes FIFA (Zurique)',
    body: 'Você trocou cartões com CEOs da Premier League e aprendeu técnicas modernas de cláusulas.',
    skillA: 'negotiation',
    skillB: 'influence',
  },
  {
    title: 'Imersão Tática & Scouting de Base',
    body: 'Passou dois dias analisando dados biométricos e relatórios de olheiros da América do Sul e Europa.',
    skillA: 'scouting',
    skillB: 'management',
  },
  {
    title: 'Mesa Redonda Ao Vivo na TV Esportiva',
    body: 'Seu posicionamento firme no debate repercutiu nas redes e elevou seu prestígio com dirigentes.',
    skillA: 'influence',
    skillB: 'negotiation',
  },
  {
    title: 'Masterclass de Gestão de SAF & Governança',
    body: 'Estudou fluxos de caixa, direitos de transmissão e estruturação de holdings esportivas.',
    skillA: 'management',
    skillB: 'negotiation',
  },
  {
    title: 'Garimpo Relâmpago na Copa São Paulo & Sub-20',
    body: 'Descobriu novos contatos em clubes formadores e afiou o olho clínico para promessas.',
    skillA: 'scouting',
    skillB: 'influence',
  },
];

export function runRandomSkillChallengeAction(
  state: GameState
): { state: GameState; feedback: string } {
  if (state.randomTrainingDoneThisWeek) {
    return {
      state,
      feedback: 'Você já fez uma Imersão / Treinamento Aleatório nesta semana! Avance a semana para outro desafio.',
    };
  }
  const cost = 22_000;
  if (state.agent.cash < cost) {
    return { state, feedback: `A Imersão Executiva custa ${formatMoney(cost)}.` };
  }

  const scenario = pick(RANDOM_TRAINING_SCENARIOS);
  const skills = { ...state.agent.skills };
  const gainedLabels: string[] = [];

  if (skills[scenario.skillA] < 15) {
    skills[scenario.skillA] += 1;
    gainedLabels.push(`+1 ${SKILL_LABELS[scenario.skillA]} (Nv.${skills[scenario.skillA]})`);
  }
  // 42% jackpot: double attribute gain OR bonus skill point!
  let bonusPoints = 0;
  if (Math.random() < 0.42) {
    if (skills[scenario.skillB] < 15) {
      skills[scenario.skillB] += 1;
      gainedLabels.push(`+1 ${SKILL_LABELS[scenario.skillB]} (Nv.${skills[scenario.skillB]})`);
    } else {
      bonusPoints = 1;
      gainedLabels.push('+1 Ponto de Atributo');
    }
  }
  if (gainedLabels.length === 0) {
    bonusPoints = 1;
    gainedLabels.push('+1 Ponto de Atributo');
  }

  const nextState = addXp(
    {
      ...state,
      randomTrainingDoneThisWeek: true,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        skills,
        skillPoints: state.agent.skillPoints + bonusPoints,
        reputation: clamp(state.agent.reputation + 1, 0, 100),
      },
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Imersão Executiva: ${scenario.title.slice(0, 30)}`,
          amount: -cost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    40
  );

  return {
    state: nextState,
    feedback: `⚡ ${scenario.title}! Evolução: ${gainedLabels.join(' + ')} (+40 XP)!`,
  };
}

// =========================================================================
// 3. CAMPANHAS DE PATROCINADORES COM CONFLITO REAL CLUBE × MARCA
// =========================================================================

export function buildSponsorCampaignConflictEvent(
  state: GameState,
  club: Club,
  deal: ClubSponsorDeal
): ActiveEvent {
  const clubStars = state.players
    .filter((p) => p.clubId === club.id && !p.retired)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 3);
  const starNames =
    clubStars.length >= 2
      ? clubStars.map((s) => s.name).join(', ')
      : `os 3 principais titulares do ${club.shortName}`;

  const campaignBonus = Math.max(
    180_000,
    Math.round((deal.weeklyIncome * 5.2) / 10_000) * 10_000
  );
  const breachFine = Math.round((campaignBonus * 0.48) / 10_000) * 10_000;

  return {
    id: uid('evt'),
    templateId: 'sponsor_campaign_conflict',
    category: 'patrocinio',
    title: `Conflito de Patrocínio: ${deal.brand} × ${club.name}`,
    speaker: `Diretoria Comercial • ${deal.brand}`,
    speakerRole: `Patrocinador do ${club.name}`,
    clubId: club.id,
    amount: campaignBonus,
    extraName: deal.brand,
    description: `A patrocinadora ${deal.brand} convocou ${starNames} para gravar uma grande campanha publicitária por 2 dias seguidos — bem na véspera da rodada do campeonato! O técnico ${club.coach.name} está furioso porque perde os titulares nos treinos táticos, mas a marca ameaça multa contratual de ${formatMoney(breachFine)} se você recusar. Como CEO/Dono do ${club.name}, qual é sua decisão?`,
    choices: [
      {
        id: 'release_for_campaign',
        label: `Liberar os 3 titulares por 2 dias (+${formatMoney(campaignBonus)} para o clube)`,
        hint: 'Enche o caixa do clube e agrada a marca, mas o time chega cansado e corre sério risco de perder a próxima partida!',
        tone: 'money',
      },
      {
        id: 'refuse_protect_squad',
        label: `Recusar a campanha e blindar o treino (-${formatMoney(breachFine)} multa / risco no contrato)`,
        hint: 'Elenco voa no próximo jogo (+Força em campo, +Torcida, +Técnico), mas gera atrito e multa com o patrocinador!',
        tone: 'bold',
      },
      {
        id: 'negotiate_compromise',
        label: 'Negociar meio-termo (gravar só 1 turno pós-treino + 1 reserva)',
        hint: 'Usa sua Negociação e Influência (até Nv.15): se colar, salva o jogo, garante bônus parcial e +1 Ponto de Atributo!',
        tone: 'safe',
      },
    ],
  };
}

export function launchClubSponsorCampaignAction(
  state: GameState
): { state: GameState; feedback: string } {
  if (!state.ownedClubId) {
    return { state, feedback: 'Compre um clube primeiro.' };
  }
  const club = state.clubs.find((c) => c.id === state.ownedClubId);
  if (!club) return { state, feedback: 'Clube não encontrado.' };
  const deals = club.sponsorDeals ?? [];
  if (deals.length === 0) {
    return { state, feedback: 'Assine pelo menos 1 patrocinador do clube primeiro!' };
  }
  if (state.activeEvent) {
    return { state, feedback: 'Resolva o evento atual antes de iniciar uma campanha!' };
  }

  const deal = pick(deals);
  const evt = buildSponsorCampaignConflictEvent(state, club, deal);
  return {
    state: {
      ...state,
      activeEvent: evt,
    },
    feedback: `Campanha especial da ${deal.brand} aberta para decisão do CEO!`,
  };
}

// =========================================================================
// 4. FÓRMULA 1 INTERATIVA: ESTRATÉGIA, CLIMA, SAFETY CAR, PIT STOP & CAMPEONATO!
// =========================================================================

const F1_CIRCUITS = [
  { gp: 'GP de Interlagos', country: 'Brasil 🇧🇷' },
  { gp: 'GP de Mônaco', country: 'Mônaco 🇲🇨' },
  { gp: 'GP de Silverstone', country: 'Inglaterra 🇬🇧' },
  { gp: 'GP de Monza', country: 'Itália 🇮🇹' },
  { gp: 'GP de Spa-Francorchamps', country: 'Bélgica 🇧🇪' },
  { gp: 'GP de Suzuka', country: 'Japão 🇯🇵' },
  { gp: 'GP de Las Vegas', country: 'EUA 🇺🇸' },
  { gp: 'GP de Abu Dhabi', country: 'Emirados 🇦🇪' },
];

const F1_POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export function startInteractiveF1RaceAction(
  state: GameState,
  carId: string,
  betStake = 0
): { state: GameState; feedback: string } {
  const team = state.racingTeam;
  if (!team?.owned) return { state, feedback: 'Crie sua Escuderia primeiro!' };
  if (team.racedThisWeek || state.f1BetDoneThisWeek) {
    return { state, feedback: 'Você já disputou/apostou no Grande Prêmio desta semana!' };
  }
  const car = team.cars.find((c) => c.id === carId);
  if (!car) return { state, feedback: 'Carro não encontrado na garagem.' };

  const entryFee = car.tier === 'F1' ? 140_000 : car.tier === 'F2' ? 75_000 : 35_000;
  const totalCost = entryFee + Math.max(0, betStake);
  if (state.agent.cash < totalCost) {
    return {
      state,
      feedback: `Caixa insuficiente (taxa ${formatMoney(entryFee)}${betStake > 0 ? ` + aposta ${formatMoney(betStake)}` : ''}).`,
    };
  }

  const circuit = pick(F1_CIRCUITS);
  const weatherRoll = Math.random();
  const weather: F1LiveRaceState['weather'] =
    weatherRoll < 0.5 ? 'sol' : weatherRoll < 0.78 ? 'nublado' : 'chuva';

  const race: F1LiveRaceState = {
    carId: car.id,
    carName: car.name,
    gpName: circuit.gp,
    circuitCountry: circuit.country,
    betStake: Math.max(0, betStake),
    weather,
    tyres: weather === 'chuva' ? 'intermediario' : 'medio',
    engineMode: 'equilibrado',
    lap: 0,
    totalLaps: 58,
    stage: 'setup',
    position: 8,
    tyreWear: 0,
    carHealth: 100,
    telemetryLog: [
      `🏁 Fim de semana do ${circuit.gp} (${circuit.country}) aberto!`,
      `🌦️ Previsão de pista: ${
        weather === 'sol'
          ? 'Sol forte e asfalto quente (41°C)'
          : weather === 'nublado'
            ? 'Tempo fechado com risco de garoa no meio da prova'
            : 'Chuva na pista — aderência traiçoeira!'
      }`,
    ],
  };

  return {
    state: {
      ...state,
      agent: { ...state.agent, cash: state.agent.cash - totalCost },
      activeF1Race: race,
      financeLogs: [
        {
          id: uid('fin'),
          season: state.season,
          week: state.week,
          label: `Inscrição ${circuit.gp} (${car.name})`,
          amount: -totalCost,
          scope: 'agency' as const,
        },
        ...state.financeLogs,
      ].slice(0, 60),
    },
    feedback: `Luzes prontas no ${circuit.gp}! Escolha os pneus e estratégia no box!`,
  };
}

export function confirmF1SetupAndStartAction(
  state: GameState,
  tyres: F1LiveRaceState['tyres'],
  engineMode: F1LiveRaceState['engineMode']
): GameState {
  const race = state.activeF1Race;
  if (!race || race.stage !== 'setup') return state;
  const car = state.racingTeam?.cars.find((c) => c.id === race.carId);
  if (!car) return { ...state, activeF1Race: null };

  const power = getRacingCarPower(car);
  // Qualifying grid based on car power
  const rawGrid = Math.round(13 - (power - 62) * 0.32 + (Math.random() * 4 - 2));
  let pos = clamp(rawGrid, 1, 12);
  let wear = 22;
  let health = 100;
  const log = [...race.telemetryLog];

  log.push(`⏱️ Classificação encerrada! ${car.name} larga em P${pos} no grid.`);

  // Tyre + weather synergy
  if (race.weather === 'chuva' && tyres !== 'intermediario') {
    pos = clamp(pos + 3, 1, 12);
    log.push(`💦 Erro de pneu na chuva! Carro escorregou sem Intermediários e caiu para P${pos}!`);
  } else if (race.weather === 'sol' && tyres === 'intermediario') {
    pos = clamp(pos + 3, 1, 12);
    wear += 28;
    log.push(`🔥 Pneu de chuva superaqueceu no asfalto seco! Ritmo despencou para P${pos}.`);
  } else if (tyres === 'macio') {
    pos = clamp(pos - randInt(1, 3), 1, 12);
    wear += 22;
    log.push(`🚀 Largada foguete de pneus Macios! Ultrapassagens espetaculares até P${pos}!`);
  } else if (tyres === 'duro') {
    wear += 8;
    log.push(`🧊 Ritmo constante de pneus Duros — preservando borracha em P${pos}.`);
  } else {
    pos = clamp(pos - randInt(0, 2), 1, 12);
    wear += 14;
    log.push(`⚡ Stint equilibrado de pneus Médios — mantendo pressão em P${pos}!`);
  }

  if (engineMode === 'ataque') {
    pos = clamp(pos - 1, 1, 12);
    health -= 16;
    log.push(`🔥 Modo Ataque ligado! Motor girando no limite (Saúde ${health}%).`);
  } else if (engineMode === 'economizar') {
    health = 100;
    log.push(`🔋 Gestão de bateria exemplar — carro 100% inteiro para a metade final!`);
  }

  // Dynamic Mid-Race Event (Volta 24)!
  const midEventType = pick(['safety_car', 'sudden_rain', 'undercut'] as const);
  let nextWeather = race.weather;
  let promptTitle = '';
  let promptText = '';
  let choices: F1LiveRaceState['choices'] = [];

  if (midEventType === 'safety_car') {
    promptTitle = '🟡 SAFETY CAR NA PISTA! (Volta 24/58)';
    promptText = `Batida na curva 4 acionou o Safety Car! Você está em P${pos} com desgaste de pneus em ${wear}%. O engenheiro grita no rádio: entramos para Pit Stop barato agora ou ficamos na pista ganhando posições?`;
    choices = [
      {
        id: 'pit_soft',
        label: 'Entrar nos Boxes Agora — Pneus Macios Novos!',
        hint: 'Zera o desgaste e volta voando para atacar na relargada (pode perder 1–2 posições no box).',
        tone: 'bold',
      },
      {
        id: 'pit_medium',
        label: 'Pit Stop Seguro — Pneus Médios até o Fim',
        hint: 'Estratégia sólida e previsível para brigar firme por pódio/pontos.',
        tone: 'safe',
      },
      {
        id: 'stay_out',
        label: 'Ficar na Pista e Assumir Posição de Pista!',
        hint: 'Ganha +2 posições na hora, mas relarga com pneus gastos contra rivais de borracha nova!',
        tone: 'aggressive',
      },
    ];
  } else if (midEventType === 'sudden_rain') {
    nextWeather = 'chuva';
    promptTitle = '🌧️ CHUVA REPENTINA EM INTERLAGOS / PISTA MOLHADA! (Volta 26/58)';
    promptText = `Nuvens escuras desabaram sobre o circuito! Você está em P${pos}. Verstappen e Hamilton estão decidindo se param para pneus Intermediários agora!`;
    choices = [
      {
        id: 'pit_inter',
        label: 'BOX BOX! Trocar imediatamente para Intermediários',
        hint: 'Aderência perfeita na pista molhada — grande chance de ganhar várias posições!',
        tone: 'safe',
      },
      {
        id: 'gamble_slick',
        label: 'Arriscar mais voltas de pneu seco (blefe ousado)',
        hint: 'Se a chuva parar rápido você assume a liderança; se apertar, pode rodar e perder tudo!',
        tone: 'aggressive',
      },
      {
        id: 'pit_inter_push',
        label: 'Trocar para Intermediários + Modo Ataque Total!',
        hint: 'Máxima agressividade na chuva para buscar a vitória (usa saúde do motor).',
        tone: 'bold',
      },
    ];
  } else {
    promptTitle = '⚔️ JANELA DE UNDERCUT CONTRA OS RIVAIS! (Volta 25/58)';
    promptText = `Você está colado a 0.6s do carro à frente em P${pos}! A equipe de engenharia vê uma brecha perfeita para o Undercut nos boxes!`;
    choices = [
      {
        id: 'undercut_attack',
        label: 'Fazer Undercut Agressivo (Parar 1 volta antes + Volta Rápida)',
        hint: 'Alta chance de passar 2 rivais na saída dos boxes se os mecânicos não falharem!',
        tone: 'bold',
      },
      {
        id: 'overcut_steady',
        label: 'Estender Stint (Overcut) e Parar Depois',
        hint: 'Seguro, protege motor e garante pneus mais novos no final da corrida.',
        tone: 'safe',
      },
      {
        id: 'push_no_pit',
        label: 'Ativar Potência Máxima e Ultrapassar na Pista!',
        hint: 'Emoção pura roda a roda — exige motor e piloto afiados!',
        tone: 'aggressive',
      },
    ];
  }

  return {
    ...state,
    activeF1Race: {
      ...race,
      tyres,
      engineMode,
      weather: nextWeather,
      lap: 24,
      stage: 'lap_mid',
      position: pos,
      tyreWear: clamp(wear, 0, 100),
      carHealth: clamp(health, 15, 100),
      telemetryLog: log,
      promptTitle,
      promptText,
      choices,
    },
  };
}

export function resolveF1RaceDecisionAction(
  state: GameState,
  choiceId: string
): GameState {
  const race = state.activeF1Race;
  const team = state.racingTeam;
  if (!race || !team) return state;
  const car = team.cars.find((c) => c.id === race.carId);
  if (!car) return { ...state, activeF1Race: null };

  const power = getRacingCarPower(car);
  let pos = race.position;
  let wear = race.tyreWear;
  let health = race.carHealth;
  let tyres = race.tyres;
  const log = [...race.telemetryLog];

  if (race.stage === 'lap_mid') {
    if (choiceId === 'pit_soft') {
      tyres = 'macio';
      wear = 12;
      const gain = Math.random() < 0.7 ? randInt(1, 3) : 0;
      pos = clamp(pos - gain, 1, 12);
      log.push(`🔧 Pit stop relâmpago (2.2s)! Pneus Macios novos — relargada explosiva para P${pos}!`);
    } else if (choiceId === 'pit_medium') {
      tyres = 'medio';
      wear = 10;
      pos = clamp(pos - (Math.random() < 0.55 ? 1 : 0), 1, 12);
      log.push(`🔧 Box limpo (2.5s) para Médios. Ritmo sólido garantindo P${pos}!`);
    } else if (choiceId === 'stay_out') {
      wear = clamp(wear + 28, 0, 100);
      if (wear < 72) {
        pos = clamp(pos - 2, 1, 12);
        log.push(`😤 Ficou na pista e assumiu P${pos}! Vai precisar segurar os rivais no braço!`);
      } else {
        pos = clamp(pos + 2, 1, 12);
        log.push(`⚠️ Pneus acabaram na relargada! Rivais engoliram seu carro até P${pos}!`);
      }
    } else if (choiceId === 'pit_inter' || choiceId === 'pit_inter_push') {
      tyres = 'intermediario';
      wear = 14;
      const bonus = choiceId === 'pit_inter_push' ? 1 : 0;
      if (bonus) health = clamp(health - 15, 10, 100);
      const gain = randInt(1, 3) + bonus;
      pos = clamp(pos - gain, 1, 12);
      log.push(`🌧️ Chamada genial de Intermediários! Voou na pista molhada até P${pos}!`);
    } else if (choiceId === 'gamble_slick') {
      if (Math.random() < 0.38) {
        pos = clamp(pos - 3, 1, 12);
        log.push(`🤯 BLEFE DE GÊNIO! A chuva parou em 2 voltas e você saltou para P${pos}!`);
      } else {
        pos = clamp(pos + 4, 1, 12);
        wear = clamp(wear + 20, 0, 100);
        log.push(`💥 Rodou na curva molhada sem pneu de chuva! Caiu para P${pos}!`);
      }
    } else if (choiceId === 'undercut_attack') {
      wear = 18;
      if (Math.random() < 0.68 + (car.aero - 75) * 0.01) {
        pos = clamp(pos - 2, 1, 12);
        log.push(`⚡ UNDERCUT PERFEITO! Saiu na frente de dois rivais e subiu para P${pos}!`);
      } else {
        pos = clamp(pos + 1, 1, 12);
        log.push(`😬 Parafuso emperrou no box (4.8s)! Voltou no trânsito em P${pos}.`);
      }
    } else if (choiceId === 'overcut_steady') {
      wear = 14;
      pos = clamp(pos - (Math.random() < 0.6 ? 1 : 0), 1, 12);
      log.push(`🧠 Overcut preciso! Carro inteiro e pneus frescos em P${pos}.`);
    } else {
      health = clamp(health - 18, 10, 100);
      wear = clamp(wear + 22, 0, 100);
      if (Math.random() < 0.62 + (car.driverSkill - 75) * 0.01) {
        pos = clamp(pos - 2, 1, 12);
        log.push(`🔥 ULTRAPASSAGEM POR FORA NA RETA! Torcida foi à loucura — P${pos}!`);
      } else {
        log.push(`⚔️ Duelo roda a roda intenso! Manteve P${pos}, mas desgastou freios e motor.`);
      }
    }

    // Advance to FINAL SPRINT (Volta 51/58)!
    const finalPromptTitle =
      pos <= 3
        ? `🏆 VOLTAS FINAIS PELO PÓDIO / VITÓRIA! (Volta 51/58 — P${pos})`
        : `🔥 SPRINT FINAL POR PONTOS! (Volta 51/58 — P${pos})`;
    const finalPromptText = `Faltam apenas 7 voltas no ${race.gpName}! Posição: P${pos} | Pneus: ${100 - wear}% | Motor: ${health}%. Qual é a ordem final do muro dos boxes?`;

    return {
      ...state,
      activeF1Race: {
        ...race,
        lap: 51,
        stage: 'lap_final',
        position: pos,
        tyres,
        tyreWear: wear,
        carHealth: health,
        telemetryLog: log,
        promptTitle: finalPromptTitle,
        promptText: finalPromptText,
        choices: [
          {
            id: 'final_drs_allin',
            label: 'TUDO OU NADA! DRS + Potência Máxima até a Bandeirada',
            hint: 'Pode ganhar 1–2 posições épicas no final, mas se o motor estiver baixo há risco de quebra (DNF)!',
            tone: 'aggressive',
          },
          {
            id: 'final_balanced_defend',
            label: 'Ritmo Forte & Defesa Inteligente (Baterias no Ponto)',
            hint: 'Equilibra ataque e segurança para cruzar a linha firme na zona de premiação!',
            tone: 'bold',
          },
          {
            id: 'final_bring_home',
            label: 'Levar o Carro Inteiro até o Fim (Zero Risco de Quebra)',
            hint: 'Protege 100% o motor; chance pequena de perder 1 posição, mas garante chegada segura.',
            tone: 'safe',
          },
        ],
      },
    };
  }

  // ===== STAGE: lap_final -> FINISHED =====
  let dnf = false;
  if (choiceId === 'final_drs_allin') {
    const breakRisk = health < 45 ? 0.34 : health < 68 ? 0.14 : 0.05;
    if (Math.random() < breakRisk) {
      dnf = true;
      pos = 12;
      log.push(`💨 FUMAÇA NO MOTOR NA VOLTA 55! Quebra mecânica forçou o abandono (DNF)!`);
    } else {
      const surge = Math.random() < 0.58 + (power - 76) * 0.014 ? randInt(1, 2) : 0;
      pos = clamp(pos - surge, 1, 12);
      log.push(
        surge > 0
          ? `🚀 VOLTA MAIS RÁPIDA COM DRS ABERTO! Cruzou a bandeirada em P${pos}!!`
          : `⚔️ Atacou até a última curva e garantiu P${pos} na linha de chegada!`
      );
    }
  } else if (choiceId === 'final_balanced_defend') {
    const swing = Math.random() < 0.45 + (power - 78) * 0.012 ? -1 : Math.random() < 0.25 ? 1 : 0;
    pos = clamp(pos + swing, 1, 12);
    log.push(`🏁 Corrida de manual! Cruzou a linha de chegada em P${pos}!`);
  } else {
    const drop = wear > 75 && Math.random() < 0.38 ? 1 : 0;
    pos = clamp(pos + drop, 1, 12);
    log.push(`🛡️ Carro levado até o final sem sustos — terminou em P${pos}!`);
  }

  const tierMult = car.tier === 'F1' ? 3.2 : car.tier === 'F2' ? 1.85 : car.tier === 'GT' ? 1.25 : 0.8;
  const prizeWon = dnf
    ? 0
    : pos === 1
      ? Math.round(460_000 * tierMult)
      : pos === 2
        ? Math.round(280_000 * tierMult)
        : pos === 3
          ? Math.round(175_000 * tierMult)
          : pos <= 6
            ? Math.round(85_000 * tierMult)
            : pos <= 10
              ? Math.round(35_000 * tierMult)
              : 0;

  const pointsEarned = dnf ? 0 : F1_POINTS_TABLE[pos - 1] ?? 0;
  const betWon = !dnf && pos === 1 && race.betStake > 0 ? Math.round(race.betStake * 4.2) : 0;
  const totalIn = prizeWon + betWon;

  const summary = dnf
    ? `Abandono mecânico no ${race.gpName}. O motor não aguentou o ritmo extremo.`
    : pos === 1
      ? `🏆 VITÓRIA HISTÓRICA NO ${race.gpName.toUpperCase()}! +${pointsEarned} pts no Campeonato e ${formatMoney(totalIn)} no bolso!`
      : pos <= 3
        ? `🥈 PÓDIO EM P${pos} no ${race.gpName}! +${pointsEarned} pts e ${formatMoney(totalIn)} de premiação!`
        : pointsEarned > 0
          ? `🏁 Zona de Pontos (P${pos}) no ${race.gpName}! +${pointsEarned} pts e ${formatMoney(prizeWon)}!`
          : `Terminou em P${pos} fora da zona de pontos. Evolua motor e aerodinâmica na garagem!`;

  let nextState: GameState = {
    ...state,
    f1BetDoneThisWeek: true,
    agent: {
      ...state.agent,
      cash: state.agent.cash + totalIn,
      reputation: clamp(state.agent.reputation + (pos === 1 ? 3 : pos <= 3 ? 1 : 0), 0, 100),
    },
    racingTeam: {
      ...team,
      racedThisWeek: true,
      seasonPoints: (team.seasonPoints ?? 0) + pointsEarned,
      podiumsThisSeason: (team.podiumsThisSeason ?? 0) + (!dnf && pos <= 3 ? 1 : 0),
      winsThisSeason: (team.winsThisSeason ?? 0) + (!dnf && pos === 1 ? 1 : 0),
      lastGpSummary: `${race.gpName}: ${dnf ? 'DNF' : `P${pos}`} (+${pointsEarned} pts)`,
      cars: team.cars.map((c) =>
        c.id === car.id
          ? {
              ...c,
              races: c.races + 1,
              wins: c.wins + (!dnf && pos === 1 ? 1 : 0),
              podiums: c.podiums + (!dnf && pos <= 3 ? 1 : 0),
            }
          : c
      ),
    },
    activeF1Race: {
      ...race,
      lap: race.totalLaps,
      stage: 'finished',
      position: pos,
      finalPosition: pos,
      prizeWon,
      betWon,
      pointsEarned,
      dnf,
      telemetryLog: log,
      summary,
      choices: [],
    },
    news:
      !dnf && pos <= 3
        ? [
            {
              id: uid('news'),
              season: state.season,
              week: state.week,
              category: 'vida' as const,
              highlight: pos === 1,
              headline:
                pos === 1
                  ? `🏁 VITÓRIA! ${team.name} vence o ${race.gpName} com estratégia de mestre!`
                  : `🏎️ PÓDIO! ${team.name} conquista P${pos} no ${race.gpName}!`,
              body: `${car.name} levantou a torcida e rendeu ${formatMoney(totalIn)} + ${pointsEarned} pontos no campeonato de construtores!`,
            },
            ...state.news,
          ].slice(0, 50)
        : state.news,
    financeLogs:
      totalIn > 0
        ? [
            {
              id: uid('fin'),
              season: state.season,
              week: state.week,
              label: `Prêmio ${race.gpName} (P${pos})`,
              amount: totalIn,
              scope: 'agency' as const,
            },
            ...state.financeLogs,
          ].slice(0, 60)
        : state.financeLogs,
  };

  if (!dnf && pos <= 3) {
    nextState = addXp(nextState, pos === 1 ? 65 : 35);
    const dyn = grantDynamicSkillReward(nextState, 'management', 0.35, 0.25);
    nextState = dyn.state;
  }

  return nextState;
}

export function closeF1RaceModalAction(state: GameState): GameState {
  return { ...state, activeF1Race: null };
}

// =========================================================================
// 5. NOVOS VÍCIOS (DROGAS & COMPULSÃO POR JOGOS) + VIDA CONJUGAL PROFUNDA
// =========================================================================

export function useDrugsAction(state: GameState): { state: GameState; feedback: string } {
  const cost = 4_500;
  if (state.agent.cash < cost) {
    return { state, feedback: 'Sem dinheiro para bancar isso.' };
  }
  const v = state.agent.vices ?? getDefaultVices();
  const nextRisk = clamp((v.drugsRisk ?? 0) + randInt(22, 34), 0, 100);
  const becomesAddicted =
    Boolean(v.drugsAddicted) || (nextRisk >= 30 && Math.random() * 100 < nextRisk * 0.78);

  const nextVices: AgentVices = {
    ...v,
    drugsCount: (v.drugsCount ?? 0) + 1,
    drugsRisk: becomesAddicted ? 100 : nextRisk,
    drugsAddicted: becomesAddicted,
    stress: clamp(v.stress - 22, 0, 100),
    health: clamp(v.health - 9, 5, 100),
  };

  let partner = state.partner;
  if (partner && Math.random() < 0.45) {
    partner = {
      ...partner,
      affection: clamp(partner.affection - 14, 0, 100),
      suspicion: clamp(partner.suspicion + 18, 0, 100),
    };
  }

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        reputation: clamp(state.agent.reputation - (becomesAddicted ? 3 : 1), 0, 100),
        vices: nextVices,
      },
      partner,
    },
    feedback:
      becomesAddicted && !v.drugsAddicted
        ? '🚨 ALERTA CRÍTICO: Você desenvolveu VÍCIO EM DROGAS! Dreno pesado toda semana, saúde despencando e risco real de falência!'
        : becomesAddicted
          ? 'Você recaiu nas drogas (-9 Saúde, -3 Rep). Procure internação urgente antes de perder tudo!'
          : `Substância ilícita consumida (-9 Saúde). Risco de dependência química disparou para ${nextRisk}%!`,
  };
}

export function gambleCompulsiveAction(state: GameState): { state: GameState; feedback: string } {
  const stake = 18_000;
  if (state.agent.cash < stake) {
    return { state, feedback: `A mesa VIP de cassino exige ${formatMoney(stake)}.` };
  }
  const v = state.agent.vices ?? getDefaultVices();
  const nextRisk = clamp((v.gamblingRisk ?? 0) + randInt(16, 26), 0, 100);
  const becomesAddicted =
    Boolean(v.gamblingAddicted) || (nextRisk >= 28 && Math.random() * 100 < nextRisk * 0.68);
  const won = Math.random() < 0.36;
  const delta = won ? randInt(15_000, 42_000) : -stake;

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash + delta,
        vices: {
          ...v,
          gamblingCount: (v.gamblingCount ?? 0) + 1,
          gamblingRisk: becomesAddicted ? 100 : nextRisk,
          gamblingAddicted: becomesAddicted,
          stress: clamp(v.stress + (won ? -10 : 12), 0, 100),
        },
      },
    },
    feedback:
      becomesAddicted && !v.gamblingAddicted
        ? '🚨 VÍCIO EM CASSINO/JOGOS! Você perdeu o controle das apostas e vai perder fortunas toda semana até se tratar!'
        : won
          ? `Você ganhou ${formatMoney(delta)} na mesa VIP — mas o risco de compulsão subiu para ${nextRisk}%!`
          : `Você perdeu ${formatMoney(stake)} no cassino clandestino (risco de vício: ${nextRisk}%).`,
  };
}

export function coupleActivityAction(
  state: GameState,
  kind: 'family_dinner' | 'therapy' | 'anniversary' | 'joint_business'
): { state: GameState; feedback: string } {
  const p = state.partner;
  if (!p) return { state, feedback: 'Você precisa estar namorando ou casado para isso.' };
  if (p.datedThisWeek) {
    return { state, feedback: 'Você já dedicou tempo especial ao casal esta semana.' };
  }

  const costs = {
    family_dinner: 8_000,
    therapy: 18_000,
    anniversary: 120_000,
    joint_business: 180_000,
  };
  const cost = costs[kind];
  if (state.agent.cash < cost) {
    return { state, feedback: `Você precisa de ${formatMoney(cost)} em caixa.` };
  }

  let cashDelta = -cost;
  let affGain = 14;
  let suspDrop = 10;
  let repDelta = 0;
  let childrenBoost = 0;
  let feedback = '';

  if (kind === 'family_dinner') {
    affGain = 14;
    suspDrop = 12;
    childrenBoost = 20;
    feedback = `🍽️ Jantar em família incrível com ${p.name}! +14 Afeto e +20 Atenção para todos os filhos!`;
  } else if (kind === 'therapy') {
    affGain = 20;
    suspDrop = 34;
    feedback = `🛋️ Terapia de casal funcionou! Desconfiança de ${p.name} despencou (-34%) e o diálogo melhorou!`;
  } else if (kind === 'anniversary') {
    affGain = 32;
    suspDrop = 26;
    repDelta = 2;
    feedback = `✈️ Viagem de bodas inesquecível com ${p.name}! Casamento blindado (+32 Afeto, +2 Reputação)!`;
  } else {
    const returnProfit = randInt(210_000, 310_000);
    cashDelta += returnProfit;
    affGain = 18;
    suspDrop = 14;
    repDelta = 2;
    feedback = `💼 Projeto empresarial com ${p.name} deu super certo! Lucro líquido de +${formatMoney(returnProfit - cost)} e +18 Afeto!`;
  }

  const updatedChildren =
    childrenBoost > 0
      ? (state.agent.children ?? []).map((ch) =>
          ch.status === 'falecido'
            ? ch
            : {
                ...ch,
                attention: clamp((ch.attention ?? 65) + childrenBoost, 0, 100),
                upbringing: clamp((ch.upbringing ?? 55) + 4, 0, 100),
              }
        )
      : state.agent.children;

  const v = state.agent.vices ?? getDefaultVices();

  return {
    state: addXp(
      {
        ...state,
        agent: {
          ...state.agent,
          cash: state.agent.cash + cashDelta,
          reputation: clamp(state.agent.reputation + repDelta, 0, 100),
          children: updatedChildren,
          vices: { ...v, stress: clamp(v.stress - 12, 0, 100) },
        },
        partner: {
          ...p,
          affection: clamp(p.affection + affGain, 0, 100),
          suspicion: clamp(p.suspicion - suspDrop, 0, 100),
          datedThisWeek: true,
        },
      },
      20
    ),
    feedback,
  };
}

// =========================================================================
// 6. CRIAÇÃO DOS FILHOS: ESCOLA, ATENÇÃO, MENTORIA, RISCO DE VÍCIO E TRAGÉDIA
// =========================================================================

export const CHILD_SCHOOLS: Record<
  ChildSchoolTier,
  { label: string; weeklyCost: number; upbringingPerWeek: number; desc: string }
> = {
  nenhuma: {
    label: 'Sem Escola Matriculada',
    weeklyCost: 0,
    upbringingPerWeek: -2,
    desc: 'Risco alto de o filho ficar ocioso e se perder!',
  },
  publica: {
    label: 'Escola Pública',
    weeklyCost: 0,
    upbringingPerWeek: 1,
    desc: 'Educação básica gratuita (+1 Criação/sem).',
  },
  particular: {
    label: 'Colégio Particular de Elite',
    weeklyCost: 4_500,
    upbringingPerWeek: 3,
    desc: 'Ótima formação e networking (+3 Criação/sem).',
  },
  internacional: {
    label: 'Colégio Internacional & Business Prep',
    weeklyCost: 16_000,
    upbringingPerWeek: 6,
    desc: 'Formação bilíngue de CEO (+6 Criação/sem e aumenta Talento!).',
  },
};

export function enrollChildSchoolAction(
  state: GameState,
  childId: string,
  school: ChildSchoolTier
): { state: GameState; feedback: string } {
  const children = state.agent.children ?? [];
  const child = children.find((c) => c.id === childId);
  if (!child) return { state, feedback: 'Filho não encontrado.' };
  if (child.status === 'falecido') return { state, feedback: 'Ação indisponível.' };

  const cfg = CHILD_SCHOOLS[school];
  const enrollFee = school === 'internacional' ? 45_000 : school === 'particular' ? 12_000 : 0;
  if (state.agent.cash < enrollFee) {
    return { state, feedback: `Matrícula custa ${formatMoney(enrollFee)}.` };
  }

  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - enrollFee,
        children: children.map((c) =>
          c.id === childId
            ? {
                ...c,
                school,
                upbringing: clamp((c.upbringing ?? 55) + (school === 'internacional' ? 10 : 5), 0, 100),
                attention: clamp((c.attention ?? 65) + 8, 0, 100),
              }
            : c
        ),
      },
    },
    feedback: `🎓 ${child.name} matriculado em ${cfg.label} (${formatMoney(cfg.weeklyCost)}/sem)!`,
  };
}

export function spendTimeWithChildAction(
  state: GameState,
  childId: string,
  kind: 'passeio' | 'mentoria' | 'clinica_filho'
): { state: GameState; feedback: string } {
  const children = state.agent.children ?? [];
  const child = children.find((c) => c.id === childId);
  if (!child) return { state, feedback: 'Filho não encontrado.' };
  if (child.status === 'falecido') return { state, feedback: 'Ação indisponível.' };

  if (kind === 'clinica_filho') {
    if (child.status !== 'viciado') {
      return { state, feedback: `${child.name} não precisa de clínica de reabilitação no momento.` };
    }
    const rehabCost = 420_000 + (child.rehabCount ?? 0) * 180_000;
    const cured = Math.random() < 0.62;
    const nextCash = state.agent.cash - rehabCost;
    const nextChildren: AgentChild[] = children.map((c) =>
      c.id === childId
        ? {
            ...c,
            status: cured ? 'saudavel' : 'viciado',
            attention: clamp((c.attention ?? 20) + (cured ? 45 : 20), 0, 100),
            upbringing: clamp((c.upbringing ?? 25) + (cured ? 20 : 6), 0, 100),
            rehabCount: (c.rehabCount ?? 0) + 1,
            caredThisWeek: true,
          }
        : c
    );
    return {
      state: {
        ...state,
        agent: {
          ...state.agent,
          cash: nextCash,
          children: nextChildren,
        },
        financeLogs: [
          {
            id: uid('fin'),
            season: state.season,
            week: state.week,
            label: `Clínica VIP p/ filho ${child.name}`,
            amount: -rehabCost,
            scope: 'agency' as const,
          },
          ...state.financeLogs,
        ].slice(0, 60),
      },
      feedback: cured
        ? `🙏 MILAGRE EM FAMÍLIA! ${child.name} venceu o vício após a internação (-${formatMoney(rehabCost)})! Agora dê atenção para nunca recair!`
        : `💔 ${child.name} teve recaída na clínica (-${formatMoney(rehabCost)}). A luta continua — atenção máxima ao caixa para não falir tentando salvá-lo!`,
    };
  }

  if (child.caredThisWeek) {
    return { state, feedback: `Você já passou tempo especial com ${child.name} nesta semana.` };
  }

  if (kind === 'mentoria') {
    if (child.age < 10) {
      return { state, feedback: `${child.name} precisa ter pelo menos 10 anos para acompanhar reuniões da agência!` };
    }
    const talentGain = Math.random() < 0.35 && child.talent < 10 ? 1 : 0;
    const calmedRebel = child.status === 'rebelde' && (child.attention ?? 40) >= 45;
    return {
      state: addXp(
        {
          ...state,
          agent: {
            ...state.agent,
            children: children.map((c) =>
              c.id === childId
                ? {
                    ...c,
                    attention: clamp((c.attention ?? 60) + 22, 0, 100),
                    upbringing: clamp((c.upbringing ?? 55) + 9, 0, 100),
                    talent: clamp(c.talent + talentGain, 1, 10),
                    status: calmedRebel ? 'saudavel' : c.status,
                    caredThisWeek: true,
                  }
                : c
            ),
          },
        },
        20
      ),
      feedback: `💼 Você ensinou negociação e bastidores para ${child.name}! +22 Atenção, +9 Criação${
        talentGain ? ` e +1 Talento (${child.talent + 1}/10)!` : '!'
      }`,
    };
  }

  // 'passeio'
  const cost = 3_500;
  if (state.agent.cash < cost) {
    return { state, feedback: `Passeio em família custa ${formatMoney(cost)}.` };
  }
  const calmedRebel = child.status === 'rebelde' && (child.attention ?? 40) + 26 >= 60;
  return {
    state: {
      ...state,
      agent: {
        ...state.agent,
        cash: state.agent.cash - cost,
        children: children.map((c) =>
          c.id === childId
            ? {
                ...c,
                attention: clamp((c.attention ?? 60) + 26, 0, 100),
                upbringing: clamp((c.upbringing ?? 55) + 6, 0, 100),
                status: calmedRebel ? 'saudavel' : c.status,
                caredThisWeek: true,
              }
            : c
        ),
      },
      partner: state.partner
        ? { ...state.partner, affection: clamp(state.partner.affection + 5, 0, 100) }
        : null,
    },
    feedback: `❤️ Tempo de pai presente com ${child.name}! +26 Atenção e +6 Criação${
      calmedRebel ? ' — superou a fase rebelde!' : '!'
    }`,
  };
}

export function processWeeklyChildrenLife(state: GameState): GameState {
  const children = state.agent.children ?? [];
  if (children.length === 0) return state;

  let tuitionTotal = 0;
  let crisisDrain = 0;
  let helperBonus = 0;
  let repDelta = 0;
  let news = [...state.news];
  let financeLogs = [...state.financeLogs];

  const nextChildren: AgentChild[] = children.map((raw) => {
    const ch: AgentChild = {
      ...raw,
      school: raw.school ?? (raw.age >= 5 ? 'publica' : 'nenhuma'),
      attention: raw.attention ?? 65,
      upbringing: raw.upbringing ?? 58,
      status: raw.status ?? 'saudavel',
    };

    if (ch.status === 'falecido') return { ...ch, caredThisWeek: false };

    // School tuition & upbringing delta (ages 4..21)
    const schoolCfg = CHILD_SCHOOLS[ch.school ?? 'nenhuma'];
    if (ch.age >= 4 && ch.age <= 21) {
      tuitionTotal += schoolCfg.weeklyCost;
    }

    const nextAttention = clamp((ch.attention ?? 65) - (ch.age >= 12 ? 7 : 5), 0, 100);
    const attFactor = nextAttention >= 60 ? 2 : nextAttention >= 35 ? 0 : -4;
    let nextUpbringing = clamp(
      (ch.upbringing ?? 55) + (ch.age >= 4 ? schoolCfg.upbringingPerWeek : 1) + attFactor,
      0,
      100
    );
    let nextStatus: ChildLifeStatus = ch.status ?? 'saudavel';
    let nextTalent = ch.talent;

    // International school occasionally boosts talent
    if (ch.school === 'internacional' && nextAttention >= 65 && nextTalent < 10 && Math.random() < 0.06) {
      nextTalent += 1;
    }

    // Neglect consequences (age >= 12)
    if (ch.age >= 12 && nextStatus === 'saudavel' && nextAttention <= 22 && nextUpbringing < 42) {
      if (Math.random() < 0.28) {
        nextStatus = 'rebelde';
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'vida' as const,
            highlight: true,
            headline: `⚠️ Alerta Familiar: ${ch.name} se envolveu em confusão por falta de atenção!`,
            body: `Ausente por causa do trabalho, ${state.agent.name} recebeu ligação da escola/polícia. Dê atenção urgente ao seu filho antes que piore!`,
          },
          ...news,
        ];
      }
    } else if (ch.age >= 14 && nextStatus === 'rebelde') {
      crisisDrain += randInt(12_000, 28_000);
      if (nextAttention <= 14 && Math.random() < 0.22) {
        nextStatus = 'viciado';
        nextUpbringing = clamp(nextUpbringing - 18, 0, 100);
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'vida' as const,
            highlight: true,
            headline: `🚨 DRAMA FAMILIAR: ${ch.name} caiu no vício em drogas!`,
            body: `A negligência cobrou um preço terrível. Agora ${state.agent.name} terá que gastar fortunas em clínicas e advogados para tentar salvar o próprio filho!`,
          },
          ...news,
        ];
      }
    } else if (nextStatus === 'viciado') {
      // Heavy financial drain trying to rescue addicted child (can push toward bankruptcy!)
      crisisDrain += randInt(65_000, 145_000);
      if (Math.random() < 0.3) repDelta -= 1;
      // Tragic outcome if left completely abandoned for long!
      if (nextAttention <= 5 && Math.random() < 0.08) {
        nextStatus = 'falecido';
        repDelta -= 4;
        news = [
          {
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'vida' as const,
            highlight: true,
            headline: `🖤 LUTO NO FUTEBOL: Morre ${ch.name}, filho(a) do empresário ${state.agent.name}`,
            body: `Abandonado sem tratamento contra o vício, ${ch.name} não resistiu a uma overdose trágica. Uma dor irreparável na história da família.`,
          },
          ...news,
        ];
      }
    }

    // Good upbringing payoff: child age >= 16 with upbringing >= 72 actively helps your agency!
    const helpsAgency = nextStatus === 'saudavel' && ch.age >= 16 && nextUpbringing >= 72;
    if (helpsAgency) {
      helperBonus += 15_000 + nextTalent * 3_500;
    }

    return {
      ...ch,
      attention: nextAttention,
      upbringing: nextUpbringing,
      status: nextStatus,
      talent: nextTalent,
      helpsAgency,
      caredThisWeek: false,
    };
  });

  const netDelta = helperBonus - tuitionTotal - crisisDrain;
  if (tuitionTotal > 0) {
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: 'Mensalidade escolar dos filhos',
        amount: -tuitionTotal,
        scope: 'agency' as const,
      },
      ...financeLogs,
    ];
  }
  if (crisisDrain > 0) {
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: 'Gastos emergenciais / vício de filho(a)',
        amount: -crisisDrain,
        scope: 'agency' as const,
      },
      ...financeLogs,
    ];
  }
  if (helperBonus > 0) {
    financeLogs = [
      {
        id: uid('fin'),
        season: state.season,
        week: state.week,
        label: 'Apoio comercial dos filhos na agência',
        amount: helperBonus,
        scope: 'agency' as const,
      },
      ...financeLogs,
    ];
  }

  return {
    ...state,
    agent: {
      ...state.agent,
      cash: state.agent.cash + netDelta,
      reputation: clamp(state.agent.reputation + repDelta, 0, 100),
      children: nextChildren,
    },
    news: news.slice(0, 50),
    financeLogs: financeLogs.slice(0, 60),
  };
}
