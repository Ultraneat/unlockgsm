import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Wallet, 
  Smartphone, 
  CreditCard, 
  CheckCircle2, 
  AlertCircle, 
  Radio, 
  Zap, 
  Lock,
  ArrowRight,
  ShieldCheck,
  RotateCw,
  Printer,
  Copy,
  Check,
  Phone,
  Mail,
  User,
  KeyRound,
  Globe,
  Coins,
  QrCode,
  Sparkles,
  ExternalLink,
  HelpCircle,
  Tag
} from 'lucide-react';
import { 
  FeexpayCountryCode, 
  FeexpayOperator, 
  FeexpayRequestToPayPayload, 
  FeexpayTransactionResponse 
} from '../types/feexpay';
import { 
  FEEXPAY_COUNTRIES, 
  FEEXPAY_OPERATORS_INFO, 
  feexpayService 
} from '../services/feexpayService';
import { 
  cryptoPaymentService, 
  CRYPTO_NETWORKS, 
  CryptoNetworkKey 
} from '../services/cryptoPaymentService';
import { api } from '../services/api';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';
import { UserProfile, ServiceItem, PlatformSettings, PromoValidationResult, AdvantageTogglesConfig } from '../types';

interface FeexpayCustomModalProps {
  user: UserProfile;
  onClose: () => void;
  onSuccess: (newBalance: number, orderId?: string) => void;
  // Optional if this is a direct order payment instead of wallet topup
  directOrderService?: ServiceItem | null;
  directOrderImei?: string;
  initialAmount?: number;
  initialChannel?: 'MOBILE_MONEY' | 'CRYPTO_TRUSTWALLET';
}

export const FeexpayCustomModal: React.FC<FeexpayCustomModalProps> = ({
  user,
  onClose,
  onSuccess,
  directOrderService,
  directOrderImei,
  initialAmount = 25000,
  initialChannel = 'MOBILE_MONEY',
}) => {
  // Main Payment Method Tab: 'MOBILE_MONEY' | 'CRYPTO_TRUSTWALLET'
  const [paymentChannel, setPaymentChannel] = useState<'MOBILE_MONEY' | 'CRYPTO_TRUSTWALLET'>(initialChannel);

  // Step navigation: 'INPUT' | 'WAITING_CONFIRMATION' | 'SUCCESS' | 'ERROR'
  const [step, setStep] = useState<'INPUT' | 'WAITING_CONFIRMATION' | 'SUCCESS' | 'ERROR'>('INPUT');

  // Platform Settings for Crypto & Bonus configuration
  const [settings, setSettings] = useState<Partial<PlatformSettings>>({
    cryptoPaymentEnabled: true,
    cryptoBonusPercent: 3,
    cryptoWalletBscAddress: '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190',
    cryptoWalletTronAddress: 'TJv2Y9rWf24Qy1tPZ8o6hM2uWfK9mC81bX',
    cryptoWalletPolygonAddress: '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190',
    cryptoExchangeRateUsd: 615,
  });
  const [advantageSettings, setAdvantageSettings] = useState<AdvantageTogglesConfig>(DEFAULT_ADVANTAGE_SETTINGS);

  // Common Form Fields
  const [selectedAmount, setSelectedAmount] = useState<number>(directOrderService ? directOrderService.priceXOF : initialAmount);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [fullName, setFullName] = useState<string>(user.name || '');
  const [email, setEmail] = useState<string>(user.email || '');

  // Feexpay Mobile Money Fields
  const [selectedCountryCode, setSelectedCountryCode] = useState<FeexpayCountryCode>('BJ');
  const [selectedOperator, setSelectedOperator] = useState<FeexpayOperator>('MTN');
  const [phoneNumber, setPhoneNumber] = useState<string>(user.phone?.replace(/^\+\d+\s*/, '') || '97001122');
  const [otpCode, setOtpCode] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [cardExpiry, setCardExpiry] = useState<string>('');
  const [cardCvv, setCardCvv] = useState<string>('');

  // Crypto Trust Wallet Fields
  const [selectedCryptoNetwork, setSelectedCryptoNetwork] = useState<CryptoNetworkKey>('USDT_BEP20');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [cryptoReference, setCryptoReference] = useState<string>('');
  const [manualTxHash, setManualTxHash] = useState<string>('');
  const [copiedAddress, setCopiedAddress] = useState<boolean>(false);
  const [copiedAmount, setCopiedAmount] = useState<boolean>(false);
  const [cryptoSuccessData, setCryptoSuccessData] = useState<any>(null);
  const [manualChecking, setManualChecking] = useState<boolean>(false);

  // Transaction State
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [transactionData, setTransactionData] = useState<FeexpayTransactionResponse | null>(null);
  const [countdown, setCountdown] = useState<number>(120);
  const [isCopiedRef, setIsCopiedRef] = useState<boolean>(false);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const selectedCountry = FEEXPAY_COUNTRIES.find(c => c.code === selectedCountryCode) || FEEXPAY_COUNTRIES[0];
  const availableOperators = selectedCountry.operators;

  const predefinedAmounts = [5000, 10000, 25000, 50000, 100000];
  const finalAmount = directOrderService 
    ? (user.role === 'technician' && directOrderService.wholesalePriceXOF ? directOrderService.wholesalePriceXOF : directOrderService.priceXOF)
    : (customAmount ? parseInt(customAmount, 10) || 0 : selectedAmount);

  // Crypto Deposit Boost Promo State
  const [cryptoPromoCode, setCryptoPromoCode] = useState('');
  const [validatingCryptoPromo, setValidatingCryptoPromo] = useState(false);
  const [cryptoPromoResult, setCryptoPromoResult] = useState<PromoValidationResult | null>(null);
  const [cryptoPromoError, setCryptoPromoError] = useState<string | null>(null);

  const handleValidateCryptoPromo = async () => {
    if (!cryptoPromoCode.trim()) return;
    try {
      setValidatingCryptoPromo(true);
      setCryptoPromoError(null);
      const res = await api.validatePromoCode({
        code: cryptoPromoCode.trim().toUpperCase(),
        context: 'DEPOSIT',
        deposit_amount_xof: finalAmount,
      });

      if (!res.valid) {
        setCryptoPromoError(res.message || 'Ce code boost n\'est pas applicable sur ce dépôt crypto.');
        setCryptoPromoResult(null);
      } else {
        setCryptoPromoResult(res);
        setCryptoPromoError(null);
      }
    } catch (err: any) {
      setCryptoPromoError(err.message || 'Erreur lors de la vérification du code');
      setCryptoPromoResult(null);
    } finally {
      setValidatingCryptoPromo(false);
    }
  };

  const handleRemoveCryptoPromo = () => {
    setCryptoPromoResult(null);
    setCryptoPromoCode('');
    setCryptoPromoError(null);
  };

  // Crypto Calculations with optional extra boost
  const baseCryptoCalc = cryptoPaymentService.calculate(finalAmount, settings);

  const extraBoostPercent = cryptoPromoResult?.valid && typeof cryptoPromoResult.boost_percent === 'number'
    ? cryptoPromoResult.boost_percent
    : (cryptoPromoResult?.valid && cryptoPromoResult.promo?.type === 'DEPOSIT_BOOST' && typeof cryptoPromoResult.promo.boost_percent === 'number'
      ? cryptoPromoResult.promo.boost_percent
      : 0);

  const totalBonusPercent = baseCryptoCalc.bonusPercent + extraBoostPercent;
  const totalBonusAmountXof = Math.round(finalAmount * (totalBonusPercent / 100));
  const totalCreditedXof = finalAmount + totalBonusAmountXof;

  const cryptoCalc = {
    ...baseCryptoCalc,
    bonusPercent: totalBonusPercent,
    bonusAmountXof: totalBonusAmountXof,
    totalCreditedXof: totalCreditedXof,
  };

  const activeNetworkInfo = CRYPTO_NETWORKS[selectedCryptoNetwork];
  const activeMerchantAddress = cryptoPaymentService.getMerchantAddress(selectedCryptoNetwork, settings);
  const trustWalletLinks = cryptoPaymentService.getTrustWalletLinks(
    selectedCryptoNetwork, 
    activeMerchantAddress, 
    cryptoCalc.amountUsdt
  );

  // Load latest settings & advantage toggles
  useEffect(() => {
    api.getPlatformSettings()
      .then(s => {
        setSettings(s);
        if (s.cryptoPaymentEnabled === false) {
          setPaymentChannel('MOBILE_MONEY');
        }
      })
      .catch(e => console.warn('Could not load platform settings:', e));

    api.getAdvantageSettings()
      .then(res => {
        if (res?.advantageSettings) setAdvantageSettings(res.advantageSettings);
        if (res?.cryptoPaymentEnabled === false) {
          setPaymentChannel('MOBILE_MONEY');
        }
      })
      .catch(() => {});
  }, []);

  // Sync operator when country changes
  useEffect(() => {
    if (!availableOperators.includes(selectedOperator)) {
      setSelectedOperator(availableOperators[0]);
    }
  }, [selectedCountryCode, availableOperators, selectedOperator]);

  // Generate QR Code when entering crypto tab or modifying parameters
  useEffect(() => {
    if (paymentChannel === 'CRYPTO_TRUSTWALLET') {
      const qrPayload = trustWalletLinks.nativeUri;
      cryptoPaymentService.generateQrCodeDataUrl(qrPayload).then(url => {
        setQrCodeDataUrl(url);
      });
    }
  }, [paymentChannel, selectedCryptoNetwork, activeMerchantAddress, cryptoCalc.amountUsdt]);

  // Clean up timers
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  // Handle USSD Polling
  const startPollingStatus = (reference: string) => {
    setCountdown(120);

    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    pollIntervalRef.current = setInterval(async () => {
      try {
        const statusRes = await feexpayService.getTransactionStatus(reference);
        if (statusRes.status === 'SUCCESSFUL') {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          setTransactionData(statusRes);
          setStep('SUCCESS');
          onSuccess(statusRes.wallet_balance || (user.wallet_balance + statusRes.amount));
        } else if (statusRes.status === 'FAILED' || statusRes.status === 'CANCELLED') {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          setError(statusRes.message || 'Paiement annulé ou rejeté par l\'opérateur.');
          setStep('ERROR');
        }
      } catch (err) {
        console.warn('Polling error note:', err);
      }
    }, 2500);
  };

  // Manual status check trigger
  const handleManualCheckStatus = async () => {
    if (!transactionData?.reference || manualChecking) return;
    setManualChecking(true);
    try {
      const statusRes = await feexpayService.getTransactionStatus(transactionData.reference);
      if (statusRes.status === 'SUCCESSFUL') {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        setTransactionData(statusRes);
        setStep('SUCCESS');
        onSuccess(statusRes.wallet_balance || (user.wallet_balance + statusRes.amount));
      } else if (statusRes.status === 'FAILED' || statusRes.status === 'CANCELLED') {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
        setError(statusRes.message || "Paiement annulé ou rejeté par l'opérateur.");
        setStep('ERROR');
      }
    } catch (err: any) {
      console.warn('Manual status check error:', err);
    } finally {
      setManualChecking(false);
    }
  };

  // Submit Mobile Money Payment (Feexpay)
  const handleSubmitMobilePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (finalAmount < 500) {
      setError('Le montant minimum est de 500 XOF.');
      return;
    }

    if (selectedOperator !== 'CARD' && !phoneNumber.trim()) {
      setError('Veuillez saisir votre numéro de téléphone Mobile Money.');
      return;
    }

    if (selectedOperator === 'ORANGE' && selectedCountryCode === 'CI' && !otpCode.trim()) {
      setError("Le code d'autorisation OTP Orange Money (#144*82#) est obligatoire.");
      return;
    }

    setLoading(true);

    try {
      const fullPhone = selectedOperator === 'CARD' 
        ? user.phone || '+22997000000'
        : `${selectedCountry.phonePrefix}${phoneNumber.replace(/\s+/g, '')}`;

      const payload: FeexpayRequestToPayPayload = {
        amount: finalAmount,
        phoneNumber: fullPhone,
        country: selectedCountryCode,
        operator: selectedOperator,
        fullName: fullName.trim() || user.name,
        email: email.trim() || user.email,
        userId: user.id,
        otp: otpCode.trim() || undefined,
        card_number: selectedOperator === 'CARD' ? cardNumber.replace(/\s+/g, '') : undefined,
        card_expiry: selectedOperator === 'CARD' ? cardExpiry : undefined,
        card_cvv: selectedOperator === 'CARD' ? cardCvv : undefined,
        description: directOrderService 
          ? `Paiement Commande : ${directOrderService.name}` 
          : `Recharge Portefeuille ${user.name}`,
      };

      const res = await feexpayService.requestToPay(payload);
      setTransactionData(res);
      if (res.status === 'SUCCESSFUL') {
        setStep('SUCCESS');
        onSuccess(res.wallet_balance || (user.wallet_balance + res.amount));
      } else {
        setStep('WAITING_CONFIRMATION');
        startPollingStatus(res.reference);
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'initialisation du paiement Feexpay.');
      setStep('ERROR');
    } finally {
      setLoading(false);
    }
  };

  // Create Crypto Payment Session and open Waiting Step
  const handleStartCryptoPayment = async () => {
    setError(null);
    if (finalAmount < 500) {
      setError('Le montant minimum est de 500 XOF.');
      return;
    }

    setLoading(true);
    try {
      const isLoggedOut = localStorage.getItem('nextgen_logged_out') === 'true';
      const storedUserId = localStorage.getItem('nextgen_user_id');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (storedUserId && !isLoggedOut) {
        headers['x-user-id'] = storedUserId;
      }
      const res = await fetch('/api/crypto/create-intent', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amountXof: finalAmount,
          network: selectedCryptoNetwork,
          orderId: directOrderService ? `ORD-TW-${Date.now()}` : undefined,
          serviceId: directOrderService?.id,
          imei: directOrderImei,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur création session crypto');

      setCryptoReference(data.reference);
      setStep('WAITING_CONFIRMATION');
    } catch (err: any) {
      setError(err.message || 'Erreur initialisation session crypto.');
    } finally {
      setLoading(false);
    }
  };

  // Manual TxHash verification
  const handleVerifyTxHash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTxHash.trim()) {
      setError('Veuillez saisir ou coller votre hash de transaction (TxHash).');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await cryptoPaymentService.verifyTxHash({
        txHash: manualTxHash.trim(),
        network: selectedCryptoNetwork,
        expectedAmountUsdt: cryptoCalc.amountUsdt,
        amountXof: finalAmount,
        bonusAmountXof: cryptoCalc.bonusAmountXof,
        userId: user.id,
        orderId: directOrderService ? `ORD-TW-${Date.now()}` : undefined,
        serviceId: directOrderService?.id,
        imei: directOrderImei,
        promo_code: cryptoPromoResult?.valid ? cryptoPromoResult.promo?.code : (cryptoPromoCode.trim() || undefined),
      });

      setCryptoSuccessData(res);
      setStep('SUCCESS');
      onSuccess(res.wallet_balance || (user.wallet_balance + cryptoCalc.totalCreditedXof));
    } catch (err: any) {
      setError(err.message || 'Impossible de valider ce hash de transaction.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReference = () => {
    const ref = transactionData?.reference || cryptoReference;
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setIsCopiedRef(true);
    setTimeout(() => setIsCopiedRef(false), 2000);
  };

  const handleCopyMerchantAddress = () => {
    navigator.clipboard.writeText(activeMerchantAddress);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCopyCryptoAmount = () => {
    navigator.clipboard.writeText(cryptoCalc.amountUsdt.toString());
    setCopiedAmount(true);
    setTimeout(() => setCopiedAmount(false), 2000);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const operatorInfo = FEEXPAY_OPERATORS_INFO[selectedOperator];
  const cryptoBonusPercent = settings?.cryptoBonusPercent ?? 3;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 text-slate-100 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-slate-100 transition-colors"
          title="Fermer la modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start sm:items-center gap-3 mb-4 pr-10">
          <div className="p-2.5 sm:p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-inner shrink-0">
            <Wallet className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-xl font-black tracking-tight text-slate-100 leading-snug">
              {directOrderService ? 'Paiement Sécurisé de la Commande' : 'Recharger mon Portefeuille'}
            </h3>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Passerelle Multi-Canal (Mobile Money & Crypto Trust Wallet)</span>
            </p>
          </div>
        </div>

        {/* Context Information Box */}
        <div className="bg-slate-950/80 border border-slate-800/90 rounded-2xl p-3.5 mb-4 flex items-center justify-between">
          {directOrderService ? (
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">Service sélectionné :</span>
              <div className="text-xs sm:text-sm font-bold text-slate-200 line-clamp-1">{directOrderService.name}</div>
              {directOrderImei && (
                <div className="text-[11px] text-slate-400 font-['JetBrains_Mono']">IMEI : {directOrderImei}</div>
              )}
            </div>
          ) : (
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">Client / Technicien :</span>
              <div className="text-xs sm:text-sm font-bold text-slate-200">{user.name}</div>
            </div>
          )}
          <div className="text-right">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
              {directOrderService ? 'Montant Net' : 'Solde Actuel'}
            </span>
            <div className="text-sm sm:text-base font-black text-emerald-400 font-['JetBrains_Mono']">
              {directOrderService 
                ? `${finalAmount.toLocaleString('fr-FR')} XOF` 
                : `${user.wallet_balance.toLocaleString('fr-FR')} XOF`}
            </div>
          </div>
        </div>

        {/* ============================================================= */}
        {/* PAYMENT CHANNEL SWITCHER (TABS)                              */}
        {/* ============================================================= */}
        {step === 'INPUT' && (
          <div className={`grid ${settings.cryptoPaymentEnabled === false ? 'grid-cols-1' : 'grid-cols-2'} gap-2 mb-4 p-1 bg-slate-950 border border-slate-800 rounded-2xl`}>
            <button
              type="button"
              onClick={() => {
                setPaymentChannel('MOBILE_MONEY');
                setError(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                paymentChannel === 'MOBILE_MONEY'
                  ? 'bg-slate-800 text-slate-100 shadow-md border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4 text-amber-400" />
              <span>Mobile Money & Cartes</span>
            </button>

            {settings.cryptoPaymentEnabled !== false && (
              <button
                type="button"
                onClick={() => {
                  setPaymentChannel('CRYPTO_TRUSTWALLET');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 relative ${
                  paymentChannel === 'CRYPTO_TRUSTWALLET'
                    ? 'bg-gradient-to-r from-emerald-950 to-slate-800 text-emerald-300 border border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                    : 'text-slate-400 hover:text-emerald-300'
                }`}
              >
                <Coins className="w-4 h-4 text-emerald-400" />
                <span>Crypto Trust Wallet</span>
                {cryptoBonusPercent > 0 && (
                  <span className="text-[10px] font-black bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded-full uppercase">
                    +{cryptoBonusPercent}% Offert
                  </span>
                )}
              </button>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: FEEXPAY MOBILE MONEY & CARD INPUT FORM                 */}
        {/* ------------------------------------------------------------- */}
        {step === 'INPUT' && paymentChannel === 'MOBILE_MONEY' && (
          <form onSubmit={handleSubmitMobilePayment} className="space-y-4">
            
            {/* Amount Selection (Only if Wallet Top-up) */}
            {!directOrderService && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  1. Montant à créditer sur votre compte
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {predefinedAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold font-['JetBrains_Mono'] border transition-all ${
                        selectedAmount === amt && !customAmount
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-500/10'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {amt.toLocaleString()} F
                    </button>
                  ))}
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setSelectedAmount(0);
                    }}
                    placeholder="Autre montant..."
                    className={`py-2 px-2 rounded-xl text-xs font-bold font-['JetBrains_Mono'] text-center border focus:outline-none ${
                      customAmount
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 placeholder:text-slate-600'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Country Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                <span>{directOrderService ? '1.' : '2.'} Sélectionnez votre pays</span>
                <span className="text-[11px] text-slate-500 font-normal">Zone UEMOA & CEMAC</span>
              </label>
              <div className="relative">
                <select
                  value={selectedCountryCode}
                  onChange={(e) => setSelectedCountryCode(e.target.value as FeexpayCountryCode)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs sm:text-sm font-semibold focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer appearance-none pr-8"
                >
                  {FEEXPAY_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                  ▼
                </div>
              </div>
            </div>

            {/* Operator Selection Grid */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center justify-between">
                <span>{directOrderService ? '2.' : '3.'} Choisissez le moyen de paiement</span>
                <span className="text-[11px] text-emerald-400 font-semibold">Instantané 24/7</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availableOperators.map((opKey) => {
                  const op = FEEXPAY_OPERATORS_INFO[opKey];
                  const isSelected = selectedOperator === opKey;
                  return (
                    <button
                      key={opKey}
                      type="button"
                      onClick={() => setSelectedOperator(opKey)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-500 text-slate-100 shadow-md shadow-emerald-500/10'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${op.colorBg} ${op.colorText}`}>
                        {opKey === 'CARD' ? <CreditCard className="w-4 h-4" /> : op.shortName.slice(0, 3)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate text-slate-200">{op.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {op.requiresOtp ? 'Validation OTP' : 'Paiement Direct'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Phone Number / Card Information Input */}
            {selectedOperator !== 'CARD' ? (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                  <span>{directOrderService ? '3.' : '4.'} Numéro Mobile Money ({operatorInfo?.name})</span>
                  <span className="text-[11px] text-amber-400 font-mono">{selectedCountry.phonePrefix}</span>
                </label>
                <div className="flex rounded-xl overflow-hidden border border-slate-800 focus-within:border-emerald-500 transition-colors bg-slate-950">
                  <div className="px-3.5 py-2.5 bg-slate-900 text-slate-400 font-mono text-xs sm:text-sm font-semibold flex items-center gap-1 border-r border-slate-800">
                    <span>{selectedCountry.flag}</span>
                    <span>{selectedCountry.phonePrefix}</span>
                  </div>
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder={selectedCountryCode === 'BJ' ? "01 97 00 11 22 ou 97 00 11 22" : "07 00 11 22"}
                    className="w-full px-3 py-2.5 bg-transparent text-slate-100 text-xs sm:text-sm font-semibold font-['JetBrains_Mono'] focus:outline-none"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  {selectedCountryCode === 'BJ' 
                    ? "Numéro Bénin : saisissez 8 chiffres ou 10 chiffres (avec 01). Format automatique." 
                    : "Une demande d'autorisation avec prompt USSD sera immédiatement envoyée à ce numéro."}
                </span>
              </div>
            ) : (
              <div className="space-y-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Numéro de Carte Bancaire</label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4123 4567 8901 2345"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 text-xs font-['JetBrains_Mono'] focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Expiration (MM/AA)</label>
                    <input
                      type="text"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="12/28"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 text-xs font-['JetBrains_Mono'] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Code CVV (3 chiffres)</label>
                    <input
                      type="password"
                      maxLength={4}
                      required
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="•••"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 text-xs font-['JetBrains_Mono'] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Orange Money CI OTP field */}
            {selectedOperator === 'ORANGE' && selectedCountryCode === 'CI' && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1.5">
                <label className="block text-xs font-bold text-amber-300 flex items-center justify-between">
                  <span>Code d'autorisation OTP Orange Money</span>
                  <span className="font-mono text-[10px]">Tapez #144*82#</span>
                </label>
                <input
                  type="text"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Ex: 489201"
                  className="w-full px-3 py-2 bg-slate-950 border border-amber-500/40 rounded-lg text-slate-100 text-xs font-['JetBrains_Mono'] focus:outline-none"
                />
              </div>
            )}

            {!directOrderService && advantageSettings.largeDepositBonusEnabled && finalAmount >= advantageSettings.largeDepositMinXof && (
              <div className="p-3 rounded-xl bg-sky-950/35 border border-sky-500/35 text-xs flex items-center justify-between gap-2 text-sky-200">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Bonus Gros Dépôt (+{advantageSettings.largeDepositBonusPercent}%) appliqué :</span>
                </span>
                <span className="font-['JetBrains_Mono'] font-bold text-sky-300 shrink-0">
                  +{Math.round(finalAmount * (advantageSettings.largeDepositBonusPercent / 100)).toLocaleString('fr-FR')} XOF
                </span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || finalAmount < 500}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold py-3.5 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-transform active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  <span>Connexion à la Passerelle Feexpay...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 stroke-[2.5]" />
                  <span>Payer {finalAmount.toLocaleString('fr-FR')} XOF via Feexpay</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: CRYPTO TRUST WALLET CHECKOUT & BONUS DEPOSIT          */}
        {/* ------------------------------------------------------------- */}
        {step === 'INPUT' && paymentChannel === 'CRYPTO_TRUSTWALLET' && (
          <div className="space-y-4">
            
            {/* Amount Selection & Dynamic Bonus Calculation */}
            {!directOrderService && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  1. Montant à créditer
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {predefinedAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold font-['JetBrains_Mono'] border transition-all ${
                        selectedAmount === amt && !customAmount
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-500/10'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {amt.toLocaleString()} F
                    </button>
                  ))}
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setSelectedAmount(0);
                    }}
                    placeholder="Autre montant..."
                    className={`py-2 px-2 rounded-xl text-xs font-bold font-['JetBrains_Mono'] text-center border focus:outline-none ${
                      customAmount
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-300 placeholder:text-slate-600'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Crypto Network Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center justify-between">
                <span>{directOrderService ? '1.' : '2.'} Sélectionnez le réseau Blockchain</span>
                <span className="text-[11px] text-emerald-400 font-semibold">Trust Wallet 1-Clic</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(CRYPTO_NETWORKS) as CryptoNetworkKey[]).map((netKey) => {
                  const net = CRYPTO_NETWORKS[netKey];
                  const isSelected = selectedCryptoNetwork === netKey;
                  return (
                    <button
                      key={netKey}
                      type="button"
                      onClick={() => setSelectedCryptoNetwork(netKey)}
                      className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-500 text-slate-100 shadow-md shadow-emerald-500/10'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs ${net.iconBg}`}>
                        {net.symbol}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate text-slate-200 flex items-center gap-1.5">
                          <span>{net.shortName}</span>
                          {net.recommended && (
                            <span className="text-[9px] bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded font-black uppercase">
                              Top
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{net.feeNote}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Crypto Deposit Boost Promo Code (Only when Deposit Boost is enabled) */}
            {advantageSettings.promoDepositBoostEnabled && (
              <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Code Boost Dépôt Crypto (Optionnel)</span>
                  </label>
                  {cryptoPromoResult?.valid && (
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Boost Activé (+{extraBoostPercent}%)
                    </span>
                  )}
                </div>

                {!cryptoPromoResult?.valid ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cryptoPromoCode}
                      onChange={(e) => {
                        setCryptoPromoCode(e.target.value.toUpperCase());
                        setCryptoPromoError(null);
                      }}
                      placeholder="Ex: BOOST-CRYPTO-5..."
                      className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700/80 focus:border-amber-500 rounded-xl text-slate-100 text-xs font-['JetBrains_Mono'] uppercase tracking-wider focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleValidateCryptoPromo}
                      disabled={validatingCryptoPromo || !cryptoPromoCode.trim()}
                      className="px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-xl transition-all flex items-center gap-1 shrink-0"
                    >
                      <span>Appliquer</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-['JetBrains_Mono'] font-bold text-amber-400">
                        [{cryptoPromoResult.promo?.code}]
                      </span>{' '}
                      <span className="text-slate-300 font-medium">
                        {cryptoPromoResult.promo?.title}
                      </span>
                      <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
                        Boost supplémentaire appliqué de +{extraBoostPercent}% sur votre crédit !
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCryptoPromo}
                      className="text-xs text-rose-400 hover:text-rose-300 font-semibold underline ml-3"
                    >
                      Retirer
                    </button>
                  </div>
                )}

                {cryptoPromoError && (
                  <div className="text-[11px] text-rose-400 flex items-center gap-1.5 pt-0.5">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{cryptoPromoError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Crypto Bonus & Conversion Live Breakdown */}
            <div className="bg-gradient-to-br from-slate-950 to-emerald-950/30 border border-emerald-500/30 rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-slate-400 font-medium">Montant Net en Crypto :</span>
                <span className="text-sm font-extrabold text-amber-400 font-['JetBrains_Mono']">
                  {cryptoCalc.amountUsdt} USDT ({activeNetworkInfo.shortName})
                </span>
              </div>

              {cryptoCalc.bonusPercent > 0 && (
                <div className="flex items-center justify-between text-emerald-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Bonus Crypto Spécial (+{cryptoCalc.bonusPercent}%) :</span>
                  </span>
                  <span className="font-['JetBrains_Mono'] font-bold">
                    +{cryptoCalc.bonusAmountXof.toLocaleString('fr-FR')} XOF OFFERTS
                  </span>
                </div>
              )}

              {!directOrderService && advantageSettings.largeDepositBonusEnabled && finalAmount >= advantageSettings.largeDepositMinXof && (
                <div className="flex items-center justify-between text-sky-300 font-semibold">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                    <span>Bonus Gros Dépôt (+{advantageSettings.largeDepositBonusPercent}%) :</span>
                  </span>
                  <span className="font-['JetBrains_Mono'] font-bold">
                    +{Math.round(finalAmount * (advantageSettings.largeDepositBonusPercent / 100)).toLocaleString('fr-FR')} XOF
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                <span className="text-slate-300 font-bold">Total Crédité sur votre Solde :</span>
                <span className="text-base font-black text-emerald-300 font-['JetBrains_Mono']">
                  {(
                    cryptoCalc.totalCreditedXof +
                    (!directOrderService && advantageSettings.largeDepositBonusEnabled && finalAmount >= advantageSettings.largeDepositMinXof
                      ? Math.round(finalAmount * (advantageSettings.largeDepositBonusPercent / 100))
                      : 0)
                  ).toLocaleString('fr-FR')} XOF
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Trust Wallet Launch / Continue Button */}
            <button
              type="button"
              onClick={handleStartCryptoPayment}
              disabled={loading || finalAmount < 500}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-black py-3.5 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-transform active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  <span>Génération de l'adresse et session Blockchain...</span>
                </>
              ) : (
                <>
                  <Coins className="w-4 h-4 stroke-[2.5]" />
                  <span>Payer {cryptoCalc.amountUsdt} USDT via Trust Wallet</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* STEP 2A: WAITING USSD CONFIRMATION (FEEXPAY MOBILE)           */}
        {/* ------------------------------------------------------------- */}
        {step === 'WAITING_CONFIRMATION' && paymentChannel === 'MOBILE_MONEY' && (
          <div className="py-4 text-center space-y-4 animate-in fade-in">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
              <div className="relative w-16 h-16 rounded-full bg-emerald-500/15 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Smartphone className="w-8 h-8 animate-pulse" />
              </div>
            </div>

            <div>
              <h4 className="text-base sm:text-lg font-black text-slate-100">
                Validation en cours sur votre mobile
              </h4>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto leading-relaxed">
                Une demande de débit a été transmise au numéro{' '}
                <strong className="text-emerald-300 font-['JetBrains_Mono']">
                  {transactionData?.phone_number || `${selectedCountry.phonePrefix} ${phoneNumber}`}
                </strong>.
                Saisissez votre <strong>code secret {operatorInfo?.name || 'Mobile Money'}</strong> pour approuver le paiement de{' '}
                <strong>{finalAmount.toLocaleString('fr-FR')} XOF</strong>.
              </p>
            </div>

            {/* Payment URL button (Orange Money CI, Card 3DS, Wave redirect) */}
            {transactionData?.payment_url && (
              <div className="max-w-sm mx-auto">
                <a
                  href={transactionData.payment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
                >
                  <span>Ouvrir la page de confirmation {operatorInfo?.shortName}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Manual USSD Fallback Guidance Box */}
            {(transactionData?.manual_ussd_code || transactionData?.ussd_prompt) && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 max-w-sm mx-auto text-left space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wide flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    <span>Si le menu USSD n'apparaît pas :</span>
                  </span>
                  {transactionData?.manual_ussd_code && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-black text-xs font-['JetBrains_Mono']">
                      {transactionData.manual_ussd_code}
                    </span>
                  )}
                </div>
                {transactionData?.ussd_prompt && (
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {transactionData.ussd_prompt}
                  </p>
                )}
              </div>
            )}

            {/* Countdown & Reference Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 max-w-sm mx-auto">
              <div className="flex items-center justify-between text-xs text-slate-400 pb-2 border-b border-slate-800/80">
                <span>Temps restant pour valider :</span>
                <span className="font-bold text-amber-400 font-['JetBrains_Mono']">{countdown}s</span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Réf Transaction Feexpay :</span>
                <button
                  type="button"
                  onClick={handleCopyReference}
                  className="flex items-center gap-1 font-bold text-slate-200 hover:text-emerald-400 font-['JetBrains_Mono'] transition-colors"
                >
                  <span>{transactionData?.reference || 'FP-...' }</span>
                  {isCopiedRef ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>En attente de confirmation...</span>
                </div>
                <button
                  type="button"
                  onClick={handleManualCheckStatus}
                  disabled={manualChecking}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1 transition-colors disabled:opacity-50"
                >
                  <RotateCw className={`w-3 h-3 ${manualChecking ? 'animate-spin text-emerald-400' : ''}`} />
                  <span>Vérifier</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* STEP 2B: TRUST WALLET 1-CLICK PAY & BLOCKCHAIN RADAR SCANNER  */}
        {/* ------------------------------------------------------------- */}
        {step === 'WAITING_CONFIRMATION' && paymentChannel === 'CRYPTO_TRUSTWALLET' && (
          <div className="py-2 text-center space-y-4 animate-in fade-in">
            
            {/* Header & Network Details */}
            <div className="flex items-center justify-between bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <div className="text-left">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Réseau Sélectionné</span>
                <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  <span>{activeNetworkInfo.name}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Montant Exact</span>
                <div className="text-xs font-black text-amber-400 font-['JetBrains_Mono']">
                  {cryptoCalc.amountUsdt} {activeNetworkInfo.symbol}
                </div>
              </div>
            </div>

            {/* QR Code & 1-Click Trust Wallet DeepLink */}
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
              {/* QR Code */}
              <div className="bg-white p-2 rounded-2xl shadow-lg shrink-0">
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt="Crypto QR Code"
                    className="w-32 h-32 sm:w-36 sm:h-36 block rounded-xl"
                  />
                ) : (
                  <div className="w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center text-slate-900">
                    <RotateCw className="w-6 h-6 animate-spin text-slate-950" />
                  </div>
                )}
              </div>

              {/* Instructions & Trust Wallet Mobile Trigger */}
              <div className="text-left space-y-2.5 flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-200">
                  Scannez avec Trust Wallet ou payez en 1-clic :
                </div>

                {/* 1-Click Trust Wallet Deeplink Button */}
                <a
                  href={trustWalletLinks.nativeUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 transition-transform active:scale-95"
                >
                  <Coins className="w-4 h-4 stroke-[2.5]" />
                  <span>Ouvrir dans l'App Trust Wallet</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {/* Copy Amount & Address Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyCryptoAmount}
                    className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-[11px] font-bold text-slate-200 flex items-center justify-center gap-1 transition-colors"
                  >
                    {copiedAmount ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedAmount ? 'Montant Copié !' : 'Copier Montant'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyMerchantAddress}
                    className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-[11px] font-bold text-slate-200 flex items-center justify-center gap-1 transition-colors"
                  >
                    {copiedAddress ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedAddress ? 'Adresse Copiée !' : 'Copier Adresse'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Merchant Address Display Box */}
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-left space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Adresse de Réception ({activeNetworkInfo.shortName}) :</span>
                <span className="font-mono text-[10px] text-amber-400">Réseau Officiel</span>
              </div>
              <div className="font-mono text-[11px] text-slate-200 break-all select-all bg-slate-900 p-2 rounded-lg border border-slate-800/80">
                {activeMerchantAddress}
              </div>
            </div>

            {/* Blockchain Scanner Radar Indicator */}
            <div className="flex items-center justify-center gap-2 text-xs text-emerald-400 font-semibold py-1">
              <Radio className="w-4 h-4 animate-pulse" />
              <span>Surveillance des blocs Blockchain en direct...</span>
            </div>

            {/* Manual TxHash input for Auto-Recovery & Instant Validation */}
            <form onSubmit={handleVerifyTxHash} className="space-y-2 text-left pt-2 border-t border-slate-800">
              <label className="block text-xs font-bold text-slate-300">
                Vous avez déjà envoyé depuis Binance / Trust Wallet ?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualTxHash}
                  onChange={(e) => setManualTxHash(e.target.value)}
                  placeholder="Collez ici votre TxHash de transaction (0x... ou T...)"
                  className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !manualTxHash.trim()}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Valider</span>
                </button>
              </div>
            </form>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* STEP 3: SUCCESSFUL PAYMENT & ELECTRONIC RECEIPT              */}
        {/* ------------------------------------------------------------- */}
        {step === 'SUCCESS' && (
          <div className="py-3 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
              <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
            </div>

            <div>
              <h4 className="text-xl font-black text-emerald-400">
                Paiement Confirmé avec Succès !
              </h4>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                {directOrderService 
                  ? 'Votre commande GSM a été validée et transmise instantanément au serveur d\'exécution 24/7.'
                  : `Votre compte NextGen GSM a été crédité avec succès de +${(cryptoSuccessData?.totalCreditedXof || finalAmount).toLocaleString('fr-FR')} XOF.`}
              </p>
            </div>

            {/* Official Electronic Receipt Card */}
            <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-4 text-left space-y-2.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Reçu Électronique Officiel</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">PAYÉ</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Référence / TxHash :</span>
                <span className="font-bold text-slate-200 font-['JetBrains_Mono'] truncate max-w-[220px]">
                  {cryptoSuccessData?.txHash || transactionData?.reference || 'TW-CONFIRMED'}
                </span>
              </div>

              {cryptoSuccessData && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Montant Crypto Déposé :</span>
                  <span className="font-extrabold text-amber-400 font-['JetBrains_Mono']">
                    {cryptoSuccessData.amountUsdt} USDT ({cryptoSuccessData.network})
                  </span>
                </div>
              )}

              {cryptoSuccessData?.bonusAmountXof > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span className="font-semibold">Bonus Crypto Crédité :</span>
                  <span className="font-bold font-['JetBrains_Mono']">
                    +{cryptoSuccessData.bonusAmountXof.toLocaleString('fr-FR')} XOF (+{cryptoSuccessData.bonusPercent}%)
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-slate-400">Montant Total Crédité :</span>
                <span className="font-extrabold text-emerald-400 font-['JetBrains_Mono'] text-sm">
                  {(cryptoSuccessData?.totalCreditedXof || finalAmount).toLocaleString('fr-FR')} XOF
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Moyen de Paiement :</span>
                <span className="font-semibold text-slate-200">
                  {cryptoSuccessData 
                    ? `Trust Wallet Crypto (${cryptoSuccessData.network})` 
                    : `${operatorInfo?.name || selectedOperator} (${selectedCountry.name})`}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Bénéficiaire :</span>
                <span className="font-semibold text-slate-200">{user.name} ({user.email})</span>
              </div>

              <div className="flex justify-between pt-1 border-t border-slate-800/80">
                <span className="text-slate-400">Date & Heure :</span>
                <span className="font-medium text-slate-400">{new Date().toLocaleString('fr-FR')}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-xl text-xs transition-colors flex items-center justify-center gap-2 border border-slate-700"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimer le Reçu</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-3 rounded-xl text-xs transition-transform active:scale-95 shadow-md shadow-emerald-500/20"
              >
                <span>Fermer & Continuer</span>
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* STEP 4: ERROR STATE                                          */}
        {/* ------------------------------------------------------------- */}
        {step === 'ERROR' && (
          <div className="py-6 text-center space-y-4 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-rose-500/20 border-2 border-rose-500 text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-9 h-9" />
            </div>

            <div>
              <h4 className="text-lg font-black text-rose-400">
                Échec du Paiement
              </h4>
              <p className="text-xs text-slate-300 mt-1.5 max-w-sm mx-auto leading-relaxed">
                {error?.includes('LOW_BALANCE_OR_PAYEE_LIMIT_REACHED_OR_NOT_ALLOWED')
                  ? "Paiement refusé par l'opérateur Mobile Money : solde Mobile Money insuffisant sur le numéro saisi, plafond atteint, ou service Mobile Money non activé."
                  : (error || 'La transaction n\'a pas pu être validée.')}
              </p>
              <p className="text-[11px] text-slate-400 mt-2 max-w-sm mx-auto">
                Vérifiez votre solde Mobile Money (frais opérateur inclus) ou essayez avec un autre numéro / canal de paiement.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('INPUT');
                }}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-xl text-xs transition-colors"
              >
                <span>Modifier les informations</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 rounded-xl text-xs transition-colors"
              >
                <span>Fermer</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
