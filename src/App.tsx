import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Crown,
  Home,
  Sparkles,
  Store,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { AgentSkills, GameState, NegotiationTerms, Offer } from './engine/types';
import { createNewGame } from './engine/worldGen';
import { clearSave, loadGame, saveGame } from './engine/storage';
import { formatMoney } from './engine/format';
import {
  advanceWeek,
  buyClubSharesAction,
  hireClubCoachAction,
  offerClientToMarketAction,
  promoteYouthTalentAction,
  refreshScoutPoolAction,
  releaseClientAction,
  scoutPlayerAction,
  sellClubSharesAction,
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
  startNegotiation,
  submitNegotiationTerms,
} from './engine/negotiation';
import { dismissEvent, resolveEventChoice } from './engine/events';

import { StartScreen } from './components/StartScreen';
import { HomeTab } from './components/HomeTab';
import { ClientsTab } from './components/ClientsTab';
import { MarketTab } from './components/MarketTab';
import { ClubTab } from './components/ClubTab';
import { AgencyTab } from './components/AgencyTab';
import { NegotiationModal } from './components/NegotiationModal';
import { EventModal } from './components/EventModal';
import { SeasonSummaryModal } from './components/SeasonSummaryModal';

type TabId = 'home' | 'clients' | 'market' | 'club' | 'agency';

export function App() {
  const [savedExists, setSavedExists] = useState<boolean>(() => Boolean(loadGame()));
  const [state, setState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [marketSubTabHint, setMarketSubTabHint] = useState<'offers' | 'scout' | 'tables'>('offers');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Auto-save whenever state changes
  useEffect(() => {
    if (state && state.started) {
      saveGame(state);
      setSavedExists(true);
    }
  }, [state]);

  const handleContinue = () => {
    const loaded = loadGame();
    if (loaded) {
      setState(loaded);
    }
  };

  const handleStartNew = (agentName: string, agencyName: string) => {
    const fresh = createNewGame(agentName, agencyName);
    setState(fresh);
    setActiveTab('home');
    showToast(`Bem-vindo à ${fresh.agent.agencyName}! Boa sorte na carreira!`);
  };

  const handleResetGame = () => {
    clearSave();
    setSavedExists(false);
    setState(null);
  };

  if (!state) {
    return (
      <StartScreen
        hasSavedGame={savedExists}
        onContinue={handleContinue}
        onStartNew={handleStartNew}
      />
    );
  }

  const handleAdvanceWeek = () => {
    setState((prev) => (prev ? advanceWeek(prev) : prev));
  };

  const handleTalk = (playerId: string, topic: 'praise' | 'motivate' | 'sponsor_hunt') => {
    setState((prev) => {
      if (!prev) return prev;
      const res = talkToClientAction(prev, playerId, topic);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleOfferToMarket = (playerId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = offerClientToMarketAction(prev, playerId);
      showToast(res.feedback);
      return res.state;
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
    setState((prev) =>
      prev ? { ...prev, offers: prev.offers.filter((o) => o.id !== offerId) } : prev
    );
    showToast('Proposta recusada.');
  };

  const handleScoutPlayer = (playerId: string) => {
    setState((prev) => (prev ? scoutPlayerAction(prev, playerId) : prev));
    showToast('Relatório de olheiro atualizado!');
  };

  const handleSignProspect = (playerId: string) => {
    setState((prev) =>
      prev ? startNegotiation(prev, 'sign_client', playerId, null) : prev
    );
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

  const handleBuyShares = (clubId: string, pct: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = buyClubSharesAction(prev, clubId, pct);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleSellShares = (clubId: string, pct: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = sellClubSharesAction(prev, clubId, pct);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleUpgradeFacility = (facility: 'stadium' | 'training' | 'youth') => {
    setState((prev) => {
      if (!prev) return prev;
      const res = upgradeClubFacilityAction(prev, facility);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleHireCoach = (coachId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const res = hireClubCoachAction(prev, coachId);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleTransferFunds = (amount: number, direction: 'inject' | 'withdraw') => {
    setState((prev) => {
      if (!prev) return prev;
      const res = transferClubFundsAction(prev, amount, direction);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handlePromoteYouth = () => {
    setState((prev) => {
      if (!prev) return prev;
      const res = promoteYouthTalentAction(prev);
      showToast(res.feedback);
      return res.state;
    });
  };

  const handleClubBuyPlayer = (playerId: string) => {
    setState((prev) =>
      prev && prev.ownedClubId
        ? startNegotiation(prev, 'club_buy_player', playerId, prev.ownedClubId)
        : prev
    );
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
      badge: state.players.filter((p) => p.isClient && p.loyalty < 40).length || undefined,
    },
    {
      id: 'market',
      label: 'Mercado',
      icon: <Store className="w-5 h-5" />,
      badge: state.offers.length || undefined,
    },
    {
      id: 'club',
      label: state.ownedClubId ? 'Meu Clube' : 'Clubes',
      icon: <Crown className="w-5 h-5" />,
      highlight: Boolean(state.ownedClubId),
    },
    {
      id: 'agency',
      label: 'Agência',
      icon: <Building2 className="w-5 h-5" />,
      badge: state.agent.skillPoints || undefined,
    },
  ];

  return (
    <div className="min-h-[100dvh] pitch-bg flex justify-center">
      {/* Mobile-first App Frame */}
      <div className="w-full max-w-[460px] min-h-[100dvh] bg-[#080e17] sm:border-x border-slate-800/80 flex flex-col relative shadow-2xl shadow-black/80">
        {/* Sticky Top HUD */}
        <header className="sticky top-0 z-30 bg-[#0b1320]/95 backdrop-blur-md border-b border-slate-800/90 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-slate-950 shrink-0 shadow">
                <Briefcase className="w-4 h-4 stroke-[2.5]" />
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
                  <span>• Nv.{state.agent.level}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-xs font-black text-white tabular-nums">
                  {formatMoney(state.agent.cash)}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Floating Toast */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-[420px] pointer-events-none">
            <div className="bg-slate-900/95 border border-emerald-500/45 text-emerald-100 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 animate-slide-up">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="leading-snug">{toast}</span>
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-3.5 pt-3.5 pb-24">
          {activeTab === 'home' && (
            <HomeTab
              state={state}
              onAdvanceWeek={handleAdvanceWeek}
              onGoToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'clients' && (
            <ClientsTab
              state={state}
              onTalk={handleTalk}
              onOfferToMarket={handleOfferToMarket}
              onStartRenewal={handleStartRenewal}
              onReleaseClient={handleReleaseClient}
              onGoToScout={() => {
                setMarketSubTabHint('scout');
                setActiveTab('market');
              }}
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
            />
          )}

          {activeTab === 'club' && (
            <ClubTab
              state={state}
              onBuyShares={handleBuyShares}
              onSellShares={handleSellShares}
              onUpgradeFacility={handleUpgradeFacility}
              onHireCoach={handleHireCoach}
              onTransferFunds={handleTransferFunds}
              onPromoteYouth={handlePromoteYouth}
              onClubBuyPlayer={handleClubBuyPlayer}
              onClubSellPlayer={handleClubSellPlayer}
              onSignOwnClubPlayerAsClient={handleSignProspect}
            />
          )}

          {activeTab === 'agency' && (
            <AgencyTab
              state={state}
              onUpgradeOffice={handleUpgradeOffice}
              onUpgradeSkill={handleUpgradeSkill}
              onResetGame={handleResetGame}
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
                  className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer ${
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

        {/* Modals */}
        {state.activeNegotiation && (
          <NegotiationModal
            state={state}
            onSubmitTerms={handleSubmitTerms}
            onUseTactic={handleUseTactic}
            onClose={() =>
              setState((prev) => (prev ? closeNegotiation(prev) : prev))
            }
          />
        )}

        {state.activeEvent && !state.activeNegotiation && (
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

        {state.seasonSummary && !state.activeEvent && !state.activeNegotiation && (
          <SeasonSummaryModal
            state={state}
            onStartNextSeason={() => {
              setState((prev) => (prev ? startNextSeason(prev) : prev));
              showToast('Nova temporada iniciada! Janela de Verão aberta!');
            }}
          />
        )}
      </div>
    </div>
  );
}

export default App;

