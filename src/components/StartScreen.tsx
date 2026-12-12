import React, { useState } from 'react';
import { Briefcase, Crown, MessageSquare, Moon, Play, Sun, Trophy, Upload } from 'lucide-react';

interface StartScreenProps {
  hasSavedGame: boolean;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onContinue: () => void;
  onStartNew: (agentName: string, agencyName: string) => void;
  onImportSaveText: (jsonText: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  hasSavedGame,
  theme,
  onToggleTheme,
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
      <div className="relative w-full max-w-[440px] bg-[#0d1520] border border-slate-800 rounded-2xl p-6 shadow-xl animate-slide-up">
        {/* Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          className="absolute top-4 right-4 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
          {theme === 'dark' ? 'Claro' : 'Escuro'}
        </button>

        {/* Hero */}
        <div className="text-center mb-6 pt-2">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-emerald-600 flex items-center justify-center border border-emerald-400/30 shadow">
            <Trophy className="w-7 h-7 text-white stroke-[2.2]" />
          </div>
          <div className="inline-block px-2.5 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-emerald-400 text-[10px] font-extrabold uppercase tracking-widest mb-2">
            Simulador de Carreira • Futebol Brasileiro & Mundial
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Império da Bola
          </h1>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-[340px] mx-auto">
            Agencie craques, enfrente rivais nos bastidores, abra sua casa de apostas, construa uma dinastia familiar e compre clubes.
          </p>
        </div>

        {/* Highlights */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-center">
            <Briefcase className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <div className="text-[11px] font-bold text-slate-200">Agência</div>
            <div className="text-[10px] text-slate-400">Passe & Olheiros</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-center">
            <MessageSquare className="w-4 h-4 text-sky-400 mx-auto mb-1" />
            <div className="text-[11px] font-bold text-slate-200">Bastidores</div>
            <div className="text-[10px] text-slate-400">Mesa & Imprensa</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-center">
            <Crown className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <div className="text-[11px] font-bold text-slate-200">Multi-Clubes</div>
            <div className="text-[10px] text-slate-400">SAF & Eleições</div>
          </div>
        </div>

        {hasSavedGame && (
          <button
            onClick={onContinue}
            className="w-full mb-4 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Continuar Carreira Salva
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
              Nome do Empresário
            </label>
            <input
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              maxLength={28}
              placeholder="Ex.: Gean Silva"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
              Nome da Empresa
            </label>
            <input
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              maxLength={28}
              placeholder="Ex.: Império Sports"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <button
            type="submit"
            className="w-full mt-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
          >
            {hasSavedGame ? 'Iniciar Nova Carreira' : 'Começar Carreira'}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-800 text-center">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Importar Save de outro aparelho (PC / Celular)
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
                  className="flex-1 py-2 rounded-xl bg-sky-600 text-white font-black text-xs cursor-pointer"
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

        <p className="text-[10px] text-center text-slate-500 mt-3">
          Séries A/B/C/D + Copa BR • Premier, La Liga & Serie A • Sucessão & Dinastia
        </p>
      </div>
    </div>
  );
};
