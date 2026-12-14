import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Handshake,
  Megaphone,
  Minus,
  Plus,
  Shield,
  X,
  XCircle,
} from 'lucide-react';
import { GameState, NegotiationTerms } from '../engine/types';
import { findAnyClub, formatMoney } from '../engine/format';
import { ClubBadge } from './ClubBadge';

interface NegotiationModalProps {
  state: GameState;
  onSubmitTerms: (terms: NegotiationTerms) => void;
  onUseTactic: (tactic: 'leak_rival' | 'sport_project' | 'ultimatum') => void;
  onClose: () => void;
}

export const NegotiationModal: React.FC<NegotiationModalProps> = ({
  state,
  onSubmitTerms,
  onUseTactic,
  onClose,
}) => {
  const neg = state.activeNegotiation;
  const [draft, setDraft] = useState<NegotiationTerms>(
    neg?.terms ?? {
      transferFee: 0,
      monthlyWage: 20_000,
      contractSeasons: 2,
      commissionPct: 10,
      signOnBonus: 20_000,
      releaseClause: 1_000_000,
    }
  );
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (neg) {
      setDraft(neg.terms);
    }
  }, [neg?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [neg?.messages.length]);

  if (!neg) return null;

  const player = state.players.find((p) => p.id === neg.playerId);
  const club = findAnyClub(state, neg.clubId);

  const patienceColor =
    neg.patience >= 65
      ? 'bg-emerald-500'
      : neg.patience >= 35
        ? 'bg-amber-400'
        : 'bg-rose-500';
  const patienceLabel =
    neg.patience >= 70
      ? 'Receptivo'
      : neg.patience >= 45
        ? 'Cauteloso'
        : neg.patience >= 20
          ? 'Irritado'
          : 'Por um fio!';

  const adjust = (
    key: keyof NegotiationTerms,
    delta: number,
    min: number,
    max: number
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: Math.max(min, Math.min(max, prev[key] + delta)),
    }));
  };

  const modeTitle =
    neg.mode === 'sign_client'
      ? 'Assinar Agenciamento'
      : neg.mode === 'transfer'
        ? 'Negociar Transferência'
        : neg.mode === 'renewal'
          ? 'Renovação de Contrato'
          : neg.mode === 'club_buy_player'
            ? 'Contratar para seu Clube'
            : 'Vender Atleta do Clube';

  const estAgentEarnings =
    neg.mode === 'transfer'
      ? Math.round(draft.transferFee * (draft.commissionPct / 100) + draft.signOnBonus * 0.25)
      : neg.mode === 'renewal'
        ? Math.round(
            draft.signOnBonus * (draft.commissionPct / 100) +
              draft.monthlyWage * 1.5 * (draft.commissionPct / 100)
          )
        : 0;

  const StepperRow = ({
    label,
    valueLabel,
    onDec,
    onInc,
    highlight,
  }: {
    label: string;
    valueLabel: string;
    onDec: () => void;
    onInc: () => void;
    highlight?: string;
  }) => (
    <div className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2">
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase text-slate-400">{label}</div>
        <div className={`text-sm font-black tabular-nums ${highlight ?? 'text-white'}`}>
          {valueLabel}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onDec}
          className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center active:scale-95 transition cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onInc}
          className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[460px] max-h-[94dvh] bg-[#0d1520] border border-slate-800 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-slate-800/90 bg-[#111b2a]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <ClubBadge club={club} size="md" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  {modeTitle} • {player?.name}
                </div>
                <div className="text-sm font-extrabold text-white truncate">
                  {neg.counterpartName}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {neg.counterpartRole}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Patience Bar */}
          <div className="mt-3">
            <div className="flex justify-between text-[11px] font-bold mb-1">
              <span className="text-slate-400">Paciência na Mesa</span>
              <span
                className={
                  neg.patience >= 65
                    ? 'text-emerald-400'
                    : neg.patience >= 35
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }
              >
                {patienceLabel} ({neg.patience}%)
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${patienceColor}`}
                style={{ width: `${neg.patience}%` }}
              />
            </div>
          </div>

          {/* V15: Player Opinion & Dream Club Banner right inside the Negotiation Table! */}
          {neg.playerOpinion && (
            <div
              className={`mt-2.5 p-2.5 rounded-xl border text-[11px] space-y-1 ${
                neg.playerOpinion.stance === 'dream'
                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-100'
                  : neg.playerOpinion.stance === 'eager'
                    ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-100'
                    : neg.playerOpinion.stance === 'reluctant'
                      ? 'bg-rose-500/12 border-rose-400/40 text-rose-100'
                      : 'bg-slate-900/90 border-slate-700 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  {neg.playerOpinion.stance === 'dream'
                    ? '🌟 CLUBE DOS SONHOS DO ATLETA! (Aceita salário menor!)'
                    : neg.playerOpinion.stance === 'eager'
                      ? '👍 Atleta Quer Ir!'
                      : neg.playerOpinion.stance === 'reluctant'
                        ? '😒 Atleta NÃO Quer Ir (Exige salário alto!)'
                        : '🗣️ Opinião do Atleta'}
                </span>
                {neg.playerOpinion.preferredClubNames.length > 0 && (
                  <span className="text-[9px] font-bold opacity-85">
                    💛 Preferidos: {neg.playerOpinion.preferredClubNames.join(', ')}
                  </span>
                )}
              </div>
              <p className="text-[11px] leading-snug italic opacity-95">
                {neg.playerOpinion.quote}
              </p>
            </div>
          )}
        </div>

        {/* Dialogue Chat History */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[140px] max-h-[240px] bg-[#090f18]">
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
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                  m.sender === 'agent'
                    ? 'bg-emerald-500/20 border border-emerald-500/35 text-emerald-100 rounded-br-sm'
                    : m.sender === 'system'
                      ? 'bg-amber-500/15 border border-amber-500/30 text-amber-200 text-center font-semibold'
                      : 'bg-slate-800/90 border border-slate-700/80 text-slate-200 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Bottom Controls OR Result Banner */}
        <div className="p-4 border-t border-slate-800/90 bg-[#0f1826] space-y-3 overflow-y-auto">
          {neg.status === 'accepted' ? (
            <div className="text-center space-y-3 py-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <div className="text-lg font-black text-white">Acordo Fechado!</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {neg.resultSummary}
              </p>
              <button
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer"
              >
                Assinar e Continuar
              </button>
            </div>
          ) : neg.status === 'rejected' ? (
            <div className="text-center space-y-3 py-2">
              <XCircle className="w-12 h-12 text-rose-400 mx-auto" />
              <div className="text-lg font-black text-white">Negociação Cancelada!</div>
              <p className="text-xs text-slate-400">
                A paciência acabou e o negócio foi <strong>cancelado em definitivo</strong> — esta oferta foi removida e não poderá ser refeita.
              </p>
              <button
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer"
              >
                Sair da Sala
              </button>
            </div>
          ) : (
            <>
              {/* RPG Tactics Bar */}
              {!neg.tacticUsed && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Jogada de Bastidores (1x por reunião)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUseTactic('leak_rival')}
                      className="py-2 px-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer"
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      Blefar Rival
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTactic('sport_project')}
                      className="py-2 px-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      +Paciência
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTactic('ultimatum')}
                      className="py-2 px-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      Ultimato
                    </button>
                  </div>
                </div>
              )}

              {/* Terms Editors */}
              <div className="space-y-2">
                {neg.mode === 'sign_client' && (
                  <>
                    <StepperRow
                      label="Luvas de Assinatura (você paga)"
                      valueLabel={formatMoney(draft.signOnBonus)}
                      highlight="text-amber-300"
                      onDec={() =>
                        adjust(
                          'signOnBonus',
                          draft.signOnBonus >= 3_000_000 ? -250_000 : draft.signOnBonus >= 500_000 ? -50_000 : -10_000,
                          0,
                          25_000_000
                        )
                      }
                      onInc={() =>
                        adjust(
                          'signOnBonus',
                          draft.signOnBonus >= 3_000_000 ? 250_000 : draft.signOnBonus >= 500_000 ? 50_000 : 10_000,
                          0,
                          25_000_000
                        )
                      }
                    />
                    <StepperRow
                      label="Sua Comissão de Empresário (Salários & Patrocínios)"
                      valueLabel={`${draft.commissionPct}%`}
                      highlight={draft.commissionPct > 20 ? 'text-amber-300' : 'text-emerald-400'}
                      onDec={() => adjust('commissionPct', -1, 5, 35)}
                      onInc={() => adjust('commissionPct', 1, 5, 35)}
                    />
                    {draft.commissionPct > 20 && (
                      <div className="text-[10px] font-bold text-amber-200 bg-amber-500/15 border border-amber-400/35 rounded-xl px-2.5 py-1.5">
                        ⚠️ Comissão acima de 20% ({draft.commissionPct}%): o atleta só aceita ceder essa fatia se você pagar luvas bem generosas!
                      </div>
                    )}
                  </>
                )}

                {(neg.mode === 'transfer' || neg.mode === 'club_sell_player') && (
                  <StepperRow
                    label="Valor da Transferência (Passe)"
                    valueLabel={formatMoney(draft.transferFee)}
                    highlight="text-amber-300"
                    onDec={() =>
                      adjust(
                        'transferFee',
                        draft.transferFee >= 3_000_000 ? -250_000 : -100_000,
                        0,
                        80_000_000
                      )
                    }
                    onInc={() =>
                      adjust(
                        'transferFee',
                        draft.transferFee >= 3_000_000 ? 250_000 : 100_000,
                        0,
                        80_000_000
                      )
                    }
                  />
                )}

                {neg.mode === 'club_buy_player' && player?.clubId && (
                  <StepperRow
                    label="Valor Pago pelo Clube (Passe)"
                    valueLabel={formatMoney(draft.transferFee)}
                    highlight="text-amber-300"
                    onDec={() =>
                      adjust(
                        'transferFee',
                        draft.transferFee >= 3_000_000 ? -200_000 : -100_000,
                        50_000,
                        60_000_000
                      )
                    }
                    onInc={() =>
                      adjust(
                        'transferFee',
                        draft.transferFee >= 3_000_000 ? 200_000 : 100_000,
                        50_000,
                        60_000_000
                      )
                    }
                  />
                )}

                {(neg.mode === 'transfer' ||
                  neg.mode === 'renewal' ||
                  neg.mode === 'club_buy_player') && (
                  <StepperRow
                    label="Salário Mensal do Atleta"
                    valueLabel={`${formatMoney(draft.monthlyWage)}/mês`}
                    highlight="text-sky-300"
                    onDec={() =>
                      adjust(
                        'monthlyWage',
                        draft.monthlyWage >= 100_000 ? -10_000 : -4_000,
                        8_000,
                        1_500_000
                      )
                    }
                    onInc={() =>
                      adjust(
                        'monthlyWage',
                        draft.monthlyWage >= 100_000 ? 10_000 : 4_000,
                        8_000,
                        1_500_000
                      )
                    }
                  />
                )}

                {(neg.mode === 'transfer' || neg.mode === 'renewal') && (
                  <div className="grid grid-cols-2 gap-2">
                    <StepperRow
                      label="Luvas"
                      valueLabel={formatMoney(draft.signOnBonus)}
                      onDec={() => adjust('signOnBonus', -15_000, 0, 5_000_000)}
                      onInc={() => adjust('signOnBonus', 15_000, 0, 5_000_000)}
                    />
                    <StepperRow
                      label="Comissão %"
                      valueLabel={`${draft.commissionPct}%`}
                      highlight="text-emerald-400"
                      onDec={() => adjust('commissionPct', -1, 5, 20)}
                      onInc={() => adjust('commissionPct', 1, 5, 20)}
                    />
                  </div>
                )}

                {neg.mode !== 'club_sell_player' && neg.mode !== 'sign_client' && (
                  <StepperRow
                    label="Duração do Contrato"
                    valueLabel={`${draft.contractSeasons} temporada(s)`}
                    onDec={() => adjust('contractSeasons', -1, 1, 4)}
                    onInc={() => adjust('contractSeasons', 1, 1, 4)}
                  />
                )}
              </div>

              {estAgentEarnings > 0 && (
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <span className="text-amber-200 font-semibold">
                    Comissão estimada se fechar:
                  </span>
                  <span className="font-black text-amber-300 tabular-nums">
                    +{formatMoney(estAgentEarnings)}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => onSubmitTerms(draft)}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition cursor-pointer"
              >
                <Handshake className="w-4 h-4" />
                Enviar Proposta na Mesa
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

