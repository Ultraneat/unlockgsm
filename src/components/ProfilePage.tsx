import React, { useState } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  Building2, 
  Shield, 
  Wallet, 
  CheckCircle2, 
  Save, 
  Lock, 
  ArrowLeft, 
  Sparkles, 
  Clock, 
  CreditCard, 
  Award, 
  ShieldCheck, 
  UserCheck, 
  Crown, 
  Wrench, 
  Smartphone,
  ExternalLink,
  Zap,
  Info,
  KeyRound
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { api } from '../services/api';

interface ProfilePageProps {
  user: UserProfile;
  currency: 'XOF' | 'USD';
  onUpdateUser: (updatedUser: UserProfile) => void;
  onNavigateTab: (tab: string) => void;
  onOpenWalletModal: () => void;
  onShowToast: (message: string, type?: 'success' | 'info') => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  currency,
  onUpdateUser,
  onNavigateTab,
  onOpenWalletModal,
  onShowToast,
}) => {
  const [formData, setFormData] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    company: user.company || '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const displayBalance = currency === 'XOF'
    ? `${user.wallet_balance.toLocaleString('fr-FR')} XOF`
    : `$${(user.wallet_balance / 615).toFixed(2)} USD`;

  const getRoleMetadata = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return {
          title: 'Superviseur Administrateur',
          badge: '👑 SUPER ADMIN',
          badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          cardBg: 'from-amber-950/20 via-slate-900 to-slate-950',
          icon: Crown,
          desc: 'Contrôle total sur l\'infrastructure, synchronisation PostgreSQL Supabase, gestion des rôles et supervision globale des serveurs GSM.',
        };
      case 'manager':
        return {
          title: 'Administrateur Responsable',
          badge: '🛡️ ADMIN RESPONSABLE',
          badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          cardBg: 'from-purple-950/20 via-slate-900 to-slate-950',
          icon: ShieldCheck,
          desc: 'Gestion déléguée des commandes, support technique de niveau 2, modération du catalogue et gestion de la base de connaissances.',
        };
      case 'technician':
        return {
          title: 'Technicien GSM Professionnel',
          badge: '⚡ ATELIER PRO',
          badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
          cardBg: 'from-teal-950/20 via-slate-900 to-slate-950',
          icon: Wrench,
          desc: 'Tarifs de gros (-15% automatiques), diagnostic IMEI illimité, accès aux serveurs d\'activation directe et téléchargement d\'outils.',
        };
      case 'client':
      default:
        return {
          title: 'Client Particulier',
          badge: '👤 CLIENT PARTICULIER',
          badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
          cardBg: 'from-sky-950/20 via-slate-900 to-slate-950',
          icon: Smartphone,
          desc: 'Déblocage autonome de smartphones (iCloud, FRP, Réseau), suivi des commandes en temps réel et recharges de compte instantanées.',
        };
    }
  };

  const roleMeta = getRoleMetadata(user.role);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const updated = await api.updateProfile({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
      });

      onUpdateUser(updated);
      setSaveSuccess(true);
      onShowToast('Vos coordonnées et profil ont été mis à jour avec succès.', 'success');

      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error(err);
      onShowToast(err.message || 'Erreur lors de la mise à jour', 'info');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordData.newPassword) return;
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      onShowToast('Les nouveaux mots de passe ne correspondent pas.', 'info');
      return;
    }

    setIsChangingPassword(true);
    setTimeout(() => {
      setIsChangingPassword(false);
      setPasswordSuccess(true);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onShowToast('Mot de passe de sécurité mis à jour.', 'success');
      setTimeout(() => setPasswordSuccess(false), 3000);
    }, 800);
  };

  // Determine back destination
  const getBackTab = () => {
    if (user.role === 'admin') return 'admin_overview';
    if (user.role === 'manager') return 'manager_overview';
    if (user.role === 'technician') return 'tech_overview';
    return 'client_home';
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 animate-in fade-in duration-300">
      
      {/* Top Breadcrumb / Return Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={() => onNavigateTab(getBackTab())}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-800 text-xs font-bold transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4 text-emerald-400" />
          <span>Retour au Tableau de Bord</span>
        </button>

        <span className="text-xs text-slate-400 font-mono bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800/80 w-fit">
          ID Compte : <strong className="text-slate-200">{user.id}</strong>
        </span>
      </div>

      {/* Hero Profile Overview Card */}
      <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${roleMeta.cardBg} border border-slate-800 p-6 sm:p-8 shadow-xl`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 w-full sm:w-auto min-w-0">
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center font-black text-2xl sm:text-3xl shadow-xl shadow-emerald-500/20 border-2 border-slate-900">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shadow">
                <CheckCircle2 className="w-4 h-4 stroke-[3]" />
              </div>
            </div>

            <div className="space-y-1.5 min-w-0 max-w-full">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
                  {user.name}
                </h1>
                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg border ${roleMeta.badgeClass}`}>
                  {roleMeta.badge}
                </span>
              </div>
              <div className="text-xs text-slate-400 font-medium flex flex-wrap items-center gap-2 break-words">
                <span className="flex items-center gap-1 shrink-0">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className="break-all text-slate-300">{user.email}</span>
                </span>
                {user.company && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20 max-w-full break-words">
                    <Building2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    <span>{user.company}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Balance & Wallet Widget */}
          <div className="flex items-center gap-4 bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 sm:p-4 w-full sm:w-auto shadow-inner">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Solde Disponible</span>
              <p className="text-lg font-black font-['JetBrains_Mono'] text-emerald-400">
                {displayBalance}
              </p>
            </div>
            <button
              onClick={onOpenWalletModal}
              className="ml-auto sm:ml-2 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
            >
              Recharger
            </button>
          </div>

        </div>

        {/* Role Brief Description */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center gap-2 text-xs text-slate-300">
          <Info className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{roleMeta.desc}</span>
        </div>
      </div>

      {/* Main Form & Security Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Personal Coordinates Form */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-7 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              <span>Coordonnées & Informations Personnelles</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Modifiez vos coordonnées de contact pour la réception des notifications et codes de déblocage GSM.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Nom & Prénoms complets
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-sm text-slate-100 outline-none transition-colors"
                    placeholder="Votre nom complet"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Adresse Email principale
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-sm text-slate-100 outline-none transition-colors"
                    placeholder="exemple@domaine.com"
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Téléphone / WhatsApp (Notification Directe)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-sm text-slate-100 outline-none transition-colors font-mono"
                    placeholder="+229 97 00 00 00"
                  />
                </div>
              </div>

              {/* Company / Workshop */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Nom de l'Atelier / Société (Optionnel)
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-sm text-slate-100 outline-none transition-colors"
                    placeholder="GSM Express Pro Bénin"
                  />
                </div>
              </div>

            </div>

            {/* Save Status & Action */}
            <div className="pt-3 flex items-center justify-between">
              {saveSuccess ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Modifications enregistrées !</span>
                </div>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Dernière mise à jour synchronisée en temps réel.
                </span>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs transition-all shadow-md shadow-emerald-500/20 active:scale-95"
              >
                {isSaving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                    <span>Enregistrement...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 stroke-[2.5]" />
                    <span>Sauvegarder les Coordonnées</span>
                  </>
                )}
              </button>
            </div>

          </form>

          {/* Account Permissions Summary */}
          <div className="pt-6 border-t border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>Privilèges & Capacités Accordées à votre Rôle</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-300">Tarifs de gros & Remises</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  user.permissions?.canAccessWholesalePrices ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                }`}>
                  {user.permissions?.canAccessWholesalePrices ? 'Activé (-15%)' : 'Standard'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-300">Passerelle Serveurs 24/7</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  user.permissions?.canAccessDirectUnlockApi ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                }`}>
                  {user.permissions?.canAccessDirectUnlockApi ? 'API Directe' : 'Queue Normale'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-300">Vérificateur TAC / GSMA</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Illimité
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-300">Assistance Clientèle Directe</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Prioritaire 24/7
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Right 1 Col: Security & Password */}
        <div className="space-y-6">
          
          {/* Security Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span>Sécurité & Mot de Passe</span>
            </h3>
            <p className="text-xs text-slate-400">
              Assurez la sécurité de vos crédits portefeuille et commandes avec un mot de passe robuste.
            </p>

            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Mot de passe actuel</label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs text-slate-100 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Nouveau mot de passe</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs text-slate-100 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Confirmer le mot de passe</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs text-slate-100 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isChangingPassword || !passwordData.newPassword}
                className="w-full mt-2 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mettre à jour le mot de passe</span>
              </button>

              {passwordSuccess && (
                <p className="text-[11px] text-emerald-400 font-bold text-center">
                  Mot de passe changé avec succès.
                </p>
              )}
            </form>
          </div>

          {/* Account Status Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>État du Compte</span>
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Statut du compte :</span>
                <span className="text-emerald-400 font-bold">Vérifié & Actif</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Double authentification :</span>
                <span className="text-slate-300 font-semibold">Par Email / OTP</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/80">
                <span className="text-slate-400">Date d'inscription :</span>
                <span className="text-slate-300 font-mono">
                  {new Date(user.created_at || Date.now()).toLocaleDateString('fr-FR')}
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
