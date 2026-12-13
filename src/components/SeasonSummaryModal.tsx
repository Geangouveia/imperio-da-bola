import React from 'react';
import { ArrowDown, ArrowUp, Crown, Sparkles, Trophy } from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney } from '../engine/format';
import { ClubBadge } from './ClubBadge';

interface SeasonSummaryModalProps {
  state: GameState;
  onStartNextSeason: () => void;
}

export const SeasonSummaryModal: React.FC<SeasonSummaryModalProps> = ({
  state,
  onStartNextSeason,
}) => {
  const sum = state.seasonSummary;
  if (!sum) return null;

  const clubMap = new Map(state.clubs.map((c) => [c.id, c]));
  const champA = clubMap.get(sum.serieAChampionId);
  const champB = clubMap.get(sum.serieBChampionId);
  const champCopa = sum.copaChampionId ? clubMap.get(sum.copaChampionId) : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-[440px] max-h-[92dvh] bg-[#0e1724] border border-amber-500/35 rounded-3xl overflow-hidden flex flex-col shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="p-5 bg-gradient-to-br from-amber-500/20 via-[#152236] to-[#0e1724] border-b border-slate-800 text-center">
          <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-1.5" />
          <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
            Premiações Oficiais
          </div>
          <h2 className="text-2xl font-black text-white mt-0.5">
            Fim da Temporada {sum.season}
          </h2>
        </div>

        {/* Scrollable summary */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Champions */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-amber-300 mb-1.5">
                Campeão Série A
              </div>
              <div className="flex justify-center mb-1.5">
                <ClubBadge club={champA} size="md" />
              </div>
              <div className="text-xs font-extrabold text-white truncate">
                {champA?.name}
              </div>
            </div>

            <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-emerald-300 mb-1.5">
                Campeão Série B
              </div>
              <div className="flex justify-center mb-1.5">
                <ClubBadge club={champB} size="md" />
              </div>
              <div className="text-xs font-extrabold text-white truncate">
                {champB?.name}
              </div>
            </div>
          </div>

          {champCopa && (
            <div className="bg-sky-500/10 border border-sky-500/35 rounded-2xl p-3 flex items-center justify-center gap-3">
              <ClubBadge club={champCopa} size="sm" />
              <div>
                <div className="text-[10px] font-black uppercase text-sky-300">
                  🏆 Campeão da Copa do Brasil
                </div>
                <div className="text-sm font-black text-white">{champCopa.name}</div>
              </div>
            </div>
          )}

          {/* Owned Club Summary */}
          {sum.ownedClubSummary && (
            <div className="bg-amber-500/10 border border-amber-500/35 rounded-2xl p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-300 uppercase">
                <Crown className="w-4 h-4" />
                Seu Clube: {sum.ownedClubSummary.clubName}
              </div>
              <div className="text-sm font-extrabold text-white mt-1">
                {sum.ownedClubSummary.position}º na Série{' '}
                {sum.ownedClubSummary.division === 1 ? 'A' : 'B'} —{' '}
                {sum.ownedClubSummary.status}
              </div>
              {sum.ownedClubSummary.dividend > 0 && (
                <div className="text-xs font-bold text-emerald-400 mt-1">
                  Premiação / Dividendos creditados: +{formatMoney(sum.ownedClubSummary.dividend)}
                </div>
              )}
            </div>
          )}

          {/* World Best Player & Global Awards */}
          {sum.worldBestPlayer && (
            <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 via-yellow-500/10 to-slate-900 border border-amber-400/50 p-3.5 text-center space-y-1">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                🌍 Melhor Jogador do Mundo (Bola de Ouro FIFA)
              </div>
              <div className="text-lg font-black text-white">
                {sum.worldBestPlayer.name} {sum.worldBestPlayer.isClient ? '★ (SEU ATLETA!)' : ''}
              </div>
              <div className="text-xs text-amber-200">
                {sum.worldBestPlayer.clubName} • OVR {sum.worldBestPlayer.ovr} • Valor de mercado +45%!
              </div>
            </div>
          )}

          {/* Individual Awards */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">🏆 Craque do Brasileirão:</span>
              <span className="font-bold text-amber-300">
                {sum.mvpA.name} (★{sum.mvpA.avgRating})
              </span>
            </div>
            {sum.bestYoungPlayer && (
              <div className="flex justify-between">
                <span className="text-slate-400">🌟 Revelação Sub-21 (+30%):</span>
                <span className="font-bold text-emerald-300">
                  {sum.bestYoungPlayer.name} ({sum.bestYoungPlayer.age}a)
                </span>
              </div>
            )}
            {sum.bestGoalkeeper && (
              <div className="flex justify-between">
                <span className="text-slate-400">🧤 Luva de Ouro (+22%):</span>
                <span className="font-bold text-sky-300">
                  {sum.bestGoalkeeper.name}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">⚽ Artilheiro Série A:</span>
              <span className="font-bold text-white">
                {sum.topScorerA.name} ({sum.topScorerA.goals}G)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">⚽ Artilheiro Série B:</span>
              <span className="font-bold text-white">
                {sum.topScorerB.name} ({sum.topScorerB.goals}G)
              </span>
            </div>
            {sum.premierChampion && (
              <div className="pt-1.5 mt-1.5 border-t border-slate-800 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">🏴󠁧󠁢󠁥󠁮󠁧󠁿 Premier League:</span>
                  <span className="font-bold text-indigo-300">{sum.premierChampion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">🇪🇸 La Liga:</span>
                  <span className="font-bold text-indigo-300">{sum.laLigaChampion}</span>
                </div>
                {sum.bundesligaChampion && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">🇩🇪 Bundesliga (Alemanha):</span>
                    <span className="font-bold text-indigo-300">{sum.bundesligaChampion}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">🇮🇹 Campeonato Italiano:</span>
                  <span className="font-bold text-indigo-300">{sum.serieAItaliaChampion}</span>
                </div>
                {sum.saudiChampion && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">🇸🇦 Saudi Pro League:</span>
                    <span className="font-bold text-amber-300">{sum.saudiChampion}</span>
                  </div>
                )}
                {sum.mlsChampion && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">🇺🇸 MLS (EUA):</span>
                    <span className="font-bold text-pink-300">{sum.mlsChampion}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Promotion / Relegation */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-2.5">
              <div className="text-[10px] font-bold uppercase text-emerald-300 flex items-center gap-1 mb-1">
                <ArrowUp className="w-3 h-3" /> Subiram (Série A)
              </div>
              {sum.promotedIds.map((id) => (
                <div key={id} className="text-slate-200 font-semibold truncate">
                  • {clubMap.get(id)?.name}
                </div>
              ))}
            </div>
            <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-2.5">
              <div className="text-[10px] font-bold uppercase text-rose-300 flex items-center gap-1 mb-1">
                <ArrowDown className="w-3 h-3" /> Caíram (Série B)
              </div>
              {sum.relegatedIds.map((id) => (
                <div key={id} className="text-slate-200 font-semibold truncate">
                  • {clubMap.get(id)?.name}
                </div>
              ))}
            </div>
          </div>

          {/* Client Highlights */}
          {sum.clientHighlights.length > 0 && (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3">
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-2">
                Evolução dos Seus Atletas
              </div>
              <div className="space-y-1.5">
                {sum.clientHighlights.map((ch, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-200 truncate">
                      {ch.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-slate-400">{ch.goals}G</span>
                      <span
                        className={`font-black ${
                          ch.ovrDelta > 0
                            ? 'text-emerald-400'
                            : ch.ovrDelta < 0
                              ? 'text-rose-400'
                              : 'text-slate-300'
                        }`}
                      >
                        OVR {ch.newOvr}{' '}
                        {ch.ovrDelta !== 0
                          ? `(${ch.ovrDelta > 0 ? '+' : ''}${ch.ovrDelta})`
                          : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CTA */}
        <div className="p-4 border-t border-slate-800 bg-[#0d1520]">
          <button
            onClick={onStartNextSeason}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-105 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Iniciar Temporada {sum.season + 1}
          </button>
        </div>
      </div>
    </div>
  );
};

