import React, { useState } from 'react';
import { Heart, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { GameState } from '../engine/types';
import { CHILD_AMBITION_META } from '../engine/v13ChildSystems';

interface ChildChatModalProps {
  state: GameState;
  onSend: (text: string) => void;
  onClose: () => void;
}

const QUICK_FAMILY_PROMPTS = [
  {
    label: '💼 Modernizar a Empresa Juntos',
    text: 'Eu respeito o seu sonho! E se você modernizasse a empresa do seu jeito e liderássemos juntos no futuro?',
  },
  {
    label: '❤️ Apoiar Sonho Próprio',
    text: 'Eu te amo e tenho muito orgulho de você. Apoio totalmente o seu sonho e seu caminho próprio!',
  },
  {
    label: '🎓 Dar Conselho de Vida',
    text: 'Foque nos estudos, tenha calma e responsabilidade. Quero te ensinar tudo o que aprendi na vida.',
  },
  {
    label: '⚡ Pressionar p/ Assumir',
    text: 'Deixa dessa ideia, você tem que assumir a empresa que eu construí para você!',
  },
];

export const ChildChatModal: React.FC<ChildChatModalProps> = ({ state, onSend, onClose }) => {
  const session = state.activeChildChat;
  const [input, setInput] = useState('');

  if (!session) return null;
  const meta = CHILD_AMBITION_META[session.ambition];
  const isClosed = session.status !== 'active';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isClosed) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[440px] max-h-[90dvh] bg-[#0d1520] border border-pink-500/40 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-pink-500/15 via-[#18192b] to-[#0d1520] border-b border-slate-800 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-pink-300 flex items-center gap-1">
                <Heart className="w-3 h-3" />
                Conversa em Família • {session.childAge} anos
              </div>
              <h2 className="text-base font-black text-white truncate">{session.childName}</h2>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200">
                  {meta.emoji} {meta.label}
                </span>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                    session.wantsToInherit
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                  }`}
                >
                  {session.wantsToInherit ? '✅ Quer Assumir a Empresa' : '⚠️ Não Quer Assumir'}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3 text-[10px]">
            <div>
              <div className="flex justify-between font-bold mb-0.5">
                <span className="text-pink-300">Vínculo Afetivo</span>
                <span className="text-white tabular-nums">{session.bond}%</span>
              </div>
              <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div className="h-full bg-pink-500 transition-all" style={{ width: `${session.bond}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-bold mb-0.5">
                <span className="text-emerald-300">Abertura p/ Sucessão</span>
                <span className="text-white tabular-nums">{session.persuasionToInherit}%</span>
              </div>
              <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${session.persuasionToInherit}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {session.messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-3 text-xs leading-relaxed ${
                m.sender === 'system'
                  ? 'bg-slate-900/80 border border-slate-800 text-slate-400 text-[11px]'
                  : m.sender === 'parent'
                    ? 'bg-emerald-600/20 border border-emerald-500/35 text-emerald-100 ml-6'
                    : 'bg-slate-800/90 border border-slate-700 text-slate-100 mr-4'
              }`}
            >
              {m.sender === 'child' && (
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black text-pink-300">{session.childName}</span>
                  {m.emotion && <span className="text-[9px] text-slate-400">({m.emotion})</span>}
                </div>
              )}
              {m.sender === 'parent' && (
                <div className="text-[10px] font-black text-emerald-300 mb-1">Você</div>
              )}
              <div>{m.text}</div>
              {m.deltaNote && (
                <div className="mt-1.5 inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-950/80 text-amber-300 border border-slate-700/80">
                  {m.deltaNote}
                </div>
              )}
            </div>
          ))}

          {isClosed && session.outcomeSummary && (
            <div className="rounded-2xl p-3.5 bg-pink-500/15 border border-pink-400/40 text-xs text-pink-100 font-bold flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-pink-300 shrink-0 mt-0.5" />
              <span>{session.outcomeSummary}</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-3.5 border-t border-slate-800 bg-[#0b121c] space-y-2 shrink-0">
          {!isClosed ? (
            <>
              <div className="flex flex-wrap gap-1">
                {QUICK_FAMILY_PROMPTS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => onSend(q.text)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-pink-500/20 border border-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Converse livremente com ${session.childName}...`}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="px-3.5 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 disabled:opacity-40 text-white font-black text-xs flex items-center cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Fechar Conversa
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
