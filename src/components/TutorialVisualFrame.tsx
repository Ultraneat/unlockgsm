import React from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Cpu,
  CreditCard,
  Download,
  DownloadCloud,
  FileText,
  FolderDown,
  Gift,
  Globe,
  GraduationCap,
  Headphones,
  KeyRound,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Play,
  PlusCircle,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Usb,
  User,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { TutorialAudience, TutorialVisualScene } from '../data/tutorialsData';

interface TutorialVisualFrameProps {
  scene: TutorialVisualScene;
  audience: TutorialAudience;
  activeStep: number; // 1-based index
  onSelectStep: (stepNumber: number) => void;
  calloutLabel: string;
  cryptoBonusPercent: number;
}

interface HotspotBadgeProps {
  num: number;
  activeStep: number;
  onSelect: (n: number) => void;
  accent: 'sky' | 'emerald';
  label?: string;
}

const HotspotBadge: React.FC<HotspotBadgeProps> = ({
  num,
  activeStep,
  onSelect,
  accent,
  label,
}) => {
  const isActive = activeStep === num;
  const activeBg =
    accent === 'emerald'
      ? 'bg-emerald-400 text-slate-950 ring-4 ring-emerald-400/30'
      : 'bg-sky-400 text-slate-950 ring-4 ring-sky-400/30';
  const inactiveBg =
    'bg-slate-800 text-slate-300 border border-slate-600 hover:bg-slate-700';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(num);
      }}
      title={label ? `Étape ${num} : ${label}` : `Voir l'étape ${num}`}
      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-black font-['JetBrains_Mono'] tabular-nums transition-all duration-150 shrink-0 cursor-pointer ${
        isActive ? `${activeBg} scale-110 shadow-lg` : inactiveBg
      }`}
    >
      {num}
    </button>
  );
};

export const TutorialVisualFrame: React.FC<TutorialVisualFrameProps> = ({
  scene,
  audience,
  activeStep,
  onSelectStep,
  calloutLabel,
  cryptoBonusPercent,
}) => {
  const accent: 'sky' | 'emerald' = audience === 'technician' ? 'emerald' : 'sky';

  const highlightBox = (stepNum: number) => {
    const isActive = activeStep === stepNum;
    if (!isActive) {
      return 'border-slate-800/90 opacity-75 hover:opacity-100 transition-opacity';
    }
    return accent === 'emerald'
      ? 'border-emerald-400 bg-emerald-500/10 shadow-lg shadow-emerald-500/15'
      : 'border-sky-400 bg-sky-500/10 shadow-lg shadow-sky-500/15';
  };

  const getSceneBreadcrumb = (): string => {
    switch (scene) {
      case 'interface_home_pwa':
        return 'Interface Globale · Langues, Devise XOF/USD & App PWA';
      case 'auth_profile':
        return 'Compte & Sécurité · Mon Profil & Coordonnées';
      case 'wallet_recharge':
        return 'Portefeuille Sécurisé · Recharge & Vouchers';
      case 'imei_checker':
        return 'Espace Client · Vérifier mon Téléphone (IMEI)';
      case 'service_order':
        return 'Catalogue GSM · Fenêtre de Commande';
      case 'software_licenses':
        return 'Boutique Numérique · Licences & Décodeur CID';
      case 'orders_vault':
        return 'Suivi Client · Mes Déblocages & Codes NCK';
      case 'client_schematics_edl':
        return 'Schémathèque · 1 Schéma Gratuit / Mois & Pinouts';
      case 'academy_support':
        return 'Formation & Assistance · Academy & Support 24/7';
      case 'tech_overview':
        return 'Atelier PRO · Tableau de Bord & Coupons -15%';
      case 'tech_tac_gsma':
        return 'Atelier PRO · Diagnostiqueur TAC & GSMA Live';
      case 'tech_services_order':
        return 'Atelier PRO · Services & Licences (-15% PRO)';
      case 'tech_orders_nck':
        return 'Atelier PRO · Commandes & Clés NCK';
      case 'tech_software_factory':
        return 'Atelier PRO · Licences Prix Usine & Décodeur CID';
      case 'tech_wallet_crypto':
        return 'Atelier PRO · Portefeuille, Crypto USDT & Factures';
      case 'tech_edl_ai':
        return 'Atelier PRO · Schémas EDL, ISP & Drivers USB';
      case 'tech_academy_ai':
        return 'Atelier PRO · TIC Unlock Academy & Conseiller 24/7';
      case 'rental_client_flow':
        return 'Location Express · Catalogue, Modes & Durées (10m–7j)';
      case 'rental_tech_flow':
        return 'Atelier PRO · Catalogue Location Tarif PRO (10m–7j)';
      case 'rental_preflight_flow':
        return 'Cockpit Location · Statut EN PAUSE, Pre-Flight & Lanceur 1-Clic';
      case 'rental_cockpit_flow':
        return 'Session Active · Chrono Live, +10m/+30m & Check-Out (+Bonus)';
    }
  };

  const renderSceneContent = () => {
    switch (scene) {
      case 'interface_home_pwa':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                <div className="flex items-center gap-1.5 text-[10px] font-bold flex-wrap">
                  <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100">FR ▾</span>
                  <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 font-['JetBrains_Mono'] text-emerald-300">XOF ⇄ USD</span>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-amber-300 truncate">
                  Bannière Promo & Vérification IMEI Rapide
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Copiez le coupon actif ou testez votre IMEI dès l’accueil
                </div>
              </div>
              <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <DownloadCloud className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="text-[11px] text-slate-200 truncate">
                  Application PWA · Ajouter à l’écran d’accueil
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold">
                  Installer
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'auth_profile':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200">
                  Type de compte à l’inscription
                </span>
                <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-lg border border-sky-500/60 bg-sky-500/10 flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="text-[11px] font-bold text-sky-200 truncate">Client Particulier</span>
                </div>
                <div className="p-2 rounded-lg border border-slate-800 bg-slate-900/80 flex items-center gap-2 opacity-60">
                  <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-[11px] font-medium text-slate-400 truncate">Technicien PRO</span>
                </div>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200">
                  Coordonnées & Numéro WhatsApp
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 truncate">
                  Koffi Mensah
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-300 font-['JetBrains_Mono'] truncate">
                  +229 01 97 00 00 00
                </div>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <User className="w-4 h-4 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-200 truncate">Mon Profil & Coordonnées</div>
                  <div className="text-[10px] text-slate-400 truncate">Mise à jour instantanée du profil</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-[10px] font-bold">
                  Enregistrer
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'wallet_recharge':
        return (
          <div className="space-y-3">
            {/* Simulated Top Header Bar */}
            <div
              onClick={() => onSelectStep(1)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/90 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400 shrink-0">
                  <Wallet className="w-3.5 h-3.5" />
                </div>
                <div className="text-[11px] font-['JetBrains_Mono'] tabular-nums text-slate-200 truncate">
                  SOLDE : <strong>25 000 XOF</strong>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold">
                  <PlusCircle className="w-3 h-3" />
                  Recharger
                </span>
                <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>

            {/* Payment Methods */}
            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200">
                  Montant (XOF) & Choix de Passerelle
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-lg border border-sky-500/40 bg-sky-500/10">
                  <div className="text-[11px] font-bold text-slate-100 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-sky-400" />
                    <span>Mobile Money / CB</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">MTN, Moov, Wave, Visa</div>
                </div>
                <div className="p-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10">
                  <div className="text-[11px] font-bold text-slate-100 flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Crypto USDT</span>
                    </span>
                    {cryptoBonusPercent > 0 && (
                      <span className="text-[9px] font-black bg-emerald-500 text-slate-950 px-1.5 py-0.5 rounded-full">
                        +{cryptoBonusPercent}%
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-emerald-300 mt-0.5">Trust Wallet BEP-20</div>
                </div>
              </div>
            </div>

            {/* Voucher Input */}
            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200">
                  Activer un Code Voucher / Promo
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-['JetBrains_Mono'] text-emerald-300 truncate">
                  PASS-VOUCHER-2026
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold shrink-0">
                  Activer
                </span>
              </div>
            </div>
          </div>
        );

      case 'imei_checker':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center font-['JetBrains_Mono'] text-xs font-black text-sky-400 shrink-0">
                  *#06#
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100">Sur votre smartphone</div>
                  <div className="text-[10px] text-slate-400">
                    Composez <strong className="text-sky-300 font-['JetBrains_Mono']">*#06#</strong> → Copiez les 15 chiffres
                  </div>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200">
                  Vérifier mon Téléphone (Gratuit)
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-['JetBrains_Mono'] tabular-nums text-slate-100 truncate">
                  354812098765432
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-sky-500 text-slate-950 text-[11px] font-bold shrink-0">
                  <Search className="w-3.5 h-3.5" />
                  Analyser
                </span>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-3`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Samsung Galaxy A54 5G · Compatible</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                  Service recommandé pré-rempli avec votre IMEI
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold">
                  Commander
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'service_order':
        return (
          <div className="space-y-2.5">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-1.5 overflow-hidden text-[10px] font-bold">
                <span className="px-2 py-1 rounded-md bg-sky-500 text-slate-950 shrink-0">Samsung</span>
                <span className="px-2 py-1 rounded-md bg-slate-900 text-slate-400 shrink-0">Apple</span>
                <span className="px-2 py-1 rounded-md bg-slate-900 text-slate-400 shrink-0">FRP Google</span>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-bold text-slate-300">Numéro IMEI (15 chiffres)</span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-xs font-['JetBrains_Mono'] tabular-nums text-emerald-300 flex items-center justify-between">
                <span>358910094827114</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-bold text-slate-300">Mode de Règlement</span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <div className="p-1.5 rounded-lg border border-emerald-500 bg-emerald-500/10 text-emerald-300 font-bold truncate">
                  Solde Portefeuille
                </div>
                <div className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 truncate">
                  Mobile Money
                </div>
                <div className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 truncate">
                  Crypto {cryptoBonusPercent > 0 ? `+${cryptoBonusPercent}%` : ''}
                </div>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(4)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(4)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex-1 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-bold text-center flex items-center justify-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>Confirmer la Commande (8 500 XOF)</span>
              </div>
              <HotspotBadge num={4} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'software_licenses':
      case 'tech_software_factory':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100 truncate">
                    {scene === 'tech_software_factory'
                      ? 'Licences & Logiciels · Prix Usine Atelier'
                      : 'Licences & Logiciels · Livraison Directe'}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {scene === 'tech_software_factory'
                      ? 'UnlockTool · Chimera · EFT Pro · Windows / Office'
                      : 'Windows 11 Pro · Office 2021 · Antivirus'}
                  </div>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-100 truncate">
                  {scene === 'tech_software_factory'
                    ? 'UnlockTool Activation 12 Mois'
                    : 'Windows 11 Pro Retail (À vie)'}
                </div>
                <div className="text-[10px] text-emerald-400 font-['JetBrains_Mono'] tabular-nums">
                  {scene === 'tech_software_factory' ? 'Tarif Usine · Stock vérifié' : 'Livraison immédiate'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold">
                  Commander
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">Clé numérique attribuée</div>
                <div className="text-xs font-['JetBrains_Mono'] text-emerald-300 truncate">
                  VK7JG-NPHTM-C97JM-9MPGT-3V66T
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200">
                  <Copy className="w-3 h-3" />
                  Copier
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'orders_vault':
      case 'tech_orders_nck':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="text-[11px] font-bold text-slate-200 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {scene === 'tech_orders_nck'
                    ? 'Commandes & Clés NCK · Dossiers Atelier'
                    : 'Mes Déblocages & Codes'}
                </span>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 space-y-2`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold text-slate-100 font-['JetBrains_Mono'] tabular-nums">
                  #ORD-8492 · IMEI 354812098765432
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-emerald-400">Terminé</span>
                  <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-xs font-['JetBrains_Mono'] tabular-nums text-emerald-300">
                  NCK: 49281740 · MCK: 91028374
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold shrink-0">
                  <Copy className="w-3 h-3" />
                  Copier
                </span>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="text-[11px] text-slate-300 truncate">
                {scene === 'tech_orders_nck'
                  ? 'Statut Rejeté → Remboursement automatique sur Solde PRO'
                  : 'Entrez le code NCK copié après insertion d’une autre carte SIM'}
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'academy_support':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100 truncate">TIC Unlock Academy · Cours PDF</div>
                  <div className="text-[10px] text-slate-400 truncate">Guides illustrés prêts à télécharger</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[10px] font-bold border border-amber-500/30">
                  <FileText className="w-3 h-3" />
                  Ouvrir PDF
                </span>
                <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Aide & Support en Ligne 24/7</span>
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
                « Bonjour, mon Samsung A14 demande un compte Google après réinitialisation... »
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="text-[11px] text-emerald-300 truncate">
                Réponse directe avec lien vers le service adapté
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'tech_overview':
        return (
          <div className="space-y-3">
            {/* Top sub-tabs mirror */}
            <div
              onClick={() => onSelectStep(1)}
              className={`p-2 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/90 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-1 overflow-x-auto tab-scrollbar pb-1.5 text-[10px] font-bold">
                <span className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 shrink-0">Atelier Pro</span>
                <span className="px-2 py-1 rounded-lg bg-slate-900 text-slate-200 shrink-0">Services & Licences (-15%)</span>
                <span className="px-2 py-1 rounded-lg bg-slate-900 text-slate-200 shrink-0">Commandes & Clés NCK</span>
                <span className="px-2 py-1 rounded-lg bg-slate-900 text-slate-400 shrink-0">Diagnostiqueur TAC</span>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            {/* KPIs */}
            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                  <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Indicateurs Atelier en Direct</span>
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center font-['JetBrains_Mono'] tabular-nums">
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Solde</div>
                  <div className="text-[11px] font-black text-slate-100">50 000</div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Réussis</div>
                  <div className="text-[11px] font-black text-emerald-400">42</div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">File</div>
                  <div className="text-[11px] font-black text-amber-400">3</div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Remise</div>
                  <div className="text-[11px] font-black text-emerald-300">-15%</div>
                </div>
              </div>
            </div>

            {/* Coupons */}
            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-100 truncate">Offre Bienvenue Atelier · -15%</div>
                <div className="text-[10px] font-['JetBrains_Mono'] text-emerald-300 truncate">
                  Code : UNLOCK-PRO-2026
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold">
                  <Copy className="w-3 h-3" />
                  Copier
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'tech_tac_gsma':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-200">Diagnostiqueur TAC · GSMA Live</span>
                <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-['JetBrains_Mono'] tabular-nums text-slate-100">
                  356789112345678
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold shrink-0">
                  Diagnostic TAC
                </span>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-emerald-300">iPhone 13 Pro Max · A2643</span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px]">
                <div className="p-1.5 rounded bg-slate-900 text-slate-300 truncate">FMI : ON / OFF</div>
                <div className="p-1.5 rounded bg-slate-900 text-slate-300 truncate">Blacklist : Clean</div>
                <div className="p-1.5 rounded bg-slate-900 text-slate-300 truncate">Opérateur : Orange</div>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <span className="text-[11px] text-slate-200 font-semibold truncate">
                Débloquer au tarif PRO (-15% appliqué)
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold">
                  Commander PRO
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'tech_services_order':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-100 truncate">
                  Samsung FRP Remove (Serveur Direct)
                </div>
                <div className="text-[10px] font-['JetBrains_Mono'] tabular-nums text-emerald-400">
                  <span className="line-through text-slate-500 mr-1.5">10 000 XOF</span>
                  <strong>8 500 XOF (-15% PRO)</strong>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-200">Règlement instantané · Solde Atelier PRO</div>
                <div className="text-[10px] text-slate-400 truncate">Exécution serveur immédiate sans attente bancaire</div>
              </div>
              <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="text-[11px] text-emerald-300 font-semibold truncate">
                Suivi direct dans « Commandes & Clés NCK »
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'tech_wallet_crypto':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="grid grid-cols-3 gap-2 flex-1 font-['JetBrains_Mono'] tabular-nums text-[10px]">
                <div className="p-1.5 rounded bg-slate-900">
                  <span className="text-slate-400 block">Solde</span>
                  <strong className="text-slate-100">50 000 XOF</strong>
                </div>
                <div className="p-1.5 rounded bg-slate-900">
                  <span className="text-slate-400 block">Déposé</span>
                  <strong className="text-emerald-400">180 000</strong>
                </div>
                <div className="p-1.5 rounded bg-slate-900">
                  <span className="text-slate-400 block">Dépensé</span>
                  <strong className="text-slate-200">130 000</strong>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-100 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">
                    Passerelle Crypto USDT {cryptoBonusPercent > 0 ? `(+${cryptoBonusPercent}% Bonus)` : ''}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  BNB Smart Chain BEP-20 · TRON TRC-20 · Polygon
                </div>
              </div>
              <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-['JetBrains_Mono'] text-emerald-300 truncate">
                  GROSSISTE-10K
                </span>
                <span className="px-2 py-1 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold shrink-0">
                  Activer
                </span>
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'tech_edl_ai':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <FolderDown className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300 flex-1 truncate">
                  Rechercher : Redmi Note 11 EDL / SM-A125F...
                </span>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-slate-900 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <Cpu className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100 truncate">
                    Test-Point EDL 9008 & Drivers USB
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Schéma haute résolution + Qualcomm / MTK Drivers
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200">
                  <Download className="w-3 h-3" />
                  Ouvrir
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="text-[11px] text-slate-200 truncate">
                  Loaders Firehose (.ELF) & DA Authentifiés
                </div>
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'client_schematics_edl':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <Search className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="text-[11px] text-slate-200 truncate">
                  Marque / Référence exacte (ex. SM-A125F, Redmi Note 11)
                </span>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-emerald-300 truncate">
                  Quota mensuel : 1 téléchargement gratuit / mois inclus
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Téléchargement supplémentaire facturé au tarif mini (150 XOF)
                </div>
              </div>
              <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <span className="text-[11px] text-slate-200 truncate">
                Aperçu Test-Points + Téléchargement complet
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 text-[10px] font-bold">
                  <Download className="w-3 h-3" />
                  Télécharger
                </span>
                <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>
          </div>
        );

      case 'tech_academy_ai':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100 truncate">TIC Unlock Academy · Modules PRO</div>
                  <div className="text-[10px] text-slate-400 truncate">EDL, ISP Pinout, iCloud & Micro-soudure PDF</div>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Conseiller Atelier 24/7 (Moteur Autonome)</span>
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="text-[10px] text-slate-300 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 truncate">
                Prix PRO en direct, schémas EDL & suivi personnel #ORD...
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Headphones className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-[11px] text-slate-200 truncate">
                  Relais Ingénieur Support Humain en 1 clic
                </span>
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'rental_client_flow':
      case 'rental_tech_flow':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Usb className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="text-[11px] font-bold text-slate-100 truncate">
                    {scene === 'rental_tech_flow'
                      ? 'Modes PRO · Relais USB Cloud (10m–2h) vs Poste Direct (6h–7j)'
                      : '2 Modes · Relais USB Cloud (10m–2h) vs Poste Direct (6h–7j)'}
                  </span>
                </div>
                <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="p-1.5 rounded-lg bg-slate-900 border border-sky-500/40 text-sky-300 font-semibold truncate">
                  Relais USB Cloud · Rapide
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 truncate">
                  Poste Direct · Longue durée
                </div>
              </div>
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-slate-100 truncate">
                  {scene === 'rental_tech_flow'
                    ? 'UnlockTool / Chimera · 3 postes libres · Tarif PRO appliqué'
                    : 'UnlockTool / TSM / Pandora · 3 postes libres en direct'}
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center font-['JetBrains_Mono'] tabular-nums text-[10px]">
                {['10m', '20m', '30m', '1h', '24h'].map((dur, idx) => (
                  <div
                    key={dur}
                    className={`p-1.5 rounded-lg border ${
                      idx === 2
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-300'
                    }`}
                  >
                    {dur}
                  </div>
                ))}
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-emerald-300 truncate">
                  Code Promo appliqué · Garantie temporaire restituable à 100 %
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Débit immédiat sur portefeuille · Bouton Louer ce créneau
                </div>
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'rental_preflight_flow':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Download className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-300 truncate">
                    Statut EN PAUSE · 0 seconde consommée pendant la préparation
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Télécharger le logiciel & installer vos pilotes USB / EDL
                  </div>
                </div>
              </div>
              <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100 truncate">
                    Check-list Pre-Flight cochée · Chrono au 1er clic
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Utiliser un seul et même PC pendant toute la session
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold inline-flex items-center gap-1">
                  <Play className="w-3 h-3" />
                  Démarrer
                </span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Terminal className="w-4 h-4 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-sky-300 truncate">
                    Ouvrir Lanceur / Accès 1-Clic · Script & heure de fin affichée
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Copiez le script PowerShell ou les paramètres d’accès prêts
                  </div>
                </div>
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );

      case 'rental_cockpit_flow':
        return (
          <div className="space-y-3">
            <div
              onClick={() => onSelectStep(1)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(1)} bg-slate-950/80`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="text-[11px] font-bold text-sky-300 font-['JetBrains_Mono'] tabular-nums truncate">
                    00:24:18 restantes · Session Active
                  </span>
                </div>
                <HotspotBadge num={1} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full w-3/4 bg-emerald-500 rounded-full" />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(2)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(2)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <PlusCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-100 truncate">
                    Prolonger en direct sans coupure (+10m ou +30m)
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Ajout instantané des minutes sur la session en cours
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-200">+10m</span>
                <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-200">+30m</span>
                <HotspotBadge num={2} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
              </div>
            </div>

            <div
              onClick={() => onSelectStep(3)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${highlightBox(3)} bg-slate-950/80 flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Gift className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-emerald-300 truncate">
                    Check-Out Anticipé (+Bonus Cashback VIP) & Historique
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Libère le poste, restitue la garantie et archive la session
                  </div>
                </div>
              </div>
              <HotspotBadge num={3} activeStep={activeStep} onSelect={onSelectStep} accent={accent} />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden">
      {/* Simulated App Capture Header */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
          </div>
          <span className="text-[11px] font-medium text-slate-300 sm:text-slate-400 truncate">
            {getSceneBreadcrumb()}
          </span>
        </div>

        <span
          className={`text-[11px] font-bold font-['JetBrains_Mono'] tabular-nums shrink-0 whitespace-nowrap ${
            accent === 'emerald' ? 'text-emerald-400' : 'text-sky-400'
          }`}
        >
          <span className="sm:hidden">Étape {activeStep}</span>
          <span className="hidden sm:inline">Capture interactive · Étape {activeStep}</span>
        </span>
      </div>

      {/* Interactive Mockup Canvas */}
      <div className="p-3 sm:p-5 bg-slate-950/40">{renderSceneContent()}</div>

      {/* Active Callout Footer */}
      <div className="px-3 sm:px-4 py-2.5 border-t border-slate-800 bg-slate-900/70 flex items-center justify-between gap-3 text-[11px] sm:text-xs">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${
              accent === 'emerald' ? 'text-emerald-400' : 'text-sky-400'
            }`}
          />
          <span className="text-slate-300 leading-snug">
            Zone ciblée : <strong className="text-slate-100">{calloutLabel}</strong>
          </span>
        </div>
        <span className="text-[11px] text-slate-400 hidden sm:inline whitespace-nowrap shrink-0">
          Cliquez sur 1, 2, 3 dans la capture
        </span>
      </div>
    </div>
  );
};
