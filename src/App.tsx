/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  DownloadCloud, 
  X,
  LogIn,
  UserPlus,
  ShieldCheck,
  Zap,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  User
} from 'lucide-react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { AdminDashboard } from './components/AdminDashboard';
import { ManagerDashboard } from './components/ManagerDashboard';
import { TechnicianDashboard } from './components/TechnicianDashboard';
import { ClientDashboard } from './components/ClientDashboard';
import { HomePage } from './components/HomePage';
import { ProfilePage } from './components/ProfilePage';
import { LogoutModal } from './components/LogoutModal';
import { ChatBot } from './components/ChatBot';
import { OrderModal } from './components/OrderModal';
import { FeexpayCustomModal } from './components/FeexpayCustomModal';
import { SupabaseSyncModal } from './components/SupabaseSyncModal';
import { AuthPage } from './components/AuthPage';
import { SchematicsLibrary } from './components/SchematicsLibrary';
import { AcademyView } from './components/AcademyView';
import { SoftwareLicensesView } from './components/SoftwareLicensesView';
import { LicenseRentalHub } from './components/LicenseRentalHub';
import { TutorialsView } from './components/TutorialsView';
import { Footer } from './components/Footer';
import { ProactiveCompass } from './components/ProactiveCompass';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UserProfile, ServiceItem, Order, Transaction, UserRole, ProactiveGuidance } from './types';
import { DEFAULT_ROLE_PERMISSIONS } from './data/mockData';
import { api } from './services/api';
import { trackUserEvent, getReadablePageLabel, resetVisitorSessionOnLogout } from './services/tracker';
import { useTranslation } from './i18n/LanguageContext';
import { activateGhostTranslation } from './i18n/ghostEngine';

export default function App() {
  const { language } = useTranslation();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [currency, setCurrency] = useState<'XOF' | 'USD'>('XOF');
  const [activeTab, setActiveTab] = useState<string>('home');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Authentication UI State
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'admin'>('login');
  const [authRoleSelection, setAuthRoleSelection] = useState<'technician' | 'client'>('technician');
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState<boolean>(false);

  // Modern Floating Notification Toast
  const [toastNotification, setToastNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  // Sidebar state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Modals state
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [orderImeiPreFill, setOrderImeiPreFill] = useState<string>('');
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState<boolean>(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState<boolean>(false);
  const [aiChatInitialPrompt, setAiChatInitialPrompt] = useState<string | undefined>(undefined);

  // PWA Install prompt support
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState<boolean>(false);

  // Admin Live Alerts & User Proactive Orientation Guidance
  const [unreadAdminAlerts, setUnreadAdminAlerts] = useState<number>(0);
  const [proactiveGuidance, setProactiveGuidance] = useState<ProactiveGuidance | null>(null);
  const [dismissedGuidanceIds, setDismissedGuidanceIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    activateGhostTranslation(language);
  }, [activeTab, language]);

  // Real-time behavioral tracking on navigation (collects journeys & anticipates user needs)
  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'manager') {
      setProactiveGuidance(null);
      return;
    }
    let active = true;
    const label = getReadablePageLabel(activeTab);
    trackUserEvent('PAGE_VIEW', {
      page: activeTab,
      pageLabel: label,
      actionLabel: `Consultation : ${label}`,
    }).then((guidance) => {
      if (!active) return;
      if (guidance && !dismissedGuidanceIds.has(guidance.id)) {
        setProactiveGuidance(guidance);
      } else if (!guidance) {
        setProactiveGuidance(null);
      }
    });
    return () => {
      active = false;
    };
  }, [activeTab, user?.id, user?.role]);

  useEffect(() => {
    if (toastNotification) {
      const timer = setTimeout(() => {
        setToastNotification(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toastNotification]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBanner(false);
    }
    setDeferredPrompt(null);
  };

  // Initial data & auth session check
  const loadAppData = async () => {
    try {
      setLoading(true);
      const [currentUserData, servicesData, ordersData, transactionsData] = await Promise.all([
        api.getMe().catch(() => null),
        api.getServices().catch(() => []),
        api.getOrders().catch(() => []),
        api.getTransactions().catch(() => []),
      ]);

      if (currentUserData) {
        setUser(currentUserData);
        // Default tab based on role
        if (currentUserData.role === 'admin') {
          setActiveTab('admin_overview');
        } else if (currentUserData.role === 'manager') {
          setActiveTab('manager_overview');
        } else if (currentUserData.role === 'technician') {
          setActiveTab('tech_overview');
        } else {
          setActiveTab('home');
        }
      } else {
        setUser(null);
        setActiveTab('home');
      }

      setServices(servicesData);
      setOrders(ordersData);
      setTransactions(transactionsData);
    } catch (e) {
      console.error('Erreur chargement données:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get('ref');
      if (refParam && refParam.trim().length >= 3) {
        const cleanRef = refParam.trim().toUpperCase();
        localStorage.setItem('nextgen_ref_code', cleanRef);
        setToastNotification({
          message: `Code parrain ${cleanRef} détecté ! Remise de bienvenue activée à l'inscription.`,
          type: 'success',
        });
      }
    } catch {
      // ignore URL parsing errors
    }
    loadAppData();
  }, []);

  const handleOpenAuth = (mode: 'login' | 'register' | 'admin' = 'login') => {
    setAuthInitialMode(mode);
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setIsAuthOpen(false);
    setToastNotification({
      message: `Connexion réussie ! Bienvenue, ${authenticatedUser.name}.`,
      type: 'success'
    });

    // Route to appropriate view
    if (authenticatedUser.role === 'admin') {
      setActiveTab('admin_overview');
    } else if (authenticatedUser.role === 'manager') {
      setActiveTab('manager_overview');
    } else if (authenticatedUser.role === 'technician') {
      setActiveTab('tech_overview');
    } else {
      setActiveTab('home');
    }

    // Refresh orders and transactions for this user
    api.getOrders().then(setOrders).catch(() => {});
    api.getTransactions().then(setTransactions).catch(() => {});
  };

  const handleRequestLogout = () => {
    setIsLogoutConfirmOpen(true);
  };

  const handleConfirmLogout = async () => {
    try {
      await api.logout();
    } catch (e) {
      console.error(e);
    }
    resetVisitorSessionOnLogout();
    setProactiveGuidance(null);
    setUser(null);
    setActiveTab('home');
    setIsLogoutConfirmOpen(false);
    setToastNotification({
      message: 'Déconnexion effectuée avec succès. À bientôt !',
      type: 'info'
    });
  };

  const handleSwitchRole = async (role: UserRole) => {
    try {
      const updated = await api.switchRole(role);
      setUser(updated);

      if (role === 'admin') {
        setActiveTab('admin_overview');
      } else if (role === 'manager') {
        setActiveTab('manager_overview');
      } else if (role === 'technician') {
        setActiveTab('tech_overview');
      } else {
        setActiveTab('home');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectTab = (tab: string) => {
    if (tab === 'supabase_sync') {
      if (user?.role === 'admin') {
        setIsSupabaseModalOpen(true);
      }
      return;
    }
    setActiveTab(tab);
    setIsMobileSidebarOpen(false); // Close mobile drawer when selecting a tab
  };

  const handleOpenOrderModal = (service: ServiceItem, imei: string = '') => {
    if (!user) {
      handleOpenAuth('login');
      return;
    }
    setSelectedService(service);
    setOrderImeiPreFill(imei);
    setIsOrderModalOpen(true);
  };

  const handleOrderSuccess = (newOrder: Order, newBalance?: number) => {
    setOrders((prev) => [newOrder, ...prev]);
    if (typeof newBalance === 'number' && user) {
      setUser((prev) => prev ? ({ ...prev, wallet_balance: newBalance }) : null);
    }
    api.getMe().then((fresh) => {
      if (fresh) setUser(fresh);
    }).catch(() => {});
    // Navigate to appropriate orders tab
    if (user?.role === 'admin') {
      setActiveTab('admin_orders');
    } else if (user?.role === 'technician') {
      setActiveTab('tech_orders');
    } else {
      setActiveTab('client_orders');
    }
  };

  const handleWalletRechargeSuccess = (newBalance: number) => {
    if (user) {
      setUser((prev) => prev ? ({ ...prev, wallet_balance: newBalance }) : null);
    }
    api.getTransactions().then(setTransactions);
  };

  const processingOrdersCount = orders.filter(o => o.status === 'PROCESSING' || o.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Modern Floating Notification Toast */}
      {toastNotification && (
        <div className="fixed top-5 right-5 z-50 animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-none">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900/95 border border-emerald-500/40 text-slate-100 shadow-2xl shadow-emerald-950/40 backdrop-blur-xl">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            </div>
            <p className="text-xs font-bold text-slate-200">{toastNotification.message}</p>
          </div>
        </div>
      )}

      {/* 1. Desktop Left Sidebar (Fixed) */}
      <div className="hidden lg:flex shrink-0 h-screen sticky top-0">
        <Sidebar
          user={user}
          currentTab={activeTab}
          onSelectTab={handleSelectTab}
          currency={currency}
          onOpenWalletModal={() => {
            if (!user) {
              handleOpenAuth('login');
            } else {
              setIsWalletModalOpen(true);
            }
          }}
          onSwitchRole={handleSwitchRole}
          onLogout={handleRequestLogout}
          onOpenAuth={handleOpenAuth}
          pendingOrdersCount={processingOrdersCount}
          liveAlertsCount={unreadAdminAlerts}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenSupabaseModal={user?.role === 'admin' ? () => setIsSupabaseModalOpen(true) : undefined}
        />
      </div>

      {/* 2. Mobile Sidebar Drawer Overlay */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden animate-in fade-in duration-200">
          <div 
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-[88vw] max-w-sm h-full shadow-2xl z-10 flex flex-col bg-slate-950 animate-in slide-in-from-left duration-250">
            <Sidebar
              user={user}
              currentTab={activeTab}
              onSelectTab={handleSelectTab}
              currency={currency}
              onOpenWalletModal={() => {
                setIsMobileSidebarOpen(false);
                if (!user) {
                  handleOpenAuth('login');
                } else {
                  setIsWalletModalOpen(true);
                }
              }}
              onSwitchRole={handleSwitchRole}
              onLogout={() => {
                setIsMobileSidebarOpen(false);
                handleRequestLogout();
              }}
              onOpenAuth={(mode) => {
                setIsMobileSidebarOpen(false);
                handleOpenAuth(mode);
              }}
              pendingOrdersCount={processingOrdersCount}
              liveAlertsCount={unreadAdminAlerts}
              isCollapsed={false}
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              onOpenSupabaseModal={user?.role === 'admin' ? () => {
                setIsMobileSidebarOpen(false);
                setIsSupabaseModalOpen(true);
              } : undefined}
            />
          </div>
        </div>
      )}

      {/* 3. Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Header */}
        <Header
          user={user}
          currency={currency}
          onToggleCurrency={() => setCurrency(prev => prev === 'XOF' ? 'USD' : 'XOF')}
          onOpenWalletModal={() => {
            if (!user) {
              handleOpenAuth('login');
            } else {
              setIsWalletModalOpen(true);
            }
          }}
          onLogout={handleRequestLogout}
          onOpenAuth={handleOpenAuth}
          activeTab={activeTab}
          setActiveTab={handleSelectTab}
          orderCount={processingOrdersCount}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenSupabaseModal={user?.role === 'admin' ? () => setIsSupabaseModalOpen(true) : undefined}
        />

        {/* PWA Install Banner */}
        {showInstallBanner && (
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border-b border-emerald-500/30 px-4 py-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-emerald-300">
              <DownloadCloud className="w-4 h-4 text-emerald-400" />
              <span>Installez l'application NextGenUnlockGSM sur votre smartphone pour un accès instantané.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleInstallPWA}
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm"
              >
                Installer
              </button>
              <button
                onClick={() => setShowInstallBanner(false)}
                className="text-slate-400 hover:text-slate-200 px-1"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Guest Banner if not logged in */}
        {!user && !isAuthOpen && (
          <div className="bg-slate-900/90 border-b border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <p className="text-xs text-slate-300">
                Vous naviguez sur la plateforme officielle. <strong className="text-slate-100">Connectez-vous</strong> pour commander des déblocages et gérer vos crédits.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleOpenAuth('login')}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors border border-slate-700"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>Se connecter</span>
              </button>
              <button
                onClick={() => handleOpenAuth('register')}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all"
              >
                <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Créer un compte</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Dashboard Views Router */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <ErrorBoundary>
            {/* Universal Home Landing View */}
          {activeTab === 'home' && (
            <HomePage
              services={services}
              currency={currency}
              currentUser={user}
              onNavigateTab={handleSelectTab}
              onOpenOrderModal={handleOpenOrderModal}
              onOpenAuth={handleOpenAuth}
            />
          )}

          {/* NextGen Academy View (Shared across roles / guests) */}
          {(activeTab === 'academy' || activeTab === 'manager_academy' || activeTab === 'tech_academy') && (
            <AcademyView
              currentUser={user || {
                id: 'guest_user',
                email: 'invite@nextgen.com',
                name: 'Invité NextGen',
                phone: '+229 00 00 00 00',
                role: 'client',
                wallet_balance: 0,
                status: 'ACTIVE',
                created_at: new Date().toISOString(),
                permissions: DEFAULT_ROLE_PERMISSIONS.client,
              }}
              onUpdateProfile={loadAppData}
              onOpenDepositModal={() => setIsWalletModalOpen(true)}
            />
          )}

          {/* Software & Operating System Licenses Hub (Universal across roles & guests) */}
          {(activeTab === 'software_licenses' || activeTab === 'client_software_licenses' || activeTab === 'tech_software_licenses' || activeTab === 'manager_software_licenses') && (
            <SoftwareLicensesView
              currentUser={user}
              currency={currency}
              onOpenAuth={(mode) => { setAuthInitialMode(mode || 'login'); setIsAuthOpen(true); }}
              onOpenWalletModal={() => setIsWalletModalOpen(true)}
              onNavigateTab={handleSelectTab}
            />
          )}

          {/* License & Server Rental Hub (10m, 20m, 30m, 1h - 7j) */}
          {(activeTab === 'rentals' || activeTab === 'client_rentals' || activeTab === 'tech_rentals' || activeTab === 'manager_rentals') && (
            <LicenseRentalHub
              currentUser={user}
              currency={currency}
              onOpenAuth={(mode) => { setAuthInitialMode(mode || 'login'); setIsAuthOpen(true); }}
              onOpenWalletModal={() => {
                if (!user) {
                  handleOpenAuth('login');
                } else {
                  setIsWalletModalOpen(true);
                }
              }}
              onUserUpdated={(updated) => setUser(updated)}
              onAddNotification={(notif) => setToastNotification({ message: `${notif.title} : ${notif.message}`, type: notif.type === 'error' || notif.type === 'warning' ? 'info' : 'success' })}
              onNavigateTab={handleSelectTab}
            />
          )}

          {/* Interactive Tutorials & Step-by-Step Visual Guides (Particulier & Technicien PRO) */}
          {(activeTab === 'tutorials' || activeTab === 'client_tutorials' || activeTab === 'tech_tutorials') && (
            <TutorialsView
              currentUser={user}
              onNavigateTab={handleSelectTab}
              onOpenWalletModal={() => {
                if (!user) {
                  handleOpenAuth('login');
                } else {
                  setIsWalletModalOpen(true);
                }
              }}
              onOpenAuth={handleOpenAuth}
            />
          )}

          {/* User Profile & Coordinates View */}
          {activeTab === 'profile' && user && (
            <ProfilePage
              user={user}
              currency={currency}
              onUpdateUser={(updated) => setUser(updated)}
              onNavigateTab={handleSelectTab}
              onOpenWalletModal={() => setIsWalletModalOpen(true)}
              onShowToast={(msg, type) => setToastNotification({ message: msg, type: type || 'success' })}
            />
          )}

          {/* Profile fallback if user is not logged in */}
          {activeTab === 'profile' && !user && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-5 max-w-md mx-auto my-12 shadow-2xl">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
                <User className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-slate-100">Accès au Profil</h2>
                <p className="text-xs text-slate-400">Veuillez vous connecter pour consulter vos coordonnées, privilèges et historique de déblocage.</p>
              </div>
              <button
                onClick={() => handleOpenAuth('login')}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/25 transition-all"
              >
                Se Connecter
              </button>
            </div>
          )}

          {/* If user is logged in as ADMIN */}
          {activeTab !== 'home' && activeTab !== 'profile' && activeTab !== 'tutorials' && activeTab !== 'academy' && activeTab !== 'software_licenses' && activeTab !== 'rentals' && user?.role === 'admin' && (
            <AdminDashboard
              currentSubTab={activeTab}
              onNavigateSubTab={handleSelectTab}
              currency={currency}
              currentUser={user}
              onAlertsCountChange={setUnreadAdminAlerts}
              onCurrentUserDeleted={() => {
                resetVisitorSessionOnLogout();
                setUser(null);
                setActiveTab('home');
                setToastNotification({
                  message: 'Les comptes test ont été supprimés. Connectez-vous avec votre compte administrateur permanent.',
                  type: 'info',
                });
              }}
            />
          )}

          {/* If user is logged in as MANAGER (ADMIN RESPONSABLE) */}
          {activeTab !== 'home' && activeTab !== 'profile' && activeTab !== 'tutorials' && activeTab !== 'academy' && activeTab !== 'manager_academy' && activeTab !== 'software_licenses' && activeTab !== 'manager_software_licenses' && activeTab !== 'rentals' && activeTab !== 'manager_rentals' && user?.role === 'manager' && (
            <ManagerDashboard
              currentSubTab={activeTab}
              onNavigateSubTab={handleSelectTab}
              currency={currency}
              currentUser={user}
            />
          )}

          {/* If user is logged in as TECHNICIAN */}
          {activeTab !== 'home' && activeTab !== 'profile' && activeTab !== 'tutorials' && activeTab !== 'tech_tutorials' && activeTab !== 'academy' && activeTab !== 'tech_academy' && activeTab !== 'software_licenses' && activeTab !== 'tech_software_licenses' && activeTab !== 'rentals' && activeTab !== 'tech_rentals' && user?.role === 'technician' && (
            <>
              {activeTab === 'tech_assistant' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                    <span className="text-xs font-bold text-emerald-400">Assistant IA Dédié aux Techniciens d'Atelier</span>
                    <button
                      onClick={() => setActiveTab('tech_overview')}
                      className="text-xs text-slate-400 hover:text-slate-200 underline font-semibold"
                    >
                      ← Retour à l'Atelier
                    </button>
                  </div>
                  <ChatBot 
                    user={user} 
                    orderCount={orders.length} 
                    onOpenAuth={() => { setAuthInitialMode('login'); setIsAuthOpen(true); }}
                    currentPage="Atelier Technicien - Assistant GSM"
                    lastAction={orders.length > 0 ? `Dernière commande : ${orders[0].service_name}` : 'Atelier Technicien'}
                  />
                </div>
              ) : (
                <TechnicianDashboard
                  currentSubTab={activeTab}
                  onNavigateSubTab={handleSelectTab}
                  currency={currency}
                  currentUser={user}
                  onOpenOrderModal={handleOpenOrderModal}
                  onOpenWalletModal={() => setIsWalletModalOpen(true)}
                  onOpenChat={() => {
                    setAiChatInitialPrompt(undefined);
                    setActiveTab('tech_assistant');
                  }}
                  onBalanceUpdated={handleWalletRechargeSuccess}
                  onUserUpdated={(patch) => setUser((prev) => prev ? { ...prev, ...patch } : null)}
                />
              )}
            </>
          )}

          {/* If user is CLIENT or GUEST */}
          {activeTab !== 'home' && activeTab !== 'profile' && activeTab !== 'tutorials' && activeTab !== 'client_tutorials' && activeTab !== 'academy' && activeTab !== 'software_licenses' && activeTab !== 'client_software_licenses' && activeTab !== 'rentals' && activeTab !== 'client_rentals' && (!user || user.role === 'client') && (
            <>
              {activeTab === 'client_support' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      Assistance & Support Client 24/7
                    </span>
                    <button
                      onClick={() => setActiveTab('home')}
                      className="text-xs text-slate-400 hover:text-slate-200 underline font-semibold"
                    >
                      ← Retour à l'Accueil
                    </button>
                  </div>
                  <ChatBot 
                    user={user} 
                    orderCount={orders.length}
                    initialPrompt={aiChatInitialPrompt}
                    onOpenAuth={() => { setAuthInitialMode('login'); setIsAuthOpen(true); }}
                    currentPage={activeTab === 'client_support' ? 'Assistance Clientèle 24/7' : activeTab}
                    lastAction={orders.length > 0 ? `Dernière commande : ${orders[0].service_name}` : 'Navigation catalogue'}
                  />
                </div>
              ) : activeTab === 'client_schematics' ? (
                <div className="space-y-4">
                  <SchematicsLibrary
                    onOpenAiAssistant={(prompt) => {
                      setAiChatInitialPrompt(prompt);
                      setActiveTab('client_support');
                    }}
                    isAdmin={false}
                  />
                </div>
              ) : (
                <ClientDashboard
                  currentSubTab={activeTab}
                  onNavigateSubTab={handleSelectTab}
                  currency={currency}
                  currentUser={user}
                  onOpenOrderModal={handleOpenOrderModal}
                  onOpenWalletModal={() => {
                    if (!user) {
                      handleOpenAuth('login');
                    } else {
                      setIsWalletModalOpen(true);
                    }
                  }}
                  onOpenChat={() => {
                    setAiChatInitialPrompt(undefined);
                    setActiveTab('client_support');
                  }}
                  onOpenAuth={handleOpenAuth}
                  onBalanceUpdated={handleWalletRechargeSuccess}
                  onUserUpdated={(patch) => setUser((prev) => prev ? { ...prev, ...patch } : null)}
                />
              )}
            </>
          )}
          </ErrorBoundary>
        </main>
        <Footer />
      </div>

      {/* Modern Role-Based Authentication Modal / Page */}
      {isAuthOpen && (
        <AuthPage
          onAuthSuccess={handleAuthSuccess}
          onClose={() => setIsAuthOpen(false)}
          initialMode={authInitialMode}
        />
      )}

      {/* Modern Logout Confirmation Modal */}
      <LogoutModal
        isOpen={isLogoutConfirmOpen}
        user={user}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
      />

      {/* Order Confirmation Modal */}
      {isOrderModalOpen && selectedService && (
        <OrderModal
          service={selectedService}
          initialImei={orderImeiPreFill}
          user={user}
          currency={currency}
          onClose={() => setIsOrderModalOpen(false)}
          onOrderSuccess={handleOrderSuccess}
          onOpenRechargeModal={() => setIsWalletModalOpen(true)}
          onOpenAuth={handleOpenAuth}
        />
      )}

      {/* Feexpay Custom Payment & Wallet Recharge Modal */}
      {isWalletModalOpen && user && (
        <FeexpayCustomModal
          user={user}
          onClose={() => setIsWalletModalOpen(false)}
          onSuccess={handleWalletRechargeSuccess}
        />
      )}

      {/* Supabase PostgreSQL Synchronization Center Modal (Strictly Super Admin) */}
      {isSupabaseModalOpen && user?.role === 'admin' && (
        <SupabaseSyncModal
          isOpen={isSupabaseModalOpen}
          onClose={() => setIsSupabaseModalOpen(false)}
          onSyncSuccess={loadAppData}
        />
      )}

      {/* Proactive Behavioral Orientation Compass (Clients, Technicians & Guests) */}
      {proactiveGuidance &&
        (!user || (user.role !== 'admin' && user.role !== 'manager')) &&
        activeTab !== 'client_support' &&
        activeTab !== 'tech_assistant' && (
          <ProactiveCompass
            guidance={proactiveGuidance}
            onDismiss={() => {
              setDismissedGuidanceIds((prev) => new Set(prev).add(proactiveGuidance.id));
              setProactiveGuidance(null);
            }}
            onNavigateTab={handleSelectTab}
            onOpenChatWithPrompt={(prompt) => {
              setAiChatInitialPrompt(prompt);
              handleSelectTab(user?.role === 'technician' ? 'tech_assistant' : 'client_support');
            }}
            onOpenWallet={() => {
              if (!user) {
                handleOpenAuth('login');
              } else {
                setIsWalletModalOpen(true);
              }
            }}
          />
        )}
    </div>
  );
}

