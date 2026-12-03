import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  Key, 
  ExternalLink, 
  Smartphone, 
  RefreshCw,
  Search,
  Zap,
  KeyRound,
  Terminal,
  Eye,
  EyeOff,
  Sparkles,
  Play,
  Plus,
  Lock,
  Bell
} from 'lucide-react';
import { Order, RentalSession, RentalConnectionOption, UserProfile } from '../types';
import { api } from '../services/api';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface OrdersDashboardProps {
  orders: Order[];
  onOrderUpdated: (updatedOrder: Order) => void;
  currency: 'XOF' | 'USD';
  onNavigateToServices: () => void;
  currentUser?: UserProfile | null;
  onNavigateTab?: (tab: string) => void;
}

type MainCategory = 'GSM_SERVICES' | 'LICENSE_RENTALS';
type RentalFilter = 'ALL' | 'ACTIVE_OR_READY' | 'COMPLETED' | 'EXPIRED';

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

function playAvailabilityChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const playNote = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.12, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };
    playNote(587.33, 0, 0.22);
    playNote(880, 0.14, 0.35);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore autoplay / audio context restrictions
  }
}

export const OrdersDashboard: React.FC<OrdersDashboardProps> = ({
  orders,
  onOrderUpdated,
  currency,
  onNavigateToServices,
  currentUser,
  onNavigateTab,
}) => {
  // Main Navigation Category
  const [activeCategory, setActiveCategory] = useState<MainCategory>('GSM_SERVICES');

  // GSM Orders state
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Rental Sessions state
  const [rentalSessions, setRentalSessions] = useState<RentalSession[]>([]);
  const [loadingRentals, setLoadingRentals] = useState<boolean>(false);
  const [rentalFilter, setRentalFilter] = useState<RentalFilter>('ALL');
  const [rentalSearchQuery, setRentalSearchQuery] = useState<string>('');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [busyFeedbackById, setBusyFeedbackById] = useState<
    Record<string, { message: string; remainingSeconds?: number; nextAvailableAt?: string | null }>
  >({});
  const [actionMessage, setActionMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const previouslyOccupiedRef = useRef<Set<string>>(new Set());

  // Live 1-second ticker for real-time countdowns
  const [nowMs, setNowMs] = useState<number>(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Rental Sessions from Server & Supabase
  const loadRentals = useCallback(async () => {
    try {
      setLoadingRentals(true);
      const data = await api.getMyRentalSessions();

      // Detect when a previously occupied tool becomes free for a waiting reservation
      const newlyFreed = data.find(
        (s) =>
          s.status === 'READY_TO_START' &&
          s.serverOccupancy &&
          !s.serverOccupancy.occupied &&
          previouslyOccupiedRef.current.has(s.id)
      );
      if (newlyFreed) {
        playAvailabilityChime();
        setActionMessage({
          text: `Bonne nouvelle ! L’outil ${newlyFreed.softwareName} est maintenant libre. Vous pouvez activer vos accès dès maintenant !`,
          type: 'success',
        });
      }

      const nextOccupiedSet = new Set<string>();
      for (const s of data) {
        if (s.status === 'READY_TO_START' && s.serverOccupancy?.occupied) {
          nextOccupiedSet.add(s.id);
        }
      }
      previouslyOccupiedRef.current = nextOccupiedSet;

      // Clear local busy feedback for sessions that are now free or active
      setBusyFeedbackById((prev) => {
        const next = { ...prev };
        for (const s of data) {
          if (s.status !== 'READY_TO_START' || !s.serverOccupancy?.occupied) {
            delete next[s.id];
          }
        }
        return next;
      });

      setRentalSessions(data);
    } catch (err) {
      console.warn('Impossible de charger les locations:', err);
    } finally {
      setLoadingRentals(false);
    }
  }, []);

  useEffect(() => {
    loadRentals();
  }, [loadRentals]);

  // Periodic refresh: 3s while any reservation is READY_TO_START, 10s when ACTIVE, else 25s
  useEffect(() => {
    const readyExists = rentalSessions.some(s => s.status === 'READY_TO_START');
    const activeExists = rentalSessions.some(s => s.status === 'ACTIVE');
    const interval = setInterval(() => {
      loadRentals();
    }, readyExists ? 3000 : activeExists ? 10000 : 25000);
    return () => clearInterval(interval);
  }, [rentalSessions, loadRentals]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const togglePasswordVisibility = (sessionId: string) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  };

  // Switch between Option B (Identifiant Direct) and Option A (Script)
  const handleSwitchOption = async (session: RentalSession, option: RentalConnectionOption) => {
    try {
      await api.switchRentalOption(session.id, option);
      setRentalSessions((prev) =>
        prev.map((s) => (s.id === session.id ? { ...s, connectionOption: option } : s))
      );
      setActionMessage({
        text: `Mode de connexion basculé sur ${option === 'OPTION_B_CREDENTIALS' ? 'Option B (Identifiants Directs)' : 'Option A (Script PowerShell)'}.`,
        type: 'success',
      });
      setTimeout(() => setActionMessage(null), 3500);
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Erreur lors du changement d’option.', type: 'error' });
      setTimeout(() => setActionMessage(null), 3500);
    }
  };

  // Quick Extend Active Rental
  const handleExtendRental = async (session: RentalSession, minutes: number) => {
    try {
      const res = await api.extendRentalSession(session.id, minutes);
      setRentalSessions((prev) =>
        prev.map((s) => (s.id === session.id ? res.session : s))
      );
      setActionMessage({
        text: `Session prolongée avec succès de +${minutes} minutes !`,
        type: 'success',
      });
      setTimeout(() => setActionMessage(null), 3500);
      await loadRentals();
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Impossible de prolonger la session.', type: 'error' });
      setTimeout(() => setActionMessage(null), 3500);
    }
  };

  // Early Check-Out & Escrow Release (ACTIVE sessions only)
  const handleEarlyCheckout = async (session: RentalSession) => {
    try {
      const res = await api.earlyCheckoutRentalSession(session.id);
      setRentalSessions((prev) =>
        prev.map((s) => (s.id === session.id ? res.session : s))
      );
      setActionMessage({
        text: `Session terminée proprement ! Caution de ${res.releasedEscrowXof.toLocaleString('fr-FR')} XOF restituée + ${res.bonusCashbackXof.toLocaleString('fr-FR')} XOF de bonus fidélité crédités.`,
        type: 'success',
      });
      setTimeout(() => setActionMessage(null), 4500);
      await loadRentals();
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Erreur lors de la clôture anticipée.', type: 'error' });
      setTimeout(() => setActionMessage(null), 3500);
    }
  };

  // Activate Credentials / Script & Occupy Tool On-Demand
  const handleStartSession = async (session: RentalSession) => {
    setActivatingId(session.id);
    try {
      const res = await api.startRentalSession(session.id, {
        preflightChecked: true,
        deviceFingerprint: 'fp_direct_order_launch',
      });
      setBusyFeedbackById((prev) => {
        const next = { ...prev };
        delete next[session.id];
        return next;
      });
      setRentalSessions((prev) =>
        prev.map((s) => (s.id === session.id ? res.session : s))
      );
      setActionMessage({
        text: `Accès activés pour ${session.softwareName} ! Votre chronomètre vient de démarrer.`,
        type: 'success',
      });
      setTimeout(() => setActionMessage(null), 4500);
      await loadRentals();
    } catch (err: any) {
      if (err?.busy) {
        previouslyOccupiedRef.current.add(session.id);
        setBusyFeedbackById((prev) => ({
          ...prev,
          [session.id]: {
            message: err.message,
            remainingSeconds: err.remainingSeconds,
            nextAvailableAt: err.nextAvailableAt,
          },
        }));
      }
      setActionMessage({ text: err.message || 'Activation impossible pour le moment.', type: 'error' });
      setTimeout(() => setActionMessage(null), 5000);
    } finally {
      setActivatingId(null);
    }
  };

  // Filtering GSM Orders
  const filteredOrders = orders.filter((o) => {
    const matchesStatus = filterStatus === 'ALL' || o.status === filterStatus;
    const query = searchQuery.toLowerCase();
    const matchesQuery = 
      !query ||
      o.id.toLowerCase().includes(query) ||
      o.service_name.toLowerCase().includes(query) ||
      o.imei_or_sn.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  // Filtering Rental Sessions
  const filteredRentals = rentalSessions.filter((s) => {
    let matchesStatus = true;
    if (rentalFilter === 'ACTIVE_OR_READY') {
      matchesStatus = s.status === 'ACTIVE' || s.status === 'READY_TO_START';
    } else if (rentalFilter === 'COMPLETED') {
      matchesStatus = s.status === 'COMPLETED' || s.status === 'EARLY_COMPLETED';
    } else if (rentalFilter === 'EXPIRED') {
      matchesStatus = s.status === 'EXPIRED' || s.status === 'REVOKED_ABUSE' || s.status === 'ADMIN_TERMINATED';
    }
    const query = rentalSearchQuery.toLowerCase();
    const matchesQuery =
      !query ||
      s.id.toLowerCase().includes(query) ||
      s.softwareName.toLowerCase().includes(query) ||
      s.slotLabel.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  // GSM Metrics
  const totalOrders = orders.length;
  const processingOrders = orders.filter(o => o.status === 'PROCESSING' || o.status === 'PENDING').length;
  const completedOrders = orders.filter(o => o.status === 'COMPLETED').length;
  const totalSpentGsm = orders.reduce((sum, o) => sum + o.price_xof, 0);

  // Rentals Metrics
  const totalRentals = rentalSessions.length;
  const activeRentalsCount = rentalSessions.filter(s => s.status === 'ACTIVE').length;
  const readyRentalsCount = rentalSessions.filter(s => s.status === 'READY_TO_START').length;
  const completedRentalsCount = rentalSessions.filter(s => s.status === 'COMPLETED' || s.status === 'EARLY_COMPLETED').length;
  const totalSpentRentals = rentalSessions.reduce((sum, s) => sum + (s.pricePaidXof || 0), 0);

  return (
    <div className="w-full space-y-5">
      {/* Action Notification Toast */}
      {actionMessage && (
        <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between border shadow-lg transition-all animate-fadeIn ${
          actionMessage.type === 'success'
            ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
        }`}>
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-slate-200 text-xs px-2 py-0.5 rounded cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-100 flex items-center gap-2">
            <span>Mes Commandes & Accès aux Services</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold font-['JetBrains_Mono']">
              Live Synchronisé
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Retrouvez tous vos déblocages serveurs, clés NCK et vos locations de logiciels GSM avec accès complets.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeCategory === 'LICENSE_RENTALS' ? (
            <button
              onClick={() => {
                if (onNavigateTab) {
                  onNavigateTab('rentals');
                } else {
                  onNavigateToServices();
                }
              }}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition-transform active:scale-95 shadow-md shadow-sky-500/20 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 stroke-[2.5]" />
              <span>Louer un Logiciel</span>
            </button>
          ) : (
            <button
              onClick={onNavigateToServices}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition-transform active:scale-95 shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              <Zap className="w-4 h-4 stroke-[2.5]" />
              <span>Nouveau Déblocage</span>
            </button>
          )}

          <button
            onClick={() => {
              loadRentals();
            }}
            disabled={loadingRentals}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title="Rafraîchir"
          >
            <RefreshCw className={`w-4 h-4 ${loadingRentals ? 'animate-spin text-sky-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Primary Category Switcher: Déblocages vs Locations de Licences */}
      <div className="bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl flex items-center gap-1.5">
        <button
          onClick={() => setActiveCategory('GSM_SERVICES')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeCategory === 'GSM_SERVICES'
              ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
          }`}
        >
          <Smartphone className="w-4 h-4 text-emerald-400" />
          <span>Déblocages Serveur & Clés NCK</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-['JetBrains_Mono'] ${
            activeCategory === 'GSM_SERVICES' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'bg-slate-800 text-slate-400'
          }`}>
            {totalOrders}
          </span>
        </button>

        <button
          onClick={() => setActiveCategory('LICENSE_RENTALS')}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeCategory === 'LICENSE_RENTALS'
              ? 'bg-slate-800 text-slate-100 shadow-sm border border-sky-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
          }`}
        >
          <div className="relative">
            <KeyRound className="w-4 h-4 text-sky-400" />
            {activeRentalsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </div>
          <span>Locations de Licences GSM</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-['JetBrains_Mono'] ${
            activeRentalsCount > 0 
              ? 'bg-emerald-500 text-slate-950 font-black' 
              : activeCategory === 'LICENSE_RENTALS' 
                ? 'bg-sky-500/20 text-sky-300 font-bold' 
                : 'bg-slate-800 text-slate-400'
          }`}>
            {totalRentals}
            {activeRentalsCount > 0 && ` (${activeRentalsCount} active)`}
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: LOCATIONS DE LICENCES GSM                                       */}
      {/* ========================================================================= */}
      {activeCategory === 'LICENSE_RENTALS' && (
        <div className="space-y-4">
          {/* Rentals Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Total Locations</span>
              <span className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {totalRentals}
              </span>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Actives / En attente</span>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-black text-sky-400 font-['JetBrains_Mono']">
                  {activeRentalsCount + readyRentalsCount}
                </span>
                {activeRentalsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black animate-pulse">
                    LIVE
                  </span>
                )}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Sessions Terminées</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 font-['JetBrains_Mono']">
                {completedRentalsCount}
              </span>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Dépense Locations</span>
              <span className="text-base sm:text-lg font-black text-slate-200 font-['JetBrains_Mono'] truncate block">
                {currency === 'XOF' ? `${totalSpentRentals.toLocaleString('fr-FR')} XOF` : `$${(totalSpentRentals / 615).toFixed(1)} USD`}
              </span>
            </div>
          </div>

          {/* Sub-Filters and Search for Rentals */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/70 p-3 rounded-2xl border border-slate-800">
            <ScrollableTabsRow accentColor="sky" wrapperClassName="w-full sm:flex-1 sm:min-w-0">
              <button
                onClick={() => setRentalFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  rentalFilter === 'ALL'
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                Toutes ({totalRentals})
              </button>
              <button
                onClick={() => setRentalFilter('ACTIVE_OR_READY')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  rentalFilter === 'ACTIVE_OR_READY'
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                En Cours & Prêtes ({activeRentalsCount + readyRentalsCount})
              </button>
              <button
                onClick={() => setRentalFilter('COMPLETED')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  rentalFilter === 'COMPLETED'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                Terminées ({completedRentalsCount})
              </button>
              <button
                onClick={() => setRentalFilter('EXPIRED')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  rentalFilter === 'EXPIRED'
                    ? 'bg-slate-700 text-slate-100 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                Expirées ({rentalSessions.filter(s => s.status === 'EXPIRED' || s.status === 'REVOKED_ABUSE' || s.status === 'ADMIN_TERMINATED').length})
              </button>
            </ScrollableTabsRow>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={rentalSearchQuery}
                onChange={(e) => setRentalSearchQuery(e.target.value)}
                placeholder="Filtrer logiciel, Réf #RENT..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Rental Sessions List */}
          {filteredRentals.length === 0 ? (
            <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-3">
              <KeyRound className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">Aucune commande de location trouvée</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Vous n'avez pas encore loué de licences de logiciel GSM ou aucune session ne correspond au filtre sélectionné.
              </p>
              <button
                onClick={() => {
                  if (onNavigateTab) {
                    onNavigateTab('rentals');
                  } else {
                    onNavigateToServices();
                  }
                }}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black shadow-md shadow-sky-500/20 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>Découvrir le catalogue de location (10 min à 7 jours)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRentals.map((sess) => {
                const isActive = sess.status === 'ACTIVE';
                const isReady = sess.status === 'READY_TO_START';
                const isCompleted = sess.status === 'COMPLETED' || sess.status === 'EARLY_COMPLETED';
                const isExpired = sess.status === 'EXPIRED' || sess.status === 'REVOKED_ABUSE' || sess.status === 'ADMIN_TERMINATED';

                const endsAtMs = sess.endsAt ? new Date(sess.endsAt).getTime() : null;
                const remainingMs = endsAtMs ? Math.max(0, endsAtMs - nowMs) : null;
                const isUrgent = remainingMs !== null && remainingMs < 300000; // < 5 min

                const busyInfo = busyFeedbackById[sess.id];
                const nextAvailStr = busyInfo?.nextAvailableAt || sess.serverOccupancy?.nextAvailableAt;
                const liveWaitSec = nextAvailStr
                  ? Math.max(0, Math.ceil((new Date(nextAvailStr).getTime() - nowMs) / 1000))
                  : (busyInfo?.remainingSeconds ?? sess.serverOccupancy?.remainingSeconds ?? 0);
                const isBusyOccupied = isReady && Boolean(busyInfo || sess.serverOccupancy?.occupied);
                const liveWaitMessage =
                  liveWaitSec > 0
                    ? `Un autre utilisateur est actuellement connecté sur cet outil. Veuillez patienter encore ${formatWaitTimeFR(liveWaitSec)} avant de vous connecter.`
                    : busyInfo?.message || sess.serverOccupancy?.waitMessage || 'Vérification de la disponibilité en cours…';

                const activeOption = sess.connectionOption || 'OPTION_B_CREDENTIALS';
                const isOptionB = activeOption === 'OPTION_B_CREDENTIALS';

                const username = sess.directLoginUsername || 'Verrouillé jusqu’à activation';
                const password = sess.directLoginPassword || '';
                const isPwVisible = revealedPasswords[sess.id] || false;

                return (
                  <div
                    key={sess.id}
                    className={`bg-slate-900/90 border rounded-2xl p-4 sm:p-5 transition-all shadow-sm space-y-4 ${
                      isActive 
                        ? 'border-emerald-500/40 shadow-emerald-500/5 ring-1 ring-emerald-500/20' 
                        : isReady 
                          ? isBusyOccupied
                            ? 'border-amber-500/40 shadow-amber-500/5'
                            : 'border-sky-500/40 shadow-sky-500/5'
                          : 'border-slate-800 hover:border-slate-700/80'
                    }`}
                  >
                    {/* Header Row: Title, Reference, Price & Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="flex items-start sm:items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : isReady
                              ? isBusyOccupied
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                              : isCompleted
                                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                                : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}>
                          <KeyRound className="w-5 h-5" />
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm sm:text-base font-black text-slate-100">
                              {sess.softwareName}
                            </h3>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-['JetBrains_Mono']">
                              {sess.durationLabel}
                            </span>
                            <span className="text-[10px] text-slate-500 font-['JetBrains_Mono']">
                              #{sess.id}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Réservé le {new Date(sess.createdAt).toLocaleString('fr-FR')}
                            {isActive && sess.startedAt ? ` · Démarré à ${new Date(sess.startedAt).toLocaleTimeString('fr-FR')}` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Price, Escrow & Status Pill */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 flex-wrap">
                        <div className="text-right">
                          <span className="text-sm font-black text-sky-400 font-['JetBrains_Mono'] block">
                            {currency === 'XOF' ? `${sess.pricePaidXof.toLocaleString('fr-FR')} XOF` : `$${(sess.pricePaidXof / 615).toFixed(1)} USD`}
                          </span>
                          {sess.escrowHeldXof > 0 && (
                            <span className="text-[10px] text-amber-400/90 font-['JetBrains_Mono'] block">
                              Caution : {sess.escrowHeldXof.toLocaleString('fr-FR')} XOF ({sess.escrowStatus === 'RELEASED' ? 'restituée' : 'consignée'})
                            </span>
                          )}
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2">
                          {isActive && (
                            <span className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                              isUrgent 
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            }`}>
                              <Clock className="w-3.5 h-3.5 animate-spin" />
                              <span>{remainingMs !== null ? formatCountdownHMS(remainingMs) : 'Actif'}</span>
                            </span>
                          )}

                          {isReady && (
                            <span className={`px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 font-['JetBrains_Mono'] ${
                              isBusyOccupied
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                                : 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                            }`}>
                              <Clock className="w-3.5 h-3.5" />
                              <span>
                                {isBusyOccupied
                                  ? liveWaitSec > 0
                                    ? `Occupé · ~${formatWaitTimeFR(liveWaitSec)}`
                                    : 'Vérification...'
                                  : 'Chrono en pause'}
                              </span>
                            </span>
                          )}

                          {sess.status === 'COMPLETED' && (
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Terminée</span>
                            </span>
                          )}

                          {sess.status === 'EARLY_COMPLETED' && (
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Libéré tôt (+Bonus)</span>
                            </span>
                          )}

                          {isExpired && (
                            <span className="px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider bg-slate-800 text-slate-400 border border-slate-700">
                              Expirée
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Live Occupancy / Ready Banner for READY_TO_START */}
                    {isReady && (
                      <div className={`rounded-2xl p-3.5 border text-xs flex items-start gap-2.5 ${
                        isBusyOccupied
                          ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                          : 'bg-sky-500/10 border-sky-500/30 text-sky-200'
                      }`}>
                        {isBusyOccupied ? (
                          <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        ) : (
                          <Bell className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1">
                          <div className="font-bold">
                            {isBusyOccupied
                              ? liveWaitMessage
                              : 'Outil disponible : votre temps ne démarre que lorsque vous activez vos identifiants ou votre script ci-dessous.'}
                          </div>
                          <div className="text-[11px] opacity-85">
                            {isBusyOccupied
                              ? 'Votre réservation est bien enregistrée et votre temps reste intact. Vous serez alerté automatiquement dès que l’outil sera libre.'
                              : 'Réservation payée et confirmée (non annulable et non remboursable). Activez vos accès quand vous êtes prêt.'}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Connection Options Box (Option B vs Option A) */}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                      {/* Option Switcher Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-200">
                            Mode de Connexion Choisi :
                          </span>
                          <span className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
                            isOptionB
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                          }`}>
                            {isOptionB ? 'Option B : Identifiant & Mot de passe' : 'Option A : Script PowerShell'}
                          </span>
                        </div>

                        {/* Switch Buttons */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSwitchOption(sess, 'OPTION_B_CREDENTIALS')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isOptionB
                                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                            }`}
                          >
                            Option B (Simple)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchOption(sess, 'OPTION_A_LAUNCHER')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              !isOptionB
                                ? 'bg-sky-500 text-slate-950 shadow-sm'
                                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                            }`}
                          >
                            Option A (Script)
                          </button>
                        </div>
                      </div>

                      {/* Content of Option B (Credentials) */}
                      {isOptionB ? (
                        isReady ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-3 space-y-1 opacity-85">
                                <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Nom d’utilisateur / Identifiant</span>
                                </div>
                                <div className="font-['JetBrains_Mono'] text-xs font-bold text-slate-400">
                                  Verrouillé jusqu’à activation
                                </div>
                              </div>
                              <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-3 space-y-1 opacity-85">
                                <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                                  <span>Mot de passe</span>
                                </div>
                                <div className="font-['JetBrains_Mono'] text-xs font-bold text-slate-400">
                                  ••••••••••••••••
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <button
                                type="button"
                                disabled={activatingId === sess.id}
                                onClick={() => handleStartSession(sess)}
                                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-transform active:scale-95 shadow-md shadow-emerald-500/20 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>
                                  {activatingId === sess.id
                                    ? 'Vérification en cours...'
                                    : isBusyOccupied
                                      ? 'Vérifier & Activer mes identifiants'
                                      : 'Insérer / Activer mes identifiants et démarrer'}
                                </span>
                              </button>

                              {sess.downloadUrl && (
                                <a
                                  href={sess.downloadUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline font-bold shrink-0"
                                >
                                  <span>Télécharger le logiciel officiel</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {/* Username Box */}
                              <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-3 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                                    <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Nom d’utilisateur / Identifiant</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(username, `user_${sess.id}`)}
                                    className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    {copiedId === `user_${sess.id}` ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span className="text-emerald-400">Copié !</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copier</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <div className="font-['JetBrains_Mono'] text-xs font-bold text-slate-100 select-all truncate">
                                  {username}
                                </div>
                              </div>

                              {/* Password Box */}
                              <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-3 space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Mot de passe</span>
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => togglePasswordVisibility(sess.id)}
                                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                                      title={isPwVisible ? 'Masquer' : 'Afficher'}
                                    >
                                      {isPwVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => copyToClipboard(password, `pass_${sess.id}`)}
                                      className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      {copiedId === `pass_${sess.id}` ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-400" />
                                          <span className="text-emerald-400">Copié !</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          <span>Copier</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>
                                <div className="font-['JetBrains_Mono'] text-xs font-bold text-emerald-300 select-all truncate">
                                  {isPwVisible ? password : '••••••••••••••••'}
                                </div>
                              </div>
                            </div>

                            {/* Quick Option B Instruction & Download link */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                              <span className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span>Collez l'identifiant et le mot de passe dans l'application officielle du logiciel sur votre PC.</span>
                              </span>

                              {sess.downloadUrl && (
                                <a
                                  href={sess.downloadUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-sky-400 hover:underline font-bold shrink-0"
                                >
                                  <span>Télécharger le logiciel officiel</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        )
                      ) : isReady ? (
                        /* Locked Option A before activation */
                        <div className="space-y-3">
                          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 flex items-center gap-2.5">
                            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>
                              Votre script PowerShell sécurisé sera généré dès l’activation. Votre temps ne démarre qu’à ce moment.
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={activatingId === sess.id}
                            onClick={() => handleStartSession(sess)}
                            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-transform active:scale-95 shadow-md shadow-sky-500/20 cursor-pointer"
                          >
                            <Terminal className="w-3.5 h-3.5" />
                            <span>
                              {activatingId === sess.id
                                ? 'Vérification en cours...'
                                : isBusyOccupied
                                  ? 'Vérifier & Activer le script'
                                  : 'Activer le script et démarrer'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        /* Content of Option A (PowerShell Script once active) */
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 flex items-center gap-1.5">
                              <Terminal className="w-3.5 h-3.5 text-sky-400" />
                              <span>Script PowerShell 1-Clic (Jeton éphémère & Relais USB)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(sess.powershellScript || `# Session ${sess.id}\n$Token = "${sess.ephemeralToken}"\nWrite-Host "Connecté"`, `script_${sess.id}`)}
                              className="text-[11px] px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === `script_${sess.id}` ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Script copié !</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copier le script</span>
                                </>
                              )}
                            </button>
                          </div>

                          <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-sky-300 font-['JetBrains_Mono'] overflow-x-auto whitespace-pre-wrap select-all">
                            {sess.powershellScript || `# NextGenUnlockGSM · Session ${sess.id}\n$Token = "${sess.ephemeralToken}"\nWrite-Host "[NextGen Launcher] Jeton actif."`}
                          </pre>

                          <p className="text-[11px] text-slate-400">
                            Ouvrez <strong>PowerShell</strong> en Administrateur sur Windows et collez le script pour démarrer la passerelle.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Bottom Action Controls: Extend (+10m/+30m), Early Check-Out (ACTIVE only), Zero Cancellation */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      {isReady && (
                        <span className="text-[11px] text-slate-400">
                          Chrono en attente · Aucune annulation ni remboursement après commande.
                        </span>
                      )}

                      {isActive && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleExtendRental(sess, 10)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>+10 min</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExtendRental(sess, 30)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>+30 min</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEarlyCheckout(sess)}
                            className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Terminer plus tôt (Restituer caution + Bonus)</span>
                          </button>
                        </div>
                      )}

                      {!isActive && !isReady && (
                        <span className="text-[11px] text-slate-500">
                          {isCompleted ? 'Location clôturée avec succès.' : 'Session terminée.'}
                        </span>
                      )}

                      <div className="text-[11px] text-slate-400 font-['JetBrains_Mono']">
                        Mode matériel : <strong className="text-slate-300">{sess.accessMode}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: DÉBLOCAGES SERVEUR & CLÉS NCK (COMMANDES GSM CLASSIQUES)         */}
      {/* ========================================================================= */}
      {activeCategory === 'GSM_SERVICES' && (
        <div className="space-y-4">
          {/* GSM Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Total Commandes</span>
              <span className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {totalOrders}
              </span>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">En Cours de Traitement</span>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-black text-amber-400 font-['JetBrains_Mono']">
                  {processingOrders}
                </span>
                {processingOrders > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></span>
                )}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Terminées avec Succès</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 font-['JetBrains_Mono']">
                {completedOrders}
              </span>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <span className="text-xs text-slate-400 block mb-1">Volume Consommé</span>
              <span className="text-base sm:text-lg font-black text-slate-200 font-['JetBrains_Mono'] truncate block">
                {currency === 'XOF' ? `${totalSpentGsm.toLocaleString('fr-FR')} XOF` : `$${(totalSpentGsm / 615).toFixed(1)} USD`}
              </span>
            </div>
          </div>

          {/* Filters and Search Bar for GSM Orders */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/70 p-3 rounded-2xl border border-slate-800">
            <ScrollableTabsRow accentColor="emerald" wrapperClassName="w-full sm:flex-1 sm:min-w-0">
              <button
                onClick={() => setFilterStatus('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterStatus === 'ALL'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                Toutes ({totalOrders})
              </button>
              <button
                onClick={() => setFilterStatus('PROCESSING')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterStatus === 'PROCESSING'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                En Cours ({processingOrders})
              </button>
              <button
                onClick={() => setFilterStatus('COMPLETED')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filterStatus === 'COMPLETED'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60'
                }`}
              >
                Livrées ({completedOrders})
              </button>
            </ScrollableTabsRow>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrer par IMEI, Réf ou Nom..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800">
              <ClipboardList className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-300">Aucune commande trouvée</p>
              <p className="text-xs text-slate-500 mt-1">Vous n'avez pas de commande avec ces critères.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isProcessing = order.status === 'PROCESSING' || order.status === 'PENDING';
                const isCompleted = order.status === 'COMPLETED';

                return (
                  <div
                    key={order.id}
                    className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4 transition-all shadow-sm"
                  >
                    {/* Order Top Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          isCompleted 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4 animate-spin" />}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-100">{order.service_name}</span>
                            <span className="text-[10px] text-slate-500 font-['JetBrains_Mono']">#{order.id}</span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Passée le {new Date(order.created_at).toLocaleString('fr-FR')}
                          </span>
                        </div>
                      </div>

                      {/* Status Pill & Price */}
                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <span className="text-xs font-bold text-emerald-400 font-['JetBrains_Mono']">
                          {currency === 'XOF' ? `${order.price_xof.toLocaleString('fr-FR')} XOF` : `$${(order.price_xof / 615).toFixed(1)} USD`}
                        </span>

                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                          isCompleted 
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}>
                          {isCompleted ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Terminé</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 animate-spin" />
                              <span>En Traitement...</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Order Mid Row (Device & Target IMEI/SN) */}
                    <div className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 text-slate-300">
                        <span className="flex items-center gap-1 text-slate-400">
                          <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                          Appareil : <strong className="text-slate-200 ml-0.5">{order.device_model || 'Générique'}</strong>
                        </span>
                        <span className="text-slate-600">|</span>
                        <span className="flex items-center gap-1 text-slate-400">
                          Cible : 
                          <strong className="text-slate-200 font-['JetBrains_Mono'] ml-0.5">
                            {order.imei_or_sn}
                          </strong>
                        </span>
                      </div>

                      {isProcessing && (
                        <span className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
                          Exécution serveur en cours
                        </span>
                      )}
                    </div>

                    {/* Result Data (Unlocked Code, Licence Credentials or Report) */}
                    {isCompleted && order.result_data && (
                      <div className="mt-2 p-3 bg-slate-950 border border-emerald-500/30 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                            <Key className="w-3.5 h-3.5" />
                            Code / Licence Généré avec Succès
                          </span>
                          {order.result_data.code && (
                            <button
                              onClick={() => copyToClipboard(order.result_data!.code!, `code_${order.id}`)}
                              className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 text-[11px] flex items-center gap-1 border border-slate-800 cursor-pointer"
                            >
                              {copiedId === `code_${order.id}` ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-400 font-bold">Copié !</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copier</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {order.result_data.code && (
                          <div className="bg-slate-900 p-2 rounded-lg font-['JetBrains_Mono'] text-xs font-bold text-emerald-300 break-all select-all">
                            {order.result_data.code}
                          </div>
                        )}

                        {order.result_data.license_key && (
                          <div className="bg-slate-900 p-2 rounded-lg text-xs space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-400">Compte :</span>
                              <span className="font-bold text-slate-200">{order.result_data.license_username}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-400">Clé d'activation :</span>
                              <span className="font-['JetBrains_Mono'] font-bold text-emerald-400">
                                {order.result_data.license_key}
                              </span>
                            </div>
                          </div>
                        )}

                        {order.result_data.report && (
                          <pre className="bg-slate-900 p-2 rounded-lg font-['JetBrains_Mono'] text-[11px] text-slate-300 whitespace-pre-wrap">
                            {order.result_data.report}
                          </pre>
                        )}

                        {order.result_data.instructions && (
                          <p className="text-[11px] text-slate-400 italic">
                            {order.result_data.instructions}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
