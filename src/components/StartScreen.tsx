import React, { useState } from 'react';
import { Briefcase, Crown, MessageSquare, Play, Sparkles, Trophy, Upload } from 'lucide-react';

interface StartScreenProps {
  hasSavedGame: boolean;
  onContinue: () => void;
  onStartNew: (agentName: string, agencyName: string) => void;
  onImportSaveText: (jsonText: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  hasSavedGame,
  onContinue,
  onStartNew,
  onImportSaveText,
}) => {
  const [agentName, setAgentName] = useState('Gean Silva');
  const [agencyName, setAgencyName] = useState('Império Sports');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNew(agentName, agencyName);
  };

  return (
    <div className="min-h-[100dvh] pitch-bg flex items-center justify-center p-4">
      <div className="w-full max-w-[440px] bg-[#0d1520]/95 border border-slate-800/90 rounded-3xl p-6 shadow-2xl shadow-black/70 animate-slide-up">
        {/* Hero */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-900 flex items-center justify-center shadow-lg shadow-emerald-500/25 border border-emerald-300/30">
            <Trophy className="w-8 h-8 text-slate-950 stroke-[2.4]" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold uppercase tracking-wider mb-2">
            <Sparkles className="w-3 h-3" />
            Empresário & Presidente FC
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Império da Bola
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
            Comece descobrindo promessas no futebol brasileiro, domine os bastidores e compre seu próprio clube.
          </p>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-2.5 text-center">
            <Briefcase className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <div className="text-[11px] font-bold text-slate-200">Agência</div>
            <div className="text-[10px] text-slate-400">Olheiros & Passe</div>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-2.5 text-center">
            <MessageSquare className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <div className="text-[11px] font-bold text-slate-200">RPG</div>
            <div className="text-[10px] text-slate-400">Negociação & Mídia</div>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-2.5 text-center">
            <Crown className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <div className="text-[11px] font-bold text-slate-200">Presidente</div>
            <div className="text-[10px] text-slate-400">Compre Clubes</div>
          </div>
        </div>

        {hasSavedGame && (
          <button
            onClick={onContinue}
            className="w-full mb-5 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-[0.98] transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Continuar Carreira Salva
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Seu Nome (Empresário)
            </label>
            <input
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              maxLength={28}
              placeholder="Ex.: Gean Silva"
              className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-700/80 text-white text-sm font-medium focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
              Nome da Agência
            </label>
            <input
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              maxLength={28}
              placeholder="Ex.: Império Sports"
              className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-700/80 text-white text-sm font-medium focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {hasSavedGame ? 'Começar Nova Carreira' : 'Iniciar Carreira'}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-800/80 text-center">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Importar Save de outro aparelho (PC ↔ Celular)
          </button>

          {showImport && (
            <div className="mt-3 space-y-2 text-left animate-fade-in">
              <textarea
                rows={3}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Cole o código do save exportado aqui..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-[11px] text-slate-200 font-mono focus:outline-none focus:border-sky-400"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onImportSaveText(importText)}
                  className="flex-1 py-2 rounded-xl bg-sky-500 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Carregar Save
                </button>
                <label className="py-2 px-3 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold cursor-pointer">
                  Arquivo .JSON
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          onImportSaveText(reader.result);
                        }
                      };
                      reader.readAsText(f);
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-center text-slate-500 mt-3">
          Brasil (Séries A/B + Copa BR) • Ligas Europeias • Vida & Haras
        </p>
      </div>
    </div>
  );
};

