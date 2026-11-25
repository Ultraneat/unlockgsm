import React, { useState } from 'react';
import { 
  Wallet, 
  PlusCircle, 
  ArrowDownLeft, 
  ArrowUpRight, 
  CreditCard, 
  Smartphone, 
  ShieldCheck, 
  Zap, 
  Clock,
  Coins,
  Sparkles,
  ExternalLink,
  Gift,
  Check,
  Loader2,
  AlertCircle,
  Tag,
  Flame,
  TrendingUp
} from 'lucide-react';
import { UserProfile, Transaction, PromoCode, AdvantageTogglesConfig } from '../types';
import { DEFAULT_ADVANTAGE_SETTINGS } from '../data/mockData';
import { api } from '../services/api';

interface WalletViewProps {
  user: UserProfile;
  transactions: Transaction[];
  onOpenRechargeModal: () => void;
  currency: 'XOF' | 'USD';
  onBalanceUpdated?: (newBalance: number) => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  user,
  transactions,
  onOpenRechargeModal,
  currency,
  onBalanceUpdated,
}) => {
  const [localBalance, setLocalBalance] = useState(user.wallet_balance);
  const [voucherCode, setVoucherCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [activePromos, setActivePromos] = useState<PromoCode[]>([]);
  const [cryptoPaymentEnabled, setCryptoPaymentEnabled] = useState<boolean>(true);
  const [cryptoBonusPercent, setCryptoBonusPercent] = useState<number>(3);
  const [advantageSettings, setAdvantageSettings] = useState<AdvantageTogglesConfig>(DEFAULT_ADVANTAGE_SETTINGS);
  const [redeemSuccess, setRedeemSuccess] = useState<{
    amount: number;
    message: string;
    details?: string;
    isMystery?: boolean;
  } | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  // Keep localBalance synchronized with parent user & fetch promos/settings
  React.useEffect(() => {
    setLocalBalance(user.wallet_balance);
  }, [user.wallet_balance]);

  React.useEffect(() => {
    api.getPromoCodes()
      .then(data => setActivePromos(data.filter(p => p.is_active)))
      .catch(console.error);

    api.getAdvantageSettings()
      .then(res => {
        if (res?.advantageSettings) setAdvantageSettings(res.advantageSettings);
        if (typeof res?.cryptoPaymentEnabled === 'boolean') setCryptoPaymentEnabled(res.cryptoPaymentEnabled);
        if (typeof res?.cryptoBonusPercent === 'number') setCryptoBonusPercent(res.cryptoBonusPercent);
      })
      .catch(() => {
        api.getPlatformSettings()
          .then(s => {
            if (typeof s.cryptoBonusPercent === 'number') setCryptoBonusPercent(s.cryptoBonusPercent);
            if (typeof s.cryptoPaymentEnabled === 'boolean') setCryptoPaymentEnabled(s.cryptoPaymentEnabled);
          })
          .catch(console.error);
      });
  }, []);

  const displayBalance = currency === 'XOF'
    ? `${localBalance.toLocaleString('fr-FR')} XOF`
    : `$${(localBalance / 615).toFixed(2)} USD`;

  const totalDeposited = transactions
    .filter(t => t.type === 'DEPOSIT' && t.status === 'SUCCESSFUL')
    .reduce((sum, t) => sum + t.amount_xof, 0);

  const totalSpent = transactions
    .filter(t => t.type === 'ORDER_PAYMENT' && t.status === 'SUCCESSFUL')
    .reduce((sum, t) => sum + t.amount_xof, 0);

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;

    try {
      setRedeeming(true);
      setRedeemError(null);
      setRedeemSuccess(null);

      const res = await api.redeemPromoVoucher(voucherCode.trim());

      setLocalBalance(res.new_wallet_balance);
      if (onBalanceUpdated) {
        onBalanceUpdated(res.new_wallet_balance);
      }

      setRedeemSuccess({
        amount: res.credited_amount_xof,
        message: res.message || 'Bon cadeau activé avec succès !',
        details: res.reward_details,
        isMystery: res.promo?.type === 'MYSTERY_BOX',
      });
      setVoucherCode('');
    } catch (err: any) {
      setRedeemError(err.message || 'Impossible d\'activer ce bon. Vérifiez le code ou les conditions d\'éligibilité.');
    } finally {
      setRedeeming(false);
    }
  };

  const walletVoucherChips = activePromos.filter(
    (p) =>
      (p.type === 'WALLET_VOUCHER' && advantageSettings.promoWalletVouchersEnabled) ||
      (p.type === 'MYSTERY_BOX' && advantageSettings.promoMysteryBoxEnabled)
  );
  const vouchersFeatureEnabled =
    advantageSettings.promoWalletVouchersEnabled || advantageSettings.promoMysteryBoxEnabled;

  return (
    <div className="w-full space-y-6">
      {/* Wallet Hero Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/40 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Portefeuille Technicien Sécurisé</span>
            </div>

            <span className="text-xs sm:text-sm text-slate-400">Solde Disponible pour Commandes 1-Clic</span>
            <div className="text-3xl sm:text-5xl font-black text-slate-100 tracking-tight font-['JetBrains_Mono'] mt-1">
              {displayBalance}
            </div>

            <p className="text-xs text-slate-400 mt-2 flex flex-wrap items-center gap-1.5">
              <span>Passerelles de rechargement :</span>
              <strong className="text-slate-200">
                Mobile Money (MTN, Moov, Orange, Wave, Celtiis), Cartes & Crypto USDT {cryptoBonusPercent > 0 ? `(+${cryptoBonusPercent}% Bonus Offert)` : ''}
              </strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={onOpenRechargeModal}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3.5 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-transform active:scale-95 cursor-pointer"
            >
              <PlusCircle className="w-5 h-5 stroke-[2.5]" />
              <span>Recharger (Mobile Money & Crypto)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Voucher / Mystery Box Redemption Card (Only when enabled by Admin) */}
      {vouchersFeatureEnabled && (
        <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-950 border border-amber-500/30 rounded-3xl p-5 sm:p-6 relative overflow-hidden shadow-xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 max-w-xl">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Cartes Cadeaux & Vouchers
                  </span>
                  <span className="text-[11px] text-slate-400">Crédit Immédiat</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-100 font-['JetBrains_Mono']">
                  Activer un Bon Cadeau ou Code Secret
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Vous possédez une carte cadeau atelier, un bon VIP ou un code Coffre Mystère ? Entrez votre code pour injecter instantanément les fonds dans votre solde.
                </p>
              </div>
            </div>

            {/* Form */}
            <div className="w-full md:w-auto flex flex-col items-start md:items-end gap-2 shrink-0">
              <form onSubmit={handleRedeemVoucher} className="w-full flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => {
                      setVoucherCode(e.target.value.toUpperCase());
                      setRedeemError(null);
                    }}
                    placeholder="EX: PASS-ATELIER-5000"
                    className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-500 text-amber-400 font-['JetBrains_Mono'] font-bold text-xs uppercase tracking-wider focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={redeeming || !voucherCode.trim()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer shrink-0"
                >
                  {redeeming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Activation...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 stroke-[2.5]" />
                      <span>Activer le Bon</span>
                    </>
                  )}
                </button>
              </form>

              {/* Quick Suggestions */}
              {walletVoucherChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-400 font-semibold">Vouchers & Coffres actifs :</span>
                  {walletVoucherChips.slice(0, 4).map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setVoucherCode(p.code);
                        setRedeemError(null);
                      }}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all font-['JetBrains_Mono']"
                      title={p.title}
                    >
                      {p.code}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Feedback states */}
          {redeemSuccess && (
            <div className="mt-4 p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 animate-in fade-in flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  {redeemSuccess.isMystery ? <Sparkles className="w-5 h-5 text-amber-400" /> : <Check className="w-5 h-5 stroke-[3]" />}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-100">{redeemSuccess.message}</span>
                    {redeemSuccess.isMystery && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black uppercase">
                        Coffre Mystère Débloqué
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-emerald-400 font-semibold font-['JetBrains_Mono'] block mt-0.5">
                    +{(redeemSuccess.amount).toLocaleString('fr-FR')} XOF crédités directement sur votre portefeuille !
                  </span>
                  {redeemSuccess.details && (
                    <p className="text-[11px] text-slate-300 mt-0.5">{redeemSuccess.details}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setRedeemSuccess(null)}
                className="text-xs text-slate-400 hover:text-slate-200 font-bold px-2 py-1"
              >
                Fermer
              </button>
            </div>
          )}

          {redeemError && (
            <div className="mt-4 p-3 rounded-2xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{redeemError}</span>
            </div>
          )}
        </div>
      )}

      {/* Large Deposit Bonus Banner */}
      {advantageSettings.largeDepositBonusEnabled && (
        <div className="bg-slate-900/80 border border-sky-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-100">
                Bonus Gros Dépôt Automatique : +{advantageSettings.largeDepositBonusPercent}% offerts
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tout rechargement Mobile Money ou Crypto à partir de{' '}
                <strong className="text-sky-300 font-['JetBrains_Mono']">
                  {advantageSettings.largeDepositMinXof.toLocaleString('fr-FR')} XOF
                </strong>{' '}
                reçoit automatiquement +{advantageSettings.largeDepositBonusPercent}% de crédit supplémentaire.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenRechargeModal}
            className="px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-bold shrink-0 cursor-pointer"
          >
            Recharger maintenant
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Total Rechargé</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-lg font-bold text-slate-100 font-['JetBrains_Mono']">
            {currency === 'XOF' ? `${totalDeposited.toLocaleString('fr-FR')} XOF` : `$${(totalDeposited / 615).toFixed(1)} USD`}
          </span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Total Consommé</span>
            <ArrowUpRight className="w-4 h-4 text-amber-400" />
          </div>
          <span className="text-lg font-bold text-slate-100 font-['JetBrains_Mono']">
            {currency === 'XOF' ? `${totalSpent.toLocaleString('fr-FR')} XOF` : `$${(totalSpent / 615).toFixed(1)} USD`}
          </span>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Moyens de Dépôt</span>
            <Coins className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-xs font-bold text-slate-200 block truncate">
            MoMo, Cartes & Crypto USDT {cryptoBonusPercent > 0 ? `(+${cryptoBonusPercent}%)` : ''}
          </span>
        </div>
      </div>

      {/* Innovative Web3 Crypto Gateway Banner (Only when Crypto is enabled) */}
      {cryptoPaymentEnabled && (
        <div className="bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-950 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-100">Passerelle Crypto Web3 Trust Wallet</h4>
                  {cryptoBonusPercent > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase">
                      +{cryptoBonusPercent}% Bonus Immédiat
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Rechargez votre compte sans intermédiaire bancaire en USDT (BNB Smart Chain BEP-20, TRON TRC-20, Polygon). Crédit instantané 24/7.
                </p>
              </div>
            </div>

            <button
              onClick={onOpenRechargeModal}
              className="w-full sm:w-auto px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Déposer en Crypto USDT</span>
            </button>
          </div>
        </div>
      )}

      {/* Transactions History */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Historique des Transactions</span>
          </h3>
          <span className="text-xs text-slate-400">{transactions.length} écritures</span>
        </div>

        {transactions.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Aucune transaction enregistrée.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {transactions.map((tx) => {
              const isDeposit = tx.type === 'DEPOSIT';
              return (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isDeposit 
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-300'
                    }`}>
                      {isDeposit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>

                    <div>
                      <span className="font-bold text-slate-200 block">{tx.description}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(tx.created_at).toLocaleString('fr-FR')} • Réf: {tx.provider_reference || tx.id}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={`font-bold font-['JetBrains_Mono'] block ${
                      isDeposit ? 'text-emerald-400' : 'text-slate-200'
                    }`}>
                      {isDeposit ? '+' : '-'}{currency === 'XOF' ? `${tx.amount_xof.toLocaleString('fr-FR')} XOF` : `$${(tx.amount_xof / 615).toFixed(1)} USD`}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold uppercase">
                      {tx.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
