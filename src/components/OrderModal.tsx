import React, { useState } from 'react';
import { 
  X, 
  Smartphone, 
  User, 
  Wallet, 
  CreditCard, 
  Zap, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight,
  ShieldCheck,
  Coins,
  Tag,
  Sparkles,
  Check,
  Loader2,
  Gift
} from 'lucide-react';
import { ServiceItem, UserProfile, PromoValidationResult, AdvantageTogglesConfig } from '../types';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';
import { api } from '../services/api';
import { useTranslation } from '../i18n/LanguageContext';
import { FeexpayCustomModal } from './FeexpayCustomModal';
import { trackUserEvent } from '../services/tracker';

interface OrderModalProps {
  service: ServiceItem | null;
  initialImei?: string;
  user: UserProfile | null;
  currency: 'XOF' | 'USD';
  onClose: () => void;
  onOrderSuccess: (order: any, newBalance?: number) => void;
  onOpenRechargeModal: () => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  service,
  initialImei = '',
  user,
  currency,
  onClose,
  onOrderSuccess,
  onOpenRechargeModal,
  onOpenAuth,
}) => {
  const { t } = useTranslation();
  const orderCompletedRef = React.useRef(false);

  const [advantageSettings, setAdvantageSettings] = useState<AdvantageTogglesConfig>(DEFAULT_ADVANTAGE_SETTINGS);
  const [cryptoPaymentEnabled, setCryptoPaymentEnabled] = useState<boolean>(true);
  const [cryptoBonusPercent, setCryptoBonusPercent] = useState<number>(3);

  React.useEffect(() => {
    if (!service) return;
    trackUserEvent('ORDER_STARTED', {
      page: 'client_services',
      pageLabel: 'Commande Service',
      actionLabel: `Ouverture commande : ${service.name}`,
      metadata: {
        id: service.id,
        name: service.name,
        category: service.category,
        priceXOF: service.priceXOF,
      },
    });
    return () => {
      if (!orderCompletedRef.current) {
        trackUserEvent('ORDER_ABANDONED', {
          page: 'client_services',
          pageLabel: 'Catalogue Services',
          actionLabel: `Fermeture sans valider : ${service.name}`,
          metadata: {
            id: service.id,
            name: service.name,
          },
        });
      }
    };
  }, [service?.id]);

  React.useEffect(() => {
    if (!service) return;
    api.getAdvantageSettings()
      .then((res) => {
        if (res?.advantageSettings) setAdvantageSettings(res.advantageSettings);
        if (typeof res?.cryptoPaymentEnabled === 'boolean') setCryptoPaymentEnabled(res.cryptoPaymentEnabled);
        if (typeof res?.cryptoBonusPercent === 'number') setCryptoBonusPercent(res.cryptoBonusPercent);
      })
      .catch(() => {
        api.getPlatformSettings()
          .then((s) => {
            if (typeof s.cryptoBonusPercent === 'number') setCryptoBonusPercent(s.cryptoBonusPercent);
            if (typeof s.cryptoPaymentEnabled === 'boolean') setCryptoPaymentEnabled(s.cryptoPaymentEnabled);
          })
          .catch(console.error);
      });
  }, [service?.id]);

  if (!service) return null;

  const [imeiOrSn, setImeiOrSn] = useState(initialImei);
  const [deviceModel, setDeviceModel] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'FEEXPAY' | 'CRYPTO'>('WALLET');
  const [isFeexpayDirectOpen, setIsFeexpayDirectOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Promo Code State
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const isProRaw = user?.role === 'technician' || user?.role === 'admin' || user?.role === 'manager' || user?.permissions?.canAccessWholesalePrices;
  const isPro = Boolean(isProRaw && advantageSettings.technicianDiscountEnabled);
  
  const effectivePriceXOF = isPro 
    ? (service.wholesalePriceXOF && service.wholesalePriceXOF > 0 ? service.wholesalePriceXOF : Math.round(service.priceXOF * 0.85))
    : service.priceXOF;

  const effectivePriceUSD = isPro 
    ? (service.wholesalePriceUSD && service.wholesalePriceUSD > 0 ? service.wholesalePriceUSD : Number((service.priceUSD * 0.85).toFixed(1)))
    : service.priceUSD;

  // Promo Discount vs Automatic Referral 1st-Order Welcome Discount
  const promoDiscountXOF = appliedPromo?.valid && typeof appliedPromo.discount_amount_xof === 'number'
    ? appliedPromo.discount_amount_xof
    : 0;

  const isEligibleReferralWelcome = Boolean(
    advantageSettings.referralProgramEnabled &&
    user?.referred_by_user_id &&
    (user.total_orders_count || 0) === 0 &&
    advantageSettings.referralWelcomeDiscountPercent > 0
  );
  const referralWelcomeDiscountXOF = isEligibleReferralWelcome && promoDiscountXOF === 0
    ? Math.round(effectivePriceXOF * (advantageSettings.referralWelcomeDiscountPercent / 100))
    : 0;

  const finalPriceXOF = Math.max(0, effectivePriceXOF - promoDiscountXOF - referralWelcomeDiscountXOF);

  const userBalance = user?.wallet_balance || 0;
  const hasSufficientBalance = userBalance >= finalPriceXOF;

  const priceDisplay = currency === 'XOF'
    ? `${finalPriceXOF.toLocaleString('fr-FR')} XOF`
    : `$${effectivePriceUSD} USD`;

  const standardPriceDisplay = currency === 'XOF'
    ? `${service.priceXOF.toLocaleString('fr-FR')} XOF`
    : `$${service.priceUSD} USD`;

  const discountAmountXOF = service.priceXOF - effectivePriceXOF;
  const anyOrderPromoEnabled =
    advantageSettings.promoOrderDiscountsEnabled ||
    advantageSettings.promoMysteryBoxEnabled ||
    advantageSettings.promoAffiliateCodesEnabled;

  // Promo Code Handler
  const handleApplyPromo = async () => {
    if (!promoCodeInput.trim()) return;
    try {
      setValidatingPromo(true);
      setPromoError(null);
      const res = await api.validatePromoCode({
        code: promoCodeInput.trim().toUpperCase(),
        context: 'ORDER',
        order_amount_xof: effectivePriceXOF,
        category: service.category,
        service_id: service.id,
      });

      if (!res.valid) {
        setPromoError(res.message || 'Ce code n\'est pas applicable sur cette commande.');
        setAppliedPromo(null);
      } else {
        setAppliedPromo(res);
        setPromoError(null);
      }
    } catch (err: any) {
      setPromoError(err.message || 'Erreur lors de la vérification du code promo');
      setAppliedPromo(null);
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPromoError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (service.requiresImei && (!imeiOrSn || imeiOrSn.trim().length < 8)) {
      setError('Veuillez saisir un numéro IMEI ou numéro de série valide (minimum 8 caractères).');
      return;
    }

    if (service.requiresUsername && !imeiOrSn.trim()) {
      setError('Veuillez saisir votre nom d\'utilisateur (username) enregistré pour l\'activation de la licence.');
      return;
    }

    if (!user) {
      setError('Veuillez vous connecter pour valider et enregistrer cette commande.');
      if (onOpenAuth) onOpenAuth('login');
      return;
    }

    // If payment method is FEEXPAY or CRYPTO direct, launch the Custom Modal
    if (paymentMethod === 'FEEXPAY' || paymentMethod === 'CRYPTO') {
      setIsFeexpayDirectOpen(true);
      return;
    }

    if (paymentMethod === 'WALLET' && !hasSufficientBalance) {
      setError(`Solde insuffisant dans votre portefeuille. Solde actuel : ${userBalance.toLocaleString('fr-FR')} XOF. Requis : ${finalPriceXOF.toLocaleString('fr-FR')} XOF.`);
      trackUserEvent('RECHARGE_NEEDED', {
        page: 'client_wallet',
        pageLabel: 'Portefeuille',
        actionLabel: `Solde insuffisant pour ${service.name}`,
      });
      return;
    }

    setLoading(true);
    try {
      const response = await api.placeOrder({
        service_id: service.id,
        imei_or_sn: imeiOrSn.trim(),
        device_model: deviceModel.trim() || service.brand,
        notes: notes.trim(),
        payment_method: paymentMethod,
        promo_code: appliedPromo?.valid ? appliedPromo.promo?.code : undefined,
      });

      orderCompletedRef.current = true;
      trackUserEvent('ORDER_COMPLETED', {
        page: 'client_orders',
        pageLabel: 'Commandes',
        actionLabel: `Commande validée : ${service.name}`,
      });
      onOrderSuccess(response.order, response.wallet_balance);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue lors de la commande.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-6 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Passer une commande en direct 24/7
              </span>
              {isPro && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                  Tarif Atelier PRO Appliqué
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-100 mt-0.5">
              {service.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-3 space-y-4 pr-1">
          {/* Service Highlights Card */}
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block">
                {isPro ? 'Tarif PRO Technicien' : 'Tarif Public'}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-base sm:text-xl font-extrabold text-emerald-400 font-['JetBrains_Mono']">
                  {priceDisplay}
                </span>
                {isPro && discountAmountXOF > 0 && (
                  <span className="text-xs text-slate-500 line-through font-['JetBrains_Mono']">
                    {standardPriceDisplay}
                  </span>
                )}
              </div>
              {isPro && discountAmountXOF > 0 && (
                <span className="text-[11px] text-emerald-400 font-semibold block mt-0.5">
                  Économie Atelier PRO : -{discountAmountXOF.toLocaleString('fr-FR')} XOF
                </span>
              )}
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400 block">Délai moyen</span>
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1 justify-end">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                {service.estimatedTime}
              </span>
            </div>
          </div>

          {/* Automatic Referral 1st-Order Welcome Discount Banner */}
          {referralWelcomeDiscountXOF > 0 && (
            <div className="p-3 bg-emerald-950/35 border border-emerald-500/40 rounded-xl text-xs text-emerald-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Remise Bienvenue Parrainage ({user?.referred_by_name ? `par ${user.referred_by_name}` : ''}) :{' '}
                  <strong className="text-emerald-300">-{advantageSettings.referralWelcomeDiscountPercent}%</strong> appliqués !
                </span>
              </div>
              <span className="font-['JetBrains_Mono'] font-bold text-emerald-300 shrink-0">
                -{referralWelcomeDiscountXOF.toLocaleString('fr-FR')} XOF
              </span>
            </div>
          )}

          {/* Instructions from service */}
          {service.instructions && (
            <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>{service.instructions}</span>
            </div>
          )}

          {/* Input field : IMEI or Username */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              {service.requiresUsername ? 'Nom d\'utilisateur officiel (Username) *' : 'Numéro IMEI ou Numéro de Série *'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                {service.requiresUsername ? <User className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
              </div>
              <input
                type="text"
                value={imeiOrSn}
                onChange={(e) => setImeiOrSn(e.target.value)}
                placeholder={service.requiresUsername ? 'ex: diallo_gsm_pro' : 'ex: 352984102938491 ou F17X...'}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700/80 focus:border-emerald-500 rounded-xl text-slate-100 text-xs sm:text-sm font-['JetBrains_Mono'] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                required
              />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">
              {service.requiresUsername 
                ? 'Le compte doit être préalablement créé sur le portail de l\'outil.'
                : 'Pour trouver votre IMEI : composez *#06# sur le téléphone.'}
            </span>
          </div>

          {/* Optional device model */}
          {!service.requiresUsername && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Modèle exact de l'appareil (optionnel)
              </label>
              <input
                type="text"
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                placeholder="ex: Samsung Galaxy S23 Ultra / iPhone 15"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700/80 focus:border-emerald-500 rounded-xl text-slate-100 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          )}

          {/* Promo Code Input Card */}
          {anyOrderPromoEnabled ? (
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Code Promo ou Bon de Réduction</span>
                </label>
                {appliedPromo?.valid && (
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Code Appliqué
                  </span>
                )}
              </div>

              {!appliedPromo?.valid ? (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => {
                        setPromoCodeInput(e.target.value.toUpperCase());
                        setPromoError(null);
                      }}
                      placeholder="Ex: NEXTGEN2026, ATELIER10..."
                      className="w-full pl-3 pr-3 py-2 bg-slate-900 border border-slate-700/80 focus:border-amber-500 rounded-xl text-slate-100 text-xs font-['JetBrains_Mono'] uppercase tracking-wider focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    disabled={validatingPromo || !promoCodeInput.trim()}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl disabled:opacity-40 transition-all flex items-center gap-1.5 shrink-0"
                  >
                    {validatingPromo ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <span>Appliquer</span>
                    )}
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-['JetBrains_Mono'] font-black text-amber-400">
                        [{appliedPromo.promo?.code}]
                      </span>
                      <span className="font-semibold text-slate-200">
                        {appliedPromo.promo?.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
                      Remise immédiate : -{(promoDiscountXOF).toLocaleString('fr-FR')} XOF
                      {appliedPromo.promo?.affiliate_partner_name && (
                        <span className="text-slate-400 font-normal ml-1">
                          • Recommandé par {appliedPromo.promo.affiliate_partner_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="text-xs text-rose-400 hover:text-rose-300 font-semibold underline ml-3"
                  >
                    Retirer
                  </button>
                </div>
              )}

              {promoError && (
                <div className="text-[11px] text-rose-400 flex items-center gap-1.5 pt-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{promoError}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 flex items-center gap-2">
              <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Les codes promo sur commande sont actuellement en pause par l'administrateur.</span>
            </div>
          )}

          {/* Payment Method Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-300">
                Mode de Règlement
              </label>
              <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                <span>Option Crypto {cryptoBonusPercent > 0 ? `+${cryptoBonusPercent}% Bonus Offert` : ''}</span>
              </span>
            </div>

            <div className={`grid grid-cols-1 ${cryptoPaymentEnabled ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2`}>
              {/* Wallet Option */}
              <div
                onClick={() => setPaymentMethod('WALLET')}
                className={`cursor-pointer p-3 rounded-xl border transition-all flex flex-col justify-between ${
                  paymentMethod === 'WALLET'
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-100 truncate">
                        {t('order.payWithWallet', 'Solde Portefeuille')}
                      </span>
                    </div>
                    {paymentMethod === 'WALLET' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-['JetBrains_Mono'] text-slate-300">
                    Dispo : {userBalance.toLocaleString('fr-FR')} XOF
                  </div>
                </div>
                {!hasSufficientBalance && (
                  <span className="text-[10px] text-rose-400 font-semibold block mt-1.5 leading-tight">
                    {t('order.insufficientBalance', 'Solde insuffisant')}
                  </span>
                )}
              </div>

              {/* Mobile Money & Cartes (Feexpay) Option */}
              <div
                onClick={() => setPaymentMethod('FEEXPAY')}
                className={`cursor-pointer p-3 rounded-xl border transition-all flex flex-col justify-between ${
                  paymentMethod === 'FEEXPAY'
                    ? 'bg-sky-500/10 border-sky-500 text-sky-300 shadow-md shadow-sky-500/10'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-100 truncate">Mobile Money / CB</span>
                    </div>
                    {paymentMethod === 'FEEXPAY' && (
                      <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    MTN, Moov, Wave, Carte
                  </div>
                </div>
              </div>

              {/* Crypto USDT Web3 Option */}
              {cryptoPaymentEnabled && (
                <div
                  onClick={() => setPaymentMethod('CRYPTO')}
                  className={`cursor-pointer p-3 rounded-xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                    paymentMethod === 'CRYPTO'
                      ? 'bg-gradient-to-br from-emerald-950/60 to-slate-900 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-emerald-500/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-100 truncate">Crypto Web3</span>
                      </div>
                      {paymentMethod === 'CRYPTO' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : cryptoBonusPercent > 0 ? (
                        <span className="text-[9px] font-black bg-emerald-500 text-slate-950 px-1.5 py-0.5 rounded-full uppercase shrink-0">
                          +{cryptoBonusPercent}%
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-medium truncate">
                      Trust Wallet, USDT, BSC
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick top-up trigger if insufficient */}
            {paymentMethod === 'WALLET' && !hasSufficientBalance && (
              <div className="mt-2 p-2.5 bg-amber-950/20 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs">
                <span className="text-amber-300 text-[11px]">
                  Il vous manque {Math.max(0, finalPriceXOF - userBalance).toLocaleString('fr-FR')} XOF
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRechargeModal();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors"
                >
                  {t('header.recharge')}
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 bg-rose-950/30 border border-rose-800/50 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit CTA */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || (paymentMethod === 'WALLET' && !hasSufficientBalance)}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-98 cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                  <span>{t('order.processing', 'Traitement en cours...')}</span>
                </>
              ) : paymentMethod === 'CRYPTO' ? (
                <>
                  <Coins className="w-4 h-4" />
                  <span>Payer en Crypto USDT (Trust Wallet {cryptoBonusPercent > 0 ? `+${cryptoBonusPercent}% Bonus` : ''})</span>
                </>
              ) : paymentMethod === 'FEEXPAY' ? (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Payer {priceDisplay} via Mobile Money / Carte</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 stroke-[2.5]" />
                  <span>{t('order.submit', 'Confirmer la Commande')} ({priceDisplay})</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Direct Payment Modal (Feexpay Mobile Money or Crypto Trust Wallet) */}
        {isFeexpayDirectOpen && user && (
          <FeexpayCustomModal
            user={user}
            directOrderService={service}
            directOrderImei={imeiOrSn}
            initialChannel={paymentMethod === 'CRYPTO' ? 'CRYPTO_TRUSTWALLET' : 'MOBILE_MONEY'}
            onClose={() => setIsFeexpayDirectOpen(false)}
            onSuccess={(newBalance, orderId) => {
              setIsFeexpayDirectOpen(false);
              onOrderSuccess({
                id: orderId || `ORD-FP-${Date.now()}`,
                service_id: service.id,
                service_name: service.name,
                category: service.category,
                imei_or_sn: imeiOrSn || 'Direct-Activation',
                device_model: deviceModel || service.brand,
                price_xof: effectivePriceXOF,
                status: 'PROCESSING',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }, newBalance);
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );
};
