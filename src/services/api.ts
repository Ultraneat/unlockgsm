import { 
  UserProfile, 
  ServiceItem, 
  Order, 
  Transaction, 
  KnowledgeArticle, 
  ImeiCheckResult, 
  UserRole,
  UserPermissions,
  PlatformSettings,
  GsmSchematic,
  WholesaleProvider,
  TokenSavingsStats,
  PromoCode,
  PromoRedemption,
  PromoValidationResult,
  AcademyPlan,
  AcademySubscription,
  AcademyTutorial,
  SoftwareProduct,
  SoftwareOrderResult,
  CidDecodeResult,
  ChatSession,
  ChatSessionStatus,
  AdminAlert,
  AdminReplyAnalysis,
  UserBehaviorSession,
  ProactiveGuidance,
  ChatExpressionRule,
  ChatExpressionCategory,
  AdvantageTogglesConfig,
  RewardsSummary,
  RentalSoftwareOffer,
  RentalAvailabilitySummary,
  RentalSession,
  MasterLicenseSlot,
  RentalSecurityAuditLog,
  RentalDurationTier,
} from '../types';
import type { RawTutorialGuide } from '../data/tutorialsCatalog';

export interface TechnicianTool {
  id: string;
  title: string;
  category: string;
  size: string;
  version: string;
  downloadUrl: string;
  description: string;
}

export interface AdminKPIs {
  totalRevenue: number;
  totalDeposits: number;
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  totalUsers: number;
  techniciansCount: number;
  clientsCount: number;
  adminsCount: number;
  automationRate: number;
  serverStatus: 'ONLINE' | 'MAINTENANCE' | 'HIGH_LOAD';
  totalWalletPool: number;
}

function getAuthHeaders(additionalHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...additionalHeaders,
  };
  const isLoggedOut = localStorage.getItem('nextgen_logged_out') === 'true';
  const storedUserId = localStorage.getItem('nextgen_user_id');
  if (storedUserId && !isLoggedOut) {
    headers['x-user-id'] = storedUserId;
  }
  return headers;
}

export const api = {
  async getProfile(): Promise<UserProfile | null> {
    const res = await fetch('/api/user/profile', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      if (res.status === 401) return null;
      throw new Error('Erreur lors du chargement du profil');
    }
    return res.json();
  },

  async getMe(): Promise<UserProfile | null> {
    if (localStorage.getItem('nextgen_logged_out') === 'true') {
      return null;
    }
    const res = await fetch('/api/auth/me', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.user) {
      localStorage.setItem('nextgen_user_id', data.user.id);
      localStorage.removeItem('nextgen_logged_out');
    } else {
      localStorage.removeItem('nextgen_user_id');
    }
    return data.user || null;
  },

  async login(credentials: {
    email?: string;
    password?: string;
    role?: UserRole;
    isStaff?: boolean;
  }): Promise<{ success: boolean; user: UserProfile; message?: string }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Identifiants invalides');
    if (data.user) {
      localStorage.setItem('nextgen_user_id', data.user.id);
      localStorage.removeItem('nextgen_logged_out');
    }
    return data;
  },

  async register(data: {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    company?: string;
    role: 'technician' | 'client';
    referral_code?: string;
  }): Promise<{ success: boolean; user: UserProfile; message?: string }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    if (!res.ok) throw new Error(resData.error || 'Erreur lors de la création du compte');
    if (resData.user) {
      localStorage.setItem('nextgen_user_id', resData.user.id);
      localStorage.removeItem('nextgen_logged_out');
    }
    return resData;
  },

  async logout(): Promise<{ success: boolean; message: string }> {
    localStorage.removeItem('nextgen_user_id');
    localStorage.setItem('nextgen_logged_out', 'true');
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async switchRole(role: UserRole): Promise<UserProfile> {
    const res = await fetch('/api/user/switch-role', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ role }),
    });
    if (!res.ok) throw new Error('Impossible de changer de rôle');
    return res.json();
  },

  async updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
    const res = await fetch('/api/user/profile', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Échec de la mise à jour du profil');
    return res.json();
  },

  async getServices(category?: string, search?: string): Promise<ServiceItem[]> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (search) params.append('search', search);

    const res = await fetch(`/api/services?${params.toString()}`);
    if (!res.ok) throw new Error('Erreur lors du chargement des services');
    return res.json();
  },

  async checkImei(imei: string): Promise<ImeiCheckResult> {
    const res = await fetch('/api/imei/check', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ imei }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Vérification IMEI échouée');
    return data;
  },

  async getOrders(): Promise<Order[]> {
    if (!localStorage.getItem('nextgen_user_id') || localStorage.getItem('nextgen_logged_out') === 'true') {
      return [];
    }
    const res = await fetch('/api/orders', {
      headers: getAuthHeaders(),
    });
    if (res.status === 401) return [];
    if (!res.ok) throw new Error('Erreur lors du chargement des commandes');
    return res.json();
  },

  async placeOrder(payload: {
    service_id: string;
    imei_or_sn: string;
    device_model?: string;
    notes?: string;
    payment_method: 'WALLET' | 'FEEXPAY' | 'CRYPTO';
    promo_code?: string;
  }): Promise<{ success: boolean; order: Order; wallet_balance: number; message: string }> {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec de la commande');
    return data;
  },

  async getPublicStats(): Promise<{
    completedOrders: number;
    activeServices: number;
    activeRentalOffers: number;
    activeUsers: number;
  }> {
    const res = await fetch('/api/public/stats');
    if (!res.ok) throw new Error('Erreur chargement statistiques');
    return res.json();
  },

  async rechargeWallet(payload: {
    amount: number;
    payment_method: string;
    phone_number?: string;
  }): Promise<{ success: boolean; reference: string; checkout_url: string; message: string }> {
    const res = await fetch('/api/wallet/recharge', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec de l\'initialisation Feexpay');
    return data;
  },

  async triggerFeexpayWebhook(payload: {
    status: 'SUCCESSFUL' | 'FAILED';
    reference: string;
    amount: number;
    payment_method: string;
    phone_number?: string;
  }): Promise<{ success: boolean; wallet_balance: number; transaction: Transaction; message: string }> {
    const res = await fetch('/api/feexpay/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error('Erreur Webhook Feexpay');
    return data;
  },

  async getTransactions(): Promise<Transaction[]> {
    if (!localStorage.getItem('nextgen_user_id') || localStorage.getItem('nextgen_logged_out') === 'true') {
      return [];
    }
    const res = await fetch('/api/transactions', {
      headers: getAuthHeaders(),
    });
    if (res.status === 401) return [];
    if (!res.ok) throw new Error('Erreur lors du chargement des transactions');
    return res.json();
  },

  async sendChatMessage(payload: {
    message: string;
    sessionId?: string;
    conversationHistory?: Array<{ role: 'user' | 'assistant'; text: string }>;
    isGuest?: boolean;
    userId?: string;
    userEmail?: string;
    userName?: string;
    userRole?: string;
    currentPage?: string;
    sessionDurationMinutes?: number;
    sessionStartedAt?: string;
    lastAction?: string;
    language?: string;
  } | string): Promise<{
    reply: string;
    requires_human_review: boolean;
    requires_auth?: boolean;
    hostility_detected?: boolean;
    is_unknown_question?: boolean;
    admin_live_active?: boolean;
    sessionId?: string;
    sessionStatus?: ChatSessionStatus;
    suggested_chips?: string[];
    rag_used: string[];
    timestamp: string;
    is_cached?: boolean;
    cached_source?: 'SEMANTIC_NEURAL_CACHE' | 'AI_FLASH_LITE' | 'AI_FLASH';
    tokens_saved?: number;
  }> {
    const body = typeof payload === 'string' ? { message: payload } : payload;
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur du chat');
    return data;
  },

  async requestHumanHandover(reason?: string, sessionId?: string): Promise<{
    success: boolean;
    agent_name: string;
    message: string;
    sessionId?: string;
    timestamp: string;
  }> {
    const res = await fetch('/api/chat/human-handover', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason, sessionId }),
    });
    return res.json();
  },

  async getChatSession(sessionId: string): Promise<{ session: ChatSession | null }> {
    const res = await fetch(`/api/chat/session/${encodeURIComponent(sessionId)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { session: null };
    return res.json();
  },

  async setChatSessionMode(sessionId: string, mode: 'BOT_ACTIVE' | 'NEEDS_ADMIN_ATTENTION'): Promise<{ success: boolean; session?: ChatSession }> {
    const res = await fetch(`/api/chat/session/${encodeURIComponent(sessionId)}/mode`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ mode }),
    });
    if (!res.ok) throw new Error('Impossible de modifier le mode de discussion');
    return res.json();
  },

  async getAdminAlerts(): Promise<{ unreadCount: number; alerts: AdminAlert[] }> {
    const res = await fetch('/api/admin/alerts', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { unreadCount: 0, alerts: [] };
    return res.json();
  },

  async markAdminAlertRead(alertId: string): Promise<{ success: boolean; unreadCount: number }> {
    const res = await fetch(`/api/admin/alerts/${encodeURIComponent(alertId)}/read`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { success: false, unreadCount: 0 };
    return res.json();
  },

  async markAllAdminAlertsRead(): Promise<{ success: boolean; unreadCount: number }> {
    const res = await fetch('/api/admin/alerts/read-all', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { success: false, unreadCount: 0 };
    return res.json();
  },

  async getAdminChats(): Promise<Array<ChatSession & { behaviorSnapshot?: any }>> {
    const res = await fetch('/api/admin/chats', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async replyToAdminChat(
    sessionId: string,
    payload: { text: string; keepBotActive?: boolean }
  ): Promise<{ success: boolean; session: ChatSession; analysis: AdminReplyAnalysis }> {
    const res = await fetch(`/api/admin/chats/${encodeURIComponent(sessionId)}/reply`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec de l\'envoi de la réponse Admin');
    return data;
  },

  async updateAdminChatStatus(sessionId: string, status: ChatSessionStatus): Promise<{ success: boolean; session: ChatSession }> {
    const res = await fetch(`/api/admin/chats/${encodeURIComponent(sessionId)}/status`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de mettre à jour le statut');
    return data;
  },

  async getTrackingGuidance(sessionId: string): Promise<{ guidance: ProactiveGuidance | null; behavior: UserBehaviorSession | null }> {
    const res = await fetch(`/api/tracking/guidance?sessionId=${encodeURIComponent(sessionId)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { guidance: null, behavior: null };
    return res.json();
  },

  async getAdminBehaviorAnalytics(): Promise<{
    activeVisitorsCount: number;
    totalTrackedSessions: number;
    sessions: UserBehaviorSession[];
    aggregatedInterests: Array<{ topic: string; score: number }>;
    activePagesCount: Record<string, number>;
    abandonmentStats: { orderAbandonCount: number; rechargeNeedCount: number };
    anticipationInsights: string[];
  }> {
    const res = await fetch('/api/admin/analytics/behavior', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      return {
        activeVisitorsCount: 0,
        totalTrackedSessions: 0,
        sessions: [],
        aggregatedInterests: [],
        activePagesCount: {},
        abandonmentStats: { orderAbandonCount: 0, rechargeNeedCount: 0 },
        anticipationInsights: [],
      };
    }
    return res.json();
  },

  async getKnowledgeBase(): Promise<KnowledgeArticle[]> {
    const res = await fetch('/api/knowledge-base', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Erreur base de connaissances');
    return res.json();
  },

  async syncSiteKnowledge(): Promise<{ success: boolean; syncedCount: number; message: string }> {
    const res = await fetch('/api/admin/knowledge/sync-site', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la synchronisation du site');
    return data;
  },

  async learnKnowledge(payload: {
    questionId?: string;
    title: string;
    category: string;
    content: string;
    tags: string[];
    synonyms?: string[];
  }): Promise<{ success: boolean; message: string; article: KnowledgeArticle }> {
    const res = await fetch('/api/admin/learn', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async ingestFile(payload: {
    file?: File;
    fileName: string;
    fileType: string;
    content?: string;
    category?: string;
    tags?: string[];
  }): Promise<{
    success: boolean;
    message: string;
    articlesAdded: number;
    r2Upload?: {
      url: string;
      key: string;
      originalBytes: number;
      compressedBytes: number;
      savingsPercent: number;
    } | null;
    samples: KnowledgeArticle[];
  }> {
    if (payload.file) {
      const formData = new FormData();
      formData.append('file', payload.file);
      formData.append('fileName', payload.fileName);
      formData.append('fileType', payload.fileType);
      if (payload.category) formData.append('category', payload.category);
      if (payload.tags && payload.tags.length > 0) {
        formData.append('tags', payload.tags.join(','));
      }
      const headers = getAuthHeaders();
      delete headers['Content-Type'];
      const res = await fetch('/api/admin/ingest-file', {
        method: 'POST',
        headers,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'ingestion du fichier');
      return data;
    }

    const res = await fetch('/api/admin/ingest-file', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'ingestion du fichier');
    return data;
  },

  async ingestWebUrl(payload: {
    url: string;
    category?: string;
    tags?: string[];
  }): Promise<{ success: boolean; message: string; articlesAdded: number; samples: KnowledgeArticle[] }> {
    const res = await fetch('/api/admin/ingest-url', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'ingestion de l\'URL');
    return data;
  },

  async getTokenSavingsStats(): Promise<import('../types').TokenSavingsStats> {
    const res = await fetch('/api/admin/token-savings', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      return {
        tokensSavedTotal: 0,
        cacheHitsTotal: 0,
        cacheMissesTotal: 0,
        cacheHitRatePercent: 0,
        moneySavedUsd: 0,
        moneySavedXof: 0,
        cachedKnowledgeCount: 0,
      };
    }
    return res.json();
  },

  async resetTokenSavings(): Promise<TokenSavingsStats> {
    const res = await fetch('/api/admin/reset-token-savings', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Erreur lors de la réinitialisation');
    return res.json();
  },

  async deleteKnowledgeArticle(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/knowledge/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la suppression');
    return data;
  },

  async updateKnowledgeArticle(id: string, updates: Partial<KnowledgeArticle>): Promise<{ success: boolean; article: KnowledgeArticle }> {
    const res = await fetch(`/api/admin/knowledge/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la mise à jour');
    return data;
  },

  async getAdminReviews(): Promise<Array<{ id: string; userQuestion: string; timestamp: string; answered: boolean; adminAnswer?: string }>> {
    const res = await fetch('/api/admin/reviews', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async getAdminUsers(): Promise<UserProfile[]> {
    const res = await fetch('/api/admin/users');
    if (!res.ok) throw new Error('Erreur lors du chargement des utilisateurs');
    return res.json();
  },

  async updateUserRole(userId: string, role: UserRole): Promise<{ success: boolean; message: string; user: UserProfile }> {
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du changement de rôle');
    return data;
  },

  async updateUserPermissions(userId: string, permissions: Partial<UserPermissions>): Promise<{ success: boolean; message: string; user: UserProfile }> {
    const res = await fetch(`/api/admin/users/${userId}/permissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la mise à jour des permissions');
    return data;
  },

  async adjustUserBalance(userId: string, payload: { amount: number; type: 'CREDIT' | 'DEBIT'; note?: string }): Promise<{ success: boolean; message: string; user: UserProfile; transaction: Transaction }> {
    const res = await fetch(`/api/admin/users/${userId}/balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur ajustement de solde');
    return data;
  },

  async updateUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED'): Promise<{ success: boolean; message: string; user: UserProfile }> {
    const res = await fetch(`/api/admin/users/${userId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur mise à jour statut');
    return data;
  },

  async createAdminUser(payload: {
    name: string;
    email: string;
    phone?: string;
    role: UserRole;
    company?: string;
    initial_balance?: number;
  }): Promise<{ success: boolean; message: string; user: UserProfile }> {
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur création utilisateur');
    return data;
  },

  async getTestAccounts(): Promise<Array<{ id: string; name: string; email: string; role: UserRole; wallet_balance: number; company?: string }>> {
    const res = await fetch('/api/auth/test-accounts');
    if (!res.ok) return [];
    return res.json();
  },

  async deleteAllTestAccounts(): Promise<{ success: boolean; deletedCount: number; deletedIds: string[]; loggedOutCurrentUser?: boolean; message: string }> {
    const res = await fetch('/api/admin/users/test-accounts', {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la suppression des comptes test');
    return data;
  },

  async restoreTestAccounts(): Promise<{ success: boolean; addedCount: number; users: UserProfile[]; message: string }> {
    const res = await fetch('/api/admin/users/test-accounts/restore', {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la restauration des comptes test');
    return data;
  },

  async deleteAdminUser(userId: string): Promise<{ success: boolean; loggedOutCurrentUser?: boolean; message: string }> {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur suppression utilisateur');
    return data;
  },

  async getPlatformSettings(): Promise<PlatformSettings> {
    const res = await fetch('/api/admin/settings');
    if (!res.ok) throw new Error('Erreur configuration');
    return res.json();
  },

  async getSettings(): Promise<PlatformSettings> {
    return this.getPlatformSettings();
  },

  async updatePlatformSettings(data: Partial<PlatformSettings>): Promise<{ success: boolean; message: string; settings: PlatformSettings }> {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Erreur mise à jour configuration');
    return result;
  },

  async updateSettings(data: Partial<PlatformSettings>): Promise<{ success: boolean; message: string; settings: PlatformSettings }> {
    return this.updatePlatformSettings(data);
  },

  async testProviderConnection(data: Partial<PlatformSettings> | { providerId?: string; [key: string]: any } | string): Promise<{ success: boolean; message: string; balance_usd: number; synced_services_count: number }> {
    const payload = typeof data === 'string' ? { providerId: data } : data;
    const res = await fetch('/api/admin/provider/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Erreur test connexion passerelle API');
    return result;
  },

  async testWholesaleProviderConnection(data: Partial<PlatformSettings> | { providerId?: string; [key: string]: any } | string): Promise<{ success: boolean; message: string; balance_usd: number; synced_services_count: number }> {
    return this.testProviderConnection(data);
  },

  async updateWholesaleProvider(providerId: string, data: Partial<WholesaleProvider>): Promise<{ success: boolean; message: string; provider: WholesaleProvider; settings: PlatformSettings }> {
    const res = await fetch(`/api/admin/providers/${providerId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Erreur mise à jour du grossiste');
    return result;
  },

  async createWholesaleProvider(data: Partial<WholesaleProvider>): Promise<{ success: boolean; message: string; provider: WholesaleProvider; settings: PlatformSettings }> {
    const res = await fetch('/api/admin/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Erreur création du grossiste');
    return result;
  },

  async deleteWholesaleProvider(providerId: string): Promise<{ success: boolean; message: string; settings: PlatformSettings }> {
    const res = await fetch(`/api/admin/providers/${providerId}`, {
      method: 'DELETE',
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Erreur suppression du grossiste');
    return result;
  },

  async assignServiceProvider(serviceId: string, providerId: string): Promise<{ success: boolean; message: string; service: ServiceItem }> {
    const res = await fetch(`/api/admin/services/${serviceId}/assign-provider`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Erreur d\'affectation du grossiste');
    return result;
  },

  async getAdminKPIs(): Promise<AdminKPIs> {
    const res = await fetch('/api/admin/kpis');
    if (!res.ok) throw new Error('Erreur KPIs');
    return res.json();
  },

  async performOrderAction(orderId: string, payload: { action: 'COMPLETE' | 'REJECT' | 'REFUND'; notes?: string; custom_result?: any }): Promise<{ success: boolean; message: string; order: Order }> {
    const res = await fetch(`/api/admin/orders/${orderId}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur action commande');
    return data;
  },

  async updateServicePricing(serviceId: string, payload: { priceXOF?: number; priceUSD?: number; wholesalePriceXOF?: number; wholesalePriceUSD?: number; isPopular?: boolean }): Promise<{ success: boolean; message: string; service: ServiceItem }> {
    const res = await fetch(`/api/admin/services/${serviceId}/pricing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur tarification service');
    return data;
  },

  async getTechnicianTools(): Promise<TechnicianTool[]> {
    const res = await fetch('/api/technician/tools', {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async getSchematics(params?: { brand?: string; category?: string; search?: string; chipset_type?: string }): Promise<GsmSchematic[]> {
    const searchParams = new URLSearchParams();
    if (params?.brand) searchParams.append('brand', params.brand);
    if (params?.category) searchParams.append('category', params.category);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.chipset_type) searchParams.append('chipset_type', params.chipset_type);

    const res = await fetch(`/api/technician/schematics?${searchParams.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async getSchematic(id: string): Promise<GsmSchematic> {
    const res = await fetch(`/api/technician/schematics/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Schéma introuvable');
    return res.json();
  },

  async downloadSchematic(id: string): Promise<{ 
    success: boolean; 
    downloads_count: number; 
    download_url: string; 
    filename: string; 
    item: GsmSchematic;
    charged?: boolean;
    charged_amount?: number;
    wallet_balance?: number;
    message?: string;
  }> {
    const res = await fetch(`/api/technician/schematics/${id}/download`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du téléchargement');
    return data;
  },

  async checkAdvancedImei(payload: { imei: string; report_type: 'gsx' | 'icloud' | 'carrier' }): Promise<{
    success: boolean;
    report: string;
    wallet_balance: number;
    charged_amount: number;
    order_id: string;
    message: string;
  }> {
    const res = await fetch('/api/imei/check-advanced', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur du rapport avancé');
    return data;
  },

  async createSchematic(payload: Partial<GsmSchematic>): Promise<{ success: boolean; message: string; item: GsmSchematic }> {
    const res = await fetch('/api/admin/schematics', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur création schéma');
    return data;
  },

  async updateSchematic(id: string, payload: Partial<GsmSchematic>): Promise<{ success: boolean; message: string; item: GsmSchematic }> {
    const res = await fetch(`/api/admin/schematics/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur mise à jour schéma');
    return data;
  },

  async deleteSchematic(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/schematics/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur suppression schéma');
    return data;
  },

  // Promo Codes & Vouchers System
  async getPromoCodes(all: boolean = false): Promise<PromoCode[]> {
    if (!localStorage.getItem('nextgen_user_id') || localStorage.getItem('nextgen_logged_out') === 'true') {
      return [];
    }
    const res = await fetch(`/api/promo-codes${all ? '?all=true' : ''}`, {
      headers: getAuthHeaders(),
    });
    if (res.status === 401) return [];
    if (!res.ok) throw new Error('Erreur lors du chargement des codes promo');
    return res.json();
  },

  async createPromoCode(payload: any): Promise<{ success: boolean; promo?: PromoCode; codes?: PromoCode[]; created_count?: number; message?: string }> {
    const res = await fetch('/api/promo-codes', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur création du code promo');
    return data;
  },

  async updatePromoCode(id: string, updates: Partial<PromoCode>): Promise<{ success: boolean; promo: PromoCode; message: string }> {
    const res = await fetch(`/api/promo-codes/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur mise à jour du code promo');
    return data;
  },

  async deletePromoCode(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/promo-codes/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur suppression du code promo');
    return data;
  },

  async validatePromoCode(payload: {
    code: string;
    context?: 'ORDER' | 'WALLET' | 'DEPOSIT';
    order_amount_xof?: number;
    deposit_amount_xof?: number;
    category?: string;
    service_id?: string;
  }): Promise<PromoValidationResult> {
    const res = await fetch('/api/promo-codes/validate', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async redeemPromoVoucher(code: string): Promise<{
    success: boolean;
    credited_amount_xof: number;
    new_wallet_balance: number;
    message: string;
    reward_details?: string;
    promo?: PromoCode;
  }> {
    const res = await fetch('/api/promo-codes/redeem-voucher', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible d\'activer ce bon cadeau');
    return data;
  },

  async getPromoRedemptions(promo_id?: string, user_id?: string): Promise<PromoRedemption[]> {
    const params = new URLSearchParams();
    if (promo_id) params.append('promo_id', promo_id);
    if (user_id) params.append('user_id', user_id);
    const res = await fetch(`/api/promo-codes/redemptions?${params.toString()}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Erreur lors du chargement des utilisations');
    return res.json();
  },

  // Academy & Tutorials API
  async getAcademyPlans(): Promise<AcademyPlan[]> {
    const res = await fetch('/api/academy/plans', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur lors de la récupération des forfaits Academy');
    return res.json();
  },

  async saveAcademyPlans(plans: AcademyPlan[]): Promise<AcademyPlan[]> {
    const res = await fetch('/api/academy/plans', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ plans }),
    });
    if (!res.ok) throw new Error('Erreur lors de la sauvegarde des forfaits');
    return res.json();
  },

  async getAcademyTutorials(): Promise<AcademyTutorial[]> {
    const res = await fetch('/api/academy/tutorials', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur lors de la récupération des cours');
    return res.json();
  },

  async saveAcademyTutorial(payload: {
    tutorial: Partial<AcademyTutorial>;
    overwriteExisting?: boolean;
  }): Promise<{ success: boolean; tutorial: AcademyTutorial; isDuplicateAlert?: boolean; existingTutorial?: AcademyTutorial; message?: string }> {
    const res = await fetch('/api/academy/tutorials', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status === 409 && data.isDuplicateAlert) {
      return data;
    }
    if (!res.ok) throw new Error(data.error || 'Impossible d\'enregistrer le cours');
    return data;
  },

  async deleteAcademyTutorial(id: string): Promise<boolean> {
    const res = await fetch(`/api/academy/tutorials/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Erreur lors de la suppression du cours');
    return true;
  },

  async getUserAcademySubscription(userId?: string): Promise<AcademySubscription | null> {
    if (!localStorage.getItem('nextgen_user_id') || localStorage.getItem('nextgen_logged_out') === 'true') {
      return null;
    }
    const params = new URLSearchParams();
    if (userId) params.append('userId', userId);
    const res = await fetch(`/api/academy/subscription?${params.toString()}`, { headers: getAuthHeaders() });
    if (!res.ok) return null;
    const data = await res.json();
    return data.subscription || null;
  },

  async subscribeToAcademyPlan(planId: string): Promise<{
    success: boolean;
    subscription: AcademySubscription;
    newWalletBalance: number;
    message: string;
  }> {
    const res = await fetch('/api/academy/subscribe', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ planId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec du souscription à l\'abonnement Academy');
    return data;
  },

  // =========================================================================
  // LOGICIELS, LICENCES MULTIDOMAINES & ACTIVATION FABRICANTS
  // =========================================================================

  async getSoftwareLicenses(): Promise<SoftwareProduct[]> {
    const res = await fetch('/api/software-licenses', { headers: getAuthHeaders() });
    if (!res.ok) return [];
    return res.json();
  },

  async createSoftwareLicense(payload: Partial<SoftwareProduct>): Promise<SoftwareProduct> {
    const res = await fetch('/api/software-licenses', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de créer la licence');
    return data.product;
  },

  async updateSoftwareLicense(id: string, payload: Partial<SoftwareProduct>): Promise<SoftwareProduct> {
    const res = await fetch(`/api/software-licenses/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de mettre à jour la licence');
    return data.product;
  },

  async deleteSoftwareLicense(id: string): Promise<boolean> {
    const res = await fetch(`/api/software-licenses/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Erreur lors de la suppression de la licence');
    return true;
  },

  async orderSoftwareLicense(id: string, payload: { userEmail?: string; targetUsername?: string; notes?: string }): Promise<SoftwareOrderResult> {
    const res = await fetch(`/api/software-licenses/${id}/order`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec de la commande de licence');
    return data;
  },

  async addLicenseKeysToVault(id: string, keys: string[]): Promise<{ success: boolean; newStock: number; message: string }> {
    const res = await fetch(`/api/software-licenses/${id}/vault-keys`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ keys }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'ajout des clés dans le coffre-fort');
    return data;
  },

  async decodePhoneCid(installationId: string): Promise<CidDecodeResult> {
    const res = await fetch('/api/software-licenses/cid-decoder', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ installationId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Échec du décodage téléphonique CID');
    return data;
  },

  // =========================================================================
  // GUIDES INTERACTIFS & DICTIONNAIRE D'EXPRESSIONS CHAT (DATABASE-BACKED)
  // =========================================================================

  async getTutorials(): Promise<Array<RawTutorialGuide & { sort_order?: number; is_active?: boolean }>> {
    const res = await fetch('/api/tutorials', { headers: getAuthHeaders() });
    if (!res.ok) return [];
    return res.json();
  },

  async getAdminTutorials(): Promise<Array<RawTutorialGuide & { sort_order?: number; is_active?: boolean }>> {
    const res = await fetch('/api/admin/tutorials', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur lors du chargement des guides');
    return res.json();
  },

  async updateAdminTutorial(
    id: string,
    payload: Partial<RawTutorialGuide & { is_active?: boolean }>
  ): Promise<{ success: boolean; guide: RawTutorialGuide & { sort_order?: number; is_active?: boolean } }> {
    const res = await fetch(`/api/admin/tutorials/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de mettre à jour le guide');
    return data;
  },

  async seedAdminTutorials(): Promise<{ success: boolean; total: number; message: string }> {
    const res = await fetch('/api/admin/tutorials/seed-defaults', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur synchronisation des guides');
    return data;
  },

  async getChatExpressions(): Promise<ChatExpressionRule[]> {
    const res = await fetch('/api/admin/chat-expressions', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur lors du chargement du dictionnaire d’expressions');
    return res.json();
  },

  async createChatExpression(payload: {
    category?: ChatExpressionCategory;
    category_label?: string;
    expressions: string[] | string;
    context_explanation: string;
    response_template: string;
    suggested_chips?: string[];
    priority?: number;
    is_active?: boolean;
  }): Promise<{ success: boolean; message: string; expression: ChatExpressionRule }> {
    const res = await fetch('/api/admin/chat-expressions', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible d’ajouter l’expression');
    return data;
  },

  async updateChatExpression(
    id: string,
    payload: Partial<ChatExpressionRule> & { expressions?: string[] | string }
  ): Promise<{ success: boolean; expression: ChatExpressionRule }> {
    const res = await fetch(`/api/admin/chat-expressions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de mettre à jour l’expression');
    return data;
  },

  async deleteChatExpression(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/admin/chat-expressions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la suppression');
    return data;
  },

  async seedChatExpressions(): Promise<{ success: boolean; added: number; total: number; message: string }> {
    const res = await fetch('/api/admin/chat-expressions/seed-defaults', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la synchronisation du dictionnaire');
    return data;
  },

  // Advantage Toggles, Referral, VIP Cashback, Streak & Reseller Voucher Minting
  async getAdvantageSettings(): Promise<{
    advantageSettings: AdvantageTogglesConfig;
    cryptoPaymentEnabled: boolean;
    cryptoBonusPercent: number;
    technicianDiscountPercent: number;
  }> {
    const res = await fetch('/api/advantage-settings', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Erreur lors du chargement des avantages actifs');
    return res.json();
  },

  async updateAdvantageSettings(payload: {
    advantageSettings: Partial<AdvantageTogglesConfig>;
    cryptoPaymentEnabled?: boolean;
    cryptoBonusPercent?: number;
    technicianDiscountPercent?: number;
  }): Promise<{
    success: boolean;
    message: string;
    advantageSettings: AdvantageTogglesConfig;
    cryptoPaymentEnabled: boolean;
    cryptoBonusPercent: number;
    technicianDiscountPercent: number;
  }> {
    const res = await fetch('/api/admin/advantage-settings', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de mettre à jour les réglages d\'avantages');
    return data;
  },

  async getRewardsSummary(): Promise<RewardsSummary> {
    const res = await fetch('/api/rewards/summary', { headers: getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de charger votre programme fidélité & parrainage');
    return data;
  },

  async claimVipCashback(): Promise<{ success: boolean; credited_xof: number; wallet_balance: number; message: string }> {
    const res = await fetch('/api/rewards/claim-cashback', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de convertir le cashback');
    return data;
  },

  async claimOrderStreak(): Promise<{ success: boolean; credited_xof: number; wallet_balance: number; message: string }> {
    const res = await fetch('/api/rewards/claim-streak', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de réclamer la récompense Streak');
    return data;
  },

  async mintResellerVoucher(amount_xof: number): Promise<{
    success: boolean;
    promo: PromoCode;
    wallet_balance: number;
    message: string;
  }> {
    const res = await fetch('/api/promo-codes/mint-reseller-voucher', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ amount_xof }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la création du voucher revendeur');
    return data;
  },

  // =========================================================================
  // LICENSE & SOFTWARE RENTAL ENGINE (10m - 7d + SMART ESCROW)
  // =========================================================================
  async getRentalCatalog(): Promise<{
    enabled: boolean;
    advantageSettings: AdvantageTogglesConfig;
    offers: RentalSoftwareOffer[];
    availability: Record<string, RentalAvailabilitySummary>;
    technicianDiscountPercent: number;
    exchangeRateUsdToXof: number;
  }> {
    const res = await fetch('/api/rentals/catalog', { headers: getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du chargement des locations');
    return data;
  },

  async getMyRentalSessions(): Promise<RentalSession[]> {
    const res = await fetch('/api/rentals/my-sessions', { headers: getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du chargement de vos sessions');
    return data;
  },

  async bookRental(payload: {
    softwareId: string;
    durationTierId: string;
    promoCode?: string;
    connectionOption?: 'OPTION_B_CREDENTIALS' | 'OPTION_A_LAUNCHER';
    deviceFingerprint?: string;
  }): Promise<{
    success: boolean;
    session: RentalSession;
    serverOccupancy?: {
      occupied: boolean;
      remainingSeconds: number;
      nextAvailableAt?: string | null;
      waitMessage?: string;
    };
    wallet_balance: number;
    message: string;
  }> {
    const res = await fetch('/api/rentals/book', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la réservation');
    return data;
  },

  async switchRentalOption(
    sessionId: string,
    option: 'OPTION_B_CREDENTIALS' | 'OPTION_A_LAUNCHER'
  ): Promise<{ success: boolean; session: RentalSession }> {
    const res = await fetch(`/api/rentals/sessions/${encodeURIComponent(sessionId)}/switch-option`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ option }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur lors du changement d’option');
    return data;
  },

  async startRentalSession(
    sessionId: string,
    payload: { preflightChecked?: boolean; deviceFingerprint: string }
  ): Promise<{ success: boolean; session: RentalSession; message: string }> {
    const res = await fetch(`/api/rentals/sessions/${encodeURIComponent(sessionId)}/start`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ preflightChecked: true, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      const err: Error & {
        busy?: boolean;
        remainingSeconds?: number;
        nextAvailableAt?: string | null;
      } = new Error(data.error || 'Impossible d’activer vos accès');
      if (data.busy) {
        err.busy = true;
        err.remainingSeconds = data.remainingSeconds;
        err.nextAvailableAt = data.nextAvailableAt;
      }
      throw err;
    }
    return data;
  },

  async heartbeatRentalSession(
    sessionId: string,
    deviceFingerprint: string
  ): Promise<{ active: boolean; revoked?: boolean; session: RentalSession; error?: string }> {
    const res = await fetch(`/api/rentals/sessions/${encodeURIComponent(sessionId)}/heartbeat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ deviceFingerprint }),
    });
    const data = await res.json();
    if (!res.ok && !data.revoked) throw new Error(data.error || 'Erreur heartbeat');
    return data;
  },

  async getRentalLauncherPayload(sessionId: string): Promise<{
    success: boolean;
    accessMode: string;
    connectionOption?: string;
    directLoginUsername?: string;
    directLoginPassword?: string;
    ephemeralToken: string;
    bridgeHostLabel: string;
    maskedAccountHint: string;
    downloadUrl: string;
    powershellScript: string;
    expiresAt: string | null;
  }> {
    const res = await fetch(`/api/rentals/sessions/${encodeURIComponent(sessionId)}/launcher-payload`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Lanceur indisponible');
    return data;
  },

  async extendRentalSession(
    sessionId: string,
    extraMinutes: number
  ): Promise<{ success: boolean; session: RentalSession; wallet_balance: number; message: string }> {
    const res = await fetch(`/api/rentals/sessions/${encodeURIComponent(sessionId)}/extend`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ extraMinutes }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de prolonger la session');
    return data;
  },

  async earlyCheckoutRentalSession(sessionId: string): Promise<{
    success: boolean;
    session: RentalSession;
    releasedEscrowXof: number;
    bonusCashbackXof: number;
    wallet_balance: number;
    message: string;
  }> {
    const res = await fetch(`/api/rentals/sessions/${encodeURIComponent(sessionId)}/early-checkout`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de libérer la session');
    return data;
  },

  async getAdminRentalsOverview(): Promise<{
    offers: RentalSoftwareOffer[];
    slots: MasterLicenseSlot[];
    sessions: RentalSession[];
    auditLogs: RentalSecurityAuditLog[];
    stats: {
      totalTools: number;
      totalMasterSlots: number;
      availableSlots: number;
      cooldownSlots: number;
      activeSessionsCount: number;
      totalRevenueXof: number;
      totalAnnualCostXof: number;
      netProfitXof: number;
      abuseBlockedCount: number;
    };
  }> {
    const res = await fetch('/api/admin/rentals/overview', { headers: getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Erreur chargement contrôle location');
    return data;
  },

  async createAdminRentalSoftware(payload: Partial<RentalSoftwareOffer>): Promise<{ success: boolean; offer: RentalSoftwareOffer }> {
    const res = await fetch('/api/admin/rentals/software', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible d’ajouter le logiciel');
    return data;
  },

  async saveAdminRentalSoftware(
    id: string,
    payload: Partial<RentalSoftwareOffer> & { durations?: RentalDurationTier[] }
  ): Promise<{ success: boolean; offer: RentalSoftwareOffer }> {
    const res = await fetch(`/api/admin/rentals/software/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de modifier le logiciel');
    return data;
  },

  async createAdminRentalSlot(payload: {
    softwareId: string;
    accountLabel: string;
    loginUsername: string;
    loginSecret: string;
    maxConcurrentSessions: number;
    pcCooldownMinutes: number;
    supportsUsbBridge: boolean;
    bridgeHostLabel?: string;
    annualCostXof: number;
    expiresAt: string;
  }): Promise<{ success: boolean; slot: MasterLicenseSlot }> {
    const res = await fetch('/api/admin/rentals/slots', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible d’ajouter le poste maître');
    return data;
  },

  async updateAdminRentalSlot(
    id: string,
    payload: {
      status?: string;
      resetCooldown?: boolean;
      supportsUsbBridge?: boolean;
      pcCooldownMinutes?: number;
      maxConcurrentSessions?: number;
      accountLabel?: string;
      annualCostXof?: number;
      bridgeHostLabel?: string;
      expiresAt?: string;
      loginUsername?: string;
      loginSecret?: string;
    }
  ): Promise<{ success: boolean; slot: MasterLicenseSlot }> {
    const res = await fetch(`/api/admin/rentals/slots/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible de mettre à jour le poste');
    return data;
  },

  async terminateAdminRentalSession(
    id: string,
    payload: { forfeitEscrow?: boolean; reason?: string }
  ): Promise<{ success: boolean; session: RentalSession }> {
    const res = await fetch(`/api/admin/rentals/sessions/${encodeURIComponent(id)}/terminate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Impossible d’interrompre la session');
    return data;
  },
};


