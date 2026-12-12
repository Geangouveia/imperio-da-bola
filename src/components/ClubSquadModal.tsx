import React from 'react';
import { ShieldAlert, Swords, UserPlus, X } from 'lucide-react';
import { GameState, OFFICE_CONFIG } from '../engine/types';
import {
  findAnyClub,
  formatMoney,
  getDivisionLetter,
  getOvrBadgeStyle,
  getPositionStyle,
  isNegotiationBlocked,
} from '../engine/format';
import { getNegotiationBlockKey } from '../engine/negotiation';
import { ClubBadge } from './ClubBadge';

interface ClubSquadModalProps {
  state: GameState;
  clubId: string;
  onClose: () => void;
  onAttemptSignPlayer: (playerId: string) => void;
}

export const ClubSquadModal: React.FC<ClubSquadModalProps> = ({
  state,
  clubId,
  onClose,
  onAttemptSignPlayer,
}) => {
  const club = findAnyClub(state, clubId);
  if (!club) return null;

  const squad = state.players
    .filter((p) => p.clubId === clubId && !p.retired)
    .sort((a, b) => b.ovr - a.ovr);

  const rivalMap = new Map(state.rivalAgencies.map((r) => [r.id, r]));
  const clientCount = state.players.filter((p) => p.isClient).length;
  const maxClients = OFFICE_CONFIG[state.agent.officeLevel]?.maxClients ?? 4;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[460px] max-h-[90dvh] bg-[#0d1520] border border-slate-800 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-[#111b2a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ClubBadge club={club} size="md" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Elenco Completo •{' '}
                {'division' in club
                  ? `Brasileirão Série ${getDivisionLetter(club.division)}`
                  : `${club.country} (Europa)`}
              </div>
              <h2 className="text-base font-black text-white truncate">{club.name}</h2>
              <div className="text-[11px] text-slate-400">
                {squad.length} jogadores • Vagas na sua agência: {clientCount}/{maxClients}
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

        {/* Info strip */}
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-200 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            Aliciar jogadores de <strong>agências rivais</strong> custa mais luvas e gera desconforto/rivalidade nos bastidores!
          </span>
        </div>

        {/* Squad list */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
          {squad.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Apenas os grandes craques de destaque deste clube europeu estão mapeados no mercado.
            </div>
          ) : (
            squad.map((p) => {
              const rival = p.rivalAgencyId ? rivalMap.get(p.rivalAgencyId) : null;
              const blocked = isNegotiationBlocked(
                state,
                getNegotiationBlockKey('sign_client', p.id, null)
              );

              return (
                <div
                  key={p.id}
                  className={`bg-[#101927] border rounded-2xl p-3 flex items-center gap-3 ${
                    p.isClient
                      ? 'border-emerald-500/45'
                      : rival
                        ? 'border-slate-800'
                        : 'border-sky-500/25'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 tabular-nums ${getOvrBadgeStyle(
                      p.ovr
                    )}`}
                  >
                    {p.ovr}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${getPositionStyle(
                          p.position
                        )}`}
                      >
                        {p.position}
                      </span>
                      <span className="text-xs font-extrabold text-white truncate">
                        {p.name}
                      </span>
                      {p.isRealPlayer && (
                        <span className="text-[9px] font-black px-1 rounded bg-amber-400/20 text-amber-300">
                          REAL
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                      {p.age}a • Val. <strong className="text-amber-300">{formatMoney(p.marketValue)}</strong>
                      {(p.nationalTeamCaps ?? 0) > 0 && (
                        <span className="text-emerald-300"> • 🇧🇷 {p.nationalTeamCaps}J</span>
                      )}
                    </div>

                    <div className="mt-1">
                      {p.isClient ? (
                        <span className="text-[10px] font-black text-emerald-400">
                          ★ Seu Agenciado ({state.agent.agencyName})
                        </span>
                      ) : rival ? (
                        <span className="text-[10px] font-bold text-rose-300">
                          ⚔️ Agência: {rival.name} (Riv. {rival.rivalry}%)
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-sky-300">
                          ✓ Sem empresário (Livre para agenciar)
                        </span>
                      )}
                    </div>
                  </div>

                  {!p.isClient && !state.agent.agencyResigned && (
                    <button
                      disabled={blocked}
                      onClick={() => {
                        onClose();
                        onAttemptSignPlayer(p.id);
                      }}
                      className={`px-2.5 py-2 rounded-xl text-[10px] font-black flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        blocked
                          ? 'bg-slate-800 text-slate-500'
                          : rival
                            ? 'bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/40 text-rose-200'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      }`}
                    >
                      {blocked ? (
                        'Cancelada'
                      ) : rival ? (
                        <>
                          <Swords className="w-3 h-3" />
                          Aliciar
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3 h-3" />
                          Agenciar
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
