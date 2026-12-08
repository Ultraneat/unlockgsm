import React from 'react';
import { MessageCircle, Shield, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  const whatsappUrl =
    'https://wa.me/2290196567436?text=Bonjour%20Genius%20Box,%20je%20vous%20contacte%20concernant%20la%20plateforme%20GSM.';

  return (
    <footer
      id="app-footer"
      className="w-full mt-auto border-t border-white/[0.08] bg-[#090A0D] text-[#9CA3AF] py-6 px-4 sm:px-8 lg:px-10 transition-colors"
    >
      <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        {/* Left: Copyright */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-center md:text-left">
          <span className="text-[#6B7280]">©</span>
          <span className="font-display font-semibold text-[#F4F5F7]">NextGenUnlockGSM 2026</span>
          <span className="text-white/20">·</span>
          <span className="text-[#9CA3AF]">Tous droits réservés</span>
        </div>

        {/* Center: Security & Payment Rails */}
        <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF]">
          <Shield className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
          <span>Transactions chiffrées SSL, Feexpay &amp; Web3 USDT</span>
        </div>

        {/* Right: Genius Box WhatsApp Link */}
        <div className="flex items-center justify-center">
          <a
            id="footer-developer-whatsapp-link"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#D1D5DB] hover:text-emerald-300 transition-colors bg-[#111318] border border-white/[0.08] hover:border-emerald-500/40 px-3.5 py-1.5 rounded-lg cursor-pointer group"
            title="Contacter Genius Box sur WhatsApp (+229 01 96 56 74 36)"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              Développé par{' '}
              <strong className="text-[#E5B869] font-semibold group-hover:text-amber-300 transition-colors">
                Genius Box
              </strong>
            </span>
            <ExternalLink className="w-3 h-3 text-[#6B7280] group-hover:text-emerald-400 transition-colors" />
          </a>
        </div>
      </div>
    </footer>
  );
};
