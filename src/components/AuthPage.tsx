import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Smartphone, 
  Wrench, 
  UserCheck, 
  Lock, 
  Mail, 
  User, 
  Phone, 
  Building2, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Zap, 
  Key, 
  Eye, 
  EyeOff, 
  Crown,
  Database,
  Layers,
  Check,
  X,
  Gift
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { api } from '../services/api';

interface AuthPageProps {
  initialMode?: 'login' | 'register' | 'admin';
  onAuthSuccess: (user: UserProfile) => void;
  onClose?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  onAuthSuccess,
  onClose,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<'client' | 'technician'>('technician');
  
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [referralCode, setReferralCode] = useState<string>(() => {
    try {
      return localStorage.getItem('nextgen_ref_code') || '';
    } catch {
      return '';
    }
  });
  const [showPassword, setShowPassword] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [testAccounts, setTestAccounts] = useState<
    Array<{ id: string; name: string; email: string; role: UserRole; wallet_balance: number; company?: string }>
  >([]);

  useEffect(() => {
    let active = true;
    api.getTestAccounts().then((list) => {
      if (active && Array.isArray(list)) {
        setTestAccounts(list);
      }
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleQuickTestLogin = async (acc: { email: string; role: UserRole; name: string }) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);
    try {
      const isStaff = acc.role === 'admin' || acc.role === 'manager';
      const res = await api.login({
        email: acc.email,
        isStaff,
        role: acc.role === 'technician' ? 'technician' : 'client',
      });
      if (res.success && res.user) {
        setSuccessMessage(`Connecté avec le compte test : ${res.user.name}`);
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 250);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Impossible de se connecter à ce compte test.');
    } finally {
      setLoading(false);
    }
  };

  // Switch tabs reset
  const handleModeChange = (newMode: 'login' | 'register' | 'admin') => {
    setMode(newMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Veuillez renseigner votre nom complet.');
        if (!email.trim() || !email.includes('@')) throw new Error('Veuillez renseigner une adresse email valide.');
        
        const res = await api.register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          company: company.trim(),
          role: selectedRole,
          referral_code: referralCode.trim() ? referralCode.trim().toUpperCase() : undefined,
        });

        if (res.success && res.user) {
          try {
            localStorage.removeItem('nextgen_ref_code');
          } catch {
            // ignore
          }
          setSuccessMessage(`Compte ${selectedRole === 'technician' ? 'Technicien' : 'Client'} créé avec succès !`);
          setTimeout(() => {
            onAuthSuccess(res.user);
          }, 400);
        }
      } else if (mode === 'admin') {
        if (!email.trim() || !email.includes('@')) {
          throw new Error('Veuillez saisir votre adresse email administrateur ou responsable.');
        }
        const res = await api.login({
          email: email.trim(),
          password,
          isStaff: true,
        });

        if (res.success && res.user) {
          setSuccessMessage(`Accès autorisé : ${res.user.name} (${res.user.role === 'admin' ? 'Super Admin' : 'Admin Responsable'})`);
          setTimeout(() => {
            onAuthSuccess(res.user);
          }, 400);
        }
      } else {
        // Standard Login
        if (!email.trim()) throw new Error('Veuillez saisir votre adresse email.');
        
        const res = await api.login({
          email: email.trim(),
          password,
          role: selectedRole,
        });

        if (res.success && res.user) {
          setSuccessMessage(`Connexion réussie : ravi de vous revoir, ${res.user.name} !`);
          setTimeout(() => {
            onAuthSuccess(res.user);
          }, 400);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Une erreur est survenue lors de l\'authentification.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md overflow-y-auto p-3 sm:p-6 flex items-center justify-center animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl my-auto grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
        
        {/* Close Button Top Right for Modal */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-30 p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors shadow-lg"
            title="Fermer la fenêtre"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Left Side: Brand & Visual Proposition */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/40 p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800 relative overflow-hidden">
          {/* Subtle Cyber Grid Accents */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent opacity-60 pointer-events-none"></div>
          <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 space-y-6">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20 flex items-center justify-center">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <Zap className="w-5 h-5 text-emerald-400" />
                </div>
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-white flex items-center gap-1.5">
                  NextGen<span className="text-emerald-400">Unlock</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">GSM</span>
                </span>
                <p className="text-[11px] text-slate-400">Portail Officiel Déverrouillage & Licences</p>
              </div>
            </div>

            {/* Tagline */}
            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight leading-snug">
                Plateforme Haute Précision pour <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400">Professionnels & Particuliers</span>
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Accédez à nos serveurs d'automatisation GSM, licences UnlockTool instantanées, déblocages FRP et intégration PostgreSQL temps réel.
              </p>
            </div>

            {/* Feature Highlights */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Wrench className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-200">Espace Technicien Dédié</p>
                  <p className="text-[10px] text-slate-400">-15% de remise grossiste & outils EDL/TestPoints</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400">
                  <Smartphone className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-200">Commandes Express Clients</p>
                  <p className="text-[10px] text-slate-400">Suivi IMEI instantané & assistance en ligne 24h/24</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                  <Crown className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-200">Supervision & Direction</p>
                  <p className="text-[10px] text-slate-400">Gestion des flux, RBAC & administration Supabase</p>
                </div>
              </div>
            </div>
          </div>

          {/* Verified Production Security Notice */}
          <div className="relative z-10 pt-6 mt-6 border-t border-slate-800/80">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-200">Persistance Cloud Supabase PostgreSQL</p>
                <p className="text-[10px] text-slate-400">Comptes, portefeuilles, commandes et licences synchronisés en temps réel.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 bg-slate-900 flex flex-col justify-between">
          <div>
            
            {/* Navigation Tabs */}
            <div className="flex items-center justify-between pb-5 border-b border-slate-800">
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-2xl border border-slate-800/80 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    mode === 'login'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('register')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    mode === 'register'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Inscription
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('admin')}
                  className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    mode === 'admin'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'text-amber-400/80 hover:text-amber-300'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Portail Staff</span>
                </button>
              </div>

              {onClose && (
                <button
                  onClick={onClose}
                  className="text-xs text-slate-500 hover:text-slate-300 hidden sm:block transition-colors"
                >
                  Fermer
                </button>
              )}
            </div>

            {/* Error / Success Notifications */}
            {errorMessage && (
              <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Header info based on Mode */}
            <div className="mt-5 mb-5">
              {mode === 'admin' ? (
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold font-mono">
                      ACCÈS DIRECT DIRECTION & GESTION
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-100">Connexion Super Admin & Responsable</h3>
                  <p className="text-xs text-slate-400">
                    Les administrateurs n'ont pas besoin de choisir un rôle utilisateur : votre niveau d'accréditation et vos privilèges Supabase sont reconnus automatiquement.
                  </p>
                </div>
              ) : mode === 'register' ? (
                <div>
                  <h3 className="text-lg font-bold text-slate-100">Créer un compte NextGenUnlockGSM</h3>
                  <p className="text-xs text-slate-400">
                    Sélectionnez votre profil d'utilisation pour adapter votre tarification et vos outils.
                  </p>
                </div>
              ) : (
                <div>
                  <h3 className="text-lg font-bold text-slate-100">Connexion Utilisateur</h3>
                  <p className="text-xs text-slate-400">
                    Accédez à votre espace GSM avec vos identifiants ou votre profil métier.
                  </p>
                </div>
              )}
            </div>

            {/* ROLE SELECTOR CARDS (Only for Client / Technician in login/register, NOT shown for Admin mode) */}
            {mode !== 'admin' && (
              <div className="space-y-2 mb-5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  {mode === 'register' ? '1. Choisissez votre statut :' : 'Profil de compte :'}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Technician Option */}
                  <div
                    onClick={() => setSelectedRole('technician')}
                    className={`cursor-pointer p-3.5 rounded-2xl border transition-all relative ${
                      selectedRole === 'technician'
                        ? 'bg-emerald-950/40 border-emerald-500 shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500/50'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-xl ${
                          selectedRole === 'technician' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}>
                          <Wrench className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                            <span>Technicien Pro</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold">
                              -15% GSM
                            </span>
                          </p>
                          <p className="text-[10px] text-slate-400">Ateliers de réparation & débloqueurs</p>
                        </div>
                      </div>

                      {selectedRole === 'technician' && (
                        <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-slate-950">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Client Option */}
                  <div
                    onClick={() => setSelectedRole('client')}
                    className={`cursor-pointer p-3.5 rounded-2xl border transition-all relative ${
                      selectedRole === 'client'
                        ? 'bg-sky-950/40 border-sky-500 shadow-md shadow-sky-500/10 ring-1 ring-sky-500/50'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-xl ${
                          selectedRole === 'client' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}>
                          <Smartphone className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                            <span>Client Particulier</span>
                          </p>
                          <p className="text-[10px] text-slate-400">Déblocages immédiats sans abonnement</p>
                        </div>
                      </div>

                      {selectedRole === 'client' && (
                        <div className="w-4 h-4 rounded-full bg-sky-500 flex items-center justify-center text-slate-950">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FORM */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              
              {/* Full name (register only) */}
              {mode === 'register' && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Nom complet ou Nom de l'atelier <span className="text-emerald-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={selectedRole === 'technician' ? 'Ex: Diallo GSM Pro' : 'Ex: Jean Dupont'}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Adresse Email {mode === 'admin' ? 'Direction / Responsable' : ''} <span className="text-emerald-400">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      mode === 'admin'
                        ? 'asthedio1@gmail.com ou responsable@nextgenunlockgsm.pro'
                        : selectedRole === 'technician'
                        ? 'atelier@nextgengsm.pro'
                        : 'client@gmail.com'
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>

              {/* Additional fields for registration */}
              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Téléphone WhatsApp
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+229 97 00 00 00"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      {selectedRole === 'technician' ? 'Nom de la boutique / Ville' : 'Ville / Pays'}
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder={selectedRole === 'technician' ? 'Atelier Cotonou Express' : 'Cotonou, Bénin'}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Optional Referral Code (register only) */}
              {mode === 'register' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-300">
                      Code Parrain / Ambassadeur (Optionnel)
                    </label>
                    {referralCode.trim() && (
                      <span className="text-[10px] font-bold text-emerald-400">
                        Remise 1ère commande activée
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Gift className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder="Ex: NXG-DIALLO-8421"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-['JetBrains_Mono'] uppercase tracking-wider text-amber-300 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-300">
                    Mot de passe
                  </label>
                  {mode === 'login' && (
                    <span className="text-[10px] text-emerald-400 hover:underline cursor-pointer">
                      Mot de passe oublié ?
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg ${
                  mode === 'admin'
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                } disabled:opacity-50 mt-2`}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                    <span>Vérification des accréditations...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'register' 
                        ? `Créer mon compte ${selectedRole === 'technician' ? 'Technicien Pro' : 'Client'}` 
                        : mode === 'admin' 
                        ? 'Accéder à la Direction & Supabase' 
                        : 'Se connecter à mon compte'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            {/* Quick Test Accounts Panel (Automatically hidden once Admin deletes test accounts) */}
            {testAccounts.length > 0 && mode !== 'register' && (
              <div className="mt-5 p-3.5 rounded-2xl bg-slate-950/90 border border-amber-500/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                      Comptes Test Rapides ({testAccounts.length})
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">Supprimables depuis l'Admin</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {testAccounts.map((acc) => {
                    const roleMeta =
                      acc.role === 'admin'
                        ? { label: 'Super Admin', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-300' }
                        : acc.role === 'manager'
                        ? { label: 'Responsable', cls: 'border-purple-500/40 bg-purple-500/10 text-purple-300' }
                        : acc.role === 'technician'
                        ? { label: 'Technicien PRO', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' }
                        : { label: 'Client', cls: 'border-sky-500/40 bg-sky-500/10 text-sky-300' };

                    return (
                      <button
                        key={acc.id}
                        type="button"
                        disabled={loading}
                        onClick={() => handleQuickTestLogin(acc)}
                        className="text-left p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-600 transition-all flex items-center justify-between gap-2 disabled:opacity-50"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${roleMeta.cls}`}>
                              {roleMeta.label}
                            </span>
                            <span className="text-[10px] font-['JetBrains_Mono'] text-emerald-400 font-bold">
                              {acc.wallet_balance.toLocaleString('fr-FR')} XOF
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-slate-200 truncate mt-1">
                            {acc.email}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer note */}
          <div className="pt-4 mt-4 border-t border-slate-800/80 text-center">
            {mode === 'register' ? (
              <p className="text-xs text-slate-400">
                Vous avez déjà un compte ?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className="font-bold text-emerald-400 hover:underline"
                >
                  Se connecter
                </button>
              </p>
            ) : mode === 'admin' ? (
              <p className="text-xs text-slate-400">
                Vous êtes un technicien ou un client ?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className="font-bold text-amber-400 hover:underline"
                >
                  Passer au portail utilisateur
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Pas encore de compte ?{' '}
                <button
                  type="button"
                  onClick={() => handleModeChange('register')}
                  className="font-bold text-emerald-400 hover:underline"
                >
                  Créer un compte professionnel ou particulier
                </button>
              </p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
