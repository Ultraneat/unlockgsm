import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Gift,
  Tag,
  Zap,
  Users,
  Percent,
  Plus,
  Trash2,
  Edit3,
  Copy,
  Check,
  Search,
  Filter,
  Flame,
  Clock,
  ShieldCheck,
  Eye,
  RefreshCw,
  Coins,
  ArrowUpRight,
  HelpCircle,
  Award,
  DollarSign,
  AlertCircle,
  Sliders,
  Crown,
  Save,
  Ticket,
  Wallet
} from 'lucide-react';
import {
  PromoCode,
  PromoType,
  PromoRedemption,
  UserProfile,
  DiscountType,
  AdvantageTogglesConfig,
  RewardsSummary
} from '../types';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';
import { api } from '../services/api';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AdminPromoManagerProps {
  currentUser: UserProfile;
  currency: 'XOF' | 'USD';
  onAddNotification?: (notif: { type: 'success' | 'error' | 'info' | 'warning'; title: string; message: string; badge?: string }) => void;
}

export const AdminPromoManager: React.FC<AdminPromoManagerProps> = ({
  currentUser,
  currency,
  onAddNotification,
}) => {
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'EXPIRED' | 'EXHAUSTED'>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditingPromo, setIsEditingPromo] = useState<PromoCode | null>(null);
  const [isRedemptionsModalOpen, setIsRedemptionsModalOpen] = useState(false);
  const [selectedPromoForRedemptions, setSelectedPromoForRedemptions] = useState<PromoCode | null>(null);
  const [redemptionsList, setRedemptionsList] = useState<PromoRedemption[]>([]);
  const [redemptionsLoading, setRedemptionsLoading] = useState(false);

  // Form State
  const [formType, setFormType] = useState<PromoType>('ORDER_DISCOUNT');
  const [formCode, setFormCode] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDiscountType, setFormDiscountType] = useState<DiscountType>('PERCENTAGE');
  const [formDiscountValue, setFormDiscountValue] = useState<number>(15);
  const [formVoucherAmount, setFormVoucherAmount] = useState<number>(5000);
  const [formBoostPercent, setFormBoostPercent] = useState<number>(10);
  const [formMysteryRewardType, setFormMysteryRewardType] = useState<'DISCOUNT_PERCENT' | 'WALLET_CASH'>('DISCOUNT_PERCENT');
  const [formMysteryMinPct, setFormMysteryMinPct] = useState<number>(10);
  const [formMysteryMaxPct, setFormMysteryMaxPct] = useState<number>(35);
  const [formMysteryMinXof, setFormMysteryMinXof] = useState<number>(2000);
  const [formMysteryMaxXof, setFormMysteryMaxXof] = useState<number>(15000);
  const [formAffiliateId, setFormAffiliateId] = useState('');
  const [formAffiliateName, setFormAffiliateName] = useState('');
  const [formAffiliateCommission, setFormAffiliateCommission] = useState<number>(8);
  const [formAudience, setFormAudience] = useState<'ALL' | 'CLIENT_ONLY' | 'TECHNICIAN_ONLY' | 'NEW_USERS_ONLY'>('ALL');
  const [formCategory, setFormCategory] = useState<string>('ALL');
  const [formMinOrderXof, setFormMinOrderXof] = useState<number>(0);
  const [formMaxDiscountXof, setFormMaxDiscountXof] = useState<number | undefined>(undefined);
  const [formUsageLimit, setFormUsageLimit] = useState<number | undefined>(undefined);
  const [formPerUserLimit, setFormPerUserLimit] = useState<number>(1);
  const [formExpiresAt, setFormExpiresAt] = useState<string>('');
  const [formIsFlash, setFormIsFlash] = useState<boolean>(false);
  const [formFlashBadge, setFormFlashBadge] = useState<string>('VENTE FLASH');

  // Batch generator mode
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchCount, setBatchCount] = useState<number>(10);
  const [batchPrefix, setBatchPrefix] = useState<string>('PASS');

  // Copy feedback
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Main Mode Tabs inside Promo Hub
  const [activeSection, setActiveSection] = useState<'PROMO_CODES' | 'ADVANTAGE_TOGGLES' | 'REFERRAL_MONITOR'>('PROMO_CODES');

  // Granular ON/OFF Advantage Toggles State
  const [advSettings, setAdvSettings] = useState<AdvantageTogglesConfig>({ ...DEFAULT_ADVANTAGE_SETTINGS });
  const [cryptoPaymentEnabled, setCryptoPaymentEnabled] = useState<boolean>(true);
  const [cryptoBonusPercent, setCryptoBonusPercent] = useState<number>(3);
  const [technicianDiscountPercent, setTechnicianDiscountPercent] = useState<number>(15);
  const [advLoading, setAdvLoading] = useState<boolean>(false);
  const [advSaving, setAdvSaving] = useState<boolean>(false);

  // Referral & Ambassador Monitor State
  const [referralOverview, setReferralOverview] = useState<RewardsSummary['admin_overview'] | null>(null);
  const [referralLoading, setReferralLoading] = useState<boolean>(false);

  // Load Promos
  const loadPromos = async () => {
    try {
      setLoading(true);
      const data = await api.getPromoCodes(true);
      setPromos(data);
    } catch (err: any) {
      console.error('Failed to load promo codes:', err);
      if (onAddNotification) {
        onAddNotification({
          type: 'error',
          title: 'Erreur',
          message: err.message || 'Impossible de charger les codes promo',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const loadAdvantageSettings = async () => {
    try {
      setAdvLoading(true);
      const data = await api.getAdvantageSettings();
      setAdvSettings({ ...DEFAULT_ADVANTAGE_SETTINGS, ...data.advantageSettings });
      setCryptoPaymentEnabled(data.cryptoPaymentEnabled);
      setCryptoBonusPercent(data.cryptoBonusPercent);
      setTechnicianDiscountPercent(data.technicianDiscountPercent);
    } catch (err: any) {
      console.error('Failed to load advantage settings:', err);
    } finally {
      setAdvLoading(false);
    }
  };

  const loadReferralOverview = async () => {
    try {
      setReferralLoading(true);
      const data = await api.getRewardsSummary();
      setReferralOverview(data.admin_overview || null);
    } catch (err: any) {
      console.error('Failed to load referral overview:', err);
    } finally {
      setReferralLoading(false);
    }
  };

  const handleSaveAdvantageSettings = async () => {
    try {
      setAdvSaving(true);
      const res = await api.updateAdvantageSettings({
        advantageSettings: advSettings,
        cryptoPaymentEnabled,
        cryptoBonusPercent,
        technicianDiscountPercent,
      });
      setAdvSettings({ ...DEFAULT_ADVANTAGE_SETTINGS, ...res.advantageSettings });
      setCryptoPaymentEnabled(res.cryptoPaymentEnabled);
      setCryptoBonusPercent(res.cryptoBonusPercent);
      setTechnicianDiscountPercent(res.technicianDiscountPercent);
      if (onAddNotification) {
        onAddNotification({
          type: 'success',
          title: 'Avantages Mis à Jour',
          message: res.message || 'Les activations ON/OFF et barèmes ont été enregistrés.',
          badge: 'TEMPS RÉEL',
        });
      }
    } catch (err: any) {
      if (onAddNotification) {
        onAddNotification({
          type: 'error',
          title: 'Erreur',
          message: err.message || 'Impossible de sauvegarder les avantages.',
        });
      }
    } finally {
      setAdvSaving(false);
    }
  };

  const toggleAdvantage = (key: keyof AdvantageTogglesConfig) => {
    setAdvSettings(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const applyAllTogglesPreset = (enabled: boolean) => {
    setAdvSettings(prev => ({
      ...prev,
      promoOrderDiscountsEnabled: enabled,
      promoWalletVouchersEnabled: enabled,
      promoDepositBoostEnabled: enabled,
      promoMysteryBoxEnabled: enabled,
      promoAffiliateCodesEnabled: enabled,
      referralProgramEnabled: enabled,
      vipCashbackEnabled: enabled,
      orderStreakEnabled: enabled,
      flashSalesCountdownEnabled: enabled,
      resellerVoucherMintingEnabled: enabled,
      largeDepositBonusEnabled: enabled,
      technicianDiscountEnabled: enabled,
      behavioralDropoffCouponEnabled: enabled,
      licenseRentalEnabled: enabled,
      rentalMicroSessionsEnabled: enabled,
      rentalEscrowEnabled: enabled,
      rentalEarlyCheckoutBonusEnabled: enabled,
      rentalAutoLauncherEnabled: enabled,
    }));
    setCryptoPaymentEnabled(enabled);
  };

  useEffect(() => {
    loadPromos();
    loadAdvantageSettings();
  }, []);

  useEffect(() => {
    if (activeSection === 'REFERRAL_MONITOR') {
      loadReferralOverview();
    }
  }, [activeSection]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    if (onAddNotification) {
      onAddNotification({
        type: 'success',
        title: 'Copié !',
        message: `Code « ${code} » copié dans le presse-papier.`,
        badge: 'PRESSE-PAPIER',
      });
    }
  };

  // Open Redemptions Inspector
  const handleOpenRedemptions = async (promo: PromoCode) => {
    setSelectedPromoForRedemptions(promo);
    setIsRedemptionsModalOpen(true);
    try {
      setRedemptionsLoading(true);
      const list = await api.getPromoRedemptions(promo.id);
      setRedemptionsList(list);
    } catch (err) {
      console.error('Failed to load redemptions:', err);
    } finally {
      setRedemptionsLoading(false);
    }
  };

  // Toggle Active State
  const handleToggleActive = async (promo: PromoCode) => {
    try {
      const updated = await api.updatePromoCode(promo.id, { is_active: !promo.is_active });
      setPromos(prev => prev.map(p => p.id === promo.id ? updated.promo : p));
      if (onAddNotification) {
        onAddNotification({
          type: 'info',
          title: updated.promo.is_active ? 'Promotion Activée' : 'Promotion Désactivée',
          message: `Le code ${promo.code} est désormais ${updated.promo.is_active ? 'actif' : 'inactif'}.`,
        });
      }
    } catch (err: any) {
      alert(err.message || 'Erreur lors du changement de statut');
    }
  };

  // Toggle Flash Sale State
  const handleToggleFlash = async (promo: PromoCode) => {
    try {
      const updated = await api.updatePromoCode(promo.id, { is_flash_sale: !promo.is_flash_sale });
      setPromos(prev => prev.map(p => p.id === promo.id ? updated.promo : p));
      if (onAddNotification) {
        onAddNotification({
          type: 'success',
          title: updated.promo.is_flash_sale ? 'Vente Flash Activée' : 'Vente Flash Retirée',
          message: `Le code ${promo.code} est désormais ${updated.promo.is_flash_sale ? 'mis en avant dans le bandeau' : 'en mode standard'}.`,
        });
      }
    } catch (err: any) {
      alert(err.message || 'Erreur mise à jour flash');
    }
  };

  // Delete Promo
  const handleDeletePromo = async (promo: PromoCode) => {
    if (!confirm(`Supprimer définitivement le code promo « ${promo.code} » ?`)) return;
    try {
      await api.deletePromoCode(promo.id);
      setPromos(prev => prev.filter(p => p.id !== promo.id));
      if (onAddNotification) {
        onAddNotification({
          type: 'success',
          title: 'Code Supprimé',
          message: `Le code ${promo.code} a été supprimé de la base Supabase.`,
        });
      }
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la suppression');
    }
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setIsEditingPromo(null);
    setFormType('ORDER_DISCOUNT');
    setFormCode('');
    setFormTitle('');
    setFormDescription('');
    setFormDiscountType('PERCENTAGE');
    setFormDiscountValue(15);
    setFormVoucherAmount(5000);
    setFormBoostPercent(10);
    setFormMysteryRewardType('DISCOUNT_PERCENT');
    setFormMysteryMinPct(10);
    setFormMysteryMaxPct(35);
    setFormMysteryMinXof(2000);
    setFormMysteryMaxXof(15000);
    setFormAffiliateId('');
    setFormAffiliateName('');
    setFormAffiliateCommission(8);
    setFormAudience('ALL');
    setFormCategory('ALL');
    setFormMinOrderXof(0);
    setFormMaxDiscountXof(undefined);
    setFormUsageLimit(undefined);
    setFormPerUserLimit(1);
    setFormExpiresAt('');
    setFormIsFlash(false);
    setFormFlashBadge('VENTE FLASH');
    setIsBatchMode(false);
    setBatchCount(10);
    setBatchPrefix('PASS');
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (promo: PromoCode) => {
    setIsEditingPromo(promo);
    setFormType(promo.type);
    setFormCode(promo.code);
    setFormTitle(promo.title);
    setFormDescription(promo.description || '');
    setFormDiscountType(promo.discount_type || 'PERCENTAGE');
    setFormDiscountValue(promo.discount_value || 15);
    setFormVoucherAmount(promo.voucher_amount_xof || 5000);
    setFormBoostPercent(promo.boost_percent || 10);
    setFormMysteryRewardType(promo.mystery_reward_type || 'DISCOUNT_PERCENT');
    setFormMysteryMinPct(promo.mystery_min_percent || 10);
    setFormMysteryMaxPct(promo.mystery_max_percent || 35);
    setFormMysteryMinXof(promo.mystery_min_xof || 2000);
    setFormMysteryMaxXof(promo.mystery_max_xof || 15000);
    setFormAffiliateId(promo.affiliate_partner_id || '');
    setFormAffiliateName(promo.affiliate_partner_name || '');
    setFormAffiliateCommission(promo.affiliate_commission_percent || 8);
    setFormAudience(promo.target_audience || 'ALL');
    setFormCategory(promo.target_category || 'ALL');
    setFormMinOrderXof(promo.min_order_amount_xof || 0);
    setFormMaxDiscountXof(promo.max_discount_xof || undefined);
    setFormUsageLimit(typeof promo.usage_limit === 'number' ? promo.usage_limit : undefined);
    setFormPerUserLimit(promo.per_user_limit || 1);
    setFormExpiresAt(promo.expires_at ? promo.expires_at.slice(0, 16) : '');
    setFormIsFlash(!!promo.is_flash_sale);
    setFormFlashBadge(promo.flash_badge_text || 'VENTE FLASH');
    setIsBatchMode(false);
    setIsCreateModalOpen(true);
  };

  // Submit Create or Edit
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);

      const payload: any = {
        type: formType,
        title: formTitle.trim(),
        description: formDescription.trim(),
        target_audience: formAudience,
        target_category: formCategory,
        min_order_amount_xof: Number(formMinOrderXof || 0),
        per_user_limit: Number(formPerUserLimit || 1),
        is_flash_sale: formIsFlash,
        flash_badge_text: formIsFlash ? formFlashBadge.trim() : undefined,
        expires_at: formExpiresAt ? new Date(formExpiresAt).toISOString() : undefined,
        usage_limit: formUsageLimit ? Number(formUsageLimit) : null,
        max_discount_xof: formMaxDiscountXof ? Number(formMaxDiscountXof) : undefined,
      };

      if (formType === 'ORDER_DISCOUNT') {
        payload.discount_type = formDiscountType;
        payload.discount_value = Number(formDiscountValue);
      } else if (formType === 'WALLET_VOUCHER') {
        payload.voucher_amount_xof = Number(formVoucherAmount);
      } else if (formType === 'DEPOSIT_BOOST') {
        payload.boost_percent = Number(formBoostPercent);
      } else if (formType === 'MYSTERY_BOX') {
        payload.mystery_reward_type = formMysteryRewardType;
        if (formMysteryRewardType === 'DISCOUNT_PERCENT') {
          payload.mystery_min_percent = Number(formMysteryMinPct);
          payload.mystery_max_percent = Number(formMysteryMaxPct);
        } else {
          payload.mystery_min_xof = Number(formMysteryMinXof);
          payload.mystery_max_xof = Number(formMysteryMaxXof);
        }
      } else if (formType === 'AFFILIATE_PARTNER') {
        payload.discount_type = formDiscountType;
        payload.discount_value = Number(formDiscountValue);
        payload.affiliate_partner_id = formAffiliateId.trim() || undefined;
        payload.affiliate_partner_name = formAffiliateName.trim() || 'Partenaire GSM';
        payload.affiliate_commission_percent = Number(formAffiliateCommission || 8);
      }

      if (isEditingPromo) {
        payload.code = formCode.trim().toUpperCase();
        const res = await api.updatePromoCode(isEditingPromo.id, payload);
        setPromos(prev => prev.map(p => p.id === isEditingPromo.id ? res.promo : p));
        if (onAddNotification) {
          onAddNotification({
            type: 'success',
            title: 'Promotion Modifiée',
            message: `Le code ${res.promo.code} a été mis à jour et synchronisé dans Supabase.`,
          });
        }
      } else {
        if (isBatchMode && formType === 'WALLET_VOUCHER') {
          payload.is_batch = true;
          payload.batch_count = batchCount;
          payload.batch_prefix = batchPrefix.trim().toUpperCase();
          const res = await api.createPromoCode(payload);
          if (res.codes) {
            setPromos(prev => [...res.codes!, ...prev]);
          }
          if (onAddNotification) {
            onAddNotification({
              type: 'success',
              title: 'Lot de Cartes Généré',
              message: `${res.created_count || batchCount} bons cadeaux créés et persistés dans Supabase !`,
              badge: 'BATCH GENERATOR',
            });
          }
        } else {
          payload.code = formCode.trim().toUpperCase();
          const res = await api.createPromoCode(payload);
          if (res.promo) {
            setPromos(prev => [res.promo!, ...prev]);
          }
          if (onAddNotification) {
            onAddNotification({
              type: 'success',
              title: 'Code Promo Créé',
              message: `Code ${payload.code} créé avec succès et synchronisé partout.`,
              badge: 'NOUVEAU',
            });
          }
        }
      }

      setIsCreateModalOpen(false);
    } catch (err: any) {
      alert(err.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setSubmitting(false);
    }
  };

  // Helper type badge
  const getTypeBadge = (type: PromoType) => {
    switch (type) {
      case 'ORDER_DISCOUNT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            <Tag className="w-3 h-3" />
            Remise Commande
          </span>
        );
      case 'WALLET_VOUCHER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Gift className="w-3 h-3" />
            Bon Portefeuille
          </span>
        );
      case 'DEPOSIT_BOOST':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Zap className="w-3 h-3" />
            Multiplicateur Dépôt
          </span>
        );
      case 'MYSTERY_BOX':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/30">
            <Sparkles className="w-3 h-3" />
            Coffre Mystère
          </span>
        );
      case 'AFFILIATE_PARTNER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <Users className="w-3 h-3" />
            Partenaire Affilié
          </span>
        );
      default:
        return null;
    }
  };

  // Summary calculation
  const totalCodesCount = promos.length;
  const activeCodesCount = promos.filter(p => p.is_active).length;
  const totalUsagesCount = promos.reduce((sum, p) => sum + (p.usage_count || 0), 0);
  const flashSalesCount = promos.filter(p => p.is_flash_sale && p.is_active).length;

  // Filtered List
  const filteredPromos = promos.filter(p => {
    // Search
    const matchesSearch =
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (p.affiliate_partner_name && p.affiliate_partner_name.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    // Type
    if (selectedTypeFilter !== 'ALL' && p.type !== selectedTypeFilter) {
      return false;
    }

    // Status
    if (statusFilter === 'ACTIVE' && !p.is_active) return false;
    if (statusFilter === 'EXPIRED') {
      if (!p.expires_at || new Date(p.expires_at) >= new Date()) return false;
    }
    if (statusFilter === 'EXHAUSTED') {
      if (typeof p.usage_limit !== 'number' || p.usage_count < p.usage_limit) return false;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner / Metrics Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/20 rounded-3xl p-5 sm:p-6 relative overflow-hidden shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
          <Sparkles className="w-40 h-40 text-amber-400" />
        </div>

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-400 animate-pulse" />
                Moteur NextGen Promos & Vouchers 2026
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Supabase Synchronisé
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-100 font-['JetBrains_Mono'] tracking-tight">
              Gestionnaire des Promotions & Bons Cadeaux
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl">
              Configurez des remises sur commande, générez des cartes cadeaux pour ateliers, activez des multiplicateurs de recharge crypto et des codes d'affiliation avec commissions automatiques.
            </p>
          </div>

          {/* Create Button */}
          <button
            onClick={handleOpenCreateModal}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm flex items-center gap-2 shadow-lg shadow-amber-500/25 transition-all transform hover:-translate-y-0.5 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Créer ou Générer un Code</span>
          </button>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800/80">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3">
            <span className="text-[11px] font-medium text-slate-400 block">Total Codes Actifs</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-black text-slate-100 font-['JetBrains_Mono']">{activeCodesCount}</span>
              <span className="text-[10px] text-slate-500">/ {totalCodesCount} total</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3">
            <span className="text-[11px] font-medium text-slate-400 block">Utilisations Cumulées</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-black text-emerald-400 font-['JetBrains_Mono']">{totalUsagesCount}</span>
              <span className="text-[10px] text-emerald-500/70 font-bold">validations</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3">
            <span className="text-[11px] font-medium text-slate-400 block">Ventes Flash En Ligne</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-black text-amber-400 font-['JetBrains_Mono']">{flashSalesCount}</span>
              <span className="text-[10px] text-amber-500/70 font-bold">bandeau live</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3">
            <span className="text-[11px] font-medium text-slate-400 block">Types Supportés</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-black text-indigo-400 font-['JetBrains_Mono']">5</span>
              <span className="text-[10px] text-indigo-400/70 font-semibold">Mécaniques</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs with Visible Scrollbar & Left/Right Arrows */}
      <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-2">
        <ScrollableTabsRow accentColor="amber">
          <button
            type="button"
            onClick={() => setActiveSection('PROMO_CODES')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 min-h-[40px] ${
              activeSection === 'PROMO_CODES'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Codes Promo & Vouchers ({promos.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('ADVANTAGE_TOGGLES')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 min-h-[40px] ${
              activeSection === 'ADVANTAGE_TOGGLES'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Contrôle des Avantages (ON / OFF)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('REFERRAL_MONITOR')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 min-h-[40px] ${
              activeSection === 'REFERRAL_MONITOR'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Parrainages & Ambassadeurs</span>
          </button>
        </ScrollableTabsRow>
      </div>

      {activeSection === 'PROMO_CODES' && (
        <>
      {/* Control Bar (Search & Filter Tabs) */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Type Filter Buttons with Visible Scrollbar & Left/Right Buttons */}
        <div className="flex-1 min-w-0">
          <ScrollableTabsRow accentColor="amber" className="text-xs font-bold">
            {[
              { id: 'ALL', label: 'Tous', icon: Sparkles },
              { id: 'ORDER_DISCOUNT', label: 'Remises Commande', icon: Tag },
              { id: 'WALLET_VOUCHER', label: 'Bons Portefeuille', icon: Gift },
              { id: 'DEPOSIT_BOOST', label: 'Multiplicateurs Dépôt', icon: Zap },
              { id: 'MYSTERY_BOX', label: 'Mystery Boxes', icon: Coins },
              { id: 'AFFILIATE_PARTNER', label: 'Affiliés & Partenaires', icon: Users },
            ].map(tab => {
              const Icon = tab.icon;
              const active = selectedTypeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTypeFilter(tab.id)}
                  className={`px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 min-h-[38px] ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </ScrollableTabsRow>
        </div>

        {/* Search Input & Status Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Rechercher code, titre..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">Tous statuts</option>
            <option value="ACTIVE">Actifs uniquement</option>
            <option value="EXPIRED">Expirés</option>
            <option value="EXHAUSTED">Quotas atteints</option>
          </select>

          <button
            onClick={loadPromos}
            disabled={loading}
            title="Rafraîchir"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Promos Grid / Cards */}
      {loading ? (
        <div className="py-16 text-center">
          <RefreshCw className="w-8 h-8 text-amber-500 animate-spin mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Chargement des codes promo et vouchers depuis Supabase...</p>
        </div>
      ) : filteredPromos.length === 0 ? (
        <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl p-12 text-center">
          <Gift className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-300">Aucun code promotionnel trouvé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {searchTerm || selectedTypeFilter !== 'ALL' || statusFilter !== 'ALL'
              ? 'Aucun résultat ne correspond à vos filtres de recherche actuels.'
              : 'Commencez par créer votre premier code de réduction ou un lot de cartes cadeaux en cliquant sur "Créer ou Générer un Code".'}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="mt-4 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Créer une première promo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPromos.map(promo => {
            const isExpired = promo.expires_at && new Date(promo.expires_at) < new Date();
            const isExhausted = typeof promo.usage_limit === 'number' && promo.usage_count >= promo.usage_limit;
            const isLive = promo.is_active && !isExpired && !isExhausted;

            return (
              <div
                key={promo.id}
                className={`group bg-slate-900/80 border rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-all relative overflow-hidden ${
                  !promo.is_active
                    ? 'border-slate-800/60 opacity-60'
                    : promo.is_flash_sale
                    ? 'border-amber-500/50 shadow-lg shadow-amber-500/5 hover:border-amber-400'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Top Flash Sale Badge if any */}
                {promo.is_flash_sale && (
                  <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-amber-600 text-slate-950 text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-bl-xl shadow-sm flex items-center gap-1">
                    <Flame className="w-3 h-3 text-slate-950" />
                    <span>{promo.flash_badge_text || 'VENTE FLASH'}</span>
                  </div>
                )}

                <div>
                  {/* Header row */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {getTypeBadge(promo.type)}

                    {/* Status Pill */}
                    <div className="flex items-center gap-1">
                      {isLive ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Actif et prêt à l'emploi" />
                      ) : isExpired ? (
                        <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded">Expiré</span>
                      ) : isExhausted ? (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">Épuisé</span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">Inactif</span>
                      )}
                    </div>
                  </div>

                  {/* Promo Code Box with 1-click copy */}
                  <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between mb-3 group-hover:border-slate-700 transition-colors">
                    <div className="font-['JetBrains_Mono'] text-lg font-black tracking-wider text-slate-100 flex items-center gap-2">
                      <span>{promo.code}</span>
                    </div>

                    <button
                      onClick={() => handleCopyCode(promo.code)}
                      title="Copier le code"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1 text-xs"
                    >
                      {copiedCode === promo.code ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Title & Description */}
                  <h4 className="text-sm font-bold text-slate-100 leading-snug">{promo.title}</h4>
                  {promo.description && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{promo.description}</p>
                  )}

                  {/* Value / Reward Details */}
                  <div className="mt-3 p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/60 space-y-1 text-xs">
                    {promo.type === 'ORDER_DISCOUNT' && (
                      <div className="flex items-center justify-between text-indigo-300 font-semibold">
                        <span>Réduction :</span>
                        <span className="font-['JetBrains_Mono'] text-sm font-black text-indigo-400">
                          {promo.discount_type === 'PERCENTAGE'
                            ? `-${promo.discount_value}%`
                            : `-${(promo.discount_value || 0).toLocaleString('fr-FR')} XOF`}
                        </span>
                      </div>
                    )}

                    {promo.type === 'WALLET_VOUCHER' && (
                      <div className="flex items-center justify-between text-amber-300 font-semibold">
                        <span>Crédit Solde Direct :</span>
                        <span className="font-['JetBrains_Mono'] text-sm font-black text-amber-400">
                          +{(promo.voucher_amount_xof || 0).toLocaleString('fr-FR')} XOF
                        </span>
                      </div>
                    )}

                    {promo.type === 'DEPOSIT_BOOST' && (
                      <div className="flex items-center justify-between text-cyan-300 font-semibold">
                        <span>Bonus Recharge :</span>
                        <span className="font-['JetBrains_Mono'] text-sm font-black text-cyan-400">
                          +{promo.boost_percent}% Cash Offert
                        </span>
                      </div>
                    )}

                    {promo.type === 'MYSTERY_BOX' && (
                      <div className="flex items-center justify-between text-fuchsia-300 font-semibold">
                        <span>Cadeau Mystère :</span>
                        <span className="font-['JetBrains_Mono'] text-sm font-black text-fuchsia-400">
                          {promo.mystery_reward_type === 'DISCOUNT_PERCENT'
                            ? `${promo.mystery_min_percent}% à ${promo.mystery_max_percent}%`
                            : `${(promo.mystery_min_xof || 2000).toLocaleString('fr-FR')} à ${(promo.mystery_max_xof || 15000).toLocaleString('fr-FR')} XOF`}
                        </span>
                      </div>
                    )}

                    {promo.type === 'AFFILIATE_PARTNER' && (
                      <>
                        <div className="flex items-center justify-between text-emerald-300 font-semibold">
                          <span>Remise Acheteur :</span>
                          <span className="font-['JetBrains_Mono'] text-sm font-black text-emerald-400">
                            -{promo.discount_value}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400 text-[11px] pt-1 border-t border-slate-800">
                          <span>Commission {promo.affiliate_partner_name || 'Partenaire'} :</span>
                          <span className="text-emerald-400 font-bold font-['JetBrains_Mono']">
                            +{promo.affiliate_commission_percent || 8}%
                          </span>
                        </div>
                      </>
                    )}

                    {/* Constraints row */}
                    {promo.min_order_amount_xof ? (
                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span>Min. Commande :</span>
                        <span className="font-['JetBrains_Mono']">{promo.min_order_amount_xof.toLocaleString('fr-FR')} XOF</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Usage Meter */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span>Utilisations :</span>
                      <span className="font-['JetBrains_Mono'] font-bold text-slate-200">
                        {promo.usage_count}
                        {typeof promo.usage_limit === 'number' ? ` / ${promo.usage_limit}` : ' (Illimité)'}
                      </span>
                    </div>
                    {typeof promo.usage_limit === 'number' && (
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isExhausted ? 'bg-rose-500' : 'bg-amber-500'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round((promo.usage_count / promo.usage_limit) * 100))}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Actions Bar */}
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  {/* Left: View Redemptions */}
                  <button
                    onClick={() => handleOpenRedemptions(promo)}
                    className="text-xs font-semibold text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Historique ({promo.usage_count})</span>
                  </button>

                  {/* Right: Quick actions */}
                  <div className="flex items-center gap-1">
                    {/* Toggle Flash */}
                    <button
                      onClick={() => handleToggleFlash(promo)}
                      title={promo.is_flash_sale ? 'Retirer du bandeau Vente Flash' : 'Mettre en avant dans le bandeau Vente Flash'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        promo.is_flash_sale
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                    </button>

                    {/* Toggle Active */}
                    <button
                      onClick={() => handleToggleActive(promo)}
                      title={promo.is_active ? 'Désactiver' : 'Activer'}
                      className={`p-1.5 rounded-lg transition-colors text-xs font-bold ${
                        promo.is_active
                          ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                          : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {promo.is_active ? 'ON' : 'OFF'}
                    </button>

                    {/* Edit */}
                    <button
                      onClick={() => handleOpenEditModal(promo)}
                      title="Modifier les règles"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => handleDeletePromo(promo)}
                      title="Supprimer définitivement"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: GRANULAR ON/OFF ADVANTAGE TOGGLES */}
      {/* ========================================================================= */}
      {activeSection === 'ADVANTAGE_TOGGLES' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-amber-500/30 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-100 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                <span>Activation Indépendante de Chaque Type d'Avantage (ON / OFF)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Activez ou désactivez chaque mécanique individuellement. Tout avantage désactivé est immédiatement bloqué côté serveur (API) et masqué aux utilisateurs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => applyAllTogglesPreset(true)}
                className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold min-h-[40px]"
              >
                Tout Activer
              </button>
              <button
                type="button"
                onClick={() => applyAllTogglesPreset(false)}
                className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold min-h-[40px]"
              >
                Tout Désactiver
              </button>
              <button
                type="button"
                disabled={advSaving || advLoading}
                onClick={handleSaveAdvantageSettings}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 min-h-[40px]"
              >
                {advSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Enregistrer la Configuration</span>
              </button>
            </div>
          </div>

          {advLoading ? (
            <div className="py-14 text-center">
              <RefreshCw className="w-7 h-7 text-amber-400 animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-400">Chargement des paramètres d'avantages...</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Group 1: 5 Promo Code Mechanics */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  <span>1. Mécaniques de Codes Promo & Bons Cadeaux (5 Switches Indépendants)</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {[
                    {
                      key: 'promoOrderDiscountsEnabled' as const,
                      title: 'Remises Commande (% / XOF)',
                      desc: 'Autorise les codes ORDER_DISCOUNT lors du paiement des commandes GSM & Licences.',
                    },
                    {
                      key: 'promoWalletVouchersEnabled' as const,
                      title: 'Bons Cadeaux Portefeuille',
                      desc: 'Autorise l\'activation de codes WALLET_VOUCHER dans le portefeuille.',
                    },
                    {
                      key: 'promoDepositBoostEnabled' as const,
                      title: 'Multiplicateurs de Dépôt',
                      desc: 'Autorise les codes DEPOSIT_BOOST (+X% cash offert lors des recharges).',
                    },
                    {
                      key: 'promoMysteryBoxEnabled' as const,
                      title: 'Coffre Mystère Interactif',
                      desc: 'Active l\'ouverture de codes MYSTERY_BOX à récompense aléatoire.',
                    },
                    {
                      key: 'promoAffiliateCodesEnabled' as const,
                      title: 'Codes Partenaires Affiliés',
                      desc: 'Active les codes AFFILIATE_PARTNER avec remise acheteur + commission.',
                    },
                  ].map((item) => {
                    const isOn = Boolean(advSettings[item.key]);
                    return (
                      <div
                        key={item.key}
                        className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                          isOn
                            ? 'bg-slate-950/90 border-emerald-500/35'
                            : 'bg-slate-950/40 border-slate-800/80 opacity-75'
                        }`}
                      >
                        <div className="space-y-1">
                          <span className="text-xs font-bold text-slate-100 block">{item.title}</span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          onClick={() => toggleAdvantage(item.key)}
                          className={`shrink-0 w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                            isOn ? 'bg-emerald-500' : 'bg-slate-700'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                              isOn ? 'translate-x-6' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: Referral Program & Ambassador Tiers */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span>2. Programme Parrainage Automatique (?ref=) & Ambassadeurs</span>
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Lien unique par utilisateur, remise automatique sur la 1ère commande du filleul et commissions créditées sur le Wallet du parrain.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-bold ${advSettings.referralProgramEnabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {advSettings.referralProgramEnabled ? 'ACTIF (ON)' : 'DÉSACTIVÉ (OFF)'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={advSettings.referralProgramEnabled}
                      onClick={() => toggleAdvantage('referralProgramEnabled')}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                        advSettings.referralProgramEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${advSettings.referralProgramEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Remise 1ère Cmd Filleul (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={advSettings.referralWelcomeDiscountPercent}
                      onChange={(e) => setAdvSettings(prev => ({ ...prev, referralWelcomeDiscountPercent: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-emerald-300 font-['JetBrains_Mono'] font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Com. Bronze 0-4 filleuls (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={advSettings.referralBronzeCommissionPercent}
                      onChange={(e) => setAdvSettings(prev => ({ ...prev, referralBronzeCommissionPercent: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono'] font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Com. Argent 5-14 filleuls (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={advSettings.referralSilverCommissionPercent}
                      onChange={(e) => setAdvSettings(prev => ({ ...prev, referralSilverCommissionPercent: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono'] font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Com. Or 15+ filleuls (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={advSettings.referralGoldCommissionPercent}
                      onChange={(e) => setAdvSettings(prev => ({ ...prev, referralGoldCommissionPercent: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-['JetBrains_Mono'] font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Seuil Auto Atelier PRO</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={advSettings.referralAutoProThreshold}
                      onChange={(e) => setAdvSettings(prev => ({ ...prev, referralAutoProThreshold: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-['JetBrains_Mono'] font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Group 3: VIP Cashback & Order Streak */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* VIP Cashback */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-2">
                        <Crown className="w-4 h-4" />
                        <span>3. Cashback VIP Progressif</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Pourcentage cumulé dans la cagnotte à chaque commande terminée.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={advSettings.vipCashbackEnabled}
                      onClick={() => toggleAdvantage('vipCashbackEnabled')}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        advSettings.vipCashbackEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${advSettings.vipCashbackEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { key: 'vipBronzeCashbackPercent' as const, label: 'Bronze (%)' },
                      { key: 'vipSilverCashbackPercent' as const, label: 'Argent (%)' },
                      { key: 'vipGoldCashbackPercent' as const, label: 'Or (%)' },
                      { key: 'vipDiamondCashbackPercent' as const, label: 'Diamant (%)' },
                    ].map((tier) => (
                      <div key={tier.key}>
                        <label className="text-[11px] text-slate-400 block mb-1">{tier.label}</label>
                        <input
                          type="number"
                          min={0}
                          max={25}
                          step={0.5}
                          value={advSettings[tier.key]}
                          onChange={(e) => setAdvSettings(prev => ({ ...prev, [tier.key]: Number(e.target.value) }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-['JetBrains_Mono'] font-bold"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Streak */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-sky-400 flex items-center gap-2">
                        <Flame className="w-4 h-4" />
                        <span>4. Défi Série de Commandes (Order Streak)</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Prime mensuelle automatique dès que l'objectif de commandes est atteint.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={advSettings.orderStreakEnabled}
                      onClick={() => toggleAdvantage('orderStreakEnabled')}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        advSettings.orderStreakEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${advSettings.orderStreakEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Commandes requises / mois</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={advSettings.orderStreakTargetCount}
                        onChange={(e) => setAdvSettings(prev => ({ ...prev, orderStreakTargetCount: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-['JetBrains_Mono'] font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Prime Récompense (XOF)</label>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        value={advSettings.orderStreakRewardXof}
                        onChange={(e) => setAdvSettings(prev => ({ ...prev, orderStreakRewardXof: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-emerald-300 font-['JetBrains_Mono'] font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 4: Commercial Innovations, PRO Discount, Crypto & Behavioral Dropoff */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>5. Innovations Conversion, Remise PRO & Bonus Paiement</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Flash Sale Countdown */}
                  <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-slate-100 block">Compte à rebours Ventes Flash</span>
                      <span className="text-[11px] text-slate-400">Affiche le chronomètre live sur les promos Flash avec date d'expiration.</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={advSettings.flashSalesCountdownEnabled}
                      onClick={() => toggleAdvantage('flashSalesCountdownEnabled')}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${advSettings.flashSalesCountdownEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${advSettings.flashSalesCountdownEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  {/* Reseller Voucher Minting */}
                  <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-slate-100 block">Vouchers Revendeurs (Techniciens PRO)</span>
                      <span className="text-[11px] text-slate-400">Permet aux ateliers PRO de générer des cartes cadeaux GIFT-XXXX depuis leur Wallet.</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={advSettings.resellerVoucherMintingEnabled}
                      onClick={() => toggleAdvantage('resellerVoucherMintingEnabled')}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${advSettings.resellerVoucherMintingEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${advSettings.resellerVoucherMintingEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  {/* Large Deposit Bonus */}
                  <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold text-slate-100 block">Bonus Automatique Gros Dépôt</span>
                        <span className="text-[11px] text-slate-400">Ajoute un bonus % automatique dès qu'une recharge dépasse le seuil.</span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={advSettings.largeDepositBonusEnabled}
                        onClick={() => toggleAdvantage('largeDepositBonusEnabled')}
                        className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${advSettings.largeDepositBonusEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${advSettings.largeDepositBonusEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Seuil Min (XOF)</label>
                        <input
                          type="number"
                          min={5000}
                          step={5000}
                          value={advSettings.largeDepositMinXof}
                          onChange={(e) => setAdvSettings(prev => ({ ...prev, largeDepositMinXof: Number(e.target.value) }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Bonus (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={advSettings.largeDepositBonusPercent}
                          onChange={(e) => setAdvSettings(prev => ({ ...prev, largeDepositBonusPercent: Number(e.target.value) }))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300 font-['JetBrains_Mono']"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Technician PRO Discount + Crypto Bonus + Behavioral Coupon */}
                  <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold text-slate-100 block">Remise Atelier PRO & Bonus Crypto</span>
                        <span className="text-[11px] text-slate-400">Contrôlez la remise grossiste et le bonus USDT directement ici.</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-slate-400">PRO</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={advSettings.technicianDiscountEnabled}
                          onClick={() => toggleAdvantage('technicianDiscountEnabled')}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors ${advSettings.technicianDiscountEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 rounded-full bg-slate-950 transition-transform ${advSettings.technicianDiscountEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                        </button>
                        <span className="text-[10px] text-slate-400 ml-1">Crypto</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={cryptoPaymentEnabled}
                          onClick={() => setCryptoPaymentEnabled(v => !v)}
                          className={`w-10 h-5 rounded-full p-0.5 transition-colors ${cryptoPaymentEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 rounded-full bg-slate-950 transition-transform ${cryptoPaymentEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Remise PRO (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={technicianDiscountPercent}
                          onChange={(e) => setTechnicianDiscountPercent(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300 font-['JetBrains_Mono']"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Bonus Crypto (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={25}
                          value={cryptoBonusPercent}
                          onChange={(e) => setCryptoBonusPercent(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300 font-['JetBrains_Mono']"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 flex items-center justify-between mb-1">
                          <span>Relance Bot</span>
                          <input
                            type="checkbox"
                            checked={advSettings.behavioralDropoffCouponEnabled}
                            onChange={(e) => setAdvSettings(prev => ({ ...prev, behavioralDropoffCouponEnabled: e.target.checked }))}
                            className="accent-amber-500"
                          />
                        </label>
                        <input
                          type="text"
                          value={advSettings.behavioralDropoffCouponCode || ''}
                          onChange={(e) => setAdvSettings(prev => ({ ...prev, behavioralDropoffCouponCode: e.target.value.toUpperCase() }))}
                          placeholder="BIENVENUE10"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-amber-300 font-['JetBrains_Mono'] uppercase"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 5: License & Software Rental Engine Toggles */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span>6. Location de Licences GSM (10m–7j, Caution Escrow & Auto-Launcher)</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {[
                    {
                      key: 'licenseRentalEnabled' as const,
                      title: 'Service Location de Licences',
                      desc: 'Active ou suspend la page publique Location de Licences & réservations.',
                    },
                    {
                      key: 'rentalMicroSessionsEnabled' as const,
                      title: 'Micro-Sessions (10m, 20m, 30m, 1h, 2h)',
                      desc: 'Autorise les locations flash ultra-courtes via le pont USB Cloud.',
                    },
                    {
                      key: 'rentalEscrowEnabled' as const,
                      title: 'Caution Smart Wallet Escrow',
                      desc: 'Bloque une garantie temporaire restituée en fin de session propre.',
                    },
                    {
                      key: 'rentalEarlyCheckoutBonusEnabled' as const,
                      title: 'Bonus Check-Out Anticipé (+Cashback)',
                      desc: 'Récompense les utilisateurs qui libèrent le poste avant la fin.',
                    },
                    {
                      key: 'rentalAutoLauncherEnabled' as const,
                      title: 'Auto-Launcher PowerShell 1-Clic',
                      desc: 'Génère les scripts éphémères de connexion pour les sessions actives.',
                    },
                  ].map((item) => {
                    const isOn = advSettings[item.key] !== false;
                    return (
                      <div
                        key={item.key}
                        className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-100 block">{item.title}</span>
                          <span className="text-[11px] text-slate-400">{item.desc}</span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          onClick={() => toggleAdvantage(item.key)}
                          className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                            isOn ? 'bg-emerald-500' : 'bg-slate-700'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${isOn ? 'translate-x-6' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: REFERRALS & AMBASSADORS MONITOR */}
      {/* ========================================================================= */}
      {activeSection === 'REFERRAL_MONITOR' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-100">Suivi Global des Parrainages & Commissions</h3>
              <p className="text-xs text-slate-400">
                Visualisez l'acquisition virale et les commissions créditées aux parrains en temps réel.
              </p>
            </div>
            <button
              type="button"
              onClick={loadReferralOverview}
              disabled={referralLoading}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1.5 min-h-[38px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${referralLoading ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
              <span className="text-xs text-slate-400 block">Filleuls Enregistrés</span>
              <span className="text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {referralOverview?.total_referrals ?? 0}
              </span>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
              <span className="text-xs text-slate-400 block">Filleuls Actifs (Commandes Validées)</span>
              <span className="text-2xl font-black text-sky-400 font-['JetBrains_Mono']">
                {referralOverview?.active_referrals ?? 0}
              </span>
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
              <span className="text-xs text-slate-400 block">Total Commissions Versées</span>
              <span className="text-2xl font-black text-emerald-400 font-['JetBrains_Mono']">
                {(referralOverview?.total_commissions_paid_xof ?? 0).toLocaleString('fr-FR')} XOF
              </span>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
            {referralLoading ? (
              <div className="py-12 text-center">
                <RefreshCw className="w-6 h-6 text-amber-400 animate-spin mx-auto mb-2" />
                <p className="text-xs text-slate-400">Chargement des parrainages...</p>
              </div>
            ) : !referralOverview || referralOverview.recent_logs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Aucun parrainage enregistré pour le moment. Les nouveaux inscrits via ?ref=CODE apparaîtront ici.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-[10px] uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Parrain</th>
                      <th className="py-3 px-3">Filleul</th>
                      <th className="py-3 px-3">Code Utilisé</th>
                      <th className="py-3 px-3">Commandes</th>
                      <th className="py-3 px-3">Statut</th>
                      <th className="py-3 px-4 text-right">Commission Créditée</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {referralOverview.recent_logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-bold text-slate-200">{log.referrer_name || log.referrer_user_id}</td>
                        <td className="py-3 px-3 text-slate-300">{log.referred_user_name}</td>
                        <td className="py-3 px-3 font-['JetBrains_Mono'] text-amber-300 font-bold">{log.referral_code}</td>
                        <td className="py-3 px-3 font-['JetBrains_Mono'] text-slate-300">{log.orders_completed}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            log.status === 'ACTIVE_REWARDED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                          }`}>
                            {log.status === 'ACTIVE_REWARDED' ? 'Rémunéré' : 'En attente'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-['JetBrains_Mono'] font-bold text-emerald-400">
                          +{log.commission_earned_xof.toLocaleString('fr-FR')} XOF
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE OR EDIT PROMO CODE */}
      {/* ========================================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-100 font-['JetBrains_Mono']">
                    {isEditingPromo ? `Modifier la Promotion [${isEditingPromo.code}]` : 'Créer ou Générer une Promotion'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Définissez les règles de calcul, quotas et synchronisation Supabase
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 text-xs font-bold"
              >
                ✕ Fermer
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitForm} className="p-6 overflow-y-auto space-y-6">
              {/* Type Selection (5 Archetypes) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Type de Promotion & Modèle Économique *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      type: 'ORDER_DISCOUNT' as PromoType,
                      title: 'Remise Commande',
                      desc: '% ou montant fixe sur services GSM',
                      icon: Tag,
                      color: 'border-indigo-500/40 bg-indigo-500/5 text-indigo-300',
                    },
                    {
                      type: 'WALLET_VOUCHER' as PromoType,
                      title: 'Bon Portefeuille',
                      desc: 'Crédit direct pour ateliers & techniciens',
                      icon: Gift,
                      color: 'border-amber-500/40 bg-amber-500/5 text-amber-300',
                    },
                    {
                      type: 'DEPOSIT_BOOST' as PromoType,
                      title: 'Multiplicateur Dépôt',
                      desc: '+X% cash offert sur recharges',
                      icon: Zap,
                      color: 'border-cyan-500/40 bg-cyan-500/5 text-cyan-300',
                    },
                    {
                      type: 'MYSTERY_BOX' as PromoType,
                      title: 'Coffre Mystère',
                      desc: 'Tirage aléatoire garanti (Gamification)',
                      icon: Sparkles,
                      color: 'border-fuchsia-500/40 bg-fuchsia-500/5 text-fuchsia-300',
                    },
                    {
                      type: 'AFFILIATE_PARTNER' as PromoType,
                      title: 'Partenaire Affilié',
                      desc: 'Remise client + commission auto',
                      icon: Users,
                      color: 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300',
                    },
                  ].map(item => {
                    const Icon = item.icon;
                    const isSelected = formType === item.type;
                    return (
                      <button
                        type="button"
                        key={item.type}
                        onClick={() => setFormType(item.type)}
                        className={`p-3 rounded-2xl border text-left transition-all relative ${
                          isSelected
                            ? 'border-amber-500 bg-amber-500/10 shadow-md shadow-amber-500/10'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <Icon className={`w-4 h-4 ${isSelected ? 'text-amber-400' : 'text-slate-400'}`} />
                          {isSelected && <span className="w-2 h-2 rounded-full bg-amber-400" />}
                        </div>
                        <div className="font-bold text-xs text-slate-100">{item.title}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{item.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Batch Mode toggle for WALLET_VOUCHER */}
              {formType === 'WALLET_VOUCHER' && !isEditingPromo && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-amber-300 block">Générateur de Cartes en Masse (Batch)</span>
                    <span className="text-[11px] text-slate-400">
                      Générez plusieurs cartes uniques à distribuer physiquement ou par SMS lors d'ateliers
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBatchMode}
                      onChange={e => setIsBatchMode(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
                  </label>
                </div>
              )}

              {/* Batch Settings if enabled */}
              {isBatchMode && formType === 'WALLET_VOUCHER' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Nombre de Cartes Cadeaux à Générer *</label>
                    <input
                      type="number"
                      min={2}
                      max={100}
                      value={batchCount}
                      onChange={e => setBatchCount(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono'] focus:border-amber-500"
                    />
                    <span className="text-[10px] text-slate-500 mt-1 block">Ex: 25 cartes uniques à usage unique</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Préfixe du Code *</label>
                    <input
                      type="text"
                      value={batchPrefix}
                      onChange={e => setBatchPrefix(e.target.value.toUpperCase())}
                      placeholder="EX: PASS-ATELIER"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono'] focus:border-amber-500"
                    />
                    <span className="text-[10px] text-slate-500 mt-1 block">Résultat : {batchPrefix}-7X9A, {batchPrefix}-3M2P...</span>
                  </div>
                </div>
              ) : (
                /* Single Code Input */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Code Promotionnel *</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={formCode}
                        onChange={e => setFormCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                        placeholder="EX: NEXTGEN2026, ATELIER-PRO"
                        className="w-full px-3 py-2 text-sm rounded-xl bg-slate-950 border border-slate-800 text-amber-400 font-black font-['JetBrains_Mono'] tracking-wider uppercase focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Titre de la Promotion *</label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={e => setFormTitle(e.target.value)}
                      placeholder="Ex: -15% Spécial Techniciens Réseau"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Title when in batch mode */}
              {isBatchMode && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Titre du Lot de Cartes *</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Ex: Bon Cadeau Atelier GSM 5 000 XOF"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Description / Conditions</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="Ex: Valable sur tous les services de déblocage réseau et bypass iCloud pour les comptes vérifiés."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-300 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Dynamic Value Configuration per Type */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-4">
                <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>Paramètres du Calcul & Remise</span>
                </div>

                {/* ORDER_DISCOUNT */}
                {formType === 'ORDER_DISCOUNT' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Type de remise</label>
                      <select
                        value={formDiscountType}
                        onChange={e => setFormDiscountType(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200"
                      >
                        <option value="PERCENTAGE">Pourcentage (%)</option>
                        <option value="FIXED_AMOUNT_XOF">Montant Fixe (XOF)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Valeur {formDiscountType === 'PERCENTAGE' ? '(%)' : '(XOF)'} *
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={formDiscountValue}
                        onChange={e => setFormDiscountValue(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Plafond Maximum (XOF)</label>
                      <input
                        type="number"
                        placeholder="Optionnel"
                        value={formMaxDiscountXof || ''}
                        onChange={e => setFormMaxDiscountXof(e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                  </div>
                )}

                {/* WALLET_VOUCHER */}
                {formType === 'WALLET_VOUCHER' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Montant crédité sur le Portefeuille (XOF) *</label>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        value={formVoucherAmount}
                        onChange={e => setFormVoucherAmount(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-amber-400 font-bold font-['JetBrains_Mono']"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        Ce montant sera injecté directement dans le solde de l'utilisateur lors de l'activation.
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-5">
                      {[2500, 5000, 10000, 25000, 50000].map(amt => (
                        <button
                          type="button"
                          key={amt}
                          onClick={() => setFormVoucherAmount(amt)}
                          className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-['JetBrains_Mono']"
                        >
                          {amt.toLocaleString('fr-FR')} XOF
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* DEPOSIT_BOOST */}
                {formType === 'DEPOSIT_BOOST' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Pourcentage de Bonus Cash (%) *</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={formBoostPercent}
                        onChange={e => setFormBoostPercent(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-cyan-400 font-bold font-['JetBrains_Mono']"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        Ex: +15% sur un dépôt de 100 000 XOF donne 115 000 XOF crédités.
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-5">
                      {[5, 10, 15, 20, 25].map(pct => (
                        <button
                          type="button"
                          key={pct}
                          onClick={() => setFormBoostPercent(pct)}
                          className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-['JetBrains_Mono']"
                        >
                          +{pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* MYSTERY_BOX */}
                {formType === 'MYSTERY_BOX' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Type de Récompense Mystère</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setFormMysteryRewardType('DISCOUNT_PERCENT')}
                          className={`flex-1 py-2 px-3 text-xs rounded-xl border font-bold transition-all ${
                            formMysteryRewardType === 'DISCOUNT_PERCENT'
                              ? 'bg-fuchsia-500/20 border-fuchsia-500 text-fuchsia-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          Remise Aléatoire (%)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormMysteryRewardType('WALLET_CASH')}
                          className={`flex-1 py-2 px-3 text-xs rounded-xl border font-bold transition-all ${
                            formMysteryRewardType === 'WALLET_CASH'
                              ? 'bg-fuchsia-500/20 border-fuchsia-500 text-fuchsia-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          Cash Portefeuille Aléatoire (XOF)
                        </button>
                      </div>
                    </div>

                    {formMysteryRewardType === 'DISCOUNT_PERCENT' ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Pourcentage Minimum (%)</label>
                          <input
                            type="number"
                            min={5}
                            value={formMysteryMinPct}
                            onChange={e => setFormMysteryMinPct(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Pourcentage Maximum (%)</label>
                          <input
                            type="number"
                            max={80}
                            value={formMysteryMaxPct}
                            onChange={e => setFormMysteryMaxPct(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Montant Min (XOF)</label>
                          <input
                            type="number"
                            min={500}
                            value={formMysteryMinXof}
                            onChange={e => setFormMysteryMinXof(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">Montant Max (XOF)</label>
                          <input
                            type="number"
                            value={formMysteryMaxXof}
                            onChange={e => setFormMysteryMaxXof(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* AFFILIATE_PARTNER */}
                {formType === 'AFFILIATE_PARTNER' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Nom de l'Affilié / Partenaire *</label>
                      <input
                        type="text"
                        required
                        value={formAffiliateName}
                        onChange={e => setFormAffiliateName(e.target.value)}
                        placeholder="Ex: GSM Master Cotonou"
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Remise Client (%) *</label>
                      <input
                        type="number"
                        min={1}
                        value={formDiscountValue}
                        onChange={e => setFormDiscountValue(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Commission Partenaire (%) *</label>
                      <input
                        type="number"
                        min={1}
                        value={formAffiliateCommission}
                        onChange={e => setFormAffiliateCommission(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-emerald-400 font-bold font-['JetBrains_Mono']"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Targeting, Quotas & Expiration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Ciblage Utilisateurs</label>
                  <select
                    value={formAudience}
                    onChange={e => setFormAudience(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
                  >
                    <option value="ALL">Tout le monde</option>
                    <option value="TECHNICIAN_ONLY">Techniciens / Ateliers Only</option>
                    <option value="CLIENT_ONLY">Clients Particuliers Only</option>
                    <option value="NEW_USERS_ONLY">Nouveaux Comptes (1ère commande)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Catégorie Éligible</label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
                  >
                    <option value="ALL">Toutes les catégories</option>
                    <option value="NETWORK_UNLOCK">Déblocage Réseau IMEI</option>
                    <option value="ICLOUD_BYPASS">iCloud & Activation Lock</option>
                    <option value="FRP_GOOGLE">FRP Google & Samsung</option>
                    <option value="EDL_AUTH">Logs & Auth Xiaomi / EDL</option>
                    <option value="MDM_BYPASS">MDM Bypass Entreprise</option>
                    <option value="SCHEMATICS">Schémathèque & Hardware</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Montant Min. Commande (XOF)</label>
                  <input
                    type="number"
                    min={0}
                    value={formMinOrderXof}
                    onChange={e => setFormMinOrderXof(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-['JetBrains_Mono']"
                  />
                </div>
              </div>

              {/* Quotas & Expiration row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Quota Global d'Utilisations</label>
                  <input
                    type="number"
                    placeholder="Illimité"
                    value={formUsageLimit || ''}
                    onChange={e => setFormUsageLimit(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-['JetBrains_Mono']"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Limite par Utilisateur</label>
                  <input
                    type="number"
                    min={1}
                    value={formPerUserLimit}
                    onChange={e => setFormPerUserLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-['JetBrains_Mono']"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Date d'Expiration (Optionnel)</label>
                  <input
                    type="datetime-local"
                    value={formExpiresAt}
                    onChange={e => setFormExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
                  />
                </div>
              </div>

              {/* Flash Sale Banner Toggle */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>Afficher en Bandeau Vente Flash (App-Wide Banner)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Le code défilera automatiquement en haut de l'application avec un bouton de copie en 1-clic pour tous les visiteurs.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {formIsFlash && (
                    <input
                      type="text"
                      value={formFlashBadge}
                      onChange={e => setFormFlashBadge(e.target.value)}
                      placeholder="Badge (ex: FLASH -15%)"
                      className="px-2.5 py-1 text-xs rounded-lg bg-slate-950 border border-amber-500/40 text-amber-300 font-bold"
                    />
                  )}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsFlash}
                      onChange={e => setFormIsFlash(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
                  </label>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 hover:from-amber-400 hover:to-amber-500 transition-all disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Synchronisation Supabase...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>{isEditingPromo ? 'Enregistrer les Modifications' : isBatchMode ? `Générer les ${batchCount} Cartes` : 'Activer & Enregistrer'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: REDEMPTIONS HISTORY INSPECTOR */}
      {/* ========================================================================= */}
      {isRedemptionsModalOpen && selectedPromoForRedemptions && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div>
                <h3 className="text-base font-black text-slate-100 font-['JetBrains_Mono'] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-amber-400" />
                  Historique d'Utilisation : [{selectedPromoForRedemptions.code}]
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedPromoForRedemptions.title} • {selectedPromoForRedemptions.usage_count} validation(s)
                </p>
              </div>
              <button
                onClick={() => setIsRedemptionsModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-xs font-bold"
              >
                ✕ Fermer
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {redemptionsLoading ? (
                <div className="py-12 text-center">
                  <RefreshCw className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-2" />
                  <p className="text-xs text-slate-400">Récupération des logs Supabase...</p>
                </div>
              ) : redemptionsList.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  Aucune utilisation enregistrée pour le moment.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {redemptionsList.map(red => (
                    <div
                      key={red.id}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-200 flex items-center gap-2">
                          <span>{red.user_name || 'Utilisateur'}</span>
                          {red.user_email && <span className="text-slate-500 text-[11px]">({red.user_email})</span>}
                        </div>
                        <div className="text-[11px] text-amber-400/80 mt-0.5 font-medium">
                          {red.reward_details || (red.discount_applied_xof ? `-${red.discount_applied_xof.toLocaleString('fr-FR')} XOF de remise` : `+${(red.wallet_credited_xof || 0).toLocaleString('fr-FR')} XOF crédités`)}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-slate-400 text-[11px]">
                          {new Date(red.created_at).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        {red.order_id && (
                          <div className="text-[10px] text-slate-500 font-['JetBrains_Mono']">
                            Cde: {red.order_id}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
