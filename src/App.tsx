import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Crown,
  Gem,
  HardDrive,
  Home,
  Moon,
  Pause,
  RefreshCw,
  Smartphone,
  Star,
  Store,
  Sun,
  Users,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { AgentSkills, GameState, NegotiationTerms, Offer, SaveSlotMeta } from './engine/types';
import { createNewGame } from './engine/worldGen';
import {
  deleteSaveSlot,
  findFirstEmptySlotId,
  getActiveSlotId,
  importSaveJson,
  listSaveSlots,
  listSaveSlotsAsync,
  loadGameFromSlot,
  loadGameFromSlotAsync,
  resolveStartupCareerAsync,
  saveGame,
  saveGameToSlot,
  setActiveSlotId,
} from './engine/storage';
import { formatMoney } from './engine/format';
import {
  advanceMultipleWeeks,
  advanceWeek,
  buyClubSharesAction,
  hireClubCoachAction,
  offerClientToMarketAction,
  promoteYouthTalentAction,
  refreshScoutPoolAction,
  releaseClientAction,
  scoutPlayerAction,
  sellClubSharesAction,
  skipSeasonsAction,
  startNextSeason,
  talkToClientAction,
  transferClubFundsAction,
  upgradeAgentSkillAction,
  upgradeClubFacilityAction,
  upgradeOfficeAction,
} from './engine/simulation';
import {
  applyNegotiationTactic,
  closeNegotiation,
  rejectOfferAction,
  startNegotiation,
  submitNegotiationTerms,
} from './engine/negotiation';
import { dismissEvent, resolveEventChoice } from './engine/events';
import {
  breakupPartnerAction,
  buyAssetAction,
  buyHorseAction,
  buyOrUpgradeHarasAction,
  cheatOnPartnerAction,
  datePartnerAction,
  proposeMarriageAction,
  raceHorseAction,
  repayLoanWithCashAction,
  sellAssetAction,
  sellHorseAction,
  settleLoanWithPlayerPassAction,
  signAgencySponsorAction,
  startDatingAction,
  takeLoanAction,
  trainHorseAction,
} from './engine/lifestyle';
import {
  betOnHorseRaceAction,
  hostClubEventAction,
  hostPlayerPartyAction,
  orderPlayerSabotageAction,
  placeFootballBetAction,
  resignExecutivePresidencyAction,
  sponsorClubAction,
} from './engine/v3Systems';
import {
  answerCeoInterviewAction,
  closePresidencyCampaign,
  startDomesticClubPresidencyCampaignAction,
  startPresidencyCampaignAction,
} from './engine/v5Systems';
import {
  buyLotteryTicketAction,
  clearPurchaseAnimation,
  drinkAlcoholAction,
  haveChildAction,
  openOrUpgradeBettingCompanyAction,
  selectActiveOwnedClubAction,
  smokeCigaretteAction,
  sponsorPlayerWithBettingCoAction,
  succeedCompanyAction,
  treatViceAction,
} from './engine/v6Systems';
import {
  dismissClubPresidentAction,
  enterOwnHorseInBettingRaceAction,
  getRequiredReputationForPlayer,
  hireClubPresidentAction,
  runClubRevenueCampaignAction,
} from './engine/v7Systems';
import {
  betOnFormula1Action,
  buyRacingCarAction,
  clearBuyoutVoteResult,
  closeSideBusinessAction,
  investInSideBusinessAction,
  manageSideBusinessAction,
  openOrUpgradeRacingTeamAction,
  openSideBusinessAction,
  organizeNationalTeamMatchAction,
  proposeClubBuyoutVoteAction,
  resignNationalTeamPresidentAction,
  runForNationalTeamPresidentAction,
  setClubTicketPriceAction,
  startPlayerDeepTalkAction,
  upgradeRacingCarAction,
} from './engine/v8Systems';
import {
  buyStadiumLandAction,
  closePlayerChatAction,
  delegateSponsorsToPresidentAction,
  generateClubSponsorOffersForClub,
  openCareerChatAction,
  resolveWageChatWithConcessionAction,
  sendPlayerChatMessageAction,
  signClubSponsorDealAction,
  startNewStadiumConstructionAction,
  upgradeClubExtraFacilityAction,
} from './engine/v9Systems';
import {
  closeF1RaceModalAction,
  confirmF1SetupAndStartAction,
  coupleActivityAction,
  enrollChildSchoolAction,
  gambleCompulsiveAction,
  launchClubSponsorCampaignAction,
  resolveF1RaceDecisionAction,
  runRandomSkillChallengeAction,
  spendTimeWithChildAction,
  startInteractiveF1RaceAction,
  useDrugsAction,
} from './engine/v10Systems';
import {
  bribePfOfficerAction,
  extendedCoupleActivityAction,
  givePlayerGiftAction,
  invitePlayerToRetireAndJoinStaffAction,
  openBetSponsoredChatAction,
} from './engine/v11Systems';
import { hireExecutiveAdvisorAction } from './engine/v12Systems';
import {
  closePresidentTalkAction,
  hireClubDepartmentStaffAction,
  hireExecCoachAction,
  maintainPitchAndIrrigationAction,
  openPresidentPlayerTalkAction,
  runClubFanAction,
  sendPresidentTalkMessageAction,
  setExecTicketPriceAction,
  setPitchStyleAction,
  upgradeExecFacilityAction,
  upgradePitchSystemAction,
} from './engine/v13PresidentSystems';
import {
  closeChildChatAction,
  openChildChatAction,
  sendChildChatMessageAction,
} from './engine/v13ChildSystems';
import {
  inviteActivePlayerAsPartnerAction,
  signPlayerBrandSponsorAction,
} from './engine/v14Systems';
import {
  acceptBrandNegotiationAction,
  closeBrandNegotiationAction,
  sendBrandNegotiationMessageAction,
  startBrandNegotiationAction,
} from './engine/v15Systems';
import {
  giveAgentPressInterviewAction,
  presidentAdviseCoachAction,
  presidentAttackLeagueAction,
  presidentBackCoachAction,
  presidentDiplomacyLeagueAction,
  presidentDirectCoachMessageAction,
  presidentScoldCoachAction,
  PressOutletId,
  PressTopicId,
} from './engine/v16Systems';

import { StartScreen } from './components/StartScreen';
import { HomeTab } from './components/HomeTab';
import { ClientsTab } from './components/ClientsTab';
import { MarketTab } from './components/MarketTab';
import { ClubTab } from './components/ClubTab';
import { EmpireTab } from './components/EmpireTab';
import { NegotiationModal } from './components/NegotiationModal';
import { EventModal } from './components/EventModal';
import { SeasonSummaryModal } from './components/SeasonSummaryModal';
import { ClubSquadModal } from './components/ClubSquadModal';
import { PresidencyCampaignModal } from './components/PresidencyCampaignModal';
import { ClubPurchaseOverlay } from './components/ClubPurchaseOverlay';
import { BankruptcyModal } from './components/BankruptcyModal';
import { PlayerChatModal } from './components/PlayerChatModal';
import { PlayerHistoryModal } from './components/PlayerHistoryModal';
import { PresidentPlayerTalkModal } from './components/PresidentPlayerTalkModal';
import { ChildChatModal } from './components/ChildChatModal';
import { PlayerSponsorModal } from './components/PlayerSponsorModal';
import { BrandNegotiationModal } from './components/BrandNegotiationModal';
import { AgentPressModal } from './components/AgentPressModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { F1RaceModal } from './components/F1RaceModal';
import { OfflinePwaModal } from './components/OfflinePwaModal';
import { usePwaOffline } from './pwa';

type TabId = 'home' | 'clients' | 'market' | 'club' | 'agency';
const THEME_KEY = 'imperio_da_bola_theme';

export function App() {
  const [activeSlotId, setActiveSlotState] = useState<string>(() => getActiveSlotId());
  const [saveSlots, setSaveSlots] = useState<(SaveSlotMeta | null)[]>(() => listSaveSlots());
  // V16.1 FIX: Wait for authoritative IndexedDB + localStorage slot resolution before auto-saving!
  // Prevents race conditions where a fallback slot overwrote ACTIVE_SLOT_KEY or resurrected an older backup!
  const [isHydratingSave, setIsHydratingSave] = useState<boolean>(true);
  const [state, setState] = useState<GameState | null>(null);
  const canAutoSaveRef = useRef<boolean>(false);
  const skipNextAutoSaveRef = useRef<boolean>(false);
  const loadSeqRef = useRef<number>(0);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [marketSubTabHint, setMarketSubTabHint] = useState<'offers' | 'scout' | 'brasil' | 'europa' | 'copas'>('offers');
  const [inspectSquadClubId, setInspectSquadClubId] = useState<string | null>(null);
  const [inspectHistoryPlayerId, setInspectHistoryPlayerId] = useState<string | null>(null);
  const [sponsorModalPlayerId, setSponsorModalPlayerId] = useState<string | null>(null);
  const [pressModalPlayerId, setPressModalPlayerId] = useState<string | null>(null);
  const [showSaveSlotsModal, setShowSaveSlotsModal] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState<1 | 2 | 3>(2);
  const [pauseOnEvents, setPauseOnEvents] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const latestStateRef = useRef<GameState | null>(null);
  const pwa = usePwaOffline();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshSlotsList = () => {
    setSaveSlots(listSaveSlots());
    void listSaveSlotsAsync().then((all) => setSaveSlots(all));
  };

  // Authoritative startup load: checks BOTH localStorage AND IndexedDB for the EXACT active slot!
  useEffect(() => {
    let mounted = true;
    void resolveStartupCareerAsync()
      .then((res) => {
        if (!mounted) return;
        setSaveSlots(res.slots);
        setActiveSlotState(res.slotId);
        if (res.state) {
          skipNextAutoSaveRef.current = true;
          setState({ ...res.state, saveSlotId: res.slotId });
          showToast(
            `✓ Carreira carregada: ${res.slotId.replace('slot_', 'Slot ')} — ${res.state.agent.name} (Temp. ${res.state.season}, Sem ${res.state.week})`
          );
        } else {
          setState(null);
        }
      })
      .catch(() => {
        if (!mounted) return;
        const fallback = loadGameFromSlot(getActiveSlotId());
        if (fallback) {
          skipNextAutoSaveRef.current = true;
          setState(fallback);
        }
      })
      .finally(() => {
        if (!mounted) return;
        canAutoSaveRef.current = true;
        setIsHydratingSave(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-save whenever state changes AFTER startup hydration finishes (never overwrites during boot!)
  useEffect(() => {
    latestStateRef.current = state;
    if (!canAutoSaveRef.current) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    if (state && state.started) {
      const slotId = state.saveSlotId || activeSlotId;
      const res = saveGameToSlot(state, slotId);
      setSaveSlots(listSaveSlots());
      if (!res.ok) {
        showToast('⚠️ Aviso de armazenamento: faça backup em Império → Baixar Save!');
      }
    }
  }, [state, activeSlotId]);

  // Flush save immediately when iPhone Safari / mobile browser goes to background or closes tab
  useEffect(() => {
    const flushNow = () => {
      if (!canAutoSaveRef.current) return;
      const cur = latestStateRef.current;
      if (cur && cur.started) {
        saveGameToSlot(cur, cur.saveSlotId || getActiveSlotId());
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Auto-Play Continuous Time Loop (1x / 2x / 3x Turbo) with smart pause on modals
  const hasBlockingModal = Boolean(
    !state ||
      state.bankrupt ||
      state.activeEvent ||
      state.activeNegotiation ||
      state.activePlayerChat ||
      state.activePresidentTalk ||
      state.activeChildChat ||
      state.activeBrandNegotiation ||
      state.activeCampaign ||
      state.activeF1Race ||
      state.seasonSummary ||
      state.lastPurchasedClubId ||
      sponsorModalPlayerId ||
      pressModalPlayerId ||
      showSaveSlotsModal ||
      (state.lastBuyoutVoteResult && !state.lastBuyoutVoteResult.approved)
  );

  useEffect(() => {
    if (!autoPlay) return;
    if (hasBlockingModal) {
      setAutoPlay(false);
      return;
    }
    const intervalMs = autoSpeed === 3 ? 220 : autoSpeed === 2 ? 500 : 1100;
    const id = window.setInterval(() => {
      setState((prev) => {
        if (
          !prev ||
          prev.bankrupt ||
          prev.activeEvent ||
          prev.activeNegotiation ||
          prev.activePlayerChat ||
          prev.activePresidentTalk ||
          prev.activeChildChat ||
          prev.activeBrandNegotiation ||
          prev.activeCampaign ||
          prev.activeF1Race ||
          prev.seasonSummary ||
          prev.lastPurchasedClubId
        ) {
          return prev;
        }
        return advanceWeek(prev);
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [autoPlay, autoSpeed, hasBlockingModal]);

  const handleLoadSlot = (slotId: string) => {
    setAutoPlay(false);
    const seq = ++loadSeqRef.current;
    setActiveSlotId(slotId);
    setActiveSlotState(slotId);
    const syncLoaded = loadGameFromSlot(slotId);
    if (syncLoaded) {
      skipNextAutoSaveRef.current = true;
      setState({ ...syncLoaded, saveSlotId: slotId });
      setActiveTab('home');
      setShowSaveSlotsModal(false);
      showToast(
        `📂 Carreira carregada (${slotId.replace('slot_', 'Slot ')} — ${syncLoaded.agent.name}, Temp. ${syncLoaded.season})!`
      );
    }
    void loadGameFromSlotAsync(slotId).then((best) => {
      if (seq !== loadSeqRef.current || !best) return;
      setState((cur) => {
        if (!cur || (cur.saveSlotId ?? slotId) !== slotId) {
          skipNextAutoSaveRef.current = true;
          return { ...best, saveSlotId: slotId };
        }
        if ((best.lastSavedAt ?? 0) > (cur.lastSavedAt ?? 0)) {
          skipNextAutoSaveRef.current = true;
          return { ...best, saveSlotId: slotId };
        }
        return cur;
      });
      setActiveTab('home');
      setShowSaveSlotsModal(false);
      refreshSlotsList();
    });
  };

  const handleSaveToSlot = (slotId: string) => {
    if (!state) return;
    setActiveSlotId(slotId);
    setActiveSlotState(slotId);
    const isDifferentSlot = (state.saveSlotId ?? activeSlotId) !== slotId;
    const nextState: GameState = { ...state, saveSlotId: slotId };
    const res = saveGameToSlot(nextState, slotId, { clearBackup: isDifferentSlot });
    skipNextAutoSaveRef.current = true;
    setState(nextState);
    refreshSlotsList();
    showToast(
      res.ok
        ? `💾 Carreira salva no ${slotId.replace('slot_', 'Slot ')} (${Math.round(res.bytes / 1024)} KB)!`
        : '⚠️ Armazenamento local cheio! Use Baixar para salvar o arquivo .json.'
    );
  };

  const handleStartNewInSlot = (slotId: string, agentName: string, agencyName: string) => {
    setAutoPlay(false);
    setActiveSlotId(slotId);
    setActiveSlotState(slotId);
    const fresh: GameState = { ...createNewGame(agentName, agencyName), saveSlotId: slotId };
    saveGameToSlot(fresh, slotId, { clearBackup: true });
    skipNextAutoSaveRef.current = true;
    setState(fresh);
    setActiveTab('home');
    setShowSaveSlotsModal(false);
    refreshSlotsList();
    showToast(
      `Nova carreira iniciada no ${slotId.replace('slot_', 'Slot ')} — ${fresh.agent.agencyName}!`
    );
  };

  const handleStartNew = (agentName: string, agencyName: string) => {
    const emptySlot = findFirstEmptySlotId();
    const targetSlot = emptySlot ?? activeSlotId;
    handleStartNewInSlot(targetSlot, agentName, agencyName);
  };

  const handleDeleteSlot = (slotId: string) => {
    deleteSaveSlot(slotId);
    refreshSlotsList();
    if (state && (state.saveSlotId ?? activeSlotId) === slotId) {
      setState(null);
      setShowSaveSlotsModal(false);
    }
    showToast(`${slotId.replace('slot_', 'Slot ')} removido.`);
  };

  const handleResetGame = () => {
    const slotId = state?.saveSlotId || activeSlotId;
    deleteSaveSlot(slotId);
    refreshSlotsList();
    setState(null);
  };

  const handleImportSaveText = (jsonText: string) => {
    const targetSlot = state?.saveSlotId || findFirstEmptySlotId() || activeSlotId;
    const imported = importSaveJson(jsonText, targetSlot);
    if (!imported) {
      showToast('Código ou arquivo de save inválido! Verifique e tente novamente.');
      return;
    }
    setActiveSlotId(targetSlot);
    setActiveSlotState(targetSlot);
    setState({ ...imported, saveSlotId: targetSlot });
    setActiveTab('home');
    refreshSlotsList();
    showToast(
      `Save importado no ${targetSlot.replace('slot_', 'Slot ')}! Bem-vindo de volta, ${imported.agent.name}!`
    );
  };

  if (isHydratingSave) {
    return (
      <div className="min-h-[100dvh] pitch-bg flex items-center justify-center p-4">
        <div className="bg-[#0d1520] border border-slate-800 rounded-2xl px-6 py-5 text-center space-y-2 shadow-xl">
          <div className="text-sm font-black text-white">Império da Bola</div>
          <div className="text-xs text-emerald-400 font-bold animate-pulse">
            Carregando sua carreira salva...
          </div>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <>
        <StartScreen
          slots={saveSlots}
          activeSlotId={activeSlotId}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLoadSlot={handleLoadSlot}
          onOpenSaveSlots={() => {
            refreshSlotsList();
            setShowSaveSlotsModal(true);
          }}
          onStartNew={handleStartNew}
          onImportSaveText={handleImportSaveText}
        />
        <button
          type="button"
          onClick={() => setShowOfflineModal(true)}
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-3 z-40 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-[11px] font-bold text-emerald-300 flex items-center gap-1.5 shadow-lg backdrop-blur cursor-pointer"
        >
          {!pwa.isOnline ? (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-amber-300">Modo Offline</span>
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5" />
              <span>{pwa.isStandalone ? 'Offline OK' : 'App Offline'}</span>
            </>
          )}
        </button>
        {showSaveSlotsModal && (
          <SaveSlotsModal
            slots={saveSlots}
            activeSlotId={activeSlotId}
            inGame={false}
            onLoadSlot={handleLoadSlot}
            onStartNewInSlot={handleStartNewInSlot}
            onDeleteSlot={handleDeleteSlot}
            onClose={() => setShowSaveSlotsModal(false)}
          />
        )}
        {showOfflineModal && (
          <OfflinePwaModal
            pwa={pwa}
            onClose={() => setShowOfflineModal(false)}
            onToast={showToast}
          />
        )}
      </>
    );
  }

  const runFeedbackAction = (
    fn: (prev: GameState) => { state: GameState; feedback: string }
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = fn(prev);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleAdvanceWeek = () => {
    if (autoPlay) setAutoPlay(false);
    setState((prev) => (prev ? advanceWeek(prev) : prev));
  };

  const handleAdvanceMultipleWeeks = (weeks: number) => {
    if (autoPlay) setAutoPlay(false);
    runFeedbackAction((prev) => advanceMultipleWeeks(prev, weeks, pauseOnEvents));
  };

  const handleSkipSeasons = (seasons: 1 | 2) => {
    if (autoPlay) setAutoPlay(false);
    runFeedbackAction((prev) => skipSeasonsAction(prev, seasons));
  };

  const handleToggleAutoPlay = () => {
    setAutoPlay((prev) => {
      const next = !prev;
      if (next) {
        showToast(
          `▶ Tempo automático ligado (${autoSpeed === 3 ? '3x Turbo' : `${autoSpeed}x`}) — pausa sozinho em eventos!`
        );
      }
      return next;
    });
  };

  const handleNegotiateOffer = (offer: Offer) => {
    setState((prev) => {
      if (!prev) return prev;
      const mode = offer.kind === 'renewal' ? 'renewal' : 'transfer';
      return startNegotiation(prev, mode, offer.playerId, offer.toClubId, offer.id);
    });
  };

  const handleRejectOffer = (offerId: string) => {
    runFeedbackAction((prev) => rejectOfferAction(prev, offerId));
  };

  const handleScoutPlayer = (playerId: string) => {
    setState((prev) => (prev ? scoutPlayerAction(prev, playerId) : prev));
    showToast('Relatório de olheiro atualizado!');
  };

  const handleSignProspect = (playerId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.players.find((p) => p.id === playerId);
      if (target) {
        const reqRep = getRequiredReputationForPlayer(target);
        if (prev.agent.reputation < reqRep) {
          showToast(
            `${target.name} (OVR ${target.ovr}) só negocia com agências de Reputação ${reqRep}+ (atual: ${prev.agent.reputation}).`
          );
          return prev;
        }
      }
      return startNegotiation(prev, 'sign_client', playerId, null);
    });
  };

  const handleRefreshScout = () => {
    setState((prev) => {
      if (!prev) return prev;
      const next = refreshScoutPoolAction(prev);
      showToast('Olheiros retornaram com 8 novos talentos no radar!');
      return next;
    });
  };

  const handleStartRenewal = (playerId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const p = prev.players.find((x) => x.id === playerId);
      return startNegotiation(prev, 'renewal', playerId, p?.clubId ?? null);
    });
  };

  const handleReleaseClient = (playerId: string) => {
    setState((prev) => (prev ? releaseClientAction(prev, playerId) : prev));
    showToast('Agenciamento encerrado.');
  };

  const handleUpgradeOffice = () => {
    setState((prev) => {
      if (!prev) return prev;
      const next = upgradeOfficeAction(prev);
      showToast('Escritório evoluído! Mais vagas e olheiros liberados.');
      return next;
    });
  };

  const handleUpgradeSkill = (skill: keyof AgentSkills) => {
    setState((prev) => (prev ? upgradeAgentSkillAction(prev, skill) : prev));
  };

  const handleClubBuyPlayer = (playerId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const cid =
        prev.ownedClubId ?? (!prev.executivePresidency?.isEurope ? prev.executivePresidency?.clubId : null);
      return cid ? startNegotiation(prev, 'club_buy_player', playerId, cid) : prev;
    });
  };

  const handleClubSellPlayer = (playerId: string, buyerClubId: string) => {
    setState((prev) =>
      prev ? startNegotiation(prev, 'club_sell_player', playerId, buyerClubId) : prev
    );
  };

  const handleSubmitTerms = (terms: NegotiationTerms) => {
    setState((prev) => (prev ? submitNegotiationTerms(prev, terms) : prev));
  };

  const handleUseTactic = (tactic: 'leak_rival' | 'sport_project' | 'ultimatum') => {
    setState((prev) => (prev ? applyNegotiationTactic(prev, tactic) : prev));
  };

  const hasAddiction =
    Boolean(state.agent.vices?.alcoholAddicted) ||
    Boolean(state.agent.vices?.smokingAddicted) ||
    Boolean(state.agent.vices?.drugsAddicted) ||
    Boolean(state.agent.vices?.gamblingAddicted);
  const empireBadgeCount =
    state.agent.skillPoints + (state.loans.length > 0 ? 1 : 0) + (hasAddiction ? 1 : 0);

  const navItems: {
    id: TabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    highlight?: boolean;
  }[] = [
    { id: 'home', label: 'Início', icon: <Home className="w-5 h-5" /> },
    {
      id: 'clients',
      label: 'Atletas',
      icon: <Users className="w-5 h-5" />,
      badge:
        state.players.filter(
          (p) => p.isClient && (p.loyalty < 40 || p.alcoholStatus === 'severe')
        ).length || undefined,
    },
    {
      id: 'market',
      label: 'Mercado',
      icon: <Store className="w-5 h-5" />,
      badge: state.offers.length || undefined,
    },
    {
      id: 'club',
      label:
        (state.ownedClubIds?.length ?? 0) > 1
          ? `Clubes (${state.ownedClubIds.length})`
          : state.ownedClubId || state.executivePresidency
            ? 'Meu Clube'
            : 'Clubes',
      icon: <Crown className="w-5 h-5" />,
      highlight: Boolean(state.ownedClubId || state.executivePresidency),
    },
    {
      id: 'agency',
      label: 'Império',
      icon: <Gem className="w-5 h-5" />,
      badge: empireBadgeCount || undefined,
    },
  ];

  return (
    <div className="min-h-[100dvh] pitch-bg flex justify-center">
      {/* Mobile-first App Frame */}
      <div className="w-full max-w-[460px] min-h-[100dvh] bg-[#080e17] sm:border-x border-slate-800/80 flex flex-col relative shadow-2xl shadow-black/80">
        {/* Sticky Top HUD */}
        <header className="sticky top-0 z-30 bg-[#0b1320]/95 backdrop-blur-md border-b border-slate-800/90 px-3 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white shrink-0">
                <Briefcase className="w-4 h-4 stroke-[2.3]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-white truncate leading-tight">
                  {state.agent.agencyName}
                </div>
                <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                  <span className="flex items-center gap-0.5 text-amber-300 font-bold">
                    <Star className="w-2.5 h-2.5 fill-amber-300" />
                    {state.agent.reputation}
                  </span>
                  <span>• {state.agent.age}a</span>
                  <span>• Nv.{state.agent.level}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {autoPlay && (
                <button
                  type="button"
                  onClick={() => setAutoPlay(false)}
                  title="Pausar tempo automático"
                  className="px-2 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black flex items-center gap-1 animate-pulse cursor-pointer"
                >
                  <Pause className="w-3 h-3" />
                  <span>{autoSpeed === 3 ? '3x⚡' : `${autoSpeed}x`}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  refreshSlotsList();
                  setShowSaveSlotsModal(true);
                }}
                title="Gerenciar 5 Slots de Save (Trocar / Nova Carreira)"
                className="p-1.5 rounded-xl bg-slate-900 border border-sky-500/40 text-sky-300 hover:text-white cursor-pointer flex items-center gap-1"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span className="text-[10px] font-black hidden xs:inline">
                  S{(state.saveSlotId ?? activeSlotId).replace('slot_', '')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowOfflineModal(true)}
                title={!pwa.isOnline ? 'Jogando Offline' : 'App & Modo Offline'}
                className={`p-1.5 rounded-xl border cursor-pointer flex items-center gap-1 ${
                  !pwa.isOnline
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : pwa.updateAvailable
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 animate-pulse'
                      : 'bg-slate-900 border-slate-800 text-emerald-400 hover:text-emerald-300'
                }`}
              >
                {!pwa.isOnline ? (
                  <WifiOff className="w-3.5 h-3.5" />
                ) : pwa.updateAvailable ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <Smartphone className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
                className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-sky-400" />
                )}
              </button>
              <div className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                <span
                  className={`text-xs font-black tabular-nums ${
                    state.agent.cash < 0 ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  {formatMoney(state.agent.cash)}
                </span>
              </div>
            </div>
          </div>

          {pwa.updateAvailable && (
            <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-200">
                Nova versão pronta para atualizar!
              </span>
              <button
                type="button"
                onClick={pwa.applyUpdate}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black cursor-pointer"
              >
                Atualizar
              </button>
            </div>
          )}
        </header>

        {/* Floating Toast */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-[420px] pointer-events-none">
            <div className="bg-[#0d1520] border border-emerald-500/50 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xl flex items-center gap-2 animate-slide-up">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="leading-snug">{toast}</span>
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-3.5 pt-3.5 pb-24">
          {activeTab === 'home' && (
            <HomeTab
              state={state}
              autoPlay={autoPlay}
              autoSpeed={autoSpeed}
              pauseOnEvents={pauseOnEvents}
              onAdvanceWeek={handleAdvanceWeek}
              onAdvanceMultipleWeeks={handleAdvanceMultipleWeeks}
              onSkipSeasons={handleSkipSeasons}
              onTogglePauseOnEvents={() => setPauseOnEvents((v) => !v)}
              onToggleAutoPlay={handleToggleAutoPlay}
              onSetAutoSpeed={(spd) => setAutoSpeed(spd)}
              onGoToTab={(tab) => setActiveTab(tab)}
              onOpenStandings={() => {
                setMarketSubTabHint('brasil');
                setActiveTab('market');
              }}
              onHireAdvisor={(advisorId) =>
                runFeedbackAction((p) => hireExecutiveAdvisorAction(p, advisorId))
              }
            />
          )}

          {activeTab === 'clients' && (
            <ClientsTab
              state={state}
              onTalk={(id, topic) => runFeedbackAction((p) => talkToClientAction(p, id, topic))}
              onOpenPlayerSponsors={(pid) => setSponsorModalPlayerId(pid)}
              onOpenPressInterview={(pid) => setPressModalPlayerId(pid)}
              onInviteActivePartner={(pid) =>
                runFeedbackAction((p) => inviteActivePlayerAsPartnerAction(p, pid))
              }
              onDeepTalk={(id) => runFeedbackAction((p) => startPlayerDeepTalkAction(p, id))}
              onOpenChat={(id) => runFeedbackAction((p) => openCareerChatAction(p, id))}
              onGiveGift={(id, gid) => runFeedbackAction((p) => givePlayerGiftAction(p, id, gid))}
              onInviteToRetireStaff={(id) =>
                runFeedbackAction((p) => invitePlayerToRetireAndJoinStaffAction(p, id))
              }
              onInspectPlayerHistory={(pid) => setInspectHistoryPlayerId(pid)}
              onOfferToMarket={(id) => runFeedbackAction((p) => offerClientToMarketAction(p, id))}
              onStartRenewal={handleStartRenewal}
              onReleaseClient={handleReleaseClient}
              onGoToScout={() => {
                setMarketSubTabHint('scout');
                setActiveTab('market');
              }}
              onHostParty={(scale) => runFeedbackAction((p) => hostPlayerPartyAction(p, scale))}
              onGoToClub={() => setActiveTab('club')}
            />
          )}

          {activeTab === 'market' && (
            <MarketTab
              key={marketSubTabHint}
              state={state}
              initialSubTab={marketSubTabHint}
              onNegotiateOffer={handleNegotiateOffer}
              onRejectOffer={handleRejectOffer}
              onScoutPlayer={handleScoutPlayer}
              onSignProspect={handleSignProspect}
              onRefreshScout={handleRefreshScout}
              onInspectClubSquad={(cid) => setInspectSquadClubId(cid)}
              onInspectPlayerHistory={(pid) => setInspectHistoryPlayerId(pid)}
            />
          )}

          {activeTab === 'club' && (
            <ClubTab
              state={state}
              onBuyShares={(id, pct) => runFeedbackAction((p) => buyClubSharesAction(p, id, pct))}
              onSellShares={(id, pct) => runFeedbackAction((p) => sellClubSharesAction(p, id, pct))}
              onUpgradeFacility={(f) => runFeedbackAction((p) => upgradeClubFacilityAction(p, f))}
              onHireCoach={(cid) => runFeedbackAction((p) => hireClubCoachAction(p, cid))}
              onTransferFunds={(amt, dir) => runFeedbackAction((p) => transferClubFundsAction(p, amt, dir))}
              onPromoteYouth={() => runFeedbackAction((p) => promoteYouthTalentAction(p))}
              onClubBuyPlayer={handleClubBuyPlayer}
              onClubSellPlayer={handleClubSellPlayer}
              onSignOwnClubPlayerAsClient={handleSignProspect}
              onAcceptGiantInvite={(invId) => runFeedbackAction((p) => startPresidencyCampaignAction(p, invId))}
              onRunDomesticPresidency={(cid) =>
                runFeedbackAction((p) => startDomesticClubPresidencyCampaignAction(p, cid))
              }
              onResignExecutive={() => runFeedbackAction((p) => resignExecutivePresidencyAction(p))}
              onHostClubEvent={(evType) => runFeedbackAction((p) => hostClubEventAction(p, evType))}
              onSponsorClub={(cid) => runFeedbackAction((p) => sponsorClubAction(p, cid))}
              onInspectClubSquad={(cid) => setInspectSquadClubId(cid)}
              onSelectOwnedClub={(cid) =>
                setState((prev) => (prev ? selectActiveOwnedClubAction(prev, cid) : prev))
              }
              onHireClubPresident={(pid) => runFeedbackAction((p) => hireClubPresidentAction(p, pid))}
              onDismissClubPresident={() => runFeedbackAction((p) => dismissClubPresidentAction(p))}
              onRunClubRevenueCampaign={(cid) => runFeedbackAction((p) => runClubRevenueCampaignAction(p, cid))}
              onSetTicketPrice={(price) => runFeedbackAction((p) => setClubTicketPriceAction(p, price))}
              onProposeBuyoutVote={(cid) => runFeedbackAction((p) => proposeClubBuyoutVoteAction(p, cid))}
              onRunNationalTeamElection={(nid) => runFeedbackAction((p) => runForNationalTeamPresidentAction(p, nid))}
              onOrganizeNationalTeamMatch={(k) => runFeedbackAction((p) => organizeNationalTeamMatchAction(p, k))}
              onResignNationalTeam={() => runFeedbackAction((p) => resignNationalTeamPresidentAction(p))}
              onUpgradeExtraFacility={(f) => runFeedbackAction((p) => upgradeClubExtraFacilityAction(p, f))}
              onBuyStadiumLand={(idx, name) => runFeedbackAction((p) => buyStadiumLandAction(p, idx, name))}
              onStartStadiumBuild={() => runFeedbackAction((p) => startNewStadiumConstructionAction(p))}
              onSignClubSponsorDeal={(off) => runFeedbackAction((p) => signClubSponsorDealAction(p, off))}
              onDelegateSponsorsToPresident={() => runFeedbackAction((p) => delegateSponsorsToPresidentAction(p))}
              onRefreshClubSponsorOffers={() =>
                setState((prev) => {
                  if (!prev || !prev.ownedClubId) return prev;
                  const c = prev.clubs.find((x) => x.id === prev.ownedClubId);
                  if (!c) return prev;
                  showToast('Novas propostas de patrocínio chegaram à mesa!');
                  return { ...prev, clubSponsorOffers: generateClubSponsorOffersForClub(c) };
                })
              }
              onLaunchSponsorCampaign={() =>
                runFeedbackAction((p) => launchClubSponsorCampaignAction(p))
              }
              onMaintainPitch={() => runFeedbackAction((p) => maintainPitchAndIrrigationAction(p))}
              onSetPitchStyle={(st) => runFeedbackAction((p) => setPitchStyleAction(p, st))}
              onUpgradePitchSystem={(sys) => runFeedbackAction((p) => upgradePitchSystemAction(p, sys))}
              onUpgradeExecFacility={(f) => runFeedbackAction((p) => upgradeExecFacilityAction(p, f))}
              onRunFanAction={(k) => runFeedbackAction((p) => runClubFanAction(p, k))}
              onHireDeptStaff={(cid) => runFeedbackAction((p) => hireClubDepartmentStaffAction(p, cid))}
              onHireExecCoach={(cid) => runFeedbackAction((p) => hireExecCoachAction(p, cid))}
              onSetExecTicketPrice={(pr) => runFeedbackAction((p) => setExecTicketPriceAction(p, pr))}
              onOpenPresidentTalk={(pid) => runFeedbackAction((p) => openPresidentPlayerTalkAction(p, pid))}
              onInspectPlayerHistory={(pid) => setInspectHistoryPlayerId(pid)}
              onPresidentAdviseCoach={(st) => runFeedbackAction((p) => presidentAdviseCoachAction(p, st))}
              onPresidentScoldCoach={(sev) => runFeedbackAction((p) => presidentScoldCoachAction(p, sev))}
              onPresidentBackCoach={() => runFeedbackAction((p) => presidentBackCoachAction(p))}
              onPresidentDirectCoachMsg={(txt) =>
                runFeedbackAction((p) => presidentDirectCoachMessageAction(p, txt))
              }
              onPresidentAttackLeague={(tgt) =>
                runFeedbackAction((p) => presidentAttackLeagueAction(p, tgt))
              }
              onPresidentDiplomacyLeague={() =>
                runFeedbackAction((p) => presidentDiplomacyLeagueAction(p))
              }
            />
          )}

          {activeTab === 'agency' && (
            <EmpireTab
              state={state}
              onUpgradeOffice={handleUpgradeOffice}
              onUpgradeSkill={handleUpgradeSkill}
              onResetGame={handleResetGame}
              onTakeLoan={(oid, pid, auto) => runFeedbackAction((p) => takeLoanAction(p, oid, pid, auto))}
              onRepayLoanCash={(lid, amt) => runFeedbackAction((p) => repayLoanWithCashAction(p, lid, amt))}
              onSettleLoanWithPass={(lid, pid) => runFeedbackAction((p) => settleLoanWithPlayerPassAction(p, lid, pid))}
              onSignAgencySponsor={(sid) => runFeedbackAction((p) => signAgencySponsorAction(p, sid))}
              onBuyAsset={(cid) => runFeedbackAction((p) => buyAssetAction(p, cid))}
              onSellAsset={(uid) => runFeedbackAction((p) => sellAssetAction(p, uid))}
              onBuyOrUpgradeHaras={() => runFeedbackAction((p) => buyOrUpgradeHarasAction(p))}
              onBuyHorse={(hid) => runFeedbackAction((p) => buyHorseAction(p, hid))}
              onTrainHorse={(hid) => runFeedbackAction((p) => trainHorseAction(p, hid))}
              onRaceHorse={(hid, tier) => runFeedbackAction((p) => raceHorseAction(p, hid, tier))}
              onSellHorse={(hid) => runFeedbackAction((p) => sellHorseAction(p, hid))}
              onStartDating={(cid) => runFeedbackAction((p) => startDatingAction(p, cid))}
              onDatePartner={(kind) => runFeedbackAction((p) => datePartnerAction(p, kind))}
              onProposeMarriage={() => runFeedbackAction((p) => proposeMarriageAction(p))}
              onCheatPartner={() => runFeedbackAction((p) => cheatOnPartnerAction(p))}
              onBreakupPartner={() => runFeedbackAction((p) => breakupPartnerAction(p))}
              onPlaceFootballBet={(fx, pick, stake) => runFeedbackAction((p) => placeFootballBetAction(p, fx, pick, stake))}
              onBetHorseRace={(idx, stake) => runFeedbackAction((p) => betOnHorseRaceAction(p, idx, stake))}
              onOrderSabotage={(pid) => runFeedbackAction((p) => orderPlayerSabotageAction(p, pid))}
              onHostParty={(scale) => runFeedbackAction((p) => hostPlayerPartyAction(p, scale))}
              onOpenOrUpgradeBettingCo={(name) => runFeedbackAction((p) => openOrUpgradeBettingCompanyAction(p, name))}
              onSponsorPlayerWithBettingCo={(pid) => runFeedbackAction((p) => sponsorPlayerWithBettingCoAction(p, pid))}
              onBuyLotteryTicket={() => runFeedbackAction((p) => buyLotteryTicketAction(p))}
              onDrinkAlcohol={() => runFeedbackAction((p) => drinkAlcoholAction(p))}
              onSmokeCigarette={() => runFeedbackAction((p) => smokeCigaretteAction(p))}
              onUseDrugs={() => runFeedbackAction((p) => useDrugsAction(p))}
              onGambleCompulsive={() => runFeedbackAction((p) => gambleCompulsiveAction(p))}
              onTreatVice={(kind) => runFeedbackAction((p) => treatViceAction(p, kind))}
              onHaveChild={() => runFeedbackAction((p) => haveChildAction(p))}
              onEnrollChildSchool={(cid, sch) =>
                runFeedbackAction((p) => enrollChildSchoolAction(p, cid, sch))
              }
              onSpendTimeWithChild={(cid, k) =>
                runFeedbackAction((p) => spendTimeWithChildAction(p, cid, k))
              }
              onOpenChildChat={(cid) => runFeedbackAction((p) => openChildChatAction(p, cid))}
              onForceSave={() => {
                const res = saveGame(state);
                refreshSlotsList();
                showToast(
                  res.ok
                    ? `💾 Save gravado com sucesso (${Math.round(res.bytes / 1024)} KB • ${res.mode === 'indexeddb+local' ? 'IndexedDB + Local' : res.mode})!`
                    : '⚠️ Armazenamento local cheio! Use Baixar para salvar o arquivo .json.'
                );
              }}
              onCoupleActivity={(k) => runFeedbackAction((p) => coupleActivityAction(p, k))}
              onExtendedCoupleActivity={(k) =>
                runFeedbackAction((p) => extendedCoupleActivityAction(p, k))
              }
              onBribePfOfficer={(oid) => runFeedbackAction((p) => bribePfOfficerAction(p, oid))}
              onOpenBetPlayerChat={(pid) =>
                runFeedbackAction((p) => openBetSponsoredChatAction(p, pid))
              }
              onGivePlayerGift={(pid, gid) =>
                runFeedbackAction((p) => givePlayerGiftAction(p, pid, gid))
              }
              onInvitePlayerToStaff={(pid) =>
                runFeedbackAction((p) => invitePlayerToRetireAndJoinStaffAction(p, pid))
              }
              onInviteActivePartner={(pid) =>
                runFeedbackAction((p) => inviteActivePlayerAsPartnerAction(p, pid))
              }
              onOpenSaveSlots={() => {
                refreshSlotsList();
                setShowSaveSlotsModal(true);
              }}
              onRunRandomSkillChallenge={() =>
                runFeedbackAction((p) => runRandomSkillChallengeAction(p))
              }
              onSucceedCompany={(mode, tid) => runFeedbackAction((p) => succeedCompanyAction(p, mode, tid))}
              onEnterOwnHorseRace={(hid, stake) => runFeedbackAction((p) => enterOwnHorseInBettingRaceAction(p, hid, stake))}
              onOpenSideBusiness={(sec, name) => runFeedbackAction((p) => openSideBusinessAction(p, sec, name))}
              onManageSideBusiness={(bid) => runFeedbackAction((p) => manageSideBusinessAction(p, bid))}
              onInvestSideBusiness={(bid) => runFeedbackAction((p) => investInSideBusinessAction(p, bid))}
              onCloseSideBusiness={(bid) => runFeedbackAction((p) => closeSideBusinessAction(p, bid))}
              onOpenOrUpgradeRacingTeam={(name) => runFeedbackAction((p) => openOrUpgradeRacingTeamAction(p, name))}
              onBuyRacingCar={(cid) => runFeedbackAction((p) => buyRacingCarAction(p, cid))}
              onUpgradeRacingCar={(cid, part) => runFeedbackAction((p) => upgradeRacingCarAction(p, cid, part))}
              onBetFormula1={(idx, stake) => runFeedbackAction((p) => betOnFormula1Action(p, idx, stake))}
              onRaceOwnF1Car={(cid, stake) =>
                runFeedbackAction((p) => startInteractiveF1RaceAction(p, cid, stake))
              }
              onImportSaveText={handleImportSaveText}
              onToast={showToast}
            />
          )}
        </main>

        {/* Sticky Bottom Mobile Nav */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-30 bg-[#0b1320]/95 backdrop-blur-md border-t border-slate-800/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-5 gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'market') setMarketSubTabHint('offers');
                    setActiveTab(item.id);
                  }}
                  className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition cursor-pointer ${
                    isActive
                      ? item.highlight
                        ? 'text-amber-300 bg-amber-500/12'
                        : 'text-emerald-400 bg-emerald-500/12'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <div className="relative">
                    {item.icon}
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold mt-0.5 truncate max-w-full">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Modals & Overlays */}
        {state.lastBuyoutVoteResult && !state.lastBuyoutVoteResult.approved && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-[390px] bg-[#101927] border-2 border-rose-500/50 rounded-2xl p-5 space-y-3.5 text-center shadow-2xl animate-slide-up">
              <div className="text-[11px] font-black uppercase tracking-widest text-rose-400">
                Resultado da Assembleia de Sócios
              </div>
              <h3 className="text-xl font-black text-white">
                Compra Rejeitada — {state.lastBuyoutVoteResult.clubName}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">A Favor</div>
                  <div className="text-lg font-black text-emerald-400 tabular-nums">
                    {state.lastBuyoutVoteResult.yesPct}%
                  </div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400 uppercase">Contra</div>
                  <div className="text-lg font-black text-rose-400 tabular-nums">
                    {state.lastBuyoutVoteResult.noPct}%
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {state.lastBuyoutVoteResult.summary}
              </p>
              <button
                onClick={() => setState((prev) => (prev ? clearBuyoutVoteResult(prev) : prev))}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {state.lastPurchasedClubId && (
          <ClubPurchaseOverlay
            state={state}
            onDismiss={() =>
              setState((prev) => (prev ? clearBuyoutVoteResult(clearPurchaseAnimation(prev)) : prev))
            }
          />
        )}

        {state.bankrupt && (
          <BankruptcyModal state={state} onCreateNewSave={handleResetGame} />
        )}

        {state.activeNegotiation && !state.bankrupt && (
          <NegotiationModal
            state={state}
            onSubmitTerms={handleSubmitTerms}
            onUseTactic={handleUseTactic}
            onClose={() =>
              setState((prev) => (prev ? closeNegotiation(prev) : prev))
            }
          />
        )}

        {state.activePlayerChat && !state.activeNegotiation && !state.bankrupt && (
          <PlayerChatModal
            state={state}
            onSendMessage={(txt) =>
              setState((prev) => (prev ? sendPlayerChatMessageAction(prev, txt) : prev))
            }
            onResolveConcession={(kind) =>
              setState((prev) => (prev ? resolveWageChatWithConcessionAction(prev, kind) : prev))
            }
            onGiveGift={(pid, gid) => runFeedbackAction((p) => givePlayerGiftAction(p, pid, gid))}
            onInviteToRetireStaff={(pid) =>
              runFeedbackAction((p) => invitePlayerToRetireAndJoinStaffAction(p, pid))
            }
            onClose={() =>
              setState((prev) => (prev ? closePlayerChatAction(prev) : prev))
            }
          />
        )}

        {state.activeEvent && !state.activeNegotiation && !state.bankrupt && (
          <EventModal
            state={state}
            onChoose={(choiceId) =>
              setState((prev) => (prev ? resolveEventChoice(prev, choiceId) : prev))
            }
            onDismiss={() =>
              setState((prev) => (prev ? dismissEvent(prev) : prev))
            }
          />
        )}

        {state.seasonSummary &&
          !state.activeEvent &&
          !state.activeNegotiation &&
          !state.activeCampaign &&
          !state.bankrupt && (
            <SeasonSummaryModal
              state={state}
              onStartNextSeason={() => {
                setState((prev) => (prev ? startNextSeason(prev) : prev));
                showToast('Nova temporada iniciada! O tempo avançou (+1 ano de idade).');
              }}
            />
          )}

        {state.activeCampaign && !state.bankrupt && (
          <PresidencyCampaignModal
            state={state}
            onAnswerInterview={(optId) =>
              setState((prev) => (prev ? answerCeoInterviewAction(prev, optId) : prev))
            }
            onClose={() =>
              setState((prev) => (prev ? closePresidencyCampaign(prev) : prev))
            }
          />
        )}

        {state.activeF1Race && !state.bankrupt && (
          <F1RaceModal
            state={state}
            onConfirmSetup={(tyres, engineMode) =>
              setState((prev) =>
                prev ? confirmF1SetupAndStartAction(prev, tyres, engineMode) : prev
              )
            }
            onChooseDecision={(choiceId) =>
              setState((prev) => (prev ? resolveF1RaceDecisionAction(prev, choiceId) : prev))
            }
            onClose={() =>
              setState((prev) => (prev ? closeF1RaceModalAction(prev) : prev))
            }
          />
        )}

        {showOfflineModal && (
          <OfflinePwaModal
            pwa={pwa}
            onClose={() => setShowOfflineModal(false)}
            onToast={showToast}
          />
        )}

        {inspectSquadClubId &&
          !state.activeNegotiation &&
          !state.activeCampaign &&
          !state.bankrupt && (
            <ClubSquadModal
              state={state}
              clubId={inspectSquadClubId}
              onClose={() => setInspectSquadClubId(null)}
              onAttemptSignPlayer={handleSignProspect}
              onSponsorPlayerWithBettingCo={(pid) =>
                runFeedbackAction((p) => sponsorPlayerWithBettingCoAction(p, pid))
              }
              onInspectPlayerHistory={(pid) => setInspectHistoryPlayerId(pid)}
            />
          )}

        {inspectHistoryPlayerId && !state.bankrupt && (
          <PlayerHistoryModal
            state={state}
            playerId={inspectHistoryPlayerId}
            onClose={() => setInspectHistoryPlayerId(null)}
          />
        )}

        {state.activePresidentTalk && !state.bankrupt && (
          <PresidentPlayerTalkModal
            state={state}
            onSend={(txt, tone) =>
              setState((prev) => (prev ? sendPresidentTalkMessageAction(prev, txt, tone) : prev))
            }
            onClose={() =>
              setState((prev) => (prev ? closePresidentTalkAction(prev) : prev))
            }
          />
        )}

        {state.activeChildChat && !state.bankrupt && (
          <ChildChatModal
            state={state}
            onSend={(txt) =>
              setState((prev) => (prev ? sendChildChatMessageAction(prev, txt) : prev))
            }
            onClose={() =>
              setState((prev) => (prev ? closeChildChatAction(prev) : prev))
            }
          />
        )}

        {sponsorModalPlayerId && !state.activeBrandNegotiation && !state.bankrupt && (
          <PlayerSponsorModal
            state={state}
            playerId={sponsorModalPlayerId}
            onNegotiateBrand={(pid, brandId) =>
              runFeedbackAction((p) => startBrandNegotiationAction(p, pid, brandId))
            }
            onQuickSignBrand={(pid, brandId, offeredWeeks) =>
              runFeedbackAction((p) => signPlayerBrandSponsorAction(p, pid, brandId, offeredWeeks))
            }
            onClose={() => setSponsorModalPlayerId(null)}
          />
        )}

        {state.activeBrandNegotiation && !state.bankrupt && (
          <BrandNegotiationModal
            state={state}
            onSendMessage={(txt) =>
              setState((prev) => (prev ? sendBrandNegotiationMessageAction(prev, txt) : prev))
            }
            onAcceptDeal={() => runFeedbackAction((p) => acceptBrandNegotiationAction(p))}
            onClose={() =>
              setState((prev) => (prev ? closeBrandNegotiationAction(prev) : prev))
            }
          />
        )}

        {pressModalPlayerId && !state.bankrupt && (
          <AgentPressModal
            state={state}
            playerId={pressModalPlayerId}
            onGiveInterview={(pid: string, outletId: PressOutletId, topicId: PressTopicId) => {
              const res = giveAgentPressInterviewAction(state, pid, outletId, topicId);
              setState(res.state);
              showToast(res.feedback);
              return { headline: res.headline, feedback: res.feedback, tone: res.tone };
            }}
            onClose={() => setPressModalPlayerId(null)}
          />
        )}

        {showSaveSlotsModal && (
          <SaveSlotsModal
            slots={saveSlots}
            activeSlotId={state.saveSlotId ?? activeSlotId}
            inGame={true}
            onLoadSlot={handleLoadSlot}
            onSaveToSlot={handleSaveToSlot}
            onStartNewInSlot={handleStartNewInSlot}
            onDeleteSlot={handleDeleteSlot}
            onBackToMenu={() => {
              setAutoPlay(false);
              setShowSaveSlotsModal(false);
              refreshSlotsList();
              setState(null);
            }}
            onClose={() => setShowSaveSlotsModal(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
