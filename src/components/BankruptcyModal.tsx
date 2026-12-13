import React from 'react';
import { AlertOctagon, RotateCcw, Skull, Trophy } from 'lucide-react';
import { GameState } from '../engine/types';
import { formatMoney } from '../engine/format';

interface BankruptcyModalProps {
  state: GameState;
  onCreateNewSave: () => void;
}

export const BankruptcyModal: React.FC<BankruptcyModalProps> = ({
  state,
  onCreateNewSave,
}) => {
  if (!state.bankrupt) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-[420px] bg-[#12161f] border-2 border-rose-600/60 rounded-2xl p-6 shadow-2xl space-y-4 animate-slide-up">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <AlertOctagon className="w-7 h-7" />
          </div>
          <div className="text-[11px] font-black uppercase tracking-widest text-rose-400">
            Fim de Carreira • Sentença Judicial
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            Falência Decretada
          </h2>
        </div>

        <div className="bg-rose-950/35 border border-rose-600/35 rounded-xl p-3.5 text-xs text-rose-100 leading-relaxed">
          {state.bankruptReason ||
            `As dívidas acumuladas liquidaram o caixa e todo o patrimônio da ${state.agent.agencyName}. A Justiça encerrou as atividades da empresa.`}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] uppercase font-bold text-slate-400">Empresário</div>
            <div className="font-extrabold text-white mt-0.5 truncate">{state.agent.name}</div>
            <div className="text-[11px] text-slate-400">
              {state.agent.age} anos • Geração {state.agent.generation}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] uppercase font-bold text-slate-400">Saldo Final</div>
            <div className="font-black text-rose-400 tabular-nums mt-0.5">
              {formatMoney(state.agent.cash)}
            </div>
            <div className="text-[11px] text-slate-400">Temp. {state.season}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] uppercase font-bold text-slate-400">Negócios Fechados</div>
            <div className="font-black text-white tabular-nums mt-0.5">
              {state.agent.dealsClosed}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" />
              Títulos
            </div>
            <div className="font-black text-amber-300 tabular-nums mt-0.5">
              {state.agent.trophiesAsOwner}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-slate-900/70 rounded-xl px-3 py-2 border border-slate-800">
          <Skull className="w-4 h-4 text-rose-400 shrink-0" />
          <span>Este save foi encerrado por insolvência. Inicie um novo save para recomeçar sua história.</span>
        </div>

        <button
          onClick={onCreateNewSave}
          className="w-full py-3.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Criar Novo Save
        </button>
      </div>
    </div>
  );
};

