import React from 'react';
import { MessageCircle, Shield, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  const whatsappUrl = "https://wa.me/2290196567436?text=Bonjour%20Genius%20Box,%20je%20vous%20contacte%20concernant%20la%20plateforme%20GSM.";

  return (
    <footer id="app-footer" className="w-full mt-auto border-t border-slate-800/80 bg-slate-950/70 backdrop-blur-md text-slate-400 py-6 px-4 md:px-8 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        {/* Left: NextGenUnlockGSM 2026 Copyright */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-center md:text-left">
          <span className="text-slate-400">©</span>
          <span className="font-bold text-slate-200">NextGenUnlockGSM 2026</span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-400">Tous droits réservés</span>
        </div>

        {/* Center: Live status badge */}
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-slate-300 font-medium">Serveurs GSM Opérationnels</span>
          <span className="text-slate-600">•</span>
          <span className="text-slate-400 font-mono">Uptime 99.9%</span>
        </div>

        {/* Right: Développé par Genius Box with WhatsApp Link & Security */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
          <a
            id="footer-developer-whatsapp-link"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 transition-colors bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 px-3 py-1.5 rounded-xl cursor-pointer group shadow-sm"
            title="Contacter Genius Box sur WhatsApp (+229 01 96 56 74 36)"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span>
              Développé par <strong className="text-amber-400 font-bold group-hover:text-amber-300 transition-colors">Genius Box</strong>
            </span>
            <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-emerald-400" />
          </a>

          <div className="hidden sm:flex items-center gap-1 text-slate-500">
            <Shield className="w-3.5 h-3.5 text-slate-400" />
            <span>SSL, Feexpay & Crypto Web3 Sécurisés</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
