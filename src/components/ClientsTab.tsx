import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Briefcase,
  FileSignature,
  Heart,
  Megaphone,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { GameState, OFFICE_CONFIG, Player, WEEKS_PER_SEASON } from '../engine/types';
import {
  findAnyClub,
  formatContractRemaining,
  formatMoney,
  getAvgRating,
  getOvrBadgeStyle,
  getPositionStyle,
  getTransferWindowStatus,
  isNegotiationBlocked,
} from '../engine/format';
import { getNegotiationBlockKey } from '../engine/negotiation';
import { getPlayerFriendship, PlayerGiftId } from '../engine/v11Systems';
import { getPlayerTrendInfo } from '../engine/v12Systems';
import { getPlayerPreferredClubIds } from '../engine/v15Systems';
import { getClubRelation, getClubRelationBadge } from '../engine/v16Systems';
import { ClubBadge } from './ClubBadge';

interface ClientsTabProps {
  state: GameState;
  onTalk: (playerId: string, topic: 'praise' | 'motivate' | 'sponsor_hunt') => void;
  onOpenPlayerSponsors: (playerId: string) => void;
  onOpenPressInterview: (playerId: string) => void;
  onInviteActivePartner: (playerId: string) => void;
  onDeepTalk: (playerId: string) => void;
  onOpenChat: (playerId: string) => void;
  onGiveGift: (playerId: string, giftId: PlayerGiftId) => void;
  onInviteToRetireStaff: (playerId: string) => void;
  onInspectPlayerHistory: (playerId: string) => void;
  onOfferToMarket: (playerId: string) => void;
  onStartRenewal: (playerId: string) => void;
  onReleaseClient: (playerId: string) => void;
  onGoToScout: () => void;
  onHostParty: (scale: 'resenha_casal' | 'balada' | 'festa_mansao') => void;
  onGoToClub: () => void;
}

export const ClientsTab: React.FC<ClientsTabProps> = ({
  state,
  onTalk,
  onOpenPlayerSponsors,
  onOpenPressInterview,
  onInviteActivePartner,
  onDeepTalk,
  onOpenChat,
  onGiveGift,
  onInviteToRetireStaff,
  onInspectPlayerHistory,
  onOfferToMarket,
  onStartRenewal,
  onReleaseClient,
  onGoToScout,
  onHostParty,
  onGoToClub,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmReleaseId, setConfirmReleaseId] = useState<string | null>(null);

  const clients = state.players
    .filter((p) => p.isClient)
    .sort((a, b) => b.ovr - a.ovr);
  const maxClients = OFFICE_CONFIG[state.agent.officeLevel].maxClients;
  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));

  const renderBar = (label: string, value: number, color: string) => (
    <div>
      <div className="flex justify-between text-[10px] font-semibold mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-200 tabular-nums">{value}%</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );

  if (state.agent.agencyResigned && state.executivePresidency) {
    const execClub = findAnyClub(state, state.executivePresidency.clubId);
    return (
      <div className="space-y-4 pb-6 animate-fade-in">
        <div className="text-center bg-gradient-to-br from-amber-500/15 via-[#132032] to-[#0e1726] border border-amber-400/40 rounded-3xl p-7">
          <div className="text-3xl mb-2">👑</div>
          <h2 className="text-lg font-black text-white">Agência Encerrada Temporariamente</h2>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            Você renunciou à sua empresa de agenciamento para assumir como <strong>Presidente Executivo do {execClub?.name}</strong>! Se pedir demissão ou for demitido, voltará a construir sua agência do zero aqui.
          </p>
          <button
            onClick={onGoToClub}
            className="mt-4 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            Ir para o Painel do {execClub?.name}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 pb-6 animate-fade-in">
      {/* Header */}
      <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-white">Meus Atletas</h2>
            <p className="text-xs text-slate-400">
              Carteira: <strong className="text-emerald-400">{clients.length}</strong> /{' '}
              {maxClients} vagas
            </p>
          </div>
          <button
            onClick={onGoToScout}
            className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold transition cursor-pointer"
          >
            + Garimpar Promessas
          </button>
        </div>
        {clients.length > 0 && (
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
            <button
              disabled={state.partyHostedThisWeek || state.agent.cash < 25_000}
              onClick={() => onHostParty('balada')}
              className="py-2 px-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 disabled:opacity-35 border border-purple-500/35 text-purple-200 text-[11px] font-bold cursor-pointer"
            >
              🥂 Balada c/ Atletas (25k)
            </button>
            <button
              disabled={state.partyHostedThisWeek || state.agent.cash < 85_000}
              onClick={() => onHostParty('festa_mansao')}
              className="py-2 px-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-35 border border-rose-500/35 text-rose-200 text-[11px] font-bold cursor-pointer"
            >
              🎉 Mega Festa VIP (85k)
            </button>
          </div>
        )}
      </div>

      {clients.length === 0 ? (
        <div className="text-center bg-[#101927] border border-slate-800 rounded-3xl p-8">
          <Briefcase className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-300">Sua carteira está vazia</div>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Vá na aba Mercado → Olheiros para descobrir jovens craques e assinar contrato de agenciamento!
          </p>
          <button
            onClick={onGoToScout}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
          >
            Ir para Olheiros
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map((player: Player) => {
            const club = findAnyClub(state, player.clubId);
            const isOpen = expandedId === player.id;
            const pendingOffers = state.offers.filter((o) => o.playerId === player.id).length;
            const avg = getAvgRating(player);
            const contractLabel = formatContractRemaining(player.contractWeeksLeft);
            const winStatus = getTransferWindowStatus(state.week);
            const renewBlocked = isNegotiationBlocked(
              state,
              getNegotiationBlockKey('renewal', player.id, player.clubId)
            );
            const canRenewNow =
              Boolean(club) &&
              player.contractWeeksLeft <= WEEKS_PER_SEASON &&
              !renewBlocked;
            const canOfferNow =
              !player.offeredThisWeek &&
              player.injuredWeeks === 0 &&
              (!club || winStatus.open);
            const trend = getPlayerTrendInfo(player);
            const nowAbsWeek = (state.season - 1) * WEEKS_PER_SEASON + state.week;
            const chatCooldownLeft =
              player.lastChatAbsWeek !== undefined
                ? Math.max(0, 3 - (nowAbsWeek - player.lastChatAbsWeek))
                : 0;
            const preferredNames = getPlayerPreferredClubIds(state, player)
              .map((cid) => findAnyClub(state, cid)?.shortName)
              .filter((n): n is string => Boolean(n));

            return (
              <div
                key={player.id}
                className="bg-[#101927] border border-slate-800/90 rounded-2xl overflow-hidden transition"
              >
                {/* Main tappable summary */}
                <button
                  onClick={() => setExpandedId(isOpen ? null : player.id)}
                  className="w-full text-left p-3.5 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    {/* OVR Badge */}
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shadow-md tabular-nums ${getOvrBadgeStyle(
                          player.ovr
                        )}`}
                      >
                        {player.ovr}
                      </div>
                      <span className="text-[10px] font-bold text-sky-300 tabular-nums">
                        POT {player.pot}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(
                            player.position
                          )}`}
                        >
                          {player.position}
                        </span>
                        <span className="text-sm font-extrabold text-white truncate">
                          {player.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                        <ClubBadge club={club} size="xs" />
                        <span className="truncate font-medium text-slate-300">
                          {club ? club.name : 'Livre no Mercado'}
                        </span>
                        <span>• {player.age}a</span>
                      </div>

                      {/* Pills row */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-lg tabular-nums">
                          {formatMoney(player.marketValue)}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-lg tabular-nums">
                          Comissão {player.commissionPct}%
                        </span>
                        <span className="text-[10px] font-medium text-slate-300 bg-slate-800 px-2 py-0.5 rounded-lg">
                          {player.personality}
                        </span>
                        <span className="text-[10px] font-bold text-pink-300 bg-pink-500/12 border border-pink-500/30 px-2 py-0.5 rounded-lg tabular-nums">
                          🤝 Amizade {getPlayerFriendship(player, Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(player.id)))}%
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${trend.colorClass}`}>
                          {trend.label}
                        </span>
                        {pendingOffers > 0 && (
                          <span className="text-[10px] font-bold text-amber-950 bg-amber-400 px-2 py-0.5 rounded-lg">
                            {pendingOffers} oferta(s)
                          </span>
                        )}
                        {player.injuredWeeks > 0 && (
                          <span className="text-[10px] font-bold text-rose-200 bg-rose-600/40 px-2 py-0.5 rounded-lg">
                            Afastado ({player.injuredWeeks}s)
                          </span>
                        )}
                        {(player.motivatedWeeks ?? 0) > 0 && (
                          <span className="text-[10px] font-extrabold text-emerald-200 bg-emerald-600/35 border border-emerald-400/40 px-2 py-0.5 rounded-lg">
                            Motivado ({player.motivatedWeeks}s)
                          </span>
                        )}
                        {player.isInEurope && (
                          <span className="text-[10px] font-extrabold text-indigo-200 bg-indigo-500/35 border border-indigo-400/40 px-2 py-0.5 rounded-lg">
                            ✈️ Europa
                          </span>
                        )}
                        {player.alcoholStatus === 'severe' && (
                          <span className="text-[10px] font-extrabold text-rose-200 bg-rose-700/60 border border-rose-500/40 px-2 py-0.5 rounded-lg">
                            🍷 Vício Grave
                          </span>
                        )}
                        {player.alcoholStatus === 'recovering' && (
                          <span className="text-[10px] font-extrabold text-emerald-200 bg-emerald-600/35 border border-emerald-400/40 px-2 py-0.5 rounded-lg">
                            💚 Em Recuperação
                          </span>
                        )}
                        {player.sabotageNextMatch && (
                          <span className="text-[10px] font-extrabold text-amber-200 bg-amber-700/50 border border-amber-400/40 px-2 py-0.5 rounded-lg">
                            🕶️ Corpo Mole Combinado
                          </span>
                        )}
                        {player.isRealPlayer && (
                          <span className="text-[10px] font-black text-amber-300 bg-amber-400/15 px-1.5 py-0.5 rounded-lg">
                            ⭐ REAL
                          </span>
                        )}
                        {(player.nationalTeamCaps ?? 0) > 0 && (
                          <span className="text-[10px] font-extrabold text-emerald-200 bg-emerald-600/30 border border-emerald-400/35 px-2 py-0.5 rounded-lg">
                            🇧🇷 {player.nationalTeamCaps}J • {player.nationalTeamGoals ?? 0}G
                          </span>
                        )}
                        {player.awards && player.awards.length > 0 && (
                          <span className="text-[10px] font-black text-amber-200 bg-amber-500/25 border border-amber-400/40 px-2 py-0.5 rounded-lg">
                            {player.awards[0]}
                          </span>
                        )}
                        {player.isActiveCompanyPartner && (
                          <span className="text-[10px] font-black text-emerald-200 bg-emerald-500/25 border border-emerald-400/45 px-2 py-0.5 rounded-lg">
                            🌟 Sócio-Atleta Ativo
                          </span>
                        )}
                        {player.refusesToPlay && (
                          <span className="text-[10px] font-black text-rose-100 bg-rose-600/80 border border-rose-400/60 px-2 py-0.5 rounded-lg">
                            🚨 Em Greve ({player.transferFrustrationWeeks ?? 1}s)
                          </span>
                        )}
                        {(player.guaranteedStarterWeeks ?? 0) > 0 && (
                          <span className="text-[10px] font-black text-emerald-100 bg-emerald-600/45 border border-emerald-400/50 px-2 py-0.5 rounded-lg">
                            🔥 Titular Garantido ({player.guaranteedStarterWeeks}s)
                          </span>
                        )}
                        {player.clubId && getClubRelation(state, player.clubId) <= -25 && (
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                              getClubRelationBadge(getClubRelation(state, player.clubId)).colorClass
                            }`}
                          >
                            {getClubRelationBadge(getClubRelation(state, player.clubId)).label}
                          </span>
                        )}
                        {preferredNames.length > 0 && (
                          <span className="text-[10px] font-bold text-amber-200 bg-amber-500/12 border border-amber-400/30 px-2 py-0.5 rounded-lg">
                            💛 Sonho: {preferredNames.join('/')}
                          </span>
                        )}
                        {(player.brandSponsors ?? []).map((bs) => (
                          <span
                            key={bs.id}
                            className="text-[10px] font-bold text-sky-200 bg-sky-500/15 border border-sky-400/35 px-2 py-0.5 rounded-lg"
                          >
                            🏷️ {bs.brand}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* V15: Prominent Season Stats Strip directly visible on every athlete card! */}
                  <div className="grid grid-cols-4 gap-1.5 mt-2.5 bg-slate-900/80 border border-slate-800/90 rounded-xl p-2 text-center">
                    <div>
                      <div className="text-[9px] font-bold uppercase text-slate-400">Jogos</div>
                      <div className="text-xs font-black text-white tabular-nums">
                        {player.seasonStats.matches}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-slate-400">Gols</div>
                      <div className="text-xs font-black text-emerald-400 tabular-nums">
                        {player.seasonStats.goals}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-slate-400">Assist.</div>
                      <div className="text-xs font-black text-sky-300 tabular-nums">
                        {player.seasonStats.assists}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-slate-400">Nota</div>
                      <div className="text-xs font-black text-amber-300 tabular-nums">
                        {avg > 0 ? `★${avg.toFixed(1)}` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Blocked Dream-Club Strike Warning */}
                  {player.refusesToPlay && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-rose-200 bg-rose-600/20 border border-rose-500/45 rounded-xl px-2.5 py-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                      Revoltado por você ter barrado o {player.frustratedClubName ?? 'clube dos sonhos'}! Recusa jogar — elogie ou converse para acalmá-lo.
                    </div>
                  )}

                  {/* Mini Loyalty warning */}
                  {player.loyalty < 40 && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Lealdade baixa ({player.loyalty}%)! Converse com ele para não perdê-lo.
                    </div>
                  )}

                  {/* Quick stat row */}
                  <div className="grid grid-cols-3 gap-2.5 mt-3 pt-2.5 border-t border-slate-800/80">
                    {renderBar(
                      'Lealdade',
                      player.loyalty,
                      player.loyalty < 40 ? 'bg-rose-500' : 'bg-emerald-500'
                    )}
                    {renderBar('Moral', player.morale, 'bg-sky-400')}
                    {renderBar('Forma', player.form, 'bg-amber-400')}
                  </div>
                </button>

                {/* Expanded RPG & Management Actions */}
                {isOpen && (
                  <div className="px-3.5 pb-3.5 pt-2 bg-slate-900/60 border-t border-slate-800/90 space-y-3 animate-fade-in">
                    {/* Details grid */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">
                          Salário / Contrato
                        </div>
                        <div className="font-bold text-white mt-0.5 tabular-nums">
                          {club ? `${formatMoney(player.monthlyWage)}/mês` : 'Sem clube'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {club ? `Resta: ${contractLabel}` : 'Ofereça ao mercado!'}
                        </div>
                      </div>
                      <div className="bg-slate-900 rounded-xl p-2.5 border border-slate-800">
                        <div className="text-[10px] text-slate-400 uppercase font-semibold">
                          Relatório & Patrocínio
                        </div>
                        <div className="font-bold text-white mt-0.5 tabular-nums text-[11px]">
                          {player.seasonStats.matches} Jogos • {player.seasonStats.goals} Gols •{' '}
                          {player.seasonStats.assists} Assist.
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          Carreira: {player.careerMatches}J • {player.careerGoals}G • {player.careerAssists ?? 0}A
                        </div>
                        <div className="text-[10px] text-emerald-400 mt-0.5">
                          Patrocínio: {formatMoney(player.monthlySponsor)}/mês
                        </div>
                      </div>
                    </div>

                    {/* V15: Match-by-Match Recent Form Log inside client report */}
                    {(player.recentMatchLogs?.length ?? 0) > 0 && (
                      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-sky-300">
                          📋 Últimas Partidas Disputadas ({state.season})
                        </div>
                        <div className="space-y-1">
                          {player.recentMatchLogs!.slice(0, 4).map((ml, mIdx) => (
                            <div
                              key={`${ml.round}-${mIdx}`}
                              className="flex items-center justify-between text-[10px] bg-slate-900/90 border border-slate-800/80 rounded-lg px-2 py-1 tabular-nums"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`px-1.5 py-0.5 rounded font-black text-[9px] ${
                                    ml.result === 'V'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : ml.result === 'D'
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : 'bg-slate-700 text-slate-200'
                                  }`}
                                >
                                  {ml.result}
                                </span>
                                <span className="text-slate-400">R{ml.round}</span>
                                <span className="font-bold text-white truncate">
                                  {ml.isHome ? 'vs' : '@'} {ml.opponent} ({ml.score})
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 font-bold">
                                {ml.goals > 0 && <span className="text-emerald-400">⚽{ml.goals}</span>}
                                {ml.assists > 0 && <span className="text-sky-300">🎯{ml.assists}</span>}
                                <span className="text-amber-300">★{ml.rating.toFixed(1)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* RPG Conversations */}
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                        <MessageCircle className="w-3 h-3 text-sky-400" />
                        Interação Semanal com Atleta{' '}
                        {player.talkedThisWeek && (
                          <span className="text-slate-500 normal-case">(feito esta semana)</span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 mb-2">
                        <button
                          onClick={() => onOpenChat(player.id)}
                          disabled={chatCooldownLeft > 0}
                          className="py-2.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-400 text-white text-[11px] font-black flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {chatCooldownLeft > 0
                            ? `Chat em ${chatCooldownLeft} sem.`
                            : 'Chat Livre (3 em 3s)'}
                        </button>
                        <button
                          disabled={player.talkedThisWeek}
                          onClick={() => onDeepTalk(player.id)}
                          className="py-2.5 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-black flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          Desabafo Familiar
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 mb-2">
                        <button
                          type="button"
                          onClick={() => onInspectPlayerHistory(player.id)}
                          className="py-2 px-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-indigo-200 text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          📊 Relatório & Jogos
                        </button>
                        <button
                          type="button"
                          disabled={!player.clubId}
                          onClick={() => onOpenPressInterview(player.id)}
                          className="py-2 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-35 border border-amber-400/45 text-amber-200 text-[10px] font-black flex items-center justify-center gap-1 transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Megaphone className="w-3.5 h-3.5" />
                          🎙️ Chamar Imprensa
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          disabled={player.talkedThisWeek}
                          onClick={() => onTalk(player.id, 'praise')}
                          className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] font-bold text-emerald-300 flex flex-col items-center gap-0.5 transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          Elogiar
                        </button>
                        <button
                          disabled={player.talkedThisWeek}
                          onClick={() => onTalk(player.id, 'motivate')}
                          className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] font-bold text-amber-300 flex flex-col items-center gap-0.5 transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Motivar
                        </button>
                        <button
                          onClick={() => onOpenPlayerSponsors(player.id)}
                          className="py-2 px-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[11px] font-black text-sky-200 flex flex-col items-center gap-0.5 transition cursor-pointer"
                        >
                          <Megaphone className="w-3.5 h-3.5" />
                          {(player.brandSponsors?.length ?? 0) > 0
                            ? `Patrocínio (${player.brandSponsors!.length})`
                            : 'Patrocínio'}
                        </button>
                      </div>
                    </div>

                    {/* V11/V14: Presentes, Sócio-Atleta Ativo (Jogando!) & Convite p/ Aposentar */}
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={(state.giftedPlayerIdsThisWeek ?? []).includes(player.id) || state.agent.cash < 25_000}
                          onClick={() => onGiveGift(player.id, 'camarote_resenha')}
                          className="py-2 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-amber-200 text-[10px] font-extrabold cursor-pointer"
                        >
                          {(state.giftedPlayerIdsThisWeek ?? []).includes(player.id)
                            ? '🎁 Presenteado ✓'
                            : '🎁 Dar Presente (25k)'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(player.isActiveCompanyPartner)}
                          onClick={() => onInviteActivePartner(player.id)}
                          className="py-2 px-2 rounded-xl bg-emerald-600/85 hover:bg-emerald-500 disabled:bg-emerald-950/60 disabled:text-emerald-300 border border-emerald-400/35 text-white text-[10px] font-black cursor-pointer disabled:cursor-not-allowed"
                        >
                          {player.isActiveCompanyPartner
                            ? '🌟 Sócio-Atleta ✓'
                            : '🌟 Sócio (Jogando)'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInviteToRetireStaff(player.id)}
                        className="w-full py-1.5 px-2 rounded-xl bg-purple-600/75 hover:bg-purple-500 text-white text-[10px] font-black cursor-pointer"
                      >
                        🤝 Convidar p/ Aposentar & Trabalhar na Empresa
                      </button>
                    </div>

                    {/* Market Actions */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={!canOfferNow}
                        onClick={() => onOfferToMarket(player.id)}
                        className="py-2.5 px-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {player.offeredThisWeek
                            ? 'Oferecido'
                            : club && !winStatus.open
                              ? 'Janela Fechada'
                              : 'Oferecer a Clubes'}
                        </span>
                      </button>

                      {club ? (
                        <button
                          disabled={!canRenewNow}
                          onClick={() => onStartRenewal(player.id)}
                          className="py-2.5 px-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 border border-sky-500/35 text-sky-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          <FileSignature className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {renewBlocked
                              ? 'Negoc. Cancelada'
                              : player.contractWeeksLeft > WEEKS_PER_SEASON
                                ? 'Só no último ano'
                                : 'Renovar Contrato'}
                          </span>
                        </button>
                      ) : (
                        <div className="py-2.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-semibold flex items-center justify-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          Sem clube (Livre)
                        </div>
                      )}
                    </div>

                    {/* Release Client */}
                    <div className="flex justify-end pt-1">
                      {confirmReleaseId === player.id ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-rose-300">Dispensar da agência?</span>
                          <button
                            onClick={() => {
                              onReleaseClient(player.id);
                              setConfirmReleaseId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            onClick={() => setConfirmReleaseId(null)}
                            className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmReleaseId(player.id)}
                          className="text-[11px] text-slate-500 hover:text-rose-400 flex items-center gap-1 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Encerrar agenciamento
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

