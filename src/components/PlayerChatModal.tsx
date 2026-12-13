import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MessageCircle, Send, X } from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney, getOvrBadgeStyle } from '../engine/format';
import {
  BET_SPONSOR_CHAT_QUICK_PROMPTS,
  CAREER_CHAT_QUICK_PROMPTS,
  WAGE_CHAT_QUICK_PROMPTS,
} from '../engine/v9Systems';
import { getPlayerFriendship, PlayerGiftId } from '../engine/v11Systems';

interface PlayerChatModalProps {
  state: GameState;
  onSendMessage: (text: string) => void;
  onResolveConcession: (kind: 'cut_comm' | 'pay_bonus') => void;
  onGiveGift: (playerId: string, giftId: PlayerGiftId) => void;
  onInviteToRetireStaff: (playerId: string) => void;
  onClose: () => void;
}

export const PlayerChatModal: React.FC<PlayerChatModalProps> = ({
  state,
  onSendMessage,
  onResolveConcession,
  onGiveGift,
  onInviteToRetireStaff,
  onClose,
}) => {
  const chat = state.activePlayerChat;
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.messages.length]);

  if (!chat) return null;
  const player = state.players.find((p) => p.id === chat.playerId);
  if (!player) return null;

  const isActive = chat.status === 'active';
  const isWageDebate = chat.context === 'wage_debate';
  const isBetChat = chat.context === 'bet_sponsor_chat';
  const isBetSponsored = Boolean(state.bettingCompany?.sponsoredPlayerIds.includes(player.id));
  const friendship = getPlayerFriendship(player, isBetSponsored);
  const giftedThisWeek = (state.giftedPlayerIdsThisWeek ?? []).includes(player.id);
  const quickPrompts = isWageDebate
    ? WAGE_CHAT_QUICK_PROMPTS
    : isBetChat
      ? BET_SPONSOR_CHAT_QUICK_PROMPTS
      : CAREER_CHAT_QUICK_PROMPTS;
  const canClose = !isActive || !isWageDebate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !isActive) return;
    onSendMessage(draft);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[460px] h-[90dvh] sm:h-[82dvh] bg-[#0d1520] border border-slate-800 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-3.5 border-b border-slate-800 bg-[#111b2a] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(
                  player.ovr
                )}`}
              >
                {player.ovr}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" />
                  {isWageDebate
                    ? 'Debate Salarial • Bate-papo'
                    : isBetChat
                      ? `Linha Direta da Bet • Amizade ${friendship}%`
                      : `Chat Direto • Amizade ${friendship}%`}
                </div>
                <h2 className="text-sm font-black text-white truncate">{player.name}</h2>
                <div className="text-[10px] text-slate-400">
                  {player.position} • {player.age}a • {player.personality} • Amizade {friendship}%
                </div>
              </div>
            </div>
            {canClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Persuasion / Alignment Meter */}
          <div>
            <div className="flex justify-between text-[10px] font-bold mb-1">
              <span className="text-slate-300">
                {isWageDebate ? 'Convencimento (Meta: 75% para aceitar de boa!)' : 'Sintonia da Conversa'}
              </span>
              <span
                className={`tabular-nums font-black ${
                  chat.persuasion >= 75
                    ? 'text-emerald-400'
                    : chat.persuasion >= 50
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                {chat.persuasion}% • Turno {chat.turnsUsed}/{chat.maxTurns}
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  chat.persuasion >= 75
                    ? 'bg-emerald-500'
                    : chat.persuasion >= 50
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                }`}
                style={{ width: `${chat.persuasion}%` }}
              />
            </div>
          </div>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {chat.messages.map((msg) => {
            if (msg.sender === 'system') {
              return (
                <div
                  key={msg.id}
                  className="text-center text-[11px] text-slate-400 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2"
                >
                  {msg.text}
                </div>
              );
            }
            const isAgent = msg.sender === 'agent';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'} animate-slide-up`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isAgent
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.deltaNote && (
                  <span
                    className={`text-[10px] font-bold mt-1 px-1.5 ${
                      msg.deltaNote.startsWith('+') ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {msg.deltaNote}
                  </span>
                )}
              </div>
            );
          })}

          {chat.outcomeSummary && (
            <div
              className={`rounded-xl p-3 border text-xs font-bold leading-relaxed animate-slide-up ${
                chat.status === 'failed'
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              }`}
            >
              {chat.outcomeSummary}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Footer Input & Quick Arguments */}
        <div className="p-3 border-t border-slate-800 bg-[#111b2a] space-y-2 shrink-0">
          {isActive ? (
            <>
              {/* Quick Suggestion Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {quickPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold text-slate-200 whitespace-nowrap max-w-[230px] truncate cursor-pointer shrink-0"
                    title={prompt}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {/* Free-Text Input Box */}
              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={220}
                  placeholder="Digite sua mensagem para explicar e debater..."
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-xs flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Enviar
                </button>
              </form>

              {/* Optional concessions ONLY if the agent wants to sweeten a wage debate */}
              {isWageDebate && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onResolveConcession('cut_comm')}
                    className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-amber-300 cursor-pointer"
                  >
                    Opcional: -2% Comissão
                  </button>
                  <button
                    type="button"
                    disabled={state.agent.cash < (chat.compBonus ?? 25_000)}
                    onClick={() => onResolveConcession('pay_bonus')}
                    className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700 text-[10px] font-bold text-sky-300 cursor-pointer"
                  >
                    Opcional: Bônus {formatMoney(chat.compBonus ?? 25_000)}
                  </button>
                </div>
              )}

              {/* V11: Gift & Invite to Retire + Join Company directly from Bet/Career Chat! */}
              {!isWageDebate && !player.retired && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={giftedThisWeek || state.agent.cash < 25_000}
                    onClick={() => onGiveGift(player.id, 'camarote_resenha')}
                    className="py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-35 border border-amber-500/35 text-[10px] font-black text-amber-200 cursor-pointer"
                  >
                    {giftedThisWeek ? 'Presenteado ✓' : '🎁 Presente VIP (25k)'}
                  </button>
                  <button
                    type="button"
                    disabled={state.agent.agencyResigned}
                    onClick={() => onInviteToRetireStaff(player.id)}
                    className="py-1.5 px-2 rounded-lg bg-purple-600/80 hover:bg-purple-500 disabled:opacity-35 text-[10px] font-black text-white cursor-pointer"
                  >
                    🤝 Convidar p/ Empresa ({friendship}%)
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Fechar Conversa
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
