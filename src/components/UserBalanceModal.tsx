import React, { useState } from 'react';
import { X, Wallet, ArrowUpCircle, ArrowDownCircle, Check, AlertCircle } from 'lucide-react';
import { UserProfile } from '../types';

interface UserBalanceModalProps {
  user: UserProfile;
  onClose: () => void;
  onAdjustBalance: (userId: string, amount: number, type: 'CREDIT' | 'DEBIT', note?: string) => Promise<void>;
}

export const UserBalanceModal: React.FC<UserBalanceModalProps> = ({
  user,
  onClose,
  onAdjustBalance,
}) => {
  const [type, setType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [amount, setAmount] = useState<string>('25000');
  const [note, setNote] = useState<string>('Crédit promotionnel / recharge atelier');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (isNaN(num) || num <= 0) return;

    try {
      setLoading(true);
      await onAdjustBalance(user.id, num, type, note);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 800);
    } catch (err: any) {
      alert(err.message || 'Erreur lors de l\'ajustement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Ajuster le Solde Portefeuille</h3>
              <p className="text-[11px] text-slate-400">{user?.name || 'Utilisateur'} • Actuel: {(user?.wallet_balance || 0).toLocaleString('fr-FR')} XOF</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {success && (
            <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>Solde ajusté avec succès !</span>
            </div>
          )}

          {/* Action Type */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('CREDIT')}
              className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                type === 'CREDIT'
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400 shadow-sm'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>Créditer (+ Solde)</span>
            </button>

            <button
              type="button"
              onClick={() => setType('DEBIT')}
              className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                type === 'DEBIT'
                  ? 'bg-rose-500/15 border-rose-500 text-rose-400 shadow-sm'
                  : 'bg-slate-950/40 border-slate-800 text-slate-400'
              }`}
            >
              <ArrowDownCircle className="w-4 h-4" />
              <span>Débiter (- Solde)</span>
            </button>
          </div>

          {/* Amount input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Montant (en XOF / FCFA)</label>
            <input
              type="number"
              step="500"
              min="500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm font-['JetBrains_Mono'] font-bold text-slate-100 outline-none"
              required
            />
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-1.5">
            {[10000, 25000, 50000, 100000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset.toString())}
                className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 font-['JetBrains_Mono']"
              >
                +{preset.toLocaleString()} F
              </button>
            ))}
          </div>

          {/* Note input */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Motif administratif</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: Régularisation manuelle, Bonus fidélité..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs text-slate-200 outline-none"
            />
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-800"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
            >
              {loading ? 'Traitement...' : 'Appliquer l\'Ajustement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
