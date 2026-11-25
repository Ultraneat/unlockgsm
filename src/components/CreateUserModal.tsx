import React, { useState } from 'react';
import { X, UserPlus, Shield, UserCheck, User, Check, Crown } from 'lucide-react';
import { UserRole } from '../types';

interface CreateUserModalProps {
  onClose: () => void;
  onCreateUser: (data: {
    name: string;
    email: string;
    phone?: string;
    role: UserRole;
    company?: string;
    initial_balance?: number;
  }) => Promise<void>;
}

export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  onClose,
  onCreateUser,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('technician');
  const [company, setCompany] = useState('');
  const [initialBalance, setInitialBalance] = useState('20000');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    try {
      setLoading(true);
      await onCreateUser({
        name,
        email,
        phone,
        role,
        company,
        initial_balance: Number(initialBalance) || 0,
      });
      onClose();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Créer un Nouveau Compte</h3>
              <p className="text-[11px] text-slate-400">Attribution directe du rôle et permissions</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Nom Complet *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Ibrahim Traoré"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ibrahim@gsm.com"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Téléphone Mobile Money</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+229 97 00 11 22"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Nom Atelier / Entreprise</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Traoré Flash GSM"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
              />
            </div>
          </div>

          {/* Role selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Rôle Attribué</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setRole('technician')}
                className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                  role === 'technician'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Technicien PRO</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('client')}
                className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                  role === 'client'
                    ? 'bg-sky-500/20 border-sky-500 text-sky-400'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>Client Particulier</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('manager')}
                className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                  role === 'manager'
                    ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400'
                }`}
              >
                <Crown className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                <span>Admin Responsable</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                  role === 'admin'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Super Admin</span>
              </button>
            </div>
          </div>

          {/* Initial balance */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-300">Crédit Initial de Portefeuille (XOF)</label>
            <input
              type="number"
              step="1000"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] font-bold text-slate-100 outline-none"
            />
          </div>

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
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{loading ? 'Création...' : 'Créer l\'Utilisateur'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
