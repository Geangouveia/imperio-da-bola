import React from 'react';
import { Award, CheckCircle2, Crown, Vote, XCircle } from 'lucide-react';
import { GameState } from '../engine/types';
import { findAnyClub } from '../engine/format';
import { getCampaignQuestion, getTierInterviewConfig } from '../engine/v5Systems';
import { ClubBadge } from './ClubBadge';

interface PresidencyCampaignModalProps {
  state: GameState;
  onAnswerInterview: (optionId: string) => void;
  onClose: () => void;
}

export const PresidencyCampaignModal: React.FC<PresidencyCampaignModalProps> = ({
  state,
  onAnswerInterview,
  onClose,
}) => {
  const camp = state.activeCampaign;
  if (!camp) return null;

  const club = findAnyClub(state, camp.clubId);
  const currentQ = getCampaignQuestion(camp);
  const totalQs = camp.totalQuestions ?? camp.questionIds?.length ?? 10;
  const tierCfg = getTierInterviewConfig(camp.tier ?? (camp.isEurope ? 'gigante_mundial' : 'serie_a'));
  const minPass = camp.minPassScore ?? tierCfg.minPassScore;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-[440px] max-h-[92dvh] bg-[#0e1724] border border-sky-500/40 rounded-3xl overflow-hidden flex flex-col shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-5 bg-gradient-to-br from-sky-500/20 via-[#152236] to-[#0e1724] border-b border-slate-800">
          <div className="flex items-center gap-3">
            <ClubBadge club={club} size="md" />
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" />
                {camp.stage === 'interview'
                  ? `${tierCfg.label} (${camp.questionIndex + 1}/${totalQs})`
                  : 'Apuração Oficial da Eleição'}
              </div>
              <h2 className="text-lg font-black text-white truncate">{camp.clubName}</h2>
              <div className="text-[11px] text-slate-400">
                Disputa contra: <strong className="text-slate-200">{camp.opponentName}</strong>
              </div>
            </div>
          </div>

          {/* CEO Approval Bar */}
          <div className="mt-3.5">
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-slate-300">
                Aprovação do Conselho (Mín. exigido: {minPass}/100)
              </span>
              <span className={`tabular-nums ${camp.ceoScore >= minPass ? 'text-emerald-300' : 'text-amber-300'}`}>
                {camp.ceoScore}/100
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden relative">
              <div
                className={`h-full transition-all duration-300 ${
                  camp.ceoScore >= minPass
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                    : 'bg-gradient-to-r from-sky-400 to-amber-400'
                }`}
                style={{ width: `${camp.ceoScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {camp.stage === 'interview' && currentQ ? (
            <>
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5">
                <div className="text-[10px] font-bold uppercase text-amber-300 mb-1">
                  {currentQ.asker}
                </div>
                <p className="text-sm text-slate-100 leading-relaxed font-medium">
                  {currentQ.question}
                </p>
              </div>

              <div className="space-y-2">
                {currentQ.options.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onAnswerInterview(opt.id)}
                    className="w-full text-left p-3.5 rounded-2xl bg-slate-800/80 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-400/50 text-xs font-bold text-white leading-snug transition active:scale-[0.99] cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {camp.feedbackLog.length > 0 && (
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Bastidores da Sabatina</div>
                  {camp.feedbackLog.slice(-2).map((line, i) => (
                    <div key={i} className="text-[11px] text-slate-300 leading-snug">
                      • {line}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4 text-center py-2">
              {camp.won ? (
                <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
              ) : (
                <XCircle className="w-14 h-14 text-rose-400 mx-auto" />
              )}

              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
                  <Vote className="w-4 h-4" />
                  Resultado Oficial das Urnas
                </div>
                <h3 className="text-xl font-black text-white mt-1">
                  {camp.won
                    ? `👑 ELEITO PRESIDENTE DO ${camp.clubName.toUpperCase()}!`
                    : `Derrota na Eleição do ${camp.clubName}`}
                </h3>
              </div>

              {/* Vote share bar */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <div className="flex justify-between text-xs font-black tabular-nums">
                  <span className="text-emerald-400">
                    {state.agent.name}: {camp.playerVotePct}%
                  </span>
                  <span className="text-rose-400">
                    {camp.opponentName}: {camp.opponentVotePct}%
                  </span>
                </div>
                <div className="h-3 bg-rose-500/70 rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{ width: `${camp.playerVotePct ?? 50}%` }}
                  />
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {camp.won
                  ? `Os CEOs e conselheiros aprovaram seu projeto! Você renunciou à sua antiga agência e assumiu oficialmente o comando do ${camp.clubName}. Lembre-se: se for mal, será demitido!`
                  : `Faltaram votos no conselho desta vez! O investimento da campanha foi perdido, mas você poderá concorrer novamente na próxima temporada com mais reputação e influência.`}
              </p>

              <button
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Award className="w-4 h-4" />
                {camp.won ? 'Assumir a Presidência!' : 'Voltar à Carreira'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

