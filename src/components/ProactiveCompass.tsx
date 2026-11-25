import React from 'react';
import { Compass, MessageSquare, Wallet, X, ArrowRight, Sparkles } from 'lucide-react';
import { ProactiveGuidance } from '../types';

interface ProactiveCompassProps {
  guidance: ProactiveGuidance | null;
  onDismiss: () => void;
  onNavigateTab: (tab: string) => void;
  onOpenChatWithPrompt: (prompt: string) => void;
  onOpenWallet: () => void;
}

export const ProactiveCompass: React.FC<ProactiveCompassProps> = ({
  guidance,
  onDismiss,
  onNavigateTab,
  onOpenChatWithPrompt,
  onOpenWallet,
}) => {
  if (!guidance) return null;

  const accentBorder =
    guidance.urgency === 'opportunity'
      ? 'border-emerald-500/40'
      : guidance.urgency === 'assistance'
        ? 'border-amber-500/40'
        : 'border-slate-700';

  const iconTint =
    guidance.urgency === 'opportunity'
      ? 'bg-emerald-500/15 text-emerald-400'
      : guidance.urgency === 'assistance'
        ? 'bg-amber-500/15 text-amber-400'
        : 'bg-sky-500/15 text-sky-400';

  const handlePrimaryAction = () => {
    if (guidance.openWallet) {
      onOpenWallet();
      onDismiss();
      return;
    }
    if (guidance.targetTab) {
      onNavigateTab(guidance.targetTab);
      onDismiss();
      return;
    }
    if (guidance.chatPrompt) {
      onOpenChatWithPrompt(guidance.chatPrompt);
      onDismiss();
    }
  };

  return (
    <aside
      aria-label="Orientation proactive"
      className={`fixed bottom-4 right-4 z-30 w-[calc(100vw-2rem)] max-w-sm bg-slate-900/95 backdrop-blur-md border ${accentBorder} rounded-2xl p-3.5 shadow-2xl animate-in slide-in-from-bottom-3 fade-in duration-200`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconTint}`}>
          {guidance.openWallet ? (
            <Wallet className="w-4 h-4" />
          ) : guidance.urgency === 'assistance' ? (
            <Sparkles className="w-4 h-4" />
          ) : (
            <Compass className="w-4 h-4" />
          )}
        </div>

        <div className="flex-1 min-w-0 pr-5">
          <h4 className="text-xs font-bold text-slate-100 leading-snug">
            {guidance.title}
          </h4>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-2">
            {guidance.message}
          </p>

          <div className="mt-2.5 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 transition-colors"
            >
              <span>{guidance.ctaLabel}</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            {guidance.chatPrompt && (guidance.targetTab || guidance.openWallet) && (
              <button
                type="button"
                onClick={() => {
                  onOpenChatWithPrompt(guidance.chatPrompt!);
                  onDismiss();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[11px] flex items-center gap-1 border border-slate-700 transition-colors"
              >
                <MessageSquare className="w-3 h-3 text-emerald-400" />
                <span>Conseiller</span>
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer la suggestion"
          className="absolute top-2.5 right-2.5 p-1 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};
