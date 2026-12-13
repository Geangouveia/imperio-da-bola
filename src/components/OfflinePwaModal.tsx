import React from 'react';
import {
  CheckCircle2,
  Download,
  Plane,
  RefreshCw,
  Share,
  Smartphone,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { PwaStatus } from '../pwa';

interface OfflinePwaModalProps {
  pwa: PwaStatus;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const OfflinePwaModal: React.FC<OfflinePwaModalProps> = ({
  pwa,
  onClose,
  onToast,
}) => {
  const handleInstallClick = async () => {
    const ok = await pwa.promptInstall();
    if (ok) {
      onToast('Império da Bola instalado! Agora você pode jogar 100% offline.');
      onClose();
    }
  };

  const handleCheckUpdate = async () => {
    await pwa.checkForUpdate();
    onToast(
      pwa.updateAvailable
        ? 'Nova versão encontrada! Clique em Atualizar.'
        : 'Você já está na versão mais recente do Império da Bola!'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-[400px] bg-[#101927] border border-slate-700/80 rounded-2xl p-4 space-y-3.5 shadow-2xl animate-slide-up max-h-[88dvh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white leading-tight">
                App & Modo Offline
              </h3>
              <p className="text-[10px] text-slate-400">
                Jogue sem internet no iPhone, Android ou PC
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status em tempo real */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">
              Conexão Atual
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black">
              {pwa.isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-300">Offline (Local)</span>
                </>
              )}
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
            <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">
              Cache Offline
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black">
              {pwa.offlineReady ? (
                <>
                  <Plane className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Pronto!</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-sky-400 animate-spin" />
                  <span className="text-sky-300">Preparando...</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Alerta de atualização se houver */}
        {pwa.updateAvailable && (
          <div className="bg-emerald-500/12 border border-emerald-500/40 rounded-xl p-3 flex items-center justify-between gap-2">
            <div className="text-xs text-emerald-200 font-bold">
              Nova versão baixada e pronta!
            </div>
            <button
              type="button"
              onClick={pwa.applyUpdate}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shrink-0 cursor-pointer"
            >
              Atualizar
            </button>
          </div>
        )}

        {/* Já instalado como App */}
        {pwa.isStandalone ? (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              App Instalado na Tela de Início!
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Seu jogo está salvo localmente no aparelho. Você já pode desligar o Wi-Fi ou ligar o{' '}
              <strong className="text-white">Modo Avião</strong> e continuar sua carreira normalmente!
            </p>
          </div>
        ) : pwa.canPromptInstall ? (
          <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-3 space-y-2.5">
            <div className="text-xs font-black text-white">
              Instalar como Aplicativo
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Instale o <strong className="text-white">Império da Bola</strong> na sua tela inicial para abrir em tela cheia e jogar sem internet em qualquer lugar.
            </p>
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Instalar Agora (Grátis)
            </button>
          </div>
        ) : (
          /* Guia passo a passo especial para iPhone / iPad (Safari) */
          <div className="bg-slate-900/90 border border-sky-500/30 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-sky-300">
              <Smartphone className="w-4 h-4" />
              {pwa.isIOS ? 'Como Instalar Offline no iPhone' : 'Como Instalar no Celular'}
            </div>

            {pwa.isIOS && !pwa.isSafariOnIOS && (
              <div className="bg-amber-500/12 border border-amber-500/35 rounded-lg p-2 text-[11px] text-amber-200 leading-snug">
                <strong>Importante:</strong> você abriu fora do Safari. Copie este link e abra no{' '}
                <strong>Safari</strong> para ativar o ícone offline no iPhone!
              </div>
            )}

            <ol className="space-y-2 text-[11px] text-slate-300">
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  No <strong className="text-white">Safari</strong>, toque no botão{' '}
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold">
                    <Share className="w-3 h-3" /> Compartilhar
                  </span>{' '}
                  na barra inferior.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Role as opções e toque em{' '}
                  <strong className="text-white">"Adicionar à Tela de Início"</strong> →{' '}
                  <strong className="text-white">"Adicionar"</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Abra o ícone do <strong className="text-white">Império da Bola</strong> na tela inicial{' '}
                  <strong className="text-white">1 vez com internet</strong>. Depois pode ligar o{' '}
                  <strong className="text-emerald-300">Modo Avião</strong> e jogar tudo offline!
                </span>
              </li>
            </ol>

            <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2 text-[10px] text-slate-400 leading-relaxed">
              <strong className="text-slate-200">Dica de Save no iPhone:</strong> o Safari normal e o ícone da Tela de Início guardam saves separados. Se já tem carreira aqui, use{' '}
              <strong className="text-white">Império → Exportar Save</strong> antes e importe no ícone instalado!
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {pwa.isOnline && (
            <button
              type="button"
              onClick={handleCheckUpdate}
              className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Verificar Atualização
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
