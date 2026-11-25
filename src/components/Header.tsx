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
  Home,
  ChevronDown,
  Repeat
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
}

export const Header: React.FC<HeaderProps> = ({
  user,
  currency,
  onToggleCurrency,
  onOpenWalletModal,
  onLogout,
  onOpenAuth,
  activeTab,
  setActiveTab,
  orderCount,
  onToggleMobileSidebar,
  onOpenSupabaseModal,
}) => {
  const { t } = useTranslation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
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
      ? `${user.wallet_balance >= 1000000 ? (user.wallet_balance / 1000000).toFixed(1) + 'M' : user.wallet_balance >= 1000 ? Math.round(user.wallet_balance / 1000) + 'k' : user.wallet_balance} F`
      : `$${(user.wallet_balance / 615).toFixed(0)}`
    : '0 F';

  const roleMeta = user ? {
    admin: {
      label: 'Super Admin',
      subtitle: 'Direction Technique & Supabase',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      icon: Crown,
      iconBg: 'bg-amber-500 text-slate-950',
    },
    manager: {
      label: 'Admin Responsable',
      subtitle: 'Supervision & Opérations',
      badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      icon: Shield,
      iconBg: 'bg-purple-500 text-slate-950',
    },
    technician: {
      label: 'Technicien PRO',
      subtitle: 'Atelier GSM & Débloqueur',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: Wrench,
      iconBg: 'bg-emerald-500 text-slate-950',
    },
    client: {
      label: 'Client Particulier',
      subtitle: 'Déblocages Immédiats',
      badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      icon: Smartphone,
      iconBg: 'bg-sky-500 text-slate-950',
    },
  }[user.role] : null;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80 px-3 sm:px-6 py-2 transition-colors select-none">
      <div className="flex items-center justify-between gap-2 sm:gap-3 max-w-7xl mx-auto w-full">
        
        {/* Left: Mobile Menu Trigger + Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {onToggleMobileSidebar && (
            <button
              onClick={onToggleMobileSidebar}
              className="lg:hidden p-2 rounded-xl bg-slate-900 hover:bg-slate-850 active:scale-95 text-slate-300 border border-slate-800 transition-all shrink-0 cursor-pointer"
              aria-label="Ouvrir le menu de navigation"
            >
              <Menu className="w-5 h-5 text-emerald-400" />
            </button>
          )}

          {/* Clickable Brand Logo */}
          <button 
            onClick={() => setActiveTab('home')}
            title="NextGenUnlock GSM"
            className="flex items-center gap-1.5 sm:gap-2 group text-left cursor-pointer transition-transform active:scale-95 shrink-0"
          >
            <div className="flex items-center gap-1.5">
              <img 
                src="/logo.png" 
                alt="NextGenUnlockGSM" 
                referrerPolicy="no-referrer"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-emerald-500/40 shrink-0 group-hover:border-emerald-400 shadow-sm shadow-emerald-500/20 transition-colors" 
              />
              <span className="hidden sm:inline-flex text-sm sm:text-base font-black text-slate-100 tracking-tight items-center">
                NextGenUnlock<span className="text-emerald-400">GSM</span>
              </span>
            </div>
          </button>

          {/* Desktop Only: Quick Home Tab Button */}
          <button
            onClick={() => setActiveTab('home')}
            className={`hidden md:flex px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold items-center gap-1.5 transition-all border ${
              activeTab === 'home' || activeTab === 'client_home'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-500/10'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-slate-800 hover:text-slate-100'
            }`}
            title="Page d'accueil"
          >
            <Home className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('header.home')}</span>
          </button>

          {/* Desktop Only: Active Role Badge */}
          {user && roleMeta && (
            <span className={`hidden xl:inline-flex text-[10px] font-extrabold px-2 py-0.5 rounded-md border items-center gap-1 ${roleMeta.badgeClass}`}>
              <roleMeta.icon className="w-3 h-3" />
              <span>{roleMeta.label}</span>
            </span>
          )}
        </div>

        {/* Right Actions: Supabase, Language Selector, Currency, Wallet, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          
          {/* Desktop Only: Supabase Indicator for Super Admin */}
          {user?.role === 'admin' && onOpenSupabaseModal && (
            <button
              onClick={onOpenSupabaseModal}
              title="Centre Supabase PostgreSQL (Super Admin)"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/10 transition-all cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-['JetBrains_Mono'] text-[11px] font-bold">Supabase</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </button>
          )}

          {/* Language Selector Dropdown (Compact on Mobile) */}
          <LanguageSelector compact={true} />

          {/* Desktop Only: Currency Toggle Button */}
          <button
            onClick={onToggleCurrency}
            title={t('header.changeCurrency')}
            className="hidden sm:flex items-center justify-center px-2.5 py-1.5 rounded-xl text-xs font-bold font-['JetBrains_Mono'] bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
          >
            {currency}
          </button>

          {/* Connected User: Wallet Pill & Profile Menu */}
          {user ? (
            <>
              {/* Wallet Balance Pill (Responsive: Compact on Mobile, Detailed on Tablet/Desktop) */}
              <div 
                onClick={onOpenWalletModal}
                title="Portefeuille Feexpay - Cliquer pour Recharger"
                className="flex items-center bg-slate-900/90 hover:bg-slate-850 active:scale-98 border border-emerald-500/30 rounded-xl p-1 sm:pl-2.5 shadow-inner shadow-emerald-950/30 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-1.5 sm:gap-2 pr-1 sm:pr-2">
                  <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
                    <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  
                  {/* Desktop Full Balance */}
                  <div className="hidden sm:flex flex-col text-left">
                    <span className="text-[9px] text-slate-400 uppercase font-semibold leading-none">{t('header.balance')}</span>
                    <span className="text-xs sm:text-sm font-bold text-slate-100 font-['JetBrains_Mono'] leading-tight mt-0.5">
                      {displayBalance}
                    </span>
                  </div>

                  {/* Mobile Compact Balance */}
                  <span className="sm:hidden text-xs font-bold text-slate-100 font-['JetBrains_Mono'] px-1">
                    {compactDisplayBalance}
                  </span>
                </div>

                {/* Plus/Recharge Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenWalletModal();
                  }}
                  title="Recharger via Mobile Money (MTN, Moov, Orange, Wave) ou Crypto USDT"
                  className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 px-1.5 sm:px-2 py-1 rounded-lg text-xs font-bold transition-all shadow-sm shadow-emerald-500/20"
                >
                  <PlusCircle className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span className="hidden md:inline">{t('header.recharge')}</span>
                </button>
              </div>

              {/* Profile Menu Dropdown */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 active:scale-95 border border-slate-800 rounded-xl p-1.5 sm:px-2.5 sm:py-1.5 text-xs text-slate-200 transition-all cursor-pointer"
                >
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-[11px] shadow-sm ${
                    user?.role === 'admin' ? 'bg-amber-500 text-slate-950' : 
                    user?.role === 'manager' ? 'bg-purple-500 text-slate-950' :
                    user?.role === 'technician' ? 'bg-emerald-500 text-slate-950' : 'bg-sky-500 text-slate-950'
                  }`}>
                    {(user?.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden md:inline font-bold max-w-[80px] truncate">{user?.name || 'Compte'}</span>
                  <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-72 bg-slate-900/95 backdrop-blur-xl border border-slate-800 rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    
                    {/* User Identity Header */}
                    <div className="px-4 py-3 border-b border-slate-800/80">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                          roleMeta?.iconBg || 'bg-slate-800 text-slate-200'
                        }`}>
                          {(user?.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-100 truncate">{user?.name || 'Utilisateur'}</p>
                          <p className="text-[11px] text-slate-400 truncate">{user?.email || ''}</p>
                        </div>
                      </div>

                      {/* Active Role Tag */}
                      <div className="mt-3 p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">{t('header.roleActive')}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold bg-emerald-500/10 text-emerald-400">
                            {t('header.active')}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          {roleMeta && <roleMeta.icon className="w-3.5 h-3.5 text-emerald-400" />}
                          <span className="text-xs font-bold text-slate-200">
                            {roleMeta?.label}
                          </span>
                        </div>
                      </div>

                      {user.company && (
                        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                          <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">{user.company}</span>
                        </div>
                      )}
                    </div>

                    {/* Quick Navigation Items */}
                    <div className="p-1.5 space-y-0.5">
                      <button
                        onClick={() => {
                          setActiveTab('profile');
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-slate-800/80 hover:text-slate-100 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t('header.profile')}</span>
                      </button>

                      <button
                        onClick={() => {
                          onOpenWalletModal();
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-slate-800/80 hover:text-slate-100 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{t('header.balance')}</span>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-400 font-mono">{displayBalance}</span>
                      </button>

                      {/* Mobile Currency Switcher inside Profile Menu */}
                      <div className="sm:hidden px-3 py-2 flex items-center justify-between rounded-xl bg-slate-950/40 text-xs text-slate-300">
                        <div className="flex items-center gap-2">
                          <Repeat className="w-3.5 h-3.5 text-slate-400" />
                          <span>Devise d'affichage</span>
                        </div>
                        <button
                          onClick={onToggleCurrency}
                          className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-slate-800 text-slate-200 border border-slate-700"
                        >
                          {currency}
                        </button>
                      </div>

                      {/* Super Admin Supabase Trigger */}
                      {user.role === 'admin' && onOpenSupabaseModal && (
                        <button
                          onClick={() => {
                            onOpenSupabaseModal();
                            setShowProfileMenu(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-emerald-300 hover:bg-emerald-950/40 flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <Database className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Synchronisation Supabase</span>
                          </div>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        </button>
                      )}
                    </div>

                    {/* LOGOUT BUTTON */}
                    <div className="pt-1.5 mt-1 border-t border-slate-800 px-1.5">
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          onLogout();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 flex items-center gap-2 transition-colors cursor-pointer"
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
            /* Disconnected / Guest: Compact Mobile Login Button */
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuth('login')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t('header.login')}</span>
              </button>

              <button
                onClick={() => onOpenAuth('register')}
                className="hidden xs:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{t('header.register')}</span>
              </button>
            </div>
          )}

        </div>
      </div>
    </header>
  );
};
