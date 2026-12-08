import React from 'react';
import {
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
  User,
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
  Timer,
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

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  counter?: number | string | null;
  counterTone?: 'emerald' | 'rose' | 'gold';
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  currentTab,
  onSelectTab,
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

  const getNavGroups = (): NavGroup[] => {
    if (!user) {
      return [
        {
          title: 'Plateforme',
          items: [
            { id: 'home', label: t('nav.home'), icon: Home },
            { id: 'client_services', label: t('nav.catalog'), icon: Zap },
            { id: 'rentals', label: 'Location de Licences', icon: Timer },
            { id: 'software_licenses', label: 'Licences & Logiciels', icon: KeyRound },
          ],
        },
        {
          title: 'Découverte & Aide',
          items: [
            { id: 'academy', label: 'NextGen Academy', icon: GraduationCap },
            { id: 'tutorials', label: 'Guide & Tutoriels', icon: Compass },
            { id: 'client_support', label: t('nav.support'), icon: HelpCircle },
          ],
        },
      ];
    }

    if (user.role === 'admin') {
      return [
        {
          title: 'Pilotage',
          items: [
            { id: 'home', label: "Page d'Accueil", icon: Home },
            { id: 'admin_overview', label: "Vue d'Ensemble", icon: LayoutDashboard },
            {
              id: 'admin_live_chats',
              label: 'Chats Live & Radar',
              icon: MessageSquare,
              counter: liveAlertsCount > 0 ? liveAlertsCount : null,
              counterTone: 'rose',
            },
            {
              id: 'admin_orders',
              label: 'Toutes les Commandes',
              icon: ClipboardList,
              counter: pendingOrdersCount > 0 ? pendingOrdersCount : null,
              counterTone: 'emerald',
            },
            { id: 'admin_transactions', label: 'Transactions & Flux', icon: Coins },
          ],
        },
        {
          title: 'Catalogue & Offres',
          items: [
            { id: 'admin_services', label: 'Catalogue & Tarifs', icon: Wrench },
            { id: 'admin_rentals', label: 'Location & Pool Licences', icon: Timer },
            { id: 'admin_software_licenses', label: 'Licences & Logiciels', icon: KeyRound },
            { id: 'admin_promos', label: 'Promos, Vouchers & Parrainage', icon: Gift },
          ],
        },
        {
          title: 'Contenu & Outils',
          items: [
            {
              id: 'admin_rag',
              label: 'Base de Connaissances',
              icon: BookOpen,
              counter: pendingReviewsCount > 0 ? pendingReviewsCount : null,
              counterTone: 'gold',
            },
            { id: 'admin_schematics', label: 'Schémas & Hardware EDL', icon: FolderDown },
            { id: 'admin_academy', label: 'Academy & Tutoriels', icon: GraduationCap },
            { id: 'tutorials', label: 'Guide Utilisateur', icon: Compass },
          ],
        },
        {
          title: 'Administration',
          items: [
            { id: 'admin_users', label: 'Utilisateurs & Rôles', icon: Users },
            { id: 'admin_config', label: 'Configuration Passerelles', icon: Sliders },
            { id: 'admin_blueprint', label: 'Dossier Admin : Sécurité & Services', icon: ShieldCheck },
            { id: 'profile', label: 'Mon Profil Admin', icon: User },
          ],
        },
      ];
    }

    if (user.role === 'manager') {
      return [
        {
          title: 'Supervision',
          items: [
            { id: 'home', label: "Page d'Accueil", icon: Home },
            { id: 'manager_overview', label: 'Supervision Opérations', icon: LayoutDashboard },
            { id: 'manager_attributions', label: 'Mes Attributions', icon: ShieldCheck },
            ...(user.permissions?.canViewFinancials !== false
              ? [{ id: 'manager_financials', label: 'Finances (Feexpay & Cryptos)', icon: Coins }]
              : []),
            {
              id: 'manager_orders',
              label: 'Commandes en Cours',
              icon: ClipboardList,
              counter: pendingOrdersCount > 0 ? pendingOrdersCount : null,
              counterTone: 'emerald',
            },
          ],
        },
        {
          title: 'Gestion & Offres',
          items: [
            { id: 'manager_users', label: 'Gestion Utilisateurs', icon: Users },
            { id: 'manager_rentals', label: 'Location de Licences', icon: Timer },
            { id: 'manager_software_licenses', label: 'Licences & Logiciels', icon: KeyRound },
            ...(user.permissions?.canManagePromoCodes !== false
              ? [{ id: 'manager_promos', label: 'Promos, Vouchers & Parrainage', icon: Gift }]
              : []),
          ],
        },
        {
          title: 'Ressources & Compte',
          items: [
            {
              id: 'manager_rag',
              label: 'Base de Connaissances',
              icon: BookOpen,
              counter: pendingReviewsCount > 0 ? pendingReviewsCount : null,
              counterTone: 'gold',
            },
            { id: 'manager_schematics', label: 'Schémas & Outils EDL', icon: FolderDown },
            { id: 'manager_academy', label: 'NextGen Academy', icon: GraduationCap },
            { id: 'tutorials', label: 'Guide Utilisateur', icon: Compass },
            { id: 'profile', label: 'Mon Profil & Coordonnées', icon: User },
          ],
        },
      ];
    }

    if (user.role === 'technician') {
      return [
        {
          title: 'Atelier PRO',
          items: [
            { id: 'home', label: "Page d'Accueil", icon: Home },
            { id: 'tech_overview', label: 'Espace Atelier Pro', icon: LayoutDashboard },
            {
              id: 'tech_orders',
              label: 'Mes Commandes',
              icon: ClipboardList,
              counter: pendingOrdersCount > 0 ? pendingOrdersCount : null,
              counterTone: 'emerald',
            },
            { id: 'tech_wallet', label: 'Portefeuille & Factures', icon: Wallet },
            { id: 'tech_rewards', label: 'Parrainage & Fidélité', icon: Award },
          ],
        },
        {
          title: 'Outils & Licences',
          items: [
            { id: 'tech_imei', label: 'Diagnostiqueur IMEI', icon: Search },
            {
              id: 'tech_services',
              label: 'Services & Licences PRO',
              icon: KeyRound,
              counter: '-15%',
              counterTone: 'emerald',
            },
            { id: 'tech_rentals', label: 'Location de Licences', icon: Timer },
            { id: 'tech_software_licenses', label: 'Licences & Logiciels', icon: KeyRound },
            { id: 'tech_downloads', label: 'Outils & Schémas EDL', icon: FolderDown },
          ],
        },
        {
          title: 'Formation & Compte',
          items: [
            { id: 'academy', label: 'NextGen Academy', icon: GraduationCap },
            { id: 'tech_assistant', label: 'Conseiller Atelier 24/7', icon: Bot },
            { id: 'tutorials', label: 'Guide Atelier PRO', icon: Compass },
            { id: 'profile', label: 'Mon Profil & Coordonnées', icon: User },
          ],
        },
      ];
    }

    // Client
    return [
      {
        title: 'Espace Client',
        items: [
          { id: 'home', label: "Page d'Accueil", icon: Home },
          { id: 'client_home', label: 'Mon Espace Client', icon: Smartphone },
          {
            id: 'client_orders',
            label: 'Mes Commandes',
            icon: ClipboardList,
            counter: pendingOrdersCount > 0 ? pendingOrdersCount : null,
            counterTone: 'emerald',
          },
          { id: 'client_wallet', label: 'Mon Solde & Paiements', icon: Wallet },
          { id: 'client_rewards', label: 'Parrainage & Fidélité', icon: Award },
        ],
      },
      {
        title: 'Services & Outils',
        items: [
          { id: 'client_imei', label: 'Vérifier mon Téléphone', icon: Search },
          { id: 'client_services', label: 'Commander Déblocage', icon: Zap },
          { id: 'client_rentals', label: 'Location de Licences', icon: Timer },
          { id: 'client_software_licenses', label: 'Licences & Logiciels', icon: KeyRound },
        ],
      },
      {
        title: 'Ressources & Compte',
        items: [
          { id: 'academy', label: 'NextGen Academy', icon: GraduationCap },
          { id: 'tutorials', label: 'Guide Particulier', icon: Compass },
          { id: 'client_support', label: 'Aide & Support en Ligne', icon: HelpCircle },
          { id: 'profile', label: 'Mon Profil & Coordonnées', icon: User },
        ],
      },
    ];
  };

  const navGroups = getNavGroups();

  const roleShortLabel = user
    ? {
        admin: 'Super Admin',
        manager: 'Admin Responsable',
        technician: 'Technicien PRO',
        client: 'Client Particulier',
      }[user.role]
    : null;

  return (
    <aside
      className={`bg-[#0D0F13] border-r border-white/[0.08] flex flex-col justify-between transition-all duration-300 z-30 select-none h-full ${
        isCollapsed ? 'w-[72px]' : 'w-full lg:w-[256px]'
      }`}
    >
      {/* Top Brand Header */}
      <div className="px-4 h-16 border-b border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        <div
          onClick={() => {
            onSelectTab('home');
            if (onCloseMobile) onCloseMobile();
          }}
          title="Aller à la Page d'Accueil"
          className="flex items-center gap-2.5 overflow-hidden cursor-pointer group flex-1 min-w-0"
        >
          <img
            src="/logo.png"
            alt="NextGenUnlockGSM Logo"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-white/[0.12] shrink-0"
          />

          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <span className="font-display font-bold text-sm tracking-tight text-[#F4F5F7] truncate block group-hover:text-emerald-300 transition-colors">
                NextGenUnlock<span className="text-emerald-400">GSM</span>
              </span>
              {user && roleShortLabel && (
                <span className="text-[11px] text-[#9CA3AF] truncate block">
                  {roleShortLabel}
                </span>
              )}
            </div>
          )}
        </div>

        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] bg-[#171A21] border border-white/[0.08] transition-colors cursor-pointer shrink-0"
            aria-label="Fermer le menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {onToggleCollapse && !onCloseMobile && (
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-white/[0.05] transition-colors cursor-pointer"
            title={isCollapsed ? 'Développer la barre latérale' : 'Réduire la barre latérale'}
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform duration-200 ${
                isCollapsed ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}
      </div>

      {/* Grouped Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 touch-scroll no-scrollbar">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCollapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                {group.title}
              </div>
            )}

            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    if (onCloseMobile) onCloseMobile();
                  }}
                  title={isCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] transition-colors group cursor-pointer ${
                    isActive
                      ? 'bg-white/[0.07] text-[#F4F5F7] font-medium'
                      : 'text-[#9CA3AF] hover:text-[#F4F5F7] hover:bg-white/[0.03] font-normal'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-emerald-400'
                        : 'text-[#6B7280] group-hover:text-[#D1D5DB]'
                    }`}
                  />

                  {!isCollapsed && (
                    <>
                      <span className="flex-1 text-left leading-snug truncate">
                        {item.label}
                      </span>
                      {item.counter !== null && item.counter !== undefined && (
                        <span
                          className={`text-[11px] font-mono-tabular font-semibold shrink-0 ${
                            item.counterTone === 'rose'
                              ? 'text-rose-400'
                              : item.counterTone === 'gold'
                              ? 'text-[#E5B869]'
                              : 'text-emerald-400'
                          }`}
                        >
                          {item.counter}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Footer Actions (No duplicated Wallet Card) */}
      <div className="p-3 border-t border-white/[0.08] space-y-2 pb-6 pb-safe shrink-0">
        {user?.role === 'admin' && onOpenSupabaseModal && !isCollapsed && (
          <button
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenSupabaseModal();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#111318] hover:bg-[#171A21] border border-white/[0.08] text-[#D1D5DB] hover:text-emerald-400 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs font-mono-tabular font-medium">Supabase Postgres</span>
            </div>
            <span className="text-[11px] text-[#6B7280]">Admin</span>
          </button>
        )}

        {!user ? (
          !isCollapsed && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] text-[#9CA3AF] text-center">{t('header.connectTitle')}</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => {
                    if (onCloseMobile) onCloseMobile();
                    onOpenAuth && onOpenAuth('login');
                  }}
                  className="py-2 px-2 bg-[#171A21] hover:bg-white/[0.08] text-[#E5E7EB] border border-white/[0.08] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('header.login')}</span>
                </button>
                <button
                  onClick={() => {
                    if (onCloseMobile) onCloseMobile();
                    onOpenAuth && onOpenAuth('register');
                  }}
                  className="py-2 px-2 bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 stroke-[2.25]" />
                  <span>{t('header.register')}</span>
                </button>
              </div>
            </div>
          )
        ) : (
          !isCollapsed &&
          onLogout && (
            <button
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                onLogout();
              }}
              className="w-full py-2 px-3 hover:bg-rose-500/10 text-[#9CA3AF] hover:text-rose-400 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
