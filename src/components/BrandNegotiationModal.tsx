import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Handshake, Megaphone, Send, X, XCircle } from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney } from '../engine/format';
import { formatSponsorDuration } from '../engine/v14Systems';

interface BrandNegotiationModalProps {
  state: GameState;
  onSendMessage: (text: string) => void;
  onAcceptDeal: () => void;
  onClose: () => void;
}

export const BrandNegotiationModal: React.FC<BrandNegotiationModalProps> = ({
  state,
  onSendMessage,
  onAcceptDeal,
  onClose,
}) => {
  const neg = state.activeBrandNegotiation;
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [neg?.messages.length]);

  if (!neg) return null;

  const player = state.players.find((p) => p.id === neg.playerId);
  const agentMonthly = Math.round(neg.currentMonthlyValue * (neg.currentAgentPct / 100));
  const patienceColor =
    neg.patience >= 65
      ? 'bg-emerald-500'
      : neg.patience >= 35
        ? 'bg-amber-400'
        : 'bg-rose-500';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || neg.status !== 'active') return;
    onSendMessage(text.trim());
    setText('');
  };

  const quickReplies = [
    {
      label: '💰 Pedir +20% valor',
      msg: `Pelo nível e visibilidade do ${player?.name ?? 'atleta'}, quero subir o valor mensal para ${formatMoney(Math.round((neg.currentMonthlyValue * 1.2) / 1_000) * 1_000)}/mês!`,
    },
    {
      label: `📈 Pedir ${neg.currentAgentPct + 3}% p/ agência`,
      msg: `Para fecharmos essa parceria hoje, preciso de ${neg.currentAgentPct + 3}% de comissão para a ${state.agent.agencyName}.`,
    },
    {
      label: neg.currentDurationWeeks >= 64 ? '⏳ Encurtar p/ 1 temp.' : '⏳ Estender p/ 2 temp.',
      msg:
        neg.currentDurationWeeks >= 64
          ? 'Preferimos um contrato mais curto de 1 temporada para reavaliar depois.'
          : 'Podemos fechar um projeto de 2 temporadas para construir a marca juntos!',
    },
    {
      label: '🔥 Usar números/OVR',
      msg: `Olha a fase e o OVR ${player?.ovr ?? 70} do ${player?.name ?? 'atleta'} (${player?.seasonStats.goals ?? 0} gols e ${player?.seasonStats.assists ?? 0} assistências). Isso gera mídia gigante!`,
    },
    {
      label: '⚔️ Citar concorrente',
      msg: 'Vou ser sincero: outra marca concorrente nos procurou hoje oferecendo mais dinheiro.',
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[460px] max-h-[94dvh] bg-[#0d1520] border border-emerald-500/45 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-emerald-500/15 via-[#122034] to-[#0d1520] border-b border-slate-800 shrink-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-emerald-400/40 flex items-center justify-center text-2xl shrink-0">
                {neg.brandEmoji}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                  <Megaphone className="w-3 h-3" />
                  Mesa Comercial IA • {neg.brandName}
                </div>
                <div className="text-sm font-black text-white truncate">{neg.directorName}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  {neg.directorRole} • Atleta: {player?.name} (OVR {player?.ovr})
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Offer Strip */}
          <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-950/75 border border-slate-800 rounded-xl p-2">
            <div>
              <div className="text-[9px] text-slate-400 uppercase font-bold">Valor / Mês</div>
              <div className="text-xs font-black text-amber-300 tabular-nums">
                {formatMoney(neg.currentMonthlyValue)}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-slate-400 uppercase font-bold">Prazo Marca</div>
              <div className="text-[11px] font-black text-sky-300 truncate">
                {formatSponsorDuration(neg.currentDurationWeeks).split(' (')[0]}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-slate-400 uppercase font-bold">
                Sua Fatia ({neg.currentAgentPct}%)
              </div>
              <div className="text-xs font-black text-emerald-400 tabular-nums">
                +{formatMoney(agentMonthly)}/m
              </div>
            </div>
          </div>

          {/* Patience Bar */}
          <div>
            <div className="flex justify-between text-[10px] font-bold mb-1">
              <span className="text-slate-400">Disposição da {neg.brandName}</span>
              <span
                className={
                  neg.patience >= 65
                    ? 'text-emerald-400'
                    : neg.patience >= 35
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }
              >
                {neg.patience}%
              </span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${patienceColor}`}
                style={{ width: `${neg.patience}%` }}
              />
            </div>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[160px] max-h-[300px] bg-[#090f18]">
          {neg.messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${
                m.sender === 'agent'
                  ? 'justify-end'
                  : m.sender === 'system'
                    ? 'justify-center'
                    : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                  m.sender === 'agent'
                    ? 'bg-emerald-600/25 border border-emerald-500/40 text-emerald-100 rounded-br-sm'
                    : m.sender === 'system'
                      ? 'bg-amber-500/15 border border-amber-500/35 text-amber-200 text-center font-bold text-[11px]'
                      : 'bg-slate-800/95 border border-slate-700/80 text-slate-200 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Footer Controls */}
        <div className="p-3.5 border-t border-slate-800 bg-[#0f1826] space-y-2.5 shrink-0">
          {neg.status === 'accepted' ? (
            <div className="text-center space-y-2.5 py-1">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <div className="text-base font-black text-white">Patrocínio Assinado!</div>
              <p className="text-xs text-slate-300 leading-relaxed">{neg.resultSummary}</p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
              >
                Concluir e Voltar
              </button>
            </div>
          ) : neg.status === 'rejected' ? (
            <div className="text-center space-y-2.5 py-1">
              <XCircle className="w-10 h-10 text-rose-400 mx-auto" />
              <div className="text-base font-black text-white">Proposta Retirada!</div>
              <p className="text-xs text-slate-400">
                A {neg.brandName} encerrou a reunião comercial. Tente outra marca ou melhore a abordagem.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
              >
                Fechar Sala
              </button>
            </div>
          ) : (
            <>
              {/* Quick Suggestion Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {quickReplies.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => onSendMessage(q.msg)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-200 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* Free Text Chat Form */}
              <form onSubmit={handleSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Converse com a empresa (ex: quero 200 mil e 20%)..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={!text.trim()}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Accept Current Deal Button */}
              <button
                type="button"
                onClick={onAcceptDeal}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Handshake className="w-4 h-4" />
                Assinar Agora ({formatMoney(neg.currentMonthlyValue)}/mês • {formatSponsorDuration(neg.currentDurationWeeks).split(' (')[0]} • {neg.currentAgentPct}%)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
