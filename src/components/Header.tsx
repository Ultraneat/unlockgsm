import React, { useState, useRef, useEffect } from 'react';
import {
  Wallet,
  PlusCircle,
  Menu,
  Database,
  LogOut,
  LogIn,
  UserPlus,
  User,
  Building2,
  Shield,
  Crown,
  Wrench,
  Smartphone,
  ChevronDown,
  Repeat,
  ArrowLeft,
  Globe,
} from 'lucide-react';
import { UserProfile } from '../types';
import { LanguageSelector } from './LanguageSelector';
import { useTranslation } from '../i18n/LanguageContext';

interface HeaderProps {
  user: UserProfile | null;
  currency: 'XOF' | 'USD';
  onToggleCurrency: () => void;
  onOpenWalletModal: () => void;
  onLogout: () => void;
  onOpenAuth: (mode?: 'login' | 'register' | 'admin') => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  orderCount: number;
  onToggleMobileSidebar?: () => void;
  onOpenSupabaseModal?: () => void;
  showDesktopSidebar?: boolean;
}

const TAB_TITLES: Record<string, string> = {
  home: 'Accueil',
  client_home: 'Mon Espace Client',
  client_services: 'Catalogue & Déblocages',
  client_imei: 'Vérificateur IMEI',
  client_orders: 'Mes Commandes',
  client_wallet: 'Solde & Paiements',
  client_rewards: 'Parrainage & Fidélité',
  client_schematics: 'Schémas & Fichiers EDL',
  client_support: 'Assistance & Support 24/7',
  rentals: 'Location de Licences & Outils',
  client_rentals: 'Location de Licences & Outils',
  tech_rentals: 'Location de Licences PRO',
  manager_rentals: 'Supervision Location de Licences',
  software_licenses: 'Licences & Logiciels',
  client_software_licenses: 'Licences & Logiciels',
  tech_software_licenses: 'Licences & Logiciels PRO',
  manager_software_licenses: 'Catalogue Licences & Logiciels',
  academy: 'NextGen Academy',
  tech_academy: 'NextGen Academy',
  manager_academy: 'NextGen Academy',
  tutorials: 'Guides & Tutoriels',
  client_tutorials: 'Guide Particulier',
  tech_tutorials: 'Guide Atelier PRO',
  profile: 'Mon Profil & Coordonnées',
  tech_overview: 'Espace Atelier PRO',
  tech_imei: 'Diagnostiqueur IMEI GSMA',
  tech_services: 'Services & Licences PRO',
  tech_orders: 'Commandes Atelier',
  tech_wallet: 'Portefeuille & Factures',
  tech_rewards: 'Parrainage & Fidélité PRO',
  tech_downloads: 'Outils & Schémas EDL',
  tech_assistant: 'Conseiller Atelier 24/7',
  manager_overview: 'Supervision des Opérations',
  manager_attributions: 'Mes Attributions',
  manager_financials: 'Finances & Passerelles',
  manager_orders: 'Commandes en Cours',
  manager_users: 'Gestion Utilisateurs',
  manager_rag: 'Base de Connaissances',
  manager_promos: 'Promos & Parrainage',
  manager_schematics: 'Schémas & Outils EDL',
  admin_overview: 'Tableau de Bord Super Admin',
  admin_live_chats: 'Chats Live & Radar',
  admin_users: 'Utilisateurs & Rôles',
  admin_orders: 'Toutes les Commandes',
  admin_transactions: 'Transactions & Flux',
  admin_services: 'Catalogue & Tarifs',
  admin_rentals: 'Location & Pool Licences',
  admin_software_licenses: 'Licences & Logiciels',
  admin_promos: 'Promos, Vouchers & Parrainage',
  admin_rag: 'Base de Connaissances',
  admin_schematics: 'Schémas & Hardware EDL',
  admin_academy: 'Academy & Tutoriels',
  admin_config: 'Configuration Passerelles',
  admin_blueprint: 'Sécurité & Architecture',
};

export const Header: React.FC<HeaderProps> = ({
  user,
  currency,
  onToggleCurrency,
  onOpenWalletModal,
  onLogout,
  onOpenAuth,
  activeTab,
  setActiveTab,
  onToggleMobileSidebar,
  onOpenSupabaseModal,
  showDesktopSidebar = true,
}) => {
  const { t, language, setLanguage, languages } = useTranslation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayBalance = user
    ? currency === 'XOF'
      ? `${user.wallet_balance.toLocaleString('fr-FR')} XOF`
      : `$${(user.wallet_balance / 615).toFixed(2)} USD`
    : '0 XOF';

  const compactDisplayBalance = user
    ? currency === 'XOF'
      ? `${
          user.wallet_balance >= 1000000
            ? (user.wallet_balance / 1000000).toFixed(1) + 'M'
            : user.wallet_balance >= 1000
            ? Math.round(user.wallet_balance / 1000) + 'k'
            : user.wallet_balance
        } F`
      : `$${(user.wallet_balance / 615).toFixed(0)}`
    : '0 F';

  const roleMeta = user
    ? {
        admin: {
          label: 'Super Admin',
          icon: Crown,
          avatarClass: 'bg-[#E5B869] text-[#090A0D]',
        },
        manager: {
          label: 'Admin Responsable',
          icon: Shield,
          avatarClass: 'bg-zinc-200 text-[#090A0D]',
        },
        technician: {
          label: 'Technicien PRO',
          icon: Wrench,
          avatarClass: 'bg-emerald-500 text-[#090A0D]',
        },
        client: {
          label: 'Client Particulier',
          icon: Smartphone,
          avatarClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        },
      }[user.role]
    : null;

  const isPublicLanding = !showDesktopSidebar;
  const pageTitle = TAB_TITLES[activeTab] || 'Espace de Travail';

  return (
    <header className="sticky top-0 z-40 bg-[#090A0D]/90 backdrop-blur-xl border-b border-white/[0.08] px-3 sm:px-6 lg:px-10 h-16 flex items-center select-none">
      <div className="flex items-center justify-between gap-2 sm:gap-4 max-w-[1320px] mx-auto w-full min-w-0">
        {/* LEFT ZONE */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 lg:flex-initial">
          {onToggleMobileSidebar && (
            <button
              onClick={onToggleMobileSidebar}
              className="lg:hidden p-2 rounded-lg bg-[#111318] hover:bg-[#171A21] text-[#D1D5DB] border border-white/[0.08] transition-colors shrink-0 cursor-pointer"
              aria-label="Ouvrir le menu de navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          {/* Brand Logo: Shown on public landing OR on <lg mobile viewports (never duplicated beside desktop sidebar) */}
          <button
            onClick={() => setActiveTab('home')}
            title="NextGenUnlockGSM — Accueil"
            className={`${
              isPublicLanding ? 'flex' : 'flex lg:hidden'
            } items-center gap-2 sm:gap-2.5 text-left cursor-pointer group min-w-0 overflow-hidden`}
          >
            <img
              src="/logo.png"
              alt="NextGenUnlockGSM"
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-white/[0.12] shrink-0"
            />
            <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[#F4F5F7] truncate">
              NextGen<span className="hidden min-[430px]:inline">Unlock</span>
              <span className="text-emerald-400">GSM</span>
            </span>
          </button>

          {/* Desktop Workspace Breadcrumb when desktop sidebar is visible */}
          {!isPublicLanding && (
            <div className="hidden lg:flex items-center gap-3 min-w-0">
              {activeTab !== 'home' && (
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-xs text-[#9CA3AF] hover:text-[#F4F5F7] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Retour à l'accueil"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('header.home')}</span>
                </button>
              )}
              {activeTab !== 'home' && <span className="text-white/15">/</span>}
              <h1 className="font-display text-sm font-semibold text-[#F4F5F7] truncate whitespace-nowrap">
                {pageTitle}
              </h1>
            </div>
          )}
        </div>

        {/* CENTER ZONE: Public Landing 5 concise text links (no auth-only tools when logged out) */}
        {isPublicLanding && (
          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-7 shrink-0"
          >
            {[
              { id: 'client_services', label: 'Catalogue' },
              { id: 'rentals', label: 'Location' },
              { id: 'software_licenses', label: 'Licences' },
              { id: 'academy', label: 'Academy' },
              { id: 'client_support', label: 'Support' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="text-[13px] font-medium text-[#9CA3AF] hover:text-[#F4F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* RIGHT ZONE: Controls, Wallet, Account */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {user?.role === 'admin' && onOpenSupabaseModal && (
            <button
              onClick={onOpenSupabaseModal}
              title="Centre Supabase PostgreSQL (Super Admin)"
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#111318] hover:bg-[#171A21] text-emerald-400 border border-white/[0.08] hover:border-emerald-500/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span className="font-mono-tabular text-[11px]">Supabase</span>
            </button>
          )}

          <LanguageSelector
            compact={true}
            className={user ? 'hidden sm:inline-block' : 'inline-block'}
          />

          <button
            onClick={onToggleCurrency}
            title={t('header.changeCurrency')}
            className="hidden sm:inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg text-xs font-semibold font-mono-tabular bg-[#111318] hover:bg-[#171A21] text-[#D1D5DB] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {currency}
          </button>

          {user ? (
            <>
              {/* Single Wallet Control */}
              <div
                onClick={onOpenWalletModal}
                title="Portefeuille Feexpay - Cliquer pour Recharger"
                className="flex items-center bg-[#111318] hover:bg-[#171A21] border border-white/[0.09] hover:border-emerald-500/40 rounded-lg p-1 sm:pl-2.5 transition-colors cursor-pointer shrink-0"
              >
                <div className="flex items-center gap-2 pr-1.5 sm:pr-2.5">
                  <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <div className="hidden sm:flex items-baseline gap-1.5 whitespace-nowrap">
                    <span className="text-[11px] text-[#9CA3AF]">{t('header.balance')}</span>
                    <span className="text-xs font-semibold text-[#F4F5F7] font-mono-tabular">
                      {displayBalance}
                    </span>
                  </div>
                  <span className="sm:hidden text-xs font-semibold text-[#F4F5F7] font-mono-tabular">
                    {compactDisplayBalance}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenWalletModal();
                  }}
                  title="Recharger via Mobile Money ou Crypto USDT"
                  className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] px-2 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 stroke-[2.25]" />
                  <span className="hidden md:inline">{t('header.recharge')}</span>
                </button>
              </div>

              {/* Profile Menu Dropdown */}
              <div className="relative shrink-0" ref={menuRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 bg-[#111318] hover:bg-[#171A21] border border-white/[0.09] rounded-lg px-2 py-1.5 text-xs text-[#F4F5F7] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                      roleMeta?.avatarClass || 'bg-[#171A21] text-[#F4F5F7]'
                    }`}
                  >
                    {(user?.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden md:inline font-medium max-w-[96px] truncate">
                    {user?.name || 'Compte'}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#9CA3AF] transition-transform ${
                      showProfileMenu ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-72 bg-[#111318] border border-white/[0.1] rounded-xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-3 border-b border-white/[0.08]">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                            roleMeta?.avatarClass || 'bg-[#171A21] text-[#F4F5F7]'
                          }`}
                        >
                          {(user?.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#F4F5F7] truncate">
                            {user?.name || 'Utilisateur'}
                          </p>
                          <p className="text-[11px] text-[#9CA3AF] truncate">{user?.email || ''}</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                        <span className="text-[#9CA3AF]">{t('header.roleActive')}</span>
                        <span className="font-semibold text-emerald-400 inline-flex items-center gap-1">
                          {roleMeta && <roleMeta.icon className="w-3 h-3" />}
                          <span>{roleMeta?.label}</span>
                        </span>
                      </div>

                      {user.company && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#9CA3AF] truncate">
                          <Building2 className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                          <span className="truncate">{user.company}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-1.5 space-y-0.5">
                      <button
                        onClick={() => {
                          setActiveTab('profile');
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F4F5F7] flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-[#9CA3AF]" />
                        <span>{t('header.profile')}</span>
                      </button>

                      <button
                        onClick={() => {
                          onOpenWalletModal();
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#D1D5DB] hover:bg-white/[0.05] hover:text-[#F4F5F7] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{t('header.balance')}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-400 font-mono-tabular">
                          {displayBalance}
                        </span>
                      </button>

                      <div className="sm:hidden px-3 py-2 flex items-center justify-between gap-2 rounded-lg text-xs text-[#D1D5DB]">
                        <div className="flex items-center gap-2 shrink-0">
                          <Globe className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Langue</span>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap justify-end">
                          {languages.map((lang) => (
                            <button
                              key={lang.code}
                              type="button"
                              onClick={() => setLanguage(lang.code)}
                              className={`px-1.5 py-0.5 rounded font-mono-tabular font-semibold text-[11px] uppercase border transition-colors ${
                                language === lang.code
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : 'bg-[#171A21] text-[#9CA3AF] border-white/[0.08] hover:text-[#F4F5F7]'
                              }`}
                            >
                              {lang.code}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="sm:hidden px-3 py-2 flex items-center justify-between rounded-lg text-xs text-[#D1D5DB]">
                        <div className="flex items-center gap-2">
                          <Repeat className="w-3.5 h-3.5 text-[#9CA3AF]" />
                          <span>Devise</span>
                        </div>
                        <button
                          onClick={onToggleCurrency}
                          className="px-2 py-0.5 rounded font-mono-tabular font-semibold text-xs bg-[#171A21] text-[#F4F5F7] border border-white/[0.1]"
                        >
                          {currency}
                        </button>
                      </div>

                      {user.role === 'admin' && onOpenSupabaseModal && (
                        <button
                          onClick={() => {
                            onOpenSupabaseModal();
                            setShowProfileMenu(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-emerald-400 hover:bg-white/[0.05] flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Database className="w-3.5 h-3.5" />
                          <span>Synchronisation Supabase</span>
                        </button>
                      )}
                    </div>

                    <div className="pt-1.5 mt-1 border-t border-white/[0.08] px-1.5">
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          onLogout();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{t('header.logout')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111318] hover:bg-[#171A21] text-[#E5E7EB] border border-white/[0.09] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t('header.login')}</span>
              </button>

              <button
                onClick={() => onOpenAuth('register')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 stroke-[2.25]" />
                <span>{t('header.register')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
