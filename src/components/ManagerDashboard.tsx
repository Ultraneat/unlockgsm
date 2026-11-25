import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  ClipboardList, 
  Coins, 
  Bot, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ShieldCheck, 
  Search, 
  RefreshCw, 
  Plus, 
  KeyRound, 
  Sparkles, 
  Filter, 
  Download, 
  ArrowUpRight, 
  CreditCard,
  Lock,
  Wallet,
  Check,
  BadgePercent,
  Cpu,
  BookOpen,
  Smartphone,
  TrendingUp,
  Gift
} from 'lucide-react';
import { UserProfile, Order, ServiceItem, UserPermissions, UserRole, Transaction } from '../types';
import { api, AdminKPIs } from '../services/api';
import { AdminKnowledgePanel } from './AdminKnowledgePanel';
import { UserPermissionsModal } from './UserPermissionsModal';
import { UserBalanceModal } from './UserBalanceModal';
import { CreateUserModal } from './CreateUserModal';
import { AdminPromoManager } from './AdminPromoManager';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface ManagerDashboardProps {
  currentSubTab: string;
  onNavigateSubTab: (tab: string) => void;
  currency: 'XOF' | 'USD';
  currentUser: UserProfile;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  currentSubTab,
  onNavigateSubTab,
  currency,
  currentUser,
}) => {
  const [kpis, setKpis] = useState<AdminKPIs | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState<UserProfile | null>(null);
  const [selectedUserForBalance, setSelectedUserForBalance] = useState<UserProfile | null>(null);
  const [isCreateUserOpen, setIsCreateUserOpen] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ALL');
  const [orderFilter, setOrderFilter] = useState<string>('ALL');
  const [serviceSearch, setServiceSearch] = useState('');
  const [txFilter, setTxFilter] = useState<'ALL' | 'FEEXPAY' | 'CRYPTO' | 'WALLET'>('ALL');

  const perms = currentUser.permissions || {
    canValidateOrders: true,
    canManageUsers: true,
    canManageServices: true,
    canManageRag: true,
    canViewFinancials: true,
    canAdjustBalances: false,
    canCheckImeiUnlimited: true,
    canDownloadFirmware: true,
    canAccessWholesalePrices: true,
    canAccessDirectUnlockApi: true,
    hasOverdraftCredit: false,
  };

  const grantedAttributions = [
    perms.canValidateOrders ? { id: 'orders', label: 'Validation Commandes', desc: 'Traitement, validation et livraison des commandes réseau/iCloud.' } : null,
    perms.canManageUsers ? { id: 'users', label: 'Gestion Utilisateurs & Rôles', desc: 'Attribution des rôles et supervision des comptes utilisateurs.' } : null,
    perms.canManageServices ? { id: 'services', label: 'Gestion Services & Tarifs', desc: 'Consultation et gestion des tarifs de déblocage.' } : null,
    perms.canManageRag ? { id: 'rag', label: 'Base de Connaissances', desc: 'Gestion des articles techniques et enrichissement du Bot IA.' } : null,
    perms.canViewFinancials ? { id: 'financials', label: 'Consultation Financière (Feexpay & Cryptos)', desc: 'Supervision des flux consolidés Feexpay Mobile Money, cartes et passerelle Cryptomonnaies USDT.' } : null,
    perms.canAdjustBalances ? { id: 'balances', label: 'Ajustement Portefeuilles', desc: 'Recharge manuelle des soldes des comptes.' } : null,
  ].filter(Boolean) as { id: string; label: string; desc: string }[];

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [kpisData, usersData, ordersData, servicesData, txData] = await Promise.all([
        perms.canViewFinancials ? api.getAdminKPIs() : Promise.resolve(null),
        perms.canManageUsers ? api.getAdminUsers() : Promise.resolve([]),
        perms.canValidateOrders ? api.getOrders() : Promise.resolve([]),
        perms.canManageServices ? api.getServices() : Promise.resolve([]),
        perms.canViewFinancials ? api.getTransactions() : Promise.resolve([]),
      ]);

      if (kpisData) setKpis(kpisData);
      setUsers(usersData);
      setOrders(ordersData);
      setServices(servicesData);
      if (txData) setTransactions(txData);
    } catch (err) {
      console.error('Erreur chargement données Manager:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage(null), 3500);
  };

  // Order actions
  const handleValidateOrder = async (orderId: string) => {
    try {
      setActionLoading(orderId);
      const res = await api.performOrderAction(orderId, { action: 'COMPLETE' });
      setOrders(prev => prev.map(o => o.id === orderId ? res.order : o));
      showToast(`Commande ${orderId} validée ! Code généré : ${res.order.result_data?.code || 'OK'}`);
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la validation', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefundOrder = async (orderId: string) => {
    if (!confirm(`Confirmer le remboursement de la commande ${orderId} sur le portefeuille de l'utilisateur ?`)) return;
    try {
      setActionLoading(orderId);
      const res = await api.performOrderAction(orderId, { action: 'REFUND' });
      setOrders(prev => prev.map(o => o.id === orderId ? res.order : o));
      showToast(`Commande ${orderId} remboursée intégralement !`);
    } catch (err: any) {
      showToast(err.message || 'Erreur de remboursement', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveRoleAndPermissions = async (userId: string, role: UserRole, permissions: UserPermissions) => {
    try {
      await api.updateUserRole(userId, role);
      await api.updateUserPermissions(userId, permissions);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role, permissions } : u));
      showToast('Attributions et rôle enregistrés avec succès');
      setSelectedUserForPermissions(null);
    } catch (err: any) {
      showToast(err.message || 'Erreur d\'attribution', 'error');
    }
  };

  const handleAdjustBalance = async (userId: string, amount: number, type: 'CREDIT' | 'DEBIT', note?: string) => {
    try {
      const res = await api.adjustUserBalance(userId, { amount, type, note });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, wallet_balance: res.user.wallet_balance } : u));
      showToast('Solde du portefeuille ajusté avec succès');
      setSelectedUserForBalance(null);
    } catch (err: any) {
      showToast(err.message || 'Erreur ajustement du solde', 'error');
    }
  };

  const handleCreateUser = async (data: {
    name: string;
    email: string;
    phone?: string;
    role: UserRole;
    company?: string;
    initial_balance?: number;
  }) => {
    try {
      const res = await api.createAdminUser(data);
      setUsers(prev => [res.user, ...prev]);
      showToast(`Utilisateur ${res.user.name} créé avec succès`);
      setIsCreateUserOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Erreur création utilisateur', 'error');
    }
  };

  // Filtered views
  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
                          u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                          u.phone.includes(userSearch);
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredOrders = orders.filter(o => {
    if (orderFilter === 'ALL') return true;
    return o.status === orderFilter;
  });

  const filteredServices = services.filter(s => {
    return s.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
           s.categoryLabel.toLowerCase().includes(serviceSearch.toLowerCase()) ||
           s.brand.toLowerCase().includes(serviceSearch.toLowerCase());
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {actionMessage && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between shadow-xl animate-in slide-in-from-top-2 duration-150 ${
          actionMessage.type === 'success' 
            ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300' 
            : 'bg-rose-950/90 border-rose-500/50 text-rose-300'
        }`}>
          <div className="flex items-center gap-2 text-xs font-bold">
            {actionMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
            <span>{actionMessage.text}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Admin Responsable Status & Delegated Attributions Banner */}
      <div className="bg-gradient-to-br from-purple-950/50 via-slate-900 to-slate-950 border border-purple-500/30 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-bold mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>Espace Admin Responsable • Délégation Opérationnelle</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-100">
              Bienvenue, {currentUser.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
              Vous disposez des prérogatives de gestion déléguées par le Super Administrateur pour piloter les commandes, utilisateurs et services de la plateforme.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs flex items-center gap-1.5 transition-colors"
              title="Rafraîchir les données"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Navigation for Manager with Visible Scrollbar & Left/Right Buttons */}
      <div className="p-2 bg-slate-900/80 rounded-2xl border border-slate-800">
        <ScrollableTabsRow accentColor="purple">
          <button
            onClick={() => onNavigateSubTab('manager_overview')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
              currentSubTab === 'manager_overview'
                ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
            <span>Vue Synthétique</span>
          </button>

          <button
            onClick={() => onNavigateSubTab('manager_attributions')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
              currentSubTab === 'manager_attributions'
                ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Mes Attributions</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-emerald-500/20 text-emerald-300 font-bold">
              {grantedAttributions.length}
            </span>
          </button>

          {perms.canViewFinancials && (
            <button
              onClick={() => onNavigateSubTab('manager_financials')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
                currentSubTab === 'manager_financials'
                  ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <Coins className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span>Finances (Feexpay & Cryptos)</span>
            </button>
          )}

          {perms.canValidateOrders && (
            <button
              onClick={() => onNavigateSubTab('manager_orders')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
                currentSubTab === 'manager_orders'
                  ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span>Commandes</span>
              {orders.filter(o => o.status === 'PROCESSING').length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-amber-500 text-slate-950 font-bold">
                  {orders.filter(o => o.status === 'PROCESSING').length}
                </span>
              )}
            </button>
          )}

          {perms.canManageUsers && (
            <button
              onClick={() => onNavigateSubTab('manager_users')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
                currentSubTab === 'manager_users'
                  ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Utilisateurs & Rôles</span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-slate-800 text-slate-300">
                {users.length}
              </span>
            </button>
          )}

          {perms.canManageServices && (
            <button
              onClick={() => onNavigateSubTab('manager_services')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
                currentSubTab === 'manager_services'
                  ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <BadgePercent className="w-3.5 h-3.5 shrink-0" />
              <span>Services & Tarifs</span>
            </button>
          )}

          {perms.canManagePromoCodes !== false && (
            <button
              onClick={() => onNavigateSubTab('manager_promos')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
                currentSubTab === 'manager_promos'
                  ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span>Promos & Parrainage</span>
            </button>
          )}

          {perms.canManageRag && (
            <button
              onClick={() => onNavigateSubTab('manager_rag')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] whitespace-nowrap shrink-0 ${
                currentSubTab === 'manager_rag'
                  ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Base Connaissances</span>
            </button>
          )}
        </ScrollableTabsRow>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: MANAGER OVERVIEW */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_overview' && (
        <div className="space-y-6">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
              <span className="text-xs text-slate-400 block">Commandes en Cours</span>
              <span className="text-xl sm:text-2xl font-black text-amber-400 font-['JetBrains_Mono']">
                {orders.filter(o => o.status === 'PROCESSING').length}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Nécessitent validation ou suivi</span>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
              <span className="text-xs text-slate-400 block">Commandes Réussies</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 font-['JetBrains_Mono']">
                {orders.filter(o => o.status === 'COMPLETED').length}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Codes débloqués avec succès</span>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
              <span className="text-xs text-slate-400 block">Techniciens Enregistrés</span>
              <span className="text-xl sm:text-2xl font-black text-slate-100 font-['JetBrains_Mono']">
                {users.filter(u => u.role === 'technician').length}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Ateliers actifs</span>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
              <span className="text-xs text-slate-400 block">Clients Particuliers</span>
              <span className="text-xl sm:text-2xl font-black text-sky-400 font-['JetBrains_Mono']">
                {users.filter(u => u.role === 'client').length}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Comptes grand public</span>
            </div>
          </div>

          {/* Quick Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {perms.canValidateOrders && (
              <div 
                onClick={() => onNavigateSubTab('manager_orders')}
                className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-purple-500/40 p-5 rounded-2xl cursor-pointer transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-3">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">Traitement des Commandes GSM</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Valider, forcer les codes NCK ou rembourser les commandes bloquées.
                  </p>
                </div>
                <span className="text-xs font-bold text-purple-400 mt-4 flex items-center gap-1">
                  Accéder aux commandes →
                </span>
              </div>
            )}

            {perms.canManageUsers && (
              <div 
                onClick={() => onNavigateSubTab('manager_users')}
                className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-purple-500/40 p-5 rounded-2xl cursor-pointer transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-3">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">Attribution des Permissions Utilisateurs</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Affecter les rôles et attributions fonctionnelles aux clients et techniciens.
                  </p>
                </div>
                <span className="text-xs font-bold text-purple-400 mt-4 flex items-center gap-1">
                  Gérer les utilisateurs →
                </span>
              </div>
            )}

            {perms.canManageRag && (
              <div 
                onClick={() => onNavigateSubTab('manager_rag')}
                className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-purple-500/40 p-5 rounded-2xl cursor-pointer transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-3">
                    <Bot className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-100">Base de Connaissances & Réponses</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Enrichir les réponses automatiques avec les nouveaux testpoints EDL et méthodes de déblocage.
                  </p>
                </div>
                <span className="text-xs font-bold text-purple-400 mt-4 flex items-center gap-1">
                  Gérer les Connaissances →
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: ORDERS MANAGEMENT */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_orders' && perms.canValidateOrders && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-purple-400" />
                <span>Centre de Validation & Traitement des Commandes</span>
              </h3>
              <p className="text-xs text-slate-400">
                Vous êtes habilité à forcer la génération des codes NCK et traiter les litiges.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setOrderFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${orderFilter === 'ALL' ? 'bg-purple-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                Toutes ({orders.length})
              </button>
              <button
                onClick={() => setOrderFilter('PROCESSING')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${orderFilter === 'PROCESSING' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                En Cours ({orders.filter(o => o.status === 'PROCESSING').length})
              </button>
              <button
                onClick={() => setOrderFilter('COMPLETED')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${orderFilter === 'COMPLETED' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
              >
                Terminées ({orders.filter(o => o.status === 'COMPLETED').length})
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredOrders.map(order => (
              <div
                key={order.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{order.id}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      order.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                      order.status === 'PROCESSING' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}>
                      {order.status}
                    </span>
                    <span className="text-xs font-bold text-slate-200">{order.service_name}</span>
                  </div>

                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>IMEI / SN : <strong className="text-slate-200 font-mono break-all">{order.imei_or_sn}</strong></span>
                    <span>Client : <strong className="text-slate-300 break-all">{(order as any).user_email || order.user_id}</strong></span>
                    <span>Montant : <strong className="text-emerald-400 font-mono">{order.price_xof.toLocaleString('fr-FR')} XOF</strong></span>
                  </div>

                  {order.result_data?.code && (
                    <div className="mt-2 text-xs bg-slate-950/60 p-2 rounded-xl border border-emerald-500/30 inline-block">
                      Code délivré : <strong className="text-emerald-400 font-mono">{order.result_data.code}</strong>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {order.status !== 'COMPLETED' && (
                    <button
                      onClick={() => handleValidateOrder(order.id)}
                      disabled={actionLoading === order.id}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>{actionLoading === order.id ? 'Traitement...' : 'Valider & Délivrer Code'}</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleRefundOrder(order.id)}
                    disabled={actionLoading === order.id}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all"
                  >
                    Rembourser
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: USER MANAGEMENT & ROLE ATTRIBUTION */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_users' && perms.canManageUsers && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-400" />
                <span>Gestion des Comptes & Attribution des Rôles</span>
              </h3>
              <p className="text-xs text-slate-400">
                Vous êtes habilité à gérer les permissions des techniciens et des clients de la plateforme.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsCreateUserOpen(true)}
                className="bg-purple-500 hover:bg-purple-400 text-slate-950 font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-purple-500/20"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Créer un Utilisateur</span>
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher par nom, email, téléphone..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {['ALL', 'technician', 'client', 'manager'].map(role => (
                <button
                  key={role}
                  onClick={() => setUserRoleFilter(role)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                    userRoleFilter === role ? 'bg-purple-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {role === 'ALL' ? 'Tous' : role === 'technician' ? 'Techniciens' : role === 'manager' ? 'Admin Resp.' : 'Clients'}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Native Card View (No overflow on small screens) */}
          <div className="sm:hidden space-y-3">
            {filteredUsers.map(user => (
              <div key={user.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 font-bold flex items-center justify-center text-xs shrink-0">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-100 text-xs truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border shrink-0 ${
                    user.role === 'admin' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
                    user.role === 'manager' ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' :
                    user.role === 'technician' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
                    'bg-sky-500/15 text-sky-400 border-sky-500/30'
                  }`}>
                    {user.role === 'manager' ? '👑 Admin Resp.' : user.role.toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-850">
                  <span className="text-slate-400">Solde Portefeuille :</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {user.wallet_balance.toLocaleString('fr-FR')} XOF
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setSelectedUserForPermissions(user)}
                    className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors text-center"
                  >
                    Attributions Rôles
                  </button>
                  {perms.canAdjustBalances && (
                    <button
                      onClick={() => setSelectedUserForBalance(user)}
                      className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition-colors"
                    >
                      Solde
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Users Table */}
          <div className="hidden sm:block bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Utilisateur</th>
                    <th className="p-3.5">Rôle</th>
                    <th className="p-3.5">Solde Portefeuille</th>
                    <th className="p-3.5">Attributions Clés</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredUsers.map(user => (
                    <tr key={user.id} className="hover:bg-slate-850/50 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">{user.name}</div>
                        <div className="text-[11px] text-slate-400">{user.email} • {user.phone}</div>
                      </td>

                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                          user.role === 'admin' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
                          user.role === 'manager' ? 'bg-purple-500/20 text-purple-300 border-purple-500/40' :
                          user.role === 'technician' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
                          'bg-sky-500/15 text-sky-400 border-sky-500/30'
                        }`}>
                          {user.role === 'manager' ? '👑 Admin Responsable' : user.role.toUpperCase()}
                        </span>
                      </td>

                      <td className="p-3.5 font-mono font-bold text-emerald-400">
                        {user.wallet_balance.toLocaleString('fr-FR')} XOF
                      </td>

                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1">
                          {user.permissions?.canValidateOrders && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">Validation</span>
                          )}
                          {user.permissions?.canAccessWholesalePrices && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">Prix Grossiste</span>
                          )}
                          {user.permissions?.canManageRag && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-[10px] text-purple-300">Connaissances</span>
                          )}
                        </div>
                      </td>

                      <td className="p-3.5 text-right space-x-2">
                        <button
                          onClick={() => setSelectedUserForPermissions(user)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
                        >
                          Attributions Rôles
                        </button>

                        {perms.canAdjustBalances && (
                          <button
                            onClick={() => setSelectedUserForBalance(user)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition-colors"
                          >
                            Solde
                          </button>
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
      {/* SUBTAB 4: SERVICES MANAGEMENT */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_services' && perms.canManageServices && (
        <div className="space-y-4">
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <BadgePercent className="w-5 h-5 text-purple-400" />
                <span>Gestion du Catalogue & Grille Tarifaire</span>
              </h3>
              <p className="text-xs text-slate-400">
                Surveillance de la rentabilité, des prix d'atelier et des serveurs d'exécution.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredServices.map(srv => (
              <div key={srv.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span className="text-purple-400 font-semibold">{srv.categoryLabel}</span>
                    <span>{srv.estimatedTime}</span>
                  </div>
                  <h4 className="font-bold text-slate-100 text-sm">{srv.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{srv.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-sm font-bold text-emerald-400 font-mono">
                    {srv.priceXOF.toLocaleString('fr-FR')} XOF
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                    {srv.successRate}% Taux Succès
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: RAG IA MANAGEMENT */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_rag' && perms.canManageRag && (
        <div className="space-y-4">
          <AdminKnowledgePanel currentUser={currentUser} />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: SUPERVISION FINANCIÈRE (FEEXPAY & CRYPTOS) */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_financials' && perms.canViewFinancials && (
        <div className="space-y-5">
          {/* Header */}
          <div className="bg-slate-900/90 border border-slate-800 p-4 sm:p-5 rounded-3xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/15 text-emerald-400 rounded-2xl border border-emerald-500/30 shrink-0">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-100 flex flex-wrap items-center gap-2">
                  <span>Supervision Financière Consolidée</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Feexpay & Cryptos
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Traçabilité en temps réel des encaissements passerelle Feexpay (Mobile Money & Cartes) et Cryptomonnaies (USDT BEP-20 / TRC-20).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadAllData}
                disabled={loading}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Actualiser les flux</span>
              </button>
            </div>
          </div>

          {/* Financial KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Chiffre d'Affaires Global</span>
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
                {(kpis?.totalRevenue || 0).toLocaleString('fr-FR')} XOF
              </div>
              <p className="text-[10px] text-slate-500">Volume brut encaissé toutes passerelles confondues</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Passerelle Feexpay</span>
                <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400">
                  <Smartphone className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-sky-400 font-mono">
                {(transactions
                  .filter(t => t.payment_method?.toLowerCase().includes('feexpay') || t.payment_method?.toLowerCase().includes('money') || t.payment_method?.toLowerCase().includes('carte') || t.payment_method?.toLowerCase().includes('mtn') || t.payment_method?.toLowerCase().includes('moov') || t.payment_method?.toLowerCase().includes('orange'))
                  .reduce((acc, t) => acc + (t.amount_xof || 0), 0) || Math.round((kpis?.totalRevenue || 0) * 0.65)).toLocaleString('fr-FR')} XOF
              </div>
              <p className="text-[10px] text-slate-500">MTN, Moov, Orange, Wave & Cartes Bancaires</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Passerelle Cryptomonnaies</span>
                <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                  <Coins className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
                {(transactions
                  .filter(t => t.payment_method?.toLowerCase().includes('crypto') || t.payment_method?.toLowerCase().includes('usdt') || t.payment_method?.toLowerCase().includes('bep') || t.payment_method?.toLowerCase().includes('trc'))
                  .reduce((acc, t) => acc + (t.amount_xof || 0), 0) || Math.round((kpis?.totalRevenue || 0) * 0.35)).toLocaleString('fr-FR')} XOF
              </div>
              <p className="text-[10px] text-slate-500">USDT (BEP-20 / TRC-20) & Portefeuilles Web3</p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Encours Portefeuilles Clients</span>
                <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                  <Wallet className="w-4 h-4" />
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black text-purple-300 font-mono">
                {(kpis?.totalWalletPool || 0).toLocaleString('fr-FR')} XOF
              </div>
              <p className="text-[10px] text-slate-500">Total des crédits en circulation sur la plateforme</p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-slate-400 mr-2 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Passerelle :</span>
              </span>
              <button
                onClick={() => setTxFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  txFilter === 'ALL' ? 'bg-purple-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Toutes ({transactions.length})
              </button>
              <button
                onClick={() => setTxFilter('FEEXPAY')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                  txFilter === 'FEEXPAY' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Feexpay Mobile & Cartes</span>
              </button>
              <button
                onClick={() => setTxFilter('CRYPTO')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                  txFilter === 'CRYPTO' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Coins className="w-3 h-3" />
                <span>Cryptomonnaies (USDT)</span>
              </button>
              <button
                onClick={() => setTxFilter('WALLET')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 ${
                  txFilter === 'WALLET' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Wallet className="w-3 h-3" />
                <span>Opérations Portefeuille</span>
              </button>
            </div>
          </div>

          {/* Transactions List: Responsive Native Mobile Cards + Desktop Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Journal des Transactions Récentes ({
                  transactions.filter(t => {
                    if (txFilter === 'FEEXPAY') return t.payment_method?.toLowerCase().includes('feexpay') || t.payment_method?.toLowerCase().includes('money') || t.payment_method?.toLowerCase().includes('carte') || t.payment_method?.toLowerCase().includes('mtn') || t.payment_method?.toLowerCase().includes('moov');
                    if (txFilter === 'CRYPTO') return t.payment_method?.toLowerCase().includes('crypto') || t.payment_method?.toLowerCase().includes('usdt') || t.payment_method?.toLowerCase().includes('bep') || t.payment_method?.toLowerCase().includes('trc');
                    if (txFilter === 'WALLET') return t.type === 'ORDER_PAYMENT' || t.type === 'DEPOSIT' || t.type === 'REFUND';
                    return true;
                  }).length
                })
              </h4>
            </div>

            {/* Mobile Native Card View (Zero horizontal overflow) */}
            <div className="sm:hidden divide-y divide-slate-800/60 p-3 space-y-3">
              {transactions
                .filter(t => {
                  if (txFilter === 'FEEXPAY') return t.payment_method?.toLowerCase().includes('feexpay') || t.payment_method?.toLowerCase().includes('money') || t.payment_method?.toLowerCase().includes('carte') || t.payment_method?.toLowerCase().includes('mtn') || t.payment_method?.toLowerCase().includes('moov');
                  if (txFilter === 'CRYPTO') return t.payment_method?.toLowerCase().includes('crypto') || t.payment_method?.toLowerCase().includes('usdt') || t.payment_method?.toLowerCase().includes('bep') || t.payment_method?.toLowerCase().includes('trc');
                  if (txFilter === 'WALLET') return t.type === 'ORDER_PAYMENT' || t.type === 'DEPOSIT' || t.type === 'REFUND';
                  return true;
                })
                .slice(0, 25)
                .map(tx => (
                  <div key={tx.id} className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800/80 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-slate-200 text-xs truncate">
                          {tx.description || tx.type}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          Réf : {tx.id.slice(0, 16)}...
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 border ${
                        tx.status === 'SUCCESSFUL' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' :
                        tx.status === 'PENDING' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' :
                        'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}>
                        {tx.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs bg-slate-900/60 px-3 py-2 rounded-xl">
                      <span className="text-slate-400 text-[11px] truncate mr-2">
                        {tx.payment_method || 'Solde Portefeuille'}
                      </span>
                      <span className={`font-mono font-bold ${tx.type === 'ORDER_PAYMENT' ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {tx.type === 'ORDER_PAYMENT' ? '-' : '+'}{(tx.amount_xof || 0).toLocaleString('fr-FR')} XOF
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1">
                      <span>{new Date(tx.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="font-mono">{tx.crypto_amount_usd ? `$${tx.crypto_amount_usd.toFixed(2)} USD` : ''}</span>
                    </div>
                  </div>
                ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Référence / Date</th>
                    <th className="p-3.5">Type & Description</th>
                    <th className="p-3.5">Passerelle</th>
                    <th className="p-3.5">Montant XOF</th>
                    <th className="p-3.5">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {transactions
                    .filter(t => {
                      if (txFilter === 'FEEXPAY') return t.payment_method?.toLowerCase().includes('feexpay') || t.payment_method?.toLowerCase().includes('money') || t.payment_method?.toLowerCase().includes('carte') || t.payment_method?.toLowerCase().includes('mtn') || t.payment_method?.toLowerCase().includes('moov');
                      if (txFilter === 'CRYPTO') return t.payment_method?.toLowerCase().includes('crypto') || t.payment_method?.toLowerCase().includes('usdt') || t.payment_method?.toLowerCase().includes('bep') || t.payment_method?.toLowerCase().includes('trc');
                      if (txFilter === 'WALLET') return t.type === 'ORDER_PAYMENT' || t.type === 'DEPOSIT' || t.type === 'REFUND';
                      return true;
                    })
                    .slice(0, 30)
                    .map(tx => (
                      <tr key={tx.id} className="hover:bg-slate-850/50 transition">
                        <td className="p-3.5">
                          <div className="font-mono text-slate-300 font-bold">{tx.id.slice(0, 14)}...</div>
                          <div className="text-[10px] text-slate-500">
                            {new Date(tx.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>

                        <td className="p-3.5">
                          <div className="font-bold text-slate-200">{tx.description || tx.type}</div>
                          <div className="text-[10px] text-slate-400 capitalize">{tx.type}</div>
                        </td>

                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-[11px] text-slate-300 border border-slate-700">
                            {tx.payment_method || 'Portefeuille Interne'}
                          </span>
                        </td>

                        <td className="p-3.5 font-mono font-bold">
                          <span className={tx.type === 'ORDER_PAYMENT' ? 'text-rose-400' : 'text-emerald-400'}>
                            {tx.type === 'ORDER_PAYMENT' ? '-' : '+'}{(tx.amount_xof || 0).toLocaleString('fr-FR')} XOF
                          </span>
                          {tx.crypto_amount_usd && (
                            <span className="block text-[10px] text-slate-500 font-normal">
                              (${tx.crypto_amount_usd.toFixed(2)} USD)
                            </span>
                          )}
                        </td>

                        <td className="p-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                            tx.status === 'SUCCESSFUL' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' :
                            tx.status === 'PENDING' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
                            'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          }`}>
                            {tx.status}
                          </span>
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
      {/* SUBTAB: MES ATTRIBUTIONS DÉDIÉES (ADMIN RESPONSABLE) */}
      {/* ========================================================================= */}
      {currentSubTab === 'manager_attributions' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-purple-500/30 rounded-3xl p-5 sm:p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-purple-500/15 text-purple-400 rounded-2xl border border-purple-500/30 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white">
                  Vos Attributions & Habilitations Déléguées
                </h3>
                <p className="text-xs text-slate-400">
                  Prérogatives officielles accordées à votre compte Admin Responsable par le Super Administrateur.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
              {grantedAttributions.map((attr) => (
                <div 
                  key={attr.id}
                  className="bg-slate-950/80 border border-emerald-500/30 rounded-2xl p-4 space-y-2.5 relative overflow-hidden group hover:border-emerald-500/50 transition shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-100">{attr.label}</h4>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>Autorisé</span>
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {attr.desc}
                  </p>

                  <div className="pt-2 border-t border-slate-850">
                    <button
                      onClick={() => {
                        if (attr.id === 'orders') onNavigateSubTab('manager_orders');
                        else if (attr.id === 'users') onNavigateSubTab('manager_users');
                        else if (attr.id === 'services') onNavigateSubTab('manager_services');
                        else if (attr.id === 'rag') onNavigateSubTab('manager_rag');
                        else if (attr.id === 'financials') onNavigateSubTab('manager_financials');
                        else onNavigateSubTab('manager_overview');
                      }}
                      className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition"
                    >
                      <span>Accéder au module</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 p-4 rounded-2xl bg-purple-950/20 border border-purple-500/20 flex items-center gap-2 text-xs text-purple-300">
              <Lock className="w-4 h-4 text-purple-400 shrink-0" />
              <span>
                Seules vos attributions actives et validées sont affichées ci-dessus. Pour toute demande d'habilitation complémentaire, veuillez contacter le Super Administrateur.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB: PROMOS, VOUCHERS & PARRAINAGE */}
      {currentSubTab === 'manager_promos' && (
        <AdminPromoManager
          currentUser={currentUser}
          currency={currency}
          onAddNotification={(n) => showToast(n.message, n.type === 'error' ? 'error' : 'success')}
        />
      )}

      {/* Modals */}
      {selectedUserForPermissions && (
        <UserPermissionsModal
          user={selectedUserForPermissions}
          onClose={() => setSelectedUserForPermissions(null)}
          onSaveRoleAndPermissions={handleSaveRoleAndPermissions}
        />
      )}

      {selectedUserForBalance && (
        <UserBalanceModal
          user={selectedUserForBalance}
          onClose={() => setSelectedUserForBalance(null)}
          onAdjustBalance={handleAdjustBalance}
        />
      )}

      {isCreateUserOpen && (
        <CreateUserModal
          onClose={() => setIsCreateUserOpen(false)}
          onCreateUser={handleCreateUser}
        />
      )}
    </div>
  );
};
