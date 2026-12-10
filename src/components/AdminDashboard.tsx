import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  ClipboardList, 
  Wrench, 
  Bot, 
  Sliders, 
  ShieldCheck, 
  TrendingUp, 
  DollarSign, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  Search, 
  Filter, 
  UserCheck, 
  User, 
  Plus, 
  Edit3, 
  Wallet, 
  Save, 
  Check, 
  Key, 
  Cpu, 
  Radio, 
  Sparkles,
  ExternalLink,
  ChevronRight,
  AlertTriangle,
  FileText,
  BookOpen,
  Coins,
  QrCode,
  Gift,
  GraduationCap,
  KeyRound,
  MessageSquare,
  Trash2,
  RotateCw
} from 'lucide-react';
import { AdminAcademyManager } from './AdminAcademyManager';
import { 
  UserProfile, 
  UserRole, 
  UserPermissions, 
  Order, 
  Transaction,
  ServiceItem, 
  PlatformSettings,
  WholesaleProvider
} from '../types';
import { INITIAL_SETTINGS } from '../data/mockData';
import { api, AdminKPIs } from '../services/api';
import { UserPermissionsModal } from './UserPermissionsModal';
import { UserBalanceModal } from './UserBalanceModal';
import { CreateUserModal } from './CreateUserModal';
import { AdminKnowledgePanel } from './AdminKnowledgePanel';
import { SchematicsLibrary } from './SchematicsLibrary';
import { WholesaleProviderModal } from './WholesaleProviderModal';
import { AdminNotificationToast, AdminNotification } from './AdminNotificationToast';
import { ScrollableTabsRow } from './ScrollableTabsRow';
import { AdminTransactionsView } from './AdminTransactionsView';
import { AdminOrdersAnalytics } from './AdminOrdersAnalytics';
import { AdminPromoManager } from './AdminPromoManager';
import { AdminSoftwareLicenseManager } from './AdminSoftwareLicenseManager';
import { AdminLiveChatMonitor } from './AdminLiveChatMonitor';
import { AdminRentalControlCenter } from './AdminRentalControlCenter';
import { AdminSystemBlueprintView } from './AdminSystemBlueprintView';
import { FolderDown, Timer } from 'lucide-react';

interface AdminDashboardProps {
  currentSubTab: string;
  onNavigateSubTab: (tab: string) => void;
  currency: 'XOF' | 'USD';
  currentUser: UserProfile;
  onAlertsCountChange?: (count: number) => void;
  onCurrentUserDeleted?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentSubTab,
  onNavigateSubTab,
  currency,
  currentUser,
  onAlertsCountChange,
  onCurrentUserDeleted,
}) => {
  const [kpis, setKpis] = useState<AdminKPIs | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // User management state
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'admin' | 'technician' | 'client'>('ALL');
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState<UserProfile | null>(null);
  const [selectedUserForBalance, setSelectedUserForBalance] = useState<UserProfile | null>(null);
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<'ALL_TEST' | UserProfile | null>(null);
  const [deletingTestAccounts, setDeletingTestAccounts] = useState(false);

  // Orders management state
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'PROCESSING' | 'COMPLETED' | 'REJECTED'>('ALL');
  const [orderActionLoading, setOrderActionLoading] = useState<string | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<PlatformSettings>(INITIAL_SETTINGS);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [providerTesting, setProviderTesting] = useState(false);
  const [providerTestResult, setProviderTestResult] = useState<{ success?: boolean; message?: string; balance_usd?: number; synced_services_count?: number } | null>(null);

  // Manual NCK Injection state
  const [customNckModalOrder, setCustomNckModalOrder] = useState<Order | null>(null);
  const [customNckCode, setCustomNckCode] = useState<string>('');
  const [customNckInstructions, setCustomNckInstructions] = useState<string>('');

  // Wholesale provider edit state
  const [selectedProviderForEdit, setSelectedProviderForEdit] = useState<WholesaleProvider | null>(null);
  const [isNewProviderMode, setIsNewProviderMode] = useState(false);
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);

  // Modern Admin Notifications System + Live Unknown Question / Hostility Alert Polling
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadLiveAlerts, setUnreadLiveAlerts] = useState<number>(0);
  const seenAlertIdsRef = React.useRef<Set<string>>(new Set());
  const alertsInitializedRef = React.useRef<boolean>(false);

  const addNotification = (notif: Omit<AdminNotification, 'id' | 'timestamp'>) => {
    const newNotif: AdminNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 3)]);
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  useEffect(() => {
    let active = true;
    const pollAdminAlerts = async () => {
      try {
        const res = await api.getAdminAlerts();
        if (!active) return;
        setUnreadLiveAlerts(res.unreadCount || 0);
        if (onAlertsCountChange) onAlertsCountChange(res.unreadCount || 0);

        if (!alertsInitializedRef.current) {
          res.alerts.forEach((a) => seenAlertIdsRef.current.add(a.id));
          alertsInitializedRef.current = true;
          return;
        }

        const freshUnread = res.alerts.filter(
          (a) => !a.read && !seenAlertIdsRef.current.has(a.id)
        );
        for (const alt of freshUnread.slice(0, 2)) {
          seenAlertIdsRef.current.add(alt.id);
          addNotification({
            type: alt.type === 'HOSTILITY_DEESCALATION' ? 'error' : 'warning',
            title: alt.title,
            message: alt.message,
            badge: alt.type === 'UNKNOWN_QUESTION' ? 'QUESTION INCONNUE' : 'ALERTE CHAT LIVE',
            iconType: 'security',
            duration: 7500,
          });
        }
        res.alerts.forEach((a) => seenAlertIdsRef.current.add(a.id));
      } catch {
        // silent poll
      }
    };

    pollAdminAlerts();
    const timer = setInterval(pollAdminAlerts, 6000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [onAlertsCountChange]);

  const handleProviderSaved = (savedProvider: WholesaleProvider, isNew?: boolean) => {
    setSettingsForm(prev => {
      let providers = prev.wholesaleProviders || [];
      if (isNew) {
        providers = [...providers, savedProvider];
      } else {
        providers = providers.map(p => p.id === savedProvider.id ? savedProvider : p);
      }
      const totalBal = providers.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
      return {
        ...prev,
        wholesaleProviders: providers,
        dhruBalanceUsd: totalBal,
      };
    });
    addNotification({
      type: 'success',
      title: isNew ? 'Nouveau Fournisseur Enregistré' : 'Configuration API Enregistrée',
      message: `Passerelle grossiste « ${savedProvider.name} » (${savedProvider.specialtyLabel || 'API GSM'}) configurée et synchronisée avec succès.`,
      badge: 'API GROSSISTE',
      iconType: 'api',
    });
  };

  const handleProviderDeleted = (providerId: string) => {
    const deletedProvider = (settingsForm.wholesaleProviders || []).find(p => p.id === providerId);
    setSettingsForm(prev => {
      const providers = (prev.wholesaleProviders || []).filter(p => p.id !== providerId);
      const totalBal = providers.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
      return {
        ...prev,
        wholesaleProviders: providers,
        dhruBalanceUsd: totalBal,
      };
    });
    addNotification({
      type: 'info',
      title: 'Fournisseur Retiré',
      message: `La passerelle « ${deletedProvider?.name || 'Fournisseur'} » a été supprimée de la configuration.`,
      badge: 'API GROSSISTE',
      iconType: 'api',
    });
  };

  // Service pricing edit state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editPriceXOF, setEditPriceXOF] = useState<number>(0);
  const [editPriceUSD, setEditPriceUSD] = useState<number>(0);
  const [editWholesalePriceXOF, setEditWholesalePriceXOF] = useState<number>(0);
  const [editWholesalePriceUSD, setEditWholesalePriceUSD] = useState<number>(0);

  const loadData = async () => {
    try {
      setLoading(true);
      const [kpiData, usersData, ordersData, servicesData, settingsData, transactionsData] = await Promise.all([
        api.getAdminKPIs(),
        api.getAdminUsers(),
        api.getOrders(),
        api.getServices(),
        api.getPlatformSettings(),
        api.getTransactions().catch(() => []),
      ]);

      setKpis(kpiData);
      setUsers(usersData);
      setOrders(ordersData);
      setServices(servicesData);
      setTransactions(transactionsData);
      if (settingsData) {
        setSettings(settingsData);
        setSettingsForm(prev => ({
          ...prev,
          ...settingsData,
          wholesaleProviders: settingsData.wholesaleProviders && settingsData.wholesaleProviders.length > 0
            ? settingsData.wholesaleProviders
            : prev.wholesaleProviders,
        }));
      }
    } catch (e) {
      console.error('Erreur chargement admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Action: Save Role & Permissions (RBAC)
  const handleSaveRoleAndPermissions = async (userId: string, role: UserRole, permissions: UserPermissions) => {
    try {
      await api.updateUserRole(userId, role);
      await api.updateUserPermissions(userId, permissions);
      const updatedUsers = await api.getAdminUsers();
      setUsers(updatedUsers);
      const targetUser = updatedUsers.find(u => u.id === userId);
      addNotification({
        type: 'success',
        title: 'Permissions & Rôle Enregistrés',
        message: `Rôle (${role.toUpperCase()}) et matrice des droits d'accès mis à jour pour ${targetUser?.name || 'l\'utilisateur'}.`,
        badge: 'SÉCURITÉ RBAC',
        iconType: 'security',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Enregistrement Rôle',
        message: e.message || 'Impossible de mettre à jour le rôle.',
        badge: 'ERREUR',
      });
    }
  };

  // Action: Adjust User Balance
  const handleAdjustBalance = async (userId: string, amount: number, type: 'CREDIT' | 'DEBIT', note?: string) => {
    try {
      await api.adjustUserBalance(userId, { amount, type, note });
      const [updatedUsers, updatedKpis] = await Promise.all([
        api.getAdminUsers(),
        api.getAdminKPIs(),
      ]);
      setUsers(updatedUsers);
      setKpis(updatedKpis);
      const targetUser = updatedUsers.find(u => u.id === userId);
      addNotification({
        type: 'success',
        title: 'Solde Enregistré avec Succès',
        message: `${type === 'CREDIT' ? 'Crédit' : 'Débit'} de ${amount.toLocaleString('fr-FR')} XOF enregistré pour ${targetUser?.name || 'le compte'}. Nouveau solde : ${targetUser?.wallet_balance?.toLocaleString('fr-FR')} XOF.`,
        badge: 'TRÉSORERIE',
        iconType: 'crypto',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Ajustement Solde',
        message: e.message || 'Impossible de modifier le solde.',
        badge: 'ERREUR',
      });
    }
  };

  // Action: Create User
  const handleCreateUser = async (data: any) => {
    try {
      await api.createAdminUser(data);
      const [updatedUsers, updatedKpis] = await Promise.all([
        api.getAdminUsers(),
        api.getAdminKPIs(),
      ]);
      setUsers(updatedUsers);
      setKpis(updatedKpis);
      addNotification({
        type: 'success',
        title: 'Nouvel Utilisateur Enregistré',
        message: `Le compte ${data.name} (${data.role}) a été créé et provisionné en base de données.`,
        badge: 'UTILISATEURS',
        iconType: 'users',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Création Compte',
        message: e.message || 'Impossible de créer l\'utilisateur.',
        badge: 'ERREUR',
      });
    }
  };

  // Action: Toggle User Status
  const handleToggleStatus = async (user: UserProfile) => {
    try {
      const newStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
      await api.updateUserStatus(user.id, newStatus);
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: newStatus } : u));
      addNotification({
        type: newStatus === 'ACTIVE' ? 'success' : 'warning',
        title: 'Statut Compte Modifié',
        message: `Le compte de ${user?.name || 'l\'utilisateur'} est maintenant ${newStatus === 'ACTIVE' ? 'ACTIF et autorisé' : 'SUSPENDU'}.`,
        badge: 'ACCÈS',
        iconType: 'users',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Statut',
        message: e.message || 'Impossible de modifier le statut.',
        badge: 'ERREUR',
      });
    }
  };

  const isTestAccount = (u: { id?: string; email?: string }) => {
    const id = (u.id || '').toLowerCase();
    const email = (u.email || '').toLowerCase();
    return id.startsWith('usr_test_') || id.startsWith('test_') || email.endsWith('@test.local');
  };

  const testAccountsList = users.filter((u) => isTestAccount(u));

  const handleConfirmDeleteAccounts = async () => {
    if (!confirmDeleteTarget) return;
    try {
      setDeletingTestAccounts(true);
      if (confirmDeleteTarget === 'ALL_TEST') {
        const res = await api.deleteAllTestAccounts();
        const [updatedUsers, updatedKpis] = await Promise.all([
          api.getAdminUsers(),
          api.getAdminKPIs(),
        ]);
        setUsers(updatedUsers);
        setKpis(updatedKpis);
        setConfirmDeleteTarget(null);
        addNotification({
          type: 'success',
          title: 'Comptes Test Supprimés',
          message: res.message,
          badge: 'NETTOYAGE PROD',
          iconType: 'users',
        });
        if (res.loggedOutCurrentUser && onCurrentUserDeleted) {
          onCurrentUserDeleted();
        }
      } else {
        const target = confirmDeleteTarget;
        const res = await api.deleteAdminUser(target.id);
        const [updatedUsers, updatedKpis] = await Promise.all([
          api.getAdminUsers(),
          api.getAdminKPIs(),
        ]);
        setUsers(updatedUsers);
        setKpis(updatedKpis);
        setConfirmDeleteTarget(null);
        addNotification({
          type: 'success',
          title: 'Compte Supprimé',
          message: res.message,
          badge: 'UTILISATEURS',
          iconType: 'users',
        });
        if (res.loggedOutCurrentUser && onCurrentUserDeleted) {
          onCurrentUserDeleted();
        }
      }
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Suppression',
        message: e.message || 'Impossible de supprimer le(s) compte(s).',
        badge: 'ERREUR',
      });
    } finally {
      setDeletingTestAccounts(false);
    }
  };

  const handleRestoreTestAccounts = async () => {
    try {
      setDeletingTestAccounts(true);
      const res = await api.restoreTestAccounts();
      const [updatedUsers, updatedKpis] = await Promise.all([
        api.getAdminUsers(),
        api.getAdminKPIs(),
      ]);
      setUsers(updatedUsers);
      setKpis(updatedKpis);
      addNotification({
        type: 'info',
        title: 'Comptes Test Restaurés',
        message: res.message,
        badge: 'MODE TEST',
        iconType: 'users',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Restauration',
        message: e.message || 'Impossible de restaurer les comptes test.',
        badge: 'ERREUR',
      });
    } finally {
      setDeletingTestAccounts(false);
    }
  };

  // Action: Perform Order Action (Complete, Reject, Refund)
  const handleOrderAction = async (orderId: string, action: 'COMPLETE' | 'REJECT' | 'REFUND', notes?: string, custom_result?: any) => {
    try {
      setOrderActionLoading(orderId);
      await api.performOrderAction(orderId, { action, notes, custom_result });
      const [updatedOrders, updatedKpis, updatedUsers] = await Promise.all([
        api.getOrders(),
        api.getAdminKPIs(),
        api.getAdminUsers(),
      ]);
      setOrders(updatedOrders);
      setKpis(updatedKpis);
      setUsers(updatedUsers);
      
      const labelMap: Record<string, string> = {
        COMPLETE: 'Traitée & Délivrée',
        REJECT: 'Rejetée',
        REFUND: 'Remboursée intégralement',
      };
      addNotification({
        type: action === 'COMPLETE' ? 'success' : action === 'REFUND' ? 'warning' : 'info',
        title: `Commande Enregistrée : ${labelMap[action] || action}`,
        message: `Le statut de la commande #${orderId.slice(-6)} a été mis à jour et synchronisé avec le compte client.`,
        badge: 'COMMANDES',
        iconType: 'database',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Commande',
        message: e.message || 'Impossible de traiter la commande.',
        badge: 'ERREUR',
      });
    } finally {
      setOrderActionLoading(null);
    }
  };

  // Action: Update Platform Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.updatePlatformSettings(settingsForm);
      setSettings(res.settings);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
      addNotification({
        type: 'success',
        title: 'Configuration Système Enregistrée',
        message: `Paramètres généraux, passerelle Crypto Trust Wallet (${settingsForm.cryptoBonusPercent ?? 3}% de bonus, ${settingsForm.cryptoExchangeRateUsd ?? 615} XOF/USD), quotas schémathèque et statut serveurs (${settingsForm.serverStatus || 'ONLINE'}) enregistrés et synchronisés.`,
        badge: 'CONFIG SYSTÈME',
        iconType: 'save',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Enregistrement',
        message: e.message || 'Erreur lors de la sauvegarde des paramètres.',
        badge: 'ERREUR',
      });
    }
  };

  // Action: Test Wholesale Provider Connection (Dhru Fusion / Universal GSM API)
  const handleTestProvider = async () => {
    try {
      setProviderTesting(true);
      setProviderTestResult(null);
      const res = await api.testProviderConnection({
        dhruApiUrl: settingsForm.dhruApiUrl,
        dhruUsername: settingsForm.dhruUsername,
        dhruApiKey: settingsForm.dhruApiKey,
      });
      setProviderTestResult(res);
      if (typeof res.balance_usd === 'number') {
        setSettingsForm(prev => ({ ...prev, dhruBalanceUsd: res.balance_usd, providerStatus: 'CONNECTED' }));
        addNotification({
          type: 'success',
          title: 'Test Passerelle API Réussi',
          message: `Connexion active au serveur Dhru Fusion. Solde disponible vérifié : $${res.balance_usd.toFixed(2)} USD.`,
          badge: 'DHRU FUSION',
          iconType: 'server',
        });
      }
    } catch (err: any) {
      setProviderTestResult({ success: false, message: err.message || 'Erreur de connexion au serveur grossiste.' });
      addNotification({
        type: 'error',
        title: 'Échec Connexion Grossiste',
        message: err.message || 'Impossible de joindre le serveur API grossiste.',
        badge: 'ERREUR API',
      });
    } finally {
      setProviderTesting(false);
    }
  };

  // Action: Save Service Pricing
  const handleSaveServicePricing = async (serviceId: string) => {
    try {
      await api.updateServicePricing(serviceId, {
        priceXOF: editPriceXOF,
        priceUSD: editPriceUSD,
        wholesalePriceXOF: editWholesalePriceXOF,
        wholesalePriceUSD: editWholesalePriceUSD,
      });
      setServices(prev => prev.map(s => s.id === serviceId ? { 
        ...s, 
        priceXOF: editPriceXOF, 
        priceUSD: editPriceUSD,
        wholesalePriceXOF: editWholesalePriceXOF,
        wholesalePriceUSD: editWholesalePriceUSD,
      } : s));
      const targetService = services.find(s => s.id === serviceId);
      setEditingServiceId(null);
      addNotification({
        type: 'success',
        title: 'Grille Tarifaire Enregistrée',
        message: `Tarifs enregistrés pour « ${targetService?.name || serviceId} » : Public ${editPriceXOF.toLocaleString('fr-FR')} XOF ($${editPriceUSD}) | Revendeur ${editWholesalePriceXOF.toLocaleString('fr-FR')} XOF ($${editWholesalePriceUSD}).`,
        badge: 'CATALOGUE',
        iconType: 'pricing',
      });
    } catch (e: any) {
      addNotification({
        type: 'error',
        title: 'Erreur Tarification',
        message: e.message || 'Erreur mise à jour tarification',
        badge: 'ERREUR',
      });
    }
  };

  // Filtered users
  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.company && u.company.toLowerCase().includes(userSearch.toLowerCase()));
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  // Filtered orders
  const filteredOrders = orders.filter(o => {
    if (orderStatusFilter === 'ALL') return true;
    return o.status === orderStatusFilter;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200 relative">
      {/* Modern Admin Notifications Overlay */}
      <AdminNotificationToast 
        notifications={notifications} 
        onDismiss={dismissNotification} 
      />

      {/* Top Admin Navigation Tabs with Visible Horizontal Scrollbar & Left/Right Controls */}
      <div className="bg-slate-900/60 p-2 rounded-2xl border border-slate-800">
        <ScrollableTabsRow accentColor="amber" className="whitespace-nowrap">
          <button
            onClick={() => onNavigateSubTab('admin_overview')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_overview'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Vue d'Ensemble</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_live_chats')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_live_chats'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chats Live & Radar</span>
            {unreadLiveAlerts > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-mono tabular-nums">
                {unreadLiveAlerts}
              </span>
            )}
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_users')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_users'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Utilisateurs & Rôles ({users.length})</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_orders')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_orders'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Toutes les Commandes ({orders.length})</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_transactions')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_transactions'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Transactions & Flux ({transactions.length})</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_services')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_services'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Services & Tarifs</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_rentals')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_rentals'
                ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Location & Pool Licences</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_software_licenses')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_software_licenses'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Licences & Logiciels</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_promos')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_promos'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Codes Promo & Vouchers</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_rag')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_rag'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Base de Connaissances & Réponses</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_schematics')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_schematics'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Schémas & Hardware EDL</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_academy')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_academy'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Academy & Tutoriels</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('admin_config')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
              currentSubTab === 'admin_config'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Configuration & Feexpay</span>
          </button>

          {currentUser.role === 'admin' && (
            <button
              onClick={() => onNavigateSubTab('admin_blueprint')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap snap-start ${
                currentSubTab === 'admin_blueprint'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                  : 'text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 border border-rose-500/20'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Dossier Sécurité & Services</span>
            </button>
          )}
        </ScrollableTabsRow>

        <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 shrink-0 self-start md:self-auto whitespace-nowrap">
          <ShieldCheck className="w-4 h-4" />
          <span>Privilège Superviseur Actif</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: OVERVIEW & KPIS */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_overview' && (
        <div className="space-y-6">
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Chiffre d'Affaires</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {(kpis?.totalRevenue || 0).toLocaleString('fr-FR')} XOF
              </p>
              <div className="mt-2 flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{kpis?.totalRevenue ? '+18.4% ce mois' : '0% ce mois'}</span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Dépôts Feexpay</span>
                <Wallet className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {(kpis?.totalDeposits || 0).toLocaleString('fr-FR')} XOF
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                Pool Actif : <strong className="text-slate-200">{(kpis?.totalWalletPool || 0).toLocaleString()} F</strong>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Commandes Traitées</span>
                <Activity className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {kpis?.totalOrders || 0}
              </p>
              <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
                <span className="text-emerald-400 font-bold">{kpis?.completedOrders || 0} validées</span>
                <span>•</span>
                <span className="text-amber-400 font-bold">{kpis?.activeOrders || 0} en cours</span>
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 relative overflow-hidden">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">Taux Automatisation</span>
                <Cpu className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xl sm:text-2xl font-black text-emerald-400 font-['JetBrains_Mono']">
                {kpis?.automationRate ?? 0}%
              </p>
              <div className="mt-2 text-[11px] text-slate-400">
                Serveur 24/7 sans interruption
              </div>
            </div>
          </div>

          {/* Gateways & Servers Status Banner */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>Santé de l'Infrastructure & Passerelles Connectées</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Passerelle Feexpay</span>
                  <span className="text-[11px] text-slate-400">MTN, Moov, Wave, Cartes</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  LIVE 200 OK
                </span>
              </div>

              <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Serveurs GSM 24/7</span>
                  <span className="text-[11px] text-slate-400">Dhru / Chimera / UnlockTool</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  CONNECTÉ
                </span>
              </div>

              <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Moteur de Réponses & Connaissances</span>
                  <span className="text-[11px] text-slate-400">Base Active Synchronisée</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  OPÉRATIONNEL
                </span>
              </div>

              <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-200 block">Vérificateur TAC / GSMA</span>
                  <span className="text-[11px] text-slate-400">Luhn + Analyse TAC</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  ACTIF
                </span>
              </div>
            </div>
          </div>

          {/* Quick Shortcuts to Admin Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div 
              onClick={() => onNavigateSubTab('admin_users')}
              className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 p-4 rounded-2xl cursor-pointer transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-100">Gérer les Rôles & Permissions</h4>
                  <p className="text-[11px] text-slate-400">{users.length} comptes enregistrés</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors" />
            </div>

            <div 
              onClick={() => onNavigateSubTab('admin_orders')}
              className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 p-4 rounded-2xl cursor-pointer transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-100">Superviser les Commandes</h4>
                  <p className="text-[11px] text-slate-400">{orders.filter(o => o.status === 'PROCESSING').length} commandes en cours</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
            </div>

            <div 
              onClick={() => onNavigateSubTab('admin_config')}
              className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-sky-500/40 p-4 rounded-2xl cursor-pointer transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-100">Configuration Passerelles</h4>
                  <p className="text-[11px] text-slate-400">Feexpay Live, Marges & Devise</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 transition-colors" />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: USERS & ROLE ASSIGNMENT & FEATURE ATTRIBUTIONS (RBAC) */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Gestion des Utilisateurs, Rôles & Attributions</span>
              </h3>
              <p className="text-xs text-slate-400">
                Attribuez les rôles (Admin, Technicien PRO, Client) et activez des fonctionnalités spécifiques pour chaque compte.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {testAccountsList.length > 0 ? (
                <button
                  type="button"
                  disabled={deletingTestAccounts}
                  onClick={() => setConfirmDeleteTarget('ALL_TEST')}
                  className="bg-rose-500/15 hover:bg-rose-500 hover:text-white text-rose-300 border border-rose-500/40 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Supprimer les comptes test ({testAccountsList.length})</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={deletingTestAccounts}
                  onClick={handleRestoreTestAccounts}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                  title="Recréer les 4 comptes test (Admin, Responsable, Tech, Client)"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Remettre comptes test</span>
                </button>
              )}

              <button
                onClick={() => setIsCreateUserOpen(true)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Créer un Compte</span>
              </button>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Rechercher par nom, email, société..."
                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 outline-none"
              />
            </div>

            <div className="bg-slate-900 p-1.5 rounded-xl border border-slate-800 w-full sm:w-auto min-w-0">
              <ScrollableTabsRow accentColor="amber">
                {(['ALL', 'admin', 'manager', 'technician', 'client'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRoleFilter(r as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                      roleFilter === r
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    {r === 'ALL' ? 'Tous les Rôles' : r === 'admin' ? 'Super Admins' : r === 'manager' ? '👑 Admin Responsable' : r === 'technician' ? 'Techniciens PRO' : 'Clients'}
                  </button>
                ))}
              </ScrollableTabsRow>
            </div>
          </div>

          {/* Users View: Desktop Table + Mobile Cards */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {/* Mobile Native App Cards (< md) */}
            <div className="block md:hidden divide-y divide-slate-800/80">
              {filteredUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Aucun utilisateur ne correspond à votre recherche.
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const grantedCount = Object.values(u.permissions || {}).filter(Boolean).length;
                  return (
                    <div key={u.id} className="p-4 space-y-3">
                      {/* User Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                            u.role === 'admin'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                              : u.role === 'manager'
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 font-black'
                              : u.role === 'technician'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                              : 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                          }`}>
                            {(u?.name || 'U').charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-100 text-xs truncate">{u?.name || 'Inconnu'}</span>
                              {isTestAccount(u) && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[9px] font-bold">
                                  COMPTE TEST
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 block truncate">{u.email}</span>
                            {u.company && (
                              <span className="text-[10px] text-slate-500 block truncate">{u.company}</span>
                            )}
                          </div>
                        </div>

                        {/* Status Toggle Badge */}
                        <button
                          onClick={() => handleToggleStatus(u)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors shrink-0 ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          }`}
                        >
                          {u.status === 'ACTIVE' ? 'Actif' : 'Suspendu'}
                        </button>
                      </div>

                      {/* Details row: Role, Wallet, Permissions */}
                      <div className="grid grid-cols-2 gap-2 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Rôle</span>
                          <span className="font-bold text-slate-200">
                            {u.role === 'admin' ? '👑 Super Admin' : u.role === 'manager' ? '👑 Admin Resp.' : u.role === 'technician' ? '⚡ Tech PRO' : '👤 Client'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Solde Wallet</span>
                          <span className="font-['JetBrains_Mono'] font-bold text-emerald-400">
                            {u.wallet_balance.toLocaleString('fr-FR')} XOF
                          </span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-slate-800/60 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400">Attributions : {grantedCount} actives</span>
                          <div className="w-28 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div 
                              className="bg-emerald-500 h-full rounded-full"
                              style={{ width: `${Math.min(100, (grantedCount / 24) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setSelectedUserForPermissions(u)}
                          className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Attributions & Rôles</span>
                        </button>

                        <button
                          onClick={() => setSelectedUserForBalance(u)}
                          className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Ajuster Solde</span>
                        </button>

                        {isTestAccount(u) && (
                          <button
                            onClick={() => setConfirmDeleteTarget(u)}
                            className="col-span-2 w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Supprimer ce compte test</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto touch-scroll no-scrollbar">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800 text-[11px]">
                  <tr>
                    <th className="p-3.5">Utilisateur / Atelier</th>
                    <th className="p-3.5">Rôle Actuel</th>
                    <th className="p-3.5">Solde Wallet</th>
                    <th className="p-3.5">Fonctionnalités Accordées</th>
                    <th className="p-3.5">Statut</th>
                    <th className="p-3.5 text-right">Actions Administration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {filteredUsers.map((u) => {
                    const grantedCount = Object.values(u.permissions || {}).filter(Boolean).length;
                    return (
                      <tr key={u.id} className="hover:bg-slate-850/50 transition-colors">
                        <td className="p-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              u.role === 'admin'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                                : u.role === 'manager'
                                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 font-black'
                                : u.role === 'technician'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                            }`}>
                              {(u?.name || 'U').charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-100 block truncate">{u?.name || 'Inconnu'}</span>
                                {isTestAccount(u) && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[9px] font-bold shrink-0">
                                    TEST
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 block truncate">{u.email}</span>
                              {u.company && (
                                <span className="text-[10px] text-slate-500 block truncate">{u.company}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            u.role === 'admin'
                              ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                              : u.role === 'manager'
                              ? 'bg-purple-500/20 border-purple-500/40 text-purple-300 shadow-sm'
                              : u.role === 'technician'
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                          }`}>
                            {u.role === 'admin' ? '👑 Super Admin' : u.role === 'manager' ? '👑 Admin Responsable' : u.role === 'technician' ? '⚡ Technicien PRO' : '👤 Client'}
                          </span>
                        </td>

                        <td className="p-3.5 font-['JetBrains_Mono'] font-bold text-slate-100">
                          {u.wallet_balance.toLocaleString('fr-FR')} XOF
                        </td>

                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden">
                              <div 
                                className="bg-emerald-500 h-full rounded-full transition-all"
                                style={{ width: `${Math.min(100, (grantedCount / 24) * 100)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              {grantedCount} actives
                            </span>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                              u.status === 'ACTIVE'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-400'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-400'
                            }`}
                            title="Cliquer pour changer de statut"
                          >
                            {u.status === 'ACTIVE' ? 'Actif' : 'Suspendu'}
                          </button>
                        </td>

                        <td className="p-3.5 text-right space-x-2">
                          {/* Button: Attributions & Rôles */}
                          <button
                            onClick={() => setSelectedUserForPermissions(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold transition-colors inline-flex items-center gap-1"
                            title="Attribuer rôle et fonctionnalités"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Attributions & Rôles</span>
                          </button>

                          {/* Button: Ajuster Solde */}
                          <button
                            onClick={() => setSelectedUserForBalance(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors inline-flex items-center gap-1"
                            title="Créditer ou débiter le portefeuille"
                          >
                            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Solde</span>
                          </button>

                          {isTestAccount(u) && (
                            <button
                              onClick={() => setConfirmDeleteTarget(u)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors inline-flex items-center gap-1"
                              title="Supprimer ce compte test"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: ALL PLATFORM ORDERS */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_orders' && (
        <div className="space-y-6">
          {/* Modern Orders Statistics & Recharts Visualizations */}
          <AdminOrdersAnalytics orders={orders} currency={currency} />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-amber-400" />
                <span>Supervision & Traitement des Commandes</span>
              </h3>
              <p className="text-xs text-slate-400">
                Visualisez, injectez des codes NCK constructeurs ou effectuez un remboursement instantané en 1-clic.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(['ALL', 'PROCESSING', 'COMPLETED', 'REJECTED'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    orderStatusFilter === st
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st === 'ALL' ? 'Toutes' : st === 'PROCESSING' ? 'En Cours' : st === 'COMPLETED' ? 'Validées' : 'Rejetées'}
                </button>
              ))}
            </div>
          </div>

          {/* Orders View: Desktop Table + Mobile Cards */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {/* Mobile Native App Cards (< md) */}
            <div className="block md:hidden divide-y divide-slate-800/80">
              {filteredOrders.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Aucune commande dans cette sélection.
                </div>
              ) : (
                filteredOrders.map((ord) => (
                  <div key={ord.id} className="p-4 space-y-3">
                    {/* Header: ID + Date + Status */}
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-100 font-['JetBrains_Mono'] text-xs block">{ord.id}</span>
                        <span className="text-[10px] text-slate-400">{new Date(ord.created_at).toLocaleString('fr-FR')}</span>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        ord.status === 'COMPLETED'
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          : ord.status === 'PROCESSING'
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-400 animate-pulse'
                          : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                      }`}>
                        {ord.status === 'COMPLETED' ? '✓ Terminé' : ord.status === 'PROCESSING' ? '⚡ En Cours' : '✗ Rejeté'}
                      </span>
                    </div>

                    {/* Service & IMEI */}
                    <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-200">{ord.service_name}</span>
                        <span className="font-['JetBrains_Mono'] font-bold text-emerald-400">{ord.price_xof.toLocaleString('fr-FR')} XOF</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>Catégorie : {ord.category}</span>
                        <span className="font-mono text-slate-300">IMEI: {ord.imei_or_sn}</span>
                      </div>
                      {(ord.result_data?.code || ord.result_data?.license_key) && (
                        <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-xs">
                          <span className="text-slate-400 text-[10px]">Résultat / Code :</span>
                          <span className="font-mono font-bold text-emerald-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                            {ord.result_data.code || ord.result_data.license_key}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Actions if PROCESSING */}
                    {ord.status === 'PROCESSING' && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <button
                          onClick={() => {
                            setCustomNckModalOrder(ord);
                            setCustomNckCode(`NCK: ${Math.floor(100000000000000 + Math.random() * 900000000000000)} | MCK: ${Math.floor(100000000000000 + Math.random() * 900000000000000)}`);
                            setCustomNckInstructions('Saisissez le code NCK sur l\'appareil avec une carte SIM non autorisée insérée.');
                          }}
                          disabled={orderActionLoading === ord.id}
                          className="py-2 px-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-bold text-center active:scale-95"
                        >
                          Injecter NCK
                        </button>
                        <button
                          onClick={() => handleOrderAction(ord.id, 'COMPLETE')}
                          disabled={orderActionLoading === ord.id}
                          className="py-2 px-1 rounded-xl bg-emerald-500 text-slate-950 font-bold text-[11px] text-center active:scale-95"
                        >
                          Valider
                        </button>
                        <button
                          onClick={() => handleOrderAction(ord.id, 'REFUND')}
                          disabled={orderActionLoading === ord.id}
                          className="py-2 px-1 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-bold text-center active:scale-95"
                        >
                          Rembourser
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto touch-scroll no-scrollbar">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800 text-[11px]">
                  <tr>
                    <th className="p-3.5">ID / Date</th>
                    <th className="p-3.5">Service Demandé</th>
                    <th className="p-3.5">IMEI / Identifiant</th>
                    <th className="p-3.5">Montant</th>
                    <th className="p-3.5">Statut</th>
                    <th className="p-3.5">Résultat / Code</th>
                    <th className="p-3.5 text-right">Actions Manuelles</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-850/50 transition-colors">
                      <td className="p-3.5">
                        <span className="font-bold text-slate-100 font-['JetBrains_Mono'] block">{ord.id}</span>
                        <span className="text-[10px] text-slate-500">{new Date(ord.created_at).toLocaleString('fr-FR')}</span>
                      </td>

                      <td className="p-3.5">
                        <span className="font-bold text-slate-200 block">{ord.service_name}</span>
                        <span className="text-[11px] text-emerald-400 font-semibold">{ord.category}</span>
                      </td>

                      <td className="p-3.5 font-['JetBrains_Mono'] font-bold text-slate-300">
                        {ord.imei_or_sn}
                      </td>

                      <td className="p-3.5 font-['JetBrains_Mono'] font-bold text-slate-100">
                        {ord.price_xof.toLocaleString('fr-FR')} XOF
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          ord.status === 'COMPLETED'
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            : ord.status === 'PROCESSING'
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-400 animate-pulse'
                            : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                        }`}>
                          {ord.status === 'COMPLETED' ? 'Terminé' : ord.status === 'PROCESSING' ? 'En Cours' : 'Rejeté'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {ord.result_data?.code ? (
                          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-['JetBrains_Mono'] text-emerald-400 text-[11px]">
                            {ord.result_data.code}
                          </span>
                        ) : ord.result_data?.license_key ? (
                          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 font-['JetBrains_Mono'] text-teal-400 text-[11px]">
                            {ord.result_data.license_key}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic">En attente serveur</span>
                        )}
                      </td>

                      <td className="p-3.5 text-right space-x-1.5">
                        {ord.status === 'PROCESSING' && (
                          <>
                            <button
                              onClick={() => {
                                setCustomNckModalOrder(ord);
                                setCustomNckCode(`NCK: ${Math.floor(100000000000000 + Math.random() * 900000000000000)} | MCK: ${Math.floor(100000000000000 + Math.random() * 900000000000000)}`);
                                setCustomNckInstructions('Saisissez le code NCK sur l\'appareil avec une carte SIM non autorisée insérée.');
                              }}
                              disabled={orderActionLoading === ord.id}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-bold text-xs inline-flex items-center gap-1 transition-colors"
                              title="Saisir ou générer un code NCK manuel"
                            >
                              <Key className="w-3.5 h-3.5" />
                              <span>Injecter NCK</span>
                            </button>

                            <button
                              onClick={() => handleOrderAction(ord.id, 'COMPLETE')}
                              disabled={orderActionLoading === ord.id}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 transition-transform active:scale-95"
                              title="Forcer la validation immédiate"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Valider</span>
                            </button>

                            <button
                              onClick={() => handleOrderAction(ord.id, 'REFUND')}
                              disabled={orderActionLoading === ord.id}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-bold text-xs inline-flex items-center gap-1 transition-colors"
                              title="Rembourser sur le portefeuille du client"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Rembourser</span>
                            </button>
                          </>
                        )}

                        {ord.status === 'COMPLETED' && (
                          <span className="text-[11px] text-emerald-400 font-semibold">✓ Traitée</span>
                        )}

                        {ord.status === 'REJECTED' && (
                          <span className="text-[11px] text-rose-400 font-semibold">✗ Rejetée</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: TRANSACTIONS & FINANCIAL FLUX (FEEXPAY & CRYPTO) */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_transactions' && (
        <AdminTransactionsView
          transactions={transactions}
          currency={currency}
          onRefresh={loadData}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: SERVICES CATALOG & PRICING */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_services' && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>Gestion du Catalogue des Services & Tarifs</span>
            </h3>
            <p className="text-xs text-slate-400">
              Modifiez directement les prix publics (XOF/USD) appliqués sur la plateforme.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {services.map((srv) => {
              const isEditing = editingServiceId === srv.id;
              const effectiveWholesaleXOF = srv.wholesalePriceXOF && srv.wholesalePriceXOF > 0
                ? srv.wholesalePriceXOF
                : Math.round(srv.priceXOF * (1 - (settings?.technicianDiscountPercent || 15) / 100));

              return (
                <div 
                  key={srv.id}
                  className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-emerald-400 font-bold">{srv.categoryLabel}</span>
                      <span className="text-slate-400">{srv.estimatedTime}</span>
                    </div>

                    <h4 className="font-bold text-slate-100 text-sm">{srv.name}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{srv.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800">
                    {isEditing ? (
                      <div className="space-y-3 w-full">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-0.5">
                            <label className="text-[10px] font-bold text-slate-300">Prix Public (XOF)</label>
                            <input
                              type="number"
                              value={editPriceXOF}
                              onChange={(e) => setEditPriceXOF(Number(e.target.value))}
                              className="w-full bg-slate-950 border border-amber-500 rounded-lg px-2 py-1 text-xs font-['JetBrains_Mono'] font-bold text-slate-100"
                            />
                          </div>
                          <div className="space-y-0.5">
                            <label className="text-[10px] font-bold text-slate-300">Prix Public (USD)</label>
                            <input
                              type="number"
                              value={editPriceUSD}
                              onChange={(e) => setEditPriceUSD(Number(e.target.value))}
                              className="w-full bg-slate-950 border border-amber-500 rounded-lg px-2 py-1 text-xs font-['JetBrains_Mono'] font-bold text-slate-100"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 p-2 bg-emerald-950/20 border border-emerald-500/30 rounded-xl">
                          <div className="space-y-0.5">
                            <label className="text-[10px] font-bold text-emerald-400">Prix PRO / Atelier (XOF)</label>
                            <input
                              type="number"
                              value={editWholesalePriceXOF}
                              onChange={(e) => setEditWholesalePriceXOF(Number(e.target.value))}
                              placeholder="ex: 18000"
                              className="w-full bg-slate-950 border border-emerald-500 rounded-lg px-2 py-1 text-xs font-['JetBrains_Mono'] font-bold text-emerald-300"
                            />
                          </div>
                          <div className="space-y-0.5">
                            <label className="text-[10px] font-bold text-emerald-400">Prix PRO / Atelier (USD)</label>
                            <input
                              type="number"
                              value={editWholesalePriceUSD}
                              onChange={(e) => setEditWholesalePriceUSD(Number(e.target.value))}
                              placeholder="ex: 30"
                              className="w-full bg-slate-950 border border-emerald-500 rounded-lg px-2 py-1 text-xs font-['JetBrains_Mono'] font-bold text-emerald-300"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingServiceId(null)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 text-xs"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveServicePricing(srv.id)}
                            className="px-3 py-1.5 bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg shadow-sm"
                          >
                            Sauvegarder Tarifs
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">Détail :</span>
                            <span className="text-sm font-bold text-slate-100 font-['JetBrains_Mono']">
                              {srv.priceXOF.toLocaleString('fr-FR')} XOF
                            </span>
                            <span className="text-[11px] text-slate-400 font-['JetBrains_Mono']">
                              (${srv.priceUSD})
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-emerald-400 font-semibold">Atelier PRO :</span>
                            <span className="text-xs font-bold text-emerald-300 font-['JetBrains_Mono']">
                              {effectiveWholesaleXOF.toLocaleString('fr-FR')} XOF
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 rounded font-semibold">
                              Remise Active
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setEditingServiceId(srv.id);
                            setEditPriceXOF(srv.priceXOF);
                            setEditPriceUSD(srv.priceUSD);
                            setEditWholesalePriceXOF(srv.wholesalePriceXOF || effectiveWholesaleXOF);
                            setEditWholesalePriceUSD(srv.wholesalePriceUSD || (srv.priceUSD * 0.85));
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Configurer Tarifs</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: RAG & AI KNOWLEDGE SUPERVISION */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_rag' && (
        <div className="space-y-4">
          <AdminKnowledgePanel currentUser={currentUser} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: SCHEMATICS & HARDWARE EDL SUPERVISION */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_schematics' && (
        <div className="space-y-4">
          <SchematicsLibrary
            isAdmin={true}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: PLATFORM & GATEWAY SETTINGS */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_config' && (
        <div className="space-y-6">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <span>Configuration Globale & Passerelle Feexpay</span>
            </h3>
            <p className="text-xs text-slate-400">
              Paramétrez les passerelles financières, les taux de change et les politiques de prix.
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
            {settingsSaved && (
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>Configuration mise à jour et appliquée sur l'ensemble de la plateforme !</span>
              </div>
            )}

            {/* Feexpay Settings */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-400" />
                <span>Passerelle de Paiement Feexpay (Mobile Money & Cartes)</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Mode d'Exécution</label>
                  <select
                    value={settingsForm.feexpayMode || 'live'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, feexpayMode: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                  >
                    <option value="live">Mode Production (Live)</option>
                    <option value="sandbox">Mode Test (Sandbox)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Clé API Feexpay</label>
                  <input
                    type="text"
                    value={settingsForm.feexpayApiKey || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, feexpayApiKey: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">ID Boutique (Shop ID)</label>
                  <input
                    type="text"
                    value={settingsForm.feexpayShopId || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, feexpayShopId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Financial Parameters & Degressive Pricing Settings */}
            <div className="space-y-4 pt-4 border-t border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>Politique de Tarification Dégressive & Remises Atelier PRO</span>
                </h4>
                <span className="text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                  Supervision Tarification Active
                </span>
              </div>

              {/* Informative explanation card */}
              <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-xs space-y-1.5 text-slate-300">
                <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Comment fonctionne la tarification dégressive automatique ?</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  1. <strong>Palier Technicien / Atelier PRO</strong> : Tout compte ayant le rôle <em>Technicien</em> ou l'autorisation <em>Accès Tarifs Gros</em> bénéficie immédiatement de la remise configurée ci-dessous ou du prix spécifique défini sur chaque service.<br/>
                  2. <strong>Palier Volume Dégressif</strong> : Dès qu'un client ou technicien franchit le seuil de chiffre d'affaires mensuel configuré, une remise de volume supplémentaire est appliquée automatiquement lors de chaque commande.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Taux de Change (1 USD en XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.exchangeRateUsdToXof || 615}
                    onChange={(e) => setSettingsForm({ ...settingsForm, exchangeRateUsdToXof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-emerald-400">Remise Technicien PRO (%)</label>
                  <input
                    type="number"
                    value={settingsForm.technicianDiscountPercent || 15}
                    onChange={(e) => setSettingsForm({ ...settingsForm, technicianDiscountPercent: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-emerald-500/50 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-emerald-300 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Seuil Volume Mensuel (XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.bulkDiscountThresholdXof || 100000}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bulkDiscountThresholdXof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-emerald-400">Remise Volume Extra (%)</label>
                  <input
                    type="number"
                    value={settingsForm.bulkDiscountExtraPercent || 5}
                    onChange={(e) => setSettingsForm({ ...settingsForm, bulkDiscountExtraPercent: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-emerald-500/50 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-emerald-300 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Dépôt Minimum Wallet (XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.minDepositXof || 1000}
                    onChange={(e) => setSettingsForm({ ...settingsForm, minDepositXof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Statut de la Politique Dégressive</label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span className="text-xs text-slate-300">
                      Active (Déduction instantanée sur portefeuille lors de la commande)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Wholesale Provider API Gateway Configuration (Hub Multi-Grossistes Intelligent) */}
            <div className="space-y-4 pt-4 border-t border-slate-800 bg-slate-950/40 p-5 rounded-2xl border border-amber-500/20">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                    <Radio className="w-4 h-4 text-amber-400 animate-pulse" />
                    <span>Hub Multi-Grossistes Intelligent (Routage Automatique & Meilleur Prix)</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Connectez les meilleurs grossistes mondiaux spécialisés par catégorie (UnlockBase, HalabTech, SickW, GSMServer, Needrom) pour maximiser vos bénéfices.
                  </p>
                </div>
                
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400">Solde Cumulé Tous Grossistes:</span>
                    <strong className="text-emerald-400 font-['JetBrains_Mono'] text-sm font-bold">
                      ${(settingsForm.dhruBalanceUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                    </strong>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProviderForEdit(null);
                      setIsNewProviderMode(true);
                      setIsProviderModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Ajouter un Grossiste</span>
                  </button>
                </div>
              </div>

              {/* Multi-Provider Cards Grid or Empty State */}
              {(settingsForm.wholesaleProviders || []).length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3 my-2">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <Radio className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200">Aucun Grossiste API Configuré</h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Vous n'avez actuellement aucun grossiste configuré. Cliquez sur le bouton ci-dessous pour ajouter vos propres passerelles revendeur (UnlockBase, SickW, HalabTech, DHRU Fusion, ou un serveur privé).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProviderForEdit(null);
                      setIsNewProviderMode(true);
                      setIsProviderModalOpen(true);
                    }}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl inline-flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Ajouter un Grossiste API</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {(settingsForm.wholesaleProviders || []).map((prov) => (
                    <div key={prov.id || Math.random().toString()} className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${prov.badgeBg || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                              {(prov.slug || prov.id || 'API').toUpperCase()}
                            </span>
                            <strong className="text-xs font-bold text-slate-200">{prov.name || 'Grossiste API'}</strong>
                            <span className="text-[10px] text-emerald-400 font-mono">● {prov.pingMs ?? 15}ms</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{prov.description || 'Passerelle API revendeur GSM.'}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10px] text-slate-400 block">Solde dédié</span>
                          <span className="text-xs font-bold font-['JetBrains_Mono'] text-emerald-400">${Number(prov.balanceUsd || 0).toFixed(2)} USD</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 font-medium">Spécialité Principale</span>
                          <div className="text-[11px] text-amber-300 font-semibold truncate">{prov.specialtyLabel || 'Services Déblocage GSM'}</div>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-medium">Clé API Protégée</span>
                          <div className="text-[11px] text-slate-300 font-mono truncate">{prov.apiKey ? '••••••••••••••••' : 'Non configurée'}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                        <span className="text-[10px] text-slate-400 font-mono truncate max-w-[170px] sm:max-w-[210px]">URL: {prov.apiUrl || 'https://...'}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            prov.apiKey 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          }`}>
                            {prov.apiKey ? 'Liaison Active' : 'Liaison Requise'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProviderForEdit(prov);
                              setIsNewProviderMode(false);
                              setIsProviderModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <Key className="w-3 h-3 text-amber-400" />
                            <span>Configurer & Modifier</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSettingsForm({ ...settingsForm, dhruAutoForwardEnabled: !settingsForm.dhruAutoForwardEnabled })}
                    className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                      settingsForm.dhruAutoForwardEnabled ? 'bg-amber-500' : 'bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                      settingsForm.dhruAutoForwardEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                  <div className="text-xs">
                    <span className="font-semibold text-slate-200 block">Routage & Transfert Automatique des Grossistes</span>
                    <span className="text-[11px] text-slate-400">
                      {settingsForm.dhruAutoForwardEnabled ? 'Routage automatique vers le grossiste le moins cher selon la catégorie' : 'Routage manuel'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTestProvider}
                  disabled={providerTesting}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/30 font-bold text-xs rounded-xl flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{providerTesting ? 'Test Connexion en cours...' : 'Tester Connexion Hub & Sync Soldes'}</span>
                </button>
              </div>

              {providerTestResult && (
                <div className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                  providerTestResult.success !== false
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}>
                  {providerTestResult.success !== false ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  )}
                  <span>{providerTestResult.message}</span>
                </div>
              )}
            </div>

            {/* Configuration Quotas Schémathèque & Tarification Rapports IMEI Avancés */}
            <div className="space-y-4 pt-4 border-t border-slate-800 bg-slate-950/40 p-5 rounded-2xl border border-sky-500/20">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-400" />
                    <span>Quotas Schémathèque EDL & Tarifs Audits API IMEI Avancés</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Fixez le nombre de téléchargements de schémas gratuits mensuels accordés aux techniciens, ainsi que les tarifs des audits payants.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-sky-300">Quota Gratuit Mensuel (Schémas/Mois)</label>
                  <input
                    type="number"
                    value={settingsForm.free_edl_downloads_per_month ?? 1}
                    onChange={(e) => setSettingsForm({ ...settingsForm, free_edl_downloads_per_month: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">1 par défaut (Formule 2 Fidélisation)</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-sky-300">Prix par Schéma Extra (XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.edl_download_price_xof ?? 150}
                    onChange={(e) => setSettingsForm({ ...settingsForm, edl_download_price_xof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Après épuisement du quota mensuel gratuit</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-amber-300">Rapport Apple GSX (XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.advanced_check_gsx_price_xof ?? 500}
                    onChange={(e) => setSettingsForm({ ...settingsForm, advanced_check_gsx_price_xof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Audit officiel garantie & MDM Apple</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-sky-300">iCloud Deep Check (XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.advanced_check_icloud_price_xof ?? 300}
                    onChange={(e) => setSettingsForm({ ...settingsForm, advanced_check_icloud_price_xof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Statut FMIP Clean/Lost Apple servers</span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-emerald-300">Audit Opérateur & Simlock (XOF)</label>
                  <input
                    type="number"
                    value={settingsForm.advanced_check_carrier_price_xof ?? 200}
                    onChange={(e) => setSettingsForm({ ...settingsForm, advanced_check_carrier_price_xof: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Détection d'opérateur d'origine & NCK</span>
                </div>
              </div>
            </div>

            {/* Passerelle Crypto Trust Wallet & Bonus Config */}
            <div className="space-y-4 pt-4 border-t border-slate-800 bg-gradient-to-br from-slate-950/60 to-emerald-950/20 p-5 rounded-2xl border border-emerald-500/20">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                    <Coins className="w-4 h-4 text-emerald-400" />
                    <span>Passerelle Crypto & Trust Wallet (Paiements Automatiques & Bonus)</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Permettez aux techniciens de recharger leur portefeuille ou payer directement via Trust Wallet en USDT / BNB sans frais bancaires.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSettingsForm({ ...settingsForm, cryptoPaymentEnabled: !settingsForm.cryptoPaymentEnabled })}
                    className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                      settingsForm.cryptoPaymentEnabled !== false ? 'bg-emerald-500' : 'bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                      settingsForm.cryptoPaymentEnabled !== false ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                  <span className="text-xs font-bold text-slate-200">
                    {settingsForm.cryptoPaymentEnabled !== false ? 'Passerelle Activée' : 'Passerelle Désactivée'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-emerald-300">Taux de Bonus Crypto (%)</label>
                    <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {settingsForm.cryptoBonusPercent ?? 3}% Bonus Actif
                    </span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={settingsForm.cryptoBonusPercent ?? 3}
                    onChange={(e) => setSettingsForm({ ...settingsForm, cryptoBonusPercent: Math.max(0, Number(e.target.value)) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                    placeholder="0"
                  />
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Définissez le bonus crédité sur le portefeuille (ex: <strong>0%</strong> pour désactiver, ou <strong>3% / 5%</strong> pour inciter les dépôts sans frais bancaires).
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Taux de Conversion (XOF pour 1 USDT / USD)</label>
                  <input
                    type="number"
                    value={settingsForm.cryptoExchangeRateUsd ?? 615}
                    onChange={(e) => setSettingsForm({ ...settingsForm, cryptoExchangeRateUsd: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                    placeholder="615"
                  />
                  <p className="text-[10px] text-slate-400">
                    Valeur de référence pour calculer le montant exact en USDT lors du checkout.
                  </p>
                </div>
              </div>

              {/* Addresses config */}
              <div className="space-y-3 pt-2">
                <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-amber-400" />
                  <span>Adresses Publiques de Réception Trésorerie (Vos Adresses Atelier)</span>
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-amber-300">USDT (BNB Smart Chain - BEP-20) / BNB Native</span>
                      <span className="text-slate-400 text-[10px]">Réseau Binance (Frais minimes)</span>
                    </div>
                    <input
                      type="text"
                      value={settingsForm.cryptoWalletBscAddress || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, cryptoWalletBscAddress: e.target.value.trim() })}
                      placeholder="0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-rose-300">USDT (TRON Network - TRC-20)</span>
                      <span className="text-slate-400 text-[10px]">Standard mondial grossistes GSM</span>
                    </div>
                    <input
                      type="text"
                      value={settingsForm.cryptoWalletTronAddress || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, cryptoWalletTronAddress: e.target.value.trim() })}
                      placeholder="TJv2Y9rWf24Qy1tPZ8o6hM2uWfK9mC81bX"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-purple-300">USDT (Polygon Network / MATIC)</span>
                      <span className="text-slate-400 text-[10px]">Frais quasi-nuls</span>
                    </div>
                    <input
                      type="text"
                      value={settingsForm.cryptoWalletPolygonAddress || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, cryptoWalletPolygonAddress: e.target.value.trim() })}
                      placeholder="0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl px-3 py-2 text-xs font-['JetBrains_Mono'] text-slate-100 outline-none"
                    />
                  </div>
                </div>

                {/* Live Preview Box */}
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-300 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-emerald-300">Simulation en direct :</span> Pour une recharge de{' '}
                    <strong>100 000 XOF</strong> (≈{' '}
                    {(100000 / (settingsForm.cryptoExchangeRateUsd || 615)).toFixed(2)} USDT), avec{' '}
                    <strong>{settingsForm.cryptoBonusPercent ?? 3}%</strong> de bonus, le client reçoit{' '}
                    <strong className="text-emerald-300 font-['JetBrains_Mono']">
                      {(100000 + Math.round((100000 * (settingsForm.cryptoBonusPercent ?? 3)) / 100)).toLocaleString('fr-FR')} XOF
                    </strong>{' '}
                    sur son compte.
                  </div>
                </div>
              </div>
            </div>

            {/* Server Operational Controls */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <span>Contrôles des Serveurs d'Exécution</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Statut Global Affiché</label>
                  <select
                    value={settingsForm.serverStatus || 'ONLINE'}
                    onChange={(e) => setSettingsForm({ ...settingsForm, serverStatus: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                  >
                    <option value="ONLINE">ONLINE (100% Opérationnel)</option>
                    <option value="MAINTENANCE">MAINTENANCE PROGRAMMÉE</option>
                    <option value="HIGH_LOAD">CHARGE ÉLEVÉE</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Automatisation Immédiate 24/7</label>
                  <div className="flex items-center gap-3 mt-2">
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, autoExecutionServer: !settingsForm.autoExecutionServer })}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors ${
                        settingsForm.autoExecutionServer ? 'bg-emerald-500' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                        settingsForm.autoExecutionServer ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                    <span className="text-xs font-semibold text-slate-300">
                      {settingsForm.autoExecutionServer ? 'Activée (Traitement auto 6s)' : 'Désactivée (Validation manuelle requise)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
              >
                <Save className="w-4 h-4 stroke-[2.5]" />
                <span>Enregistrer la Configuration</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: PROMO CODES & VOUCHERS MANAGER */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_promos' && (
        <AdminPromoManager
          currentUser={currentUser}
          currency={currency}
          onAddNotification={addNotification}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: TIC UNLOCK ACADEMY & TUTORIALS MANAGER */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_academy' && (
        <AdminAcademyManager />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: SOFTWARE LICENSES, DIGITAL VAULT & FACTORY MANUFACTURERS */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_software_licenses' && (
        <AdminSoftwareLicenseManager
          currentUser={currentUser}
          currency={currency}
          platformSettings={settingsForm}
          onRefreshSettings={async () => {
            const res = await api.getSettings();
            setSettings(res);
            setSettingsForm(res);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: LICENSE RENTAL POOL, MICRO-SESSIONS & KILL-SWITCH CENTER */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_rentals' && (
        <AdminRentalControlCenter
          currentUser={currentUser}
          onAddNotification={addNotification}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: STRICTLY ADMIN CONFIDENTIAL ARCHITECTURE & SERVICES BLUEPRINT */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_blueprint' && currentUser.role === 'admin' && (
        <AdminSystemBlueprintView
          currentUser={currentUser}
          onNavigateAdminTab={onNavigateSubTab}
        />
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: LIVE CHAT SUPERVISION, UNKNOWN ALERTS & BEHAVIOR RADAR */}
      {/* ========================================================================= */}
      {currentSubTab === 'admin_live_chats' && (
        <AdminLiveChatMonitor
          onAlertsCountChange={(count) => {
            setUnreadLiveAlerts(count);
            if (onAlertsCountChange) onAlertsCountChange(count);
          }}
          onNotify={(n) => addNotification({
            type: n.type,
            title: n.title,
            message: n.message,
            badge: n.badge,
            iconType: 'security',
          })}
        />
      )}

      {/* Role & Permissions Modal */}
      {selectedUserForPermissions && (
        <UserPermissionsModal
          user={selectedUserForPermissions}
          onClose={() => setSelectedUserForPermissions(null)}
          onSaveRoleAndPermissions={handleSaveRoleAndPermissions}
        />
      )}

      {/* Balance Adjustment Modal */}
      {selectedUserForBalance && (
        <UserBalanceModal
          user={selectedUserForBalance}
          onClose={() => setSelectedUserForBalance(null)}
          onAdjustBalance={handleAdjustBalance}
        />
      )}

      {/* Create User Modal */}
      {isCreateUserOpen && (
        <CreateUserModal
          onClose={() => setIsCreateUserOpen(false)}
          onCreateUser={handleCreateUser}
        />
      )}

      {/* Confirmation Modal: Delete Test Accounts */}
      {confirmDeleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100">
                  {confirmDeleteTarget === 'ALL_TEST'
                    ? `Supprimer les ${testAccountsList.length} comptes test ?`
                    : `Supprimer le compte test ${confirmDeleteTarget.name} ?`}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {confirmDeleteTarget === 'ALL_TEST'
                    ? 'Tous les comptes test (@test.local) seront supprimés de la base Supabase et disparaîtront immédiatement de la fenêtre de connexion.'
                    : `Le compte ${confirmDeleteTarget.email} et ses données associées seront définitivement retirés de Supabase.`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={deletingTestAccounts}
                onClick={() => setConfirmDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={deletingTestAccounts}
                onClick={handleConfirmDeleteAccounts}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deletingTestAccounts ? 'Suppression...' : 'Confirmer la suppression'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom NCK Code Injection Modal */}
      {customNckModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">Saisie / Injection de Code NCK Manuel</h3>
                  <p className="text-xs text-slate-400">Commande #{customNckModalOrder.id} — IMEI: {customNckModalOrder.imei_or_sn}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomNckModalOrder(null)}
                className="text-slate-400 hover:text-slate-100 p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <p className="text-slate-300 font-medium"><strong>Service :</strong> {customNckModalOrder.service_name}</p>
                <p className="text-slate-400 mt-0.5"><strong>Modèle :</strong> {customNckModalOrder.device_model || 'Modèle non renseigné'}</p>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-amber-400">Code(s) NCK / Clef de Déblocage Réseau</label>
                <textarea
                  rows={3}
                  value={customNckCode}
                  onChange={(e) => setCustomNckCode(e.target.value)}
                  placeholder="ex: NCK: 8492019481029481 | MCK: 9102830192830192"
                  className="w-full bg-slate-950 border border-amber-500/50 focus:border-amber-400 rounded-xl p-3 text-xs font-['JetBrains_Mono'] text-amber-300 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Instructions pour le Client / Technicien</label>
                <input
                  type="text"
                  value={customNckInstructions}
                  onChange={(e) => setCustomNckInstructions(e.target.value)}
                  placeholder="Instructions de déverrouillage..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCustomNckModalOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs hover:bg-slate-700"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!customNckModalOrder) return;
                  await handleOrderAction(customNckModalOrder.id, 'COMPLETE', 'Code NCK délivré avec succès par l\'administration.', {
                    code: customNckCode,
                    instructions: customNckInstructions,
                  });
                  setCustomNckModalOrder(null);
                }}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Valider & Transmettre au Client</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wholesale Provider API Configuration Modal */}
      <WholesaleProviderModal
        isOpen={isProviderModalOpen}
        onClose={() => {
          setIsProviderModalOpen(false);
          setSelectedProviderForEdit(null);
          setIsNewProviderMode(false);
        }}
        provider={selectedProviderForEdit}
        isNew={isNewProviderMode}
        onSaved={handleProviderSaved}
        onDeleted={handleProviderDeleted}
      />
    </div>
  );
};
