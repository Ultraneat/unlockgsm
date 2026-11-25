import React from 'react';
import { 
  Radio, 
  LayoutDashboard, 
  Users, 
  ClipboardList, 
  Wrench, 
  Bot, 
  BookOpen, 
  Search, 
  KeyRound, 
  Wallet, 
  FolderDown, 
  HelpCircle, 
  ShieldCheck, 
  UserCheck, 
  User, 
  PlusCircle, 
  ChevronLeft,
  Zap,
  Sliders,
  Database,
  LogOut,
  LogIn,
  UserPlus,
  Home,
  Smartphone,
  Coins,
  X,
  GraduationCap,
  Compass,
  MessageSquare,
  Gift,
  Award,
  Timer
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';
import { useTranslation } from '../i18n/LanguageContext';

interface SidebarProps {
  user: UserProfile | null;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  currency: 'XOF' | 'USD';
  onOpenWalletModal: () => void;
  onSwitchRole?: (role: UserRole) => void;
  onLogout?: () => void;
  onOpenAuth?: (mode?: 'login' | 'register' | 'admin') => void;
  pendingOrdersCount?: number;
  pendingReviewsCount?: number;
  liveAlertsCount?: number;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenSupabaseModal?: () => void;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  currentTab,
  onSelectTab,
  currency,
  onOpenWalletModal,
  onSwitchRole,
  onLogout,
  onOpenAuth,
  pendingOrdersCount = 0,
  pendingReviewsCount = 0,
  liveAlertsCount = 0,
  isCollapsed = false,
  onToggleCollapse,
  onOpenSupabaseModal,
  onCloseMobile,
}) => {
  const { t } = useTranslation();

  const displayBalance = user
    ? currency === 'XOF'
      ? `${user.wallet_balance.toLocaleString('fr-FR')} XOF`
      : `$${(user.wallet_balance / 615).toFixed(2)} USD`
    : '0 XOF';

  // Define role specific navigation items
  const getNavItems = () => {
    if (!user) {
      return [
        {
          id: 'home',
          label: t('nav.home'),
          icon: Home,
          badge: null,
        },
        {
          id: 'client_services',
          label: t('nav.catalog'),
          icon: Zap,
          badge: 'Services',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        },
        {
          id: 'rentals',
          label: 'Location de Licences',
          icon: Timer,
          badge: 'Dès 10 min',
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        },
        {
          id: 'software_licenses',
          label: 'Licences & Logiciels',
          icon: KeyRound,
          badge: 'Windows/Office',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'client_orders',
          label: 'Mes Commandes',
          icon: ClipboardList,
          badge: null,
        },
        {
          id: 'client_imei',
          label: t('nav.imeiChecker'),
          icon: Search,
          badge: 'Direct',
          badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        },
        {
          id: 'client_schematics',
          label: t('nav.schematics'),
          icon: FolderDown,
          badge: 'Nouveau',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        },
        {
          id: 'academy',
          label: 'NextGen Academy',
          icon: GraduationCap,
          badge: 'Cours PDF',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'tutorials',
          label: 'Guide & Tutoriels',
          icon: Compass,
          badge: 'Pas à pas',
          badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        },
        {
          id: 'client_support',
          label: t('nav.support'),
          icon: HelpCircle,
          badge: '24/7',
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        },
      ];
    }

    if (user.role === 'admin') {
      return [
        {
          id: 'home',
          label: 'Page d\'Accueil',
          icon: Home,
          badge: null,
        },
        {
          id: 'admin_overview',
          label: 'Vue d\'Ensemble',
          icon: LayoutDashboard,
          badge: null,
        },
        {
          id: 'admin_live_chats',
          label: 'Chats Live & Radar',
          icon: MessageSquare,
          badge: liveAlertsCount > 0 ? `${liveAlertsCount}` : 'Live',
          badgeColor: liveAlertsCount > 0
            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        },
        {
          id: 'admin_users',
          label: 'Utilisateurs & Rôles',
          icon: Users,
          badge: 'RBAC',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'admin_orders',
          label: 'Toutes les Commandes',
          icon: ClipboardList,
          badge: pendingOrdersCount > 0 ? `${pendingOrdersCount}` : null,
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        },
        {
          id: 'admin_transactions',
          label: 'Transactions & Flux',
          icon: Coins,
          badge: 'Finance',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'admin_services',
          label: 'Catalogue & Tarifs',
          icon: Wrench,
          badge: null,
        },
        {
          id: 'admin_rentals',
          label: 'Location & Pool Licences',
          icon: Timer,
          badge: 'Pool 10m–7j',
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        },
        {
          id: 'admin_software_licenses',
          label: 'Licences & Logiciels',
          icon: KeyRound,
          badge: 'Grossistes API',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'admin_promos',
          label: 'Promos, Vouchers & Parrainage',
          icon: Gift,
          badge: 'Avantages',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'admin_rag',
          label: 'Base de Connaissances',
          icon: BookOpen,
          badge: pendingReviewsCount > 0 ? `${pendingReviewsCount}` : null,
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'admin_schematics',
          label: 'Schémas & Hardware EDL',
          icon: FolderDown,
          badge: 'Atelier',
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        },
        {
          id: 'admin_academy',
          label: 'Academy & Tutoriels',
          icon: GraduationCap,
          badge: 'Gestion',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'admin_config',
          label: 'Configuration Passerelles',
          icon: Sliders,
          badge: null,
        },
        {
          id: 'admin_blueprint',
          label: 'Dossier Admin : Sécurité & Services',
          icon: ShieldCheck,
          badge: 'Confidentiel',
          badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
        },
        {
          id: 'tutorials',
          label: 'Guide Utilisateur',
          icon: Compass,
          badge: 'Client / PRO',
          badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        },
        {
          id: 'profile',
          label: 'Mon Profil Admin',
          icon: User,
          badge: 'Compte',
          badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
        },
      ];
    }

    if (user.role === 'manager') {
      return [
        {
          id: 'home',
          label: 'Page d\'Accueil',
          icon: Home,
          badge: null,
        },
        {
          id: 'manager_overview',
          label: 'Supervision Opérations',
          icon: LayoutDashboard,
          badge: null,
        },
        {
          id: 'manager_attributions',
          label: 'Mes Attributions',
          icon: ShieldCheck,
          badge: 'Délégué',
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        },
        ...(user.permissions?.canViewFinancials !== false ? [{
          id: 'manager_financials',
          label: 'Finances (Feexpay & Cryptos)',
          icon: Coins,
          badge: 'Flux',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        }] : []),
        {
          id: 'manager_orders',
          label: 'Commandes en Cours',
          icon: ClipboardList,
          badge: pendingOrdersCount > 0 ? `${pendingOrdersCount}` : null,
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        },
        {
          id: 'manager_users',
          label: 'Gestion Utilisateurs',
          icon: Users,
          badge: null,
        },
        {
          id: 'manager_rag',
          label: 'Base de Connaissances',
          icon: BookOpen,
          badge: pendingReviewsCount > 0 ? `${pendingReviewsCount}` : null,
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        },
        {
          id: 'manager_rentals',
          label: 'Location de Licences',
          icon: Timer,
          badge: 'Pool 10m–7j',
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        },
        {
          id: 'manager_software_licenses',
          label: 'Licences & Logiciels',
          icon: KeyRound,
          badge: 'Catalogue',
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        },
        ...(user.permissions?.canManagePromoCodes !== false ? [{
          id: 'manager_promos',
          label: 'Promos, Vouchers & Parrainage',
          icon: Gift,
          badge: 'Avantages',
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        }] : []),
        {
          id: 'manager_schematics',
          label: 'Schémas & Outils EDL',
          icon: FolderDown,
          badge: 'Atelier',
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        },
        {
          id: 'manager_academy',
          label: 'NextGen Academy',
          icon: GraduationCap,
          badge: 'Cours',
          badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        },
        {
          id: 'tutorials',
          label: 'Guide Utilisateur',
          icon: Compass,
          badge: 'Client / PRO',
          badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        },
        {
          id: 'profile',
          label: 'Mon Profil & Coordonnées',
          icon: User,
          badge: 'Compte',
          badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
        },
      ];
    }

    if (user.role === 'technician') {
      return [
        {
          id: 'home',
          label: 'Page d\'Accueil',
          icon: Home,
          badge: null,
        },
        {
          id: 'tech_overview',
          label: 'Espace Atelier Pro',
          icon: LayoutDashboard,
          badge: null,
        },
        {
          id: 'tech_imei',
          label: 'Diagnostiqueur IMEI',
          icon: Search,
          badge: 'GSMA Live',
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        },
        {
          id: 'tech_services',
          label: 'Services & Licences PRO',
          icon: KeyRound,
          badge: '-15%',
          badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
        },
        {
          id: 'tech_rentals',
          label: 'Location de Licences',
          icon: Timer,
          badge: 'PRO 10m–7j',
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        },
        {
          id: 'tech_software_licenses',
          label: 'Licences & Logiciels',
          icon: KeyRound,
          badge: 'Prix Usine',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        },
        {
          id: 'tech_orders',
          label: 'Mes Commandes',
          icon: ClipboardList,
          badge: pendingOrdersCount > 0 ? `${pendingOrdersCount}` : null,
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        },
        {
          id: 'tech_wallet',
          label: 'Portefeuille & Factures',
          icon: Wallet,
          badge: null,
        },
        {
          id: 'tech_rewards',
          label: 'Parrainage & Fidélité',
          icon: Award,
          badge: 'VIP + Cash',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        },
        {
          id: 'tech_downloads',
          label: 'Outils & Schémas EDL',
          icon: FolderDown,
          badge: 'Drivers',
          badgeColor: 'bg-slate-700 text-slate-300',
        },
        {
          id: 'academy',
          label: 'NextGen Academy',
          icon: GraduationCap,
          badge: 'Formations',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        },
        {
          id: 'tech_assistant',
          label: 'Conseiller Atelier 24/7',
          icon: Bot,
          badge: 'IA',
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        },
        {
          id: 'tutorials',
          label: 'Guide Atelier PRO',
          icon: Compass,
          badge: 'Tutoriel',
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        },
        {
          id: 'profile',
          label: 'Mon Profil & Coordonnées',
          icon: User,
          badge: 'Compte',
          badgeColor: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
        },
      ];
    }

    // Client
    return [
      {
        id: 'home',
        label: 'Page d\'Accueil',
        icon: Home,
        badge: null,
      },
      {
        id: 'client_home',
        label: 'Mon Espace Client',
        icon: Smartphone,
        badge: null,
      },
      {
        id: 'client_imei',
        label: 'Vérifier mon Téléphone',
        icon: Search,
        badge: 'Gratuit',
        badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      },
      {
        id: 'client_services',
        label: 'Commander Déblocage',
        icon: Zap,
        badge: 'Direct',
        badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
      },
      {
        id: 'client_rentals',
        label: 'Location de Licences',
        icon: Timer,
        badge: 'Dès 10 min',
        badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      },
      {
        id: 'client_software_licenses',
        label: 'Licences & Logiciels',
        icon: KeyRound,
        badge: 'Immédiat',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      },
      {
        id: 'client_orders',
        label: 'Mes Commandes',
        icon: ClipboardList,
        badge: pendingOrdersCount > 0 ? `${pendingOrdersCount}` : null,
        badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      },
      {
        id: 'client_wallet',
        label: 'Mon Solde & Paiements',
        icon: Wallet,
        badge: null,
      },
      {
        id: 'client_rewards',
        label: 'Parrainage & Fidélité',
        icon: Award,
        badge: 'Cashback',
        badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
      },
      {
        id: 'academy',
        label: 'NextGen Academy',
        icon: GraduationCap,
        badge: 'Cours PDF',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      },
      {
        id: 'tutorials',
        label: 'Guide Particulier',
        icon: Compass,
        badge: 'Pas à pas',
        badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
      },
      {
        id: 'client_support',
        label: 'Aide & Support en Ligne',
        icon: HelpCircle,
        badge: 'En ligne',
        badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      },
      {
        id: 'profile',
        label: 'Mon Profil & Coordonnées',
        icon: User,
        badge: 'Compte',
        badgeColor: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
      },
    ];
  };

  const navItems = getNavItems();

  const roleInfo = user ? {
    admin: {
      label: 'Superviseur Admin',
      color: 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400',
      badge: '👑 Super Admin',
      icon: ShieldCheck,
    },
    manager: {
      label: 'Admin Responsable',
      color: 'from-purple-500/20 to-indigo-600/10 border-purple-500/30 text-purple-300',
      badge: '🛡️ Admin Resp.',
      icon: ShieldCheck,
    },
    technician: {
      label: 'Technicien GSM PRO',
      color: 'from-emerald-500/20 to-teal-600/10 border-emerald-500/30 text-emerald-400',
      badge: '⚡ Atelier PRO',
      icon: UserCheck,
    },
    client: {
      label: 'Client Particulier',
      color: 'from-sky-500/20 to-blue-600/10 border-sky-500/30 text-sky-400',
      badge: '👤 Client',
      icon: User,
    },
  }[user.role] : null;

  return (
    <aside 
      className={`bg-slate-950/95 backdrop-blur-xl border-r border-slate-800/80 flex flex-col justify-between transition-all duration-300 z-30 select-none h-full ${
        isCollapsed ? 'w-20' : 'w-full lg:w-64 xl:w-72'
      }`}
    >
      {/* Top Brand & Role Status */}
      <div className="p-4 border-b border-slate-800/80 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div 
            onClick={() => {
              onSelectTab('home');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Aller à la Page d'Accueil"
            className="flex items-center gap-3 overflow-hidden cursor-pointer group flex-1 min-w-0"
          >
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl overflow-hidden shadow-lg shadow-emerald-500/20 border border-emerald-500/40 shrink-0 bg-slate-900 group-hover:border-emerald-400 transition-colors">
              <img 
                src="/logo.png" 
                alt="NextGenUnlockGSM Logo" 
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover" 
              />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 z-10">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </div>

            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-100 truncate group-hover:text-emerald-300 transition-colors">
                    NextGenUnlock<span className="text-emerald-400">GSM</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Radio className="w-3 h-3 text-emerald-400 animate-pulse shrink-0" />
                  <span className="text-emerald-400 font-medium truncate">Serveurs 24/7 Connectés</span>
                </div>
              </div>
            )}
          </div>

          {/* Dedicated Clean Close Button on Mobile */}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-slate-100 bg-slate-900 hover:bg-slate-800 border border-slate-800 active:scale-95 transition-all cursor-pointer shrink-0"
              aria-label="Fermer le menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Desktop Collapse Toggle */}
          {onToggleCollapse && !onCloseMobile && (
            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
              title={isCollapsed ? 'Développer la barre latérale' : 'Réduire la barre latérale'}
            >
              <ChevronLeft className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {/* Role Identity Tag if connected */}
        {!isCollapsed && roleInfo && user && (
          <button
            onClick={() => {
              onSelectTab('profile');
              if (onCloseMobile) onCloseMobile();
            }}
            title="Consulter et modifier mon profil & coordonnées"
            className={`mt-3 w-full text-left px-3 py-2 rounded-xl bg-gradient-to-r ${roleInfo.color} border flex items-center justify-between hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer group`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <roleInfo.icon className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" />
              <div className="min-w-0">
                <span className="text-xs font-bold block truncate">{roleInfo.label}</span>
                <span className="text-[10px] text-slate-400 block truncate">{user.company || user.email}</span>
              </div>
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/80 border border-slate-700/60 shrink-0">
              {roleInfo.badge}
            </span>
          </button>
        )}
      </div>

      {/* Navigation Options List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1 touch-scroll no-scrollbar">
        {!isCollapsed && (
          <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {!user 
              ? 'Menu Principal' 
              : user.role === 'admin' 
              ? 'Panneau Super Admin' 
              : user.role === 'manager' 
              ? 'Délégation Opérations' 
              : user.role === 'technician' 
              ? 'Atelier Professionnel' 
              : 'Espace Client'}
          </div>
        )}

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectTab(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group relative cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500/15 to-emerald-500/5 text-emerald-400 border border-emerald-500/30 shadow-sm'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
              }`} />

              {!isCollapsed && (
                <>
                  <span className="flex-1 text-left text-xs font-medium leading-snug break-words">{item.label}</span>
                  {item.badge && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold border shrink-0 ${item.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                      {item.badge}
                    </span>
                  )}
                </>
              )}

              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 bg-emerald-500 rounded-r"></span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom User Card & Actions (With Safe Area padding for phones) */}
      <div className="p-3 border-t border-slate-800/80 space-y-2.5 bg-slate-950/70 pb-6 pb-safe shrink-0">
        
        {/* If user is connected: Wallet Card */}
        {user && (
          <>
            {!isCollapsed ? (
              <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-2.5 shadow-inner">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-emerald-400" />
                    <span className="text-[11px] text-slate-400">{t('header.balance')}</span>
                  </div>
                  <button
                    onClick={() => {
                      if (onCloseMobile) onCloseMobile();
                      onOpenWalletModal();
                    }}
                    className="text-[10px] font-bold text-slate-950 bg-emerald-500 hover:bg-emerald-400 active:scale-95 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                  >
                    <PlusCircle className="w-3 h-3 stroke-[2.5]" />
                    <span>{t('header.recharge')}</span>
                  </button>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-100 font-['JetBrains_Mono']">
                  {displayBalance}
                </p>
              </div>
            ) : (
              <button
                onClick={onOpenWalletModal}
                className="w-full flex justify-center p-2 rounded-xl bg-slate-900 hover:bg-slate-850 border border-emerald-500/30 text-emerald-400"
                title={`Solde : ${displayBalance}`}
              >
                <Wallet className="w-5 h-5" />
              </button>
            )}
          </>
        )}

        {/* Supabase Status Indicator & Trigger: SUPER ADMIN ONLY (role === 'admin') */}
        {user?.role === 'admin' && onOpenSupabaseModal && !isCollapsed && (
          <button
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenSupabaseModal();
            }}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/60 hover:bg-slate-850 border border-emerald-500/30 text-emerald-300 transition-all text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] font-bold font-['JetBrains_Mono']">Supabase Postgres</span>
            </div>
            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Admin
            </span>
          </button>
        )}

        {/* Auth Action Cards */}
        {!user ? (
          /* Disconnected State */
          !isCollapsed && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-2">
              <p className="text-[11px] text-slate-300 font-semibold text-center">{t('header.connectTitle')}</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => {
                    if (onCloseMobile) onCloseMobile();
                    onOpenAuth && onOpenAuth('login');
                  }}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3 h-3 text-emerald-400" />
                  <span>{t('header.login')}</span>
                </button>
                <button
                  onClick={() => {
                    if (onCloseMobile) onCloseMobile();
                    onOpenAuth && onOpenAuth('register');
                  }}
                  className="py-1.5 px-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{t('header.register')}</span>
                </button>
              </div>
            </div>
          )
        ) : (
          /* Connected State: Quick Logout Button */
          !isCollapsed && onLogout && (
            <button
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                onLogout();
              }}
              className="w-full py-2 px-2 bg-slate-900/80 hover:bg-rose-500/10 text-slate-400 hover:text-rose-300 border border-slate-800 hover:border-rose-500/30 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('header.logout')}</span>
            </button>
          )
        )}

      </div>
    </aside>
  );
};
