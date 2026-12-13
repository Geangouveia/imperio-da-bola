import {
  ActiveEvent,
  AgencyStaffMember,
  ExecutiveAdvisor,
  GameState,
  Player,
  PlayerCareerEntry,
} from './types';
import { clamp, findAnyClub, formatMoney, getAvgRating, uid } from './format';
import { pick, randInt } from './worldGen';
import { addXp } from './negotiation';

// =========================================================================
// 1. MERCADO DE ASSESSORES EXECUTIVOS (ESCOLHA QUEM TE ACONSELHA!)
// =========================================================================

export const EXECUTIVE_ADVISORS: ExecutiveAdvisor[] = [
  {
    id: 'adv_marcos',
    name: 'Marcos Estagiário',
    title: 'Assistente Júnior',
    specialty: 'Relatórios Básicos',
    rating: 62,
    accuracy: 0.62,
    weeklySalary: 1_200,
    hireCost: 0,
    bio: 'Barato e esforçado, mas às vezes se confunde nos números e dá conselhos arriscados.',
  },
  {
    id: 'adv_renato',
    name: 'Dr. Renato Prado',
    title: 'Consultor de Finanças & SAF',
    specialty: 'Finanças & Clubes',
    rating: 76,
    accuracy: 0.84,
    weeklySalary: 9_500,
    hireCost: 45_000,
    bio: 'Clássico auditor esportivo. Identifica bem déficits de clubes e presidentes abaixo da média.',
  },
  {
    id: 'adv_patricia',
    name: 'Patrícia Alencar',
    title: 'Diretora de Mercado & Mídia',
    specialty: 'Patrocínios & Estrelas',
    rating: 84,
    accuracy: 0.92,
    weeklySalary: 16_000,
    hireCost: 140_000,
    bio: 'Ex-executiva de marketing esportivo. Enxerga oportunidades comerciais e atletas desvalorizados.',
  },
  {
    id: 'adv_gustavo',
    name: 'Dr. Gustavo Meirelles',
    title: 'Estrategista de Holding Esportiva',
    specialty: 'Multi-Clubes & Negócios',
    rating: 90,
    accuracy: 0.97,
    weeklySalary: 24_000,
    hireCost: 320_000,
    bio: 'Especialista em grupos multi-clubes na Europa e Brasil. Precisão cirúrgica em ingressos, obras e SAF.',
  },
  {
    id: 'adv_helena',
    name: 'Dra. Helena Vasconcellos',
    title: 'Conselheira Global Nível FIFA',
    specialty: 'Visão 360º (100% Precisão)',
    rating: 96,
    accuracy: 1.0,
    weeklySalary: 36_000,
    hireCost: 750_000,
    bio: 'A maior referência em gestão esportiva do mundo. Sempre aconselha corretamente sobre clubes, presidentes, crises e oportunidades!',
  },
];

export function getActiveAdvisor(state: GameState): ExecutiveAdvisor {
  const id = state.executiveAdvisorId ?? 'adv_renato';
  return EXECUTIVE_ADVISORS.find((a) => a.id === id) ?? EXECUTIVE_ADVISORS[1];
}

export function hireExecutiveAdvisorAction(
  state: GameState,
  advisorId: string
): { state: GameState; feedback: string } {
  const advisor = EXECUTIVE_ADVISORS.find((a) => a.id === advisorId);
  if (!advisor) return { state, feedback: 'Assessor não encontrado.' };
  if (state.executiveAdvisorId === advisor.id) {
    return { state, feedback: `${advisor.name} já é seu Assessor Executivo atual!` };
  }
  if (state.agent.cash < advisor.hireCost) {
    return {
      state,
      feedback: `Você precisa de ${formatMoney(advisor.hireCost)} para contratar ${advisor.name}.`,
    };
  }

  return {
    state: addXp(
      {
        ...state,
        executiveAdvisorId: advisor.id,
        agent: {
          ...state.agent,
          cash: state.agent.cash - advisor.hireCost,
          reputation: clamp(state.agent.reputation + (advisor.rating >= 90 ? 2 : 0), 0, 100),
        },
        financeLogs:
          advisor.hireCost > 0
            ? [
                {
                  id: uid('fin'),
                  season: state.season,
                  week: state.week,
                  label: `Contratação Assessor: ${advisor.name}`,
                  amount: -advisor.hireCost,
                  scope: 'agency' as const,
                },
                ...state.financeLogs,
              ].slice(0, 60)
            : state.financeLogs,
      },
      15
    ),
    feedback: `👔 ${advisor.name} (Nv.${advisor.rating} • Precisão ${Math.round(advisor.accuracy * 100)}%) agora é seu Assessor Executivo!`,
  };
}

// =========================================================================
// 2. AUTONOMIA REAL DOS SÓCIOS / EMBAIXADORES / AJUDANTES NA EMPRESA!
// =========================================================================

const ICONIC_CLUB_CONNECTIONS: Record<string, { clubId: string; clubName: string }> = {
  'Lionel Messi': { clubId: 'eur_bar', clubName: 'Barcelona' },
  'Cristiano Ronaldo': { clubId: 'eur_rma', clubName: 'Real Madrid' },
  'Neymar Jr.': { clubId: 'clb_san', clubName: 'Santos' },
  'Karim Benzema': { clubId: 'eur_rma', clubName: 'Real Madrid' },
  'Luis Suárez': { clubId: 'eur_bar', clubName: 'Barcelona' },
  'Sergio Busquets': { clubId: 'eur_bar', clubName: 'Barcelona' },
  'Jordi Alba': { clubId: 'eur_bar', clubName: 'Barcelona' },
  'Kevin De Bruyne': { clubId: 'eur_mci', clubName: 'Manchester City' },
  'Mohamed Salah': { clubId: 'eur_liv', clubName: 'Liverpool' },
  'Kylian Mbappé': { clubId: 'eur_psg', clubName: 'Paris Saint-Germain' },
  'Vinícius Júnior': { clubId: 'clb_fla', clubName: 'Flamengo' },
  'Gabigol': { clubId: 'clb_fla', clubName: 'Flamengo' },
  'Thiago Silva': { clubId: 'clb_flu', clubName: 'Fluminense' },
  'Hulk': { clubId: 'clb_cam', clubName: 'Atlético-MG' },
  'Philippe Coutinho': { clubId: 'clb_vas', clubName: 'Vasco da Gama' },
  'Lucas Moura': { clubId: 'clb_sao', clubName: 'São Paulo' },
  'Arrascaeta': { clubId: 'clb_fla', clubName: 'Flamengo' },
  'Robert Lewandowski': { clubId: 'eur_bay', clubName: 'Bayern de Munique' },
  'Harry Kane': { clubId: 'eur_tot', clubName: 'Tottenham' },
  'Marco Reus': { clubId: 'eur_dor', clubName: 'Borussia Dortmund' },
  'Roberto Firmino': { clubId: 'eur_liv', clubName: 'Liverpool' },
  'Sadio Mané': { clubId: 'eur_liv', clubName: 'Liverpool' },
  'N\'Golo Kanté': { clubId: 'eur_che', clubName: 'Chelsea' },
  'Manuel Neuer': { clubId: 'eur_bay', clubName: 'Bayern de Munique' },
};

export function getStaffFameTier(staff: AgencyStaffMember): 'lenda' | 'estrela' | 'veterano' {
  if (staff.fameTier) return staff.fameTier;
  if (staff.role === 'Embaixador & Sócio' || (staff.ovr ?? 0) >= 86) return 'lenda';
  if ((staff.ovr ?? 0) >= 79 || staff.role === 'Assistente Executivo') return 'estrela';
  return 'veterano';
}

export function getStaffConnectedClub(
  staff: AgencyStaffMember
): { clubId: string; clubName: string } {
  const icon = ICONIC_CLUB_CONNECTIONS[staff.name];
  if (icon) return icon;
  if (staff.formerClubId && staff.formerClubName) {
    return { clubId: staff.formerClubId, clubName: staff.formerClubName };
  }
  return { clubId: 'eur_bar', clubName: 'Barcelona' };
}

export function maybeBuildPartnerInitiativeEvent(state: GameState): ActiveEvent | null {
  if (state.agent.agencyResigned) return null;
  const staffList = state.agent.staff ?? [];
  if (staffList.length === 0) return null;

  const used = new Set([
    ...(state.usedEventTemplatesThisSeason ?? []),
    ...(state.recentEventHistory ?? []),
  ]);

  // Prefer iconic Embaixador/Sócio first, else any staff
  const partner =
    staffList.find((s) => s.role === 'Embaixador & Sócio') ?? pick(staffList);
  const tier = getStaffFameTier(partner);
  const connClub = getStaffConnectedClub(partner);

  const investAmounts = {
    lenda: [5_000_000, 10_000_000],
    estrela: [1_200_000, 3_200_000],
    veterano: [280_000, 750_000],
  }[tier];

  // 1. Emergency Rescue or Capital Injection!
  const isStruggling = state.agent.cash < 300_000;
  if (!used.has('partner_capital_injection')) {
    const amount = isStruggling ? investAmounts[0] : investAmounts[1];
    return {
      id: uid('evt'),
      templateId: 'partner_capital_injection',
      category: 'agencia',
      title: isStruggling
        ? `💰 ${partner.name} Aporta ${formatMoney(amount)} p/ Salvar a Empresa!`
        : `💎 ${partner.name} Quer Investir ${formatMoney(amount)} na Agência!`,
      speaker: partner.name,
      speakerRole: `${partner.role} • ${state.agent.agencyName}`,
      amount,
      extraName: partner.name,
      description: isStruggling
        ? `"Olha, ${state.agent.name}, vi que o caixa da ${state.agent.agencyName} apertou! Como seu sócio e amigo, trouxe ${formatMoney(amount)} do meu patrimônio pessoal para blindar a empresa e voltarmos a crescer!"`
        : `"Fala ${state.agent.name}! Nossa parceria tá voando! Quero contribuir com um aporte de ${formatMoney(amount)} do meu bolso para expandirmos a ${state.agent.agencyName} e comprarmos novos ativos!"`,
      choices: [
        {
          id: 'accept_capital_share',
          label: `Aceitar investimento de ${formatMoney(amount)} (dividir bônus de crescimento)`,
          hint: `Entra +${formatMoney(amount)} agora no caixa da agência + 4 Reputação!`,
          tone: 'money',
        },
        {
          id: 'accept_invest_club_project',
          label: `Aceitar ${formatMoney(amount)} e destinar parte p/ olheiros & marketing`,
          hint: `Entra +${formatMoney(Math.round(amount * 0.8))}, +6 Reputação e +3 Olheiros extras!`,
          tone: 'bold',
        },
        {
          id: 'decline_keep_control',
          label: 'Agradecer o gesto, mas manter 100% do capital próprio',
          hint: 'Sem entrada de dinheiro, mas fortalece a confiança (+2 Reputação, +1 Ponto RPG).',
          tone: 'safe',
        },
      ],
    };
  }

  // 2. Exclusive Giant Club Deal Brokered by Partner (e.g. Messi -> Barcelona!)
  if (!used.has('partner_club_deal')) {
    const dealValue =
      tier === 'lenda' ? 2_200_000 : tier === 'estrela' ? 850_000 : 280_000;
    return {
      id: uid('evt'),
      templateId: 'partner_club_deal',
      category: 'europa',
      title: `🤝 ${partner.name} Conseguiu Negociação com o ${connClub.clubName}!`,
      speaker: partner.name,
      speakerRole: `${partner.role} (Prestígio no ${connClub.clubName})`,
      clubId: connClub.clubId,
      amount: dealValue,
      extraName: `${partner.name}|${connClub.clubName}`,
      description: `"Olha, ${state.agent.name}, usei minhas portas abertas dentro do ${connClub.clubName}! Consegui negociar uma parceria estratégica oficial para a ${state.agent.agencyName} atuar lá dentro em patrocínios, intermediações e acesso privilegiado à diretoria!"`,
      choices: [
        {
          id: 'sign_commercial_partnership',
          label: `Fechar Parceria Comercial com o ${connClub.clubName} (+${formatMoney(dealValue)})`,
          hint: `Fatura +${formatMoney(dealValue)} em intermediação imediata + 6 Reputação!`,
          tone: 'money',
        },
        {
          id: 'open_sponsor_bridge',
          label: `Usar o contato para estampar marca e abrir canal de compra/presidência`,
          hint: '+8 Reputação global, +1 Ponto de Atributo RPG e moral lá em cima!',
          tone: 'bold',
        },
        {
          id: 'bring_prospect_from_club',
          label: `Pedir para ${partner.name} trazer uma joia recomendada do ${connClub.clubName}`,
          hint: 'Revela e assina uma promessa talentosa de 18 anos direto para sua carteira!',
          tone: 'safe',
        },
      ],
    };
  }

  // 3. Partner Recommends a Trusted Specialist to Hire for the Agency!
  if (!used.has('partner_staff_referral') && staffList.length < 7) {
    const recruitNames = [
      'Ricardo Lemos (Ex-Olheiro UEFA)',
      'Camila Tavares (Executiva de Mídia)',
      'Diego Morales (Negociador FIFA)',
      'Felipe Andrade (Analista de Dados)',
    ];
    const recName = pick(recruitNames);
    const hireFee = tier === 'lenda' ? 140_000 : 75_000;
    return {
      id: uid('evt'),
      templateId: 'partner_staff_referral',
      category: 'agencia',
      title: `👥 ${partner.name} Indica Novo Reforço p/ a Empresa!`,
      speaker: partner.name,
      speakerRole: `${partner.role} • Indicação de Confiança`,
      amount: hireFee,
      extraName: recName,
      description: `"${state.agent.name}, para a ${state.agent.agencyName} crescer ainda mais, eu indiquei ${recName}, pessoa de minha total confiança! Ele traz contatos quentes e reforça nossa equipe fixa."`,
      choices: [
        {
          id: 'hire_referral',
          label: `Contratar ${recName} (${formatMoney(hireFee)})`,
          hint: 'Entra na equipe fixa da agência (+1 Olheiro/Negociação e +R$ 22k/sem em novos negócios!)',
          cost: hireFee,
          tone: 'bold',
        },
        {
          id: 'freelance_trial',
          label: 'Contratar por projeto pontual (R$ 25 mil)',
          hint: 'Ganha +3 Olheiros esta semana e +2 Reputação sem custo fixo mensal.',
          cost: 25_000,
          tone: 'safe',
        },
        {
          id: 'pass_referral',
          label: 'Agradecer a indicação, mas manter a equipe enxuta por enquanto',
          hint: 'Sem custo; mantém caixa preservado.',
          tone: 'safe',
        },
      ],
    };
  }

  return null;
}

// =========================================================================
// 3. HISTÓRICO REAL + HISTÓRICO NO JOGO DOS JOGADORES & DESENVOLVIMENTO
// =========================================================================

const REAL_CAREER_HISTORIES: Record<string, PlayerCareerEntry[]> = {
  'Cristiano Ronaldo': [
    { period: '2002–2003 (Real)', clubName: 'Sporting CP', matches: 31, goals: 5, assists: 6, note: 'Revelação' },
    { period: '2003–2009 (Real)', clubName: 'Manchester United', matches: 292, goals: 118, assists: 69, note: '1ª Bola de Ouro & Champions' },
    { period: '2009–2018 (Real)', clubName: 'Real Madrid', matches: 438, goals: 450, assists: 131, note: '4x Champions • Maior artilheiro' },
    { period: '2018–2021 (Real)', clubName: 'Juventus', matches: 134, goals: 101, assists: 22, note: 'Bicampeão Italiano' },
    { period: '2021–2022 (Real)', clubName: 'Manchester United', matches: 54, goals: 27, assists: 5, note: 'Retorno a Old Trafford' },
    { period: '2023–2025 (Real)', clubName: 'Al-Nassr', matches: 98, goals: 86, assists: 19, note: 'Artilheiro da Saudi League' },
  ],
  'Lionel Messi': [
    { period: '2004–2021 (Real)', clubName: 'Barcelona', matches: 778, goals: 672, assists: 303, note: 'Lenda máxima • 4x Champions' },
    { period: '2021–2023 (Real)', clubName: 'Paris Saint-Germain', matches: 75, goals: 32, assists: 35, note: 'Campeão Mundial 2022' },
    { period: '2023–2025 (Real)', clubName: 'Inter Miami', matches: 48, goals: 40, assists: 21, note: '8ª Bola de Ouro • MVP MLS' },
  ],
  'Neymar Jr.': [
    { period: '2009–2013 (Real)', clubName: 'Santos', matches: 225, goals: 136, assists: 64, note: 'Campeão da Libertadores 2011' },
    { period: '2013–2017 (Real)', clubName: 'Barcelona', matches: 186, goals: 105, assists: 76, note: 'Trio MSN • Champions 2015' },
    { period: '2017–2023 (Real)', clubName: 'Paris Saint-Germain', matches: 173, goals: 118, assists: 77, note: 'Transferência recorde mundial' },
    { period: '2023–2024 (Real)', clubName: 'Al-Hilal', matches: 7, goals: 1, assists: 3, note: 'Passagem curta por lesão' },
    { period: '2025 (Real)', clubName: 'Santos', matches: 18, goals: 10, assists: 7, note: 'Retorno histórico à Vila' },
  ],
  'Vinícius Júnior': [
    { period: '2017–2018 (Real)', clubName: 'Flamengo', matches: 69, goals: 14, assists: 5, note: 'Joia da Gávea' },
    { period: '2018–2025 (Real)', clubName: 'Real Madrid', matches: 302, goals: 103, assists: 84, note: 'FIFA The Best • 2x Champions' },
  ],
  'Kylian Mbappé': [
    { period: '2015–2017 (Real)', clubName: 'AS Monaco', matches: 60, goals: 27, assists: 16, note: 'Campeão Francês aos 18' },
    { period: '2017–2024 (Real)', clubName: 'Paris Saint-Germain', matches: 308, goals: 256, assists: 108, note: 'Maior artilheiro do PSG' },
    { period: '2024–2025 (Real)', clubName: 'Real Madrid', matches: 48, goals: 36, assists: 8, note: 'Chegada galáctica' },
  ],
  'Erling Haaland': [
    { period: '2019 (Real)', clubName: 'RB Salzburg', matches: 27, goals: 29, assists: 7, note: 'Explosão na Europa' },
    { period: '2020–2022 (Real)', clubName: 'Borussia Dortmund', matches: 89, goals: 86, assists: 23, note: 'Máquina de gols' },
    { period: '2022–2025 (Real)', clubName: 'Manchester City', matches: 135, goals: 118, assists: 19, note: 'Tríplice Coroa' },
  ],
  'Karim Benzema': [
    { period: '2005–2009 (Real)', clubName: 'Olympique Lyon', matches: 148, goals: 66, assists: 26, note: 'Revelação francesa' },
    { period: '2009–2023 (Real)', clubName: 'Real Madrid', matches: 648, goals: 354, assists: 165, note: 'Bola de Ouro 2022 • 5x Champions' },
    { period: '2023–2025 (Real)', clubName: 'Al-Ittihad', matches: 56, goals: 34, assists: 14, note: 'Astro na Arábia' },
  ],
  'Luis Suárez': [
    { period: '2011–2014 (Real)', clubName: 'Liverpool', matches: 133, goals: 82, assists: 46, note: 'Chuteira de Ouro' },
    { period: '2014–2020 (Real)', clubName: 'Barcelona', matches: 283, goals: 195, assists: 113, note: 'Trio MSN • Champions' },
    { period: '2020–2023 (Real)', clubName: 'Atlético / Grêmio', matches: 137, goals: 63, assists: 23, note: 'Craque do Brasileirão 2023' },
    { period: '2024–2025 (Real)', clubName: 'Inter Miami', matches: 44, goals: 28, assists: 12, note: 'Reencontro com Messi' },
  ],
  'Gabigol': [
    { period: '2013–2018 (Real)', clubName: 'Santos', matches: 207, goals: 83, assists: 24, note: 'Artilheiro na Vila' },
    { period: '2016–2017 (Real)', clubName: 'Inter de Milão / Benfica', matches: 15, goals: 2, assists: 0, note: 'Passagem europeia' },
    { period: '2019–2024 (Real)', clubName: 'Flamengo', matches: 306, goals: 161, assists: 43, note: '2x Libertadores (herói nas finais)' },
    { period: '2025 (Real)', clubName: 'Cruzeiro', matches: 24, goals: 13, assists: 4, note: 'Novo camisa 9 celeste' },
  ],
  'Thiago Silva': [
    { period: '2006–2008 (Real)', clubName: 'Fluminense', matches: 143, goals: 14, assists: 4, note: 'O Monstro nas Laranjeiras' },
    { period: '2009–2020 (Real)', clubName: 'AC Milan / PSG', matches: 434, goals: 23, assists: 9, note: 'Capitão histórico' },
    { period: '2020–2024 (Real)', clubName: 'Chelsea', matches: 155, goals: 9, assists: 4, note: 'Campeão da Champions 2021' },
    { period: '2024–2025 (Real)', clubName: 'Fluminense', matches: 38, goals: 2, assists: 1, note: 'Retorno do ídolo' },
  ],
  'Hulk': [
    { period: '2008–2016 (Real)', clubName: 'FC Porto / Zenit', matches: 317, goals: 154, assists: 112, note: 'Ídolo na Europa' },
    { period: '2016–2020 (Real)', clubName: 'Shanghai SIPG', matches: 145, goals: 76, assists: 54, note: 'Campeão Chinês' },
    { period: '2021–2025 (Real)', clubName: 'Atlético-MG', matches: 235, goals: 120, assists: 45, note: 'Campeão Brasileiro & Copa BR' },
  ],
  'Arrascaeta': [
    { period: '2015–2018 (Real)', clubName: 'Cruzeiro', matches: 188, goals: 50, assists: 35, note: 'Bicampeão Copa do Brasil' },
    { period: '2019–2025 (Real)', clubName: 'Flamengo', matches: 305, goals: 78, assists: 96, note: 'Maestro multicampeão' },
  ],
  'Mohamed Salah': [
    { period: '2015–2017 (Real)', clubName: 'AS Roma', matches: 83, goals: 34, assists: 22, note: 'Destaque na Itália' },
    { period: '2017–2025 (Real)', clubName: 'Liverpool', matches: 392, goals: 242, assists: 109, note: 'Rei Egípcio de Anfield' },
  ],
  'Robert Lewandowski': [
    { period: '2010–2014 (Real)', clubName: 'Borussia Dortmund', matches: 187, goals: 103, assists: 42, note: 'Bicampeão Alemão' },
    { period: '2014–2022 (Real)', clubName: 'Bayern de Munique', matches: 375, goals: 344, assists: 72, note: '2x FIFA The Best' },
    { period: '2022–2025 (Real)', clubName: 'Barcelona', matches: 138, goals: 95, assists: 20, note: 'Pichichi de La Liga' },
  ],
  'Lamine Yamal': [
    { period: '2023–2025 (Real)', clubName: 'Barcelona', matches: 92, goals: 21, assists: 29, note: 'Campeão da Eurocopa aos 17' },
  ],
  'Estêvão': [
    { period: '2024–2025 (Real)', clubName: 'Palmeiras', matches: 58, goals: 21, assists: 14, note: 'Revelação do Brasileirão' },
  ],
  'Endrick': [
    { period: '2022–2024 (Real)', clubName: 'Palmeiras', matches: 82, goals: 21, assists: 4, note: 'Bicampeão Brasileiro' },
    { period: '2024–2025 (Real)', clubName: 'Real Madrid', matches: 30, goals: 7, assists: 2, note: 'Estreia no Bernabéu' },
  ],
  'Memphis Depay': [
    { period: '2015–2024 (Real)', clubName: 'Man Utd / Lyon / Barça / Atlético', matches: 315, goals: 122, assists: 66, note: 'Seleção Holandesa' },
    { period: '2024–2025 (Real)', clubName: 'Corinthians', matches: 24, goals: 10, assists: 7, note: 'Impacto na Fiel' },
  ],
};

export function getPlayerFullCareerHistory(
  state: GameState,
  player: Player
): PlayerCareerEntry[] {
  const club = findAnyClub(state, player.clubId);
  const existing = player.careerHistory;
  if (existing && existing.length > 0) {
    return existing;
  }
  const realSeed = REAL_CAREER_HISTORIES[player.name];
  if (realSeed) return [...realSeed];

  // Authentic generated prior history for any other player
  const priorMatches = Math.max(0, player.careerMatches - player.seasonStats.matches);
  const priorGoals = Math.max(0, player.careerGoals - player.seasonStats.goals);
  if (priorMatches === 0) {
    return [
      {
        period: `Base–${state.season}`,
        clubName: club?.name ?? 'Base Nacional',
        matches: player.seasonStats.matches,
        goals: player.seasonStats.goals,
        assists: player.seasonStats.assists,
        note: 'Recém-promovido ao profissional',
      },
    ];
  }
  return [
    {
      period: `${Math.max(2012, state.season - Math.max(1, player.age - 18))}–${state.season - 1} (Anterior)`,
      clubName: club?.name ?? 'Clubes Anteriores',
      matches: priorMatches,
      goals: priorGoals,
      assists: Math.round(priorGoals * 0.45),
      note: player.isRealPlayer ? 'Carreira real consolidada' : 'Trajetória profissional',
    },
  ];
}

export function appendTransferToPlayerHistory(
  state: GameState,
  player: Player,
  fromClubName: string,
  toClubName: string,
  fee: number
): PlayerCareerEntry[] {
  const base = getPlayerFullCareerHistory(state, player);
  const entry: PlayerCareerEntry = {
    period: `Temp. ${state.season} (Sem ${state.week})`,
    clubName: toClubName,
    matches: 0,
    goals: 0,
    assists: 0,
    note:
      fee > 0
        ? `Transferido do ${fromClubName} por ${formatMoney(fee)}`
        : `Chegou livre vindo do ${fromClubName}`,
  };
  return [...base, entry];
}

export function getPlayerTrendInfo(player: Player): {
  status: 'crescente' | 'estavel' | 'baixa';
  label: string;
  colorClass: string;
  reason: string;
} {
  const hist = player.ovrHistory ?? [];
  const prevOvr = hist.length >= 2 ? hist[hist.length - 2].ovr : player.ovr;
  const ovrDelta = player.ovr - prevOvr;
  const avgRat = getAvgRating(player);

  if (
    ovrDelta > 0 ||
    (player.age <= 24 && player.pot - player.ovr >= 5 && player.form >= 70) ||
    (player.seasonStats.matches >= 4 && avgRat >= 7.3)
  ) {
    return {
      status: 'crescente',
      label: '📈 Em Crescente',
      colorClass: 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300',
      reason:
        ovrDelta > 0
          ? `Subiu +${ovrDelta} OVR recentemente e está se valorizando!`
          : `Ótima fase técnica (Nota ★${avgRat || '—'}, Forma ${player.form}%).`,
    };
  }

  if (
    ovrDelta < 0 ||
    player.form < 52 ||
    player.morale < 45 ||
    (player.seasonStats.matches >= 5 && avgRat < 6.2) ||
    player.age >= 35
  ) {
    return {
      status: 'baixa',
      label: '📉 Em Baixa',
      colorClass: 'bg-rose-500/20 border-rose-400/45 text-rose-300',
      reason:
        player.age >= 35
          ? 'Veterano em declínio natural físico (ótimo momento para convidar p/ empresa!).'
          : `Forma ou moral abaixo do ideal (Forma ${player.form}%, Moral ${player.morale}%).`,
    };
  }

  return {
    status: 'estavel',
    label: '➡️ Estável',
    colorClass: 'bg-sky-500/20 border-sky-400/45 text-sky-300',
    reason: `Desempenho regular e consistente (Forma ${player.form}%).`,
  };
}

export function recordSeasonEndPlayerSnapshots(
  state: GameState,
  players: Player[]
): Player[] {
  return players.map((p) => {
    if (p.retired) return p;
    const club = findAnyClub(state, p.clubId);
    const prevOvrHist = p.ovrHistory ?? [{ season: state.season, ovr: p.ovr, value: p.marketValue }];
    const nextOvrHist = [
      ...prevOvrHist.filter((h) => h.season !== state.season),
      { season: state.season, ovr: p.ovr, value: p.marketValue },
    ].slice(-12);

    const prevCareer = getPlayerFullCareerHistory(state, p);
    const seasonEntry: PlayerCareerEntry | null =
      p.seasonStats.matches > 0
        ? {
            period: `Temp. ${state.season}`,
            clubName: club?.name ?? 'Sem Clube',
            matches: p.seasonStats.matches,
            goals: p.seasonStats.goals,
            assists: p.seasonStats.assists,
            note: `Nota média ★${getAvgRating(p)}`,
          }
        : null;

    return {
      ...p,
      ovrHistory: nextOvrHist,
      careerHistory: seasonEntry ? [...prevCareer, seasonEntry] : prevCareer,
    };
  });
}

// Helper for random realistic advisor noise when advisor.accuracy < 1.0
export function getAdvisorNoiseWarning(advisor: ExecutiveAdvisor): string | null {
  if (advisor.accuracy >= 0.95) return null;
  if (Math.random() > 1 - advisor.accuracy) return null;
  const noisy = [
    `(${advisor.name} palpitou sem checar os números: "Acho que o mercado tá ótimo, pode gastar sem medo!" — Cuidado: assessores de nível baixo podem errar!)`,
    `(${advisor.name} deu um conselho superficial: "Não precisa mexer em ingressos nem presidente agora..." — Considere contratar um Assessor Executivo de maior precisão!)`,
  ];
  return pick(noisy);
}

// =========================================================================
// 4. UTILITÁRIO PARA RÁPIDO RECRUTAMENTO VIA INDICAÇÃO DE SÓCIO
// =========================================================================

export function buildReferredStaffMember(name: string, season: number): AgencyStaffMember {
  return {
    id: uid('stf'),
    name,
    role: 'Assistente Executivo',
    bonusText: '+1 Olheiro, +1 Negociação & +R$ 22k/sem em novos negócios!',
    weeklySalary: 8_000,
    weeklyIncomeBonus: 22_000,
    ovr: randInt(76, 82),
    fameTier: 'veterano',
    hiredSeason: season,
  };
}
