import React, { useState } from 'react';
import {
  Award,
  Building2,
  Eye,
  Handshake,
  Megaphone,
  Plus,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react';
import { AgentSkills, GameState, OFFICE_CONFIG } from '../engine/types';
import { formatMoney } from '../engine/format';

interface AgencyTabProps {
  state: GameState;
  onUpgradeOffice: () => void;
  onUpgradeSkill: (skill: keyof AgentSkills) => void;
  onResetGame: () => void;
}

export const AgencyTab: React.FC<AgencyTabProps> = ({
  state,
  onUpgradeOffice,
  onUpgradeSkill,
  onResetGame,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const { agent } = state;
  const office = OFFICE_CONFIG[agent.officeLevel];
  const nextOffice = OFFICE_CONFIG[agent.officeLevel + 1];
  const xpThreshold = agent.level * 120;
  const xpPct = Math.min(100, Math.round((agent.xp / xpThreshold) * 100));

  const skillMeta: {
    key: keyof AgentSkills;
    label: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'negotiation',
      label: 'Negociação',
      desc: 'Aumenta margem de lucro e paciência na mesa',
      icon: <Handshake className="w-4 h-4 text-emerald-400" />,
    },
    {
      key: 'scouting',
      label: 'Olheiro',
      desc: 'Nv.5+ revela potencial exato na primeira análise',
      icon: <Eye className="w-4 h-4 text-sky-400" />,
    },
    {
      key: 'influence',
      label: 'Influência',
      desc: 'Melhora patrocínios, blefes e ofertas de clubes',
      icon: <Megaphone className="w-4 h-4 text-amber-400" />,
    },
    {
      key: 'management',
      label: 'Gestão',
      desc: 'Reduz custos semanais do escritório (até -35%)',
      icon: <ShieldCheck className="w-4 h-4 text-purple-400" />,
    },
  ];

  const agencyLogs = state.financeLogs.filter((l) => l.scope === 'agency').slice(0, 12);

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Agent Identity Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#142336] to-[#0d1624] border border-slate-800 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              {agent.agencyName}
            </div>
            <h2 className="text-xl font-black text-white">{agent.name}</h2>
            <div className="text-xs text-slate-400 mt-0.5">
              Nível {agent.level} • Reputação{' '}
              <strong className="text-amber-300">{agent.reputation}/100</strong>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-right">
            <div className="text-[10px] font-bold text-amber-300 uppercase">Caixa</div>
            <div className="text-sm font-black text-white tabular-nums">
              {formatMoney(agent.cash)}
            </div>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-3">
          <div className="flex justify-between text-[10px] font-semibold text-slate-400 mb-1">
            <span>Experiência do Empresário</span>
            <span className="tabular-nums">
              {agent.xp} / {xpThreshold} XP
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-slate-800/80 text-center">
          <div>
            <div className="text-sm font-black text-white tabular-nums">
              {agent.dealsClosed}
            </div>
            <div className="text-[10px] text-slate-400">Negócios</div>
          </div>
          <div>
            <div className="text-sm font-black text-emerald-400 tabular-nums">
              {formatMoney(agent.totalCommissions)}
            </div>
            <div className="text-[10px] text-slate-400">Comissões</div>
          </div>
          <div>
            <div className="text-sm font-black text-amber-400 tabular-nums flex items-center justify-center gap-1">
              <Trophy className="w-3.5 h-3.5" />
              {agent.trophiesAsOwner}
            </div>
            <div className="text-[10px] text-slate-400">Títulos (Dono)</div>
          </div>
        </div>
      </div>

      {/* RPG Skills */}
      <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-sky-400" />
            Atributos RPG
          </h3>
          {agent.skillPoints > 0 && (
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/35 animate-pulse-soft">
              {agent.skillPoints} pt(s) disponível
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {skillMeta.map((s) => {
            const val = agent.skills[s.key];
            return (
              <div
                key={s.key}
                className="flex items-center justify-between gap-3 bg-slate-900/70 border border-slate-800/80 rounded-xl p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                    {s.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      {s.label}
                      <span className="text-[11px] font-black text-emerald-400 tabular-nums">
                        Nv.{val}/10
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-tight">
                      {s.desc}
                    </div>
                  </div>
                </div>
                <button
                  disabled={agent.skillPoints <= 0 || val >= 10}
                  onClick={() => onUpgradeSkill(s.key)}
                  className="w-8 h-8 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-black flex items-center justify-center shrink-0 transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Office Upgrade Card */}
      <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-emerald-400" />
            Estrutura da Agência (Nv.{agent.officeLevel}/5)
          </h3>
        </div>
        <div className="text-sm font-extrabold text-white">{office.name}</div>
        <div className="flex flex-wrap gap-2 mt-2 text-[11px] text-slate-300">
          <span className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
            Até <strong>{office.maxClients}</strong> atletas
          </span>
          <span className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
            <strong>{office.scoutsPerWeek}</strong> olheiros/sem
          </span>
          <span className="bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
            Custo: <strong>{formatMoney(office.weeklyCost)}/sem</strong>
          </span>
        </div>

        {nextOffice ? (
          <button
            disabled={agent.cash < office.upgradeCost}
            onClick={onUpgradeOffice}
            className="w-full mt-3 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs flex items-center justify-between transition cursor-pointer disabled:cursor-not-allowed"
          >
            <span>Evoluir para {nextOffice.name}</span>
            <span className="tabular-nums font-black">{formatMoney(office.upgradeCost)}</span>
          </button>
        ) : (
          <div className="mt-3 text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-2.5 text-center">
            Nível máximo alcançado! Sua agência é referência mundial.
          </div>
        )}
      </div>

      {/* Career Milestones */}
      {agent.milestones.length > 0 && (
        <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            Histórico da Carreira
          </h3>
          <div className="space-y-2">
            {agent.milestones.slice(0, 6).map((m, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs">
                <span className="text-[10px] font-bold text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                  {m.season}•S{m.week}
                </span>
                <span className="text-slate-300 leading-snug">{m.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Finance Statement */}
      <div className="bg-[#101927] border border-slate-800/90 rounded-2xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5 flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-emerald-400" />
          Extrato da Agência
        </h3>
        <div className="space-y-1.5">
          {agencyLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-800/60 last:border-0"
            >
              <div className="min-w-0">
                <div className="text-slate-200 truncate">{log.label}</div>
                <div className="text-[10px] text-slate-500">
                  T{log.season} • Semana {log.week}
                </div>
              </div>
              <div
                className={`font-bold tabular-nums shrink-0 ${
                  log.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {log.amount >= 0 ? '+' : ''}
                {formatMoney(log.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reset Career */}
      <div className="pt-2 flex justify-center">
        {confirmReset ? (
          <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 rounded-2xl px-4 py-2.5">
            <span className="text-xs text-rose-200 font-semibold">Apagar save atual?</span>
            <button
              onClick={onResetGame}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              Sim, reiniciar
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            className="text-xs text-slate-500 hover:text-rose-400 flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reiniciar Carreira
          </button>
        )}
      </div>
    </div>
  );
};

