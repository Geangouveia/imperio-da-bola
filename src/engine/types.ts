export type Position = 'GOL' | 'ZAG' | 'LAT' | 'MEI' | 'ATA';

export type Personality =
  | 'Ambicioso'
  | 'Leal'
  | 'Polêmico'
  | 'Profissional'
  | 'Estrela';

export type Division = 1 | 2 | 3 | 4;

export type CoachStyle = 'Ofensivo' | 'Equilibrado' | 'Retranca' | 'Formador';

export interface Coach {
  id: string;
  name: string;
  rating: number; // 55..90
  style: CoachStyle;
  monthlyWage: number;
  morale: number;
}

export type ClubPresidentStyle = 'Comercial' | 'Futebol' | 'Político' | 'Base';

export interface ClubPresident {
  id: string;
  name: string;
  rating: number; // 55..94
  style: ClubPresidentStyle;
  monthlyWage: number;
  commercialBonus: number; // 0..0.35 extra weekly club revenue multiplier
  fanBonus: number; // 0..3 weekly fan satisfaction bonus
  hiredSeason: number;
  electedByMembers: boolean;
}

export interface LeagueTableRow {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export type ClubSponsorSlot = 'master' | 'kit' | 'sleeve' | 'naming';

export interface ClubSponsorDeal {
  id: string;
  slot: ClubSponsorSlot;
  brand: string;
  weeklyIncome: number;
  upfrontBonus: number;
  seasonsRemaining: number;
  chosenBy: 'owner' | 'president';
}

export interface NewStadiumProject {
  tierName: string;
  arenaName: string;
  targetCapacity: number;
  landCost: number;
  buildCost: number;
  stage: 'land_bought' | 'building' | 'completed';
  weeksRemaining: number;
  totalBuildWeeks: number;
}

export type ClubPitchStyle = 'rapido_molhado' | 'padrao' | 'pesado_alto';

export interface ClubPitchOps {
  grassQuality: number; // 0..100
  irrigationLevel: number; // 1..5
  drainageLevel: number; // 1..5
  lightingLevel: number; // 1..5
  pitchStyle: ClubPitchStyle;
  maintainedThisWeek: boolean;
}

export type ClubDepartmentRole =
  | 'diretor_esportivo'
  | 'auxiliar_tecnico'
  | 'preparador_fisico'
  | 'chefe_scout';

export interface ClubDepartmentStaff {
  id: string;
  role: ClubDepartmentRole;
  name: string;
  rating: number; // 60..96
  weeklySalary: number;
  specialty: string;
  hiredSeason: number;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  city: string;
  division: Division;
  primaryColor: string;
  secondaryColor: string;
  prestige: number; // 1..100
  cash: number;
  valuation: number;
  sharesOwned: number; // 0..100 (100 = Presidente/Dono)
  stadiumLevel: number; // 1..5
  trainingLevel: number; // 1..5
  youthLevel: number; // 1..5
  parkingLevel?: number; // V9 1..5 Estacionamento & Acesso
  medicalLevel?: number; // V9 1..5 Depto. Médico & Fisiologia
  storeLevel?: number; // V9 1..5 Loja Oficial & Museu
  customStadiumName?: string; // V9 Nova Arena construída em terreno próprio!
  customStadiumCapacity?: number;
  newStadiumProject?: NewStadiumProject | null;
  sponsorDeals?: ClubSponsorDeal[]; // V9 patrocinadores reais escolhidos por dono/presidente
  pitchOps?: ClubPitchOps; // V13 Gramado, irrigação, drenagem & iluminação
  deptStaff?: ClubDepartmentStaff[]; // V13 Diretor Esportivo, Auxiliar, Preparador Físico, Chefe de Scout
  coach: Coach;
  fanSatisfaction: number; // 0..100
  boardGoal: 'Título' | 'G4 / Acesso' | 'Meio de Tabela' | 'Permanência';
  weeklySponsor: number;
  weeklyPromoIncome?: number; // V7 permanent weekly revenue built via club campaigns
  ticketPromoBoostWeeks?: number; // V7 active stadium attendance promo weeks
  ticketPrice?: number; // V8 owner-controlled ticket price (R$ 20..R$ 220)
  president?: ClubPresident | null; // V7 appointed/elected club president
  nextElectionSeason?: number; // V7 member election triggered every 2 seasons
  nextMatchPenalty?: number; // V10 fatigue/disruption from sponsor campaigns
  nextMatchBoost?: number; // V10 tactical focus boost when protecting training
  table: LeagueTableRow;
  lastResults: ('V' | 'E' | 'D')[];
}

// ===== INTERNATIONAL LEAGUES (EUROPA, FRANÇA, PORTUGAL, ARGENTINA, SAUDI PRO LEAGUE & MLS) =====
export type EuropeLeagueId = 'ENG' | 'ESP' | 'GER' | 'ITA' | 'FRA' | 'POR' | 'ARG' | 'SAU' | 'USA' | 'EUR';

export interface EuropeClub {
  id: string;
  name: string;
  shortName: string;
  country: string;
  league: EuropeLeagueId;
  primaryColor: string;
  secondaryColor: string;
  prestige: number; // 78..97
  budget: number;
  table: LeagueTableRow;
}

// ===== COPA DO BRASIL =====
export interface CupMatch {
  id: string;
  round: 1 | 2 | 3 | 4; // 1=Oitavas, 2=Quartas, 3=Semis, 4=Final
  homeId: string;
  awayId: string;
  homeGoals: number | null;
  awayGoals: number | null;
  penaltiesNote?: string;
  winnerId: string | null;
}

export interface CopaDoBrasilState {
  season: number;
  currentRound: 1 | 2 | 3 | 4 | 5; // 5 = Encerrada
  matches: CupMatch[];
  championId: string | null;
  runnerUpId: string | null;
}

export interface SeasonStats {
  matches: number;
  goals: number;
  assists: number;
  ratingSum: number;
}

export type AlcoholStatus = 'none' | 'early' | 'severe' | 'recovering';

export type BrandSponsorCategory = 'esportivo' | 'alimentos' | 'tecnologia_tv';

export interface PlayerBrandSponsor {
  id: string;
  brand: string;
  category: BrandSponsorCategory;
  monthlyValue: number; // Pago mensalmente ao jogador (escalado pelo OVR!)
  agentCommissionPct?: number; // V15 % exata negociada com a marca (default: player.commissionPct)
  weeksRemaining: number;
  totalWeeks: number;
  signedSeason: number;
}

export interface PlayerMatchLog {
  round: number;
  opponent: string;
  score: string; // ex: "2x1"
  result: 'V' | 'E' | 'D';
  goals: number;
  assists: number;
  rating: number;
  isHome: boolean;
}

export interface BrandNegotiationMessage {
  sender: 'agent' | 'brand' | 'system';
  text: string;
}

export interface BrandNegotiationSession {
  id: string;
  playerId: string;
  brandId: string;
  brandName: string;
  brandEmoji: string;
  category: BrandSponsorCategory;
  categoryLabel: string;
  directorName: string;
  directorRole: string;
  status: 'active' | 'accepted' | 'rejected';
  patience: number; // 0..100
  round: number;
  currentMonthlyValue: number;
  currentDurationWeeks: number; // 16 (6 meses), 32 (1 temp), 64 (2 temp), 96 (3 temp)
  currentAgentPct: number;
  maxMonthlyValue: number;
  maxAgentPct: number;
  preferredDurationWeeks: number;
  messages: BrandNegotiationMessage[];
  resultSummary?: string;
}

export interface PlayerClubOpinion {
  stance: 'dream' | 'eager' | 'neutral' | 'reluctant';
  quote: string;
  preferredClubNames: string[];
  salaryFlexibility: number;
}

export interface SaveSlotMeta {
  slotId: string;
  slotIndex: number; // 1..5
  agentName: string;
  agencyName: string;
  season: number;
  week: number;
  age: number;
  cash: number;
  reputation: number;
  clientsCount: number;
  ownedClubName?: string | null;
  savedAt: number;
}

export interface PlayerCareerEntry {
  period: string;
  clubName: string;
  matches: number;
  goals: number;
  assists: number;
  note?: string;
}

export interface PlayerOvrSnapshot {
  season: number;
  ovr: number;
  value: number;
}

export interface ExecutiveAdvisor {
  id: string;
  name: string;
  title: string;
  specialty: string;
  rating: number; // 60..96
  accuracy: number; // 0.62..1.0
  weeklySalary: number;
  hireCost: number;
  bio: string;
}

export interface IntlCupTeam {
  id: string;
  name: string;
  shortName: string;
  country: string;
  confederation: 'CONMEBOL' | 'UEFA' | 'CAF' | 'AFC' | 'CONCACAF' | 'OFC';
  prestige: number;
  primaryColor: string;
  secondaryColor: string;
}

export interface IntlCupMatch {
  id: string;
  round: 1 | 2 | 3 | 4;
  home: IntlCupTeam;
  away: IntlCupTeam;
  homeGoals: number | null;
  awayGoals: number | null;
  penaltiesNote?: string;
  winner: IntlCupTeam | null;
}

export interface IntlTournamentState {
  id: 'libertadores' | 'sulamericana' | 'champions' | 'mundial' | 'super_mundial' | 'selecoes';
  name: string;
  season: number;
  currentRound: 1 | 2 | 3 | 4 | 5; // 5 = Encerrada
  matches: IntlCupMatch[];
  champion: IntlCupTeam | null;
  runnerUp: IntlCupTeam | null;
  prizeMoney: number;
  active: boolean;
  calledUpClientNames?: string[];
}

export interface Player {
  id: string;
  name: string;
  age: number;
  position: Position;
  ovr: number;
  pot: number;
  clubId: string | null;
  isInEurope?: boolean;
  monthlyWage: number;
  marketValue: number;
  contractWeeksLeft: number; // 32 weeks = 1 season
  releaseClause: number;
  isClient: boolean;
  commissionPct: number; // 5..20
  loyalty: number; // 0..100
  morale: number; // 0..100
  form: number; // 0..100
  personality: Personality;
  injuredWeeks: number;
  alcoholStatus?: AlcoholStatus;
  substanceStatus?: 'none' | 'drugs' | 'gambling' | 'burnout' | 'recovering'; // V8 deeper off-pitch crises
  motivatedWeeks?: number; // V8 conversation buff: boosts goals, rating & growth!
  sabotageNextMatch?: boolean;
  isRealPlayer?: boolean;
  retirementDelayed?: boolean;
  retired?: boolean;
  deceased?: boolean; // V8 rare tragic loss of investment
  rivalAgencyId?: string | null;
  nationalTeamCaps?: number;
  nationalTeamGoals?: number;
  awards?: string[];
  monthlySponsor: number;
  scoutLevel: 0 | 1 | 2;
  seasonStats: SeasonStats;
  careerGoals: number;
  careerMatches: number;
  talkedThisWeek: boolean;
  offeredThisWeek: boolean;
  friendship?: number; // V11 0..100 amizade pessoal com o empresário
  lastChatAbsWeek?: number; // V12 cooldown de 3 semanas entre conversas com o mesmo atleta
  careerHistory?: PlayerCareerEntry[]; // V12 histórico real + histórico no jogo!
  ovrHistory?: PlayerOvrSnapshot[]; // V12 curva de desenvolvimento por temporada!
  // V13 FM/FIFA President-Player Talks
  wantsTransfer?: boolean;
  pendingAgentDecision?: {
    clubId: string;
    proposedWage: number;
    weeksUntilReply: number;
    context: 'renewal' | 'stay';
  } | null;
  // V14 Real Individual Brand Sponsors & Active Player-Partner
  brandSponsors?: PlayerBrandSponsor[];
  isActiveCompanyPartner?: boolean;
  lastActivePartnerSeason?: number;
  // V15 Match-by-Match Tracking, Career Assists & Dream Club Ambitions
  careerAssists?: number;
  recentMatchLogs?: PlayerMatchLog[];
  preferredClubIds?: string[];
  transferFrustrationWeeks?: number;
  refusesToPlay?: boolean;
  frustratedClubName?: string;
  // V16 Press Interviews & Guaranteed Starter Boost
  guaranteedStarterWeeks?: number;
  pressInterviewCooldownAbsWeek?: number;
}

export type OfferKind = 'transfer' | 'renewal' | 'free_agent' | 'europe_transfer';

export interface Offer {
  id: string;
  kind: OfferKind;
  playerId: string;
  fromClubId: string | null;
  toClubId: string;
  isEurope?: boolean;
  transferFee: number;
  monthlyWage: number;
  contractSeasons: number;
  signOnBonus: number;
  commissionPct: number;
  expiresWeek: number;
  createdWeek: number;
}

export type NegotiationMode =
  | 'sign_client'
  | 'transfer'
  | 'renewal'
  | 'club_buy_player'
  | 'club_sell_player';

export interface NegotiationTerms {
  transferFee: number;
  monthlyWage: number;
  contractSeasons: number;
  commissionPct: number;
  signOnBonus: number;
  releaseClause: number;
}

export interface NegotiationMessage {
  sender: 'counterpart' | 'agent' | 'system';
  text: string;
}

export interface NegotiationSession {
  id: string;
  mode: NegotiationMode;
  offerId?: string;
  playerId: string;
  clubId: string | null;
  isEurope?: boolean;
  counterpartName: string;
  counterpartRole: string;
  patience: number; // 0..100
  round: number;
  tacticUsed: boolean;
  terms: NegotiationTerms;
  aiTarget: {
    transferFee: number;
    monthlyWage: number;
    contractSeasons: number;
    commissionPct: number;
    signOnBonus: number;
  };
  messages: NegotiationMessage[];
  status: 'active' | 'accepted' | 'rejected';
  resultSummary?: string;
  playerOpinion?: PlayerClubOpinion; // V15 Opinião ao vivo do jogador sobre o clube na mesa!
}

export type EventCategory =
  | 'imprensa'
  | 'atleta'
  | 'clube'
  | 'patrocinio'
  | 'agencia'
  | 'presidente'
  | 'vida'
  | 'europa';

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  cost?: number;
  tone: 'safe' | 'bold' | 'aggressive' | 'money';
}

export interface EventResolution {
  choiceLabel: string;
  outcomeTitle: string;
  outcomeText: string;
  tags: { label: string; positive: boolean }[];
}

export interface ActiveEvent {
  id: string;
  templateId: string;
  category: EventCategory;
  title: string;
  speaker: string;
  speakerRole: string;
  description: string;
  playerId?: string;
  clubId?: string;
  amount?: number;
  extraName?: string;
  choices: EventChoice[];
  resolved?: EventResolution;
}

export interface NewsItem {
  id: string;
  season: number;
  week: number;
  category: 'mercado' | 'rodada' | 'bastidores' | 'clube' | 'premio' | 'copa' | 'europa' | 'vida';
  headline: string;
  body: string;
  highlight?: boolean;
}

export interface FinanceLog {
  id: string;
  season: number;
  week: number;
  label: string;
  amount: number;
  scope: 'agency' | 'club';
}

export interface MatchRecord {
  homeId: string;
  awayId: string;
  homeGoals: number;
  awayGoals: number;
  division: Division;
  round: number;
}

export interface EuropeMatchRecord {
  homeId: string;
  awayId: string;
  homeGoals: number;
  awayGoals: number;
  league: EuropeLeagueId;
}

// ===== V9: FREE-TEXT INTERACTIVE PLAYER CHAT (WAGE DEBATE & CAREER CHAT) =====
export interface PlayerChatMessage {
  id: string;
  sender: 'player' | 'agent' | 'system';
  text: string;
  deltaNote?: string;
}

export interface PlayerChatSession {
  id: string;
  playerId: string;
  context: 'wage_debate' | 'career_chat' | 'bet_sponsor_chat';
  title: string;
  negotiatedWage?: number;
  expectedWage?: number;
  compBonus?: number;
  persuasion: number; // 0..100 (>= 75 = player convinced!)
  turnsUsed: number;
  maxTurns: number;
  usedTopics: string[];
  messages: PlayerChatMessage[];
  status: 'active' | 'convinced' | 'compromised' | 'failed';
  outcomeSummary?: string;
}

export interface SeasonAwardSummary {
  season: number;
  serieAChampionId: string;
  serieBChampionId: string;
  copaChampionId: string | null;
  promotedIds: string[];
  relegatedIds: string[];
  topScorerA: { playerId: string; name: string; clubName: string; goals: number };
  topScorerB: { playerId: string; name: string; clubName: string; goals: number };
  mvpA: { playerId: string; name: string; clubName: string; avgRating: number };
  // V5 Global & Individual Awards!
  worldBestPlayer?: { playerId: string; name: string; clubName: string; ovr: number; isClient: boolean };
  bestYoungPlayer?: { playerId: string; name: string; clubName: string; age: number; isClient: boolean };
  bestGoalkeeper?: { playerId: string; name: string; clubName: string; ovr: number; isClient: boolean };
  premierChampion?: string;
  laLigaChampion?: string;
  bundesligaChampion?: string;
  serieAItaliaChampion?: string;
  saudiChampion?: string;
  mlsChampion?: string;
  clientHighlights: {
    name: string;
    ovrDelta: number;
    newOvr: number;
    goals: number;
    value: number;
  }[];
  ownedClubSummary?: {
    clubName: string;
    division: Division;
    position: number;
    status: string;
    dividend: number;
  };
}

// ===== BANK & LOANS =====
export interface BankLoan {
  id: string;
  bankName: string;
  principal: number;
  remainingBalance: number;
  weeklyInterestRate: number; // e.g., 0.015 = 1.5%/sem
  weeksRemaining: number;
  totalWeeks: number;
  collateralPlayerId: string | null;
  autoDeductFromSale: boolean;
  createdSeason: number;
  createdWeek: number;
}

// ===== PERSONAL ASSETS (CASAS, CARROS, TERRENOS, CELULARES, JOIAS, RELÓGIOS, ROUPAS) =====
export type AssetKind =
  | 'casa'
  | 'carro'
  | 'terreno'
  | 'celular'
  | 'joia'
  | 'relogio'
  | 'roupa';

export interface CatalogAsset {
  id: string;
  kind: AssetKind;
  name: string;
  subtitle: string;
  price: number;
  weeklyRent: number; // income from land/rent
  weeklyUpkeep: number; // maintenance
  prestigeBonus: number; // boosts reputation/sponsorship appeal
  appreciationPerSeason: number; // e.g., 0.08 = +8%/season, -0.06 for cars
}

export interface OwnedAsset {
  uid: string;
  catalogId: string;
  kind: AssetKind;
  name: string;
  subtitle: string;
  purchasePrice: number;
  currentValue: number;
  weeklyRent: number;
  weeklyUpkeep: number;
  prestigeBonus: number;
  boughtSeason: number;
}

// ===== HARAS & HORSES =====
export type HorseBreed =
  | 'Puro-Sangue Inglês'
  | 'Quarto de Milha'
  | 'Mangalarga Marchador'
  | 'Árabe Imperial'
  | 'Crioulo Campeiro';

export interface HarasState {
  owned: boolean;
  name: string;
  level: number; // 0 = não possui, 1..3
  maxHorses: number;
  weeklyUpkeep: number;
}

export interface Horse {
  id: string;
  name: string;
  breed: HorseBreed;
  age: number;
  peakStartAge: number; // e.g., 3
  peakEndAge: number; // e.g., 5 (3 peak years) or 8 (5 peak years)
  maxAge: number; // lifespan on tracks before retiring
  peakYears: number; // 3..6 years of prime
  speed: number; // 45..99
  stamina: number; // 45..99
  potential: number; // 65..99
  value: number;
  wins: number;
  races: number;
  trainedThisWeek: boolean;
  racedThisWeek: boolean;
  mood: number; // 0..100
}

// ===== RELATIONSHIPS (NAMORADAS, CASAMENTO, TRAIÇÃO) =====
export type PartnerPersonality =
  | 'Romântica'
  | 'Ciumenta'
  | 'Influencer'
  | 'Empresária'
  | 'Festeira';

export interface Partner {
  id: string;
  name: string;
  profession: string;
  personality: PartnerPersonality;
  jealousy: number; // 25..95
  affection: number; // 0..100
  suspicion: number; // 0..100
  status: 'namorando' | 'casada';
  weeksTogether: number;
  datedThisWeek: boolean;
  cheatedCount: number;
  unexposedCheats: number;
}

export interface DatingCandidate {
  id: string;
  name: string;
  profession: string;
  personality: PartnerPersonality;
  jealousy: number;
  bio: string;
}

// ===== AGENCY SPONSORSHIPS & PARTNERSHIPS =====
export interface AgencySponsor {
  id: string;
  brand: string;
  sector: string;
  weeklyIncome: number;
  upfrontBonus: number;
  weeksRemaining: number;
  minReputation: number;
  minLifestylePrestige: number;
  active: boolean;
}

export interface AgentSkills {
  negotiation: number; // 1..15
  scouting: number; // 1..15
  influence: number; // 1..15
  management: number; // 1..15
}

export interface FootballBet {
  id: string;
  homeId: string;
  awayId: string;
  division: Division;
  pick: 'home' | 'draw' | 'away';
  odds: number;
  stake: number;
  weekPlaced: number;
  round: number;
}

export type PresidencyTier = 'gigante_mundial' | 'serie_a' | 'serie_bc' | 'serie_d';

export interface PresidentInvite {
  id: string;
  clubId: string;
  clubName: string;
  isEurope: boolean;
  tier?: PresidencyTier; // V13 entrevista escalonada (10, 7, 5 ou 3 perguntas!)
  weeklySalary: number;
  transferBudget: number;
  minReputation: number;
  minDealsClosed: number;
  campaignCost: number;
  targetDescription: string;
}

export interface RivalAgency {
  id: string;
  name: string;
  bossName: string;
  prestige: number;
  rivalry: number; // 0..100 (discomfort/hostility with player's agency!)
  poachedByPlayer: number;
}

export interface PresidencyCampaignState {
  inviteId: string;
  clubId: string;
  clubName: string;
  isEurope: boolean;
  tier?: PresidencyTier;
  totalQuestions?: number; // 10 gigante, 7 grande, 5 médio, 3 Série D
  minPassScore?: number; // 80, 70, 60, 50
  questionIds?: string[]; // V13 selected questions for this interview
  stage: 'interview' | 'election_result';
  questionIndex: number;
  ceoScore: number; // 0..100
  opponentName: string;
  feedbackLog: string[];
  // Election outcome
  playerVotePct?: number;
  opponentVotePct?: number;
  won?: boolean;
}

export interface ExecutivePresidency {
  clubId: string;
  isEurope: boolean;
  weeklySalary: number;
  boardConfidence: number; // 0..100 (< 20 = DEMITIDO!)
  weeksInCharge: number;
  stadiumPromoUsedThisWeek: boolean;
  showHostedThisWeek: boolean;
  // V13 Full FM/FIFA Club Command for Executive Presidents too!
  pitchOps?: ClubPitchOps;
  deptStaff?: ClubDepartmentStaff[];
  stadiumLevel?: number;
  trainingLevel?: number;
  youthLevel?: number;
  ticketPrice?: number;
  fanSatisfaction?: number;
  coachName?: string;
  coachRating?: number;
  coachStyle?: CoachStyle;
  fanActionDoneThisWeek?: boolean;
}

export type PresidentTalkTone = 'amigavel' | 'motivador' | 'profissional' | 'firme';

export interface PresidentTalkMessage {
  id: string;
  sender: 'president' | 'player' | 'system';
  text: string;
  bodyLanguage?: string;
  deltaNote?: string;
}

export interface PresidentPlayerTalkSession {
  id: string;
  playerId: string;
  clubId: string;
  clubName: string;
  playerRole: 'Estrela Absoluta' | 'Titular' | 'Rotação' | 'Reserva';
  bodyLanguage: 'Calmo' | 'Motivado' | 'Lisonjeado' | 'Desconfiado' | 'Irritado' | 'Pensativo';
  trust: number; // 0..100
  turnsUsed: number;
  maxTurns: number;
  messages: PresidentTalkMessage[];
  status: 'active' | 'renewed' | 'agent_pending' | 'wants_out' | 'motivated' | 'closed';
  outcomeSummary?: string;
}

export interface ClubSponsorship {
  id: string;
  clubId: string;
  clubName: string;
  division: Division;
  costPaid: number;
  seasonsRemaining: number;
  repPerSeason: number;
}

export interface AgencyStaffMember {
  id: string;
  name: string;
  role:
    | 'Olheiro Ex-Atleta'
    | 'Ajudante de Negociação'
    | 'Diretor de Imagem'
    | 'Embaixador & Sócio'
    | 'Assistente Executivo';
  bonusText: string;
  weeklySalary: number;
  weeklyIncomeBonus?: number; // V11 atração comercial de lendas (ex: CR7/Messi ao seu lado!)
  ovr?: number; // V12 nível de fama do sócio/embaixador
  fameTier?: 'lenda' | 'estrela' | 'veterano';
  formerClubId?: string | null;
  formerClubName?: string | null;
  hiredSeason: number;
}

export type ChildSchoolTier = 'nenhuma' | 'publica' | 'particular' | 'internacional';
export type ChildLifeStatus = 'saudavel' | 'rebelde' | 'viciado' | 'falecido';
export type ChildAmbition =
  | 'herdeiro'
  | 'jogador'
  | 'musica_arte'
  | 'tecnologia'
  | 'medicina'
  | 'indeciso';
export type ChildPersonality =
  | 'ambicioso'
  | 'sonhador'
  | 'rebelde'
  | 'estudioso'
  | 'carismatico';

export interface AgentChild {
  id: string;
  name: string;
  age: number;
  talent: number; // 1..10 starting skill potential when succeeding!
  school?: ChildSchoolTier;
  attention?: number; // 0..100 (decays weekly; low attention triggers rebellion/addiction!)
  upbringing?: number; // 0..100 (good school + attention -> follows your footsteps!)
  status?: ChildLifeStatus;
  caredThisWeek?: boolean;
  helpsAgency?: boolean;
  rehabCount?: number;
  // V13 Deep Family & Succession Immersion
  ambition?: ChildAmbition;
  personality?: ChildPersonality;
  wantsToInherit?: boolean; // false = recusou assumir a empresa até você conversar e convencê-lo!
  bond?: number; // 0..100 vínculo afetivo
  talkedThisWeek?: boolean;
}

export interface ChildChatMessage {
  id: string;
  sender: 'parent' | 'child' | 'system';
  text: string;
  emotion?: string;
  deltaNote?: string;
}

export interface ChildChatSession {
  id: string;
  childId: string;
  childName: string;
  childAge: number;
  ambition: ChildAmbition;
  wantsToInherit: boolean;
  bond: number;
  persuasionToInherit: number; // 0..100 (>= 72 convence a assumir a empresa!)
  turnsUsed: number;
  maxTurns: number;
  messages: ChildChatMessage[];
  status: 'active' | 'convinced_heir' | 'supported_dream' | 'strained' | 'closed';
  outcomeSummary?: string;
}

export interface AgentVices {
  drinkCount: number;
  smokeCount: number;
  alcoholRisk: number; // 0..100
  smokingRisk: number; // 0..100
  alcoholAddicted: boolean;
  smokingAddicted: boolean;
  drugsCount?: number;
  drugsRisk?: number; // 0..100
  drugsAddicted?: boolean;
  gamblingCount?: number;
  gamblingRisk?: number; // 0..100
  gamblingAddicted?: boolean;
  health: number; // 0..100
  stress: number; // 0..100
}

export interface AgencyGenerationRecord {
  generation: number;
  ownerName: string;
  startSeason: number;
  endSeason?: number;
  ageStart: number;
  ageEnd?: number;
  outcome: string;
  dealsClosed: number;
  trophies: number;
}

export interface BettingCompanyState {
  owned: boolean;
  name: string;
  level: number; // 0..3
  weeklyProfit: number;
  sponsoredPlayerIds: string[];
}

// ===== V8: MULTI-SECTOR SIDE BUSINESSES =====
export type BusinessSector =
  | 'tecnologia'
  | 'energia'
  | 'agua'
  | 'alimentos'
  | 'construcao'
  | 'moda';

export interface SideBusiness {
  id: string;
  name: string;
  sector: BusinessSector;
  level: number; // 1..5
  health: number; // 0..100 (<= 0 = FALIU!)
  attention: number; // 0..100 (decays weekly; low attention causes losses!)
  weeklyRevenue: number;
  weeklyCost: number;
  totalInvested: number;
  weeksInLoss: number;
  managedThisWeek: boolean;
  foundedSeason: number;
}

// ===== V8: MOTORSPORT / FORMULA 1 TEAM & RACING CARS =====
export interface RacingCar {
  id: string;
  name: string;
  tier: 'F3' | 'GT' | 'F2' | 'F1';
  engine: number; // 50..99
  aero: number; // 50..99
  driverSkill: number; // 50..99
  value: number;
  wins: number;
  podiums: number;
  races: number;
  upgradedThisWeek: boolean;
}

export interface F1LiveRaceChoice {
  id: string;
  label: string;
  hint: string;
  tone: 'safe' | 'bold' | 'aggressive';
}

export interface F1LiveRaceState {
  carId: string;
  carName: string;
  gpName: string;
  circuitCountry: string;
  betStake: number;
  weather: 'sol' | 'nublado' | 'chuva';
  tyres: 'macio' | 'medio' | 'duro' | 'intermediario';
  engineMode: 'economizar' | 'equilibrado' | 'ataque';
  lap: number;
  totalLaps: number;
  stage: 'setup' | 'lap_mid' | 'lap_final' | 'finished';
  position: number;
  tyreWear: number; // 0..100
  carHealth: number; // 0..100
  telemetryLog: string[];
  promptTitle?: string;
  promptText?: string;
  choices?: F1LiveRaceChoice[];
  finalPosition?: number;
  prizeWon?: number;
  betWon?: number;
  pointsEarned?: number;
  dnf?: boolean;
  summary?: string;
}

export interface RacingTeamState {
  owned: boolean;
  name: string;
  level: number; // 0..3 (determines max cars & sponsor bonus)
  weeklySponsor: number;
  weeklyUpkeep: number;
  cars: RacingCar[];
  racedThisWeek: boolean;
  seasonPoints?: number;
  podiumsThisSeason?: number;
  winsThisSeason?: number;
  lastGpSummary?: string;
}

// ===== V8: NATIONAL TEAM PRESIDENCY (2-YEAR ELECTED MANDATE) =====
export interface NationalTeamPresidency {
  nationId: string;
  nationName: string;
  federationName: string;
  flag: string;
  weeklySalary: number;
  startSeason: number;
  endSeason: number; // 2-year term!
  approval: number; // 0..100
  matchesWon: number;
  matchesPlayed: number;
  trophies: number;
  friendlyDoneThisWeek: boolean;
}

// ===== V8: CLUB BUYOUT VOTE MODAL RESULT =====
export interface ClubBuyoutVoteResult {
  clubId: string;
  clubName: string;
  yesPct: number;
  noPct: number;
  approved: boolean;
  summary: string;
}

export interface AgentProfile {
  name: string;
  agencyName: string;
  age: number; // starts at 28, ages +1/season
  cash: number;
  reputation: number; // 0..100
  officeLevel: number; // 1..5
  agencyResigned?: boolean;
  corruptionRisk?: number; // 0..100
  pfProtectionWeeks?: number; // V11 semanas de blindagem contra a Polícia Federal
  pfBribedOfficerName?: string | null; // V11 policial federal na folha de propina
  staff?: AgencyStaffMember[];
  children?: AgentChild[];
  vices?: AgentVices;
  generation?: number;
  skills: AgentSkills;
  xp: number;
  level: number;
  skillPoints: number;
  totalCommissions: number;
  dealsClosed: number;
  clientsLost: number;
  trophiesAsOwner: number;
  divorces: number;
  milestones: { season: number; week: number; text: string }[];
}

export interface GameState {
  version: number;
  started: boolean;
  season: number;
  week: number; // 1..32
  agent: AgentProfile;
  clubs: Club[];
  europeClubs: EuropeClub[];
  copaDoBrasil: CopaDoBrasilState;
  players: Player[];
  offers: Offer[];
  activeEvent: ActiveEvent | null;
  activeNegotiation: NegotiationSession | null;
  news: NewsItem[];
  financeLogs: FinanceLog[];
  recentMatches: MatchRecord[];
  scheduleA: [string, string][][];
  scheduleB: [string, string][][];
  scheduleC: [string, string][][];
  scheduleD: [string, string][][];
  scoutPoolIds: string[];
  scoutsRemaining: number;
  ownedClubId: string | null; // Currently selected owned club
  ownedClubIds: string[]; // V6 Multi-Club Holding: own as many clubs as you can afford!
  executivePresidency: ExecutivePresidency | null;
  presidentInvites: PresidentInvite[];
  clubEventUsedThisWeek: boolean;
  seasonSummary: SeasonAwardSummary | null;
  coachMarket: Coach[];
  presidentMarket: ClubPresident[]; // V7 executives available to run owned clubs
  // V2/V3 Systems:
  loans: BankLoan[];
  assets: OwnedAsset[];
  haras: HarasState;
  horses: Horse[];
  horseMarket: Horse[];
  partner: Partner | null;
  datingPool: DatingCandidate[];
  agencySponsors: AgencySponsor[];
  sponsorOffers: AgencySponsor[];
  activeBets: FootballBet[];
  horseBetDoneThisWeek: boolean;
  partyHostedThisWeek: boolean;
  // V4/V5 Systems:
  blockedNegotiations: Record<string, number>; // key -> blockedUntilAbsoluteWeek
  clubSponsorships: ClubSponsorship[];
  clubStaffBonuses: Record<string, number>;
  rivalAgencies: RivalAgency[];
  activeCampaign: PresidencyCampaignState | null;
  failedElections: Record<string, number>; // clubId -> blockedUntilSeason
  // V6 Systems:
  bettingCompany: BettingCompanyState;
  agencyHistory: AgencyGenerationRecord[];
  lotteryPlayedThisWeek: boolean;
  lastPurchasedClubId: string | null; // triggers club acquisition celebration animation!
  bankrupt: boolean;
  bankruptReason?: string;
  // V8 Systems:
  usedEventTemplatesThisSeason: string[]; // prevents repeating same random event in the same season!
  clubBuyoutCooldowns: Record<string, number>; // clubId -> blockedUntilAbsoluteWeek after rejected vote
  lastBuyoutVoteResult: ClubBuyoutVoteResult | null;
  sideBusinesses: SideBusiness[];
  racingTeam: RacingTeamState;
  f1BetDoneThisWeek: boolean;
  nationalTeamPresidency: NationalTeamPresidency | null;
  nationalTeamElectionCooldowns: Record<string, number>; // nationId -> blockedUntilSeason
  // V9 Systems:
  activePlayerChat: PlayerChatSession | null;
  europeRecentMatches: EuropeMatchRecord[];
  clubSponsorOffers: ClubSponsorDeal[];
  // V10 Systems:
  activeF1Race?: F1LiveRaceState | null;
  randomTrainingDoneThisWeek?: boolean;
  // V11 Systems:
  pfBribedThisWeek?: boolean;
  giftedPlayerIdsThisWeek?: string[];
  // V12 Systems:
  executiveAdvisorId?: string;
  seasonMatches?: MatchRecord[];
  recentEventHistory?: string[];
  libertadores?: IntlTournamentState | null;
  sulAmericana?: IntlTournamentState | null;
  championsLeague?: IntlTournamentState | null;
  clubWorldCup?: IntlTournamentState | null;
  superClubWorldCup?: IntlTournamentState | null;
  nationalTeamCup?: IntlTournamentState | null;
  superWorldCupQualifiedClubs?: IntlCupTeam[];
  // V13/V14/V15/V16 Systems: Talks, Multi-Slot Saves, Brand AI Chat, Club Relations & President Autonomy
  activePresidentTalk?: PresidentPlayerTalkSession | null;
  activeChildChat?: ChildChatSession | null;
  activeBrandNegotiation?: BrandNegotiationSession | null;
  clubRelations?: Record<string, number>; // clubId -> -100 (Inimigo Declarado) .. +100 (Aliado)
  clubRelationReasons?: Record<string, string>;
  leagueTension?: number; // 0..100 tensão com CBF / Premier / La Liga / UEFA
  presidentActionUsedThisWeek?: boolean;
  coachLastReply?: {
    coachName: string;
    clubName: string;
    text: string;
    tone: 'positive' | 'tense' | 'angry';
  } | null;
  lastSavedAt?: number;
  saveSlotId?: string;
  insolventWeeks?: number;
}

export const WEEKS_PER_SEASON = 32;

export const OFFICE_CONFIG: Record<
  number,
  { name: string; maxClients: number; weeklyCost: number; upgradeCost: number; scoutsPerWeek: number }
> = {
  1: {
    name: 'Home Office & Celular',
    maxClients: 4,
    weeklyCost: 550,
    upgradeCost: 180000,
    scoutsPerWeek: 2,
  },
  2: {
    name: 'Sala Comercial na Paulista',
    maxClients: 7,
    weeklyCost: 7500,
    upgradeCost: 520000,
    scoutsPerWeek: 3,
  },
  3: {
    name: 'Agência Boutique FIFA',
    maxClients: 11,
    weeklyCost: 17000,
    upgradeCost: 1250000,
    scoutsPerWeek: 4,
  },
  4: {
    name: 'Sede Executiva & Depto. Jurídico',
    maxClients: 16,
    weeklyCost: 34000,
    upgradeCost: 2600000,
    scoutsPerWeek: 5,
  },
  5: {
    name: 'Escritório Faria Lima Premium',
    maxClients: 22,
    weeklyCost: 58000,
    upgradeCost: 4800000,
    scoutsPerWeek: 6,
  },
  6: {
    name: 'Hub Internacional Brasil–Europa',
    maxClients: 28,
    weeklyCost: 92000,
    upgradeCost: 8200000,
    scoutsPerWeek: 7,
  },
  7: {
    name: 'Torre Corporativa & Centro de Dados',
    maxClients: 35,
    weeklyCost: 135000,
    upgradeCost: 13500000,
    scoutsPerWeek: 8,
  },
  8: {
    name: 'Super-Agência Multinacional',
    maxClients: 42,
    weeklyCost: 190000,
    upgradeCost: 21000000,
    scoutsPerWeek: 9,
  },
  9: {
    name: 'Império Global de Gestão Esportiva',
    maxClients: 50,
    weeklyCost: 265000,
    upgradeCost: 34000000,
    scoutsPerWeek: 10,
  },
  10: {
    name: 'Sede Mundial — Trono do Futebol',
    maxClients: 62,
    weeklyCost: 360000,
    upgradeCost: 0,
    scoutsPerWeek: 12,
  },
};
