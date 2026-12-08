import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Search, 
  Zap, 
  ClipboardList, 
  Wallet, 
  HelpCircle, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  Sparkles, 
  ChevronLeft,
  ChevronRight, 
  ArrowRight, 
  CreditCard,
  PhoneCall,
  Copy,
  Check,
  Plus,
  Tag,
  Gift,
  Flame,
  Percent,
  Compass,
  Award
} from 'lucide-react';
import { UserProfile, ServiceItem, Order, Transaction, PromoCode, AdvantageTogglesConfig } from '../types';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';
import { api } from '../services/api';
import { ImeiChecker } from './ImeiChecker';
import { ServicesCatalog } from './ServicesCatalog';
import { OrdersDashboard } from './OrdersDashboard';
import { WalletView } from './WalletView';
import { LoyaltyReferralView } from './LoyaltyReferralView';
import { FlashCountdownTimer } from './FlashCountdownTimer';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface ClientDashboardProps {
  currentSubTab: string;
  onNavigateSubTab: (tab: string) => void;
  currency: 'XOF' | 'USD';
  currentUser: UserProfile | null;
  onOpenOrderModal: (service: ServiceItem, imei?: string) => void;
  onOpenWalletModal: () => void;
  onOpenChat: () => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onBalanceUpdated?: (newBalance: number) => void;
  onUserUpdated?: (patch: Partial<UserProfile>) => void;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  currentSubTab,
  onNavigateSubTab,
  currency,
  currentUser,
  onOpenOrderModal,
  onOpenWalletModal,
  onOpenChat,
  onOpenAuth,
  onBalanceUpdated,
  onUserUpdated,
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [advSettings, setAdvSettings] = useState<AdvantageTogglesConfig>({ ...DEFAULT_ADVANTAGE_SETTINGS });
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const clientPromosScrollRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesData, advData] = await Promise.all([
          api.getServices(),
          api.getAdvantageSettings().catch(() => null),
        ]);
        setServices(servicesData);
        if (advData?.advantageSettings) {
          setAdvSettings(advData.advantageSettings);
        }

        if (currentUser) {
          const [ordersData, txData, promoData] = await Promise.all([
            api.getOrders(),
            api.getTransactions(),
            api.getPromoCodes(),
          ]);
          setOrders(ordersData);
          setTransactions(txData);
          const filteredPromos = promoData.filter(
            p => p.is_active && (p.target_audience === 'ALL' || p.target_audience === 'CLIENT_ONLY' || p.target_audience === 'NEW_USERS_ONLY')
          );
          setPromos(filteredPromos);
        } else {
          setOrders([]);
          setTransactions([]);
          setPromos([]);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [currentUser?.id]);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const activeOrders = orders.filter(o => o.status === 'PROCESSING');
  const lastOrder = orders[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Sub-Navigation Tabs with Visible Horizontal Scrollbar & Left/Right Buttons */}
      <div className="flex items-center justify-between gap-2 bg-slate-900/60 p-2 rounded-2xl border border-slate-800">
        <ScrollableTabsRow accentColor="sky" wrapperClassName="flex-1 min-w-0">
          <button
            onClick={() => onNavigateSubTab('client_home')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_home'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mon Espace</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_imei')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_imei'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Diagnostic Gratuit IMEI</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_services')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_services'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Commander un Déblocage</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_rentals')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_rentals'
                ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Location Licences (10m–7j)</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_orders')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_orders'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Mes Commandes ({orders.length})</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_wallet')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_wallet'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Mon Solde & Paiements</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_rewards')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_rewards'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Parrainage & Fidélité</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('client_support')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'client_support'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Assistance Client 24/7</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('tutorials')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[38px] ${
              currentSubTab === 'tutorials'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Guide & Tutoriels</span>
          </button>
        </ScrollableTabsRow>

        <div className="hidden xl:flex items-center gap-2 text-xs text-sky-400 font-bold px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/20 shrink-0">
          <ShieldCheck className="w-4 h-4" />
          <span>Garantie Satisfait ou Remboursé</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* AUTH GUARD FOR PRIVATE SUBTABS IN CLIENT DASHBOARD                        */}
      {/* ========================================================================= */}
      {!currentUser && ['client_home', 'client_imei', 'client_orders', 'client_rewards'].includes(currentSubTab) && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto my-8 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-100">Connexion Requise</h3>
            <p className="text-xs text-slate-400">
              Veuillez vous connecter pour accéder à Mon Espace, vos commandes, vos codes promo et le diagnostic IMEI.
            </p>
          </div>
          <button
            onClick={() => (onOpenAuth ? onOpenAuth('login') : onOpenWalletModal())}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 transition-all"
          >
            Se Connecter
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 1: CLIENT HOME */}
      {/* ========================================================================= */}
      {currentUser && currentSubTab === 'client_home' && (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/40 border border-sky-500/20 p-6 sm:p-8">
            <div className="max-w-2xl space-y-3 relative z-10">
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/30 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Plateforme Officielle Certifiée</span>
              </span>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-100 tracking-tight leading-tight">
                Débloquez votre smartphone en toute simplicité.
              </h2>

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Réseau tous opérateurs (Orange, MTN, Moov, SFR, AT&T), contournement FRP Google ou bypass iCloud. 
                Paiement instantané par Mobile Money (MTN, Moov, Wave) ou Carte Bancaire.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onNavigateSubTab('client_imei')}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-sky-500/25 transition-all"
                >
                  <Search className="w-4 h-4 stroke-[2.5]" />
                  <span>Tester mon IMEI Gratuitement</span>
                </button>

                <button
                  onClick={() => onNavigateSubTab('client_services')}
                  className="bg-slate-800/90 hover:bg-slate-800 text-slate-200 font-semibold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 border border-slate-700 transition-all"
                >
                  <span>Voir tous les tarifs</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </div>
          </div>

          {/* User Quick Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 block">Mon Portefeuille</span>
                <span className="text-lg font-bold text-slate-100 font-['JetBrains_Mono']">
                  {currentUser ? `${currentUser.wallet_balance.toLocaleString('fr-FR')} XOF` : '0 XOF'}
                </span>
              </div>
              <button
                onClick={onOpenWalletModal}
                className="p-2 rounded-xl bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 border border-sky-500/30 text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Recharger</span>
              </button>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 block">Déblocages Effectués</span>
                <span className="text-lg font-bold text-slate-100 font-['JetBrains_Mono']">
                  {orders.length}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {orders.length > 0 ? `${Math.round((orders.filter(o => o.status === 'COMPLETED').length / orders.length) * 100)}% Réussi` : '0%'}
              </span>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-400 block">Assistance Rapide</span>
                <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 mt-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                  Technicien Disponible
                </span>
              </div>
              <button
                onClick={onOpenChat}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-bold"
              >
                Discuter
              </button>
            </div>
          </div>

          {/* Active Promos & Vouchers Section */}
          {promos.length > 0 && (
            <div className="bg-gradient-to-br from-slate-900/90 via-slate-900 to-amber-950/30 border border-amber-500/20 rounded-3xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30 shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-black text-slate-100">
                        Codes Promo & Offres Spéciales Actives
                      </h3>
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 shadow-sm font-['JetBrains_Mono']">
                        TOTAL : {promos.length} OFFRE{promos.length > 1 ? 'S' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Utilisez ces codes lors de vos commandes ou rechargements (Défilez vers la droite ➡️)
                    </p>
                  </div>
                </div>

                {/* Navigation Scroll Buttons */}
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (clientPromosScrollRef.current) {
                        clientPromosScrollRef.current.scrollBy({ left: -320, behavior: 'smooth' });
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
                      if (clientPromosScrollRef.current) {
                        clientPromosScrollRef.current.scrollBy({ left: 320, behavior: 'smooth' });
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
                ref={clientPromosScrollRef}
                className="flex items-stretch gap-4 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-amber-500/30 scrollbar-track-slate-950 scroll-smooth"
              >
                {promos.map(p => (
                  <div 
                    key={p.id}
                    className="w-full md:w-[calc(33.333%-0.75rem)] min-w-[100%] md:min-w-[calc(33.333%-0.75rem)] shrink-0 snap-start p-4 bg-slate-950/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl space-y-3 transition-all flex flex-col justify-between shadow-lg"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {p.is_flash_sale ? (p.flash_badge_text || 'VENTE FLASH') : (
                            p.type === 'WALLET_VOUCHER' ? 'VOUCHER PORTEFEUILLE' :
                            p.type === 'DEPOSIT_BOOST' ? 'BOOST RECHARGE' :
                            p.type === 'MYSTERY_BOX' ? 'BOÎTE MYSTÈRE' : 'RÉDUCTION'
                          )}
                        </span>
                        {p.expires_at && (
                          advSettings.flashSalesCountdownEnabled && p.is_flash_sale ? (
                            <FlashCountdownTimer expiresAt={p.expires_at} compact />
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Expire le {new Date(p.expires_at).toLocaleDateString('fr-FR')}</span>
                            </span>
                          )
                        )}
                      </div>

                      <h4 className="text-xs font-bold text-slate-100">{p.title}</h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{p.description}</p>
                    </div>

                    <div className="pt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/80">
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 border border-amber-500/30 rounded-lg">
                        <Tag className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-xs font-bold text-amber-300 font-['JetBrains_Mono'] tracking-wider">
                          {p.code}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(p.code)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition-all"
                        >
                          {copiedCode === p.code ? (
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
                              onNavigateSubTab('client_wallet');
                            } else {
                              onNavigateSubTab('client_services');
                            }
                          }}
                          className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-amber-500/10"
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

          {/* Last Order Preview or Action Guide */}
          {lastOrder ? (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-sky-400" />
                  <span>Dernière Commande Réalisée</span>
                </h3>
                <button
                  onClick={() => onNavigateSubTab('client_orders')}
                  className="text-xs text-sky-400 hover:underline font-semibold"
                >
                  Voir toutes mes commandes →
                </button>
              </div>

              <div className="p-4 bg-slate-950/70 border border-slate-800/80 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-100">{lastOrder.service_name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      lastOrder.status === 'COMPLETED'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-400 animate-pulse'
                    }`}>
                      {lastOrder.status === 'COMPLETED' ? 'Terminé avec succès' : 'Traitement en cours (2-6 min)'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-['JetBrains_Mono']">
                    Appareil IMEI : {lastOrder.imei_or_sn}
                  </p>
                </div>

                {lastOrder.result_data?.code ? (
                  <div className="flex items-center gap-2 bg-slate-900 border border-emerald-500/40 rounded-xl px-3.5 py-2">
                    <div className="text-left">
                      <span className="text-[10px] text-slate-400 block">Votre Code de Déblocage NCK :</span>
                      <span className="text-sm font-bold text-emerald-400 font-['JetBrains_Mono']">
                        {lastOrder.result_data.code}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopy(lastOrder.result_data?.code)}
                      className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                      title="Copier le code"
                    >
                      {copiedCode === lastOrder.result_data?.code ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20 font-semibold">
                    <Clock className="w-4 h-4" />
                    <span>Calcul du code en cours...</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-center space-y-2">
              <Smartphone className="w-10 h-10 text-slate-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-200">Aucun déblocage pour le moment</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Tapez <strong className="text-slate-300 font-['JetBrains_Mono']">*#06#</strong> sur votre téléphone pour obtenir votre numéro IMEI et lancer le diagnostic gratuit.
              </p>
              <button
                onClick={() => onNavigateSubTab('client_imei')}
                className="mt-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 shadow-md shadow-sky-500/20"
              >
                <span>Tester mon téléphone</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: CLIENT IMEI CHECKER */}
      {/* ========================================================================= */}
      {currentUser && currentSubTab === 'client_imei' && (
        <div className="space-y-4">
          <ImeiChecker
            currency={currency}
            onSelectService={(service, imei) => onOpenOrderModal(service, imei)}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: CLIENT SERVICES */}
      {/* ========================================================================= */}
      {currentSubTab === 'client_services' && (
        <div className="space-y-4">
          <ServicesCatalog
            services={services}
            currency={currency}
            onSelectService={(srv) => onOpenOrderModal(srv)}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: CLIENT ORDERS */}
      {/* ========================================================================= */}
      {currentUser && currentSubTab === 'client_orders' && (
        <div className="space-y-4">
          <OrdersDashboard 
            orders={orders} 
            currency={currency} 
            currentUser={currentUser}
            onOrderUpdated={(updated) => setOrders(prev => prev.map(o => o.id === updated.id ? updated : o))}
            onNavigateToServices={() => onNavigateSubTab('client_services')}
            onNavigateTab={onNavigateSubTab}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: CLIENT WALLET & PAYMENTS */}
      {/* ========================================================================= */}
      {currentSubTab === 'client_wallet' && (
        <div className="space-y-4">
          {currentUser ? (
            <WalletView
              user={currentUser}
              transactions={transactions}
              onOpenRechargeModal={onOpenWalletModal}
              currency={currency}
              onBalanceUpdated={onBalanceUpdated}
            />
          ) : (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto my-8 shadow-2xl">
              <div className="w-14 h-14 rounded-2xl bg-sky-500/10 text-sky-400 flex items-center justify-center mx-auto border border-sky-500/20">
                <Wallet className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-100">Accès au Portefeuille</h3>
                <p className="text-xs text-slate-400">Veuillez vous connecter pour consulter votre solde, l'historique de vos dépôts et recharger votre compte par Mobile Money.</p>
              </div>
              <button
                onClick={onOpenWalletModal}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 transition-all"
              >
                Se Connecter / Recharger
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB: CLIENT REWARDS, REFERRAL & VIP CASHBACK */}
      {currentUser && currentSubTab === 'client_rewards' && (
        <LoyaltyReferralView
          currentUser={currentUser}
          currency={currency}
          onOpenAuth={(mode) => (onOpenAuth ? onOpenAuth(mode) : onOpenWalletModal())}
          onOpenWalletModal={onOpenWalletModal}
          onUserUpdated={onUserUpdated}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: CLIENT SUPPORT */}
      {/* ========================================================================= */}
      {currentSubTab === 'client_support' && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mx-auto">
              <HelpCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-100">Assistance Clientèle 24h/24 & 7j/7</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Notre intelligence artificielle formée aux déblocages GSM et nos techniciens certifiés sont là pour vous guider étape par étape.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <button
                onClick={onOpenChat}
                className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-sky-500/20"
              >
                <Sparkles className="w-4 h-4 stroke-[2.5]" />
                <span>Ouvrir le Chat d'Aide</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
