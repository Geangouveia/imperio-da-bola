import React, { useState } from 'react';
import { Cloud, CloudRain, Flag, Flame, Gauge, Shield, Sun, Trophy, Wrench } from 'lucide-react';
import { F1LiveRaceState, GameState } from '../engine/types';
import { formatMoney } from '../engine/format';

interface F1RaceModalProps {
  state: GameState;
  onConfirmSetup: (
    tyres: F1LiveRaceState['tyres'],
    engineMode: F1LiveRaceState['engineMode']
  ) => void;
  onChooseDecision: (choiceId: string) => void;
  onClose: () => void;
}

export const F1RaceModal: React.FC<F1RaceModalProps> = ({
  state,
  onConfirmSetup,
  onChooseDecision,
  onClose,
}) => {
  const race = state.activeF1Race;
  const [tyres, setTyres] = useState<F1LiveRaceState['tyres']>(
    race?.weather === 'chuva' ? 'intermediario' : 'medio'
  );
  const [engineMode, setEngineMode] = useState<F1LiveRaceState['engineMode']>('equilibrado');

  if (!race) return null;

  const weatherBadge =
    race.weather === 'sol'
      ? { icon: <Sun className="w-3.5 h-3.5 text-amber-400" />, label: 'Sol Forte' }
      : race.weather === 'nublado'
        ? { icon: <Cloud className="w-3.5 h-3.5 text-slate-300" />, label: 'Nublado' }
        : { icon: <CloudRain className="w-3.5 h-3.5 text-sky-400" />, label: 'Chuva!' };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in">
      <div className="w-full max-w-[420px] bg-[#0e1522] border-2 border-red-500/50 rounded-2xl overflow-hidden shadow-2xl animate-slide-up max-h-[90dvh] flex flex-col">
        {/* Top Broadcast Bar */}
        <div className="bg-gradient-to-r from-red-950/90 via-[#151c2c] to-slate-900 px-4 py-3 border-b border-red-500/30">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-red-400 flex items-center gap-1">
                <Flag className="w-3 h-3" /> Transmissão Ao Vivo • F1
              </div>
              <h3 className="text-base font-black text-white leading-tight">
                {race.gpName} • {race.circuitCountry}
              </h3>
              <div className="text-[11px] text-slate-300 font-semibold">
                {race.carName}
                {race.betStake > 0 && ` • Aposta ${formatMoney(race.betStake)}`}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900/90 border border-slate-700 text-[10px] font-bold text-white">
                {weatherBadge.icon}
                {weatherBadge.label}
              </div>
              <div className="text-xs font-black text-amber-300 mt-1 tabular-nums">
                Volta {race.lap}/{race.totalLaps}
              </div>
            </div>
          </div>

          {race.stage !== 'setup' && (
            <div className="grid grid-cols-3 gap-2 mt-2.5 text-center">
              <div className="bg-slate-950/75 border border-slate-800 rounded-xl py-1.5">
                <div className="text-[9px] text-slate-400 uppercase font-bold">Posição</div>
                <div
                  className={`text-lg font-black tabular-nums ${
                    race.dnf
                      ? 'text-rose-400'
                      : race.position === 1
                        ? 'text-amber-300'
                        : race.position <= 3
                          ? 'text-emerald-400'
                          : 'text-white'
                  }`}
                >
                  {race.dnf ? 'DNF' : `P${race.position}`}
                </div>
              </div>
              <div className="bg-slate-950/75 border border-slate-800 rounded-xl py-1.5">
                <div className="text-[9px] text-slate-400 uppercase font-bold">Borracha</div>
                <div className="text-sm font-black text-sky-300 tabular-nums mt-0.5">
                  {Math.max(0, 100 - race.tyreWear)}%
                </div>
              </div>
              <div className="bg-slate-950/75 border border-slate-800 rounded-xl py-1.5">
                <div className="text-[9px] text-slate-400 uppercase font-bold">Motor</div>
                <div
                  className={`text-sm font-black tabular-nums mt-0.5 ${
                    race.carHealth < 55 ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {race.carHealth}%
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Race Body */}
        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          {/* Telemetry Log */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 space-y-1.5 max-h-36 overflow-y-auto">
            <div className="text-[9px] uppercase font-black tracking-wider text-slate-400 flex items-center gap-1">
              <Gauge className="w-3 h-3 text-red-400" /> Rádio & Telemetria da Pista
            </div>
            {race.telemetryLog.map((line, i) => (
              <div key={i} className="text-[11px] text-slate-200 leading-snug">
                {line}
              </div>
            ))}
          </div>

          {/* STAGE 1: SETUP */}
          {race.stage === 'setup' && (
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-black text-white mb-1.5">
                  1. Escolha os Pneus de Largada
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'macio', label: '🔴 Macios', sub: 'Largada foguete, gasta rápido' },
                      { id: 'medio', label: '🟡 Médios', sub: 'Equilíbrio ritmo & durabilidade' },
                      { id: 'duro', label: '⚪ Duros', sub: 'Dura muito, ritmo constante' },
                      { id: 'intermediario', label: '🟢 Intermediários', sub: 'Obrigatório na chuva!' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTyres(opt.id)}
                      className={`p-2 rounded-xl border text-left cursor-pointer transition ${
                        tyres === opt.id
                          ? 'bg-red-500/20 border-red-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-black">{opt.label}</div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-black text-white mb-1.5">
                  2. Modo do Motor na Largada
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'economizar', label: 'Poupar', icon: <Shield className="w-3.5 h-3.5 text-sky-400" /> },
                      { id: 'equilibrado', label: 'Padrão', icon: <Wrench className="w-3.5 h-3.5 text-amber-400" /> },
                      { id: 'ataque', label: 'Ataque', icon: <Flame className="w-3.5 h-3.5 text-rose-400" /> },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setEngineMode(m.id)}
                      className={`py-2 px-2 rounded-xl border text-xs font-black flex flex-col items-center gap-1 cursor-pointer ${
                        engineMode === m.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300'
                      }`}
                    >
                      {m.icon}
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onConfirmSetup(tyres, engineMode)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-black uppercase tracking-wide shadow-lg cursor-pointer"
              >
                🚦 Apagar as Luzes e Largar no GP!
              </button>
            </div>
          )}

          {/* STAGE 2 & 3: LIVE PIT WALL DECISIONS */}
          {(race.stage === 'lap_mid' || race.stage === 'lap_final') && (
            <div className="space-y-2.5">
              <div className="bg-amber-500/12 border border-amber-500/40 rounded-xl p-3">
                <div className="text-xs font-black text-amber-300">{race.promptTitle}</div>
                <p className="text-[11px] text-slate-200 leading-relaxed mt-1">{race.promptText}</p>
              </div>
              <div className="space-y-2">
                {(race.choices ?? []).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onChooseDecision(ch.id)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      ch.tone === 'aggressive'
                        ? 'bg-rose-500/12 hover:bg-rose-500/22 border-rose-500/45'
                        : ch.tone === 'bold'
                          ? 'bg-amber-500/12 hover:bg-amber-500/22 border-amber-500/45'
                          : 'bg-emerald-500/12 hover:bg-emerald-500/22 border-emerald-500/45'
                    }`}
                  >
                    <div className="text-xs font-black text-white">{ch.label}</div>
                    <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">{ch.hint}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STAGE 4: CHECKERED FLAG SUMMARY */}
          {race.stage === 'finished' && (
            <div className="space-y-3">
              <div
                className={`rounded-xl p-3.5 border text-center space-y-1.5 ${
                  !race.dnf && (race.finalPosition ?? 12) <= 3
                    ? 'bg-amber-500/15 border-amber-400/50'
                    : race.dnf
                      ? 'bg-rose-500/15 border-rose-500/45'
                      : 'bg-slate-900 border-slate-700'
                }`}
              >
                <div className="flex justify-center">
                  <Trophy
                    className={`w-7 h-7 ${
                      !race.dnf && (race.finalPosition ?? 12) === 1
                        ? 'text-amber-300'
                        : !race.dnf && (race.finalPosition ?? 12) <= 3
                          ? 'text-emerald-400'
                          : 'text-slate-400'
                    }`}
                  />
                </div>
                <div className="text-base font-black text-white">
                  {race.dnf
                    ? 'Abandono (DNF)'
                    : `Bandeirada Final: P${race.finalPosition}!`}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{race.summary}</p>
                <div className="grid grid-cols-3 gap-1.5 pt-2 text-[11px]">
                  <div className="bg-slate-950/70 rounded-lg p-1.5">
                    <div className="text-[9px] text-slate-400">Pontos F1</div>
                    <div className="font-black text-amber-300">+{race.pointsEarned ?? 0}</div>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg p-1.5">
                    <div className="text-[9px] text-slate-400">Premiação</div>
                    <div className="font-black text-emerald-300">
                      {formatMoney(race.prizeWon ?? 0)}
                    </div>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg p-1.5">
                    <div className="text-[9px] text-slate-400">Aposta</div>
                    <div className="font-black text-sky-300">
                      {formatMoney(race.betWon ?? 0)}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
              >
                Voltar à Garagem
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
