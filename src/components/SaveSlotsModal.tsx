import React, { useState } from 'react';
import { HardDrive, Play, Plus, Save, Trash2, X } from 'lucide-react';
import { SaveSlotMeta } from '../engine/types';
import { SAVE_SLOT_IDS } from '../engine/storage';
import { formatMoney } from '../engine/format';

interface SaveSlotsModalProps {
  slots: (SaveSlotMeta | null)[];
  activeSlotId: string;
  inGame: boolean;
  onLoadSlot: (slotId: string) => void;
  onSaveToSlot?: (slotId: string) => void;
  onStartNewInSlot: (slotId: string, agentName: string, agencyName: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onBackToMenu?: () => void;
  onClose: () => void;
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  slots,
  activeSlotId,
  inGame,
  onLoadSlot,
  onSaveToSlot,
  onStartNewInSlot,
  onDeleteSlot,
  onBackToMenu,
  onClose,
}) => {
  const [creatingSlotId, setCreatingSlotId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [newAgentName, setNewAgentName] = useState('Gean Silva');
  const [newAgencyName, setNewAgencyName] = useState('Império Sports');

  const formatTime = (ts: number) => {
    try {
      const d = new Date(ts);
      return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-[450px] max-h-[90dvh] bg-[#0d1520] border border-sky-500/40 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        <div className="p-4 bg-[#111b2a] border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5" />
              Gerenciador de Saves (5 Slots Blindados)
            </div>
            <h2 className="text-base font-black text-white">Suas Carreiras Salvas</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Crie até <strong>5 carreiras independentes</strong>! Cada slot salva automaticamente em IndexedDB + LocalStorage sem apagar os outros saves.
          </p>

          {SAVE_SLOT_IDS.map((slotId, idx) => {
            const meta = slots[idx] ?? null;
            const isActive = inGame && activeSlotId === slotId;
            const isCreating = creatingSlotId === slotId;

            return (
              <div
                key={slotId}
                className={`rounded-2xl border p-3.5 space-y-2.5 ${
                  isActive
                    ? 'bg-emerald-500/10 border-emerald-400/50'
                    : meta
                      ? 'bg-[#101927] border-slate-800'
                      : 'bg-slate-900/50 border-slate-800/80 border-dashed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-slate-800 text-sky-300">
                      Slot {idx + 1}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950">
                        EM JOGO ✓
                      </span>
                    )}
                  </div>
                  {meta && (
                    <span className="text-[9px] text-slate-500">{formatTime(meta.savedAt)}</span>
                  )}
                </div>

                {meta ? (
                  <>
                    <div>
                      <div className="text-sm font-black text-white">
                        {meta.agentName}{' '}
                        <span className="text-xs font-bold text-slate-400">• {meta.agencyName}</span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                        Temp. <strong>{meta.season}</strong> (Sem {meta.week}) •{' '}
                        <strong className="text-amber-300">{meta.age} anos</strong> • Caixa{' '}
                        <strong className="text-emerald-400">{formatMoney(meta.cash)}</strong>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Rep {meta.reputation} • {meta.clientsCount} atleta(s)
                        {meta.ownedClubName ? ` • 👑 ${meta.ownedClubName}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onLoadSlot(slotId)}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Carregar
                        </button>
                      )}
                      {inGame && onSaveToSlot && (
                        <button
                          type="button"
                          onClick={() => onSaveToSlot(slotId)}
                          className="py-2 px-2.5 rounded-xl bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {isActive ? 'Salvar' : 'Salvar Aqui'}
                        </button>
                      )}
                      {confirmDeleteId === slotId ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSlot(slotId);
                              setConfirmDeleteId(null);
                            }}
                            className="py-2 px-2.5 rounded-xl bg-rose-600 text-white text-[10px] font-black cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="py-2 px-2 rounded-xl bg-slate-800 text-slate-300 text-[10px] cursor-pointer"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(slotId)}
                          className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-[11px] font-bold flex items-center cursor-pointer"
                          title="Excluir este slot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </>
                ) : isCreating ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={newAgentName}
                      onChange={(e) => setNewAgentName(e.target.value)}
                      placeholder="Nome do Empresário"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newAgencyName}
                      onChange={(e) => setNewAgencyName(e.target.value)}
                      placeholder="Nome da Agência"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onStartNewInSlot(slotId, newAgentName, newAgencyName);
                          setCreatingSlotId(null);
                        }}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                      >
                        Criar no Slot {idx + 1}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreatingSlotId(null)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 font-semibold">Slot vazio disponível</span>
                    <div className="flex gap-1.5">
                      {inGame && onSaveToSlot && (
                        <button
                          type="button"
                          onClick={() => onSaveToSlot(slotId)}
                          className="py-1.5 px-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 text-[10px] font-black cursor-pointer"
                        >
                          💾 Salvar Cópia
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCreatingSlotId(slotId)}
                        className="py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Nova Carreira
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {inGame && onBackToMenu && (
            <button
              type="button"
              onClick={onBackToMenu}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-extrabold cursor-pointer"
            >
              🏠 Ir para Tela Inicial (Menu de Carreiras)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
