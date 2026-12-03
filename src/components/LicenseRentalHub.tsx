import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  KeyRound,
  Layers,
  Lock,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Terminal,
  Usb,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import heroCockpitImg from '../assets/images/rental_hero_cockpit_1795545828923.jpg';
import usbBridgeImg from '../assets/images/rental_usb_bridge_1795545829002.jpg';
import { api } from '../services/api';
import { trackUserEvent } from '../services/tracker';
import {
  AdvantageTogglesConfig,
  Currency,
  RentalAvailabilitySummary,
  RentalConnectionOption,
  RentalDurationTier,
  RentalSession,
  RentalSoftwareOffer,
  UserProfile,
} from '../types';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface LicenseRentalHubProps {
  currentUser: UserProfile | null;
  currency: Currency;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenWalletModal: () => void;
  onUserUpdated?: (user: UserProfile) => void;
  onAddNotification?: (notif: { type: 'success' | 'error' | 'info' | 'warning'; title: string; message: string; badge?: string }) => void;
  onNavigateTab?: (tab: string) => void;
}

type DurationFilterKey = 'ALL' | 'MICRO' | 'EXTENDED';

function getBrowserDeviceFingerprint(): string {
  try {
    const key = 'nextgen_device_fp_v1';
    let fp = localStorage.getItem(key);
    if (!fp) {
      const navPart = `${navigator.platform || 'win'}_${navigator.hardwareConcurrency || 4}_${screen.width}x${screen.height}`;
      const rand = Math.random().toString(36).slice(2, 10);
      fp = `fp_${navPart}_${rand}`.replace(/[^a-zA-Z0-9_]/g, '');
      localStorage.setItem(key, fp);
    }
    return fp;
  } catch {
    return 'fp_browser_fallback_01';
  }
}

function formatDurationShort(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${minutes / 60}h`;
  const days = Math.round(minutes / 1440);
  return `${days}j`;
}

function formatCountdownHMS(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatWaitTimeFR(totalSeconds: number): string {
  const safe = Math.max(1, Math.ceil(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return mins > 0 ? `${hrs} h ${mins} min` : `${hrs} h`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins} min ${secs} s` : `${mins} min`;
  }
  return `${secs} s`;
}

export const LicenseRentalHub: React.FC<LicenseRentalHubProps> = ({
  currentUser,
  currency,
  onOpenAuth,
  onOpenWalletModal,
  onUserUpdated,
  onAddNotification,
  onNavigateTab,
}) => {
  const [offers, setOffers] = useState<RentalSoftwareOffer[]>([]);
  const [availability, setAvailability] = useState<Record<string, RentalAvailabilitySummary>>({});
  const [advantageSettings, setAdvantageSettings] = useState<AdvantageTogglesConfig | null>(null);
  const [rentalEnabled, setRentalEnabled] = useState(true);
  const [exchangeRate, setExchangeRate] = useState(615);
  const [techDiscountPercent, setTechDiscountPercent] = useState(15);
  const [mySessions, setMySessions] = useState<RentalSession[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [durationFilter, setDurationFilter] = useState<DurationFilterKey>('ALL');
  const [selectedTierByOffer, setSelectedTierByOffer] = useState<Record<string, string>>({});

  // Booking drawer state
  const [bookingOffer, setBookingOffer] = useState<RentalSoftwareOffer | null>(null);
  const [bookingTier, setBookingTier] = useState<RentalDurationTier | null>(null);
  const [selectedConnectionOption, setSelectedConnectionOption] = useState<RentalConnectionOption>('OPTION_B_CREDENTIALS');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Pre-Flight start & launcher state
  const [startingId, setStartingId] = useState<string | null>(null);
  const [extendingId, setExtendingId] = useState<string | null>(null);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [busyCockpitById, setBusyCockpitById] = useState<
    Record<string, { message: string; remainingSeconds?: number; nextAvailableAt?: string | null }>
  >({});
  const [postBookingNotice, setPostBookingNotice] = useState<{
    softwareName: string;
    durationLabel: string;
    message: string;
    occupied: boolean;
    remainingSeconds: number;
    nextAvailableAt?: string | null;
  } | null>(null);
  const [launcherModalData, setLauncherModalData] = useState<{
    session: RentalSession;
    script: string;
    accessMode: string;
    ephemeralToken: string;
    bridgeHostLabel: string;
    maskedAccountHint: string;
    downloadUrl: string;
    connectionOption?: string;
    directLoginUsername?: string;
    directLoginPassword?: string;
  } | null>(null);
  const [launcherTab, setLauncherTab] = useState<'OPTION_B' | 'OPTION_A'>('OPTION_B');
  const [revealedModalPassword, setRevealedModalPassword] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedUser, setCopiedUser] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);

  // Live 1s clock tick for active session countdowns
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isProUser = useMemo(() => {
    if (!currentUser) return false;
    if (advantageSettings?.technicianDiscountEnabled === false) return false;
    return currentUser.role === 'technician' || currentUser.role === 'admin' || currentUser.role === 'manager';
  }, [currentUser, advantageSettings]);

  const formatMoney = useCallback(
    (xof: number) => {
      if (currency === 'USD') {
        return `$${(xof / (exchangeRate || 615)).toFixed(2)} USD`;
      }
      return `${Math.round(xof).toLocaleString('fr-FR')} XOF`;
    },
    [currency, exchangeRate]
  );

  const loadData = useCallback(async () => {
    try {
      const cat = await api.getRentalCatalog();
      setRentalEnabled(cat.enabled);
      setOffers(cat.offers || []);
      setAvailability(cat.availability || {});
      setAdvantageSettings(cat.advantageSettings);
      setTechDiscountPercent(cat.technicianDiscountPercent || 15);
      setExchangeRate(cat.exchangeRateUsdToXof || 615);

      setSelectedTierByOffer((prev) => {
        const next = { ...prev };
        for (const off of cat.offers || []) {
          if (!next[off.id] && off.durations.length > 0) {
            const pop = off.durations.find((d) => d.isPopular) || off.durations[0];
            next[off.id] = pop.id;
          }
        }
        return next;
      });

      if (currentUser) {
        const sess = await api.getMyRentalSessions();
        setMySessions(sess);
        setBusyCockpitById((prev) => {
          const next = { ...prev };
          for (const s of sess) {
            if (s.status !== 'READY_TO_START' || !s.serverOccupancy?.occupied) {
              delete next[s.id];
            }
          }
          return next;
        });
      } else {
        setMySessions([]);
      }
    } catch (err) {
      console.error('Failed to load rental catalog:', err);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    setLoading(true);
    loadData();
    trackUserEvent('RENTAL_VIEWED', {
      page: 'rentals',
      pageLabel: 'Location Express de Licences (10m–7j)',
      actionLabel: 'Consultation Catalogue Location',
    });
  }, [loadData]);

  // Periodic background refresh & heartbeat (3s when READY_TO_START reservations exist, else 20s)
  useEffect(() => {
    const activeSessions = mySessions.filter((s) => s.status === 'ACTIVE');
    const hasReadyReservations = mySessions.some((s) => s.status === 'READY_TO_START');
    const interval = setInterval(() => {
      loadData();
      if (currentUser && activeSessions.length > 0) {
        const fp = getBrowserDeviceFingerprint();
        activeSessions.forEach((s) => {
          api.heartbeatRentalSession(s.id, fp).catch(() => {});
        });
      }
    }, hasReadyReservations ? 3000 : 20000);
    return () => clearInterval(interval);
  }, [currentUser, mySessions, loadData]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(offers.map((o) => o.category)));
    return ['ALL', ...unique];
  }, [offers]);

  const filteredOffers = useMemo(() => {
    return offers.filter((off) => {
      if (selectedCategory !== 'ALL' && off.category !== selectedCategory) return false;
      if (durationFilter === 'MICRO') {
        return off.durations.some((d) => d.durationMinutes <= 120);
      }
      if (durationFilter === 'EXTENDED') {
        return off.durations.some((d) => d.durationMinutes > 120);
      }
      return true;
    });
  }, [offers, selectedCategory, durationFilter]);

  const activeCockpitSessions = useMemo(
    () => mySessions.filter((s) => s.status === 'ACTIVE' || s.status === 'READY_TO_START'),
    [mySessions]
  );

  const pastSessions = useMemo(
    () => mySessions.filter((s) => s.status !== 'ACTIVE' && s.status !== 'READY_TO_START'),
    [mySessions]
  );

  const openBookModal = (offer: RentalSoftwareOffer, tier: RentalDurationTier) => {
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    setBookingOffer(offer);
    setBookingTier(tier);
    setSelectedConnectionOption('OPTION_B_CREDENTIALS');
    setPromoCodeInput('');
    setBookingError('');
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingOffer || !bookingTier || !currentUser) return;
    setBookingSubmitting(true);
    setBookingError('');
    try {
      const res = await api.bookRental({
        softwareId: bookingOffer.id,
        durationTierId: bookingTier.id,
        promoCode: promoCodeInput.trim() || undefined,
        connectionOption: selectedConnectionOption,
        deviceFingerprint: getBrowserDeviceFingerprint(),
      });
      if (onUserUpdated && currentUser) {
        onUserUpdated({ ...currentUser, wallet_balance: res.wallet_balance });
      }
      const isOccupied = Boolean(res.serverOccupancy?.occupied);
      if (onAddNotification) {
        onAddNotification({
          type: isOccupied ? 'warning' : 'success',
          title: isOccupied
            ? 'Réservation Enregistrée (En attente)'
            : 'Réservation Confirmée · Chrono en Pause',
          message: res.message,
          badge: isOccupied ? 'ATTENTE' : 'PRÊT',
        });
      }
      setPostBookingNotice({
        softwareName: bookingOffer.name,
        durationLabel: bookingTier.label,
        message: res.message,
        occupied: isOccupied,
        remainingSeconds: res.serverOccupancy?.remainingSeconds || 0,
        nextAvailableAt: res.serverOccupancy?.nextAvailableAt,
      });
      trackUserEvent('RENTAL_SESSION_STARTED', {
        page: 'rentals',
        actionLabel: `Réservation ${bookingOffer.name} (${bookingTier.label}) - ${selectedConnectionOption}`,
        metadata: { name: bookingOffer.name, connectionOption: selectedConnectionOption },
      });
      setBookingOffer(null);
      setBookingTier(null);
      await loadData();
    } catch (err: any) {
      setBookingError(err.message || 'Impossible de finaliser la réservation.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleStartSession = async (session: RentalSession) => {
    setStartingId(session.id);
    try {
      const res = await api.startRentalSession(session.id, {
        preflightChecked: true,
        deviceFingerprint: getBrowserDeviceFingerprint(),
      });
      setBusyCockpitById((prev) => {
        const next = { ...prev };
        delete next[session.id];
        return next;
      });
      if (onAddNotification) {
        onAddNotification({
          type: 'success',
          title: 'Accès Activés · Chrono Démarré',
          message: res.message,
          badge: 'ACTIF',
        });
      }
      await loadData();
    } catch (err: any) {
      if (err?.busy) {
        setBusyCockpitById((prev) => ({
          ...prev,
          [session.id]: {
            message: err.message,
            remainingSeconds: err.remainingSeconds,
            nextAvailableAt: err.nextAvailableAt,
          },
        }));
      }
      if (onAddNotification) {
        onAddNotification({
          type: err?.busy ? 'warning' : 'error',
          title: err?.busy ? 'Outil actuellement occupé' : 'Activation impossible',
          message: err.message || 'Erreur lors de l’activation.',
        });
      }
    } finally {
      setStartingId(null);
    }
  };

  const handleOpenLauncher = async (session: RentalSession) => {
    try {
      const payload = await api.getRentalLauncherPayload(session.id);
      setLauncherModalData({
        session,
        script: payload.powershellScript,
        accessMode: payload.accessMode,
        ephemeralToken: payload.ephemeralToken,
        bridgeHostLabel: payload.bridgeHostLabel,
        maskedAccountHint: payload.maskedAccountHint,
        downloadUrl: payload.downloadUrl,
        connectionOption: payload.connectionOption || session.connectionOption || 'OPTION_B_CREDENTIALS',
        directLoginUsername: payload.directLoginUsername || session.directLoginUsername,
        directLoginPassword: payload.directLoginPassword || session.directLoginPassword,
      });
      setLauncherTab((session.connectionOption === 'OPTION_A_LAUNCHER') ? 'OPTION_A' : 'OPTION_B');
      setRevealedModalPassword(false);
    } catch (err: any) {
      if (onAddNotification) {
        onAddNotification({
          type: 'error',
          title: 'Lanceur indisponible',
          message: err.message || 'Impossible de générer le lanceur.',
        });
      }
    }
  };

  const handleExtendSession = async (session: RentalSession, extraMinutes: number) => {
    setExtendingId(session.id);
    try {
      const res = await api.extendRentalSession(session.id, extraMinutes);
      if (onUserUpdated && currentUser) {
        onUserUpdated({ ...currentUser, wallet_balance: res.wallet_balance });
      }
      if (onAddNotification) {
        onAddNotification({
          type: 'success',
          title: `Prolongation +${extraMinutes} min`,
          message: res.message,
          badge: 'PROLONGÉ',
        });
      }
      await loadData();
    } catch (err: any) {
      if (onAddNotification) {
        onAddNotification({
          type: 'error',
          title: 'Prolongation refusée',
          message: err.message || 'Solde insuffisant ou erreur serveur.',
        });
      }
    } finally {
      setExtendingId(null);
    }
  };

  const handleEarlyCheckout = async (session: RentalSession) => {
    setCheckoutId(session.id);
    try {
      const res = await api.earlyCheckoutRentalSession(session.id);
      if (onUserUpdated && currentUser) {
        onUserUpdated({
          ...currentUser,
          wallet_balance: res.wallet_balance,
          vip_cashback_balance_xof:
            (currentUser.vip_cashback_balance_xof || 0) + (res.bonusCashbackXof || 0),
        });
      }
      if (onAddNotification) {
        onAddNotification({
          type: 'success',
          title: 'Check-Out Anticipé Validé',
          message: res.message,
          badge: 'BONUS',
        });
      }
      await loadData();
    } catch (err: any) {
      if (onAddNotification) {
        onAddNotification({
          type: 'error',
          title: 'Erreur Check-Out',
          message: err.message || 'Impossible de libérer la session.',
        });
      }
    } finally {
      setCheckoutId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-sky-400 animate-spin mx-auto" />
        <p className="text-sm text-slate-400">Synchronisation des postes de location en direct...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* =================================================================== */}
      {/* HERO SECTION: CINEMATIC LICENSE RENTAL ENGINE                       */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/90">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5 relative z-10">
            <div className="text-[11px] font-bold uppercase tracking-widest text-sky-400 font-['JetBrains_Mono']">
              LOCATION À LA DURÉE · MICRO-SESSIONS 10 MIN À 7 JOURS
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-100 leading-tight tracking-tight">
              Louez les meilleurs logiciels GSM dès{' '}
              <span className="text-sky-400 font-['JetBrains_Mono'] tabular-nums">10 minutes</span>, sans acheter la licence annuelle.
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              UnlockTool, TSM PRO, Pandora Digital, Chimera PRO, Borneo Schematics : réservez la durée voulue (<strong>10m à 7 jours</strong>) sans bloquer votre temps à l’avance. L’outil n’est occupé et votre chronomètre ne démarre que lorsque vous activez vos identifiants ou votre script dans <strong>Mes Commandes</strong>.
            </p>

            {/* Quiet inline key benefits (Zero-pill metadata) */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 font-medium pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Chrono démarré au clic
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Usb className="w-3.5 h-3.5 text-emerald-400" />
                Relais USB 10–30 min
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-amber-400" />
                Bonus Check-Out anticipé
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#rental-catalog-grid"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="w-4 h-4" />
                <span>Choisir un outil à louer</span>
              </a>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('tutorials')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Guide de location pas à pas</span>
                </button>
              )}

              {currentUser ? (
                <button
                  type="button"
                  onClick={onOpenWalletModal}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer font-['JetBrains_Mono'] tabular-nums"
                >
                  <Wallet className="w-4 h-4" />
                  <span>Solde : {formatMoney(currentUser.wallet_balance)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Se connecter pour louer</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Animated Visual Cockpit */}
          <div className="lg:col-span-5 relative p-5 sm:p-6">
            <div className="relative rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl animate-rental-float">
              <img
                src={heroCockpitImg}
                alt="Poste de location de licences logicielles GSM haute disponibilité"
                className="w-full h-56 sm:h-64 object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
              <div className="animate-rental-scan absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-sky-400/10 to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-3 right-3 bg-slate-950/85 backdrop-blur-md border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {offers.length} Outils Maîtres Synchronisés
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Tarifs {isProUser ? `Atelier PRO (-${techDiscountPercent}%) actifs` : 'Standard & PRO transparents'}
                  </div>
                </div>
                <div className="text-right font-['JetBrains_Mono'] tabular-nums shrink-0">
                  <div className="text-xs font-black text-emerald-400">
                    {Object.values(availability).reduce((sum, a) => sum + (a?.availableNowSlots || 0), 0)} postes
                  </div>
                  <div className="text-[10px] text-slate-400">libres</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!rentalEnabled && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex items-center gap-3 text-amber-200 text-sm">
          <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
          <span>
            Le service de location de licences est momentanément mis en pause par l’administrateur pour maintenance du pool. Vos sessions terminées et votre solde restent accessibles ci-dessous.
          </span>
        </div>
      )}

      {postBookingNotice && (
        <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          postBookingNotice.occupied
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
        }`}>
          <div className="space-y-1 text-xs">
            <div className="font-black text-sm flex items-center gap-2">
              {postBookingNotice.occupied ? (
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>
                Réservation confirmée : {postBookingNotice.softwareName} ({postBookingNotice.durationLabel})
              </span>
            </div>
            <p className="opacity-90 leading-relaxed">{postBookingNotice.message}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs whitespace-nowrap cursor-pointer"
              >
                Aller dans « Mes Commandes »
              </button>
            )}
            <button
              type="button"
              onClick={() => setPostBookingNotice(null)}
              className="p-2 rounded-xl bg-slate-900/70 hover:bg-slate-800 text-slate-300 cursor-pointer"
              title="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ACTIVE & READY-TO-START SESSION COCKPIT                             */}
      {/* =================================================================== */}
      {activeCockpitSessions.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-100 flex items-center gap-2">
                <Terminal className="w-5 h-5 text-emerald-400" />
                <span>Cockpit de vos Sessions en Cours ({activeCockpitSessions.length})</span>
              </h2>
              <p className="text-xs text-slate-400">
                Démarrez votre chronomètre après préparation, prolongez à la minute ou terminez plus tôt pour gagner votre bonus.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activeCockpitSessions.map((sess) => {
              const offer = offers.find((o) => o.id === sess.softwareId);
              const isReady = sess.status === 'READY_TO_START';
              const busyInfo = busyCockpitById[sess.id];
              const nextAvailStr = busyInfo?.nextAvailableAt || sess.serverOccupancy?.nextAvailableAt;
              const liveWaitSec = nextAvailStr
                ? Math.max(0, Math.ceil((new Date(nextAvailStr).getTime() - nowMs) / 1000))
                : (busyInfo?.remainingSeconds ?? sess.serverOccupancy?.remainingSeconds ?? 0);
              const isBusyOccupied = isReady && Boolean(busyInfo || sess.serverOccupancy?.occupied);
              const liveWaitMsg =
                liveWaitSec > 0
                  ? `Un autre utilisateur est actuellement connecté sur cet outil. Veuillez patienter encore ${formatWaitTimeFR(liveWaitSec)} avant de vous connecter.`
                  : busyInfo?.message || sess.serverOccupancy?.waitMessage || 'Vérification de la disponibilité en cours…';

              const endsMs = sess.endsAt ? new Date(sess.endsAt).getTime() : nowMs;
              const remainMs = Math.max(0, endsMs - nowMs);
              const totalMs = Math.max(60000, sess.durationMinutes * 60000);
              const pctRemain = isReady
                ? 100
                : Math.min(100, Math.max(0, Math.round((remainMs / totalMs) * 100)));

              return (
                <div
                  key={sess.id}
                  className={`rounded-2xl border p-5 space-y-4 bg-slate-900/95 ${
                    isReady
                      ? isBusyOccupied
                        ? 'border-amber-500/40'
                        : 'border-sky-500/40'
                      : 'border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-['JetBrains_Mono']">
                        {sess.id} · {sess.accessMode === 'CLOUD_USB_BRIDGE' ? 'Relais USB Cloud' : 'Accès Direct'}
                      </div>
                      <h3 className="text-base font-black text-slate-100 truncate mt-0.5">
                        {sess.softwareName} — {sess.durationLabel}
                      </h3>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {sess.escrowHeldXof > 0
                          ? `Garantie temporaire restituable : ${formatMoney(sess.escrowHeldXof)}`
                          : 'Aucune garantie temporaire requise'}
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-['JetBrains_Mono'] tabular-nums">
                      {isReady ? (
                        <span className={`inline-block px-3 py-1 rounded-lg border text-xs font-black ${
                          isBusyOccupied
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                        }`}>
                          {isBusyOccupied
                            ? liveWaitSec > 0
                              ? `OCCUPÉ · ~${formatWaitTimeFR(liveWaitSec)}`
                              : 'VÉRIFICATION...'
                            : 'CHRONO EN PAUSE'}
                        </span>
                      ) : (
                        <div className="text-2xl font-black text-emerald-400 tracking-tight">
                          {formatCountdownHMS(remainMs)}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {isReady
                          ? isBusyOccupied
                            ? 'En attente de disponibilité'
                            : 'Démarre dès votre activation'
                          : 'Temps restant'}
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isReady
                          ? isBusyOccupied
                            ? 'bg-amber-400'
                            : 'bg-sky-400'
                          : pctRemain < 20
                            ? 'bg-rose-500'
                            : 'bg-emerald-400'
                      }`}
                      style={{ width: `${pctRemain}%` }}
                    />
                  </div>

                  {isReady ? (
                    <div className="space-y-3 rounded-xl bg-slate-950/80 border border-slate-800 p-3.5">
                      {isBusyOccupied ? (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200 space-y-1">
                          <div className="font-bold">{liveWaitMsg}</div>
                          <div className="text-[11px] opacity-85">
                            Votre réservation est conservée sans consommer votre temps.
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-300 leading-relaxed">
                          L’outil est libre. Votre temps ne démarre que lorsque vous activez vos identifiants ou votre script. Aucune annulation ni remboursement après paiement.
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {offer?.downloadUrl && (
                          <a
                            href={offer.downloadUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold whitespace-nowrap shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Télécharger le logiciel</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={startingId === sess.id}
                          onClick={() => handleStartSession(sess)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>
                            {startingId === sess.id
                              ? 'Vérification...'
                              : isBusyOccupied
                                ? 'Vérifier & Activer'
                                : 'Activer mes accès et démarrer'}
                          </span>
                        </button>
                        {onNavigateTab && (
                          <button
                            type="button"
                            onClick={() => onNavigateTab('orders')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Gérer dans Mes Commandes</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {advantageSettings?.rentalAutoLauncherEnabled !== false && (
                          <button
                            type="button"
                            onClick={() => handleOpenLauncher(sess)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Terminal className="w-3.5 h-3.5" />
                            <span>Ouvrir Lanceur / Accès</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={extendingId === sess.id}
                          onClick={() => handleExtendSession(sess, 10)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>10m</span>
                        </button>
                        <button
                          type="button"
                          disabled={extendingId === sess.id}
                          onClick={() => handleExtendSession(sess, 30)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>30m</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={checkoutId === sess.id}
                        onClick={() => handleEarlyCheckout(sess)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {checkoutId === sess.id
                            ? 'Libération...'
                            : 'Check-Out Anticipé (+Bonus)'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* EXPLANATION BAND: TWO MODES (USB CLOUD 10m-2h vs DIRECT POOL 6h-7d) */}
      {/* =================================================================== */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
          <img
            src={usbBridgeImg}
            alt="Relais USB Cloud pour micro-locations 10 à 30 minutes"
            className="w-full h-44 object-cover"
          />
        </div>
        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2">
            <div className="text-xs font-black text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
              <Usb className="w-4 h-4" />
              <span>Relais USB Cloud (10m, 20m, 30m, 1h, 2h)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Idéal pour un déblocage FRP, Xiaomi ou Samsung rapide à petit prix. Vous utilisez nos nœuds haute vitesse sans attendre : disponibilité quasi immédiate entre chaque client.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2">
            <div className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              <span>Poste Direct Atelier (6h, 12h, 24h, 7 jours)</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Conçu pour les ateliers traitant plusieurs smartphones dans la journée. Le compte vous est dédié pour toute la durée choisie au meilleur tarif horaire PRO.
            </p>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* CATALOG FILTERS (SCROLLABLE ON MOBILE & DESKTOP)                    */}
      {/* =================================================================== */}
      <section id="rental-catalog-grid" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-100">
              Catalogue Licences en Location Live
            </h2>
            <p className="text-xs text-slate-400">
              Sélectionnez votre outil et cliquez sur la durée voulue ({isProUser ? `Remise PRO -${techDiscountPercent}% appliquée` : 'tarifs transparents en direct'}).
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'ALL' as const, label: 'Toutes durées' },
              { id: 'MICRO' as const, label: 'Flash 10m – 2h' },
              { id: 'EXTENDED' as const, label: 'Atelier 6h – 7j' },
            ].map((df) => (
              <button
                key={df.id}
                type="button"
                onClick={() => setDurationFilter(df.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  durationFilter === df.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>
        </div>

        <ScrollableTabsRow accentColor="sky">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {cat === 'ALL' ? 'Tous les outils' : cat}
            </button>
          ))}
        </ScrollableTabsRow>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredOffers.map((offer) => {
            const av = availability[offer.id];
            const availableNow = av?.availableNowSlots ?? 0;
            const visibleDurations = offer.durations.filter((d) =>
              durationFilter === 'MICRO'
                ? d.durationMinutes <= 120
                : durationFilter === 'EXTENDED'
                  ? d.durationMinutes > 120
                  : true
            );
            const activeTierId = selectedTierByOffer[offer.id];
            const selectedTier =
              visibleDurations.find((d) => d.id === activeTierId) ||
              visibleDurations[0] ||
              offer.durations[0];

            const effectivePrice = selectedTier
              ? isProUser
                ? selectedTier.proPriceXOF
                : selectedTier.priceXOF
              : 0;

            return (
              <article
                key={offer.id}
                className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 flex flex-col justify-between gap-4 hover:border-sky-500/40 transition-colors"
              >
                <div className="space-y-3">
                  {/* Quiet header metadata */}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-sky-400 uppercase tracking-wider truncate">
                      {offer.brand} · {offer.category}
                    </span>
                    <span
                      className={`font-['JetBrains_Mono'] tabular-nums shrink-0 ${
                        availableNow > 0 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {availableNow > 0
                        ? 'Disponible maintenant'
                        : av?.nextAvailableAt
                          ? `En cours (~${new Date(av.nextAvailableAt).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}) · Réservable`
                          : (av?.totalSlots ?? 0) > 0
                            ? 'En cours · Réservable'
                            : 'Maintenance'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-slate-100">{offer.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{offer.description}</p>
                  </div>

                  {/* Supported Ops */}
                  <ul className="space-y-1 text-[11px] text-slate-300">
                    {offer.supportedOperations.slice(0, 3).map((op, i) => (
                      <li key={i} className="flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">{op}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Interactive Duration Grid */}
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Choisissez votre durée :
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {visibleDurations.map((dur) => {
                        const isSelected = selectedTier?.id === dur.id;
                        const p = isProUser ? dur.proPriceXOF : dur.priceXOF;
                        return (
                          <button
                            key={dur.id}
                            type="button"
                            onClick={() =>
                              setSelectedTierByOffer((prev) => ({ ...prev, [offer.id]: dur.id }))
                            }
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-sky-500/15 border-sky-400 text-slate-100'
                                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <div className="text-xs font-black font-['JetBrains_Mono'] tabular-nums flex items-center justify-between gap-1">
                              <span>{formatDurationShort(dur.durationMinutes)}</span>
                              {dur.isPopular && <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />}
                            </div>
                            <div className="text-[10px] font-['JetBrains_Mono'] tabular-nums text-sky-300 truncate">
                              {formatMoney(p)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Footer Price & CTA */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  {selectedTier && (
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          {selectedTier.label} ·{' '}
                          {selectedTier.accessMode === 'CLOUD_USB_BRIDGE'
                            ? 'Relais USB Cloud'
                            : 'Pool Direct'}
                        </div>
                        <div className="text-xl font-black text-slate-100 font-['JetBrains_Mono'] tabular-nums">
                          {formatMoney(effectivePrice)}
                        </div>
                        {offer.escrowDepositXof > 0 && (
                          <div className="text-[10px] text-emerald-400">
                            + {formatMoney(offer.escrowDepositXof)} de garantie restituable incluse
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!rentalEnabled || (av?.totalSlots ?? 0) === 0}
                        onClick={() => openBookModal(offer, selectedTier)}
                        className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {(av?.totalSlots ?? 0) === 0
                          ? 'Maintenance'
                          : availableNow > 0
                            ? 'Louer ce créneau'
                            : 'Réserver maintenant'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* PAST RENTALS HISTORY (FOR LOGGED-IN USER)                           */}
      {/* =================================================================== */}
      {currentUser && pastSessions.length > 0 && (
        <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <span>Historique de vos Locations ({pastSessions.length})</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 pr-4">Outil & Durée</th>
                  <th className="pb-2.5 pr-4">Montant</th>
                  <th className="pb-2.5 pr-4">Caution</th>
                  <th className="pb-2.5 pr-4">Bonus</th>
                  <th className="pb-2.5">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {pastSessions.slice(0, 15).map((s) => (
                  <tr key={s.id} className="text-slate-300">
                    <td className="py-3 pr-4">
                      <div className="font-bold text-slate-100">{s.softwareName}</div>
                      <div className="text-[11px] text-slate-400 font-['JetBrains_Mono']">
                        {s.durationLabel} · {new Date(s.createdAt).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-['JetBrains_Mono'] tabular-nums">
                      {formatMoney(s.pricePaidXof)}
                    </td>
                    <td className="py-3 pr-4 font-['JetBrains_Mono'] tabular-nums">
                      {s.escrowStatus === 'RELEASED'
                        ? 'Restituée'
                        : s.escrowStatus === 'FORFEITED'
                          ? 'Retenue'
                          : 'Aucune'}
                    </td>
                    <td className="py-3 pr-4 font-['JetBrains_Mono'] tabular-nums text-emerald-400">
                      {s.earlyCheckoutBonusXof ? `+${formatMoney(s.earlyCheckoutBonusXof)}` : '—'}
                    </td>
                    <td className="py-3 font-bold">
                      <span
                        className={
                          s.status === 'EARLY_COMPLETED'
                            ? 'text-emerald-400'
                            : s.status === 'REVOKED_ABUSE'
                              ? 'text-rose-400'
                              : 'text-slate-400'
                        }
                      >
                        {s.status === 'EARLY_COMPLETED'
                          ? 'Check-Out Anticipé'
                          : s.status === 'EXPIRED'
                            ? 'Terminée'
                            : s.status === 'REVOKED_ABUSE'
                              ? 'Révoquée'
                              : s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* BOOKING CONFIRMATION MODAL                                          */}
      {/* =================================================================== */}
      {bookingOffer && bookingTier && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 font-['JetBrains_Mono']">
                  RÉSERVATION DE LOGICIEL
                </div>
                <h3 className="text-lg font-black text-slate-100 mt-0.5">
                  {bookingOffer.name} · {bookingTier.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingOffer(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Tarif location ({isProUser ? 'PRO' : 'Standard'}) :</span>
                <strong className="text-slate-100 font-['JetBrains_Mono'] tabular-nums">
                  {formatMoney(isProUser ? bookingTier.proPriceXOF : bookingTier.priceXOF)}
                </strong>
              </div>
              {bookingOffer.escrowDepositXof > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Garantie temporaire (100 % restituée) :</span>
                  <strong className="text-emerald-400 font-['JetBrains_Mono'] tabular-nums">
                    + {formatMoney(bookingOffer.escrowDepositXof)}
                  </strong>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-800 text-sm">
                <span className="font-bold text-slate-200">Total débité à la réservation :</span>
                <strong className="text-sky-400 font-black font-['JetBrains_Mono'] tabular-nums">
                  {formatMoney(
                    (isProUser ? bookingTier.proPriceXOF : bookingTier.priceXOF) +
                      (bookingOffer.escrowDepositXof || 0)
                  )}
                </strong>
              </div>
              <div className="text-[11px] text-slate-300 pt-1 space-y-1">
                <div className="text-sky-300 font-semibold">
                  L’outil ne sera occupé et votre temps ne démarrera qu’au moment où vous activerez vos identifiants ou votre script dans « Mes Commandes ».
                </div>
                {(availability[bookingOffer.id]?.availableNowSlots ?? 0) === 0 && (
                  <div className="text-amber-300 font-semibold">
                    Un autre utilisateur est actuellement connecté sur cet outil. Votre réservation sera enregistrée et vous serez notifié dès qu’il sera libre.
                  </div>
                )}
                <div className="text-slate-400">
                  Aucune annulation ni remboursement n’est possible après paiement.
                </div>
              </div>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4">
              {/* Option A vs Option B Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                    <span>Mode d'accès au logiciel pour cette location :</span>
                  </span>
                  <span className="text-[10px] text-emerald-400 font-bold">
                    Modifiable à tout moment
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Option B Card */}
                  <div
                    onClick={() => setSelectedConnectionOption('OPTION_B_CREDENTIALS')}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      selectedConnectionOption === 'OPTION_B_CREDENTIALS'
                        ? 'bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/50 shadow-md shadow-emerald-500/10'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          selectedConnectionOption === 'OPTION_B_CREDENTIALS'
                            ? 'border-emerald-400 bg-emerald-500'
                            : 'border-slate-600'
                        }`}>
                          {selectedConnectionOption === 'OPTION_B_CREDENTIALS' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                          )}
                        </div>
                        <span className="text-xs font-bold text-slate-100">Option B</span>
                      </div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        RECOMMANDÉ · SIMPLE
                      </span>
                    </div>
                    <div className="text-xs font-bold text-emerald-300">
                      Identifiant & Mot de passe directs
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Copiez-collez simplement le compte officiel dans la fenêtre de l'application sur votre PC. Aucune commande.
                    </p>
                  </div>

                  {/* Option A Card */}
                  <div
                    onClick={() => setSelectedConnectionOption('OPTION_A_LAUNCHER')}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      selectedConnectionOption === 'OPTION_A_LAUNCHER'
                        ? 'bg-sky-950/40 border-sky-500 ring-1 ring-sky-500/50 shadow-md shadow-sky-500/10'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          selectedConnectionOption === 'OPTION_A_LAUNCHER'
                            ? 'border-sky-400 bg-sky-500'
                            : 'border-slate-600'
                        }`}>
                          {selectedConnectionOption === 'OPTION_A_LAUNCHER' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                          )}
                        </div>
                        <span className="text-xs font-bold text-slate-100">Option A</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                        AUTOMATISÉ
                      </span>
                    </div>
                    <div className="text-xs font-bold text-sky-300">
                      Script PowerShell & Relais USB
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Commande 1-clic avec jeton sécurisé et tunnel pour sessions techniques avancées.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-1.5">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Code Promo (Optionnel)</span>
                </label>
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="Ex: NEXTGEN2026"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono'] uppercase"
                />
              </div>

              {bookingError && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300 flex items-center justify-between gap-2">
                  <span>{bookingError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingOffer(null);
                      onOpenWalletModal();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    + Recharger
                  </button>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setBookingOffer(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-xs font-black cursor-pointer"
                >
                  {bookingSubmitting ? 'Verrouillage...' : 'Confirmer & Réserver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* EPHEMERAL LAUNCHER PAYLOAD MODAL (WITH OPTION B & OPTION A TABS)     */}
      {/* =================================================================== */}
      {launcherModalData && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-3xl border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 font-['JetBrains_Mono']">
                  SESSION ACTIVE · {launcherModalData.ephemeralToken}
                </div>
                <h3 className="text-lg font-black text-slate-100 mt-0.5">
                  Accès & Connexion — {launcherModalData.session.softwareName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLauncherModalData(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Option Selector Tabs */}
            <div className="bg-slate-950 p-1 rounded-2xl border border-slate-800 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLauncherTab('OPTION_B')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  launcherTab === 'OPTION_B'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Option B : Identifiant & Mot de passe (Simple)</span>
              </button>
              <button
                type="button"
                onClick={() => setLauncherTab('OPTION_A')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  launcherTab === 'OPTION_A'
                    ? 'bg-sky-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Option A : Script PowerShell</span>
              </button>
            </div>

            {launcherTab === 'OPTION_B' ? (
              <div className="space-y-3.5">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
                  <strong>Option B (Recommandé) :</strong> Ouvrez le logiciel officiel sur votre ordinateur et renseignez les identifiants ci-dessous pour vous connecter.
                </div>

                <div className="space-y-2.5">
                  {/* Username Field */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400">Nom d'utilisateur / Identifiant :</span>
                      <button
                        type="button"
                        onClick={() => {
                          const val = launcherModalData.directLoginUsername || launcherModalData.maskedAccountHint;
                          navigator.clipboard.writeText(val);
                          setCopiedUser(true);
                          setTimeout(() => setCopiedUser(false), 2000);
                        }}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedUser ? 'Copié !' : 'Copier'}
                      </button>
                    </div>
                    <div className="font-['JetBrains_Mono'] text-xs font-bold text-slate-100 select-all">
                      {launcherModalData.directLoginUsername || launcherModalData.maskedAccountHint}
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400">Mot de passe :</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRevealedModalPassword(!revealedModalPassword)}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                          title={revealedModalPassword ? 'Masquer' : 'Afficher'}
                        >
                          {revealedModalPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const val = launcherModalData.directLoginPassword || 'AccessPass#' + launcherModalData.session.id.slice(-4);
                            navigator.clipboard.writeText(val);
                            setCopiedPass(true);
                            setTimeout(() => setCopiedPass(false), 2000);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedPass ? 'Copié !' : 'Copier'}
                        </button>
                      </div>
                    </div>
                    <div className="font-['JetBrains_Mono'] text-xs font-bold text-emerald-300 select-all">
                      {revealedModalPassword
                        ? (launcherModalData.directLoginPassword || 'AccessPass#' + launcherModalData.session.id.slice(-4))
                        : '••••••••••••••••'}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-400 space-y-1">
                  <div>1. Lancez l'application officielle {launcherModalData.session.softwareName}.</div>
                  <div>2. Renseignez l'identifiant et le mot de passe ci-dessus.</div>
                  <div>3. Cliquez sur <strong>Login</strong> pour débloquer sans limite pendant la durée louée.</div>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mode d’accès :</span>
                    <strong className="text-sky-300 font-['JetBrains_Mono']">
                      {launcherModalData.accessMode}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Nœud / Poste assigné :</span>
                    <strong className="text-slate-200 font-['JetBrains_Mono']">
                      {launcherModalData.bridgeHostLabel || launcherModalData.maskedAccountHint}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Jeton de session :</span>
                    <strong className="text-emerald-400 font-['JetBrains_Mono']">
                      {launcherModalData.ephemeralToken}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span>Commande Auto-Launcher PowerShell</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(launcherModalData.script);
                        setCopiedScript(true);
                        setTimeout(() => setCopiedScript(false), 2000);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-bold cursor-pointer"
                    >
                      {copiedScript ? 'Copié !' : 'Copier le script'}
                    </button>
                  </div>
                  <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-emerald-300 font-['JetBrains_Mono'] overflow-x-auto whitespace-pre-wrap">
                    {launcherModalData.script}
                  </pre>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              {launcherModalData.downloadUrl ? (
                <a
                  href={launcherModalData.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:underline"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Télécharger le client officiel</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setLauncherModalData(null)}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
