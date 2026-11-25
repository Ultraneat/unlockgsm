import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Search, 
  Zap, 
  ShieldCheck, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Lock, 
  CreditCard, 
  Headphones, 
  HelpCircle, 
  ChevronRight,
  Cpu,
  KeyRound,
  Download,
  Flame,
  Award,
  Gift,
  X,
  Tag,
  Copy,
  Check,
  Timer,
  Usb
} from 'lucide-react';
import { ServiceItem, UserProfile, PromoCode } from '../types';
import { useTranslation } from '../i18n/LanguageContext';
import { api } from '../services/api';
import { FlashCountdownTimer } from './FlashCountdownTimer';

interface HomePageProps {
  services: ServiceItem[];
  currency: 'XOF' | 'USD';
  currentUser: UserProfile | null;
  onNavigateTab: (tab: string) => void;
  onOpenOrderModal: (service: ServiceItem, imei?: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  services,
  currency,
  currentUser,
  onNavigateTab,
  onOpenOrderModal,
  onOpenAuth,
}) => {
  const { t } = useTranslation();
  const [quickImei, setQuickImei] = useState('');
  const [imeiError, setImeiError] = useState<string | null>(null);
  const [cryptoBonusPercent, setCryptoBonusPercent] = useState<number>(3);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [showPromoBanner, setShowPromoBanner] = useState<boolean>(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [flashCountdownEnabled, setFlashCountdownEnabled] = useState<boolean>(true);
  const [liveStats, setLiveStats] = useState<{
    completedOrders: number;
    activeServices: number;
    activeRentalOffers: number;
  }>({ completedOrders: 0, activeServices: services.length, activeRentalOffers: 0 });

  useEffect(() => {
    // Fetch platform settings for dynamic crypto bonus rate
    api.getPlatformSettings()
      .then(s => {
        if (typeof s.cryptoBonusPercent === 'number') {
          setCryptoBonusPercent(s.cryptoBonusPercent);
        }
        if (s.advantageSettings) {
          setFlashCountdownEnabled(Boolean(s.advantageSettings.flashSalesCountdownEnabled));
        }
      })
      .catch(console.error);

    api.getAdvantageSettings()
      .then(res => {
        setFlashCountdownEnabled(Boolean(res.advantageSettings.flashSalesCountdownEnabled));
      })
      .catch(() => {});

    api.getPublicStats()
      .then(st => {
        setLiveStats({
          completedOrders: st.completedOrders || 0,
          activeServices: st.activeServices || services.length,
          activeRentalOffers: st.activeRentalOffers || 0,
        });
      })
      .catch(() => {});

    // Fetch active promos for homepage notification banner
    api.getPromoCodes()
      .then(data => {
        setPromos(data.filter(p => p.is_active));
      })
      .catch(console.error);
  }, [services.length]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const bonusText = cryptoBonusPercent > 0 ? `(+${cryptoBonusPercent}% Bonus)` : '';

  const handleQuickImeiCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanImei = quickImei.replace(/\D/g, '');
    if (cleanImei.length < 14 || cleanImei.length > 15) {
      setImeiError('Veuillez saisir un numéro IMEI valide à 14 ou 15 chiffres (*#06# sur votre téléphone)');
      return;
    }
    setImeiError(null);
    onNavigateTab('client_imei');
  };

  const topServices = services.slice(0, 6);

  const brands = [
    { name: 'Apple iPhone', count: '14/15/16 Pro Max' },
    { name: 'Samsung Galaxy', count: 'S24 / Z Flip / A-Series' },
    { name: 'Xiaomi & Redmi', count: 'HyperOS & MIUI' },
    { name: 'Tecno & Infinix', count: 'FRP & MDM Instantané' },
    { name: 'Huawei & Honor', count: 'Kirin & Qualcomm' },
    { name: 'Google Pixel', count: 'Pixel 7/8/9 Pro' },
    { name: 'Oppo & Realme', count: 'ColorOS Bypass' },
    { name: 'Motorola', count: 'Fastboot & EDL' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      
      {/* 0. ANIMATED PROMO NOTIFICATION BANNER */}
      {showPromoBanner && promos.length > 0 && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-emerald-600 p-[1.5px] shadow-xl shadow-amber-500/10 animate-bounce-subtle">
          <div className="bg-slate-950/95 rounded-[14px] p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 relative z-10 backdrop-blur-md">
            
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0 animate-pulse">
                <Gift className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 shadow-sm font-['JetBrains_Mono']">
                    {promos[0].flash_badge_text || 'NOUVELLE OFFRE FLASH'}
                  </span>
                  <span className="text-xs font-bold text-slate-100 truncate">
                    {promos[0].title}
                  </span>
                  {flashCountdownEnabled && promos[0].is_flash_sale && promos[0].expires_at && (
                    <FlashCountdownTimer expiresAt={promos[0].expires_at} compact />
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                  {promos[0].description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-slate-800/80 pt-2 sm:pt-0">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-amber-500/40 rounded-xl">
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-bold text-amber-300 font-['JetBrains_Mono'] tracking-wider">
                  {promos[0].code}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleCopyCode(promos[0].code)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95"
              >
                {copiedCode === promos[0].code ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Copié !</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copier le Code</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowPromoBanner(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors ml-1"
                title="Fermer la notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 border border-emerald-500/20 p-6 sm:p-10 lg:p-12 shadow-2xl">
        {/* Glow ambient background elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl space-y-6">
          
          {/* Top Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold shadow-inner flex-wrap">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Serveur NCK & GSM n°1 en Afrique & International</span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span className="hidden sm:inline text-slate-300 font-normal">
              Paiements : Mobile Money (MTN, Moov, Orange, Wave, Celtiis), Cartes & Crypto USDT {bonusText}
            </span>
          </div>

          {/* Main Title */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-slate-100 tracking-tight leading-tight">
            {t('home.heroTitle')}
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('home.heroSubtitle')}
          </p>

          {/* Quick IMEI Check Bar right inside Hero */}
          <div className="pt-2 max-w-2xl">
            <form onSubmit={handleQuickImeiCheck} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={15}
                  value={quickImei}
                  onChange={(e) => {
                    setQuickImei(e.target.value.replace(/\D/g, ''));
                    if (imeiError) setImeiError(null);
                  }}
                  placeholder={t('home.checkImeiPlaceholder')}
                  className="w-full bg-slate-950/80 border border-slate-700 hover:border-emerald-500/50 focus:border-emerald-500 rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-slate-100 font-['JetBrains_Mono'] placeholder:text-slate-500 transition-all outline-none"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all shrink-0"
              >
                <Zap className="w-4 h-4 fill-slate-950 stroke-[2.5]" />
                <span>{t('home.instantCheck')}</span>
              </button>
            </form>

            {imeiError && (
              <p className="mt-2 text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                <span>⚠️ {imeiError}</span>
              </p>
            )}

            <p className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
              <span>💡 Astuce : Tapez <strong className="text-emerald-300 font-mono">*#06#</strong> sur le clavier d'appel de votre téléphone pour afficher l'IMEI.</span>
            </p>
          </div>

          {/* Quick Navigation Badges */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigateTab('client_services')}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-all"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('nav.catalog')}</span>
            </button>

            <button
              onClick={() => onNavigateTab('client_imei')}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-all"
            >
              <Search className="w-3.5 h-3.5 text-sky-400" />
              <span>{t('nav.imeiChecker')}</span>
            </button>

            <button
              onClick={() => onNavigateTab('rentals')}
              className="px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-bold flex items-center gap-1.5 border border-cyan-500/40 transition-all"
            >
              <Timer className="w-3.5 h-3.5 text-cyan-300" />
              <span>Louer une Licence dès 10 min</span>
            </button>

            <button
              onClick={() => onNavigateTab('client_support')}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-all"
            >
              <Headphones className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('nav.support')}</span>
            </button>
          </div>

        </div>
      </section>

      {/* 2. STATS BAR */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-base sm:text-xl font-black text-slate-100 font-['JetBrains_Mono'] whitespace-nowrap">99.8%</p>
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold truncate">{t('home.successRate')}</p>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
            <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-base sm:text-xl font-black text-slate-100 font-['JetBrains_Mono'] whitespace-nowrap">&lt; 10 min</p>
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold truncate">{t('home.processingTime')}</p>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
            <CreditCard className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-black text-slate-100 font-['JetBrains_Mono'] leading-tight">MoMo, CB & Crypto</p>
            <p className="text-[10px] sm:text-[11px] text-emerald-400 font-semibold mt-0.5 truncate">
              USDT Web3 {bonusText}, MTN, Moov, Orange, Wave, Celtiis, CB
            </p>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
            <Award className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-base sm:text-xl font-black text-slate-100 font-['JetBrains_Mono'] whitespace-nowrap leading-none">
              {liveStats.completedOrders > 0
                ? liveStats.completedOrders.toLocaleString('fr-FR')
                : `${liveStats.activeServices || services.length} Services`}
            </p>
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold truncate mt-1">
              {liveStats.completedOrders > 0 ? 'Commandes Traitées (En Direct)' : 'Catalogue GSM & Licences Actives'}
            </p>
          </div>
        </div>
      </section>

      {/* 3. SUPPORTED BRANDS MARQUEE */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span>Marques & Constructeurs Pris en Charge</span>
          </h3>
          <span className="text-[11px] text-emerald-400 font-mono font-bold">Tous Modèles Couverts (Anciens & Récents)</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {brands.map((b, idx) => (
            <div 
              key={idx}
              className="p-3 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl transition-colors flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-bold text-slate-200">{b.name}</p>
                <p className="text-[10px] text-slate-400">{b.count}</p>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400/80" />
            </div>
          ))}
        </div>
      </section>

      {/* 4. TOP SERVICES SHOWCASE */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-100 flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <span>Services les Plus Populaires</span>
            </h2>
            <p className="text-xs text-slate-400">Déblocages réseau instantanés et déverrouillages de sécurité certifiés</p>
          </div>

          <button
            onClick={() => onNavigateTab('client_services')}
            className="text-xs text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1"
          >
            <span>Voir tout le catalogue ({services.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {topServices.map((service) => {
            const priceDisplay = currency === 'XOF'
              ? `${service.priceXOF.toLocaleString('fr-FR')} XOF`
              : `$${(service.priceXOF / 615).toFixed(2)} USD`;

            return (
              <div
                key={service.id}
                className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-4 flex flex-col justify-between space-y-4 transition-all group shadow-sm hover:shadow-emerald-950/20"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {service.category}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{service.estimatedTime || '1 - 30 min'}</span>
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">
                    {service.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">{t('home.priceFrom')}</span>
                    <span className="text-sm font-bold text-emerald-400 font-['JetBrains_Mono']">
                      {priceDisplay}
                    </span>
                  </div>

                  <button
                    onClick={() => onOpenOrderModal(service)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
                  >
                    <span>{t('home.orderNow')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4B. LOCATION EXPRESS DÈS 10 MINUTES SHOWCASE */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-cyan-950/35 border border-cyan-500/30 p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-300">
              <Timer className="w-4 h-4 text-cyan-400" />
              <span>Location Flash & Serveurs GSM — Micro-Sessions dès 10 Minutes</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
              Louez UnlockTool, TSM PRO, Pandora ou Chimera uniquement le temps de votre réparation.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Choisissez <strong className="text-cyan-300 font-['JetBrains_Mono'] tabular-nums">10 min, 20 min, 30 min, 1h, 2h</strong> via Pont USB Cloud instantané ou <strong className="text-emerald-300 font-['JetBrains_Mono'] tabular-nums">6h à 7 jours</strong>. Le chronomètre démarre uniquement quand vos pilotes sont prêts, avec bonus Cashback si vous terminez avant l'heure.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('rentals')}
            className="px-5 py-3 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition-all shrink-0 self-start lg:self-center whitespace-nowrap"
          >
            <Usb className="w-4 h-4 stroke-[2.5]" />
            <span>Ouvrir l'Espace Location</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {[
            { name: 'UnlockTool', tag: 'Dès 10 min • USB Cloud', price: '500 XOF' },
            { name: 'TSM Tool PRO', tag: 'Dès 10 min • Direct / USB', price: '450 XOF' },
            { name: 'Pandora Digital', tag: 'Dès 10 min • MTK/Unisoc', price: '800 XOF' },
            { name: 'Chimera Tool PRO', tag: 'Dès 10 min • Bridge Pro', price: '1 200 XOF' },
            { name: 'Borneo Schematics', tag: '10 min à 7 jours • PCB', price: '400 XOF' },
          ].map((tool) => (
            <button
              key={tool.name}
              type="button"
              onClick={() => onNavigateTab('rentals')}
              className="text-left p-3.5 rounded-2xl bg-slate-950/75 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-all group"
            >
              <p className="text-xs font-extrabold text-slate-100 group-hover:text-cyan-300 truncate">{tool.name}</p>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{tool.tag}</p>
              <p className="text-xs font-black text-cyan-300 font-['JetBrains_Mono'] tabular-nums mt-2">{tool.price}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 5. HOW IT WORKS 3-STEP GUIDE */}
      <section className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center max-w-lg mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Processus Automatisé</span>
          <h2 className="text-xl font-black text-slate-100">Comment débloquer votre téléphone en 3 étapes ?</h2>
          <p className="text-xs text-slate-400">Simple, rapide et sans risque pour votre garantie constructeur.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 font-black text-sm">
              1
            </div>
            <h3 className="text-sm font-bold text-slate-200">Tapez *#06#</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Récupérez le numéro IMEI à 15 chiffres affiché sur votre écran et vérifiez son statut sur notre plateforme.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 font-black text-sm">
              2
            </div>
            <h3 className="text-sm font-bold text-slate-200">Validez la Commande</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sélectionnez le service adapté et payez par Mobile Money (MTN, Moov, Orange, Wave, Celtiis), Carte Bancaire ou Crypto USDT {bonusText} en toute sécurité.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black text-sm">
              3
            </div>
            <h3 className="text-sm font-bold text-slate-200">Recevez votre Code NCK</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Votre code de déblocage réseau ou fichier de contournement vous est livré automatiquement sur votre tableau de bord.
            </p>
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION FOR TECHNICIANS & GUESTS */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-950/50 via-slate-900 to-sky-950/50 border border-emerald-500/30 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center sm:text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Espace Ateliers & Dépanneurs GSM
          </span>
          <h3 className="text-lg sm:text-xl font-black text-slate-100">
            {t('home.proCtaTitle')}
          </h3>
          <p className="text-xs text-slate-300 max-w-xl">
            {t('home.proCtaSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!currentUser ? (
            <button
              onClick={() => onOpenAuth('register')}
              className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition-all"
            >
              {t('home.proCtaButton')}
            </button>
          ) : (
            <button
              onClick={() => onNavigateTab('client_services')}
              className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition-all"
            >
              {t('home.orderNow')}
            </button>
          )}
        </div>
      </section>

    </div>
  );
};
