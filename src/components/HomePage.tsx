import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Zap,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Tag,
  Copy,
  Check,
  X,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { ServiceItem, UserProfile, PromoCode } from '../types';
import { useTranslation } from '../i18n/LanguageContext';
import { api } from '../services/api';
import { FlashCountdownTimer } from './FlashCountdownTimer';
import heroAtelierImage from '../assets/images/hero_gsm_atelier_1795814550766.jpg';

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
  const [heroImgError, setHeroImgError] = useState<boolean>(false);
  const popularScrollRef = useRef<HTMLDivElement>(null);
  const isAutoPausedRef = useRef<boolean>(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [liveStats, setLiveStats] = useState<{
    completedOrders: number;
    activeServices: number;
    activeRentalOffers: number;
  }>({ completedOrders: 0, activeServices: services.length, activeRentalOffers: 0 });

  useEffect(() => {
    api
      .getPlatformSettings()
      .then((s) => {
        if (typeof s.cryptoBonusPercent === 'number') {
          setCryptoBonusPercent(s.cryptoBonusPercent);
        }
        if (s.advantageSettings) {
          setFlashCountdownEnabled(Boolean(s.advantageSettings.flashSalesCountdownEnabled));
        }
      })
      .catch(console.error);

    api
      .getAdvantageSettings()
      .then((res) => {
        setFlashCountdownEnabled(Boolean(res.advantageSettings.flashSalesCountdownEnabled));
      })
      .catch(() => {});

    api
      .getPublicStats()
      .then((st) => {
        setLiveStats({
          completedOrders: st.completedOrders || 0,
          activeServices: st.activeServices || services.length,
          activeRentalOffers: st.activeRentalOffers || 0,
        });
      })
      .catch(() => {});

    if (currentUser) {
      api
        .getPromoCodes()
        .then((data) => {
          setPromos(data.filter((p) => p.is_active));
        })
        .catch(console.error);
    } else {
      setPromos([]);
    }
  }, [services.length, currentUser?.id]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const bonusText = cryptoBonusPercent > 0 ? `+${cryptoBonusPercent}% Bonus USDT` : '';

  const handleQuickImeiCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    const cleanImei = quickImei.replace(/\D/g, '');
    if (cleanImei.length < 14 || cleanImei.length > 15) {
      setImeiError(
        'Veuillez saisir un numéro IMEI valide à 14 ou 15 chiffres (*#06# sur votre téléphone)'
      );
      return;
    }
    setImeiError(null);
    onNavigateTab('client_imei');
  };

  const topServices = services.slice(0, 6);

  const pausePopularAutoScroll = () => {
    isAutoPausedRef.current = true;
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  };

  const schedulePopularAutoResume = (delayMs = 2500) => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = setTimeout(() => {
      isAutoPausedRef.current = false;
    }, delayMs);
  };

  const scrollPopularManual = (direction: 'left' | 'right') => {
    const el = popularScrollRef.current;
    if (!el) return;
    pausePopularAutoScroll();
    const step = Math.max(240, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
    schedulePopularAutoResume(3200);
  };

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || topServices.length <= 1) return;

    let rafId = 0;
    let lastTime = 0;
    let pixelAcc = 0;
    let pauseAtEndUntil = 0;
    let waitingReset = false;

    const tick = (now: number) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const el = popularScrollRef.current;
      if (el && window.innerWidth < 768 && !isAutoPausedRef.current) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 8) {
          if (waitingReset) {
            if (now >= pauseAtEndUntil) {
              el.scrollLeft = 0;
              waitingReset = false;
              pixelAcc = 0;
            }
          } else if (el.scrollLeft >= maxScroll - 1) {
            waitingReset = true;
            pauseAtEndUntil = now + 1300;
            pixelAcc = 0;
          } else {
            pixelAcc += dt * 36;
            if (pixelAcc >= 1) {
              const stepPx = Math.floor(pixelAcc);
              pixelAcc -= stepPx;
              el.scrollLeft += stepPx;
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [topServices.length]);

  const brands = [
    { name: 'Apple iPhone', count: '14 / 15 / 16 Pro Max' },
    { name: 'Samsung Galaxy', count: 'S24 / Z Flip / Série A' },
    { name: 'Xiaomi & Redmi', count: 'HyperOS & MIUI' },
    { name: 'Tecno & Infinix', count: 'FRP & MDM Instantané' },
    { name: 'Huawei & Honor', count: 'Kirin & Qualcomm' },
    { name: 'Google Pixel', count: 'Pixel 7 / 8 / 9 Pro' },
    { name: 'Oppo & Realme', count: 'ColorOS Bypass' },
    { name: 'Motorola', count: 'Fastboot & EDL' },
  ];

  const featuredRentals = [
    { name: 'UnlockTool', scope: 'Dès 10 min · Déblocage multi-marques', price: '500 XOF' },
    { name: 'TSM Tool PRO', scope: 'Dès 10 min · FRP & MDM Direct', price: '450 XOF' },
    { name: 'Pandora Digital', scope: 'Dès 10 min · MTK & Unisoc', price: '800 XOF' },
    { name: 'Chimera Tool PRO', scope: 'Dès 10 min · Atelier avancé', price: '1 200 XOF' },
    { name: 'Borneo Schematics', scope: '10 min à 7 jours · Schémas PCB', price: '400 XOF' },
  ];

  return (
    <div className="space-y-12 sm:space-y-14 animate-in fade-in duration-300 pb-12">
      {/* 0. SLEEK PROMO STRIP (Authenticated Users Only) */}
      {currentUser && showPromoBanner && promos.length > 0 && (
        <div className="rounded-xl bg-[#111318] border border-white/[0.1] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Tag className="w-4 h-4 text-[#E5B869] shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#E5B869]">
                  {promos[0].flash_badge_text || 'Offre active'}
                </span>
                <span className="text-white/20">·</span>
                <span className="text-xs font-semibold text-[#F4F5F7] truncate">
                  {promos[0].title}
                </span>
                {flashCountdownEnabled && promos[0].is_flash_sale && promos[0].expires_at && (
                  <FlashCountdownTimer expiresAt={promos[0].expires_at} compact />
                )}
              </div>
              <p className="text-xs text-[#9CA3AF] mt-0.5 line-clamp-1">
                {promos[0].description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end border-t sm:border-t-0 border-white/[0.07] pt-2.5 sm:pt-0">
            <span className="px-2.5 py-1 rounded-md bg-[#090A0D] border border-white/[0.1] text-xs font-semibold text-[#E5B869] font-mono-tabular tracking-wider">
              {promos[0].code}
            </span>

            <button
              type="button"
              onClick={() => handleCopyCode(promos[0].code)}
              className="px-3 py-1.5 rounded-lg bg-[#E5B869] hover:bg-amber-300 text-[#090A0D] font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedCode === promos[0].code ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Copié</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copier</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPromoBanner(false)}
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-[#9CA3AF] hover:text-[#F4F5F7] transition-colors cursor-pointer"
              title="Fermer la notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 1. ASYMMETRIC FLAGSHIP HERO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left Column: Editorial Copy & IMEI Action */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6 min-w-0">
          <div className="space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-400">
              Serveur GSM &amp; Atelier Logiciel · Afrique &amp; International
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[3.05rem] font-bold text-[#F4F5F7] tracking-[-0.03em] leading-[1.07]">
              {t('home.heroTitle')}
            </h1>

            <p className="text-sm sm:text-base text-[#9CA3AF] max-w-xl leading-relaxed">
              {t('home.heroSubtitle')}
            </p>
          </div>

          {/* Quick IMEI Search Bar */}
          <div className="max-w-xl space-y-2.5 pt-1">
            <form
              onSubmit={handleQuickImeiCheck}
              className="bg-[#111318] border border-white/[0.1] focus-within:border-emerald-500/60 rounded-xl p-1.5 flex flex-col sm:flex-row gap-2 transition-colors"
            >
              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  maxLength={15}
                  value={quickImei}
                  onChange={(e) => {
                    setQuickImei(e.target.value.replace(/\D/g, ''));
                    if (imeiError) setImeiError(null);
                  }}
                  placeholder={t('home.checkImeiPlaceholder')}
                  className="w-full bg-transparent pl-9 pr-3 py-2.5 text-sm text-[#F4F5F7] font-mono-tabular placeholder:text-[#6B7280] outline-none"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-4 h-4 stroke-[2.25]" />
                <span>{t('home.instantCheck')}</span>
              </button>
            </form>

            {imeiError && (
              <p className="text-xs font-medium text-rose-400">{imeiError}</p>
            )}

            <p className="text-xs text-[#6B7280]">
              Astuce : composez{' '}
              <span className="text-[#D1D5DB] font-mono-tabular font-semibold">*#06#</span> sur
              votre appareil pour afficher l&apos;IMEI instantanément.
            </p>
          </div>

          {/* Quiet Editorial Links (Horizontal Scrollable Row on Mobile) */}
          <div className="pt-2.5 pb-2.5 flex flex-nowrap items-center gap-x-5 sm:gap-x-6 overflow-x-auto tab-scrollbar touch-scroll border-t border-white/[0.07] min-w-0 w-full">
            <button
              onClick={() => onNavigateTab('client_services')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F5F7] hover:text-emerald-400 transition-colors py-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t('nav.catalog')}</span>
              <ChevronRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            </button>

            <button
              onClick={() => onNavigateTab('rentals')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F5F7] hover:text-emerald-400 transition-colors py-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Louer un outil dès 10 min</span>
              <ChevronRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            </button>

            <button
              onClick={() => onNavigateTab('client_support')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#F4F5F7] transition-colors py-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t('nav.support')}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Right Column: Framed Hardware Atelier Visual */}
        <div className="lg:col-span-5">
          <div className="relative h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-white/[0.1] bg-[#111318] flex flex-col justify-end">
            {!heroImgError ? (
              <img
                src={heroAtelierImage}
                alt="Atelier matériel et outils GSM NextGenUnlock"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#171A21] via-[#111318] to-[#090A0D] flex items-center justify-center">
                <Smartphone className="w-16 h-16 text-emerald-500/30" />
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-[#090A0D]/55 to-transparent" />

            <div className="relative z-10 p-6 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Livraison automatisée &amp; paiements certifiés</span>
              </div>
              <p className="text-xs text-[#D1D5DB] leading-relaxed">
                MTN, Moov, Orange, Wave, Celtiis, Cartes Bancaires &amp; Crypto USDT{' '}
                {bonusText && (
                  <span className="text-[#E5B869] font-medium">({bonusText})</span>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HAIRLINE 4-COLUMN METRIC STRIP */}
      <section className="bg-[#111318] border border-white/[0.08] rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="p-5 sm:p-6 space-y-1">
          <p className="text-xl sm:text-2xl font-semibold text-[#F4F5F7] font-mono-tabular">
            99.8%
          </p>
          <p className="text-xs text-[#9CA3AF]">{t('home.successRate')}</p>
        </div>

        <div className="p-5 sm:p-6 space-y-1">
          <p className="text-xl sm:text-2xl font-semibold text-[#F4F5F7] font-mono-tabular">
            &lt; 10 min
          </p>
          <p className="text-xs text-[#9CA3AF]">{t('home.processingTime')}</p>
        </div>

        <div className="p-5 sm:p-6 space-y-1">
          <p className="text-base sm:text-lg font-semibold text-[#F4F5F7] font-display">
            MoMo, CB &amp; USDT
          </p>
          <p className="text-xs text-[#9CA3AF] truncate">
            {bonusText ? `${bonusText} · Mobile Money & Cartes` : 'Mobile Money, Cartes & Web3'}
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-1">
          <p className="text-xl sm:text-2xl font-semibold text-emerald-400 font-mono-tabular">
            {liveStats.completedOrders > 0
              ? liveStats.completedOrders.toLocaleString('fr-FR')
              : `${liveStats.activeServices || services.length}`}
          </p>
          <p className="text-xs text-[#9CA3AF]">
            {liveStats.completedOrders > 0
              ? 'Commandes traitées en direct'
              : 'Services GSM actifs'}
          </p>
        </div>
      </section>

      {/* 3. ASYMMETRIC BENTO: LOCATION EXPRESS & CONSTRUCTEURS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Feature (7 cols): Rental Showcase */}
        <div className="lg:col-span-7 bg-[#111318] border border-white/[0.08] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400">
                Location Express · Dès 10 minutes
              </span>
              <span className="text-xs text-[#9CA3AF] font-mono-tabular">10 min – 7 jours</span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F5F7] tracking-tight">
              Louez vos logiciels GSM uniquement le temps de l&apos;intervention.
            </h2>

            <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
              Réservez une session de{' '}
              <span className="text-[#F4F5F7] font-mono-tabular">10 min à 7 jours</span> selon vos
              besoins. Le décompte démarre uniquement à l&apos;activation de votre accès, avec
              cashback fidélité si vous libérez la session plus tôt.
            </p>
          </div>

          <div className="border-t border-white/[0.08] divide-y divide-white/[0.06]">
            {featuredRentals.map((tool) => (
              <button
                key={tool.name}
                type="button"
                onClick={() => onNavigateTab('rentals')}
                className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] px-2 -mx-2 rounded-lg transition-colors group cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F4F5F7] group-hover:text-emerald-400 transition-colors">
                    {tool.name}
                  </p>
                  <p className="text-xs text-[#9CA3AF] truncate">{tool.scope}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-semibold text-emerald-400 font-mono-tabular">
                    {tool.price}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#6B7280] group-hover:text-emerald-400 transition-colors" />
                </div>
              </button>
            ))}
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab('rentals')}
              className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Ouvrir l&apos;Espace Location</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Companion (5 cols): Supported Manufacturers */}
        <div className="lg:col-span-5 bg-[#111318] border border-white/[0.08] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
              Compatibilité matérielle
            </span>
            <h2 className="font-display text-xl font-bold text-[#F4F5F7] tracking-tight">
              Constructeurs couverts
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Prise en charge complète des générations récentes et modèles précédents.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {brands.map((b) => (
              <div
                key={b.name}
                className="p-3 bg-[#090A0D] border border-white/[0.07] rounded-xl space-y-0.5"
              >
                <p className="text-xs font-semibold text-[#F4F5F7]">{b.name}</p>
                <p className="text-[11px] text-[#9CA3AF] truncate">{b.count}</p>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-white/[0.07] flex items-center justify-between">
            <span className="text-xs text-[#9CA3AF]">Tester la compatibilité d&apos;un modèle</span>
            <button
              onClick={() => onNavigateTab('client_imei')}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Vérif IMEI</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. POPULAR SERVICES GRID (Desktop Grid + Mobile Horizontal Auto & Manual Scroll) */}
      <section className="space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F5F7] tracking-tight">
              Services les plus populaires
            </h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF]">
              Déblocages réseau et déverrouillages logiciels certifiés.
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <button
              onClick={() => onNavigateTab('client_services')}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Voir tout le catalogue ({services.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => scrollPopularManual('left')}
                aria-label="Défiler les services vers la gauche"
                className="w-9 h-9 rounded-lg bg-[#111318] hover:bg-[#171A21] border border-white/[0.1] text-[#D1D5DB] flex items-center justify-center active:scale-95 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollPopularManual('right')}
                aria-label="Défiler les services vers la droite"
                className="w-9 h-9 rounded-lg bg-[#111318] hover:bg-[#171A21] border border-white/[0.1] text-[#D1D5DB] flex items-center justify-center active:scale-95 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={popularScrollRef}
          onTouchStart={pausePopularAutoScroll}
          onTouchEnd={() => schedulePopularAutoResume(2500)}
          onTouchCancel={() => schedulePopularAutoResume(2500)}
          onPointerDown={pausePopularAutoScroll}
          onPointerUp={() => schedulePopularAutoResume(2500)}
          onMouseEnter={pausePopularAutoScroll}
          onMouseLeave={() => schedulePopularAutoResume(1800)}
          onWheel={() => {
            pausePopularAutoScroll();
            schedulePopularAutoResume(2800);
          }}
          className="flex flex-nowrap md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 overflow-x-auto md:overflow-visible popular-services-scrollbar pb-3.5 md:pb-0 min-w-0 w-full"
        >
          {topServices.map((service) => {
            const priceDisplay =
              currency === 'XOF'
                ? `${service.priceXOF.toLocaleString('fr-FR')} XOF`
                : `$${(service.priceXOF / 615).toFixed(2)} USD`;

            return (
              <div
                key={service.id}
                className="w-[78vw] max-w-[300px] shrink-0 md:w-auto md:max-w-none bg-[#111318] border border-white/[0.08] hover:border-white/[0.18] rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-colors group"
              >
                <div className="space-y-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#9CA3AF]">
                    {service.category} · {service.estimatedTime || '1 - 30 min'}
                  </p>

                  <h3 className="font-display text-base font-semibold text-[#F4F5F7] group-hover:text-emerald-300 transition-colors leading-snug">
                    {service.name}
                  </h3>

                  <p className="text-xs text-[#9CA3AF] line-clamp-2 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-[#6B7280] block">{t('home.priceFrom')}</span>
                    <span className="text-sm font-semibold text-emerald-400 font-mono-tabular">
                      {priceDisplay}
                    </span>
                  </div>

                  <button
                    onClick={() => onOpenOrderModal(service)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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

      {/* 5. 3-STEP EDITORIAL PROCESS */}
      <section className="bg-[#111318] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400">
            Processus automatisé
          </p>
          <h2 className="font-display text-xl font-bold text-[#F4F5F7]">
            Comment débloquer votre téléphone en 3 étapes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:divide-x md:divide-white/[0.08]">
          <div className="space-y-2 md:pr-6">
            <span className="text-xs font-mono-tabular font-semibold text-emerald-400">01.</span>
            <h3 className="font-display text-sm font-semibold text-[#F4F5F7]">Tapez *#06#</h3>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Relevez le numéro IMEI à 15 chiffres affiché sur l&apos;appareil et vérifiez sa
              compatibilité directe sur la plateforme.
            </p>
          </div>

          <div className="space-y-2 md:px-6">
            <span className="text-xs font-mono-tabular font-semibold text-emerald-400">02.</span>
            <h3 className="font-display text-sm font-semibold text-[#F4F5F7]">
              Validez la commande
            </h3>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Choisissez le service adapté et réglez par Mobile Money, Carte Bancaire ou Crypto USDT{' '}
              {bonusText ? `(${bonusText})` : ''} en toute sécurité.
            </p>
          </div>

          <div className="space-y-2 md:pl-6">
            <span className="text-xs font-mono-tabular font-semibold text-emerald-400">03.</span>
            <h3 className="font-display text-sm font-semibold text-[#F4F5F7]">
              Recevez votre accès ou code
            </h3>
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Votre code de déblocage réseau ou session logicielle est livré automatiquement dans
              votre tableau de bord commandes.
            </p>
          </div>
        </div>
      </section>

      {/* 6. PRO / TECHNICIAN CTA */}
      <section className="bg-[#111318] border border-white/[0.1] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5B869]">
            Espace Ateliers &amp; Dépanneurs GSM
          </p>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F5F7]">
            {t('home.proCtaTitle')}
          </h3>
          <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
            {t('home.proCtaSubtitle')}
          </p>
        </div>

        <div className="shrink-0">
          {!currentUser ? (
            <button
              onClick={() => onOpenAuth('register')}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('home.proCtaButton')}
            </button>
          ) : (
            <button
              onClick={() => onNavigateTab('client_services')}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('home.orderNow')}
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
