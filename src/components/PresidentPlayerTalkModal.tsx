import React, { useState } from 'react';
import { Briefcase, MessageSquare, Send, Shield, Sparkles, X } from 'lucide-react';
import { GameState, PresidentTalkTone, WEEKS_PER_SEASON } from '../engine/types';
import { formatMoney, getOvrBadgeStyle } from '../engine/format';

interface PresidentPlayerTalkModalProps {
  state: GameState;
  onSend: (text: string, tone: PresidentTalkTone) => void;
  onClose: () => void;
}

const TONE_META: { id: PresidentTalkTone; label: string; color: string }[] = [
  { id: 'amigavel', label: '🤝 Amigável', color: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' },
  { id: 'motivador', label: '🔥 Motivador', color: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
  { id: 'profissional', label: '💼 Profissional', color: 'bg-sky-500/20 border-sky-400/50 text-sky-200' },
  { id: 'firme', label: '⚡ Firme', color: 'bg-rose-500/20 border-rose-400/50 text-rose-200' },
];

const QUICK_PROMPTS = [
  { label: '✍️ Propor Renovação', text: 'Quero renovar seu contrato com aumento e construir seu futuro aqui no clube.' },
  { label: '🔥 Projeto de Títulos', text: 'Você é peça-chave no nosso projeto para conquistar títulos importantes com a torcida!' },
  { label: '👏 Elogiar Fase', text: 'Parabéns pelo futebol que você vem apresentando! Confio demais em você como craque.' },
  { label: '⚡ Cobrar Entrega', text: 'Preciso cobrar mais entrega e foco de você em campo — sei que pode jogar muito mais.' },
  { label: '🚪 Liberar p/ Negociar', text: 'Acho melhor encerrar o ciclo e liberar seu empresário para ouvir propostas de saída.' },
];

export const PresidentPlayerTalkModal: React.FC<PresidentPlayerTalkModalProps> = ({
  state,
  onSend,
  onClose,
}) => {
  const session = state.activePresidentTalk;
  const [tone, setTone] = useState<PresidentTalkTone>('motivador');
  const [input, setInput] = useState('');

  if (!session) return null;
  const player = state.players.find((p) => p.id === session.playerId);
  if (!player) return null;

  const isClosed = session.status !== 'active';
  const contractYears = Math.max(0.2, +(player.contractWeeksLeft / WEEKS_PER_SEASON).toFixed(1));

  const bodyBadgeColor =
    session.bodyLanguage === 'Motivado' || session.bodyLanguage === 'Lisonjeado'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : session.bodyLanguage === 'Irritado' || session.bodyLanguage === 'Desconfiado'
        ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
        : 'bg-sky-500/20 text-sky-200 border-sky-400/40';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isClosed) return;
    onSend(input.trim(), tone);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[450px] max-h-[92dvh] bg-[#0d1520] border border-sky-500/40 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-sky-500/15 via-[#132034] to-[#0d1520] border-b border-slate-800 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shrink-0 tabular-nums ${getOvrBadgeStyle(
                  player.ovr
                )}`}
              >
                {player.ovr}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1">
                  <Briefcase className="w-3 h-3" />
                  Sala da Presidência • {session.clubName}
                </div>
                <h2 className="text-base font-black text-white truncate">{player.name}</h2>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-slate-300">
                  <span>{session.playerRole}</span>
                  <span>• {contractYears}a contrato</span>
                  <span>• {formatMoney(player.monthlyWage)}/mês</span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Body Language + Trust */}
          <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
            <span className={`px-2 py-0.5 rounded-lg border font-extrabold ${bodyBadgeColor}`}>
              Postura: {session.bodyLanguage}
            </span>
            <span className="text-slate-300 font-bold tabular-nums">
              Confiança na Sala: <strong className="text-emerald-300">{session.trust}%</strong> ({session.turnsUsed}/{session.maxTurns})
            </span>
          </div>
          <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1.5">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
              style={{ width: `${session.trust}%` }}
            />
          </div>
        </div>

        {/* Conversation Log */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {session.messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-3 text-xs leading-relaxed ${
                m.sender === 'system'
                  ? 'bg-slate-900/80 border border-slate-800 text-slate-400 text-[11px]'
                  : m.sender === 'president'
                    ? 'bg-sky-600/20 border border-sky-500/35 text-sky-100 ml-6'
                    : 'bg-slate-800/90 border border-slate-700 text-slate-100 mr-4'
              }`}
            >
              {m.sender === 'player' && (
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black text-amber-300">{player.name}</span>
                  {m.bodyLanguage && (
                    <span className="text-[9px] font-bold text-slate-400">({m.bodyLanguage})</span>
                  )}
                </div>
              )}
              {m.sender === 'president' && (
                <div className="text-[10px] font-black text-sky-300 mb-1">
                  Você (Presidente)
                </div>
              )}
              <div>{m.text}</div>
              {m.deltaNote && (
                <div className="mt-1.5 inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-950/80 text-emerald-300 border border-slate-700/80">
                  {m.deltaNote}
                </div>
              )}
            </div>
          ))}

          {isClosed && session.outcomeSummary && (
            <div className="rounded-2xl p-3.5 bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-100 font-bold flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>{session.outcomeSummary}</span>
            </div>
          )}
        </div>

        {/* Footer controls */}
        <div className="p-3.5 border-t border-slate-800 bg-[#0b121c] space-y-2.5 shrink-0">
          {!isClosed ? (
            <>
              {/* FM Tone Selector */}
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-sky-400" />
                  Tom da Reunião (estilo Football Manager)
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {TONE_META.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTone(t.id)}
                      className={`py-1.5 px-1 rounded-lg border text-[10px] font-black cursor-pointer transition ${
                        tone === t.id
                          ? t.color
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick FM Prompts */}
              <div className="flex flex-wrap gap-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => onSend(q.text, tone)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer transition"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* Free Text Input */}
              <form onSubmit={handleSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Digite livremente o que quer falar ao jogador..."
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              Encerrar Reunião
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
