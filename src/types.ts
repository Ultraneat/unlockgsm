export type UserRole = 'client' | 'technician' | 'manager' | 'admin';

export interface UserPermissions {
  // Catégorie 1 : Base de Connaissances, Réponses Directes & IA (RAG)
  canManageRag?: boolean;                  // Supervision globale (compatibilité)
  canViewKnowledgeBase?: boolean;          // Consultation des articles & guides
  canCreateKnowledgeArticles?: boolean;    // Rédiger & ajouter de nouveaux articles
  canEditKnowledgeArticles?: boolean;      // Édition et mise à jour des articles
  canDeleteKnowledgeArticles?: boolean;    // Suppression d'articles
  canManageDirectAnswers?: boolean;        // Approbation & réponses directes du bot
  canTrainAiRag?: boolean;                 // Entraînement IA (Upload PDF, URLs, Scraping)

  // Catégorie 2 : Commandes & Déblocages GSM
  canValidateOrders?: boolean;             // Validation manuelle des commandes en attente
  canRejectOrders?: boolean;               // Rejet de commandes & remboursement
  canRegenerateCodes?: boolean;            // Régénération des codes NCK / certificats
  canAccessDirectUnlockApi?: boolean;      // Exécution instantanée serveurs d'usines 24/7
  canCheckImeiUnlimited?: boolean;         // Diagnostic TAC, GSMA Blacklist & FMI illimité

  // Catégorie 3 : Atelier, ROMs & Schémathèque
  canDownloadFirmware?: boolean;           // Téléchargement ROMs, flash & drivers USB
  canAccessPcbSchematics?: boolean;        // Consultation schémas de cartes mères PCB & ISP
  canAccessEdlTestpoints?: boolean;        // Accès repérages visuels Testpoints EDL 9008
  canUploadSchematics?: boolean;           // Publication de schémas & pinouts

  // Catégorie 4 : Licences Logicielles & Coffre-Fort
  canAccessWholesalePrices?: boolean;      // Tarifs de gros et remises PRO (-15%)
  canManageLicenseVault?: boolean;         // Alimentation & gestion du coffre de clés OEM
  canUseCidDecoder?: boolean;              // Assistant décodage téléphonique Microsoft CID
  canManageSoftwareCatalog?: boolean;      // Gestion catalogue logiciels & marges

  // Catégorie 5 : Finances, Facturation & Portefeuille
  canViewFinancials?: boolean;             // Consultation bilans financiers, Feexpay & Cryptos
  canAdjustBalances?: boolean;             // Ajustement manuel des soldes portefeuille (audit)
  hasOverdraftCredit?: boolean;            // Autorisation de découvert / paiement différé
  canManagePromoCodes?: boolean;           // Gestion codes promos, bons cadeaux & mystery boxes

  // Catégorie 6 : Administration & Utilisateurs
  canManageUsers?: boolean;                // Création, modification & suspension utilisateurs
  canAssignPermissions?: boolean;          // Attribution des fonctionnalités et rôles
  canManageServices?: boolean;             // Gestion des tarifs, marges & délais GSM
  canManageWholesaleApis?: boolean;        // Configuration des clés API grossistes & usines
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  wallet_balance: number; // in XOF (Franc CFA)
  avatar?: string;
  company?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  created_at: string;
  permissions: UserPermissions;
  total_orders_count?: number;
  total_spent_xof?: number;
  monthly_edl_downloads_count?: number;
  last_download_month?: string;
  referral_code?: string;
  referred_by_user_id?: string | null;
  referred_by_name?: string | null;
  referral_earnings_xof?: number;
  referrals_count?: number;
  vip_cashback_balance_xof?: number;
  vip_total_earned_xof?: number;
  streak_orders_count?: number;
  streak_month?: string;
  streak_reward_claimed_month?: string | null;
}

export interface AdvantageTogglesConfig {
  // 1. Types de Codes Promo & Vouchers
  promoOrderDiscountsEnabled: boolean;
  promoWalletVouchersEnabled: boolean;
  promoDepositBoostEnabled: boolean;
  promoMysteryBoxEnabled: boolean;
  promoAffiliateCodesEnabled: boolean;
  // 2. Programme Parrainage Automatique (?ref=)
  referralProgramEnabled: boolean;
  referralWelcomeDiscountPercent: number;
  referralBronzeCommissionPercent: number;
  referralSilverCommissionPercent: number;
  referralGoldCommissionPercent: number;
  referralAutoProThreshold: number;
  // 3. Cashback VIP Progressif
  vipCashbackEnabled: boolean;
  vipBronzeCashbackPercent: number;
  vipSilverCashbackPercent: number;
  vipGoldCashbackPercent: number;
  vipDiamondCashbackPercent: number;
  // 4. Défi Série de Commandes (Order Streak)
  orderStreakEnabled: boolean;
  orderStreakTargetCount: number;
  orderStreakRewardXof: number;
  // 5. Innovations Commerciales & Conversion
  flashSalesCountdownEnabled: boolean;
  resellerVoucherMintingEnabled: boolean;
  largeDepositBonusEnabled: boolean;
  largeDepositMinXof: number;
  largeDepositBonusPercent: number;
  technicianDiscountEnabled: boolean;
  behavioralDropoffCouponEnabled: boolean;
  behavioralDropoffCouponCode?: string;
  // 6. Location de Licences & Micro-Sessions
  licenseRentalEnabled?: boolean;
  rentalMicroSessionsEnabled?: boolean;
  rentalEscrowEnabled?: boolean;
  rentalEarlyCheckoutBonusEnabled?: boolean;
  rentalAutoLauncherEnabled?: boolean;
}

export interface PlatformSettings {
  platformName: string;
  supportPhone: string;
  supportEmail: string;
  feexpayMode: 'sandbox' | 'live';
  feexpayApiKey: string;
  feexpayShopId: string;
  exchangeRateUsdToXof: number;
  technicianDiscountPercent: number; // Remise Atelier PRO globale configurable par l'Admin
  bulkDiscountThresholdXof?: number; // Seuil de volume supplémentaire
  bulkDiscountExtraPercent?: number; // Remise extra pour gros volume
  defaultCurrency: 'XOF' | 'USD';
  serverStatus: 'ONLINE' | 'MAINTENANCE' | 'HIGH_LOAD';
  autoExecutionServer: boolean;
  minDepositXof: number;
  // Configuration Quotas & Tarification Schémathèque & Rapports IMEI
  free_edl_downloads_per_month?: number;
  edl_download_price_xof?: number;
  advanced_check_gsx_price_xof?: number;
  advanced_check_icloud_price_xof?: number;
  advanced_check_carrier_price_xof?: number;
  // Configuration Passerelle Crypto & Trust Wallet
  cryptoPaymentEnabled?: boolean;
  cryptoBonusPercent?: number; // Taux de bonus crypto (peut être 0%, 3%, etc.)
  cryptoWalletBscAddress?: string; // USDT (BEP-20) / BNB
  cryptoWalletTronAddress?: string; // USDT (TRC-20)
  cryptoWalletPolygonAddress?: string; // USDT (Polygon / MATIC)
  cryptoExchangeRateUsd?: number; // Taux de change XOF par USDT/USD
  // Provider API Configuration (Hub Multi-Grossistes Intelligent)
  dhruApiUrl?: string;
  dhruUsername?: string;
  dhruApiKey?: string;
  dhruAutoForwardEnabled?: boolean;
  dhruMode?: 'sandbox' | 'live';
  dhruBalanceUsd?: number;
  providerStatus?: 'CONNECTED' | 'DISCONNECTED' | 'TESTING';
  wholesaleProviders?: WholesaleProvider[];
  multiProviderRoutingEnabled?: boolean;
  // Contrôle granulaire des Avantages, Promos & Parrainages
  advantageSettings?: AdvantageTogglesConfig;
}

export type Currency = 'XOF' | 'USD';

export interface WholesaleProvider {
  id: string;
  name: string;
  slug: string;
  categorySpecialty: ServiceCategory | 'ALL';
  specialtyLabel: string;
  apiUrl: string;
  username: string;
  apiKey: string;
  apiSecret?: string;
  status: 'CONNECTED' | 'DISCONNECTED' | 'MAINTENANCE';
  balanceUsd: number;
  pingMs: number;
  isPrimary?: boolean;
  description: string;
  badgeBg: string;
}

export type ServiceCategory = 
  | 'LICENSES'
  | 'SOFTWARE_LICENSES'
  | 'FRP_RESET'
  | 'ICLOUD'
  | 'CARRIER_UNLOCK'
  | 'IMEI_CHECKS';

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  categoryLabel: string;
  brand: string;
  description: string;
  estimatedTime: string;
  priceXOF: number;
  priceUSD: number;
  wholesalePriceXOF?: number; // Tarif Pro / Gros spécifique
  wholesalePriceUSD?: number; // Tarif Pro / Gros en USD
  assignedProviderId?: string; // Grossiste attitré (Hub Multi-Grossistes)
  requiresImei: boolean;
  requiresUsername?: boolean;
  isPopular?: boolean;
  successRate: number;
  supportedModels: string[];
  instructions?: string;
}

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'REJECTED';

export interface Order {
  id: string;
  user_id: string;
  service_id: string;
  service_name: string;
  category: ServiceCategory;
  imei_or_sn: string;
  device_model?: string;
  provider_reference?: string;
  price_xof: number;
  status: OrderStatus;
  result_data?: {
    code?: string;
    license_username?: string;
    license_key?: string;
    activation_url?: string;
    report?: string;
    instructions?: string;
  };
  notes?: string;
  promo_code?: string;
  discount_applied_xof?: number;
  original_price_xof?: number;
  promo_type?: PromoType;
  affiliate_partner_id?: string;
  created_at: string;
  updated_at: string;
  estimated_completion_at?: string;
}

export type TransactionType = 'DEPOSIT' | 'ORDER_PAYMENT' | 'REFUND';
export type PaymentProvider = 'FEEXPAY_MOBILE_MONEY' | 'FEEXPAY_CARD' | 'WALLET' | 'TRUSTWALLET_CRYPTO' | 'WEB3_CRYPTO';
export type TransactionStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED';

export interface Transaction {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  user_role?: UserRole;
  type: TransactionType;
  amount_xof: number;
  provider: PaymentProvider;
  provider_reference?: string;
  payment_method?: 'MTN' | 'MOOV' | 'ORANGE' | 'WAVE' | 'CELTIIS' | 'FREE' | 'TOGOCOM' | 'CARD' | 'WALLET' | 'USDT_BEP20' | 'USDT_TRC20' | 'USDT_POLYGON' | string;
  status: TransactionStatus;
  description: string;
  created_at: string;
  // Extended Cryptographic & Feexpay Details
  crypto_amount_usd?: number;
  crypto_network?: 'BSC' | 'TRON' | 'POLYGON' | string;
  crypto_tx_hash?: string;
  crypto_sender_address?: string;
  crypto_recipient_address?: string;
  crypto_bonus_percent?: number;
  crypto_bonus_xof?: number;
  exchange_rate_xof_usd?: number;
  phone_number?: string;
  operator_country?: string;
  operator_fee_xof?: number;
  net_credited_xof?: number;
  feexpay_transaction_id?: string;
  promo_code?: string;
  promo_type?: string;
  promo_boost_xof?: number;
  notes?: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
  created_at: string;
  verified: boolean;
  source_type?: 'MANUAL' | 'AI_LEARNED' | 'FILE_UPLOAD' | 'URL_SCRAPED';
  source_name?: string;
  synonyms?: string[];
  hit_count?: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai' | 'human_agent' | 'admin_human' | 'system';
  senderName?: string;
  text: string;
  timestamp: string;
  requires_human_review?: boolean;
  requires_auth?: boolean;
  suggested_chips?: string[];
  is_handover?: boolean;
  user_id?: string;
  is_cached?: boolean;
  cached_source?: 'SEMANTIC_NEURAL_CACHE' | 'AI_FLASH_LITE' | 'AI_FLASH';
  tokens_saved?: number;
}

export interface TokenSavingsStats {
  tokensSavedTotal: number;
  cacheHitsTotal: number;
  cacheMissesTotal: number;
  cacheHitRatePercent: number;
  moneySavedUsd: number;
  moneySavedXof: number;
  cachedKnowledgeCount: number;
}

export interface ImeiCheckResult {
  imei: string;
  tac: string;
  brand: string;
  model: string;
  marketingName?: string;
  chipset?: string;
  os?: string;
  clean_status: 'CLEAN' | 'BLACKLISTED' | 'REPORTED_LOST';
  icloud_status?: 'OFF' | 'ON (CLEAN)' | 'ON (LOST)' | 'N/A';
  frp_status?: 'OFF / DÉVERROUILLÉ' | 'ON (GOOGLE / KNOX ACTIF)' | 'N/A';
  sim_lock: 'LOCKED' | 'UNLOCKED';
  carrier: string;
  country: string;
  warranty_status: string;
  blacklist_gsma_status: 'CLEAN' | 'REPORTED_STOLEN' | 'BARRED' | 'FRAUD';
  mdm_payjoy_status?: 'CLEAN' | 'MDM VERROUILLÉ' | 'PAYJOY FINANCING ACTIF';
  serial_number?: string;
  luhn_valid: boolean;
  recommended_services: ServiceItem[];
}

export type SchematicCategory = 'EDL_TESTPOINT' | 'PCB_SCHEMATIC' | 'ISP_PINOUT' | 'DRIVERS_DA' | 'FIREHOSE';
export type ChipsetType = 'QUALCOMM' | 'MEDIATEK' | 'EXYNOS' | 'UNISOC' | 'APPLE_SILICON' | 'KIRIN';

export interface TestpointCoordinate {
  id: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  label: string;
  description: string;
  color?: string;
}

export interface DownloadMirror {
  label: string;
  source: 'SAMFW' | 'SAMMOBILE' | 'MIFIRM' | 'XIAOMIFIRMWARE' | 'NEEDROM' | 'HOVATEK' | 'FIRMWAREFILE' | 'EASYFIRMWARE' | 'HALABTECH' | 'GITHUB' | 'GOOGLE_DRIVE' | 'OFFICIAL_CDN';
  url: string;
  type: 'FASTBOOT_ROM' | 'SCATTER_PAC_ROM' | 'TAR_MD5_ROM' | 'FIREHOSE_RAW' | 'SCHEMATIC_PDF' | 'DRIVER_EXE';
  description?: string;
  speed?: 'HIGH_SPEED' | 'OFFICIAL' | 'COMMUNITY';
}

export interface GsmSchematic {
  id: string;
  brand: string;
  series: string;
  model_name: string;
  model_code: string;
  chipset: string;
  chipset_type: ChipsetType;
  category: SchematicCategory;
  title: string;
  description: string;
  file_url: string;
  file_size: string;
  version: string;
  edl_instructions?: string;
  testpoints?: TestpointCoordinate[];
  preview_image_url?: string;
  pcb_top_image_url?: string;
  pcb_bottom_image_url?: string;
  schematic_pdf_url?: string;
  direct_download_content?: string;
  mirrors?: DownloadMirror[];
  is_verified: boolean;
  downloads_count: number;
  created_at: string;
}

// ==============================================================================
// PROMO CODES & VOUCHERS ECOSYSTEM
// ==============================================================================

export type PromoType = 
  | 'ORDER_DISCOUNT'     // Réduction immédiate sur commande (% ou montant fixe)
  | 'WALLET_VOUCHER'     // Pass / Bon de rechargement crédité direct sur le portefeuille
  | 'DEPOSIT_BOOST'      // Multiplicateur / Boost de recharge (+X% offert sur dépôt MoMo/Crypto)
  | 'MYSTERY_BOX'        // Ticket mystère / Scratch & Win avec récompense aléatoire
  | 'AFFILIATE_PARTNER'; // Code Partenaire/Ambassadeur avec remise client + commission technicien

export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT_XOF' | 'FIXED_AMOUNT_USD';

export type TargetAudience = 'ALL' | 'CLIENT_ONLY' | 'TECHNICIAN_ONLY' | 'NEW_USERS_ONLY';

export interface PromoCode {
  id: string;
  code: string;
  type: PromoType;
  title: string;
  description?: string;
  // For ORDER_DISCOUNT
  discount_type?: DiscountType;
  discount_value?: number; // e.g. 15 for 15% or 5000 for 5000 XOF
  // For WALLET_VOUCHER
  voucher_amount_xof?: number;
  // For DEPOSIT_BOOST
  boost_percent?: number; // e.g. 15 for +15%
  // For MYSTERY_BOX
  mystery_reward_type?: 'DISCOUNT_PERCENT' | 'WALLET_CASH';
  mystery_min_percent?: number;
  mystery_max_percent?: number;
  mystery_min_xof?: number;
  mystery_max_xof?: number;
  // For AFFILIATE_PARTNER
  affiliate_partner_id?: string;
  affiliate_partner_name?: string;
  affiliate_commission_percent?: number; // e.g. 5 for 5% commission to partner
  // Targeting & Restrictions
  target_audience: TargetAudience;
  target_category: string; // 'ALL' or 'LICENSES', 'CARRIER_UNLOCK', etc.
  min_order_amount_xof?: number;
  max_discount_xof?: number;
  // Usage tracking & Limits
  usage_limit?: number | null; // null = unlimited
  usage_count: number;
  per_user_limit?: number; // default 1
  expires_at?: string | null;
  is_active: boolean;
  is_flash_sale?: boolean;
  flash_badge_text?: string; // e.g. "VENTE FLASH ATELIER"
  created_at: string;
  updated_at?: string;
}

export interface PromoRedemption {
  id: string;
  promo_code_id: string;
  promo_code: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  order_id?: string;
  transaction_id?: string;
  discount_applied_xof?: number;
  wallet_credited_xof?: number;
  affiliate_commission_xof?: number;
  reward_details?: string;
  created_at: string;
}

export interface PromoValidationResult {
  valid: boolean;
  message: string;
  promo?: PromoCode;
  discount_amount_xof?: number;
  discount_percent?: number;
  voucher_amount_xof?: number;
  boost_percent?: number;
  mystery_revealed?: {
    reward_type: 'DISCOUNT_PERCENT' | 'WALLET_CASH';
    value: number;
    label: string;
  };
}

// TIC Unlock Academy & Tutorials Security System
export type AcademyCategory = 
  | 'deblocage_nck'
  | 'frp_google'
  | 'icloud_apple'
  | 'licences_atelier'
  | 'microsoudure_edl';

export type AcademyDifficulty = 'debutant' | 'intermediaire' | 'expert';

export type AcademyDurationType = 'monthly' | 'quarterly' | 'annual' | 'lifetime';

export interface AcademyPlan {
  id: string;
  title: string;
  duration_type: AcademyDurationType;
  duration_days: number; // 30, 90, 365, or 99999 for lifetime
  price_xof: number;
  description: string;
  features: string[];
  is_popular?: boolean;
  is_active: boolean;
}

export interface AcademySubscription {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  plan_id: string;
  plan_title: string;
  price_xof: number;
  start_date: string;
  end_date: string; // ISO date string or '2099-12-31' for lifetime
  status: 'active' | 'expired' | 'cancelled';
  created_at: string;
}

export interface AcademyTutorial {
  id: string;
  title: string;
  description: string;
  category: AcademyCategory;
  difficulty: AcademyDifficulty;
  pdf_url: string; // Cloudflare R2 storage URL
  r2_object_key?: string;
  media_type?: 'pdf' | 'image' | 'audio' | 'video' | 'word' | 'text' | 'other';
  compression_ratio?: number;
  thumbnail_url?: string;
  duration_minutes: number;
  file_size_mb: number;
  views_count: number;
  author_name: string;
  is_preview_allowed?: boolean; // If true, non-subscribers can see 1 page preview
  created_at: string;
  updated_at?: string;
}

// ============================================================================
// SYSTEME D'ACTIVATION DES LICENCES LOGICIELLES MULTIDOMAINES
// ============================================================================

export type SoftwareCategory =
  | 'ALL'
  | 'OS_SYSTEM'
  | 'OFFICE_PRODUCTIVITY'
  | 'ANTIVIRUS_SECURITY'
  | 'GSM_WORKSHOP'
  | 'DESIGN_CREATIVE'
  | 'UTILITIES_VPN'
  | 'AI_DEVELOPMENT';

export type ActivationMode =
  | 'INSTANT_AUTO_KEY'     // Clé numérique immédiate pré-achetée dans le coffre-fort
  | 'INSTANT_AUTO_API'     // Connexion API Grossiste directe (CodesWholesale, DHRU, etc.)
  | 'MANUAL_ACCOUNT'        // Liaison par e-mail / invitation d'équipe officielle
  | 'SELF_SERVICE_CID';     // Assistant de confirmation téléphonique Microsoft (IID -> CID)

export interface SoftwareProduct {
  id: string;
  name: string;
  category: SoftwareCategory;
  categoryLabel: string;
  brand: string;
  description: string;
  activationType: ActivationMode;
  priceXOF: number;
  priceUSD: number;
  wholesaleCostXOF: number;
  wholesaleCostUSD: number;
  validityDuration: string;
  deviceCount: string;
  assignedProviderId?: string;
  providerName?: string;
  availableStock: number;
  keysVault: string[]; // Clés numériques en stock
  deliveryTime: string;
  instructions: string;
  oneClickScriptSupported?: boolean;
  powershellTemplate?: string;
  officialDownloadUrl?: string;
  isPopular?: boolean;
  status: 'ACTIVE' | 'OUT_OF_STOCK' | 'PAUSED';
  createdAt?: string;
}

export interface SoftwareOrderResult {
  success: boolean;
  message: string;
  orderId: string;
  licenseKey?: string;
  activationInstructions?: string;
  powershellScript?: string;
  officialDownloadUrl?: string;
  activationType: ActivationMode;
  remainingWalletBalanceXOF: number;
}

export interface CidDecodeResult {
  success: boolean;
  cid: string;
  message: string;
}

// ============================================================================
// SUPERVISION CHATS LIVE, ALERTES ADMIN & TRACKING COMPORTEMENTAL
// ============================================================================

export interface ChatSessionMessage {
  id: string;
  sender: 'user' | 'ai' | 'admin_human' | 'system';
  senderName?: string;
  text: string;
  timestamp: string;
  rag_used?: string[];
  is_unknown_flagged?: boolean;
  hostility_flagged?: boolean;
  analyzed_into_kb?: boolean;
  suggested_chips?: string[];
  requires_auth?: boolean;
  requires_human_review?: boolean;
}

export type ChatSessionStatus = 'BOT_ACTIVE' | 'NEEDS_ADMIN_ATTENTION' | 'ADMIN_LIVE' | 'RESOLVED';

export interface ChatSession {
  sessionId: string;
  userId?: string | null;
  userName: string;
  userEmail?: string | null;
  userRole: UserRole | 'guest';
  isGuest: boolean;
  status: ChatSessionStatus;
  currentPage: string;
  lastAction?: string;
  createdAt: string;
  updatedAt: string;
  unreadByAdminCount: number;
  unreadByUserCount: number;
  unknownCount: number;
  hostilityAlerted?: boolean;
  topInterests: string[];
  messages: ChatSessionMessage[];
}

export type AdminAlertType =
  | 'UNKNOWN_QUESTION'
  | 'HOSTILITY_DEESCALATION'
  | 'HUMAN_HANDOVER'
  | 'HIGH_INTENT_DROP_OFF'
  | 'RENTAL_ABUSE';

export interface AdminAlert {
  id: string;
  type: AdminAlertType;
  severity: 'HIGH' | 'MEDIUM';
  sessionId: string;
  userId?: string | null;
  userName: string;
  userRole: string;
  currentPage: string;
  title: string;
  message: string;
  userQuestion?: string;
  createdAt: string;
  read: boolean;
  resolved: boolean;
}

export type TrackingEventType =
  | 'PAGE_VIEW'
  | 'IMEI_CHECKED'
  | 'SERVICE_VIEWED'
  | 'ORDER_STARTED'
  | 'ORDER_COMPLETED'
  | 'ORDER_ABANDONED'
  | 'RECHARGE_STARTED'
  | 'RECHARGE_NEEDED'
  | 'SCHEMATIC_VIEWED'
  | 'LICENSE_VIEWED'
  | 'CID_DECODER_USED'
  | 'TUTORIAL_VIEWED'
  | 'CHAT_OPENED'
  | 'RENTAL_VIEWED'
  | 'RENTAL_SESSION_STARTED';

export interface ProactiveGuidance {
  id: string;
  title: string;
  message: string;
  ctaLabel: string;
  targetTab?: string;
  chatPrompt?: string;
  openWallet?: boolean;
  urgency: 'info' | 'opportunity' | 'assistance';
}

export interface UserBehaviorSession {
  sessionId: string;
  userId?: string | null;
  userName: string;
  userEmail?: string | null;
  userRole: UserRole | 'guest';
  isGuest: boolean;
  currentPage: string;
  currentPageLabel: string;
  lastAction: string;
  startedAt: string;
  lastEventAt: string;
  eventCount: number;
  pageHistory: Array<{ page: string; label: string; at: string }>;
  topInterests: Record<string, number>;
  lastCheckedImei?: { brand?: string; model?: string; simLock?: string; at: string };
  lastViewedService?: { id: string; name: string; category: string; priceXOF: number; at: string };
  abandonedIntent?: { type: 'ORDER' | 'RECHARGE'; label: string; at: string };
  recommendedGuidance?: ProactiveGuidance | null;
}

export interface AdminReplyAnalysis {
  reusable: boolean;
  reason: string;
  extractedKeywords: string[];
  category?: string;
  article?: KnowledgeArticle;
}

export type ChatExpressionCategory =
  | 'GREETING'
  | 'EVENING_GREETING'
  | 'HOW_ARE_YOU'
  | 'THANKS'
  | 'FAREWELL'
  | 'ACKNOWLEDGMENT'
  | 'COMPLIMENT'
  | 'POLITE_WAIT'
  | 'HELP_INTENT'
  | 'IDENTITY_HOURS'
  | 'CUSTOM';

export interface ChatExpressionRule {
  id: string;
  category: ChatExpressionCategory;
  category_label: string;
  expressions: string[];
  context_explanation: string;
  response_template: string;
  suggested_chips?: string[];
  priority?: number;
  is_active: boolean;
  is_system_default?: boolean;
  usage_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ReferralLog {
  id: string;
  referrer_user_id: string;
  referrer_name?: string;
  referred_user_id: string;
  referred_user_name: string;
  referred_user_role?: UserRole;
  referral_code: string;
  status: 'PENDING_FIRST_ORDER' | 'ACTIVE_REWARDED';
  orders_completed: number;
  commission_earned_xof: number;
  created_at: string;
  last_rewarded_at?: string;
}

export interface RewardsSummary {
  referral_code: string;
  referral_link: string;
  referred_by_name?: string | null;
  referral_earnings_xof: number;
  referrals_count: number;
  active_referrals_count: number;
  ambassador_tier: 'BRONZE' | 'ARGENT' | 'OR';
  ambassador_commission_percent: number;
  referrals: ReferralLog[];
  vip_tier: 'BRONZE' | 'ARGENT' | 'OR' | 'DIAMANT';
  vip_cashback_percent: number;
  vip_cashback_balance_xof: number;
  vip_total_earned_xof: number;
  total_spent_xof: number;
  next_vip_tier_label?: string | null;
  next_vip_threshold_xof?: number | null;
  streak_month: string;
  streak_orders_count: number;
  streak_target_count: number;
  streak_reward_xof: number;
  streak_claimed_this_month: boolean;
  advantageSettings: AdvantageTogglesConfig;
  cryptoPaymentEnabled: boolean;
  cryptoBonusPercent: number;
  technicianDiscountPercent: number;
  admin_overview?: {
    total_referrals: number;
    active_referrals: number;
    total_commissions_paid_xof: number;
    recent_logs: ReferralLog[];
  };
}

// ==============================================================================
// LOCATION DE LICENCES & MICRO-SESSIONS SECURISEES (POOL + PONT USB CLOUD)
// ==============================================================================

export type RentalAccessMode = 'CLOUD_USB_BRIDGE' | 'POOL_DIRECT_LOGIN';

export type RentalSlotStatus =
  | 'AVAILABLE'
  | 'RENTED'
  | 'COOLDOWN'
  | 'MAINTENANCE'
  | 'LOCKED_ABUSE';

export type RentalSessionStatus =
  | 'READY_TO_START'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'EARLY_COMPLETED'
  | 'EXPIRED'
  | 'REVOKED_ABUSE'
  | 'ADMIN_TERMINATED';

export interface RentalDurationTier {
  id: string;
  label: string;
  durationMinutes: number;
  priceXOF: number;
  proPriceXOF: number;
  accessMode: RentalAccessMode;
  isPopular?: boolean;
  isActive: boolean;
}

export interface MasterLicenseSlot {
  id: string;
  softwareId: string;
  accountLabel: string;
  maskedLoginHint: string;
  maxConcurrentSessions: number;
  pcCooldownMinutes: number;
  supportsUsbBridge: boolean;
  bridgeHostLabel?: string;
  annualCostXof: number;
  expiresAt: string;
  status: RentalSlotStatus;
  activeSessionIds?: string[];
  cooldownEndsAt?: string | null;
  totalRentalsCount: number;
  totalRevenueXof: number;
  lastIncidentNote?: string;
  createdAt: string;
}

export interface RentalAvailabilitySummary {
  totalSlots: number;
  availableNowSlots: number;
  rentedSlots: number;
  cooldownSlots: number;
  usbBridgeSlots: number;
  nextAvailableAt: string | null;
  activeSessionsCount: number;
}

export interface RentalSoftwareOffer {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  description: string;
  supportedOperations: string[];
  downloadUrl: string;
  driverChecklist: string[];
  pcCooldownMinutes: number;
  escrowDepositXof: number;
  allowEarlyCheckoutBonus: boolean;
  earlyCheckoutBonusPercent: number;
  status: 'ACTIVE' | 'PAUSED';
  durations: RentalDurationTier[];
  availability?: RentalAvailabilitySummary;
  createdAt?: string;
}

export type RentalConnectionOption = 'OPTION_B_CREDENTIALS' | 'OPTION_A_LAUNCHER';

export interface RentalSession {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: UserRole;
  softwareId: string;
  softwareName: string;
  slotId: string;
  slotLabel: string;
  durationTierId: string;
  durationLabel: string;
  durationMinutes: number;
  accessMode: RentalAccessMode;
  connectionOption?: RentalConnectionOption;
  directLoginUsername?: string;
  directLoginPassword?: string;
  downloadUrl?: string;
  powershellScript?: string;
  bridgeHostLabel?: string;
  pricePaidXof: number;
  escrowHeldXof: number;
  escrowStatus: 'HELD' | 'RELEASED' | 'FORFEITED' | 'NONE';
  promoCode?: string;
  promoCodeUsed?: string;
  discountAppliedXof?: number;
  promoDiscountXof?: number;
  status: RentalSessionStatus;
  ephemeralToken: string;
  deviceFingerprintHash?: string | null;
  clientIpHint?: string | null;
  preflightChecked: boolean;
  createdAt: string;
  purchasedAt?: string;
  activateBeforeAt?: string;
  startedAt?: string | null;
  endsAt?: string | null;
  endedAt?: string | null;
  lastHeartbeatAt?: string | null;
  extensionsCount?: number;
  extendedMinutesTotal?: number;
  earlyBonusCreditedXof?: number;
  earlyCheckoutBonusXof?: number;
  usbBridgeEndpoint?: string | null;
  revocationReason?: string | null;
  abuseReason?: string | null;
  serverOccupancy?: {
    occupied: boolean;
    remainingSeconds: number;
    nextAvailableAt?: string | null;
    waitMessage?: string;
  };
}

export interface RentalSecurityAuditLog {
  id: string;
  timestamp: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  eventType:
    | 'SESSION_CREATED'
    | 'TOKEN_ISSUED'
    | 'SESSION_STARTED'
    | 'SESSION_EXTENDED'
    | 'EARLY_CHECKOUT'
    | 'KILL_SWITCH_EXPIRED'
    | 'ANTI_ABUSE_LOCK'
    | 'ABUSE_DETECTED_REVOKED'
    | 'COOLDOWN_STARTED'
    | 'COOLDOWN_CLEARED'
    | 'SLOT_EXPIRED_LOCKED'
    | 'ESCROW_RELEASED'
    | 'ESCROW_FORFEITED'
    | 'ADMIN_OVERRIDE'
    | 'ADMIN_FORCE_TERMINATED';
  sessionId?: string;
  slotId?: string;
  userId?: string;
  userName?: string;
  softwareName?: string;
  message: string;
  ipAddress?: string;
}


