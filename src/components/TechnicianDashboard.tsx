import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Search, 
  KeyRound, 
  ClipboardList, 
  Wallet, 
  FolderDown, 
  Bot, 
  CheckCircle2, 
  Cpu, 
  Download, 
  Zap, 
  Sparkles, 
  ShieldCheck, 
  Smartphone, 
  ExternalLink, 
  Copy, 
  Check, 
  Clock, 
  Layers,
  FileCode,
  Sliders,
  Plus,
  Tag,
  Gift,
  Flame,
  ChevronLeft,
  ChevronRight,
  Compass,
  Award
} from 'lucide-react';
import { UserProfile, ServiceItem, Order, ImeiCheckResult, Transaction, PromoCode, AdvantageTogglesConfig } from '../types';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';
import { api, TechnicianTool } from '../services/api';
import { ImeiChecker } from './ImeiChecker';
import { ServicesCatalog } from './ServicesCatalog';
import { OrdersDashboard } from './OrdersDashboard';
import { WalletView } from './WalletView';
import { SchematicsLibrary } from './SchematicsLibrary';
import { ChatBot } from './ChatBot';
import { LoyaltyReferralView } from './LoyaltyReferralView';
import { FlashCountdownTimer } from './FlashCountdownTimer';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface TechnicianDashboardProps {
  currentSubTab: string;
  onNavigateSubTab: (tab: string) => void;
  currency: 'XOF' | 'USD';
  currentUser: UserProfile;
  onOpenOrderModal: (service: ServiceItem, imei?: string) => void;
  onOpenWalletModal: () => void;
  onOpenChat: () => void;
  onBalanceUpdated?: (newBalance: number) => void;
  onUserUpdated?: (patch: Partial<UserProfile>) => void;
}

export const TechnicianDashboard: React.FC<TechnicianDashboardProps> = ({
  currentSubTab,
  onNavigateSubTab,
  currency,
  currentUser,
  onOpenOrderModal,
  onOpenWalletModal,
  onOpenChat,
  onBalanceUpdated,
  onUserUpdated,
}) => {
  const [tools, setTools] = useState<TechnicianTool[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [advSettings, setAdvSettings] = useState<AdvantageTogglesConfig>({ ...DEFAULT_ADVANTAGE_SETTINGS });
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [initialTechPrompt, setInitialTechPrompt] = useState<string | undefined>(undefined);
  const techPromosScrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [toolsData, ordersData, servicesData, txData, promoData, advData] = await Promise.all([
          api.getTechnicianTools(),
          api.getOrders(),
          api.getServices(),
          api.getTransactions(),
          api.getPromoCodes(),
          api.getAdvantageSettings().catch(() => null),
        ]);
        setTools(toolsData);
        setOrders(ordersData);
        setServices(servicesData);
        setTransactions(txData);
        if (advData?.advantageSettings) {
          setAdvSettings(advData.advantageSettings);
        }
        const filtered = promoData.filter(
          p => p.is_active && (p.target_audience === 'ALL' || p.target_audience === 'TECHNICIAN_ONLY' || p.target_audience === 'NEW_USERS_ONLY')
        );
        setPromos(filtered);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const proOrders = orders;
  const completedOrders = proOrders.filter(o => o.status === 'COMPLETED');
  const activeOrders = proOrders.filter(o => o.status === 'PROCESSING');

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Sub-Navigation Tabs with Visible Horizontal Scrollbar & Left/Right Buttons */}
      <div className="flex items-center justify-between gap-2 bg-slate-900/60 p-2 rounded-2xl border border-slate-800">
        <ScrollableTabsRow accentColor="emerald" wrapperClassName="flex-1 min-w-0">
          <button
            onClick={() => onNavigateSubTab('tech_overview')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_overview'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Atelier Pro</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_services')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_services'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Services & Licences (-15% PRO)</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_rentals')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_rentals'
                ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Location Licences (10m–7j)</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_orders')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_orders'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Commandes & Clés NCK</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_imei')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_imei'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Diagnostiqueur TAC</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_wallet')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_wallet'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Portefeuille & Factures</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_rewards')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_rewards'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Parrainage & Fidélité</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_downloads')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_downloads'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Schémas EDL & Drivers</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tech_assistant')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tech_assistant'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Conseiller Atelier 24/7</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tutorials')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tutorials'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Guide Atelier PRO</span>
          </button>
        </ScrollableTabsRow>

        <div className="hidden xl:flex items-center gap-2 text-xs text-emerald-400 font-bold px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shrink-0">
          <Zap className="w-4 h-4" />
          <span>Remise Grossiste Active (-15%)</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: TECH OVERVIEW */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_overview' && (
        <div className="space-y-6">
          {/* Atelier KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Solde Atelier PRO</span>
                <Wallet className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {currentUser.wallet_balance.toLocaleString('fr-FR')} XOF
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-emerald-400 font-semibold">Crédit immédiat</span>
                <button
                  onClick={onOpenWalletModal}
                  className="text-[11px] text-emerald-400 hover:underline font-bold"
                >
                  + Recharger
                </button>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Déblocages Réussis</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {completedOrders.length}
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                Taux de succès : <strong className="text-emerald-400">{proOrders.length > 0 ? `${Math.round((completedOrders.length / proOrders.length) * 100)}%` : '0%'}</strong>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">En File d'Attente</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {activeOrders.length}
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                Traitement serveur direct 24/7
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Économie PRO</span>
                <Zap className="w-4 h-4 text-teal-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-teal-400 font-['JetBrains_Mono']">
                -15%
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                Sur toutes les licences & codes
              </div>
            </div>
          </div>

          {/* Active Pro Coupons & Vouchers */}
          {promos.length > 0 && (
            <div className="bg-gradient-to-br from-slate-900/90 via-slate-900 to-emerald-950/30 border border-emerald-500/20 rounded-3xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-black text-slate-100">
                        Offres Pro & Coupons Atelier Actifs
                      </h3>
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 shadow-sm font-['JetBrains_Mono']">
                        TOTAL : {promos.length} OFFRE{promos.length > 1 ? 'S' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Codes réservés aux techniciens & ateliers (Défilez vers la droite ➡️)
                    </p>
                  </div>
                </div>

                {/* Navigation Scroll Buttons */}
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (techPromosScrollRef.current) {
                        techPromosScrollRef.current.scrollBy({ left: -320, behavior: 'smooth' });
                      }
                    }}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors"
                    title="Précédent"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (techPromosScrollRef.current) {
                        techPromosScrollRef.current.scrollBy({ left: 320, behavior: 'smooth' });
                      }
                    }}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors"
                    title="Suivant"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Cards Container: 3 per row on PC (md:), 1 per row on Mobile */}
              <div 
                ref={techPromosScrollRef}
                className="flex items-stretch gap-4 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-emerald-500/30 scrollbar-track-slate-950 scroll-smooth"
              >
                {promos.map(p => (
                  <div 
                    key={p.id}
                    className="w-full md:w-[calc(33.333%-0.75rem)] min-w-[100%] md:min-w-[calc(33.333%-0.75rem)] shrink-0 snap-start p-4 bg-slate-950/90 border border-slate-800 hover:border-emerald-500/40 rounded-2xl space-y-3 transition-all flex flex-col justify-between shadow-lg"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {p.is_flash_sale ? (p.flash_badge_text || 'PROMO ATELIER') : (
                            p.type === 'WALLET_VOUCHER' ? 'VOUCHER CASH' :
                            p.type === 'DEPOSIT_BOOST' ? 'BOOST RECHARGE' :
                            p.type === 'MYSTERY_BOX' ? 'MYSTERY REWARD' : 'REMISE GROSSISTE'
                          )}
                        </span>
                        {p.expires_at && (
                          advSettings.flashSalesCountdownEnabled && p.is_flash_sale ? (
                            <FlashCountdownTimer expiresAt={p.expires_at} compact />
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Valide jusqu'au {new Date(p.expires_at).toLocaleDateString('fr-FR')}</span>
                            </span>
                          )
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-slate-100">{p.title}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{p.description}</p>
                    </div>

                    <div className="pt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/80">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 border border-emerald-500/30 rounded-lg">
                        <Tag className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-xs font-bold text-emerald-300 font-['JetBrains_Mono'] tracking-wider">
                          {p.code}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(p.code)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition-all"
                        >
                          {copiedKey === p.code ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copié</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-400" />
                              <span>Copier</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (p.type === 'WALLET_VOUCHER' || p.type === 'DEPOSIT_BOOST') {
                              onNavigateSubTab('tech_wallet');
                            } else {
                              onNavigateSubTab('tech_services');
                            }
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/10"
                        >
                          {p.type === 'WALLET_VOUCHER' ? 'Activer' : 'Utiliser'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Flash Operations */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>Opérations Rapides d'Atelier</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => onNavigateSubTab('tech_imei')}
                className="p-3.5 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-emerald-500/40 rounded-xl text-left transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-200">Test IMEI Rapide</span>
                  <Search className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">Vérifier modèle, TAC et blacklistage avant intervention.</p>
              </button>

              <button
                onClick={() => onNavigateSubTab('tech_services')}
                className="p-3.5 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-teal-500/40 rounded-xl text-left transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-200">Licence UnlockTool / Chimera</span>
                  <KeyRound className="w-4 h-4 text-teal-400 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">Activation instantanée en 1-clic avec tarif d'atelier.</p>
              </button>

              <button
                onClick={() => onNavigateSubTab('tech_downloads')}
                className="p-3.5 bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-sky-500/40 rounded-xl text-left transition-all group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-200">Schémas TestPoint EDL</span>
                  <FolderDown className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-slate-400">Consulter les points de court-circuit EDL 9008 Xiaomi/Oppo.</p>
              </button>
            </div>
          </div>

          {/* Active Orders & Keys Quick View */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-emerald-400" />
                <span>Dernières Clés NCK & Déblocages Atelier</span>
              </h3>
              <button
                onClick={() => onNavigateSubTab('tech_orders')}
                className="text-xs text-emerald-400 hover:underline font-semibold"
              >
                Voir tout l'historique ({orders.length}) →
              </button>
            </div>

            <div className="divide-y divide-slate-800/60">
              {orders.slice(0, 4).map((o) => (
                <div key={o.id} className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-200">{o.service_name}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        o.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      }`}>
                        {o.status === 'COMPLETED' ? 'Délivré' : 'Traitement...'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-['JetBrains_Mono']">
                      IMEI: {o.imei_or_sn} • {new Date(o.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>

                  {o.result_data?.code || o.result_data?.license_key ? (
                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                      <span className="text-xs font-['JetBrains_Mono'] font-bold text-emerald-400">
                        {o.result_data.code || o.result_data.license_key}
                      </span>
                      <button
                        onClick={() => handleCopy(o.result_data?.code || o.result_data?.license_key)}
                        className="text-slate-400 hover:text-slate-200 p-0.5"
                        title="Copier la clé"
                      >
                        {copiedKey === (o.result_data?.code || o.result_data?.license_key) ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500 italic">Délivrance sous 2-6 minutes</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: TECH IMEI CHECKER */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_imei' && (
        <div className="space-y-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-xs text-emerald-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 shrink-0" />
              <span>
                <strong>Mode Atelier PRO activé :</strong> Analyse TAC complète + Tarification dégressive appliquée automatiquement sur les commandes.
              </span>
            </div>
          </div>

          <ImeiChecker
            currency={currency}
            onSelectService={(service, imei) => onOpenOrderModal(service, imei)}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: TECH SERVICES & LICENSES (WHOLESALE DISCOUNT) */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_services' && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <span>Licences & Outils Professionnels GSM (-15% Réduction d'Atelier)</span>
              </h3>
              <p className="text-xs text-slate-400">
                UnlockTool, Chimera, Pandora, DFT Pro, bypass FRP & déblocages réseau instantanés.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-950 bg-emerald-500 px-3 py-1 rounded-xl shadow-sm">
              Tarifs Grossiste
            </span>
          </div>

          <ServicesCatalog
            services={services}
            currency={currency}
            onSelectService={(srv) => onOpenOrderModal(srv)}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: TECH ORDERS & KEYS */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_orders' && (
        <div className="space-y-4">
          <OrdersDashboard 
            orders={orders} 
            currency={currency} 
            currentUser={currentUser}
            onOrderUpdated={(updated) => setOrders(prev => prev.map(o => o.id === updated.id ? updated : o))}
            onNavigateToServices={() => onNavigateSubTab('tech_services')}
            onNavigateTab={onNavigateSubTab}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: TECH WALLET & TRANSACTIONS */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_wallet' && (
        <div className="space-y-4">
          <WalletView
            user={currentUser}
            transactions={transactions}
            onOpenRechargeModal={onOpenWalletModal}
            currency={currency}
            onBalanceUpdated={onBalanceUpdated}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: TECH DOWNLOADS & EDL SCHEMATICS */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_downloads' && (
        <SchematicsLibrary
          onOpenAiAssistant={(prompt) => {
            setInitialTechPrompt(prompt);
            onNavigateSubTab('tech_assistant');
          }}
          isAdmin={currentUser.role === 'admin' || currentUser.role === 'manager'}
        />
      )}

      {/* SUBTAB: TECH REWARDS, REFERRAL, VIP CASHBACK & RESELLER VOUCHERS */}
      {currentSubTab === 'tech_rewards' && (
        <LoyaltyReferralView
          currentUser={currentUser}
          currency={currency}
          onOpenAuth={() => {}}
          onOpenWalletModal={onOpenWalletModal}
          onUserUpdated={onUserUpdated}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: TECH AI ASSISTANT */}
      {/* ========================================================================= */}
      {currentSubTab === 'tech_assistant' && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Bot className="w-4 h-4 text-emerald-400" />
                <span>Conseiller Technique Dédié Atelier (Assistance 24/7)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Directement interconnecté avec la schémathèque, les brochages ISP, les points de test EDL 9008 et la base d'erreurs logicielles.
              </p>
            </div>
            <button
              onClick={() => setInitialTechPrompt("Donne-moi les règles de sécurité indispensables pour souder un pinout ISP sans griller la mémoire flash.")}
              className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 border border-emerald-500/30 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Protocole ISP Sécurisé</span>
            </button>
          </div>

          <ChatBot 
            user={currentUser} 
            orderCount={orders.length} 
            initialPrompt={initialTechPrompt} 
          />
        </div>
      )}
    </div>
  );
};
