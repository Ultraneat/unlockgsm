import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Crown,
  Flame,
  Sparkles,
  Gift,
  Copy,
  Check,
  Share2,
  Wallet,
  Award,
  TrendingUp,
  Coins,
  ShieldCheck,
  RefreshCw,
  Ticket,
  ArrowRight,
  Lock,
  CheckCircle2,
  AlertCircle,
  Zap
} from 'lucide-react';
import {
  UserProfile,
  RewardsSummary,
  AdvantageTogglesConfig,
  PromoCode
} from '../types';
import { api } from '../services/api';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';

interface LoyaltyReferralViewProps {
  currentUser: UserProfile | null;
  currency: 'XOF' | 'USD';
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenWalletModal: () => void;
  onUserUpdated?: (patch: Partial<UserProfile>) => void;
}

export const LoyaltyReferralView: React.FC<LoyaltyReferralViewProps> = ({
  currentUser,
  currency,
  onOpenAuth,
  onOpenWalletModal,
  onUserUpdated,
}) => {
  const [summary, setSummary] = useState<RewardsSummary | null>(null);
  const [guestSettings, setGuestSettings] = useState<{
    advantageSettings: AdvantageTogglesConfig;
    cryptoPaymentEnabled: boolean;
    cryptoBonusPercent: number;
    technicianDiscountPercent: number;
  } | null>(null);
  const [mysteryPromos, setMysteryPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Copy states
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Action loading states
  const [claimingCashback, setClaimingCashback] = useState(false);
  const [claimingStreak, setClaimingStreak] = useState(false);

  // Mystery Box interactive state
  const [mysteryCodeInput, setMysteryCodeInput] = useState('');
  const [openingMystery, setOpeningMystery] = useState(false);
  const [mysteryReveal, setMysteryReveal] = useState<{
    code: string;
    creditedXof: number;
    message: string;
    details?: string;
  } | null>(null);

  // Reseller Voucher Minting state
  const [mintAmount, setMintAmount] = useState<number>(5000);
  const [mintingVoucher, setMintingVoucher] = useState(false);
  const [mintedVouchers, setMintedVouchers] = useState<PromoCode[]>([]);

  const formatPrice = (xof: number) => {
    if (currency === 'USD') {
      return `$${(xof / 615).toFixed(2)} USD`;
    }
    return `${Math.round(xof).toLocaleString('fr-FR')} XOF`;
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const promosPromise = api.getPromoCodes(false).catch(() => [] as PromoCode[]);

      if (currentUser) {
        const [sum, allPromos] = await Promise.all([
          api.getRewardsSummary(),
          promosPromise,
        ]);
        setSummary(sum);
        setMysteryPromos(
          allPromos.filter((p) => p.is_active && p.type === 'MYSTERY_BOX')
        );
      } else {
        const [adv, allPromos] = await Promise.all([
          api.getAdvantageSettings(),
          promosPromise,
        ]);
        setGuestSettings(adv);
        setMysteryPromos(
          allPromos.filter((p) => p.is_active && p.type === 'MYSTERY_BOX')
        );
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de charger les données de fidélité.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopy = (value: string, id: string) => {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleClaimCashback = async () => {
    if (!currentUser) return;
    try {
      setClaimingCashback(true);
      setFeedback(null);
      const res = await api.claimVipCashback();
      setFeedback({ type: 'success', text: res.message });
      if (onUserUpdated) {
        onUserUpdated({
          wallet_balance: res.wallet_balance,
          vip_cashback_balance_xof: 0,
        });
      }
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Erreur lors de la conversion du cashback.' });
    } finally {
      setClaimingCashback(false);
    }
  };

  const handleClaimStreak = async () => {
    if (!currentUser) return;
    try {
      setClaimingStreak(true);
      setFeedback(null);
      const res = await api.claimOrderStreak();
      setFeedback({ type: 'success', text: res.message });
      if (onUserUpdated) {
        onUserUpdated({ wallet_balance: res.wallet_balance });
      }
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Impossible de réclamer le bonus Série.' });
    } finally {
      setClaimingStreak(false);
    }
  };

  const handleOpenMysteryBox = async (codeToOpen?: string) => {
    const code = (codeToOpen || mysteryCodeInput).trim().toUpperCase();
    if (!code) return;
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    try {
      setOpeningMystery(true);
      setFeedback(null);
      setMysteryReveal(null);
      const res = await api.redeemPromoVoucher(code);
      setMysteryReveal({
        code,
        creditedXof: res.credited_amount_xof,
        message: res.message,
        details: res.reward_details,
      });
      setMysteryCodeInput('');
      if (onUserUpdated && typeof res.new_wallet_balance === 'number') {
        onUserUpdated({ wallet_balance: res.new_wallet_balance });
      }
      await loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Impossible d\'ouvrir ce Coffre Mystère.' });
    } finally {
      setOpeningMystery(false);
    }
  };

  const handleMintResellerVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    try {
      setMintingVoucher(true);
      setFeedback(null);
      const res = await api.mintResellerVoucher(mintAmount);
      setMintedVouchers((prev) => [res.promo, ...prev]);
      setFeedback({ type: 'success', text: res.message });
      if (onUserUpdated) {
        onUserUpdated({ wallet_balance: res.wallet_balance });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Impossible de générer le voucher.' });
    } finally {
      setMintingVoucher(false);
    }
  };

  const adv: AdvantageTogglesConfig =
    summary?.advantageSettings ||
    guestSettings?.advantageSettings ||
    DEFAULT_ADVANTAGE_SETTINGS;

  const cryptoEnabled = summary?.cryptoPaymentEnabled ?? guestSettings?.cryptoPaymentEnabled ?? true;
  const cryptoBonus = summary?.cryptoBonusPercent ?? guestSettings?.cryptoBonusPercent ?? 3;
  const techDiscount = summary?.technicianDiscountPercent ?? guestSettings?.technicianDiscountPercent ?? 15;

  const isProOrStaff =
    currentUser &&
    (currentUser.role === 'technician' ||
      currentUser.role === 'manager' ||
      currentUser.role === 'admin');

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        <p className="text-xs text-slate-400">Chargement de vos avantages, parrainages et récompenses VIP...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-950/30 border border-rose-500/30 rounded-2xl p-6 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
        <p className="text-sm text-rose-200 font-semibold">{error}</p>
        <button
          onClick={loadData}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
        >
          Réessayer
        </button>
      </div>
    );
  }

  // Guest View
  if (!currentUser) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-br from-slate-900 via-emerald-950/30 to-slate-950 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-100">
            Programme Parrainage, Cashback VIP & Récompenses
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
            Connectez-vous ou créez un compte gratuit pour obtenir votre code parrain unique, cumuler du cashback à chaque commande et débloquer vos bonus mensuels.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-3xl mx-auto pt-2">
            {adv.referralProgramEnabled && (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> Parrainage Automatique
                </span>
                <p className="text-[11px] text-slate-400">
                  -{adv.referralWelcomeDiscountPercent}% pour vos filleuls & jusqu'à {adv.referralGoldCommissionPercent}% de commission directe sur votre Wallet.
                </p>
              </div>
            )}
            {adv.vipCashbackEnabled && (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" /> Cashback VIP Progressif
                </span>
                <p className="text-[11px] text-slate-400">
                  Récupérez entre {adv.vipBronzeCashbackPercent}% et {adv.vipDiamondCashbackPercent}% de chaque commande terminée en cash convertible.
                </p>
              </div>
            )}
            {adv.orderStreakEnabled && (
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" /> Défi Série Mensuel
                </span>
                <p className="text-[11px] text-slate-400">
                  Complétez {adv.orderStreakTargetCount} commandes dans le mois et recevez +{formatPrice(adv.orderStreakRewardXof)} offerts.
                </p>
              </div>
            )}
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <button
              onClick={() => onOpenAuth('login')}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold"
            >
              Se Connecter
            </button>
            <button
              onClick={() => onOpenAuth('register')}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20"
            >
              Créer mon Compte & Parrainer
            </button>
          </div>
        </div>
      </div>
    );
  }

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const referralLink = `${originUrl}/?ref=${summary?.referral_code || currentUser.referral_code || ''}`;
  const whatsappText = encodeURIComponent(
    `Rejoins NextGenUnlockGSM avec mon code parrain ${summary?.referral_code || ''} pour obtenir -${adv.referralWelcomeDiscountPercent}% sur ta 1ère commande de déblocage IMEI / FRP / iCloud ou licence officielle : ${referralLink}`
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;

  const noModuleEnabled =
    !adv.referralProgramEnabled &&
    !adv.vipCashbackEnabled &&
    !adv.orderStreakEnabled &&
    !adv.promoMysteryBoxEnabled &&
    !(adv.resellerVoucherMintingEnabled && isProOrStaff);

  const streakProgressPct = summary
    ? Math.min(100, Math.round((summary.streak_orders_count / Math.max(1, summary.streak_target_count)) * 100))
    : 0;
  const streakReadyToClaim =
    summary &&
    summary.streak_orders_count >= summary.streak_target_count &&
    !summary.streak_claimed_this_month;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-emerald-950/30 to-slate-950 border border-emerald-500/25 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider">
                Espace Avantages & Fidélité
              </span>
              {summary?.referred_by_name && (
                <span className="px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-bold">
                  Parrainé par {summary.referred_by_name}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-100">
              Parrainage, Cashback VIP & Bonus Directs
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Pilotez vos revenus de parrainage, convertissez votre cashback en solde utilisable et débloquez vos défis mensuels en un clic.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 min-h-[40px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Actualiser</span>
            </button>
            <button
              type="button"
              onClick={onOpenWalletModal}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 min-h-[40px]"
            >
              <Wallet className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Recharger Wallet</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-200 font-bold px-2"
          >
            ✕
          </button>
        </div>
      )}

      {noModuleEnabled && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center space-y-2">
          <Lock className="w-8 h-8 text-slate-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-200">Programme temporairement en pause</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Les campagnes de parrainage, cashback VIP et bonus sont actuellement désactivées par l'administration.
          </p>
        </div>
      )}

      {/* =================================================================== */}
      {/* 1. PROGRAMME PARRAINAGE AUTOMATIQUE & AMBASSADEURS */}
      {/* =================================================================== */}
      {adv.referralProgramEnabled && summary && (
        <section className="bg-slate-900/90 border border-emerald-500/25 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-black text-slate-100">
                    Programme Parrainage & Ambassadeurs
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-black uppercase">
                    Palier {summary.ambassador_tier} • {summary.ambassador_commission_percent}% Commission
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Vos filleuls reçoivent <strong className="text-emerald-400">-{adv.referralWelcomeDiscountPercent}% automatiques</strong> sur leur 1ère commande et vous touchez <strong className="text-emerald-400">{summary.ambassador_commission_percent}%</strong> à vie sur chacune de leurs commandes terminées.
                </p>
              </div>
            </div>

            {adv.referralAutoProThreshold > 0 && currentUser.role === 'client' && (
              <div className="bg-slate-950/90 border border-slate-800 rounded-2xl px-3.5 py-2.5 text-xs shrink-0">
                <span className="text-[10px] text-slate-400 block">Passage Auto Atelier PRO (-{techDiscount}%)</span>
                <span className="font-['JetBrains_Mono'] font-bold text-emerald-400">
                  {summary.active_referrals_count} / {adv.referralAutoProThreshold} filleuls actifs
                </span>
              </div>
            )}
          </div>

          {/* Code & Share Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
            <div className="lg:col-span-4 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 block">Votre Code Parrain</span>
              <div className="flex items-center gap-2">
                <div className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/30 font-['JetBrains_Mono'] text-sm font-black text-emerald-300 tracking-wider">
                  {summary.referral_code}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(summary.referral_code, 'ref_code')}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 min-h-[40px]"
                >
                  {copiedId === 'ref_code' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedId === 'ref_code' ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 block">Lien d'Invitation Direct</span>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={referralLink}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 font-['JetBrains_Mono'] outline-none"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(referralLink, 'ref_link')}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 min-h-[40px]"
                  >
                    {copiedId === 'ref_link' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedId === 'ref_link' ? 'Lien copié' : 'Copier Lien'}</span>
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 min-h-[40px] shadow-md shadow-emerald-500/20"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Partager WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Referral KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5">
              <span className="text-[11px] text-slate-400 block">Filleuls Inscrits</span>
              <span className="text-xl font-black text-slate-100 font-['JetBrains_Mono']">{summary.referrals_count}</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5">
              <span className="text-[11px] text-slate-400 block">Filleuls Actifs</span>
              <span className="text-xl font-black text-sky-400 font-['JetBrains_Mono']">{summary.active_referrals_count}</span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5">
              <span className="text-[11px] text-slate-400 block">Commissions Gagné</span>
              <span className="text-xl font-black text-emerald-400 font-['JetBrains_Mono']">
                {formatPrice(summary.referral_earnings_xof)}
              </span>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5">
              <span className="text-[11px] text-slate-400 block">Taux Ambassadeur</span>
              <span className="text-xl font-black text-amber-400 font-['JetBrains_Mono']">
                +{summary.ambassador_commission_percent}%
              </span>
              <span className="text-[10px] text-slate-500 block">
                Bronze {adv.referralBronzeCommissionPercent}% • Argent {adv.referralSilverCommissionPercent}% • Or {adv.referralGoldCommissionPercent}%
              </span>
            </div>
          </div>

          {/* Filleuls Table */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-200">Liste de vos Filleuls ({summary.referrals.length})</h4>
              <span className="text-[11px] text-slate-400">Crédit auto à chaque commande terminée</span>
            </div>
            {summary.referrals.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Aucun filleul inscrit pour le moment. Partagez votre lien pour démarrer vos commissions passives !
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-[10px] uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Filleul</th>
                      <th className="py-2.5 px-3">Statut</th>
                      <th className="py-2.5 px-3">Commandes</th>
                      <th className="py-2.5 px-3 text-right">Commission Gagnée</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {summary.referrals.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-900/50">
                        <td className="py-2.5 px-4 font-semibold text-slate-200">{log.referred_user_name}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              log.status === 'ACTIVE_REWARDED'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {log.status === 'ACTIVE_REWARDED' ? 'Actif & Rémunéré' : 'En attente 1ère commande'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-['JetBrains_Mono'] text-slate-300">{log.orders_completed}</td>
                        <td className="py-2.5 px-3 text-right font-['JetBrains_Mono'] font-bold text-emerald-400">
                          +{formatPrice(log.commission_earned_xof)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* =================================================================== */}
      {/* 2. CASHBACK VIP PROGRESSIF & 3. DEFI ORDER STREAK */}
      {/* =================================================================== */}
      {(adv.vipCashbackEnabled || adv.orderStreakEnabled) && summary && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* VIP Cashback Card */}
          {adv.vipCashbackEnabled && (
            <section className="bg-slate-900/90 border border-amber-500/25 rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                      <Crown className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-100">Cashback VIP Progressif</h3>
                      <p className="text-xs text-slate-400">
                        Statut actuel : <strong className="text-amber-400">{summary.vip_tier} ({summary.vip_cashback_percent}%)</strong>
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 font-['JetBrains_Mono'] text-xs font-black">
                    {summary.vip_cashback_percent}% Cashback
                  </span>
                </div>

                {/* Progress toward next tier */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Volume cumulé validé</span>
                    <span className="font-['JetBrains_Mono'] font-bold text-slate-200">
                      {formatPrice(summary.total_spent_xof)}
                    </span>
                  </div>
                  {summary.next_vip_tier_label && summary.next_vip_threshold_xof ? (
                    <>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.round((summary.total_spent_xof / summary.next_vip_threshold_xof) * 100))}%`,
                          }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Encore <strong className="text-amber-300">{formatPrice(Math.max(0, summary.next_vip_threshold_xof - summary.total_spent_xof))}</strong> pour atteindre le palier <strong className="text-slate-200">{summary.next_vip_tier_label}</strong>.
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-emerald-400 font-semibold">
                      Palier maximal Diamant atteint ! Vous bénéficiez du taux maximum ({summary.vip_cashback_percent}%).
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-slate-950/90 border border-amber-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block">Cagnotte Cashback Disponible</span>
                  <span className="text-2xl font-black text-amber-400 font-['JetBrains_Mono']">
                    {formatPrice(summary.vip_cashback_balance_xof)}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Cumul total gagné : {formatPrice(summary.vip_total_earned_xof)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={claimingCashback || summary.vip_cashback_balance_xof < 100}
                  onClick={handleClaimCashback}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 min-h-[42px] shrink-0 transition-all"
                >
                  {claimingCashback ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <TrendingUp className="w-4 h-4" />
                  )}
                  <span>Convertir en Solde Wallet</span>
                </button>
              </div>
            </section>
          )}

          {/* Order Streak Card */}
          {adv.orderStreakEnabled && (
            <section className="bg-slate-900/90 border border-sky-500/25 rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-100">Défi Série de Commandes</h3>
                      <p className="text-xs text-slate-400">
                        Mois en cours : <strong className="text-sky-300 font-['JetBrains_Mono']">{summary.streak_month}</strong>
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 font-['JetBrains_Mono'] text-xs font-black">
                    +{formatPrice(summary.streak_reward_xof)}
                  </span>
                </div>

                {/* Visual Stamps */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Progression du défi</span>
                    <span className="font-['JetBrains_Mono'] font-black text-sky-300">
                      {summary.streak_orders_count} / {summary.streak_target_count} commandes
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: Math.min(10, summary.streak_target_count) }).map((_, idx) => {
                      const filled = idx < summary.streak_orders_count;
                      return (
                        <div
                          key={idx}
                          className={`h-9 rounded-xl border flex items-center justify-center text-xs font-black font-['JetBrains_Mono'] transition-all ${
                            filled
                              ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                              : 'bg-slate-900 border-slate-800 text-slate-600'
                          }`}
                        >
                          {filled ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                        </div>
                      );
                    })}
                  </div>

                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full transition-all"
                      style={{ width: `${streakProgressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/90 border border-sky-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  {summary.streak_claimed_this_month ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Bonus mensuel déjà crédité ce mois-ci !
                    </span>
                  ) : streakReadyToClaim ? (
                    <span className="text-sky-300 font-bold">
                      Objectif atteint ! Réclamez votre prime de {formatPrice(summary.streak_reward_xof)}.
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      Plus que <strong className="text-slate-200">{Math.max(0, summary.streak_target_count - summary.streak_orders_count)}</strong> commande(s) validée(s) ce mois-ci.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={claimingStreak || !streakReadyToClaim}
                  onClick={handleClaimStreak}
                  className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 min-h-[42px] shrink-0 transition-all"
                >
                  {claimingStreak ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
                  <span>{summary.streak_claimed_this_month ? 'Réclamé' : 'Réclamer Bonus'}</span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* 4. COFFRE MYSTÈRE INTERACTIF & 5. VOUCHERS REVENDEUR */}
      {/* =================================================================== */}
      {(adv.promoMysteryBoxEnabled || (adv.resellerVoucherMintingEnabled && isProOrStaff)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Interactive Mystery Box Opener */}
          {adv.promoMysteryBoxEnabled && (
            <section className="bg-gradient-to-br from-slate-900 via-fuchsia-950/20 to-slate-950 border border-fuchsia-500/30 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-100">Coffre Mystère Interactif</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Débloquez un code Coffre Mystère pour révéler une récompense cash aléatoire créditée immédiatement sur votre portefeuille.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={mysteryCodeInput}
                  onChange={(e) => setMysteryCodeInput(e.target.value.toUpperCase())}
                  placeholder="Code Coffre (ex: MYSTERY-GSM)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 text-fuchsia-300 font-['JetBrains_Mono'] font-bold text-xs uppercase outline-none"
                />
                <button
                  type="button"
                  disabled={openingMystery || !mysteryCodeInput.trim()}
                  onClick={() => handleOpenMysteryBox()}
                  className="px-4 py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 disabled:opacity-40 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 min-h-[42px] shrink-0"
                >
                  {openingMystery ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
                  <span>Ouvrir le Coffre</span>
                </button>
              </div>

              {mysteryPromos.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-slate-400 block">Coffres Mystères disponibles :</span>
                  <div className="flex flex-wrap gap-2">
                    {mysteryPromos.map((mp) => (
                      <button
                        key={mp.id}
                        type="button"
                        onClick={() => handleOpenMysteryBox(mp.code)}
                        disabled={openingMystery}
                        className="px-3 py-2 rounded-xl bg-slate-950/90 hover:bg-fuchsia-500/15 border border-fuchsia-500/30 text-left transition-all flex items-center gap-2"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
                        <div>
                          <span className="text-xs font-['JetBrains_Mono'] font-black text-fuchsia-300 block">{mp.code}</span>
                          <span className="text-[10px] text-slate-400">{mp.title}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mysteryReveal && (
                <div className="p-4 rounded-2xl bg-fuchsia-950/50 border border-fuchsia-400/50 space-y-1 animate-in zoom-in-95 duration-200">
                  <div className="flex items-center gap-2 text-fuchsia-300 text-xs font-black uppercase">
                    <Sparkles className="w-4 h-4" />
                    <span>Récompense Révélée [{mysteryReveal.code}]</span>
                  </div>
                  <p className="text-lg font-black text-emerald-400 font-['JetBrains_Mono']">
                    +{formatPrice(mysteryReveal.creditedXof)} ajoutés au Wallet !
                  </p>
                  {mysteryReveal.details && (
                    <p className="text-xs text-slate-300">{mysteryReveal.details}</p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Reseller Voucher Minting for Technicians PRO / Staff */}
          {adv.resellerVoucherMintingEnabled && isProOrStaff && (
            <section className="bg-slate-900/90 border border-teal-500/25 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-100">Générateur de Vouchers Revendeur</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Convertissez une partie de votre solde Wallet en carte cadeau <strong className="text-teal-300">GIFT-XXXX</strong> prête à revendre à vos clients en boutique.
                  </p>
                </div>
              </div>

              <form onSubmit={handleMintResellerVoucher} className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {[2000, 5000, 10000, 25000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMintAmount(preset)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold font-['JetBrains_Mono'] border transition-all ${
                        mintAmount === preset
                          ? 'bg-teal-500 text-slate-950 border-teal-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-teal-500/40'
                      }`}
                    >
                      {preset.toLocaleString('fr-FR')} XOF
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={mintAmount}
                    onChange={(e) => setMintAmount(Number(e.target.value))}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-teal-500 text-teal-300 font-['JetBrains_Mono'] font-bold text-xs outline-none"
                  />
                  <button
                    type="submit"
                    disabled={mintingVoucher || mintAmount < 500 || currentUser.wallet_balance < mintAmount}
                    className="px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 min-h-[42px] shrink-0"
                  >
                    {mintingVoucher ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    <span>Créer Voucher ({formatPrice(mintAmount)})</span>
                  </button>
                </div>

                {currentUser.wallet_balance < mintAmount && (
                  <p className="text-[11px] text-rose-400">
                    Solde insuffisant ({formatPrice(currentUser.wallet_balance)} disponibles).
                  </p>
                )}
              </form>

              {mintedVouchers.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-teal-300 block">Vouchers générés durant cette session :</span>
                  {mintedVouchers.map((v) => (
                    <div
                      key={v.id}
                      className="p-3 rounded-xl bg-slate-950 border border-teal-500/30 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-['JetBrains_Mono'] font-black text-teal-300">{v.code}</span>
                        <span className="text-slate-400 ml-2">({formatPrice(v.voucher_amount_xof || 0)})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(v.code, v.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1"
                      >
                        {copiedId === v.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === v.id ? 'Copié' : 'Copier'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* 5. RÉCAPITULATIF DES BONUS AUTOMATIQUES ACTIFS */}
      {/* =================================================================== */}
      {(adv.largeDepositBonusEnabled || (adv.technicianDiscountEnabled && isProOrStaff) || (cryptoEnabled && cryptoBonus > 0)) && (
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Autres Avantages Actifs sur la Plateforme</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {adv.largeDepositBonusEnabled && (
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-200 block">Bonus Gros Dépôt</span>
                  <span className="text-[11px] text-slate-400">
                    +{adv.largeDepositBonusPercent}% offerts dès {formatPrice(adv.largeDepositMinXof)} rechargés
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0" />
              </div>
            )}
            {cryptoEnabled && cryptoBonus > 0 && (
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-200 block">Bonus Dépôt Crypto USDT</span>
                  <span className="text-[11px] text-slate-400">
                    +{cryptoBonus}% ajoutés automatiquement sur Trust Wallet / Web3
                  </span>
                </div>
                <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
              </div>
            )}
            {adv.technicianDiscountEnabled && isProOrStaff && (
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-200 block">Remise Grossiste Atelier PRO</span>
                  <span className="text-[11px] text-slate-400">
                    -{techDiscount}% automatiques sur tout le catalogue GSM
                  </span>
                </div>
                <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
