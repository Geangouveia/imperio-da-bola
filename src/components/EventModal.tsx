import React from 'react';
import {
  Crown,
  Flame,
  Heart,
  Megaphone,
  MessageSquare,
  Plane,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney } from '../engine/format';

interface EventModalProps {
  state: GameState;
  onChoose: (choiceId: string) => void;
  onDismiss: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  state,
  onChoose,
  onDismiss,
}) => {
  const evt = state.activeEvent;
  if (!evt) return null;

  const categoryStyles: Record<
    typeof evt.category,
    { label: string; color: string; icon: React.ReactNode }
  > = {
    imprensa: {
      label: 'Imprensa & Mídia',
      color: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
      icon: <Megaphone className="w-3.5 h-3.5" />,
    },
    atleta: {
      label: 'Bastidores do Atleta',
      color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      icon: <UserCheck className="w-3.5 h-3.5" />,
    },
    clube: {
      label: 'Política de Clubes',
      color: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35',
      icon: <MessageSquare className="w-3.5 h-3.5" />,
    },
    patrocinio: {
      label: 'Negócio & Patrocínio',
      color: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      icon: <Sparkles className="w-3.5 h-3.5" />,
    },
    agencia: {
      label: 'Oportunidade da Agência',
      color: 'bg-teal-500/15 text-teal-300 border-teal-500/35',
      icon: <Flame className="w-3.5 h-3.5" />,
    },
    presidente: {
      label: 'Decisão de Presidente',
      color: 'bg-amber-500/20 text-amber-300 border-amber-400/45',
      icon: <Crown className="w-3.5 h-3.5" />,
    },
    vida: {
      label: 'Vida Pessoal & Drama',
      color: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      icon: <Heart className="w-3.5 h-3.5" />,
    },
    europa: {
      label: 'Mercado Europeu',
      color: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/45',
      icon: <Plane className="w-3.5 h-3.5" />,
    },
  };

  const meta = categoryStyles[evt.category];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-[430px] bg-[#0e1724] border border-slate-700/80 rounded-3xl overflow-hidden shadow-2xl shadow-black/75 animate-slide-up">
        {/* Top Banner */}
        <div className="p-5 pb-4 bg-gradient-to-b from-[#16253a] to-[#0e1724] border-b border-slate-800/80">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${meta.color}`}
            >
              {meta.icon}
              {meta.label}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
              Semana {state.week}
            </span>
          </div>

          <h2 className="text-xl font-black text-white leading-tight">{evt.title}</h2>

          <div className="mt-2.5 flex items-center gap-2 text-xs">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-black text-emerald-400 shrink-0">
              {evt.speaker.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-200 truncate">{evt.speaker}</div>
              <div className="text-[11px] text-slate-400 truncate">{evt.speakerRole}</div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {!evt.resolved ? (
            <>
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 text-sm text-slate-200 leading-relaxed">
                {evt.description}
              </div>

              <div className="space-y-2.5">
                {evt.choices.map((ch) => {
                  const cannotAfford = Boolean(ch.cost && ch.cost > state.agent.cash);
                  return (
                    <button
                      key={ch.id}
                      disabled={cannotAfford}
                      onClick={() => onChoose(ch.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition active:scale-[0.99] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        ch.tone === 'money'
                          ? 'bg-amber-500/10 hover:bg-amber-500/18 border-amber-500/35'
                          : ch.tone === 'aggressive'
                            ? 'bg-rose-500/10 hover:bg-rose-500/18 border-rose-500/30'
                            : ch.tone === 'bold'
                              ? 'bg-sky-500/10 hover:bg-sky-500/18 border-sky-500/30'
                              : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-white">
                          {ch.label}
                        </span>
                        {ch.cost && (
                          <span
                            className={`text-[11px] font-black px-2 py-0.5 rounded-lg shrink-0 tabular-nums ${
                              cannotAfford
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-400/20 text-amber-300'
                            }`}
                          >
                            {formatMoney(ch.cost)}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">{ch.hint}</div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="text-center">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Desfecho da Decisão
                </div>
                <h3 className="text-lg font-black text-white mt-1">
                  {evt.resolved.outcomeTitle}
                </h3>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 text-sm text-slate-200 leading-relaxed">
                {evt.resolved.outcomeText}
              </div>

              {evt.resolved.tags.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {evt.resolved.tags.map((tag, i) => (
                    <span
                      key={i}
                      className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                        tag.positive
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                      }`}
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              )}

              <button
                onClick={onDismiss}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-slate-950 font-black text-sm cursor-pointer transition"
              >
                Continuar Carreira
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

