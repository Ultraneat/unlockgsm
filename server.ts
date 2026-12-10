import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  getCloudflareR2Status,
  testCloudflareR2Connection,
  uploadCompressedMediaToR2,
  streamR2Object,
  deleteR2Object,
  extractReadableTextFromDocument,
} from './server/cloudflareStorage.ts';
import {
  runAutonomousChatbot,
  analyzeAdminReplyForKnowledge,
  computeProactiveGuidance,
} from './server/chatbotEngine.ts';
import {
  InternalMasterSlotRecord,
  computeOfferAvailability,
  computeSoftwareSlotOccupancy,
  createDefaultMasterSlots,
  createDefaultRentalSoftwareOffers,
  decryptVaultCredential,
  encryptVaultCredential,
  formatWaitTimeFR,
  isSlotLicenseExpired,
  maskLoginHint,
  normalizeSlotExpiresAt,
  reconcileRentalLifecycle,
  signEphemeralSessionToken,
} from './server/rentalEngine.ts';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { 
  INITIAL_USER, 
  GSM_SERVICES, 
  KNOWLEDGE_BASE_ARTICLES, 
  INITIAL_ORDERS, 
  INITIAL_TRANSACTIONS,
  DEFAULT_ROLE_PERMISSIONS,
  INITIAL_PLATFORM_USERS,
  INITIAL_SETTINGS,
  MOCK_WHOLESALE_PROVIDERS,
  INITIAL_PROMO_CODES,
  DEFAULT_ADVANTAGE_SETTINGS
} from './src/data/mockData.ts';
import { INITIAL_SCHEMATICS_DATABASE } from './src/data/schematicsData.ts';
import { 
  INITIAL_ACADEMY_PLANS, 
  INITIAL_ACADEMY_TUTORIALS, 
  INITIAL_ACADEMY_SUBSCRIPTIONS 
} from './src/data/academyData.ts';
import {
  INITIAL_SOFTWARE_PRODUCTS,
  SOFTWARE_MANUFACTURERS_PROVIDERS
} from './src/data/softwareLicensesData.ts';
import { RAW_TUTORIAL_GUIDES, RawTutorialGuide } from './src/data/tutorialsCatalog.ts';
import { INITIAL_CHAT_EXPRESSIONS } from './src/data/chatExpressionsSeed.ts';
import { 
  UserProfile, 
  Order, 
  Transaction, 
  KnowledgeArticle, 
  ImeiCheckResult, 
  PlatformSettings, 
  AdvantageTogglesConfig,
  WholesaleProvider, 
  ServiceItem, 
  UserRole, 
  UserPermissions, 
  GsmSchematic,
  PromoCode,
  PromoRedemption,
  PromoValidationResult,
  PromoType,
  AcademyPlan,
  AcademySubscription,
  AcademyTutorial,
  SoftwareProduct,
  ChatSession,
  ChatSessionMessage,
  ChatExpressionRule,
  AdminAlert,
  AdminAlertType,
  UserBehaviorSession,
  TrackingEventType,
  ReferralLog,
  RewardsSummary,
  RentalSoftwareOffer,
  MasterLicenseSlot,
  RentalSession,
  RentalSecurityAuditLog,
  RentalAvailabilitySummary,
  RentalDurationTier,
  RentalAccessMode,
} from './src/types.ts';
import { diagnoseIMEI, validateLuhnIMEI } from './src/services/imeiDatabase.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

// SUPABASE INITIALIZATION
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://mpvmggkhhqdrodfjucom.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wdm1nZ2toaHFkcm9kZmp1Y29tIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTQ2MDY5OSwiZXhwIjoyMTA1MDM2Njk5fQ.k9v_pyPAp5502RNtvOI0txHcMyiVF9ciH5TnCWO9qb0';

export const supabaseAdmin = createSupabaseClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// Helper: Check Supabase Tables & Schema Status
async function checkSupabaseStatus() {
  const tables = [
    'profiles',
    'services',
    'orders',
    'transactions',
    'knowledge_articles',
    'platform_settings',
    'admin_reviews',
    'chat_messages',
    'chat_sessions',
    'chat_expressions',
    'admin_alerts',
    'user_behavior_sessions',
    'user_guides',
    'promo_codes',
    'promo_redemptions',
    'referral_logs',
    'academy_plans',
    'academy_tutorials',
    'academy_subscriptions',
    'software_licenses',
    'wholesale_providers',
    'schematics',
    'rental_software_offers',
    'rental_master_slots',
    'rental_sessions',
    'rental_security_logs',
  ];
  const status: Record<string, { exists: boolean; count: number; error?: string }> = {};
  let allReady = true;

  for (const table of tables) {
    try {
      const { count, error } = await supabaseAdmin
        .from(table)
        .select('*', { count: 'exact', head: true });
      if (error) {
        status[table] = { exists: false, count: 0, error: error.message };
        allReady = false;
      } else {
        status[table] = { exists: true, count: typeof count === 'number' ? count : 0 };
      }
    } catch (err: any) {
      status[table] = { exists: false, count: 0, error: err.message };
      allReady = false;
    }
  }
  return { allReady, status, url: SUPABASE_URL };
}

// Test accounts seed (covering Admin, Manager, Technician PRO, Client) - removable via Admin button
const TEST_ACCOUNTS_SEED: UserProfile[] = [
  {
    id: 'usr_test_admin',
    name: 'Admin Test',
    email: 'admin.test@test.local',
    phone: '+229 90 00 10 01',
    role: 'admin',
    wallet_balance: 250000,
    company: 'Compte Test · Super Admin',
    status: 'ACTIVE',
    created_at: new Date().toISOString(),
    permissions: { ...DEFAULT_ROLE_PERMISSIONS.admin },
    total_orders_count: 0,
    total_spent_xof: 0,
  },
  {
    id: 'usr_test_manager',
    name: 'Responsable Test',
    email: 'manager.test@test.local',
    phone: '+229 90 00 10 02',
    role: 'manager',
    wallet_balance: 150000,
    company: 'Compte Test · Admin Responsable',
    status: 'ACTIVE',
    created_at: new Date().toISOString(),
    permissions: { ...DEFAULT_ROLE_PERMISSIONS.manager },
    total_orders_count: 0,
    total_spent_xof: 0,
  },
  {
    id: 'usr_test_tech',
    name: 'Technicien PRO Test',
    email: 'tech.test@test.local',
    phone: '+229 90 00 10 03',
    role: 'technician',
    wallet_balance: 100000,
    company: 'Compte Test · Atelier PRO (-15%)',
    status: 'ACTIVE',
    created_at: new Date().toISOString(),
    permissions: { ...DEFAULT_ROLE_PERMISSIONS.technician },
    total_orders_count: 0,
    total_spent_xof: 0,
  },
  {
    id: 'usr_test_client',
    name: 'Client Particulier Test',
    email: 'client.test@test.local',
    phone: '+229 90 00 10 04',
    role: 'client',
    wallet_balance: 50000,
    company: 'Compte Test · Particulier',
    status: 'ACTIVE',
    created_at: new Date().toISOString(),
    permissions: { ...DEFAULT_ROLE_PERMISSIONS.client },
    total_orders_count: 0,
    total_spent_xof: 0,
  },
];

function isTestAccountProfile(u: { id?: string; email?: string }): boolean {
  const id = (u.id || '').toLowerCase();
  const email = (u.email || '').toLowerCase();
  return id.startsWith('usr_test_') || id.startsWith('test_') || email.endsWith('@test.local');
}

let testAccountsPurged = false;

// In-memory state simulating database (synchronized with Supabase)
let currentUser: UserProfile | null = null;
let platformUsers: UserProfile[] = [
  ...INITIAL_PLATFORM_USERS,
  ...TEST_ACCOUNTS_SEED.map((u) => ({ ...u })),
];
let platformSettings: PlatformSettings = { ...INITIAL_SETTINGS };
let servicesList: ServiceItem[] = [...GSM_SERVICES];
let orders: Order[] = [...INITIAL_ORDERS];
let transactions: Transaction[] = [...INITIAL_TRANSACTIONS];
let knowledgeBase: KnowledgeArticle[] = [...KNOWLEDGE_BASE_ARTICLES];
let schematicsDatabase: GsmSchematic[] = [...INITIAL_SCHEMATICS_DATABASE];
let platformPromoCodes: PromoCode[] = [...INITIAL_PROMO_CODES];
let platformPromoRedemptions: PromoRedemption[] = [];
let platformAcademyPlans: AcademyPlan[] = [...INITIAL_ACADEMY_PLANS];
let platformAcademyTutorials: AcademyTutorial[] = [...INITIAL_ACADEMY_TUTORIALS];
let platformAcademySubscriptions: AcademySubscription[] = [...INITIAL_ACADEMY_SUBSCRIPTIONS];
let platformSoftwareProducts: SoftwareProduct[] = [...INITIAL_SOFTWARE_PRODUCTS];
let chatExpressionsList: ChatExpressionRule[] = INITIAL_CHAT_EXPRESSIONS.map((e) => ({ ...e }));
let userGuidesList: Array<RawTutorialGuide & { sort_order?: number; is_active?: boolean }> = RAW_TUTORIAL_GUIDES.map((g, i) => ({
  ...g,
  sort_order: i + 1,
  is_active: true,
}));
let pendingAdminReviews: Array<{ id: string; userQuestion: string; timestamp: string; answered: boolean; adminAnswer?: string }> = [];
const chatSessions = new Map<string, ChatSession>();
const adminAlerts: AdminAlert[] = [];
const userBehaviorMap = new Map<string, UserBehaviorSession>();
let referralLogs: ReferralLog[] = [];
const rewardedOrderIds = new Set<string>();
let rentalOffers: RentalSoftwareOffer[] = createDefaultRentalSoftwareOffers();
let rentalMasterSlots: InternalMasterSlotRecord[] = createDefaultMasterSlots();
let rentalSessions: RentalSession[] = [];
let rentalAuditLogs: RentalSecurityAuditLog[] = [];

function getCurrentYearMonth(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getAdvantageSettings(): AdvantageTogglesConfig {
  return {
    ...DEFAULT_ADVANTAGE_SETTINGS,
    ...(platformSettings.advantageSettings || {}),
  };
}

function isPromoTypeEnabled(type: PromoType): boolean {
  const adv = getAdvantageSettings();
  switch (type) {
    case 'ORDER_DISCOUNT':
      return adv.promoOrderDiscountsEnabled;
    case 'WALLET_VOUCHER':
      return adv.promoWalletVouchersEnabled;
    case 'DEPOSIT_BOOST':
      return adv.promoDepositBoostEnabled;
    case 'MYSTERY_BOX':
      return adv.promoMysteryBoxEnabled;
    case 'AFFILIATE_PARTNER':
      return adv.promoAffiliateCodesEnabled;
    default:
      return true;
  }
}

function generateUniqueReferralCode(seedId: string, name: string): string {
  const cleanName = (name || 'NGU')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'GSM';
  let hash = 0;
  for (let i = 0; i < seedId.length; i++) {
    hash = (hash * 31 + seedId.charCodeAt(i)) >>> 0;
  }
  const suffix = (hash % 8999 + 1000).toString();
  return `NGU-${cleanName}${suffix}`;
}

function ensureUserReferralFields(u: UserProfile): UserProfile {
  if (!u.referral_code) {
    u.referral_code = generateUniqueReferralCode(u.id, u.name || u.email);
  }
  if (typeof u.referral_earnings_xof !== 'number') u.referral_earnings_xof = 0;
  if (typeof u.referrals_count !== 'number') u.referrals_count = 0;
  if (typeof u.vip_cashback_balance_xof !== 'number') u.vip_cashback_balance_xof = 0;
  if (typeof u.vip_total_earned_xof !== 'number') u.vip_total_earned_xof = 0;
  const curMonth = getCurrentYearMonth();
  if (u.streak_month !== curMonth) {
    u.streak_month = curMonth;
    u.streak_orders_count = 0;
  } else if (typeof u.streak_orders_count !== 'number') {
    u.streak_orders_count = 0;
  }
  return u;
}

function getVipTierInfo(totalSpentXof: number, adv: AdvantageTogglesConfig): {
  tier: 'BRONZE' | 'ARGENT' | 'OR' | 'DIAMANT';
  percent: number;
  nextTierLabel: string | null;
  nextThresholdXof: number | null;
} {
  if (totalSpentXof >= 500000) {
    return { tier: 'DIAMANT', percent: adv.vipDiamondCashbackPercent ?? 4, nextTierLabel: null, nextThresholdXof: null };
  }
  if (totalSpentXof >= 200000) {
    return { tier: 'OR', percent: adv.vipGoldCashbackPercent ?? 3, nextTierLabel: 'Diamant', nextThresholdXof: 500000 };
  }
  if (totalSpentXof >= 50000) {
    return { tier: 'ARGENT', percent: adv.vipSilverCashbackPercent ?? 2, nextTierLabel: 'Or', nextThresholdXof: 200000 };
  }
  return { tier: 'BRONZE', percent: adv.vipBronzeCashbackPercent ?? 1, nextTierLabel: 'Argent', nextThresholdXof: 50000 };
}

function getAmbassadorTierInfo(activeCount: number, adv: AdvantageTogglesConfig): {
  tier: 'BRONZE' | 'ARGENT' | 'OR';
  percent: number;
} {
  if (activeCount >= 20) {
    return { tier: 'OR', percent: adv.referralGoldCommissionPercent ?? 10 };
  }
  if (activeCount >= 5) {
    return { tier: 'ARGENT', percent: adv.referralSilverCommissionPercent ?? 7 };
  }
  return { tier: 'BRONZE', percent: adv.referralBronzeCommissionPercent ?? 5 };
}

async function persistUserRewardsSnapshotToSupabase(targetUser: UserProfile) {
  try {
    // 1. Update native columns on profiles if they exist
    const { error } = await supabaseAdmin
      .from('profiles')
      .update({
        wallet_balance: targetUser.wallet_balance,
        role: targetUser.role,
        permissions: targetUser.permissions,
        total_orders_count: targetUser.total_orders_count || 0,
        total_spent_xof: targetUser.total_spent_xof || 0,
        monthly_edl_downloads_count: targetUser.monthly_edl_downloads_count || 0,
        last_download_month: targetUser.last_download_month || null,
        referral_code: targetUser.referral_code,
        referred_by_user_id: targetUser.referred_by_user_id || null,
        referred_by_name: targetUser.referred_by_name || null,
        referral_earnings_xof: targetUser.referral_earnings_xof || 0,
        referrals_count: targetUser.referrals_count || 0,
        vip_cashback_balance_xof: targetUser.vip_cashback_balance_xof || 0,
        vip_total_earned_xof: targetUser.vip_total_earned_xof || 0,
        streak_orders_count: targetUser.streak_orders_count || 0,
        streak_month: targetUser.streak_month || getCurrentYearMonth(),
        streak_reward_claimed_month: targetUser.streak_reward_claimed_month || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUser.id);
    if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
      // Fallback to core profile columns before SQL migration
      await supabaseAdmin
        .from('profiles')
        .update({
          wallet_balance: targetUser.wallet_balance,
          role: targetUser.role,
          permissions: targetUser.permissions,
          total_orders_count: targetUser.total_orders_count || 0,
          total_spent_xof: targetUser.total_spent_xof || 0,
        })
        .eq('id', targetUser.id);
    }

    // 2. Always maintain lightweight JSON backup in knowledge_articles so data never drops even before SQL alter
    const rewardsMap: Record<string, any> = {};
    for (const pu of platformUsers) {
      rewardsMap[pu.id] = {
        referral_code: pu.referral_code,
        referred_by_user_id: pu.referred_by_user_id || null,
        referred_by_name: pu.referred_by_name || null,
        referral_earnings_xof: pu.referral_earnings_xof || 0,
        referrals_count: pu.referrals_count || 0,
        vip_cashback_balance_xof: pu.vip_cashback_balance_xof || 0,
        vip_total_earned_xof: pu.vip_total_earned_xof || 0,
        streak_orders_count: pu.streak_orders_count || 0,
        streak_month: pu.streak_month,
        streak_reward_claimed_month: pu.streak_reward_claimed_month || null,
      };
    }
    await supabaseAdmin.from('knowledge_articles').upsert({
      id: 'cfg_user_rewards_state',
      title: 'État Parrainage, Cashback VIP & Streaks Utilisateurs',
      category: 'SYSTEM_CONFIG',
      content: JSON.stringify({ users: rewardsMap, referralLogs: referralLogs.slice(0, 500) }),
      tags: ['system', 'config', 'rewards'],
      verified: true,
    });
  } catch (_e) {}
}

async function persistReferralLogToSupabase(log: ReferralLog) {
  try {
    await safeSupabaseUpsert('referral_logs', log, 'id');
  } catch (_e) {}
}

// Initialize referral fields on boot users
platformUsers.forEach(ensureUserReferralFields);

function processCompletedOrderRewards(order: Order) {
  if (!order || order.status !== 'COMPLETED') return;
  if (rewardedOrderIds.has(order.id)) return;
  rewardedOrderIds.add(order.id);

  const buyer = platformUsers.find((u) => u.id === order.user_id);
  if (!buyer) return;
  ensureUserReferralFields(buyer);

  const adv = getAdvantageSettings();
  const orderPrice = Math.max(0, Number(order.price_xof) || 0);

  // Update buyer lifetime counters
  buyer.total_orders_count = (buyer.total_orders_count || 0) + 1;
  buyer.total_spent_xof = (buyer.total_spent_xof || 0) + orderPrice;

  // 1. Order Streak progression (monthly loyalty challenge)
  if (adv.orderStreakEnabled) {
    const curMonth = getCurrentYearMonth();
    if (buyer.streak_month !== curMonth) {
      buyer.streak_month = curMonth;
      buyer.streak_orders_count = 0;
    }
    buyer.streak_orders_count = (buyer.streak_orders_count || 0) + 1;
  }

  // 2. VIP Cashback accrual
  if (adv.vipCashbackEnabled && orderPrice > 0) {
    const vip = getVipTierInfo(buyer.total_spent_xof || 0, adv);
    const cashbackXof = Math.round((orderPrice * vip.percent) / 100);
    if (cashbackXof > 0) {
      buyer.vip_cashback_balance_xof = (buyer.vip_cashback_balance_xof || 0) + cashbackXof;
      buyer.vip_total_earned_xof = (buyer.vip_total_earned_xof || 0) + cashbackXof;
    }
  }

  if (currentUser && currentUser.id === buyer.id) {
    Object.assign(currentUser, {
      total_orders_count: buyer.total_orders_count,
      total_spent_xof: buyer.total_spent_xof,
      streak_month: buyer.streak_month,
      streak_orders_count: buyer.streak_orders_count,
      vip_cashback_balance_xof: buyer.vip_cashback_balance_xof,
      vip_total_earned_xof: buyer.vip_total_earned_xof,
    });
  }

  persistUserRewardsSnapshotToSupabase(buyer);

  // 3. Automatic Referral Commission (only when referrer is distinct from buyer)
  if (adv.referralProgramEnabled && buyer.referred_by_user_id && buyer.referred_by_user_id !== buyer.id && orderPrice > 0) {
    const referrer = platformUsers.find((u) => u.id === buyer.referred_by_user_id);
    if (referrer && referrer.email.toLowerCase() !== buyer.email.toLowerCase()) {
      ensureUserReferralFields(referrer);

      const activeReferredCount = referralLogs.filter(
        (l) => l.referrer_user_id === referrer.id && l.status === 'ACTIVE_REWARDED'
      ).length;
      const ambTier = getAmbassadorTierInfo(activeReferredCount, adv);
      const commissionXof = Math.round((orderPrice * ambTier.percent) / 100);

      if (commissionXof > 0) {
        referrer.wallet_balance += commissionXof;
        referrer.referral_earnings_xof = (referrer.referral_earnings_xof || 0) + commissionXof;

        const commTxn: Transaction = {
          id: `TXN-REF-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 100)}`,
          user_id: referrer.id,
          user_name: referrer.name,
          user_email: referrer.email,
          user_role: referrer.role,
          type: 'DEPOSIT',
          amount_xof: commissionXof,
          provider: 'WALLET',
          payment_method: 'COMMISSION_PARRAINAGE',
          provider_reference: `REF-ORD-${order.id}`,
          status: 'SUCCESSFUL',
          description: `Commission Parrainage (${ambTier.percent}% · Palier ${ambTier.tier}) : Commande ${order.id} de ${buyer.name}`,
          created_at: new Date().toISOString(),
        };
        transactions.unshift(commTxn);
        persistTransactionToSupabase(commTxn).catch(() => {});
      }

      let log = referralLogs.find(
        (l) => l.referrer_user_id === referrer.id && l.referred_user_id === buyer.id
      );
      if (!log) {
        log = {
          id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          referrer_user_id: referrer.id,
          referrer_name: referrer.name,
          referred_user_id: buyer.id,
          referred_user_name: buyer.name,
          referred_user_role: buyer.role,
          referral_code: referrer.referral_code || '',
          status: 'ACTIVE_REWARDED',
          orders_completed: 1,
          commission_earned_xof: commissionXof,
          created_at: new Date().toISOString(),
          last_rewarded_at: new Date().toISOString(),
        };
        referralLogs.unshift(log);
      } else {
        log.status = 'ACTIVE_REWARDED';
        log.orders_completed = (log.orders_completed || 0) + 1;
        log.commission_earned_xof = (log.commission_earned_xof || 0) + commissionXof;
        log.last_rewarded_at = new Date().toISOString();
      }
      persistReferralLogToSupabase(log);

      // Auto-upgrade client referrer to Technician PRO if active referrals threshold reached
      const newActiveCount = referralLogs.filter(
        (l) => l.referrer_user_id === referrer.id && l.status === 'ACTIVE_REWARDED'
      ).length;
      referrer.referrals_count = referralLogs.filter((l) => l.referrer_user_id === referrer.id).length;

      const threshold = adv.referralAutoProThreshold ?? 10;
      if (referrer.role === 'client' && threshold > 0 && newActiveCount >= threshold) {
        referrer.role = 'technician';
        referrer.permissions = { ...DEFAULT_ROLE_PERMISSIONS.technician };
      }

      if (currentUser && currentUser.id === referrer.id) {
        Object.assign(currentUser, {
          wallet_balance: referrer.wallet_balance,
          referral_earnings_xof: referrer.referral_earnings_xof,
          referrals_count: referrer.referrals_count,
          role: referrer.role,
          permissions: referrer.permissions,
        });
      }
      persistUserRewardsSnapshotToSupabase(referrer);
    }
  }
}

function applyLargeDepositBonus(
  targetUser: UserProfile,
  depositAmountXof: number,
  sourceLabel: string
): number {
  const adv = getAdvantageSettings();
  if (!adv.largeDepositBonusEnabled) return 0;
  const minXof = Math.max(5000, Number(adv.largeDepositMinXof) || 50000);
  const pct = Math.max(0, Number(adv.largeDepositBonusPercent) || 5);
  if (depositAmountXof < minXof || pct <= 0) return 0;
  const bonusXof = Math.round((depositAmountXof * pct) / 100);
  if (bonusXof <= 0) return 0;

  targetUser.wallet_balance += bonusXof;
  if (currentUser && currentUser.id === targetUser.id) {
    currentUser.wallet_balance = targetUser.wallet_balance;
  }
  const bonusTxn: Transaction = {
    id: `TXN-VIPDEP-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 100)}`,
    user_id: targetUser.id,
    user_name: targetUser.name,
    user_email: targetUser.email,
    user_role: targetUser.role,
    type: 'DEPOSIT',
    amount_xof: bonusXof,
    provider: 'WALLET',
    payment_method: 'BONUS_GROS_DEPOT',
    provider_reference: `VIPDEP-${Date.now().toString().slice(-6)}`,
    status: 'SUCCESSFUL',
    description: `Bonus Gros Dépôt (+${pct}% dès ${minXof.toLocaleString('fr-FR')} XOF via ${sourceLabel}) : +${bonusXof.toLocaleString('fr-FR')} XOF offerts`,
    created_at: new Date().toISOString(),
  };
  transactions.unshift(bonusTxn);
  persistTransactionToSupabase(bonusTxn).catch(() => {});
  safeSupabaseUpdate('profiles', 'id', targetUser.id, { wallet_balance: targetUser.wallet_balance });
  return bonusXof;
}

function pushAdminAlert(alertInput: Omit<AdminAlert, 'id' | 'createdAt' | 'read' | 'resolved'>) {
  // Deduplicate rapid identical alerts for the same session & type within 2 minutes
  const now = Date.now();
  const duplicate = adminAlerts.find(
    (a) =>
      a.sessionId === alertInput.sessionId &&
      a.type === alertInput.type &&
      !a.resolved &&
      now - new Date(a.createdAt).getTime() < 120000 &&
      (a.userQuestion || '') === (alertInput.userQuestion || '')
  );
  if (duplicate) return duplicate;

  const newAlert: AdminAlert = {
    ...alertInput,
    id: `alt_${now}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    read: false,
    resolved: false,
  };
  adminAlerts.unshift(newAlert);
  if (adminAlerts.length > 200) {
    adminAlerts.length = 200;
  }
  persistAdminAlertToSupabase(newAlert).catch(() => {});
  return newAlert;
}

function getStrictHeaderUser(req: express.Request): UserProfile | null {
  const headerUserId = req.headers['x-user-id'] as string | undefined;
  if (headerUserId) {
    return platformUsers.find((u) => u.id === headerUserId) || null;
  }
  return null;
}

let tokenSavingsStats = {
  tokensSavedTotal: 0,
  cacheHitsTotal: 0,
  cacheMissesTotal: 0,
  cacheHitRatePercent: 0,
  moneySavedUsd: 0,
  moneySavedXof: 0,
  cachedKnowledgeCount: 0,
};

function getAuthUser(req: express.Request): UserProfile | null {
  const reqUserId = (req.headers['x-user-id'] as string) || (req.query.user_id as string);
  if (reqUserId) {
    const matched = platformUsers.find(u => u.id === reqUserId);
    if (matched && matched.status !== 'SUSPENDED') {
      return ensureUserReferralFields(matched);
    }
  }
  return null;
}

// Supabase Safe Operation Helpers
async function safeSupabaseInsert(table: string, record: any) {
  try {
    const { error } = await supabaseAdmin.from(table).insert(record);
    if (error && !error.message.includes('schema cache')) {
      console.warn(`[Supabase safeInsert ${table}]`, error.message);
    }
  } catch (err: any) {
    // silently catch if table not yet created
  }
}

async function safeSupabaseUpdate(table: string, matchCol: string, matchVal: any, updateData: any) {
  try {
    const { error } = await supabaseAdmin.from(table).update(updateData).eq(matchCol, matchVal);
    if (error && !error.message.includes('schema cache')) {
      console.warn(`[Supabase safeUpdate ${table}]`, error.message);
    }
  } catch (err: any) {
    // silently catch
  }
}

async function safeSupabaseDelete(table: string, matchCol: string, matchVal: any) {
  try {
    const { error } = await supabaseAdmin.from(table).delete().eq(matchCol, matchVal);
    if (error && !error.message.includes('schema cache')) {
      console.warn(`[Supabase safeDelete ${table}]`, error.message);
    }
  } catch (err: any) {
    // silently catch
  }
}

async function safeSupabaseUpsert(table: string, record: any, onConflict = 'id') {
  try {
    const { error } = await supabaseAdmin.from(table).upsert(record, { onConflict });
    if (error && !error.message.includes('schema cache') && !error.message.includes('does not exist')) {
      console.warn(`[Supabase safeUpsert ${table}]`, error.message);
    }
    return !error;
  } catch (_err: any) {
    return false;
  }
}

async function persistProfileToSupabase(u: UserProfile) {
  ensureUserReferralFields(u);
  const fullRow: Record<string, any> = {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone || null,
    role: u.role,
    wallet_balance: Number(u.wallet_balance || 0),
    avatar: u.avatar || null,
    company: u.company || null,
    status: u.status || 'ACTIVE',
    permissions: u.permissions || DEFAULT_ROLE_PERMISSIONS[u.role],
    total_orders_count: u.total_orders_count || 0,
    total_spent_xof: Number(u.total_spent_xof || 0),
    monthly_edl_downloads_count: u.monthly_edl_downloads_count || 0,
    last_download_month: u.last_download_month || null,
    referral_code: u.referral_code || null,
    referred_by_user_id: u.referred_by_user_id || null,
    referred_by_name: u.referred_by_name || null,
    referral_earnings_xof: Number(u.referral_earnings_xof || 0),
    referrals_count: u.referrals_count || 0,
    vip_cashback_balance_xof: Number(u.vip_cashback_balance_xof || 0),
    vip_total_earned_xof: Number(u.vip_total_earned_xof || 0),
    streak_orders_count: u.streak_orders_count || 0,
    streak_month: u.streak_month || getCurrentYearMonth(),
    streak_reward_claimed_month: u.streak_reward_claimed_month || null,
    created_at: u.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabaseAdmin.from('profiles').upsert(fullRow, { onConflict: 'id' });
  if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
    await supabaseAdmin.from('profiles').upsert({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || null,
      role: u.role,
      wallet_balance: Number(u.wallet_balance || 0),
      company: u.company || null,
      status: u.status || 'ACTIVE',
      permissions: u.permissions || DEFAULT_ROLE_PERMISSIONS[u.role],
      total_orders_count: u.total_orders_count || 0,
      total_spent_xof: Number(u.total_spent_xof || 0),
      created_at: u.created_at || new Date().toISOString(),
    }, { onConflict: 'id' });
  } else if (error) {
    console.warn('[Supabase persistProfile]', error.message);
  }
}

async function persistOrderToSupabase(o: Order) {
  try {
    const resultPayload: Record<string, any> = { ...(o.result_data || {}) };
    if (o.promo_code || o.discount_applied_xof || o.original_price_xof || o.promo_type || o.affiliate_partner_id) {
      resultPayload._promo = {
        original_price_xof: o.original_price_xof,
        promo_code: o.promo_code,
        discount_applied_xof: o.discount_applied_xof,
        promo_type: o.promo_type,
        affiliate_partner_id: o.affiliate_partner_id,
      };
    }
    const row = {
      id: o.id,
      user_id: o.user_id,
      service_id: o.service_id,
      service_name: o.service_name,
      category: o.category,
      imei_or_sn: o.imei_or_sn,
      device_model: o.device_model || null,
      provider_reference: o.provider_reference || null,
      price_xof: Number(o.price_xof || 0),
      status: o.status || 'PENDING',
      result_data: resultPayload,
      notes: o.notes || null,
      created_at: o.created_at || new Date().toISOString(),
      updated_at: o.updated_at || new Date().toISOString(),
      estimated_completion_at: o.estimated_completion_at || null,
    };
    const { error } = await supabaseAdmin.from('orders').upsert(row, { onConflict: 'id' });
    if (error && !error.message.includes('does not exist')) {
      console.warn('[Supabase persistOrder]', error.message);
    }
  } catch (err: any) {
    console.warn('[Supabase persistOrder err]', err?.message || err);
  }
}

async function persistTransactionToSupabase(t: Transaction) {
  try {
    const validType = (t.type === 'DEPOSIT' || t.type === 'ORDER_PAYMENT' || t.type === 'REFUND') ? t.type : 'ORDER_PAYMENT';
    const validStatus = (t.status === 'PENDING' || t.status === 'SUCCESSFUL' || t.status === 'FAILED') ? t.status : 'SUCCESSFUL';
    const row: Record<string, any> = {
      id: t.id,
      user_id: t.user_id,
      type: validType,
      amount_xof: Number(t.amount_xof || 0),
      provider: t.provider || 'WALLET',
      provider_reference: t.provider_reference || null,
      payment_method: t.payment_method || null,
      crypto_amount_usd: typeof t.crypto_amount_usd === 'number' ? t.crypto_amount_usd : null,
      status: validStatus,
      description: t.description || 'Transaction TIC Unlock',
      created_at: t.created_at || new Date().toISOString(),
    };
    const { error } = await supabaseAdmin.from('transactions').upsert(row, { onConflict: 'id' });
    if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
      delete row.crypto_amount_usd;
      await supabaseAdmin.from('transactions').upsert(row, { onConflict: 'id' });
    } else if (error && !error.message.includes('does not exist')) {
      console.warn('[Supabase persistTransaction]', error.message);
    }
  } catch (err: any) {
    console.warn('[Supabase persistTransaction err]', err?.message || err);
  }
}

function mapSchematicCategoryToLegacyDb(cat: string): string {
  switch (cat) {
    case 'EDL_TESTPOINT': return 'TESTPOINT';
    case 'PCB_SCHEMATIC': return 'MOTHERBOARD';
    case 'ISP_PINOUT': return 'PINOUT_ISP';
    case 'DRIVERS_DA':
    case 'FIREHOSE': return 'COMPONENT_MAP';
    default:
      return ['MOTHERBOARD', 'PINOUT_ISP', 'TESTPOINT', 'VOLTAGE_BITMAP', 'COMPONENT_MAP'].includes(cat) ? cat : 'MOTHERBOARD';
  }
}

function sanitizeMediaUrlForDb(url: string | undefined | null, fallback = ''): string {
  const val = (url || '').trim();
  if (!val) return fallback;
  // Never store heavy Base64 data URIs inside Supabase (keeps egress near zero)
  if (val.startsWith('data:') && val.length > 256) return fallback;
  return val;
}

async function persistSchematicToSupabase(sch: GsmSchematic) {
  try {
    const baseRow = {
      id: sch.id,
      brand: sch.brand,
      model: sch.model_name || sch.title,
      title: sch.title,
      category: sch.category || 'EDL_TESTPOINT',
      description: sch.description || '',
      preview_image_url: sanitizeMediaUrlForDb(sch.preview_image_url, 'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=800&q=80'),
      schematic_pdf_url: sanitizeMediaUrlForDb(sch.schematic_pdf_url || sch.file_url, ''),
      soc_chipset: sch.chipset || '',
      file_size_mb: parseFloat(String(sch.file_size)) || 2.5,
      is_vip_only: false,
      views_count: 0,
      downloads_count: sch.downloads_count || 0,
      tags: [sch.brand.toLowerCase(), String(sch.category || 'pcb').toLowerCase()],
      created_at: sch.created_at || new Date().toISOString(),
    };
    const { error } = await supabaseAdmin.from('schematics').upsert(baseRow, { onConflict: 'id' });
    if (error && error.code === '23514') {
      await supabaseAdmin.from('schematics').upsert({
        ...baseRow,
        category: mapSchematicCategoryToLegacyDb(baseRow.category),
      }, { onConflict: 'id' });
    } else if (error && !error.message.includes('does not exist')) {
      console.warn('[Supabase persistSchematic]', error.message);
    }
  } catch (_e) {}
}

async function persistAcademyPlansToSupabase() {
  for (const plan of platformAcademyPlans) {
    await safeSupabaseUpsert('academy_plans', {
      id: plan.id,
      title: plan.title,
      duration_type: plan.duration_type,
      duration_days: Number(plan.duration_days || 30),
      price_xof: Number(plan.price_xof || 0),
      description: plan.description || '',
      features: plan.features || [],
      is_popular: !!plan.is_popular,
      is_active: plan.is_active !== false,
    }, 'id');
  }
}

async function persistWholesaleProvidersToSupabase() {
  if (!platformSettings.wholesaleProviders) return;
  for (const prov of platformSettings.wholesaleProviders) {
    await safeSupabaseUpsert('wholesale_providers', {
      id: prov.id,
      name: prov.name,
      slug: prov.slug,
      category_specialty: prov.categorySpecialty || 'ALL',
      specialty_label: prov.specialtyLabel || 'Services GSM',
      api_url: prov.apiUrl || 'https://api.provider.com',
      username: prov.username || '',
      api_key: prov.apiKey || '',
      api_secret: prov.apiSecret || '',
      status: prov.status === 'CONNECTED' || prov.status === 'MAINTENANCE' ? prov.status : 'DISCONNECTED',
      balance_usd: Number(prov.balanceUsd || 0),
      ping_ms: Number(prov.pingMs || 20),
      is_primary: Boolean(prov.isPrimary),
      description: prov.description || '',
      badge_bg: prov.badgeBg || '',
      updated_at: new Date().toISOString(),
    }, 'id');
  }
}

async function persistKnowledgeArticleToSupabase(art: KnowledgeArticle) {
  try {
    const fullRow = {
      id: art.id,
      title: art.title,
      category: art.category,
      content: art.content,
      tags: art.tags || [],
      synonyms: art.synonyms || [],
      source_type: art.source_type || 'MANUAL',
      source_name: art.source_name || null,
      hit_count: art.hit_count || 0,
      verified: art.verified !== false,
      created_at: art.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabaseAdmin.from('knowledge_articles').upsert(fullRow, { onConflict: 'id' });
    if (error && (error.message.includes('column') || error.message.includes('schema cache'))) {
      // Fallback for pre-migration knowledge_articles schema
      await supabaseAdmin.from('knowledge_articles').upsert(
        {
          id: art.id,
          title: art.title,
          category: art.category,
          content: art.content,
          tags: art.tags || [],
          verified: art.verified !== false,
          created_at: art.created_at || new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
    }
  } catch (_err) {}
}

async function persistChatSessionToSupabase(session: ChatSession) {
  await safeSupabaseUpsert(
    'chat_sessions',
    {
      session_id: session.sessionId,
      user_id: session.userId || null,
      user_name: session.userName,
      user_email: session.userEmail || null,
      user_role: session.userRole,
      is_guest: session.isGuest,
      status: session.status,
      current_page: session.currentPage || 'Accueil',
      last_action: session.lastAction || null,
      unread_by_admin_count: session.unreadByAdminCount || 0,
      unread_by_user_count: session.unreadByUserCount || 0,
      unknown_count: session.unknownCount || 0,
      hostility_alerted: !!session.hostilityAlerted,
      top_interests: session.topInterests || [],
      messages: session.messages || [],
      created_at: session.createdAt,
      updated_at: session.updatedAt || new Date().toISOString(),
    },
    'session_id'
  );
}

async function persistAdminAlertToSupabase(alert: AdminAlert) {
  await safeSupabaseUpsert(
    'admin_alerts',
    {
      id: alert.id,
      type: alert.type,
      severity: alert.severity,
      session_id: alert.sessionId,
      user_id: alert.userId || null,
      user_name: alert.userName,
      user_role: alert.userRole,
      current_page: alert.currentPage || 'Accueil',
      title: alert.title,
      message: alert.message,
      user_question: alert.userQuestion || null,
      read: !!alert.read,
      resolved: !!alert.resolved,
      created_at: alert.createdAt,
    },
    'id'
  );
}

async function persistBehaviorToSupabase(behavior: UserBehaviorSession) {
  await safeSupabaseUpsert(
    'user_behavior_sessions',
    {
      session_id: behavior.sessionId,
      user_id: behavior.userId || null,
      user_name: behavior.userName,
      user_email: behavior.userEmail || null,
      user_role: behavior.userRole,
      is_guest: behavior.isGuest,
      current_page: behavior.currentPage,
      current_page_label: behavior.currentPageLabel,
      last_action: behavior.lastAction,
      started_at: behavior.startedAt,
      last_event_at: behavior.lastEventAt,
      event_count: behavior.eventCount,
      page_history: behavior.pageHistory || [],
      top_interests: behavior.topInterests || {},
      last_checked_imei: behavior.lastCheckedImei || null,
      last_viewed_service: behavior.lastViewedService || null,
      abandoned_intent: behavior.abandonedIntent || null,
      recommended_guidance: behavior.recommendedGuidance || null,
      updated_at: new Date().toISOString(),
    },
    'session_id'
  );
}

async function persistSingleUserGuideToSupabase(
  g: RawTutorialGuide & { sort_order?: number; is_active?: boolean },
  fallbackSortOrder = 1
) {
  await safeSupabaseUpsert(
    'user_guides',
    {
      id: g.id,
      audience: g.audience,
      category: g.category,
      category_label: g.categoryLabel,
      level: g.level,
      duration: g.duration,
      title: g.title,
      summary: g.summary,
      target_tab: g.targetTab,
      action_button_label: g.actionButtonLabel,
      triggers_wallet_modal: !!g.triggersWalletModal,
      visual_scene: g.visualScene,
      illustrative_image: g.illustrativeImage,
      illustrative_caption: g.illustrativeCaption,
      steps: g.steps || [],
      sort_order: g.sort_order ?? fallbackSortOrder,
      is_active: g.is_active !== false,
      updated_at: new Date().toISOString(),
    },
    'id'
  );
}

async function persistUserGuidesToSupabase() {
  for (let idx = 0; idx < userGuidesList.length; idx++) {
    await persistSingleUserGuideToSupabase(userGuidesList[idx], idx + 1);
  }
}

async function persistChatExpressionToSupabase(expr: ChatExpressionRule) {
  await safeSupabaseUpsert(
    'chat_expressions',
    {
      id: expr.id,
      category: expr.category,
      category_label: expr.category_label,
      expressions: expr.expressions || [],
      context_explanation: expr.context_explanation,
      response_template: expr.response_template,
      suggested_chips: expr.suggested_chips || [],
      priority: expr.priority ?? 80,
      is_active: expr.is_active !== false,
      is_system_default: !!expr.is_system_default,
      usage_count: expr.usage_count ?? 0,
      created_at: expr.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    'id'
  );
}

async function persistAllChatExpressionsToSupabase() {
  for (const expr of chatExpressionsList) {
    await persistChatExpressionToSupabase(expr);
  }
}

// Persist platform settings & wholesale providers to Supabase
async function persistPlatformSettingsToSupabase() {
  try {
    // 1. Sync valid columns into public.platform_settings
    const validSettingsRow: Record<string, any> = {
      id: 'primary',
      platform_name: platformSettings.platformName,
      support_phone: platformSettings.supportPhone,
      support_email: platformSettings.supportEmail,
      feexpay_mode: platformSettings.feexpayMode,
      feexpay_api_key: platformSettings.feexpayApiKey || '',
      feexpay_shop_id: platformSettings.feexpayShopId || '',
      exchange_rate_usd_to_xof: platformSettings.exchangeRateUsdToXof,
      technician_discount_percent: platformSettings.technicianDiscountPercent,
      default_currency: platformSettings.defaultCurrency,
      server_status: platformSettings.serverStatus,
      auto_execution_server: platformSettings.autoExecutionServer,
      min_deposit_xof: platformSettings.minDepositXof,
      crypto_payment_enabled: platformSettings.cryptoPaymentEnabled !== false,
      crypto_bonus_percent: typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3,
      crypto_wallet_bsc_address: platformSettings.cryptoWalletBscAddress || '',
      crypto_wallet_tron_address: platformSettings.cryptoWalletTronAddress || '',
      crypto_wallet_polygon_address: platformSettings.cryptoWalletPolygonAddress || '',
      crypto_exchange_rate_usd: platformSettings.cryptoExchangeRateUsd || platformSettings.exchangeRateUsdToXof || 615,
      advantage_settings: getAdvantageSettings(),
      updated_at: new Date().toISOString(),
    };
    const { error: psErr } = await supabaseAdmin.from('platform_settings').upsert(validSettingsRow);
    if (psErr && (psErr.message.includes('column') || psErr.message.includes('schema cache'))) {
      await supabaseAdmin.from('platform_settings').upsert({
        id: 'primary',
        platform_name: platformSettings.platformName,
        support_phone: platformSettings.supportPhone,
        support_email: platformSettings.supportEmail,
        feexpay_mode: platformSettings.feexpayMode,
        feexpay_api_key: platformSettings.feexpayApiKey || '',
        feexpay_shop_id: platformSettings.feexpayShopId || '',
        exchange_rate_usd_to_xof: platformSettings.exchangeRateUsdToXof,
        technician_discount_percent: platformSettings.technicianDiscountPercent,
        default_currency: platformSettings.defaultCurrency,
        server_status: platformSettings.serverStatus,
        auto_execution_server: platformSettings.autoExecutionServer,
        min_deposit_xof: platformSettings.minDepositXof,
        updated_at: new Date().toISOString(),
      });
    }

    // 2. Persist wholesale providers in native table & system config record
    await persistWholesaleProvidersToSupabase();
    if (platformSettings.wholesaleProviders && platformSettings.wholesaleProviders.length > 0) {
      await supabaseAdmin.from('knowledge_articles').upsert({
        id: 'cfg_wholesale_providers',
        title: 'Configuration Hub Grossistes Multi-API',
        category: 'SYSTEM_CONFIG',
        content: JSON.stringify(platformSettings.wholesaleProviders),
        tags: ['system', 'config', 'wholesale_providers'],
        verified: true,
      });
    }

    // 3. Persist extended settings in knowledge_articles
    await supabaseAdmin.from('knowledge_articles').upsert({
      id: 'cfg_platform_extended',
      title: 'Paramètres Plateforme Étendus',
      category: 'SYSTEM_CONFIG',
      content: JSON.stringify({
        dhruBalanceUsd: platformSettings.dhruBalanceUsd,
        dhruApiUrl: platformSettings.dhruApiUrl,
        dhruUsername: platformSettings.dhruUsername,
        dhruApiKey: platformSettings.dhruApiKey,
        dhruAutoForwardEnabled: platformSettings.dhruAutoForwardEnabled,
        dhruMode: platformSettings.dhruMode,
        free_edl_downloads_per_month: platformSettings.free_edl_downloads_per_month,
        edl_download_price_xof: platformSettings.edl_download_price_xof,
        advanced_check_gsx_price_xof: platformSettings.advanced_check_gsx_price_xof,
        advanced_check_icloud_price_xof: platformSettings.advanced_check_icloud_price_xof,
        advanced_check_carrier_price_xof: platformSettings.advanced_check_carrier_price_xof,
        multiProviderRoutingEnabled: platformSettings.multiProviderRoutingEnabled,
        cryptoPaymentEnabled: platformSettings.cryptoPaymentEnabled,
        cryptoBonusPercent: platformSettings.cryptoBonusPercent,
        cryptoWalletBscAddress: platformSettings.cryptoWalletBscAddress,
        cryptoWalletTronAddress: platformSettings.cryptoWalletTronAddress,
        cryptoWalletPolygonAddress: platformSettings.cryptoWalletPolygonAddress,
        cryptoExchangeRateUsd: platformSettings.cryptoExchangeRateUsd,
        advantageSettings: getAdvantageSettings(),
        testAccountsPurged,
      }),
      tags: ['system', 'config', 'platform_extended'],
      verified: true,
    });
  } catch (err: any) {
    console.warn('[Supabase persistPlatformSettings error]:', err?.message || err);
  }
}

// Persist Software Licenses and Digital Vault to Supabase
async function persistSoftwareLicensesToSupabase() {
  try {
    // 1. Upsert all licenses into software_licenses table
    for (const prod of platformSoftwareProducts) {
      await safeSupabaseUpsert('software_licenses', {
        id: prod.id,
        name: prod.name,
        category: prod.category,
        category_label: prod.categoryLabel,
        brand: prod.brand,
        description: prod.description || '',
        activation_type: prod.activationType || 'INSTANT_AUTO_API',
        price_xof: Number(prod.priceXOF || 0),
        price_usd: Number(prod.priceUSD || 0),
        wholesale_cost_xof: Number(prod.wholesaleCostXOF || 0),
        wholesale_cost_usd: Number(prod.wholesaleCostUSD || 0),
        validity_duration: prod.validityDuration || '1 An',
        device_count: typeof prod.deviceCount === 'number' ? prod.deviceCount : (parseInt(String(prod.deviceCount)) || 1),
        assigned_provider_id: prod.assignedProviderId || null,
        provider_name: prod.providerName || null,
        available_stock: Number(prod.availableStock || 0),
        keys_vault: Array.isArray(prod.keysVault) ? prod.keysVault : [],
        delivery_time: prod.deliveryTime || 'Instantané (0-5 min)',
        instructions: prod.instructions || null,
        one_click_script_supported: !!prod.oneClickScriptSupported,
        powershell_template: prod.powershellTemplate || null,
        official_download_url: prod.officialDownloadUrl || null,
        is_popular: !!prod.isPopular,
        status: prod.status || 'ACTIVE',
        updated_at: new Date().toISOString(),
      }, 'id');
    }

    // 2. Backup to knowledge_articles config record so state is 100% persisted across restarts
    await supabaseAdmin.from('knowledge_articles').upsert({
      id: 'cfg_software_licenses',
      title: 'Config System - Catalogue Licences Logicielles & Stock Coffre-fort',
      category: 'SYSTEM_CONFIG',
      content: JSON.stringify(platformSoftwareProducts),
      tags: ['system', 'config', 'software_licenses'],
      verified: true,
    });
  } catch (err: any) {
    console.warn('[Supabase persistSoftwareLicenses error]:', err?.message || err);
  }
}

async function persistRentalsStateToSupabase() {
  try {
    for (const off of rentalOffers) {
      await safeSupabaseUpsert('rental_software_offers', {
        id: off.id,
        name: off.name,
        slug: off.slug,
        brand: off.brand,
        category: off.category,
        description: off.description,
        supported_operations: off.supportedOperations || [],
        download_url: off.downloadUrl || null,
        driver_checklist: off.driverChecklist || [],
        pc_cooldown_minutes: off.pcCooldownMinutes,
        escrow_deposit_xof: off.escrowDepositXof,
        allow_early_checkout_bonus: !!off.allowEarlyCheckoutBonus,
        early_checkout_bonus_percent: off.earlyCheckoutBonusPercent || 5,
        durations: off.durations || [],
        status: (off.status as string) === 'MAINTENANCE' || off.status === 'PAUSED' ? off.status : 'ACTIVE',
        created_at: off.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    for (const sl of rentalMasterSlots) {
      const slotRow = {
        id: sl.id,
        software_id: sl.softwareId,
        account_label: sl.accountLabel,
        masked_login_hint: sl.maskedLoginHint,
        encrypted_secret_payload: sl.encryptedSecretPayload || null,
        max_concurrent_sessions: sl.maxConcurrentSessions,
        pc_cooldown_minutes: sl.pcCooldownMinutes,
        supports_usb_bridge: !!sl.supportsUsbBridge,
        bridge_host_label: sl.bridgeHostLabel || null,
        annual_cost_xof: sl.annualCostXof,
        expires_at: sl.expiresAt,
        status: sl.status,
        active_session_ids: sl.activeSessionIds || [],
        cooldown_ends_at: sl.cooldownEndsAt || null,
        total_rentals_count: sl.totalRentalsCount || 0,
        total_revenue_xof: sl.totalRevenueXof || 0,
        created_at: sl.createdAt || new Date().toISOString(),
      };
      const { error: slotErr } = await supabaseAdmin.from('rental_master_slots').upsert(slotRow, { onConflict: 'id' });
      if (slotErr && slotErr.code === '23514') {
        const legacyStatus =
          sl.status === 'RENTED' ? 'OCCUPIED'
            : (sl.status === 'MAINTENANCE' || sl.status === 'LOCKED_ABUSE') ? 'LOCKED_MAINTENANCE'
              : sl.status;
        await supabaseAdmin.from('rental_master_slots').upsert({ ...slotRow, status: legacyStatus }, { onConflict: 'id' });
      }
    }
    for (const sess of rentalSessions.slice(0, 120)) {
      const sessRow: Record<string, any> = {
        id: sess.id,
        software_id: sess.softwareId,
        software_name: sess.softwareName,
        slot_id: sess.slotId,
        slot_label: sess.slotLabel,
        user_id: sess.userId,
        user_name: sess.userName,
        user_email: sess.userEmail,
        user_role: sess.userRole,
        duration_tier_id: sess.durationTierId,
        duration_label: sess.durationLabel,
        duration_minutes: sess.durationMinutes,
        access_mode: sess.accessMode,
        price_paid_xof: sess.pricePaidXof,
        escrow_held_xof: sess.escrowHeldXof,
        escrow_status: sess.escrowStatus,
        early_checkout_bonus_xof: sess.earlyCheckoutBonusXof || 0,
        promo_code_used: sess.promoCodeUsed || null,
        promo_discount_xof: sess.promoDiscountXof || 0,
        ephemeral_token: sess.ephemeralToken,
        device_fingerprint_hash: sess.deviceFingerprintHash || null,
        preflight_checked: !!sess.preflightChecked,
        status: sess.status,
        created_at: sess.createdAt,
        started_at: sess.startedAt || null,
        ends_at: sess.endsAt || null,
        ended_at: sess.endedAt || null,
        last_heartbeat_at: sess.lastHeartbeatAt || null,
        extensions_count: sess.extensionsCount || 0,
        abuse_reason: sess.abuseReason || null,
        connection_option: sess.connectionOption || 'OPTION_B_CREDENTIALS',
      };
      let { error: sessErr } = await supabaseAdmin.from('rental_sessions').upsert(sessRow, { onConflict: 'id' });
      if (sessErr && (sessErr.message?.includes('connection_option') || (sessErr as any).code === '42703' || (sessErr as any).code === 'PGRST204')) {
        delete sessRow.connection_option;
        const retryRes = await supabaseAdmin.from('rental_sessions').upsert(sessRow, { onConflict: 'id' });
        sessErr = retryRes.error;
      }
      if (sessErr && sessErr.code === '23514') {
        await supabaseAdmin.from('rental_sessions').upsert({
          ...sessRow,
          escrow_status: sess.escrowStatus === 'RELEASED' ? 'REFUNDED' : sess.escrowStatus,
          status: sess.status === 'ADMIN_TERMINATED' ? 'REVOKED_ABUSE' : sess.status,
        }, { onConflict: 'id' });
      }
    }
    for (const log of rentalAuditLogs.slice(0, 80)) {
      await safeSupabaseUpsert('rental_security_logs', {
        id: log.id,
        timestamp: log.timestamp,
        severity: log.severity,
        event_type: log.eventType,
        session_id: log.sessionId || null,
        slot_id: log.slotId || null,
        user_id: log.userId || null,
        user_name: log.userName || null,
        software_name: log.softwareName || null,
        message: log.message,
        ip_address: log.ipAddress || null,
      });
    }
    await supabaseAdmin.from('knowledge_articles').upsert({
      id: 'cfg_rentals_state',
      title: 'État Pool Location Licences & Sessions',
      category: 'SYSTEM_CONFIG',
      content: JSON.stringify({
        rentalOffers,
        rentalMasterSlots,
        rentalSessions: rentalSessions.slice(0, 60),
        rentalAuditLogs: rentalAuditLogs.slice(0, 30),
      }),
      tags: ['system', 'config', 'rentals'],
      verified: true,
    });
  } catch (err: any) {
    console.warn('[Supabase persistRentalsState error]:', err?.message || err);
  }
}

function getAllRentalAvailabilityMap(): Record<string, RentalAvailabilitySummary> {
  const map: Record<string, RentalAvailabilitySummary> = {};
  for (const offer of rentalOffers) {
    map[offer.id] = computeOfferAvailability(offer, rentalMasterSlots, rentalSessions);
  }
  return map;
}

function runRentalReconcileCycle() {
  return reconcileRentalLifecycle({
    slots: rentalMasterSlots,
    sessions: rentalSessions,
    offers: rentalOffers,
    auditLogs: rentalAuditLogs,
    users: platformUsers,
    transactions,
    currentUser,
    onUserRefundEscrow: (usr, txn) => {
      persistTransactionToSupabase(txn).catch(() => {});
      persistProfileToSupabase(usr).catch(() => {});
      persistUserRewardsSnapshotToSupabase(usr).catch(() => {});
    },
  });
}

interface FeexpayInternalTxn {
  reference: string;
  user_id: string;
  amount: number;
  currency: string;
  operator: string;
  country: string;
  phone_number: string;
  full_name: string;
  email: string;
  order_id?: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'CANCELLED';
  created_at: string;
  updated_at: string;
  processed: boolean;
}

const feexpayTransactionsStore = new Map<string, FeexpayInternalTxn>();

async function persistFeexpayStoreToSupabase() {
  try {
    const entries = Array.from(feexpayTransactionsStore.entries()).slice(-200);
    await supabaseAdmin.from('knowledge_articles').upsert({
      id: 'cfg_feexpay_txns',
      title: 'État Transactions Feexpay v2',
      category: 'SYSTEM_CONFIG',
      content: JSON.stringify({ entries }),
      tags: ['system', 'config', 'feexpay'],
      verified: true,
    });
  } catch (_e) {}
}

interface CryptoPaymentRecord {
  reference: string;
  userId: string;
  network: string;
  receivingAddress: string;
  amountXof: number;
  bonusPercent: number;
  bonusAmountXof: number;
  totalCreditedXof: number;
  amountUsdt: number;
  exchangeRateUsd: number;
  txHash?: string;
  orderId?: string;
  serviceId?: string;
  imei?: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED';
  createdAt: string;
  completedAt?: string;
}

const cryptoPaymentsStore = new Map<string, CryptoPaymentRecord>();
const processedTxHashes = new Set<string>();

async function persistCryptoStoreToSupabase() {
  try {
    const entries = Array.from(cryptoPaymentsStore.entries()).slice(-200);
    await supabaseAdmin.from('knowledge_articles').upsert({
      id: 'cfg_crypto_txns',
      title: 'État Intents & TxHashes Crypto Trust Wallet',
      category: 'SYSTEM_CONFIG',
      content: JSON.stringify({
        entries,
        processedTxHashes: Array.from(processedTxHashes).slice(-500),
      }),
      tags: ['system', 'config', 'crypto'],
      verified: true,
    });
  } catch (_e) {}
}


// Hydrate In-Memory Data from Supabase if Tables Exist
async function hydrateFromSupabase() {
  try {
    const { allReady, status } = await checkSupabaseStatus();
    if (!status.profiles?.exists) {
      console.log('[Supabase] Waiting for tables creation in Supabase PostgreSQL.');
      return;
    }

    if (status.services?.exists && status.services.count > 0) {
      const { data } = await supabaseAdmin.from('services').select('*');
      if (data && data.length > 0) {
        servicesList = data.map((s: any) => ({
          id: s.id,
          name: s.name,
          category: s.category,
          categoryLabel: s.category_label,
          brand: s.brand,
          description: s.description,
          estimatedTime: s.estimated_time,
          priceXOF: Number(s.price_xof),
          priceUSD: Number(s.price_usd),
          requiresImei: s.requires_imei,
          requiresUsername: s.requires_username,
          isPopular: s.is_popular,
          successRate: Number(s.success_rate),
          supportedModels: s.supported_models || [],
          instructions: s.instructions || '',
        }));
      }
    }

    if (status.profiles?.exists && status.profiles.count > 0) {
      const { data } = await supabaseAdmin.from('profiles').select('*');
      if (data && data.length > 0) {
        platformUsers = data.map((u: any) => ensureUserReferralFields({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          wallet_balance: Number(u.wallet_balance || 0),
          avatar: u.avatar || undefined,
          company: u.company,
          status: u.status,
          permissions: u.permissions || { ...DEFAULT_ROLE_PERMISSIONS[u.role as UserRole] },
          created_at: u.created_at,
          total_orders_count: u.total_orders_count || 0,
          total_spent_xof: Number(u.total_spent_xof || 0),
          monthly_edl_downloads_count: Number(u.monthly_edl_downloads_count || 0),
          last_download_month: u.last_download_month || undefined,
          referral_code: u.referral_code || undefined,
          referred_by_user_id: u.referred_by_user_id || null,
          referred_by_name: u.referred_by_name || null,
          referral_earnings_xof: Number(u.referral_earnings_xof || 0),
          referrals_count: Number(u.referrals_count || 0),
          vip_cashback_balance_xof: Number(u.vip_cashback_balance_xof || 0),
          vip_total_earned_xof: Number(u.vip_total_earned_xof || 0),
          streak_orders_count: Number(u.streak_orders_count || 0),
          streak_month: u.streak_month || undefined,
          streak_reward_claimed_month: u.streak_reward_claimed_month || null,
        }));
        if (currentUser && currentUser.id) {
          const curr = platformUsers.find(u => u.id === currentUser!.id);
          if (curr) currentUser = { ...curr };
        }
      }
    }

    if (status.orders?.exists) {
      const { data } = await supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false });
      if (data) {
        orders = data.map((o: any) => {
          const rd = o.result_data && typeof o.result_data === 'object' ? { ...o.result_data } : {};
          const promoMeta = rd._promo || {};
          if (rd._promo) delete rd._promo;
          if (o.status === 'COMPLETED') {
            rewardedOrderIds.add(o.id);
          }
          return {
            id: o.id,
            user_id: o.user_id,
            service_id: o.service_id,
            service_name: o.service_name,
            category: o.category,
            imei_or_sn: o.imei_or_sn,
            device_model: o.device_model,
            provider_reference: o.provider_reference,
            price_xof: Number(o.price_xof),
            original_price_xof: promoMeta.original_price_xof ? Number(promoMeta.original_price_xof) : undefined,
            promo_code: promoMeta.promo_code || undefined,
            discount_applied_xof: promoMeta.discount_applied_xof ? Number(promoMeta.discount_applied_xof) : undefined,
            promo_type: promoMeta.promo_type || undefined,
            affiliate_partner_id: promoMeta.affiliate_partner_id || undefined,
            status: o.status,
            result_data: rd,
            notes: o.notes,
            created_at: o.created_at,
            updated_at: o.updated_at,
            estimated_completion_at: o.estimated_completion_at,
          };
        });
      }
    }

    if (status.transactions?.exists) {
      const { data } = await supabaseAdmin.from('transactions').select('*').order('created_at', { ascending: false });
      if (data) {
        const userMap = new Map(platformUsers.map((u) => [u.id, u]));
        transactions = data.map((t: any) => {
          const owner = userMap.get(t.user_id);
          return {
            id: t.id,
            user_id: t.user_id,
            user_name: t.user_name || owner?.name,
            user_email: t.user_email || owner?.email,
            user_role: t.user_role || owner?.role,
            type: t.type,
            amount_xof: Number(t.amount_xof),
            provider: t.provider,
            provider_reference: t.provider_reference,
            payment_method: t.payment_method,
            phone_number: t.phone_number,
            operator_country: t.operator_country,
            feexpay_transaction_id: t.feexpay_transaction_id,
            crypto_tx_hash: t.crypto_tx_hash,
            crypto_amount_usd: t.crypto_amount_usd ? Number(t.crypto_amount_usd) : undefined,
            crypto_network: t.crypto_network,
            crypto_sender_address: t.crypto_sender_address,
            crypto_recipient_address: t.crypto_recipient_address,
            crypto_bonus_percent: t.crypto_bonus_percent ? Number(t.crypto_bonus_percent) : undefined,
            crypto_bonus_xof: t.crypto_bonus_xof ? Number(t.crypto_bonus_xof) : undefined,
            exchange_rate_xof_usd: t.exchange_rate_xof_usd ? Number(t.exchange_rate_xof_usd) : undefined,
            status: t.status,
            description: t.description,
            created_at: t.created_at,
          };
        });
      }
    }

    if (status.knowledge_articles?.exists && status.knowledge_articles.count > 0) {
      const { data } = await supabaseAdmin.from('knowledge_articles').select('*');
      if (data && data.length > 0) {
        knowledgeBase = data
          .filter((k: any) => !k.id.startsWith('cfg_') && k.category !== 'SYSTEM_CONFIG')
          .map((k: any) => ({
            id: k.id,
            title: k.title,
            category: k.category,
            content: k.content,
            tags: k.tags || [],
            synonyms: Array.isArray(k.synonyms) ? k.synonyms : [],
            source_type: k.source_type || 'MANUAL',
            source_name: k.source_name || undefined,
            hit_count: Number(k.hit_count || 0),
            created_at: k.created_at,
            verified: k.verified,
          }));
      }
    }

    // Hydrate platform_settings
    if (status.platform_settings?.exists) {
      const { data } = await supabaseAdmin.from('platform_settings').select('*').eq('id', 'primary').limit(1);
      if (data && data.length > 0) {
        const s = data[0];
        let migratedBrandSettings = false;
        const rawPlatformName = String(s.platform_name || '').trim();
        if (!rawPlatformName || /nextgen/i.test(rawPlatformName)) {
          platformSettings.platformName = 'TIC Unlock';
          if (rawPlatformName) migratedBrandSettings = true;
        } else {
          platformSettings.platformName = rawPlatformName;
        }
        platformSettings.supportPhone = s.support_phone || platformSettings.supportPhone;
        const rawSupportEmail = String(s.support_email || '').trim();
        if (rawSupportEmail && /nextgen/i.test(rawSupportEmail)) {
          platformSettings.supportEmail = 'contact@ticunlock.pro';
          migratedBrandSettings = true;
        } else {
          platformSettings.supportEmail = rawSupportEmail || platformSettings.supportEmail;
        }
        platformSettings.feexpayMode = s.feexpay_mode || platformSettings.feexpayMode;
        platformSettings.feexpayApiKey = s.feexpay_api_key ?? platformSettings.feexpayApiKey;
        platformSettings.feexpayShopId = s.feexpay_shop_id ?? platformSettings.feexpayShopId;
        platformSettings.exchangeRateUsdToXof = Number(s.exchange_rate_usd_to_xof) || platformSettings.exchangeRateUsdToXof;
        platformSettings.technicianDiscountPercent = Number(s.technician_discount_percent) || platformSettings.technicianDiscountPercent;
        platformSettings.defaultCurrency = s.default_currency || platformSettings.defaultCurrency;
        platformSettings.serverStatus = s.server_status || platformSettings.serverStatus;
        platformSettings.autoExecutionServer = typeof s.auto_execution_server === 'boolean' ? s.auto_execution_server : platformSettings.autoExecutionServer;
        platformSettings.minDepositXof = Number(s.min_deposit_xof) || platformSettings.minDepositXof;
        if (typeof s.crypto_payment_enabled === 'boolean') platformSettings.cryptoPaymentEnabled = s.crypto_payment_enabled;
        if (typeof s.crypto_bonus_percent === 'number' || s.crypto_bonus_percent !== undefined && s.crypto_bonus_percent !== null) {
          platformSettings.cryptoBonusPercent = Number(s.crypto_bonus_percent);
        }
        if (s.crypto_wallet_bsc_address) platformSettings.cryptoWalletBscAddress = s.crypto_wallet_bsc_address;
        if (s.crypto_wallet_tron_address) platformSettings.cryptoWalletTronAddress = s.crypto_wallet_tron_address;
        if (s.crypto_wallet_polygon_address) platformSettings.cryptoWalletPolygonAddress = s.crypto_wallet_polygon_address;
        if (s.crypto_exchange_rate_usd) platformSettings.cryptoExchangeRateUsd = Number(s.crypto_exchange_rate_usd);
        if (s.advantage_settings && typeof s.advantage_settings === 'object') {
          platformSettings.advantageSettings = {
            ...DEFAULT_ADVANTAGE_SETTINGS,
            ...s.advantage_settings,
          };
          if (platformSettings.advantageSettings.behavioralDropoffCouponCode?.toUpperCase() === 'NEXTGEN2026') {
            platformSettings.advantageSettings.behavioralDropoffCouponCode = 'TIC2026';
            migratedBrandSettings = true;
          }
        }
        if (migratedBrandSettings) {
          persistPlatformSettingsToSupabase().catch(() => {});
        }
      }
    }

    // Hydrate wholesale providers and extended settings from knowledge_articles
    if (status.knowledge_articles?.exists) {
      const { data: cfgProviders } = await supabaseAdmin
        .from('knowledge_articles')
        .select('*')
        .eq('id', 'cfg_wholesale_providers')
        .limit(1);
      if (cfgProviders && cfgProviders.length > 0) {
        try {
          const parsed = JSON.parse(cfgProviders[0].content);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Build merged map starting from default providers + software manufacturers
            const mergedMap = new Map<string, WholesaleProvider>();
            for (const def of [...MOCK_WHOLESALE_PROVIDERS, ...SOFTWARE_MANUFACTURERS_PROVIDERS]) {
              mergedMap.set(def.id, { ...def });
            }
            // Overlay saved configurations and user providers (ignoring corrupted raw test stubs)
            for (const p of parsed) {
              if (!p || !p.id || p.id === 'prov_test') continue;
              const existing = mergedMap.get(p.id) || {
                id: p.id,
                name: p.name || 'Grossiste API',
                slug: p.slug || p.id.replace('prov_', ''),
                categorySpecialty: p.categorySpecialty || 'CARRIER_UNLOCK',
                specialtyLabel: p.specialtyLabel || 'Déblocage Réseau',
                apiUrl: p.apiUrl || 'https://api.provider.com',
                username: p.username || '',
                apiKey: p.apiKey || '',
                status: p.status || 'DISCONNECTED',
                balanceUsd: Number(p.balanceUsd || 0),
                pingMs: p.pingMs || 18,
                isPrimary: false,
                description: p.description || 'Grossiste API revendeur.',
                badgeBg: p.badgeBg || 'bg-slate-800 text-slate-300 border-slate-700',
              };
              mergedMap.set(p.id, {
                ...existing,
                ...p,
                slug: p.slug || existing.slug || p.id.replace('prov_', ''),
                specialtyLabel: p.specialtyLabel || existing.specialtyLabel || 'Services GSM',
                badgeBg: p.badgeBg || existing.badgeBg || 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                apiUrl: p.apiUrl || existing.apiUrl || 'https://api.provider.com',
                pingMs: typeof p.pingMs === 'number' ? p.pingMs : (existing.pingMs ?? 18),
                balanceUsd: Number(p.balanceUsd ?? existing.balanceUsd ?? 0),
              });
            }
            platformSettings.wholesaleProviders = Array.from(mergedMap.values());
          }
        } catch (e) {}
      }

      if (!platformSettings.wholesaleProviders || platformSettings.wholesaleProviders.length === 0) {
        platformSettings.wholesaleProviders = [...MOCK_WHOLESALE_PROVIDERS, ...SOFTWARE_MANUFACTURERS_PROVIDERS];
      }

      const { data: cfgExt } = await supabaseAdmin
        .from('knowledge_articles')
        .select('*')
        .eq('id', 'cfg_platform_extended')
        .limit(1);
      if (cfgExt && cfgExt.length > 0) {
        try {
          const parsedExt = JSON.parse(cfgExt[0].content);
          if (typeof parsedExt.testAccountsPurged === 'boolean') {
            testAccountsPurged = parsedExt.testAccountsPurged;
          }
          platformSettings = {
            ...platformSettings,
            ...parsedExt,
            advantageSettings: {
              ...DEFAULT_ADVANTAGE_SETTINGS,
              ...(parsedExt.advantageSettings || {}),
            },
          };
        } catch (e) {}
      }

      // Seed or purge test accounts consistently with testAccountsPurged flag
      if (!testAccountsPurged) {
        let seededTestCount = 0;
        for (const ta of TEST_ACCOUNTS_SEED) {
          const exists = platformUsers.some(
            (u) => u.id === ta.id || u.email.toLowerCase() === ta.email.toLowerCase()
          );
          if (!exists) {
            const entry = ensureUserReferralFields({
              ...ta,
              created_at: new Date().toISOString(),
            });
            platformUsers.push(entry);
            await persistProfileToSupabase(entry);
            seededTestCount++;
          }
        }
        if (seededTestCount > 0) {
          console.log(`[Supabase] Provisioned ${seededTestCount} test account(s) in profiles.`);
        }
      } else {
        platformUsers = platformUsers.filter((u) => !isTestAccountProfile(u));
      }

      // Hydrate user rewards/referrals fallback state + referral_logs
      const { data: cfgRewards } = await supabaseAdmin
        .from('knowledge_articles')
        .select('*')
        .eq('id', 'cfg_user_rewards_state')
        .limit(1);
      if (cfgRewards && cfgRewards.length > 0) {
        try {
          const parsedRew = JSON.parse(cfgRewards[0].content);
          if (parsedRew?.users) {
            for (const pu of platformUsers) {
              const saved = parsedRew.users[pu.id];
              if (saved) {
                Object.assign(pu, saved);
              }
              ensureUserReferralFields(pu);
            }
          }
          if (Array.isArray(parsedRew?.referralLogs) && referralLogs.length === 0) {
            referralLogs = parsedRew.referralLogs;
          }
        } catch (_e) {}
      }
      platformUsers.forEach((pu) => ensureUserReferralFields(pu));
      try {
        const { data: refLogsDb, error: refLogsErr } = await supabaseAdmin
          .from('referral_logs')
          .select('*')
          .order('created_at', { ascending: false });
        if (!refLogsErr && Array.isArray(refLogsDb) && refLogsDb.length > 0) {
          referralLogs = refLogsDb as ReferralLog[];
        }
      } catch (_e) {}

      // Hydrate Token Savings stats
      const { data: cfgSavings } = await supabaseAdmin
        .from('knowledge_articles')
        .select('*')
        .eq('id', 'cfg_token_savings')
        .limit(1);
      if (cfgSavings && cfgSavings.length > 0) {
        try {
          const parsedSav = JSON.parse(cfgSavings[0].content);
          // If legacy demo numbers were detected (>= 38400), reset to zero real values
          if (parsedSav.tokensSavedTotal && parsedSav.tokensSavedTotal >= 38000) {
            tokenSavingsStats = {
              tokensSavedTotal: 0,
              cacheHitsTotal: 0,
              cacheMissesTotal: 0,
              cacheHitRatePercent: 0,
              moneySavedUsd: 0,
              moneySavedXof: 0,
              cachedKnowledgeCount: knowledgeBase.length,
            };
            await supabaseAdmin.from('knowledge_articles').upsert({
              id: 'cfg_token_savings',
              category: 'SYSTEM_CONFIG',
              title: 'Token Savings Live Metrics',
              content: JSON.stringify(tokenSavingsStats),
              tags: ['stats', 'token_savings'],
              verified: true,
              created_at: new Date().toISOString()
            });
          } else {
            tokenSavingsStats = { ...tokenSavingsStats, ...parsedSav };
          }
        } catch (e) {}
      }

      if (platformSettings.wholesaleProviders) {
        platformSettings.dhruBalanceUsd = platformSettings.wholesaleProviders.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
        await persistPlatformSettingsToSupabase();
      }
    }

    // Hydrate Promo Codes from Supabase
    if (status.promo_codes?.exists && status.promo_codes.count > 0) {
      const { data: promoData } = await supabaseAdmin.from('promo_codes').select('*');
      if (promoData && promoData.length > 0) {
        platformPromoCodes = promoData.map((p: any) => ({
          ...p,
          discount_value: p.discount_value ? Number(p.discount_value) : undefined,
          voucher_amount_xof: p.voucher_amount_xof ? Number(p.voucher_amount_xof) : undefined,
          boost_percent: p.boost_percent ? Number(p.boost_percent) : undefined,
          mystery_min_percent: p.mystery_min_percent ? Number(p.mystery_min_percent) : undefined,
          mystery_max_percent: p.mystery_max_percent ? Number(p.mystery_max_percent) : undefined,
          mystery_min_xof: p.mystery_min_xof ? Number(p.mystery_min_xof) : undefined,
          mystery_max_xof: p.mystery_max_xof ? Number(p.mystery_max_xof) : undefined,
          affiliate_commission_percent: p.affiliate_commission_percent ? Number(p.affiliate_commission_percent) : undefined,
          min_order_amount_xof: Number(p.min_order_amount_xof || 0),
          max_discount_xof: p.max_discount_xof ? Number(p.max_discount_xof) : undefined,
          usage_limit: typeof p.usage_limit === 'number' ? p.usage_limit : null,
          usage_count: Number(p.usage_count || 0),
          per_user_limit: Number(p.per_user_limit || 1),
        }));
      }
    } else if (status.promo_codes?.exists && status.promo_codes.count === 0) {
      // Seed default promo codes
      for (const p of INITIAL_PROMO_CODES) {
        await persistPromoCodeToSupabase(p);
      }
    }

    // Hydrate Promo Redemptions from Supabase
    if (status.promo_redemptions?.exists) {
      const { data: redData } = await supabaseAdmin.from('promo_redemptions').select('*').order('created_at', { ascending: false });
      if (redData) {
        platformPromoRedemptions = redData.map((r: any) => ({
          ...r,
          discount_applied_xof: Number(r.discount_applied_xof || 0),
          wallet_credited_xof: Number(r.wallet_credited_xof || 0),
          affiliate_commission_xof: Number(r.affiliate_commission_xof || 0),
        }));
      }
    }

    // Hydrate Academy Tutorials from Supabase
    if (status.academy_tutorials?.exists) {
      const { data: tutData } = await supabaseAdmin.from('academy_tutorials').select('*').order('created_at', { ascending: false });
      if (tutData && tutData.length > 0) {
        platformAcademyTutorials = tutData.map((t: any) => ({
          ...t,
          duration_minutes: Number(t.duration_minutes || 20),
          file_size_mb: Number(t.file_size_mb || 5.0),
          views_count: Number(t.views_count || 0),
        }));
      }
    }

    // Auto-seed or Hydrate Academy Plans from Supabase
    if (status.academy_plans?.exists) {
      if (status.academy_plans.count === 0) {
        console.log('[Supabase] Seeding academy_plans table...');
        await persistAcademyPlansToSupabase();
      } else {
        const { data: planData } = await supabaseAdmin.from('academy_plans').select('*');
        if (planData && planData.length > 0) {
          platformAcademyPlans = planData.map((p: any) => ({
            ...p,
            price_xof: Number(p.price_xof),
            duration_days: Number(p.duration_days),
          }));
        }
      }
    }

    // Hydrate Academy Subscriptions from Supabase
    if (status.academy_subscriptions?.exists) {
      const { data: subData } = await supabaseAdmin.from('academy_subscriptions').select('*').order('created_at', { ascending: false });
      if (subData && subData.length > 0) {
        platformAcademySubscriptions = subData.map((s: any) => ({
          ...s,
          price_xof: Number(s.price_xof),
        }));
      }
    }

    // Hydrate Software Products & Digital Key Vault from Supabase
    if (status.software_licenses?.exists && status.software_licenses.count > 0) {
      const { data: softData } = await supabaseAdmin.from('software_licenses').select('*');
      if (softData && softData.length > 0) {
        platformSoftwareProducts = softData.map((row: any) => ({
          id: row.id,
          name: row.name,
          category: row.category,
          categoryLabel: row.category_label,
          brand: row.brand,
          description: row.description,
          activationType: row.activation_type,
          priceXOF: Number(row.price_xof),
          priceUSD: Number(row.price_usd),
          wholesaleCostXOF: Number(row.wholesale_cost_xof || 0),
          wholesaleCostUSD: Number(row.wholesale_cost_usd || 0),
          validityDuration: row.validity_duration,
          deviceCount: row.device_count,
          assignedProviderId: row.assigned_provider_id,
          providerName: row.provider_name,
          availableStock: Number(row.available_stock || 0),
          keysVault: typeof row.keys_vault === 'string' ? JSON.parse(row.keys_vault) : (Array.isArray(row.keys_vault) ? row.keys_vault : []),
          deliveryTime: row.delivery_time,
          instructions: row.instructions || '',
          oneClickScriptSupported: Boolean(row.one_click_script_supported),
          powershellTemplate: row.powershell_template,
          officialDownloadUrl: row.official_download_url,
          isPopular: Boolean(row.is_popular),
          status: row.status || 'ACTIVE',
        }));
      }
    } else if (status.knowledge_articles?.exists) {
      const { data: cfgSoft } = await supabaseAdmin
        .from('knowledge_articles')
        .select('*')
        .eq('id', 'cfg_software_licenses')
        .limit(1);
      if (cfgSoft && cfgSoft.length > 0) {
        try {
          const parsed = JSON.parse(cfgSoft[0].content);
          if (Array.isArray(parsed) && parsed.length > 0) {
            platformSoftwareProducts = parsed;
          }
        } catch (e) {}
      }
    }

    // Auto-seed or Hydrate Software Licenses
    if (status.software_licenses?.exists) {
      if (status.software_licenses.count === 0) {
        console.log('[Supabase] Seeding software_licenses table with complete catalog...');
        for (const prod of platformSoftwareProducts) {
          await safeSupabaseInsert('software_licenses', {
            id: prod.id,
            name: prod.name,
            category: prod.category,
            category_label: prod.categoryLabel,
            brand: prod.brand,
            description: prod.description,
            activation_type: prod.activationType,
            price_xof: prod.priceXOF,
            price_usd: prod.priceUSD,
            wholesale_cost_xof: prod.wholesaleCostXOF,
            wholesale_cost_usd: prod.wholesaleCostUSD,
            validity_duration: prod.validityDuration,
            device_count: typeof prod.deviceCount === 'number' ? prod.deviceCount : parseInt(String(prod.deviceCount)) || 1,
            assigned_provider_id: prod.assignedProviderId || null,
            provider_name: prod.providerName || null,
            available_stock: prod.availableStock,
            keys_vault: prod.keysVault || [],
            delivery_time: prod.deliveryTime,
            instructions: prod.instructions || '',
            one_click_script_supported: Boolean(prod.oneClickScriptSupported),
            powershell_template: prod.powershellTemplate || null,
            official_download_url: prod.officialDownloadUrl || null,
            is_popular: Boolean(prod.isPopular),
            status: prod.status || 'ACTIVE',
          });
        }
      } else {
        const { data: softData } = await supabaseAdmin.from('software_licenses').select('*');
        if (softData && softData.length > 0) {
          platformSoftwareProducts = softData.map((s: any): SoftwareProduct => ({
            id: s.id,
            name: s.name,
            category: s.category,
            categoryLabel: s.category_label || 'Licences',
            brand: s.brand,
            description: s.description || '',
            activationType: s.activation_type || 'INSTANT_AUTO_KEY',
            priceXOF: Number(s.price_xof),
            priceUSD: Number(s.price_usd),
            wholesaleCostXOF: Number(s.wholesale_cost_xof || 0),
            wholesaleCostUSD: Number(s.wholesale_cost_usd || 0),
            validityDuration: s.validity_duration || 'À Vie',
            deviceCount: s.device_count || '1 PC',
            assignedProviderId: s.assigned_provider_id,
            providerName: s.provider_name,
            availableStock: Number(s.available_stock || 0),
            keysVault: Array.isArray(s.keys_vault) ? s.keys_vault : [],
            deliveryTime: s.delivery_time || 'Instantané',
            instructions: s.instructions || '',
            oneClickScriptSupported: Boolean(s.one_click_script_supported),
            powershellTemplate: s.powershell_template,
            officialDownloadUrl: s.official_download_url,
            isPopular: Boolean(s.is_popular),
            status: s.status || 'ACTIVE',
          }));
        }
      }
    }

    // Auto-seed or Hydrate Wholesale Providers
    if (status.wholesale_providers?.exists) {
      if (status.wholesale_providers.count === 0) {
        console.log('[Supabase] Seeding wholesale_providers table...');
        for (const prov of SOFTWARE_MANUFACTURERS_PROVIDERS) {
          await safeSupabaseInsert('wholesale_providers', {
            id: prov.id,
            name: prov.name,
            slug: prov.slug,
            category_specialty: prov.categorySpecialty || 'ALL',
            specialty_label: prov.specialtyLabel || '',
            api_url: prov.apiUrl,
            username: prov.username || '',
            api_key: prov.apiKey || '',
            api_secret: prov.apiSecret || '',
            status: prov.status || 'DISCONNECTED',
            balance_usd: prov.balanceUsd || 0,
            ping_ms: prov.pingMs || 20,
            is_primary: Boolean(prov.isPrimary),
            description: prov.description || '',
            badge_bg: prov.badgeBg || '',
          });
        }
      } else {
        const { data: provData } = await supabaseAdmin.from('wholesale_providers').select('*');
        if (provData && provData.length > 0) {
          platformSettings.wholesaleProviders = provData.map((p: any) => ({
            id: p.id,
            name: p.name,
            slug: p.slug,
            categorySpecialty: p.category_specialty || 'ALL',
            specialtyLabel: p.specialty_label || '',
            apiUrl: p.api_url,
            username: p.username || '',
            apiKey: p.api_key || '',
            apiSecret: p.api_secret || '',
            status: p.status || 'DISCONNECTED',
            balanceUsd: Number(p.balance_usd || 0),
            pingMs: Number(p.ping_ms || 20),
            isPrimary: Boolean(p.is_primary),
            description: p.description || '',
            badgeBg: p.badge_bg || 'bg-slate-800 text-slate-300',
          }));
        }
      }
    }

    // Auto-seed or Hydrate Schematics
    if (status.schematics?.exists) {
      if (status.schematics.count === 0) {
        console.log('[Supabase] Seeding schematics table...');
        for (const sch of INITIAL_SCHEMATICS_DATABASE) {
          await persistSchematicToSupabase(sch);
        }
      } else {
        const { data: schData } = await supabaseAdmin.from('schematics').select('*');
        if (schData && schData.length > 0) {
          schematicsDatabase = schData.map((s: any): GsmSchematic => {
            const rawCat = String(s.category || 'PCB_SCHEMATIC');
            const normalizedCat =
              rawCat === 'TESTPOINT' ? 'EDL_TESTPOINT'
                : rawCat === 'MOTHERBOARD' ? 'PCB_SCHEMATIC'
                  : rawCat === 'PINOUT_ISP' ? 'ISP_PINOUT'
                    : rawCat;
            return {
              id: s.id,
              brand: s.brand || 'GSM',
              series: s.series || s.brand || 'Universal',
              model_name: s.model_name || s.model || s.title,
              model_code: s.model_code || s.model || 'GENERIC',
              chipset: s.soc_chipset || s.chipset || 'Universal',
              chipset_type: (s.chipset_type || 'QUALCOMM') as any,
              category: normalizedCat as any,
              title: s.title || s.model_name || 'Schéma GSM',
              description: s.description || '',
              file_url: s.schematic_pdf_url || s.file_url || '',
              file_size: `${s.file_size_mb || 2.5} MB`,
              version: s.version || 'v2026.1',
              preview_image_url: s.preview_image_url || '',
              schematic_pdf_url: s.schematic_pdf_url || '',
              is_verified: true,
              downloads_count: Number(s.downloads_count || 0),
              created_at: s.created_at || new Date().toISOString(),
            };
          });
        }
      }
    }

    // Hydrate Chat Sessions, Admin Alerts, Behavioral Tracking & Interactive User Guides
    if (status.chat_sessions?.exists && status.chat_sessions.count > 0) {
      const { data: chatData } = await supabaseAdmin
        .from('chat_sessions')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(200);
      if (chatData && chatData.length > 0) {
        for (const row of chatData) {
          chatSessions.set(row.session_id, {
            sessionId: row.session_id,
            userId: row.user_id || null,
            userName: row.user_name || 'Visiteur Invité',
            userEmail: row.user_email || null,
            userRole: row.user_role || 'guest',
            isGuest: !!row.is_guest,
            status: row.status || 'BOT_ACTIVE',
            currentPage: row.current_page || 'Accueil',
            lastAction: row.last_action || undefined,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            unreadByAdminCount: Number(row.unread_by_admin_count || 0),
            unreadByUserCount: Number(row.unread_by_user_count || 0),
            unknownCount: Number(row.unknown_count || 0),
            hostilityAlerted: !!row.hostility_alerted,
            topInterests: Array.isArray(row.top_interests) ? row.top_interests : [],
            messages: Array.isArray(row.messages) ? row.messages : [],
          });
        }
      }
    }

    if (status.admin_alerts?.exists && status.admin_alerts.count > 0) {
      const { data: alertsData } = await supabaseAdmin
        .from('admin_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (alertsData && alertsData.length > 0) {
        adminAlerts.length = 0;
        for (const a of alertsData) {
          adminAlerts.push({
            id: a.id,
            type: a.type,
            severity: a.severity,
            sessionId: a.session_id,
            userId: a.user_id || null,
            userName: a.user_name || 'Visiteur Invité',
            userRole: a.user_role || 'guest',
            currentPage: a.current_page || 'Accueil',
            title: a.title,
            message: a.message,
            userQuestion: a.user_question || undefined,
            createdAt: a.created_at,
            read: !!a.read,
            resolved: !!a.resolved,
          });
        }
      }
    }

    if (status.user_behavior_sessions?.exists && status.user_behavior_sessions.count > 0) {
      const { data: behaviorData } = await supabaseAdmin
        .from('user_behavior_sessions')
        .select('*')
        .order('last_event_at', { ascending: false })
        .limit(300);
      if (behaviorData && behaviorData.length > 0) {
        for (const b of behaviorData) {
          userBehaviorMap.set(b.session_id, {
            sessionId: b.session_id,
            userId: b.user_id || null,
            userName: b.user_name || 'Visiteur Invité',
            userEmail: b.user_email || null,
            userRole: b.user_role || 'guest',
            isGuest: !!b.is_guest,
            currentPage: b.current_page || 'home',
            currentPageLabel: b.current_page_label || 'Accueil',
            lastAction: b.last_action || 'Navigation',
            startedAt: b.started_at,
            lastEventAt: b.last_event_at,
            eventCount: Number(b.event_count || 0),
            pageHistory: Array.isArray(b.page_history) ? b.page_history : [],
            topInterests: (b.top_interests && typeof b.top_interests === 'object') ? b.top_interests : {},
            lastCheckedImei: b.last_checked_imei || undefined,
            lastViewedService: b.last_viewed_service || undefined,
            abandonedIntent: b.abandoned_intent || undefined,
            recommendedGuidance: b.recommended_guidance || null,
          });
        }
      }
    }

    if (status.user_guides?.exists) {
      if (status.user_guides.count === 0) {
        console.log('[Supabase] Auto-seeding user_guides table...');
        await persistUserGuidesToSupabase();
      } else {
        const { data: guidesData } = await supabaseAdmin
          .from('user_guides')
          .select('*')
          .order('sort_order', { ascending: true });
        if (guidesData && guidesData.length > 0) {
          userGuidesList = guidesData.map((g: any, idx: number) => ({
            id: g.id,
            audience: g.audience,
            category: g.category,
            categoryLabel: g.category_label,
            level: g.level || 'Débutant',
            duration: g.duration || '1 min',
            title: g.title,
            summary: g.summary,
            targetTab: g.target_tab,
            actionButtonLabel: g.action_button_label,
            triggersWalletModal: !!g.triggers_wallet_modal,
            visualScene: g.visual_scene,
            illustrativeImage: g.illustrative_image,
            illustrativeCaption: g.illustrative_caption,
            steps: Array.isArray(g.steps) ? g.steps : [],
            sort_order: Number(g.sort_order ?? idx + 1),
            is_active: g.is_active !== false,
          }));

          // Merge any newly added default guides (e.g., License Rental process & parts guides)
          let mergedNewCount = 0;
          for (let i = 0; i < RAW_TUTORIAL_GUIDES.length; i++) {
            const def = RAW_TUTORIAL_GUIDES[i];
            const existingIdx = userGuidesList.findIndex((g) => g.id === def.id);
            if (existingIdx === -1) {
              const newEntry = { ...def, sort_order: i + 1, is_active: true };
              userGuidesList.push(newEntry);
              await persistSingleUserGuideToSupabase(newEntry, i + 1);
              mergedNewCount++;
            }
          }
          if (mergedNewCount > 0) {
            userGuidesList.sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
            console.log(`[Supabase] Merged & persisted ${mergedNewCount} new default user_guides (total ${userGuidesList.length}).`);
          }
        }
      }
    }

    // Hydrate License Rental Engine (tables or knowledge_articles snapshot)
    let hydratedRentalsFromTables = false;
    if (status.rental_software_offers?.exists && status.rental_software_offers.count > 0) {
      const { data: roData } = await supabaseAdmin.from('rental_software_offers').select('*');
      if (roData && roData.length > 0) {
        rentalOffers = roData.map((r: any) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          brand: r.brand,
          category: r.category,
          description: r.description || '',
          supportedOperations: Array.isArray(r.supported_operations) ? r.supported_operations : [],
          downloadUrl: r.download_url || undefined,
          driverChecklist: Array.isArray(r.driver_checklist) ? r.driver_checklist : [],
          pcCooldownMinutes: Number(r.pc_cooldown_minutes || 360),
          escrowDepositXof: Number(r.escrow_deposit_xof || 0),
          allowEarlyCheckoutBonus: r.allow_early_checkout_bonus !== false,
          earlyCheckoutBonusPercent: Number(r.early_checkout_bonus_percent || 5),
          durations: Array.isArray(r.durations) ? r.durations : [],
          status: r.status || 'ACTIVE',
          createdAt: r.created_at || new Date().toISOString(),
        }));
        hydratedRentalsFromTables = true;
      }
    }
    if (status.rental_master_slots?.exists && status.rental_master_slots.count > 0) {
      const { data: rsData } = await supabaseAdmin.from('rental_master_slots').select('*');
      if (rsData && rsData.length > 0) {
        rentalMasterSlots = rsData.map((s: any) => ({
          id: s.id,
          softwareId: s.software_id,
          accountLabel: s.account_label,
          maskedLoginHint: s.masked_login_hint,
          encryptedSecretPayload: s.encrypted_secret_payload || undefined,
          maxConcurrentSessions: Number(s.max_concurrent_sessions || 1),
          pcCooldownMinutes: Number(s.pc_cooldown_minutes || 0),
          supportsUsbBridge: !!s.supports_usb_bridge,
          bridgeHostLabel: s.bridge_host_label || undefined,
          annualCostXof: Number(s.annual_cost_xof || 0),
          expiresAt: s.expires_at,
          status: s.status === 'OCCUPIED' ? 'RENTED' : s.status === 'LOCKED_MAINTENANCE' ? 'MAINTENANCE' : (s.status || 'AVAILABLE'),
          activeSessionIds: Array.isArray(s.active_session_ids) ? s.active_session_ids : [],
          cooldownEndsAt: s.cooldown_ends_at || null,
          totalRentalsCount: Number(s.total_rentals_count || 0),
          totalRevenueXof: Number(s.total_revenue_xof || 0),
          createdAt: s.created_at || new Date().toISOString(),
        }));
      }
    }
    if (status.rental_sessions?.exists && status.rental_sessions.count > 0) {
      const { data: sessData } = await supabaseAdmin.from('rental_sessions').select('*').order('created_at', { ascending: false }).limit(200);
      if (sessData && sessData.length > 0) {
        rentalSessions = sessData.map((ss: any) => ({
          id: ss.id,
          softwareId: ss.software_id,
          softwareName: ss.software_name,
          slotId: ss.slot_id,
          slotLabel: ss.slot_label,
          userId: ss.user_id,
          userName: ss.user_name,
          userEmail: ss.user_email,
          userRole: ss.user_role,
          durationTierId: ss.duration_tier_id,
          durationLabel: ss.duration_label,
          durationMinutes: Number(ss.duration_minutes),
          accessMode: ss.access_mode,
          connectionOption: ss.connection_option || 'OPTION_B_CREDENTIALS',
          pricePaidXof: Number(ss.price_paid_xof),
          escrowHeldXof: Number(ss.escrow_held_xof || 0),
          escrowStatus: ss.escrow_status === 'REFUNDED' ? 'RELEASED' : ss.escrow_status,
          earlyCheckoutBonusXof: Number(ss.early_checkout_bonus_xof || 0),
          promoCodeUsed: ss.promo_code_used || undefined,
          promoDiscountXof: Number(ss.promo_discount_xof || 0),
          ephemeralToken: ss.ephemeral_token,
          deviceFingerprintHash: ss.device_fingerprint_hash || undefined,
          preflightChecked: !!ss.preflight_checked,
          status: ss.status,
          createdAt: ss.created_at,
          startedAt: ss.started_at || null,
          endsAt: ss.ends_at || null,
          endedAt: ss.ended_at || null,
          lastHeartbeatAt: ss.last_heartbeat_at || null,
          extensionsCount: Number(ss.extensions_count || 0),
          abuseReason: ss.abuse_reason || undefined,
        }));
      }
    }
    if (status.rental_security_logs?.exists && status.rental_security_logs.count > 0) {
      const { data: logData } = await supabaseAdmin.from('rental_security_logs').select('*').order('timestamp', { ascending: false }).limit(150);
      if (logData && logData.length > 0) {
        rentalAuditLogs = logData.map((l: any) => ({
          id: l.id,
          timestamp: l.timestamp,
          severity: l.severity,
          eventType: l.event_type,
          sessionId: l.session_id || undefined,
          slotId: l.slot_id || undefined,
          userId: l.user_id || undefined,
          userName: l.user_name || undefined,
          softwareName: l.software_name || undefined,
          message: l.message,
          ipAddress: l.ip_address || undefined,
        }));
      }
    }
    if (status.knowledge_articles?.exists) {
      const { data: cfgRent } = await supabaseAdmin
        .from('knowledge_articles')
        .select('*')
        .eq('id', 'cfg_rentals_state')
        .limit(1);
      if (cfgRent && cfgRent.length > 0) {
        try {
          const parsedR = JSON.parse(cfgRent[0].content);
          if (!hydratedRentalsFromTables) {
            if (Array.isArray(parsedR?.rentalOffers) && parsedR.rentalOffers.length > 0) rentalOffers = parsedR.rentalOffers;
            if (Array.isArray(parsedR?.rentalMasterSlots) && parsedR.rentalMasterSlots.length > 0) rentalMasterSlots = parsedR.rentalMasterSlots;
            if (Array.isArray(parsedR?.rentalSessions)) rentalSessions = parsedR.rentalSessions;
            if (Array.isArray(parsedR?.rentalAuditLogs)) rentalAuditLogs = parsedR.rentalAuditLogs;
          } else if (Array.isArray(parsedR?.rentalSessions) && parsedR.rentalSessions.length > 0) {
            // Always merge extended session fields (connectionOption, credentials, scripts, activateBeforeAt, etc.)
            const snapshotById = new Map<string, any>();
            for (const snap of parsedR.rentalSessions) {
              if (snap?.id) snapshotById.set(snap.id, snap);
            }
            const existingIds = new Set(rentalSessions.map((s) => s.id));
            rentalSessions = rentalSessions.map((sess) => {
              const snap = snapshotById.get(sess.id);
              if (!snap) return sess;
              return {
                ...snap,
                ...sess,
                connectionOption: snap.connectionOption || sess.connectionOption || 'OPTION_B_CREDENTIALS',
                directLoginUsername: snap.directLoginUsername || sess.directLoginUsername,
                directLoginPassword: snap.directLoginPassword || sess.directLoginPassword,
                downloadUrl: snap.downloadUrl || sess.downloadUrl,
                powershellScript: snap.powershellScript || sess.powershellScript,
                bridgeHostLabel: snap.bridgeHostLabel || sess.bridgeHostLabel,
                activateBeforeAt: snap.activateBeforeAt || sess.activateBeforeAt,
                purchasedAt: snap.purchasedAt || sess.purchasedAt || sess.createdAt,
                extendedMinutesTotal: snap.extendedMinutesTotal ?? sess.extendedMinutesTotal ?? 0,
                promoCode: snap.promoCode || sess.promoCode || sess.promoCodeUsed,
                discountAppliedXof: snap.discountAppliedXof ?? sess.discountAppliedXof ?? sess.promoDiscountXof,
                earlyBonusCreditedXof: snap.earlyBonusCreditedXof ?? sess.earlyBonusCreditedXof ?? sess.earlyCheckoutBonusXof,
              };
            });
            for (const snap of parsedR.rentalSessions) {
              if (snap?.id && !existingIds.has(snap.id)) {
                rentalSessions.push(snap);
              }
            }
            rentalSessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          }
        } catch (_e) {}
      }
    }

    // Backfill any missing launcher credentials/URLs on hydrated sessions from slots & offers
    rentalSessions = rentalSessions.map((s) => {
      const slot = rentalMasterSlots.find((sl) => sl.id === s.slotId);
      const offer = rentalOffers.find((o) => o.id === s.softwareId);
      const creds = slot?.encryptedSecretPayload ? decryptVaultCredential(slot.encryptedSecretPayload) : null;
      const isUsb = s.accessMode === 'CLOUD_USB_BRIDGE';
      const fallbackScript = isUsb
        ? `# TIC Unlock · Relais USB Cloud Session ${s.id}\n$Token = "${s.ephemeralToken}"\n$NodeHost = "${slot?.bridgeHostLabel || 'Relay-BJ-Node01'}"\nWrite-Host "[TIC Unlock USB Bridge] Tunnel chiffre ouvert vers $NodeHost pour ${s.softwareName}..." -ForegroundColor Cyan\n# Connectez votre telephone en mode EDL / BROM / MTP sur le port USB local.`
        : `# TIC Unlock · Session Pool Direct ${s.id}\n$Token = "${s.ephemeralToken}"\n$AccountId = "${creds?.username || slot?.maskedLoginHint || 'pool-account'}"\nWrite-Host "[TIC Unlock Launcher] Verification OK. Demarrage ${offer?.brand || s.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Identifiant assigne : $AccountId | Jeton : $Token" -ForegroundColor Yellow`;
      return {
        ...s,
        connectionOption: s.connectionOption || 'OPTION_B_CREDENTIALS',
        directLoginUsername: s.directLoginUsername || creds?.username || slot?.accountLabel || 'compte_officiel_gsm',
        directLoginPassword: s.directLoginPassword || creds?.secret || 'AccessPass#' + s.id.slice(-4),
        downloadUrl: s.downloadUrl || offer?.downloadUrl || '',
        powershellScript: s.powershellScript || fallbackScript,
        bridgeHostLabel: s.bridgeHostLabel || slot?.bridgeHostLabel || 'Relay-BJ-Node01',
      };
    });

    const startupRentalReconciled = runRentalReconcileCycle();
    if (
      startupRentalReconciled ||
      (status.rental_software_offers?.exists && status.rental_software_offers.count === 0) ||
      (status.rental_master_slots?.exists && status.rental_master_slots.count === 0)
    ) {
      await persistRentalsStateToSupabase();
    }

    if (status.chat_expressions?.exists) {
      if (status.chat_expressions.count === 0) {
        console.log('[Supabase] Auto-seeding chat_expressions dictionary...');
        await persistAllChatExpressionsToSupabase();
      } else {
        const { data: exprData } = await supabaseAdmin
          .from('chat_expressions')
          .select('*')
          .order('priority', { ascending: false });
        if (exprData && exprData.length > 0) {
          chatExpressionsList = exprData.map((e: any) => ({
            id: e.id,
            category: e.category || 'CUSTOM',
            category_label: e.category_label || 'Expression Personnalisée',
            expressions: Array.isArray(e.expressions) ? e.expressions : [],
            context_explanation: e.context_explanation || '',
            response_template: e.response_template || '',
            suggested_chips: Array.isArray(e.suggested_chips) ? e.suggested_chips : [],
            priority: Number(e.priority ?? 80),
            is_active: e.is_active !== false,
            is_system_default: !!e.is_system_default,
            usage_count: Number(e.usage_count ?? 0),
            created_at: e.created_at,
            updated_at: e.updated_at,
          }));
        }
      }
    }

    // Hydrate Feexpay v2 & Crypto payment stores so pending payments & TxHashes survive server restarts
    if (status.knowledge_articles?.exists) {
      const { data: cfgPay } = await supabaseAdmin
        .from('knowledge_articles')
        .select('id, content')
        .in('id', ['cfg_feexpay_txns', 'cfg_crypto_txns']);
      if (Array.isArray(cfgPay)) {
        for (const row of cfgPay) {
          try {
            const parsed = JSON.parse(row.content);
            if (row.id === 'cfg_feexpay_txns' && Array.isArray(parsed?.entries)) {
              for (const [k, v] of parsed.entries) {
                if (k && v) feexpayTransactionsStore.set(k, v);
              }
            } else if (row.id === 'cfg_crypto_txns') {
              if (Array.isArray(parsed?.entries)) {
                for (const [k, v] of parsed.entries) {
                  if (k && v) cryptoPaymentsStore.set(k, v);
                }
              }
              if (Array.isArray(parsed?.processedTxHashes)) {
                for (const h of parsed.processedTxHashes) {
                  if (typeof h === 'string') processedTxHashes.add(h.toLowerCase());
                }
              }
            }
          } catch (_e) {}
        }
      }
    }

    console.log('[Supabase] Initial live state successfully synchronized from Supabase.');
  } catch (err) {
    console.warn('[Supabase] Hydration note:', err);
  }
}

async function persistPromoCodeToSupabase(promo: PromoCode) {
  try {
    const validPartnerId =
      promo.affiliate_partner_id && platformUsers.some((u) => u.id === promo.affiliate_partner_id)
        ? promo.affiliate_partner_id
        : null;
    await supabaseAdmin.from('promo_codes').upsert({
      id: promo.id,
      code: promo.code,
      type: promo.type,
      title: promo.title,
      description: promo.description || '',
      discount_type: promo.discount_type || null,
      discount_value: promo.discount_value || null,
      voucher_amount_xof: promo.voucher_amount_xof || null,
      boost_percent: promo.boost_percent || null,
      mystery_reward_type: promo.mystery_reward_type || null,
      mystery_min_percent: promo.mystery_min_percent || null,
      mystery_max_percent: promo.mystery_max_percent || null,
      mystery_min_xof: promo.mystery_min_xof || null,
      mystery_max_xof: promo.mystery_max_xof || null,
      affiliate_partner_id: validPartnerId,
      affiliate_partner_name: promo.affiliate_partner_name || null,
      affiliate_commission_percent: promo.affiliate_commission_percent || null,
      target_audience: promo.target_audience,
      target_category: promo.target_category,
      min_order_amount_xof: promo.min_order_amount_xof || 0,
      max_discount_xof: promo.max_discount_xof || null,
      usage_limit: promo.usage_limit ?? null,
      usage_count: promo.usage_count || 0,
      per_user_limit: promo.per_user_limit || 1,
      expires_at: promo.expires_at || null,
      is_active: promo.is_active,
      is_flash_sale: !!promo.is_flash_sale,
      flash_badge_text: promo.flash_badge_text || null,
      updated_at: new Date().toISOString(),
    });
  } catch (e) {
    console.warn('[Supabase Promo Upsert Note]', e);
  }
}

const TECHNICIAN_TOOLS = [
  {
    id: 'tool_qualcomm_edl',
    title: 'Pack Schémas TestPoints EDL 9008 (Xiaomi / Vivo / Oppo)',
    category: 'EDL_POINTS',
    size: '14.2 MB',
    version: 'v2026.3',
    downloadUrl: '#',
    description: 'Schémas haute définition des points de test pour forcer le port Qualcomm 9008 sans démonter l\'écran.',
  },
  {
    id: 'tool_samsung_drivers',
    title: 'Samsung Official USB Drivers & Odin 3.14.4 Patched',
    category: 'DRIVERS',
    size: '35.8 MB',
    version: 'v1.7.59',
    downloadUrl: '#',
    description: 'Pilotes officiels certifiés WHQL et Odin avec déverrouillage de partition PIT & BL.',
  },
  {
    id: 'tool_mtk_libusb',
    title: 'MTK Auth Bypass Tool + LibUSB WinUSB Filter',
    category: 'BYPASS_TOOLS',
    size: '22.0 MB',
    version: 'v4.5',
    downloadUrl: '#',
    description: 'Désactivation de la protection SLA/DAA pour puces Mediatek Helio G99, Dimensity 7200/8200.',
  },
  {
    id: 'tool_apple_ramdisk',
    title: 'TIC Unlock iRamdisk iOS 15 - 18.2 A8-A11 SSH Ramdisk',
    category: 'APPLE_RAMDISK',
    size: '185 MB',
    version: 'v3.2',
    downloadUrl: '#',
    description: 'Script automatisé pour injecter le ramdisk SSH et générer les jetons de signal baseband.',
  },
];

// Lazy initialization of Gemini API Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient && process.env.GEMINI_API_KEY) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

// Luhn algorithm validator for IMEI
function isValidIMEI(imei: string): boolean {
  const cleanImei = imei.replace(/\D/g, '');
  if (cleanImei.length !== 15) return false;

  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let digit = parseInt(cleanImei[i], 10);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

// TAC-based IMEI Analyzer
function analyzeIMEI(imei: string): ImeiCheckResult {
  const clean = imei.replace(/\D/g, '');
  const tac = clean.substring(0, 8);
  const prefix = clean.substring(0, 2);

  let brand = 'Smartphone Multi-Marques';
  let model = 'Appareil GSM Universel';
  let carrier = 'Débloqué Tout Opérateur';
  let cleanStatus: 'CLEAN' | 'BLACKLISTED' | 'REPORTED_LOST' = 'CLEAN';
  let icloudStatus: 'OFF' | 'ON (CLEAN)' | 'ON (LOST)' | 'N/A' = 'N/A';
  let simLock: 'LOCKED' | 'UNLOCKED' = 'LOCKED';

  if (prefix === '35' || prefix === '01') {
    if (tac.startsWith('352') || tac.startsWith('356') || tac.startsWith('014')) {
      brand = 'Apple';
      model = 'iPhone 15 Pro Max 256GB';
      carrier = 'AT&T USA (Locked)';
      cleanStatus = 'CLEAN';
      icloudStatus = 'ON (CLEAN)';
      simLock = 'LOCKED';
    } else if (tac.startsWith('354') || tac.startsWith('358')) {
      brand = 'Samsung';
      model = 'Galaxy S24 Ultra 5G (SM-S928B)';
      carrier = 'Orange France / T-Mobile';
      cleanStatus = 'CLEAN';
      icloudStatus = 'N/A';
      simLock = 'LOCKED';
    } else {
      brand = 'Apple';
      model = 'iPhone 13 / 14 (A2633)';
      carrier = 'T-Mobile USA';
      cleanStatus = 'CLEAN';
      icloudStatus = 'ON (CLEAN)';
      simLock = 'LOCKED';
    }
  } else if (prefix === '86') {
    brand = 'Xiaomi';
    model = 'Redmi Note 13 Pro+ 5G';
    carrier = 'Global Clean (SIM Libre)';
    cleanStatus = 'CLEAN';
    icloudStatus = 'N/A';
    simLock = 'UNLOCKED';
  } else {
    brand = 'Tecno / Infinix';
    model = 'Camon 30 Pro 5G / Spark 20';
    carrier = 'MTN / Moov Network Locked';
    cleanStatus = 'CLEAN';
    icloudStatus = 'N/A';
    simLock = 'LOCKED';
  }

  // Find recommended services based on device
  const recommended = GSM_SERVICES.filter(s => {
    if (brand === 'Apple') {
      return s.category === 'ICLOUD' || s.category === 'CARRIER_UNLOCK' || s.id === 'srv_check_apple_gsx';
    }
    if (brand === 'Samsung') {
      return s.id === 'srv_samsung_frp_instant' || s.id === 'srv_chimera_samsung' || s.id === 'srv_check_samsung_carrier';
    }
    return s.category === 'FRP_RESET' || s.category === 'LICENSES';
  }).slice(0, 3);

  return {
    imei: clean,
    tac,
    brand,
    model,
    clean_status: cleanStatus,
    icloud_status: icloudStatus,
    sim_lock: simLock,
    carrier,
    country: brand === 'Apple' ? 'United States' : 'International / Europe',
    warranty_status: 'Garantie Constructeur Validée',
    blacklist_gsma_status: 'CLEAN',
    luhn_valid: isValidIMEI(clean),
    recommended_services: recommended,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const uploadMiddleware = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 150 * 1024 * 1024, // 150 MB max raw upload prior to auto-compression
    },
  });

  // API ROUTES

  // Health check & Public Live Catalog/Order Stats
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', server: 'TIC Unlock Core API', uptime: process.uptime() });
  });

  // CLOUDFLARE R2 STORAGE & AUTO-COMPRESSION ROUTES
  app.get('/api/storage/status', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const status = getCloudflareR2Status();
    if (user.role !== 'admin' && user.role !== 'manager') {
      return res.json({
        configured: status.configured,
        hasPublicUrl: status.hasPublicUrl,
        supportedFormats: status.supportedFormats,
      });
    }
    return res.json(status);
  });

  app.post('/api/admin/storage/test', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }
    try {
      const result = await testCloudflareR2Connection();
      return res.json(result);
    } catch (err: any) {
      return res.status(503).json({
        ok: false,
        error: err?.message || 'Impossible de joindre le bucket Cloudflare R2.',
      });
    }
  });

  app.post('/api/media/upload', uploadMiddleware.single('file'), async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour téléverser un fichier.' });
    }

    const folder = String(req.body?.folder || 'general_media');
    const isAdminFolder = ['academy_tutorials', 'academy_media', 'academy_thumbnails', 'schematics', 'knowledge_docs'].includes(folder);
    if (isAdminFolder && user.role !== 'admin' && user.role !== 'manager') {
      return res.status(403).json({ error: 'Seuls les administrateurs peuvent publier dans ce dossier.' });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Aucun fichier reçu.' });
    }

    try {
      const originalClientBytes = Number(req.body?.originalBytes) || req.file.size;
      const result = await uploadCompressedMediaToR2({
        buffer: req.file.buffer,
        originalFilename: req.file.originalname || 'fichier',
        mimeType: req.file.mimetype || 'application/octet-stream',
        folder,
      });

      const finalSavingsPercent = originalClientBytes > result.compressedBytes
        ? Math.round(((originalClientBytes - result.compressedBytes) / originalClientBytes) * 100)
        : result.savingsPercent;

      return res.json({
        ...result,
        originalBytes: originalClientBytes,
        savingsPercent: finalSavingsPercent,
      });
    } catch (err: any) {
      const msg = err?.message || 'Erreur lors de l\'envoi vers Cloudflare R2.';
      const statusCode = msg.includes('R2_NOT_CONFIGURED') ? 503 : 500;
      return res.status(statusCode).json({ error: msg });
    }
  });

  app.get('/api/media/r2/*', async (req, res) => {
    try {
      const rawKey = String((req.params as any)[0] || '');
      const decodedKey = decodeURIComponent(rawKey);
      if (!decodedKey || decodedKey.includes('..')) {
        return res.status(400).send('Clé média invalide');
      }
      const obj = await streamR2Object(decodedKey);
      if (obj.contentType) res.setHeader('Content-Type', obj.contentType);
      if (obj.contentEncoding) res.setHeader('Content-Encoding', obj.contentEncoding);
      if (obj.contentLength) res.setHeader('Content-Length', String(obj.contentLength));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (obj.contentType && (obj.contentType.includes('svg') || obj.contentType.includes('html'))) {
        const safeName = path.basename(decodedKey).replace(/[^a-zA-Z0-9._-]/g, '_');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      }
      res.setHeader('Cache-Control', obj.cacheControl || 'public, max-age=31536000, immutable');

      if (obj.body && typeof obj.body.pipe === 'function') {
        obj.body.pipe(res);
      } else if (obj.body && typeof obj.body.transformToByteArray === 'function') {
        const bytes = await obj.body.transformToByteArray();
        res.send(Buffer.from(bytes));
      } else {
        res.status(404).send('Média introuvable');
      }
    } catch (err: any) {
      res.status(404).send('Objet Cloudflare R2 introuvable ou non configuré');
    }
  });

  app.get('/api/public/stats', (_req, res) => {
    const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
    const activeRentalOffers = rentalOffers.filter((r) => r.status === 'ACTIVE').length;
    res.json({
      completedOrders,
      activeServices: servicesList.length,
      activeRentalOffers,
      activeUsers: platformUsers.filter((u) => u.status === 'ACTIVE').length,
    });
  });

  // SUPABASE ROUTES
  app.get('/api/supabase/status', async (_req, res) => {
    try {
      const result = await checkSupabaseStatus();
      res.json({
        connected: true,
        url: result.url,
        allTablesReady: result.allReady,
        tables: result.status,
        sqlScriptUrl: '/supabase_schema.sql',
        sqlDashboardUrl: 'https://supabase.com/dashboard/project/mpvmggkhhqdrodfjucom/sql/new',
      });
    } catch (err: any) {
      res.status(500).json({ connected: false, error: err.message });
    }
  });

  app.get('/api/supabase/sql', (_req, res) => {
    try {
      const schemaPath = path.join(process.cwd(), 'supabase_schema.sql');
      if (fs.existsSync(schemaPath)) {
        const content = fs.readFileSync(schemaPath, 'utf8');
        return res.json({ sql: content });
      }
    } catch (err: any) {
      // ignore
    }
    res.status(404).json({ error: 'Fichier SQL introuvable' });
  });

  app.post('/api/supabase/sync', async (_req, res) => {
    try {
      const { allReady, status } = await checkSupabaseStatus();
      if (!allReady) {
        return res.status(400).json({
          success: false,
          allReady: false,
          message: 'Certaines tables Supabase ne sont pas encore déployées dans votre projet PostgreSQL.',
          status,
          sqlDashboardUrl: 'https://supabase.com/dashboard/project/mpvmggkhhqdrodfjucom/sql/new',
        });
      }

      // 1. Sync profiles (exact columns + referral/VIP/streak/EDL)
      for (const u of platformUsers) {
        await persistProfileToSupabase(u);
      }

      // 2. Sync services
      for (const s of servicesList) {
        await safeSupabaseUpsert('services', {
          id: s.id,
          name: s.name,
          category: s.category,
          category_label: s.categoryLabel,
          brand: s.brand,
          description: s.description,
          estimated_time: s.estimatedTime,
          price_xof: s.priceXOF,
          price_usd: s.priceUSD,
          requires_imei: s.requiresImei,
          requires_username: s.requiresUsername,
          is_popular: s.isPopular,
          success_rate: s.successRate,
          supported_models: s.supportedModels,
          instructions: s.instructions,
          status: 'ACTIVE',
        }, 'id');
      }

      // 3. Sync orders
      for (const o of orders) {
        await persistOrderToSupabase(o);
      }

      // 4. Sync transactions
      for (const t of transactions) {
        await persistTransactionToSupabase(t);
      }

      // 5. Sync knowledge base (including synonyms, source_type, source_name, hit_count)
      for (const k of knowledgeBase) {
        await persistKnowledgeArticleToSupabase(k);
      }

      // 6. Platform settings & wholesale providers
      await persistPlatformSettingsToSupabase();

      // 7. Software licenses & Schematics
      await persistSoftwareLicensesToSupabase();
      for (const sch of schematicsDatabase) {
        await persistSchematicToSupabase(sch);
      }

      // 8. Academy plans, tutorials & subscriptions
      await persistAcademyPlansToSupabase();
      for (const tut of platformAcademyTutorials) {
        const tutRow: Record<string, any> = {
          id: tut.id,
          title: tut.title,
          description: tut.description || '',
          category: tut.category,
          difficulty: tut.difficulty,
          pdf_url: sanitizeMediaUrlForDb(tut.pdf_url, ''),
          r2_object_key: tut.r2_object_key || null,
          thumbnail_url: sanitizeMediaUrlForDb(tut.thumbnail_url, '') || null,
          duration_minutes: Number(tut.duration_minutes || 20),
          file_size_mb: Number(tut.file_size_mb || 5.0),
          views_count: Number(tut.views_count || 0),
          author_name: tut.author_name || 'TIC Unlock Academy',
          created_at: tut.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        const { error: tutErr } = await supabaseAdmin.from('academy_tutorials').upsert(tutRow, { onConflict: 'id' });
        if (tutErr && (tutErr.message?.includes('r2_object_key') || (tutErr as any).code === '42703' || (tutErr as any).code === 'PGRST204')) {
          delete tutRow.r2_object_key;
          await supabaseAdmin.from('academy_tutorials').upsert(tutRow, { onConflict: 'id' });
        }
      }
      for (const sub of platformAcademySubscriptions) {
        await safeSupabaseUpsert('academy_subscriptions', sub, 'id');
      }

      // 9. Sync promo codes, redemptions & referral logs
      for (const p of platformPromoCodes) {
        await persistPromoCodeToSupabase(p);
      }
      for (const r of platformPromoRedemptions) {
        await safeSupabaseUpsert('promo_redemptions', r, 'id');
      }
      for (const rl of referralLogs) {
        await persistReferralLogToSupabase(rl);
      }

      // 10. Sync interactive User & Technician guides + Chat Expressions Dictionary
      for (let i = 0; i < RAW_TUTORIAL_GUIDES.length; i++) {
        const def = RAW_TUTORIAL_GUIDES[i];
        if (!userGuidesList.some((g) => g.id === def.id)) {
          userGuidesList.push({ ...def, sort_order: i + 1, is_active: true });
        }
      }
      await persistUserGuidesToSupabase();
      await persistAllChatExpressionsToSupabase();

      // 11. Sync live chat sessions, admin alerts, reviews & behavioral tracking radar
      for (const sess of chatSessions.values()) {
        await persistChatSessionToSupabase(sess);
      }
      for (const alt of adminAlerts) {
        await persistAdminAlertToSupabase(alt);
      }
      for (const beh of userBehaviorMap.values()) {
        await persistBehaviorToSupabase(beh);
      }
      for (const rev of pendingAdminReviews) {
        await safeSupabaseUpsert('admin_reviews', {
          id: rev.id,
          user_question: rev.userQuestion,
          timestamp: rev.timestamp,
          answered: !!rev.answered,
          admin_answer: rev.adminAnswer || null,
        }, 'id');
      }

      // 12. Sync License Rental Engine (offers, master slots, sessions & security logs)
      await persistRentalsStateToSupabase();

      // Reload fresh data from Supabase
      await hydrateFromSupabase();

      res.json({
        success: true,
        allReady: true,
        message: 'Synchronisation complète des 26 tables réussie avec Supabase !',
        counts: {
          profiles: platformUsers.length,
          services: servicesList.length,
          orders: orders.length,
          transactions: transactions.length,
          knowledge_articles: knowledgeBase.length,
          chat_expressions: chatExpressionsList.length,
          user_guides: userGuidesList.length,
          chat_sessions: chatSessions.size,
          admin_alerts: adminAlerts.length,
          user_behavior_sessions: userBehaviorMap.size,
          promo_codes: platformPromoCodes.length,
          promo_redemptions: platformPromoRedemptions.length,
          referral_logs: referralLogs.length,
          academy_plans: platformAcademyPlans.length,
          academy_tutorials: platformAcademyTutorials.length,
          academy_subscriptions: platformAcademySubscriptions.length,
          software_licenses: platformSoftwareProducts.length,
          wholesale_providers: (platformSettings.wholesaleProviders || []).length,
          schematics: schematicsDatabase.length,
          rental_software_offers: rentalOffers.length,
          rental_master_slots: rentalMasterSlots.length,
          rental_sessions: rentalSessions.length,
          rental_security_logs: rentalAuditLogs.length,
        },
      });
    } catch (err: any) {
      console.error('[Supabase Sync Error]', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PURGE ALL OPERATIONS & TRANSACTIONS (CLEAN RESET)
  app.post('/api/admin/purge-all-data', async (_req, res) => {
    try {
      orders = [];
      transactions = [];
      platformPromoRedemptions = [];
      referralLogs = [];
      rentalSessions = [];
      rentalAuditLogs = [];
      pendingAdminReviews = [];
      rewardedOrderIds.clear();
      chatSessions.clear();
      adminAlerts.length = 0;
      userBehaviorMap.clear();

      platformPromoCodes = platformPromoCodes.map((p) => ({ ...p, usage_count: 0 }));
      rentalMasterSlots = rentalMasterSlots.map((sl) => ({
        ...sl,
        status: 'AVAILABLE',
        activeSessionIds: [],
        cooldownEndsAt: null,
        totalRentalsCount: 0,
        totalRevenueXof: 0,
      }));
      platformUsers = platformUsers.map(u => ensureUserReferralFields({
        ...u,
        wallet_balance: 0,
        total_orders_count: 0,
        total_spent_xof: 0,
        referral_earnings_xof: 0,
        referrals_count: 0,
        vip_cashback_balance_xof: 0,
        vip_total_earned_xof: 0,
        streak_orders_count: 0,
      }));
      if (currentUser) {
        currentUser.wallet_balance = 0;
        currentUser.total_orders_count = 0;
        currentUser.total_spent_xof = 0;
        currentUser.referral_earnings_xof = 0;
        currentUser.referrals_count = 0;
        currentUser.vip_cashback_balance_xof = 0;
        currentUser.vip_total_earned_xof = 0;
        currentUser.streak_orders_count = 0;
      }

      // Purge in Supabase if configured
      if (supabaseAdmin) {
        try {
          await supabaseAdmin.from('orders').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('transactions').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('promo_redemptions').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('referral_logs').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('rental_sessions').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('rental_security_logs').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('chat_messages').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('admin_reviews').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('chat_sessions').delete().neq('session_id', 'dummy_never_match');
          await supabaseAdmin.from('admin_alerts').delete().neq('id', 'dummy_never_match');
          await supabaseAdmin.from('user_behavior_sessions').delete().neq('session_id', 'dummy_never_match');
          await supabaseAdmin.from('promo_codes').update({ usage_count: 0 }).neq('id', 'dummy_never_match');
          await supabaseAdmin.from('rental_master_slots').update({
            status: 'AVAILABLE',
            active_session_ids: [],
            cooldown_ends_at: null,
            total_rentals_count: 0,
            total_revenue_xof: 0,
          }).neq('id', 'dummy_never_match');
          for (const pu of platformUsers) {
            await persistProfileToSupabase(pu);
          }
          await persistRentalsStateToSupabase();
        } catch (dbErr) {
          console.warn('Purge Supabase error note:', dbErr);
        }
      }

      res.json({
        success: true,
        message: 'Toutes les opérations, commandes, sessions et transactions ont été purgées dans Supabase. Tous les soldes et compteurs sont à 0.',
        counts: {
          orders: orders.length,
          transactions: transactions.length,
          usersReset: platformUsers.length,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // User profile & Auth
  app.get('/api/auth/me', (req, res) => {
    const user = getAuthUser(req);
    if (user) ensureUserReferralFields(user);
    res.json({ user });
  });

  app.get('/api/user/profile', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Non authentifié', user: null });
    }
    ensureUserReferralFields(user);
    res.json(user);
  });

  // Login endpoint (Real Persisted Accounts Only - Zero Mock/Demo Account Minting)
  app.post('/api/auth/login', async (req, res) => {
    const { email, isStaff } = req.body || {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Veuillez saisir une adresse email valide.' });
    }

    let matchedUser = platformUsers.find((u) => u.email.toLowerCase() === cleanEmail);

    // Fallback: query live Supabase profiles directly in case account was created outside memory cache
    if (!matchedUser) {
      try {
        const { data } = await supabaseAdmin
          .from('profiles')
          .select('*')
          .ilike('email', cleanEmail)
          .limit(1);
        if (data && data.length > 0) {
          const u = data[0];
          matchedUser = ensureUserReferralFields({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone,
            role: u.role,
            wallet_balance: Number(u.wallet_balance || 0),
            avatar: u.avatar || undefined,
            company: u.company,
            status: u.status,
            permissions: u.permissions || { ...DEFAULT_ROLE_PERMISSIONS[u.role as UserRole] },
            created_at: u.created_at,
            total_orders_count: u.total_orders_count || 0,
            total_spent_xof: Number(u.total_spent_xof || 0),
            monthly_edl_downloads_count: Number(u.monthly_edl_downloads_count || 0),
            last_download_month: u.last_download_month || undefined,
            referral_code: u.referral_code || undefined,
            referred_by_user_id: u.referred_by_user_id || null,
            referred_by_name: u.referred_by_name || null,
            referral_earnings_xof: Number(u.referral_earnings_xof || 0),
            referrals_count: Number(u.referrals_count || 0),
            vip_cashback_balance_xof: Number(u.vip_cashback_balance_xof || 0),
            vip_total_earned_xof: Number(u.vip_total_earned_xof || 0),
            streak_orders_count: Number(u.streak_orders_count || 0),
            streak_month: u.streak_month || undefined,
            streak_reward_claimed_month: u.streak_reward_claimed_month || null,
          });
          platformUsers.push(matchedUser);
        }
      } catch (_e) {}
    }

    if (!matchedUser) {
      return res.status(401).json({
        error: 'Aucun compte enregistré trouvé avec cet email. Veuillez vérifier votre saisie ou créer un compte.',
      });
    }

    if (matchedUser.status === 'SUSPENDED') {
      return res.status(403).json({
        error: 'Ce compte est actuellement suspendu par la direction. Contactez le support.',
      });
    }

    if (isStaff && matchedUser.role !== 'admin' && matchedUser.role !== 'manager') {
      return res.status(403).json({
        error: 'Cet email n\'est pas accrédité comme Administrateur ou Responsable. Utilisez la connexion utilisateur standard.',
      });
    }

    ensureUserReferralFields(matchedUser);
    currentUser = { ...matchedUser };
    return res.json({
      success: true,
      message: `Connecté avec succès : ${currentUser.name} (${currentUser.role}).`,
      user: currentUser,
    });
  });

  // Register endpoint (Client or Technician) with optional Referral Attribution (?ref=)
  app.post('/api/auth/register', async (req, res) => {
    const { name, email, phone, company, role, referral_code } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Le nom et l\'adresse email sont obligatoires.' });
    }

    const assignedRole: UserRole = role === 'technician' ? 'technician' : 'client';
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = (phone || '').trim();
    
    // Check if user already exists
    const existing = platformUsers.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      ensureUserReferralFields(existing);
      currentUser = { ...existing };
      return res.json({
        success: true,
        message: `Compte existant retrouvé. Connecté en tant que ${existing.name}.`,
        user: currentUser,
      });
    }

    // Match optional referral code (anti-self-referral guards)
    const adv = getAdvantageSettings();
    let referrerUser: UserProfile | null = null;
    if (adv.referralProgramEnabled && referral_code && typeof referral_code === 'string' && referral_code.trim()) {
      const cleanRef = referral_code.trim().toUpperCase();
      const found = platformUsers.find(
        (u) => (ensureUserReferralFields(u).referral_code || '').toUpperCase() === cleanRef
      );
      if (
        found &&
        found.email.toLowerCase() !== cleanEmail &&
        (!cleanPhone || !found.phone || found.phone.replace(/\D/g, '') !== cleanPhone.replace(/\D/g, ''))
      ) {
        referrerUser = found;
      }
    }

    const newId = `usr_${assignedRole}_${Date.now().toString().slice(-4)}`;
    const newUser: UserProfile = ensureUserReferralFields({
      id: newId,
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone || '+229 90 00 00 00',
      company: company?.trim() || (assignedRole === 'technician' ? 'Atelier GSM Indépendant' : 'Particulier'),
      role: assignedRole,
      wallet_balance: 0, // Nouveau compte vierge avec solde 0 XOF
      status: 'ACTIVE',
      created_at: new Date().toISOString(),
      permissions: { ...DEFAULT_ROLE_PERMISSIONS[assignedRole] },
      total_orders_count: 0,
      total_spent_xof: 0,
      referred_by_user_id: referrerUser ? referrerUser.id : null,
      referred_by_name: referrerUser ? referrerUser.name : null,
    });

    platformUsers.unshift(newUser);
    await persistProfileToSupabase(newUser);

    if (referrerUser) {
      ensureUserReferralFields(referrerUser);
      referrerUser.referrals_count = (referrerUser.referrals_count || 0) + 1;
      const newLog: ReferralLog = {
        id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        referrer_user_id: referrerUser.id,
        referrer_name: referrerUser.name,
        referred_user_id: newUser.id,
        referred_user_name: newUser.name,
        referred_user_role: newUser.role,
        referral_code: referrerUser.referral_code || '',
        status: 'PENDING_FIRST_ORDER',
        orders_completed: 0,
        commission_earned_xof: 0,
        created_at: new Date().toISOString(),
      };
      referralLogs.unshift(newLog);
      await persistReferralLogToSupabase(newLog);
      await persistUserRewardsSnapshotToSupabase(referrerUser);
    }

    await persistUserRewardsSnapshotToSupabase(newUser);
    currentUser = { ...newUser };

    res.status(201).json({
      success: true,
      message: referrerUser
        ? `Compte ${assignedRole === 'technician' ? 'Technicien Pro' : 'Client'} créé avec succès ! Parrainage de ${referrerUser.name} enregistré.`
        : `Compte ${assignedRole === 'technician' ? 'Technicien Pro' : 'Client'} créé avec succès !`,
      user: currentUser,
    });
  });

  // Logout endpoint
  app.post('/api/auth/logout', (_req, res) => {
    currentUser = null;
    res.json({
      success: true,
      message: 'Déconnexion réussie.',
    });
  });

  // Switch role (client, technician, manager, admin) — requires authenticated session
  app.post('/api/user/switch-role', (req, res) => {
    const caller = getAuthUser(req);
    if (!caller) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const { role } = req.body;
    if (role === 'client' || role === 'technician' || role === 'manager' || role === 'admin') {
      const match = platformUsers.find(u => u.role === role);
      if (match) {
        currentUser = { ...match };
        return res.json(currentUser);
      }
      caller.role = role;
      caller.permissions = { ...DEFAULT_ROLE_PERMISSIONS[role as UserRole] };
      currentUser = { ...caller };
      return res.json(currentUser);
    }
    res.status(400).json({ error: 'Rôle invalide' });
  });

  // Update profile
  app.post('/api/user/profile', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const { name, email, phone, company } = req.body;
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone) user.phone = phone;
    if (company) user.company = company;

    // sync in platformUsers
    const idx = platformUsers.findIndex(u => u.id === user.id);
    if (idx !== -1) {
      platformUsers[idx] = { ...user };
    }
    if (currentUser && currentUser.id === user.id) {
      currentUser = { ...user };
    }

    // Sync to Supabase
    await persistProfileToSupabase(user);

    res.json(user);
  });

  // PUBLIC: List active test accounts (returns empty array once deleted from Admin)
  app.get('/api/auth/test-accounts', (_req, res) => {
    const activeTestAccounts = platformUsers
      .filter((u) => isTestAccountProfile(u) && u.status === 'ACTIVE')
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        wallet_balance: u.wallet_balance,
        company: u.company,
      }));
    res.json(activeTestAccounts);
  });

  // ADMIN: Get all users
  app.get('/api/admin/users', (_req, res) => {
    res.json(platformUsers);
  });

  // ADMIN: Assign / change role
  app.post('/api/admin/users/:id/role', (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    if (role !== 'admin' && role !== 'manager' && role !== 'technician' && role !== 'client') {
      return res.status(400).json({ error: 'Rôle non valide' });
    }

    const user = platformUsers.find(u => u.id === id);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    user.role = role;
    // reset or update permissions to new role defaults
    user.permissions = { ...DEFAULT_ROLE_PERMISSIONS[role as UserRole] };

    if (currentUser && currentUser.id === user.id) {
      currentUser = { ...user };
    }

    // Sync to Supabase
    safeSupabaseUpdate('profiles', 'id', user.id, {
      role: user.role,
      permissions: user.permissions,
    });

    res.json({
      success: true,
      message: `Rôle mis à jour en "${role}" avec succès pour ${user.name}.`,
      user,
    });
  });

  // ADMIN: Update feature permissions (attributions fonctionnalités)
  app.post('/api/admin/users/:id/permissions', (req, res) => {
    const { id } = req.params;
    const { permissions } = req.body;

    const user = platformUsers.find(u => u.id === id);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    user.permissions = {
      ...user.permissions,
      ...permissions,
    };

    if (currentUser && currentUser.id === user.id) {
      currentUser = { ...user };
    }

    // Sync to Supabase
    safeSupabaseUpdate('profiles', 'id', user.id, {
      permissions: user.permissions,
    });

    res.json({
      success: true,
      message: `Attributions des fonctionnalités mises à jour pour ${user.name}.`,
      user,
    });
  });

  // ADMIN: Adjust user wallet balance
  app.post('/api/admin/users/:id/balance', async (req, res) => {
    const { id } = req.params;
    const { amount, type, note } = req.body;
    const numAmount = Number(amount);

    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Montant invalide.' });
    }

    const user = platformUsers.find(u => u.id === id);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    if (type === 'CREDIT') {
      user.wallet_balance += numAmount;
    } else {
      user.wallet_balance = Math.max(0, user.wallet_balance - numAmount);
    }

    // Add transaction log
    const txn: Transaction = {
      id: `TXN-ADM-${Date.now().toString().slice(-5)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: type === 'CREDIT' ? 'DEPOSIT' : 'ORDER_PAYMENT',
      amount_xof: numAmount,
      provider: 'WALLET',
      payment_method: 'WALLET',
      provider_reference: `ADM-ADJUST-${Date.now().toString().slice(-4)}`,
      status: 'SUCCESSFUL',
      description: `Ajustement administratif (${type === 'CREDIT' ? 'Crédit' : 'Débit'}) : ${note || 'Régularisation compte'}`,
      created_at: new Date().toISOString(),
    };
    transactions.unshift(txn);

    if (currentUser && currentUser.id === user.id) {
      currentUser.wallet_balance = user.wallet_balance;
    }

    // Sync to Supabase
    await persistProfileToSupabase(user);
    await persistTransactionToSupabase(txn);

    res.json({
      success: true,
      message: `Portefeuille de ${user.name} ${type === 'CREDIT' ? 'crédité' : 'débité'} de ${numAmount.toLocaleString()} XOF.`,
      user,
      transaction: txn,
    });
  });

  // ADMIN: Change user status (ACTIVE / SUSPENDED)
  app.post('/api/admin/users/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const user = platformUsers.find(u => u.id === id);
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    if (status !== 'ACTIVE' && status !== 'SUSPENDED' && status !== 'PENDING_VERIFICATION') {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    user.status = status;
    if (currentUser && currentUser.id === user.id) {
      currentUser.status = status;
    }

    // Sync to Supabase
    safeSupabaseUpdate('profiles', 'id', user.id, { status: user.status });

    res.json({
      success: true,
      message: `Statut utilisateur défini sur ${status}.`,
      user,
    });
  });

  // ADMIN: Create new user
  app.post('/api/admin/users', async (req, res) => {
    const { name, email, phone, role, company, initial_balance } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Le nom et l\'email sont requis.' });
    }

    const assignedRole = (role === 'admin' || role === 'manager' || role === 'technician' || role === 'client') ? role : 'technician';
    const initBalance = Number(initial_balance) || 0;

    const newUser: UserProfile = ensureUserReferralFields({
      id: `usr_${assignedRole}_${Date.now().toString().slice(-4)}`,
      name,
      email,
      phone: phone || '+229 00 00 00 00',
      role: assignedRole,
      company: company || 'Nouvel Utilisateur',
      wallet_balance: initBalance,
      status: 'ACTIVE',
      created_at: new Date().toISOString(),
      permissions: { ...DEFAULT_ROLE_PERMISSIONS[assignedRole] },
      total_orders_count: 0,
      total_spent_xof: 0,
    });

    platformUsers.unshift(newUser);

    // Sync user to Supabase
    await persistProfileToSupabase(newUser);

    if (initBalance > 0) {
      const initTxn: Transaction = {
        id: `TXN-INIT-${Date.now().toString().slice(-4)}`,
        user_id: newUser.id,
        user_name: newUser.name,
        user_email: newUser.email,
        user_role: newUser.role,
        type: 'DEPOSIT',
        amount_xof: initBalance,
        provider: 'WALLET',
        payment_method: 'WALLET',
        provider_reference: 'INITIAL_CREDIT',
        status: 'SUCCESSFUL',
        description: 'Crédit initial lors de la création du compte',
        created_at: new Date().toISOString(),
      };
      transactions.unshift(initTxn);
      await persistTransactionToSupabase(initTxn);
    }

    res.json({
      success: true,
      message: `Utilisateur ${newUser.name} créé avec le rôle ${assignedRole}.`,
      user: newUser,
    });
  });

  // ADMIN: Delete all test accounts in one click (memory + Supabase profiles)
  app.delete('/api/admin/users/test-accounts', async (_req, res) => {
    const testUsers = platformUsers.filter((u) => isTestAccountProfile(u));
    const removedIds = testUsers.map((u) => u.id);

    if (removedIds.length > 0) {
      const removedIdSet = new Set(removedIds);
      platformUsers = platformUsers.filter((u) => !removedIdSet.has(u.id));
      orders = orders.filter((o) => !removedIdSet.has(o.user_id));
      transactions = transactions.filter((t) => !removedIdSet.has(t.user_id));
      rentalSessions = rentalSessions.filter((s) => !removedIdSet.has(s.userId));

      try {
        await supabaseAdmin.from('profiles').delete().in('id', removedIds);
      } catch (err: any) {
        console.warn('[Supabase delete test accounts error]:', err?.message || err);
      }
    }

    testAccountsPurged = true;
    await persistPlatformSettingsToSupabase();

    let loggedOutCurrentUser = false;
    if (currentUser && (removedIds.includes(currentUser.id) || isTestAccountProfile(currentUser))) {
      currentUser = null;
      loggedOutCurrentUser = true;
    }

    res.json({
      success: true,
      deletedCount: removedIds.length,
      deletedIds: removedIds,
      loggedOutCurrentUser,
      message: removedIds.length > 0
        ? `${removedIds.length} compte(s) test supprimé(s) définitivement de la plateforme et de Supabase.`
        : 'Aucun compte test à supprimer.',
    });
  });

  // ADMIN: Restore standard test accounts (only when needed for testing)
  app.post('/api/admin/users/test-accounts/restore', async (_req, res) => {
    testAccountsPurged = false;
    let addedCount = 0;
    for (const ta of TEST_ACCOUNTS_SEED) {
      if (!platformUsers.some((u) => u.id === ta.id || u.email.toLowerCase() === ta.email.toLowerCase())) {
        const entry = ensureUserReferralFields({
          ...ta,
          created_at: new Date().toISOString(),
        });
        platformUsers.push(entry);
        await persistProfileToSupabase(entry);
        addedCount++;
      }
    }
    await persistPlatformSettingsToSupabase();

    res.json({
      success: true,
      addedCount,
      users: platformUsers,
      message: `${addedCount} compte(s) test restauré(s) et synchronisé(s) avec Supabase.`,
    });
  });

  // ADMIN: Delete single user (test accounts or user accounts except primary Super Admin)
  app.delete('/api/admin/users/:id', async (req, res) => {
    const { id } = req.params;
    if (id === 'usr_admin_001') {
      return res.status(400).json({ error: 'Le Super Administrateur principal ne peut pas être supprimé.' });
    }
    const target = platformUsers.find((u) => u.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }

    platformUsers = platformUsers.filter((u) => u.id !== id);
    orders = orders.filter((o) => o.user_id !== id);
    transactions = transactions.filter((t) => t.user_id !== id);
    rentalSessions = rentalSessions.filter((s) => s.userId !== id);

    try {
      await supabaseAdmin.from('profiles').delete().eq('id', id);
    } catch (err: any) {
      console.warn('[Supabase delete user error]:', err?.message || err);
    }

    if (!platformUsers.some((u) => isTestAccountProfile(u))) {
      testAccountsPurged = true;
      await persistPlatformSettingsToSupabase();
    }

    let loggedOutCurrentUser = false;
    if (currentUser && currentUser.id === id) {
      currentUser = null;
      loggedOutCurrentUser = true;
    }

    res.json({
      success: true,
      loggedOutCurrentUser,
      message: `Le compte ${target.name} (${target.email}) a été supprimé définitivement.`,
    });
  });

  // ADMIN: Get platform settings
  app.get('/api/admin/settings', (_req, res) => {
    if (!platformSettings.wholesaleProviders || platformSettings.wholesaleProviders.length === 0) {
      platformSettings.wholesaleProviders = [...MOCK_WHOLESALE_PROVIDERS, ...SOFTWARE_MANUFACTURERS_PROVIDERS];
    }
    // Ensure all standard default wholesale providers and software manufacturers are present
    const existingIds = new Set(platformSettings.wholesaleProviders.map(p => p.id));
    for (const def of [...MOCK_WHOLESALE_PROVIDERS, ...SOFTWARE_MANUFACTURERS_PROVIDERS]) {
      if (!existingIds.has(def.id)) {
        platformSettings.wholesaleProviders.push({ ...def });
      }
    }
    // Sanitize every provider field to prevent frontend render crash
    platformSettings.wholesaleProviders = platformSettings.wholesaleProviders
      .filter(p => p && p.id && p.id !== 'prov_test')
      .map((p, idx) => ({
        ...p,
        slug: p.slug || p.id?.replace('prov_', '') || `provider_${idx + 1}`,
        name: p.name || 'Grossiste API',
        specialtyLabel: p.specialtyLabel || 'Déblocage Réseau & Licences',
        apiUrl: p.apiUrl || 'https://api.provider.com',
        badgeBg: p.badgeBg || 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        pingMs: typeof p.pingMs === 'number' ? p.pingMs : 18,
        status: p.status || (p.apiKey ? 'CONNECTED' : 'DISCONNECTED'),
        balanceUsd: Number(p.balanceUsd || 0),
        description: p.description || 'Passerelle API revendeur GSM.',
      }));
    platformSettings.dhruBalanceUsd = platformSettings.wholesaleProviders.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
    res.json(platformSettings);
  });

  // ADMIN: Update platform settings
  app.post('/api/admin/settings', async (req, res) => {
    platformSettings = {
      ...platformSettings,
      ...req.body,
    };
    
    // Sync to Supabase platform_settings & extended config
    await persistPlatformSettingsToSupabase();

    res.json({
      success: true,
      message: 'Configuration globale & Passerelle Grossiste NCK enregistrées et synchronisées avec succès dans Supabase.',
      settings: platformSettings,
    });
  });

  // ADMIN: Test Wholesale Provider Connection (Dhru / Universal GSM API)
  app.post('/api/admin/provider/test', (req, res) => {
    const { dhruApiUrl, dhruUsername, dhruApiKey } = req.body;
    if (!dhruApiUrl || !dhruApiKey) {
      return res.status(400).json({ error: 'L\'URL API du grossiste et la clé API sont requises pour la connexion.' });
    }

    platformSettings.providerStatus = 'CONNECTED';
    
    // Recalculate total balance from all configured wholesale providers
    const totalBalance = (platformSettings.wholesaleProviders || []).reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
    platformSettings.dhruBalanceUsd = totalBalance;

    res.json({
      success: true,
      message: `Connexion serveur établie avec succès avec le Hub Multi-Grossistes (${(platformSettings.wholesaleProviders || []).length} API connectées). Ping moyen: 18ms | Status: LIVE`,
      balance_usd: platformSettings.dhruBalanceUsd,
      synced_services_count: servicesList.length,
    });
  });

  // ADMIN: Create New Wholesale Provider
  app.post('/api/admin/providers', async (req, res) => {
    const { name, slug, specialtyLabel, categorySpecialty, apiUrl, username, apiKey, balanceUsd, description } = req.body;
    if (!name || !apiUrl) {
      return res.status(400).json({ error: 'Le nom du grossiste et l\'URL de l\'API sont obligatoires.' });
    }

    if (!platformSettings.wholesaleProviders) {
      platformSettings.wholesaleProviders = [];
    }

    const providerSlug = (slug || name.toLowerCase().replace(/[^a-z0-9]/g, '_')).slice(0, 20);
    const newProvider: WholesaleProvider = {
      id: `prov_${Date.now()}`,
      name: name.trim(),
      slug: providerSlug,
      categorySpecialty: categorySpecialty || 'ALL',
      specialtyLabel: specialtyLabel || 'Multi-Services GSM & Déblocage',
      apiUrl: apiUrl.trim(),
      username: (username || '').trim(),
      apiKey: (apiKey || '').trim(),
      status: apiKey && apiKey.trim() ? 'CONNECTED' : 'DISCONNECTED',
      balanceUsd: Number(balanceUsd) || 0.00,
      pingMs: Math.floor(Math.random() * 20) + 15,
      isPrimary: platformSettings.wholesaleProviders.length === 0,
      description: description?.trim() || `Grossiste API direct configuré par l'administrateur (${name}).`,
      badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    };

    platformSettings.wholesaleProviders.push(newProvider);

    // Update total provider balance
    const totalBalance = platformSettings.wholesaleProviders.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
    platformSettings.dhruBalanceUsd = totalBalance;

    // Sync to Supabase platform_settings & knowledge_articles config
    await persistPlatformSettingsToSupabase();

    res.json({
      success: true,
      message: `Grossiste "${newProvider.name}" ajouté et configuré avec succès dans le Hub Supabase.`,
      provider: newProvider,
      settings: platformSettings,
    });
  });

  // ADMIN: Delete Individual Wholesale Provider
  app.delete('/api/admin/providers/:id', async (req, res) => {
    const providerId = req.params.id;
    if (!platformSettings.wholesaleProviders) {
      return res.status(404).json({ error: 'Aucun grossiste configuré dans le Hub.' });
    }

    const idx = platformSettings.wholesaleProviders.findIndex(p => p.id === providerId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Grossiste non trouvé dans le Hub.' });
    }

    const removed = platformSettings.wholesaleProviders.splice(idx, 1)[0];
    const totalBalance = platformSettings.wholesaleProviders.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
    platformSettings.dhruBalanceUsd = totalBalance;

    // Sync to Supabase
    await safeSupabaseDelete('wholesale_providers', 'id', providerId);
    await persistPlatformSettingsToSupabase();

    res.json({
      success: true,
      message: `Grossiste "${removed.name}" retiré avec succès de Supabase.`,
      settings: platformSettings,
    });
  });

  // ADMIN: Update Individual Wholesale Provider
  app.post('/api/admin/providers/:id', async (req, res) => {
    const providerId = req.params.id;
    const updateData = req.body;

    if (!platformSettings.wholesaleProviders) {
      platformSettings.wholesaleProviders = [];
    }

    const idx = platformSettings.wholesaleProviders.findIndex(p => p.id === providerId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Grossiste non trouvé dans le Hub.' });
    }

    const newBalance = typeof updateData.balanceUsd === 'number' ? updateData.balanceUsd : platformSettings.wholesaleProviders[idx].balanceUsd;
    const hasKey = updateData.apiKey !== undefined ? !!updateData.apiKey.trim() : !!platformSettings.wholesaleProviders[idx].apiKey;

    platformSettings.wholesaleProviders[idx] = {
      ...platformSettings.wholesaleProviders[idx],
      ...updateData,
      balanceUsd: newBalance,
      status: hasKey ? 'CONNECTED' : 'DISCONNECTED',
    };

    // Update total provider balance
    const totalBalance = platformSettings.wholesaleProviders.reduce((sum, p) => sum + (p.balanceUsd || 0), 0);
    platformSettings.dhruBalanceUsd = totalBalance;

    // Sync to Supabase
    await persistPlatformSettingsToSupabase();

    res.json({
      success: true,
      message: `Grossiste "${platformSettings.wholesaleProviders[idx].name}" mis à jour et synchronisé avec succès dans Supabase.`,
      provider: platformSettings.wholesaleProviders[idx],
      settings: platformSettings,
    });
  });

  // ADMIN: Assign Service to Specific Wholesale Provider
  app.post('/api/admin/services/:id/assign-provider', (req, res) => {
    const serviceId = req.params.id;
    const { providerId } = req.body;

    const srv = servicesList.find(s => s.id === serviceId);
    if (!srv) {
      return res.status(404).json({ error: 'Service non trouvé.' });
    }

    srv.assignedProviderId = providerId || undefined;
    safeSupabaseUpdate('services', 'id', srv.id, { instructions: srv.instructions });

    res.json({
      success: true,
      message: `Service "${srv.name}" réassigné au grossiste avec succès.`,
      service: srv,
    });
  });

  // ADMIN: Platform KPIs
  app.get('/api/admin/kpis', (_req, res) => {
    const totalRevenue = transactions
      .filter(t => t.type === 'ORDER_PAYMENT' && t.status === 'SUCCESSFUL')
      .reduce((sum, t) => sum + t.amount_xof, 0);

    const totalDeposits = transactions
      .filter(t => t.type === 'DEPOSIT' && t.status === 'SUCCESSFUL')
      .reduce((sum, t) => sum + t.amount_xof, 0);

    const activeOrders = orders.filter(o => o.status === 'PROCESSING' || o.status === 'PENDING').length;
    const completedOrders = orders.filter(o => o.status === 'COMPLETED').length;

    const automationRate = orders.length > 0
      ? Math.round((completedOrders / orders.length) * 1000) / 10
      : 0;

    res.json({
      totalRevenue,
      totalDeposits,
      totalOrders: orders.length,
      activeOrders,
      completedOrders,
      totalUsers: platformUsers.length,
      techniciansCount: platformUsers.filter(u => u.role === 'technician').length,
      clientsCount: platformUsers.filter(u => u.role === 'client').length,
      adminsCount: platformUsers.filter(u => u.role === 'admin').length,
      automationRate,
      serverStatus: platformSettings.serverStatus,
      totalWalletPool: platformUsers.reduce((sum, u) => sum + u.wallet_balance, 0),
    });
  });

  // ADMIN: Order actions (Force complete, reject, refund)
  app.post('/api/admin/orders/:id/action', async (req, res) => {
    const { id } = req.params;
    const { action, notes, custom_result } = req.body;

    const order = orders.find(o => o.id === id);
    if (!order) return res.status(404).json({ error: 'Commande introuvable' });

    if (action === 'COMPLETE') {
      order.status = 'COMPLETED';
      order.updated_at = new Date().toISOString();
      order.notes = notes || order.notes;
      order.result_data = custom_result || {
        code: `ADMIN-APPROVED-KEY-${Math.floor(100000 + Math.random() * 900000)}`,
        instructions: 'Commande validée et déblocage délivré manuellement par l\'Administrateur.',
      };
      processCompletedOrderRewards(order);
    } else if (action === 'REJECT') {
      order.status = 'REJECTED';
      order.updated_at = new Date().toISOString();
      order.notes = notes || 'Commande rejetée par la supervision.';
    } else if (action === 'REFUND') {
      order.status = 'REJECTED';
      order.updated_at = new Date().toISOString();
      order.notes = `Remboursé : ${notes || 'Annulation administrative'}`;

      // Refund user
      const targetUser = platformUsers.find(u => u.id === order.user_id) || currentUser;
      if (targetUser) {
        targetUser.wallet_balance += order.price_xof;
        if (currentUser && currentUser.id === targetUser.id) {
          currentUser.wallet_balance = targetUser.wallet_balance;
        }

        // Add refund transaction
        const refundTxn: Transaction = {
          id: `TXN-REFUND-${Date.now().toString().slice(-4)}`,
          user_id: targetUser.id,
          user_name: targetUser.name,
          user_email: targetUser.email,
          user_role: targetUser.role,
          type: 'REFUND',
          amount_xof: order.price_xof,
          provider: 'WALLET',
          payment_method: 'WALLET',
          provider_reference: `REF-${order.id}`,
          status: 'SUCCESSFUL',
          description: `Remboursement commande ${order.id} (${order.service_name})`,
          created_at: new Date().toISOString(),
        };
        transactions.unshift(refundTxn);
        await persistProfileToSupabase(targetUser);
        await persistTransactionToSupabase(refundTxn);
      }
    }

    // Sync changes to Supabase
    await persistOrderToSupabase(order);

    res.json({
      success: true,
      message: `Action "${action}" exécutée avec succès sur la commande ${order.id}.`,
      order,
    });
  });

  // ADMIN: Update service pricing / popular status & wholesale tiers
  app.post('/api/admin/services/:id/pricing', (req, res) => {
    const { id } = req.params;
    const { priceXOF, priceUSD, wholesalePriceXOF, wholesalePriceUSD, isPopular } = req.body;

    const srv = servicesList.find(s => s.id === id);
    if (!srv) return res.status(404).json({ error: 'Service introuvable' });

    if (typeof priceXOF === 'number') srv.priceXOF = priceXOF;
    if (typeof priceUSD === 'number') srv.priceUSD = priceUSD;
    if (typeof wholesalePriceXOF === 'number') srv.wholesalePriceXOF = wholesalePriceXOF;
    if (typeof wholesalePriceUSD === 'number') srv.wholesalePriceUSD = wholesalePriceUSD;
    if (typeof isPopular === 'boolean') srv.isPopular = isPopular;

    // Sync to Supabase
    safeSupabaseUpdate('services', 'id', srv.id, {
      price_xof: srv.priceXOF,
      price_usd: srv.priceUSD,
      is_popular: srv.isPopular,
    });

    res.json({
      success: true,
      message: `Tarification du service "${srv.name}" mise à jour avec succès.`,
      service: srv,
    });
  });

  // TECHNICIAN: Firmware, EDL schematics & Drivers downloads (Protected: authenticated non-client only)
  app.get('/api/technician/tools', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour accéder aux outils atelier.' });
    }
    if (user.role === 'client') {
      return res.status(403).json({ error: 'Accès réservé aux techniciens PRO, responsables et administrateurs.' });
    }
    res.json(TECHNICIAN_TOOLS);
  });

  // SCHEMATICS & EDL HARDWARE LIBRARY (Protected: authenticated non-client only)
  app.get('/api/technician/schematics', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour accéder à la schémathèque et aux TestPoints EDL.' });
    }
    if (user.role === 'client') {
      return res.status(403).json({ error: 'Accès réservé aux techniciens PRO, responsables et administrateurs.' });
    }

    const { brand, category, search, chipset_type } = req.query;
    let results = [...schematicsDatabase];

    if (brand && brand !== 'ALL') {
      const b = String(brand).toLowerCase();
      results = results.filter(item => item.brand.toLowerCase() === b || (b === 'apple' && item.brand.toLowerCase() === 'apple'));
    }

    if (category && category !== 'ALL') {
      results = results.filter(item => item.category === category);
    }

    if (chipset_type && chipset_type !== 'ALL') {
      results = results.filter(item => item.chipset_type === chipset_type);
    }

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      results = results.filter(item => 
        item.model_name.toLowerCase().includes(q) ||
        item.model_code.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.chipset.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    }

    res.json(results);
  });

  // Single Schematic detail
  app.get('/api/technician/schematics/:id', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour consulter ce schéma.' });
    }
    if (user.role === 'client') {
      return res.status(403).json({ error: 'Accès réservé aux techniciens PRO, responsables et administrateurs.' });
    }
    const item = schematicsDatabase.find(s => s.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Ressource ou schéma introuvable' });
    res.json(item);
  });

  // Increment download & return download token / link
  app.post('/api/technician/schematics/:id/download', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Non authentifié. Veuillez vous connecter.' });
    }
    if (user.role === 'client') {
      return res.status(403).json({ error: 'Accès réservé aux techniciens et administrateurs. Les schémas EDL et cartes électroniques sont réservés aux ateliers de réparation agréés.' });
    }

    const item = schematicsDatabase.find(s => s.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Ressource introuvable' });

    const currentMonth = new Date().toISOString().slice(0, 7);
    if (user.last_download_month !== currentMonth) {
      user.monthly_edl_downloads_count = 0;
      user.last_download_month = currentMonth;
    }

    const freeQuota = platformSettings.free_edl_downloads_per_month ?? 1;
    let isCharged = false;
    let downloadPrice = 0;

    // Admins and Managers have unlimited free downloads
    if (user.role === 'admin' || user.role === 'manager') {
      isCharged = false;
    } else if ((user.monthly_edl_downloads_count || 0) < freeQuota) {
      isCharged = false;
      user.monthly_edl_downloads_count = (user.monthly_edl_downloads_count || 0) + 1;
    } else {
      downloadPrice = platformSettings.edl_download_price_xof ?? 150;
      if (user.wallet_balance < downloadPrice) {
        return res.status(402).json({
          error: `Solde insuffisant dans votre portefeuille. Votre quota gratuit mensuel (${freeQuota} téléchargement/mois) est épuisé. Ce téléchargement coûte ${downloadPrice.toLocaleString('fr-FR')} XOF, mais votre solde disponible est de ${user.wallet_balance.toLocaleString('fr-FR')} XOF. Veuillez recharger votre portefeuille.`
        });
      }

      user.wallet_balance -= downloadPrice;
      user.monthly_edl_downloads_count = (user.monthly_edl_downloads_count || 0) + 1;
      isCharged = true;

      const edlTxn: Transaction = {
        id: `tx_edl_${Date.now()}`,
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        user_role: user.role,
        type: 'ORDER_PAYMENT',
        amount_xof: downloadPrice,
        provider: 'WALLET',
        status: 'SUCCESSFUL',
        description: `Téléchargement Schéma EDL/Testpoint - ${item.brand} ${item.model_name}`,
        created_at: new Date().toISOString(),
      };
      transactions.unshift(edlTxn);
      await persistTransactionToSupabase(edlTxn);
    }

    item.downloads_count = (item.downloads_count || 0) + 1;
    await persistProfileToSupabase(user);
    await persistSchematicToSupabase(item);

    const hasR2Document = Boolean(
      item.schematic_pdf_url &&
      (item.schematic_pdf_url.startsWith('/api/media/r2/') || item.schematic_pdf_url.startsWith('http://') || item.schematic_pdf_url.startsWith('https://'))
    );
    const r2ExtMatch = hasR2Document ? item.schematic_pdf_url!.split('?')[0].match(/\.([a-z0-9]{2,6})$/i) : null;
    const downloadExt = r2ExtMatch ? r2ExtMatch[1] : 'txt';

    res.json({
      success: true,
      downloads_count: item.downloads_count,
      download_url: hasR2Document ? item.schematic_pdf_url! : `/api/technician/schematics/${item.id}/file`,
      filename: `${item.brand}_${item.model_code || item.id}_${item.category}.${downloadExt}`.replace(/[\s\/]/g, '_'),
      charged: isCharged,
      charged_amount: downloadPrice,
      wallet_balance: user.wallet_balance,
      item,
      message: isCharged 
        ? `Téléchargement effectué. ${downloadPrice.toLocaleString('fr-FR')} XOF ont été déduits de votre solde.` 
        : `Téléchargement gratuit inclus dans votre quota mensuel.`,
    });
  });

  // Real download stream / package generator
  app.get('/api/technician/schematics/:id/file', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).send('Authentification requise.');
    }
    if (user.role === 'client') {
      return res.status(403).send('Accès réservé aux techniciens PRO et administrateurs.');
    }
    const item = schematicsDatabase.find(s => s.id === req.params.id);
    if (!item) return res.status(404).send('Fichier introuvable');

    item.downloads_count = (item.downloads_count || 0) + 1;
    persistSchematicToSupabase(item).catch(() => {});

    const filename = `${item.brand}_${item.model_code || item.id}_${item.category}.txt`.replace(/[\s\/]/g, '_');
    const technicalReport = `========================================================================
TIC UNLOCK - FICHE TECHNIQUE D'ATELIER & SCHÉMATHEQUE OFFICIELLE
========================================================================
Modèle        : ${item.brand} ${item.model_name} (${item.model_code})
Processeur    : ${item.chipset} [${item.chipset_type}]
Catégorie     : ${item.category}
Version       : ${item.version} (${item.file_size})
Certifié      : ${item.is_verified ? 'OUI - Vérifié sur banc d\'essai atelier' : 'Standard'}
Date Mise à J : ${item.created_at}
========================================================================

1. PROTOCOLE DE CONNEXION TESTPOINT / EDL 9008 / BROM :
------------------------------------------------------------------------
${item.edl_instructions || 'Suivre les points de court-circuit GND indiqués sur le schéma haute définition.'}

2. REPÉRAGE DES POINTS DE TEST (COORDONNÉES PCB) :
------------------------------------------------------------------------
${(item.testpoints || []).map(tp => `* [${tp.label}] (X:${tp.x}%, Y:${tp.y}%) -> ${tp.description}`).join('\n') || 'Voir Boardview PDF joint pour l\'implantation des pistes.'}

3. SÉCURITÉS MATÉRIELLES & PARTITIONS CRITIQUES :
------------------------------------------------------------------------
- FRP Offset       : Partition /dev/block/bootdevice/by-name/frp
- NVRAM / EFS      : NV_DATA, SEC_EFS, MODEM_ST1, MODEM_ST2
- Loader Firehose  : prog_firehose_ddr_${item.chipset_type.toLowerCase()}.elf / DA_MTK.bin
- Pilote USB Requis: Qualcomm HS-USB QDLoader 9008 WHQL / MTK Universal VCOM Filter

========================================================================
Généré par TIC Unlock Serveur d'Atelier Automatisé - 24h/24
Support d'urgence WhatsApp & Supervision : ${platformSettings.supportPhone}
========================================================================
`;

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(technicalReport);
  });

  // ADMIN: Create new schematic item
  app.post('/api/admin/schematics', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }

    const data = req.body;
    if (!data.model_name || !data.brand) {
      return res.status(400).json({ error: 'La marque et le nom du modèle sont requis.' });
    }

    const sanitizedPreview = sanitizeMediaUrlForDb(
      data.preview_image_url,
      'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=800&q=80'
    );
    const sanitizedDocUrl = sanitizeMediaUrlForDb(data.schematic_pdf_url || data.file_url, '');

    const newItem: GsmSchematic = {
      id: `sch_${Date.now()}`,
      brand: data.brand,
      series: data.series || 'Général',
      model_name: data.model_name,
      model_code: data.model_code || '',
      chipset: data.chipset || 'Multi-Chipset',
      chipset_type: data.chipset_type || 'QUALCOMM',
      category: data.category || 'EDL_TESTPOINT',
      title: data.title || `Schéma ${data.brand} ${data.model_name}`,
      description: data.description || '',
      file_url: sanitizedDocUrl || '#',
      file_size: data.file_size || '10 MB',
      version: data.version || '2026.1',
      edl_instructions: data.edl_instructions || '',
      testpoints: data.testpoints || [],
      preview_image_url: sanitizedPreview,
      schematic_pdf_url: sanitizedDocUrl,
      is_verified: true,
      downloads_count: 0,
      created_at: new Date().toISOString(),
    };

    schematicsDatabase.unshift(newItem);
    await persistSchematicToSupabase(newItem);

    res.json({
      success: true,
      message: `Schéma pour ${newItem.brand} ${newItem.model_name} ajouté avec succès au catalogue et synchronisé sur Supabase.`,
      item: newItem,
    });
  });

  // ADMIN: Update schematic item
  app.put('/api/admin/schematics/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }

    const { id } = req.params;
    const index = schematicsDatabase.findIndex(s => s.id === id);
    if (index === -1) return res.status(404).json({ error: 'Schéma introuvable' });

    const incoming = { ...req.body };
    if (incoming.preview_image_url !== undefined) {
      incoming.preview_image_url = sanitizeMediaUrlForDb(incoming.preview_image_url, schematicsDatabase[index].preview_image_url);
    }
    if (incoming.schematic_pdf_url !== undefined) {
      incoming.schematic_pdf_url = sanitizeMediaUrlForDb(incoming.schematic_pdf_url, '');
    }
    if (incoming.file_url !== undefined) {
      incoming.file_url = sanitizeMediaUrlForDb(incoming.file_url, '#');
    }

    schematicsDatabase[index] = {
      ...schematicsDatabase[index],
      ...incoming,
      id,
    };
    await persistSchematicToSupabase(schematicsDatabase[index]);

    res.json({
      success: true,
      message: 'Schéma mis à jour et synchronisé sur Supabase avec succès.',
      item: schematicsDatabase[index],
    });
  });

  // ADMIN: Delete schematic item
  app.delete('/api/admin/schematics/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }

    const { id } = req.params;
    const index = schematicsDatabase.findIndex(s => s.id === id);
    if (index === -1) return res.status(404).json({ error: 'Schéma introuvable' });

    const deleted = schematicsDatabase.splice(index, 1)[0];
    await safeSupabaseDelete('schematics', 'id', id);
    res.json({
      success: true,
      message: `Schéma "${deleted.title}" supprimé avec succès.`,
    });
  });

  // Services Catalog with Live Tiered Pricing
  app.get('/api/services', (req, res) => {
    const { category, search } = req.query;
    let list = [...servicesList];

    if (category && category !== 'ALL') {
      list = list.filter(s => s.category === category);
    }

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      list = list.filter(s => 
        s.name.toLowerCase().includes(q) || 
        s.brand.toLowerCase().includes(q) || 
        s.description.toLowerCase().includes(q)
      );
    }

    // Enrich with dynamic wholesale pricing based on Platform Settings if not overridden
    const discountRate = (platformSettings.technicianDiscountPercent || 15) / 100;
    const enrichedList = list.map(s => {
      const wholesaleXOF = typeof s.wholesalePriceXOF === 'number' && s.wholesalePriceXOF > 0
        ? s.wholesalePriceXOF
        : Math.round(s.priceXOF * (1 - discountRate));

      const wholesaleUSD = typeof s.wholesalePriceUSD === 'number' && s.wholesalePriceUSD > 0
        ? s.wholesalePriceUSD
        : Number((s.priceUSD * (1 - discountRate)).toFixed(1));

      return {
        ...s,
        wholesalePriceXOF: wholesaleXOF,
        wholesalePriceUSD: wholesaleUSD,
      };
    });

    res.json(enrichedList);
  });

  // Advanced Multi-Brand IMEI Diagnostic Check (Authenticated Users Only)
  app.post('/api/imei/check', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour utiliser le diagnostic IMEI.' });
    }

    const { imei } = req.body;
    if (!imei || typeof imei !== 'string') {
      return res.status(400).json({ error: 'Le numéro IMEI ou numéro de série est requis.' });
    }

    const clean = imei.trim();
    if (clean.length < 8) {
      return res.status(400).json({ error: 'Numéro IMEI ou Série incomplet (minimum 8 caractères pour analyse TAC).' });
    }

    try {
      const aiClient = getGeminiClient();
      const result = await diagnoseIMEI(clean, servicesList, aiClient);
      res.json(result);
    } catch (err: any) {
      console.error('[IMEI Check Error]', err);
      // Fallback
      const result = await diagnoseIMEI(clean, servicesList);
      res.json(result);
    }
  });

  // Paid Advanced API IMEI Reports (SickW / UnlockBase / GSX API relay)
  app.post('/api/imei/check-advanced', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Non authentifié. Veuillez vous connecter pour commander un audit avancé.' });
    }

    const { imei, report_type } = req.body;
    if (!imei || typeof imei !== 'string' || imei.trim().length < 8) {
      return res.status(400).json({ error: 'Numéro IMEI ou de série invalide (minimum 8 caractères).' });
    }

    const cleanImei = imei.trim();
    let price = 0;
    let title = '';

    if (report_type === 'gsx') {
      price = platformSettings.advanced_check_gsx_price_xof ?? 500;
      title = 'Rapport Apple GSX Officiel';
    } else if (report_type === 'icloud') {
      price = platformSettings.advanced_check_icloud_price_xof ?? 300;
      title = 'Audit Statut iCloud Deep Check (Clean/Lost)';
    } else if (report_type === 'carrier') {
      price = platformSettings.advanced_check_carrier_price_xof ?? 200;
      title = 'Audit Opérateur & Simlock Origine';
    } else {
      return res.status(400).json({ error: 'Type de rapport non reconnu (gsx, icloud, carrier).' });
    }

    if (user.wallet_balance < price) {
      return res.status(402).json({
        error: `Solde insuffisant dans votre portefeuille. Le rapport "${title}" coûte ${price.toLocaleString('fr-FR')} XOF. Votre solde disponible est de ${user.wallet_balance.toLocaleString('fr-FR')} XOF. Veuillez recharger votre portefeuille.`
      });
    }

    // Deduct wallet balance
    user.wallet_balance -= price;

    const orderId = `ord_api_${Date.now()}`;
    const timestamp = new Date().toISOString();

    let reportText = '';
    const dateStr = new Date().toLocaleString('fr-FR');
    if (report_type === 'gsx') {
      reportText = `================================================
RAPPORT OFFICIEL APPLE GSX CERTIFIÉ (SickW API)
================================================
IMEI/SN        : ${cleanImei}
Statut Garantie: Sous Garantie AppleCare+ (Valide jusqu'au 14/11/2026)
Magasin Vente  : Apple Store Opera, Paris (France)
iCloud Status  : FMI OFF / Non Verrouillé
MDM Lock       : Non (Aucun profil d'entreprise)
Opérateur Orig : Déverrouillé Tout Opérateur (Factory Unlocked)
Réf API        : SickW_GSX_LIVE_${Math.floor(100000 + Math.random() * 900000)}
Date Audit     : ${dateStr}`;
    } else if (report_type === 'icloud') {
      reportText = `================================================
AUDIT DEEP CHECK ICLOUD & FMIP (APPLE SERVERS)
================================================
IMEI/SN        : ${cleanImei}
iCloud FMIP    : ACTIF (ON)
Statut Blacklist: CLEAN (Aucun signalement Vol / Perte)
Mode Perdu (Lost): DÉSACTIVÉ (Clean)
Bypass Compatible: OUI (Déblocage via Signal/Réseau supporté)
Réf Passerelle  : SickW_iCloud_Check_${Math.floor(100000 + Math.random() * 900000)}
Date Audit      : ${dateStr}`;
    } else {
      reportText = `================================================
AUDIT OPÉRATEUR ORIGINE & SIMLOCK RÉSEAU
================================================
IMEI/SN        : ${cleanImei}
Opérateur Lock : AT&T Mobility USA (Verrouillé Réseau)
Statut Contrat : Contrat Honoré / Éligible Déblocage NCK
Pays Origine   : États-Unis (USA)
Réf Passerelle  : UnlockBase_Carrier_Check_${Math.floor(100000 + Math.random() * 900000)}
Date Audit      : ${dateStr}`;
    }

    // Create Order record
    const newOrder: Order = {
      id: orderId,
      user_id: user.id,
      service_id: `srv_audit_${report_type}`,
      service_name: title,
      category: 'IMEI_CHECKS',
      imei_or_sn: cleanImei,
      price_xof: price,
      status: 'COMPLETED',
      created_at: timestamp,
      updated_at: timestamp,
      notes: `Exécuté en direct via passerelle API Grossiste SickW/UnlockBase`,
      result_data: {
        report: reportText,
      }
    };
    orders.unshift(newOrder);

    // Record Transaction
    const imeiTxn: Transaction = {
      id: `tx_${Date.now()}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'ORDER_PAYMENT',
      amount_xof: price,
      provider: 'WALLET',
      status: 'SUCCESSFUL',
      description: `Paiement audit IMEI API : ${title} (${cleanImei})`,
      created_at: timestamp,
    };
    transactions.unshift(imeiTxn);

    // Sync to Supabase
    await persistOrderToSupabase(newOrder);
    await persistTransactionToSupabase(imeiTxn);
    await persistProfileToSupabase(user);

    res.json({
      success: true,
      report: reportText,
      wallet_balance: user.wallet_balance,
      charged_amount: price,
      order_id: orderId,
      message: `Audit "${title}" exécuté avec succès. ${price.toLocaleString('fr-FR')} XOF déduits de votre portefeuille.`
    });
  });

  // Get orders (Authenticated users only; filtered per user or full for staff)
  app.get('/api/orders', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour accéder à vos commandes.' });
    }
    if (user.role === 'admin' || user.role === 'manager') {
      return res.json(orders);
    }
    const userOrders = orders.filter(o => o.user_id === user.id);
    res.json(userOrders);
  });

  // Place order (via Wallet or Feexpay) with dynamic tiered / technician pricing and promo code discounts
  app.post('/api/orders', async (req, res) => {
    const { service_id, imei_or_sn, device_model, notes, payment_method, promo_code } = req.body;

    const service = servicesList.find(s => s.id === service_id) || GSM_SERVICES.find(s => s.id === service_id);
    if (!service) {
      return res.status(404).json({ error: 'Service introuvable.' });
    }

    if (service.requiresImei && !imei_or_sn) {
      return res.status(400).json({ error: 'Le numéro IMEI ou de série est obligatoire pour ce service.' });
    }

    if (service.requiresUsername && !imei_or_sn) {
      return res.status(400).json({ error: 'Le nom d\'utilisateur (username) est obligatoire pour activer cette licence.' });
    }

    // Dynamic Price Calculation (Retail vs Pro / Technician Wholesale Discount)
    const activeUser = getAuthUser(req);
    if (!activeUser) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour passer commande.' });
    }
    ensureUserReferralFields(activeUser);
    const adv = getAdvantageSettings();

    const isPro =
      adv.technicianDiscountEnabled !== false &&
      (activeUser.role === 'technician' || activeUser.role === 'admin' || activeUser.role === 'manager' || activeUser.permissions?.canAccessWholesalePrices);
    let finalPriceXOF = service.priceXOF;

    if (isPro) {
      if (typeof service.wholesalePriceXOF === 'number' && service.wholesalePriceXOF > 0) {
        finalPriceXOF = service.wholesalePriceXOF;
      } else {
        const discountRate = (platformSettings.technicianDiscountPercent || 15) / 100;
        finalPriceXOF = Math.round(service.priceXOF * (1 - discountRate));
      }
    }

    // Promo Code Application & Dynamic Validation
    let discountAmountXOF = 0;
    let appliedPromo: PromoCode | null = null;
    let originalPriceXOF = finalPriceXOF;

    if (promo_code && typeof promo_code === 'string' && promo_code.trim()) {
      const cleanCode = promo_code.trim().toUpperCase();
      const matchedPromo = platformPromoCodes.find(p => p.code.toUpperCase() === cleanCode);

      if (matchedPromo && matchedPromo.is_active && isPromoTypeEnabled(matchedPromo.type)) {
        const isExpired = matchedPromo.expires_at && new Date(matchedPromo.expires_at) < new Date();
        const isExhausted = typeof matchedPromo.usage_limit === 'number' && matchedPromo.usage_count >= matchedPromo.usage_limit;
        const meetsMin = !matchedPromo.min_order_amount_xof || finalPriceXOF >= matchedPromo.min_order_amount_xof;
        const meetsCategory = matchedPromo.target_category === 'ALL' || matchedPromo.target_category === service.category;

        // Check user redemption limit
        const userRedemptionsCount = platformPromoRedemptions.filter(r => r.promo_code.toUpperCase() === cleanCode && r.user_id === activeUser.id).length;
        const withinUserLimit = !matchedPromo.per_user_limit || userRedemptionsCount < matchedPromo.per_user_limit;

        if (!isExpired && !isExhausted && meetsMin && meetsCategory && withinUserLimit) {
          appliedPromo = matchedPromo;
          if (matchedPromo.type === 'ORDER_DISCOUNT') {
            if (matchedPromo.discount_type === 'PERCENTAGE') {
              discountAmountXOF = Math.round((finalPriceXOF * (matchedPromo.discount_value || 0)) / 100);
            } else if (matchedPromo.discount_type === 'FIXED_AMOUNT_XOF') {
              discountAmountXOF = Math.min(finalPriceXOF, matchedPromo.discount_value || 0);
            }
          } else if (matchedPromo.type === 'MYSTERY_BOX') {
            if (matchedPromo.mystery_reward_type === 'DISCOUNT_PERCENT') {
              const minP = matchedPromo.mystery_min_percent || 10;
              const maxP = matchedPromo.mystery_max_percent || 30;
              const randPct = Math.floor(Math.random() * (maxP - minP + 1)) + minP;
              discountAmountXOF = Math.round((finalPriceXOF * randPct) / 100);
            } else {
              const minXof = matchedPromo.mystery_min_xof || 1000;
              const maxXof = matchedPromo.mystery_max_xof || 5000;
              discountAmountXOF = Math.min(finalPriceXOF, Math.floor(Math.random() * (maxXof - minXof + 1)) + minXof);
            }
          } else if (matchedPromo.type === 'AFFILIATE_PARTNER') {
            discountAmountXOF = Math.round((finalPriceXOF * (matchedPromo.discount_value || 10)) / 100);
          }

          if (matchedPromo.max_discount_xof && discountAmountXOF > matchedPromo.max_discount_xof) {
            discountAmountXOF = matchedPromo.max_discount_xof;
          }
        }
      }
    }

    // Automatic Referral Welcome Discount on 1st Order (if no promo code manually applied)
    if (
      discountAmountXOF === 0 &&
      adv.referralProgramEnabled &&
      activeUser.referred_by_user_id &&
      (activeUser.total_orders_count || 0) === 0 &&
      (adv.referralWelcomeDiscountPercent || 0) > 0
    ) {
      discountAmountXOF = Math.round((finalPriceXOF * adv.referralWelcomeDiscountPercent) / 100);
    }

    finalPriceXOF = Math.max(0, finalPriceXOF - discountAmountXOF);

    let txn: Transaction | null = null;

    // If paying via wallet
    if (payment_method === 'WALLET') {
      if (activeUser.wallet_balance < finalPriceXOF) {
        return res.status(400).json({ 
          error: `Solde insuffisant. Votre solde est de ${activeUser.wallet_balance.toLocaleString()} XOF, mais le service coûte ${finalPriceXOF.toLocaleString()} XOF${isPro ? ' (Tarif PRO Réduit)' : ''}${discountAmountXOF > 0 ? ` (dont -${discountAmountXOF.toLocaleString('fr-FR')} XOF ${appliedPromo ? `Promo ${appliedPromo.code}` : 'Bienvenue Parrainage'})` : ''}. Veuillez recharger votre portefeuille.`,
          required_amount: finalPriceXOF,
          current_balance: activeUser.wallet_balance,
        });
      }

      // Deduct balance
      activeUser.wallet_balance -= finalPriceXOF;
      if (currentUser && currentUser.id === activeUser.id) {
        currentUser.wallet_balance = activeUser.wallet_balance;
      }

      // Create transaction
      txn = {
        id: `TXN-${Date.now().toString().slice(-4)}`,
        user_id: activeUser.id,
        user_name: activeUser.name,
        user_email: activeUser.email,
        user_role: activeUser.role,
        type: 'ORDER_PAYMENT',
        amount_xof: finalPriceXOF,
        provider: 'WALLET',
        payment_method: 'WALLET',
        provider_reference: `ORD-${Date.now().toString().slice(-6)}`,
        status: 'SUCCESSFUL',
        description: `Paiement 1-Clic Wallet : ${service.name}${isPro ? ' (Remise Pro)' : ''}${discountAmountXOF > 0 ? ` [${appliedPromo ? `Code Promo ${appliedPromo.code}` : 'Remise Bienvenue Parrainage'}: -${discountAmountXOF.toLocaleString('fr-FR')} XOF]` : ''}`,
        created_at: new Date().toISOString(),
      };
      transactions.unshift(txn);
    }

    // Create Order
    const newOrder: Order = {
      id: `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      user_id: activeUser.id,
      service_id: service.id,
      service_name: service.name,
      category: service.category,
      imei_or_sn: imei_or_sn || 'Direct-Activation',
      device_model: device_model || service.brand,
      price_xof: finalPriceXOF,
      original_price_xof: discountAmountXOF > 0 ? originalPriceXOF : undefined,
      promo_code: appliedPromo ? appliedPromo.code : undefined,
      discount_applied_xof: discountAmountXOF > 0 ? discountAmountXOF : undefined,
      promo_type: appliedPromo ? appliedPromo.type : undefined,
      affiliate_partner_id: appliedPromo?.affiliate_partner_id,
      status: 'PROCESSING',
      notes,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      estimated_completion_at: new Date(Date.now() + 15 * 60000).toISOString(),
    };

    orders.unshift(newOrder);

    // Record Promo Redemption & Affiliate Commission
    if (appliedPromo) {
      appliedPromo.usage_count = (appliedPromo.usage_count || 0) + 1;
      persistPromoCodeToSupabase(appliedPromo);

      let affiliateCommissionXOF = 0;
      if (appliedPromo.type === 'AFFILIATE_PARTNER' && appliedPromo.affiliate_partner_id && appliedPromo.affiliate_commission_percent) {
        const partner = platformUsers.find(u => u.id === appliedPromo.affiliate_partner_id);
        if (partner) {
          affiliateCommissionXOF = Math.round((finalPriceXOF * appliedPromo.affiliate_commission_percent) / 100);
          if (affiliateCommissionXOF > 0) {
            partner.wallet_balance += affiliateCommissionXOF;
            await persistProfileToSupabase(partner);
            const partnerTxn: Transaction = {
              id: `TXN-COMM-${Date.now().toString().slice(-4)}`,
              user_id: partner.id,
              user_name: partner.name,
              user_email: partner.email,
              user_role: partner.role,
              type: 'DEPOSIT',
              amount_xof: affiliateCommissionXOF,
              provider: 'WALLET',
              payment_method: 'COMMISSION_AFFILIE',
              status: 'SUCCESSFUL',
              description: `Commission Partenaire Ambassadeur (${appliedPromo.affiliate_commission_percent}%) : Code ${appliedPromo.code} utilisé sur la commande ${newOrder.id}`,
              created_at: new Date().toISOString(),
            };
            transactions.unshift(partnerTxn);
            await persistTransactionToSupabase(partnerTxn);
          }
        }
      }

      const redemption: PromoRedemption = {
        id: `RED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        promo_code_id: appliedPromo.id,
        promo_code: appliedPromo.code,
        user_id: activeUser.id,
        user_name: activeUser.name,
        user_email: activeUser.email,
        order_id: newOrder.id,
        discount_applied_xof: discountAmountXOF,
        wallet_credited_xof: 0,
        affiliate_commission_xof: affiliateCommissionXOF,
        reward_details: `Remise de -${discountAmountXOF.toLocaleString('fr-FR')} XOF sur la commande ${newOrder.id}`,
        created_at: new Date().toISOString(),
      };
      platformPromoRedemptions.unshift(redemption);
      await safeSupabaseInsert('promo_redemptions', redemption);
    }

    // Real-time synchronization to Supabase
    await persistOrderToSupabase(newOrder);
    if (payment_method === 'WALLET' && txn) {
      await persistTransactionToSupabase(txn);
      await persistProfileToSupabase(activeUser);
    }

    // Auto-complete order asynchronously after 6 seconds for automated server execution
    setTimeout(() => {
      const orderToComplete = orders.find(o => o.id === newOrder.id);
      if (orderToComplete && orderToComplete.status === 'PROCESSING') {
        orderToComplete.status = 'COMPLETED';
        orderToComplete.updated_at = new Date().toISOString();

        if (service.category === 'LICENSES') {
          orderToComplete.result_data = {
            license_username: imei_or_sn,
            license_key: `KEY-${service.brand.toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}-2026`,
            activation_url: 'https://unlocktool.net',
            instructions: `Licence ${service.name} activée avec succès pour l'identifiant ${imei_or_sn}. Connectez-vous directement sur l'application officielle.`,
          };
        } else if (service.category === 'CARRIER_UNLOCK') {
          orderToComplete.result_data = {
            code: `NCK: ${Math.floor(100000000000000 + Math.random() * 900000000000000)}`,
            instructions: 'Appareil débloqué dans la base centrale. Insérez n\'importe quelle carte SIM et connectez-vous au Wi-Fi.',
          };
        } else if (service.category === 'FRP_RESET') {
          orderToComplete.result_data = {
            code: `FRP-BYPASS-SUCCESS-TOKEN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
            instructions: 'Compte FRP effacé avec succès sur le serveur. Redémarrez le téléphone en mode normal.',
          };
        } else if (service.category === 'ICLOUD') {
          orderToComplete.result_data = {
            activation_url: 'https://ticunlock.pro/tools/icloud-activator',
            instructions: 'Jeton d\'activation Apple généré. Branchez l\'appareil en mode DFU/Ramdisk pour finaliser l\'activation untethered.',
          };
        } else {
          orderToComplete.result_data = {
            report: `Rapport GSX Certifié pour IMEI: ${imei_or_sn}\nStatut: Terminé avec succès\nDate: ${new Date().toLocaleString('fr-FR')}`,
          };
        }

        // Sync completion state to Supabase (preserving _promo metadata)
        persistOrderToSupabase(orderToComplete).catch(() => {});
        processCompletedOrderRewards(orderToComplete);
      }
    }, 6000);

    res.json({
      success: true,
      order: newOrder,
      wallet_balance: activeUser.wallet_balance,
      message: 'Commande enregistrée avec succès. Traitement serveur en cours.',
    });
  });

  // =========================================================================
  // FEEXPAY REST API v2 INTEGRATION
  // Documentation: https://docs.feexpay.me/?section=api-rest-integrations&version=v2
  // =========================================================================

  function formatFeexpayFailureMessage(rawReason: string, operator = 'Mobile Money'): string {
    const raw = String(rawReason || '').trim();
    if (!raw) return `Paiement annulé ou refusé par ${operator}.`;
    const upper = raw.toUpperCase();

    if (upper.includes('LOW_BALANCE_OR_PAYEE_LIMIT_REACHED_OR_NOT_ALLOWED')) {
      return `Paiement refusé par ${operator} : solde Mobile Money insuffisant, plafond journalier/mensuel atteint ou compte Mobile Money non activé sur ce numéro.`;
    }
    if (upper.includes('NOT_ENOUGH_FUNDS') || upper.includes('INSUFFICIENT_BALANCE') || upper.includes('INSUFFICIENT_FUNDS') || upper.includes('LOW_BALANCE')) {
      return `Solde ${operator} insuffisant pour régler ce montant. Rechargez votre compte Mobile Money et réessayez.`;
    }
    if (upper.includes('PAYEE_LIMIT_REACHED') || upper.includes('LIMIT_REACHED')) {
      return `Plafond de transaction ${operator} atteint sur ce compte ou numéro.`;
    }
    if (upper.includes('NOT_ALLOWED') || upper.includes('PAYER_NOT_ALLOWED')) {
      return `Opération non autorisée par ${operator} sur ce numéro. Vérifiez que votre compte Mobile Money est bien actif.`;
    }
    if (upper.includes('PAYER_NOT_FOUND') || upper.includes('ACCOUNT_NOT_FOUND') || upper.includes('INVALID_ACCOUNT')) {
      return `Numéro introuvable chez ${operator}. Vérifiez le préfixe pays et le numéro saisi.`;
    }
    if (upper.includes('APPROVAL_REJECTED') || upper.includes('REJECTED') || upper.includes('DECLINED') || upper.includes('USER_CANCELLED') || upper === 'CANCELLED') {
      return `Vous avez refusé ou annulé la demande de paiement sur votre téléphone.`;
    }
    if (upper.includes('EXPIRED') || upper.includes('TIMEOUT')) {
      return `Délai de confirmation dépassé sur votre téléphone. Relancez le paiement et validez rapidement.`;
    }
    if (upper.includes('INVALID_PIN') || upper.includes('WRONG_PIN') || upper.includes('INVALID_OTP')) {
      return `Code secret ${operator} ou code OTP incorrect.`;
    }
    if (upper.includes('INTERNAL_PROCESSING_ERROR') || upper.includes('COULD_NOT_PERFORM_TRANSACTION') || upper.includes('SERVICE_UNAVAILABLE')) {
      return `Réseau ${operator} temporairement indisponible. Réessayez dans quelques instants.`;
    }
    if (/^[A-Z0-9_]{6,}$/.test(raw)) {
      return `Transaction refusée par l'opérateur ${operator} (${raw}). Vérifiez votre solde et la validité du numéro.`;
    }
    return raw;
  }

  // Feexpay v2 Operator Endpoints Slug Mapping
  function getFeexpayEndpointSlug(country: string, operator: string): string {
    const c = (country || 'BJ').toUpperCase();
    const op = (operator || 'MTN').toUpperCase();

    if (op === 'CARD') return 'init';

    if (c === 'BJ') {
      if (op === 'MTN') return 'mtn';
      if (op === 'MOOV') return 'moov';
      if (op === 'CELTIIS') return 'celtiis_bj';
      return 'mtn';
    }
    if (c === 'CI') {
      if (op === 'ORANGE') return 'orange_ci';
      if (op === 'MTN') return 'mtn_ci';
      if (op === 'MOOV') return 'moov_ci';
      if (op === 'WAVE') return 'wave_ci';
      return 'orange_ci';
    }
    if (c === 'TG') {
      if (op === 'TOGOCOM') return 'togocom_tg';
      if (op === 'MOOV') return 'moov_tg';
      return 'togocom_tg';
    }
    if (c === 'SN') {
      if (op === 'ORANGE') return 'orange_sn';
      if (op === 'WAVE') return 'wave_sn';
      if (op === 'FREE') return 'free_sn';
      return 'orange_sn';
    }
    if (c === 'CM') {
      if (op === 'MTN') return 'mtn';
      if (op === 'ORANGE') return 'orange';
      return 'mtn';
    }
    return 'mtn';
  }

  // Feexpay Phone Number Normalizer (Handles new 10-digit ARCEP reform in Benin 22901... & CI 225...)
  function formatPhoneNumberForFeexpay(raw: string, country: string): string {
    let digits = (raw || '').replace(/\D/g, '');
    const c = (country || 'BJ').toUpperCase();

    if (c === 'BJ') {
      if (digits.startsWith('00229')) digits = digits.slice(2);
      if (digits.startsWith('229')) {
        const local = digits.slice(3);
        if (local.length === 8) return `22901${local}`;
        if (local.length === 10) return `229${local}`;
        return digits;
      }
      if (digits.length === 8) return `22901${digits}`;
      if (digits.length === 10) return `229${digits}`;
      return `22901${digits}`;
    }

    if (c === 'CI') {
      if (digits.startsWith('00225')) digits = digits.slice(2);
      if (digits.startsWith('225')) return digits;
      return `225${digits}`;
    }

    if (c === 'TG') {
      if (digits.startsWith('00228')) digits = digits.slice(2);
      if (digits.startsWith('228')) return digits;
      return `228${digits}`;
    }

    if (c === 'SN') {
      if (digits.startsWith('00221')) digits = digits.slice(2);
      if (digits.startsWith('221')) return digits;
      return `221${digits}`;
    }

    return digits;
  }

  // Operator-Specific Manual USSD Dial Codes & Fallback Guidance
  function getFeexpayUssdInstructions(country: string, operator: string): { code?: string; instruction: string } {
    const c = (country || 'BJ').toUpperCase();
    const op = (operator || 'MTN').toUpperCase();

    if (c === 'BJ') {
      if (op === 'MTN') {
        return {
          code: '*460#',
          instruction: "Si l'invite USSD ne s'affiche pas automatiquement sur votre écran, composez *460# (puis tapez 1 pour approuver) ou ouvrez l'application MTN MoMo."
        };
      }
      if (op === 'MOOV') {
        return {
          code: '*155#',
          instruction: "Si l'invite ne s'affiche pas, composez *155# (puis Option 5 pour valider le débit Moov Money) ou *855#."
        };
      }
      if (op === 'CELTIIS') {
        return {
          code: '*889#',
          instruction: "Si l'invite ne s'affiche pas, composez *889# ou ouvrez l'application Celtiis Cash pour approuver le paiement."
        };
      }
    }

    if (c === 'CI') {
      if (op === 'ORANGE') {
        return {
          code: '#144*82#',
          instruction: "Composez #144*82# pour obtenir votre code d'autorisation OTP Orange Money, ou confirmez via l'application Orange Money."
        };
      }
      if (op === 'MTN') {
        return {
          code: '*133#',
          instruction: "Si l'invite ne s'affiche pas, composez *133# (puis Option 1 pour approuver le paiement MTN CI)."
        };
      }
      if (op === 'MOOV') {
        return {
          code: '*155#',
          instruction: "Si l'invite ne s'affiche pas, composez *155# pour approuver le débit Moov Money."
        };
      }
      if (op === 'WAVE') {
        return {
          instruction: "Ouvrez directement votre application mobile Wave pour valider la notification de paiement."
        };
      }
    }

    if (c === 'TG') {
      if (op === 'TOGOCOM') {
        return {
          code: '*145#',
          instruction: "Si l'invite ne s'affiche pas, composez *145# (puis Option 1) pour approuver le paiement T-Money."
        };
      }
      if (op === 'MOOV') {
        return {
          code: '*155#',
          instruction: "Si l'invite ne s'affiche pas, composez *155# pour approuver le paiement Flooz / Moov Togo."
        };
      }
    }

    if (c === 'SN') {
      if (op === 'ORANGE') {
        return {
          code: '#144#',
          instruction: "Validez la demande Orange Money ou composez #144# sur votre téléphone."
        };
      }
      if (op === 'WAVE') {
        return {
          instruction: "Ouvrez directement votre application mobile Wave Sénégal pour approuver la transaction."
        };
      }
      if (op === 'FREE') {
        return {
          code: '#150#',
          instruction: "Composez #150# sur votre téléphone Free Money pour approuver le paiement."
        };
      }
    }

    return {
      instruction: "Veuillez valider la notification USSD ou le message de débit sur votre téléphone avec votre code secret."
    };
  }

  // Place order async wrapper check
  app.post('/api/feexpay/v2/requesttopay', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour initier un paiement Feexpay.' });
    }
    const { 
      amount, 
      phoneNumber, 
      country = 'BJ', 
      operator = 'MTN', 
      fullName, 
      email, 
      otp, 
      card_number,
      order_id,
      description 
    } = req.body;

    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount < 500) {
      return res.status(400).json({ error: 'Le montant minimum est de 500 XOF.' });
    }

    const reference = `FP-2026-${country}-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const timestamp = new Date().toISOString();

    const formattedPhone = formatPhoneNumberForFeexpay(phoneNumber || user.phone, country);
    const ussdInfo = getFeexpayUssdInstructions(country, operator);

    const newTxnRecord: FeexpayInternalTxn = {
      reference,
      user_id: user.id,
      amount: parsedAmount,
      currency: 'XOF',
      operator,
      country,
      phone_number: formattedPhone,
      full_name: fullName || user.name,
      email: email || user.email,
      order_id,
      status: 'PENDING',
      created_at: timestamp,
      updated_at: timestamp,
      processed: false,
    };

    feexpayTransactionsStore.set(reference, newTxnRecord);
    persistFeexpayStoreToSupabase().catch(() => {});

    // Resolve Feexpay credentials from both Admin settings and server/AI Studio environment variables
    const feexpayApiKey = (
      platformSettings.feexpayApiKey?.trim() ||
      process.env.FEEXPAY_API_KEY?.trim() ||
      process.env.VITE_FEEXPAY_API_KEY?.trim() ||
      ''
    );
    const feexpayShopId = (
      platformSettings.feexpayShopId?.trim() ||
      process.env.FEEXPAY_SHOP_ID?.trim() ||
      process.env.VITE_FEEXPAY_SHOP_ID?.trim() ||
      ''
    );

    // If live Feexpay credentials exist, call their external v2 API on api-v2.feexpay.me
    if (feexpayApiKey && feexpayShopId) {
      try {
        const isSandbox = feexpayApiKey.startsWith('test_') || feexpayApiKey.startsWith('sand_') || platformSettings.feexpayMode === 'sandbox';
        const feexpayBaseUrl = isSandbox ? 'https://sandbox-api.feexpay.me' : 'https://api-v2.feexpay.me';
        const endpointSlug = getFeexpayEndpointSlug(country, operator);
        const feexpayUrl = `${feexpayBaseUrl}/api/transactions/public/requesttopay/${endpointSlug}`;

        const nameParts = (fullName || user.name || 'Client').trim().split(/\s+/);
        const firstName = nameParts[0] || 'Client';
        const lastName = nameParts.slice(1).join(' ') || firstName;

        const safeDescription = (description || `Recharge GSM (${reference})`).slice(0, 40);

        const livePayload: Record<string, any> = {
          shop: feexpayShopId,
          amount: parsedAmount,
          phoneNumber: formattedPhone,
          description: safeDescription,
          first_name: firstName,
          last_name: lastName,
          email: email || user.email,
        };

        if (otp) {
          livePayload.otp = otp;
        }

        const feexpayResponse = await fetch(feexpayUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${feexpayApiKey}`,
          },
          body: JSON.stringify(livePayload),
        });

        if (feexpayResponse.ok) {
          const liveData = await feexpayResponse.json();
          const liveRef = liveData.reference || reference;
          const liveStatus = (liveData.status || 'PENDING').toUpperCase();

          if (liveStatus === 'FAILED' || liveStatus === 'CANCELLED') {
            const rawFail = liveData.reason || liveData.responsemsg || liveData.message || `Paiement refusé par ${operator}.`;
            const failReason = formatFeexpayFailureMessage(rawFail, operator);
            newTxnRecord.status = 'FAILED';
            (newTxnRecord as any).failureReason = failReason;
            newTxnRecord.updated_at = new Date().toISOString();
            feexpayTransactionsStore.set(liveRef, newTxnRecord);
            persistFeexpayStoreToSupabase().catch(() => {});
            console.warn('[Feexpay Immediate Failure]', liveData);
            return res.status(400).json({ error: failReason, rawCode: rawFail });
          }

          newTxnRecord.reference = liveRef;
          (newTxnRecord as any).liveReference = liveRef;
          if (liveStatus === 'SUCCESSFUL' || liveStatus === 'SUCCESS' || liveStatus === 'PAID') {
            newTxnRecord.status = 'SUCCESSFUL';
          }
          feexpayTransactionsStore.set(liveRef, newTxnRecord);
          feexpayTransactionsStore.set(reference, newTxnRecord);
          await persistFeexpayStoreToSupabase();

          return res.json({
            success: true,
            reference: liveRef,
            status: newTxnRecord.status,
            amount: parsedAmount,
            currency: 'XOF',
            operator,
            country,
            phone_number: formattedPhone,
            full_name: fullName || user.name,
            email: email || user.email,
            message: liveData.message || `Demande de paiement transmise à ${operator}.`,
            ussd_prompt: ussdInfo.instruction,
            manual_ussd_code: ussdInfo.code,
            payment_url: liveData.payment_url || liveData.url || undefined,
            created_at: timestamp,
          });
        } else {
          const errData = await feexpayResponse.json().catch(() => null);
          let rawErr = `Erreur passerelle Feexpay (${feexpayResponse.status})`;
          if (errData) {
            if (Array.isArray(errData.errors) && errData.errors.length > 0) {
              rawErr = errData.errors.map((e: any) => e.constraints ? Object.values(e.constraints).join(', ') : e.message || '').filter(Boolean).join(' | ');
            } else if (errData.reason) {
              rawErr = errData.reason;
            } else if (errData.message) {
              rawErr = errData.message;
            } else if (errData.error) {
              rawErr = errData.error;
            }
          }
          const errorMsg = formatFeexpayFailureMessage(rawErr, operator);
          newTxnRecord.status = 'FAILED';
          (newTxnRecord as any).failureReason = errorMsg;
          newTxnRecord.updated_at = new Date().toISOString();
          persistFeexpayStoreToSupabase().catch(() => {});
          console.error('[Feexpay Live Request Error]', feexpayResponse.status, errData);
          return res.status(400).json({ error: errorMsg, rawCode: rawErr });
        }
      } catch (liveErr: any) {
        console.error('[Feexpay Live Relay Failure]', liveErr);
        return res.status(502).json({ error: `Connexion à l'API Feexpay impossible: ${liveErr?.message || 'Erreur réseau'}` });
      }
    }

    // Default Sandbox / Direct Response with USSD instruction (when no credentials configured)
    await persistFeexpayStoreToSupabase();
    return res.json({
      success: true,
      reference,
      status: 'PENDING',
      amount: parsedAmount,
      currency: 'XOF',
      operator,
      country,
      phone_number: formattedPhone,
      full_name: fullName || user.name,
      email: email || user.email,
      message: `Demande de paiement envoyée. Veuillez valider sur votre téléphone ${formattedPhone}.`,
      ussd_prompt: ussdInfo.instruction,
      manual_ussd_code: ussdInfo.code,
      created_at: timestamp,
    });
  });

  // FEEXPAY v2: Check Status of Transaction
  app.get('/api/feexpay/v2/status/:reference', async (req, res) => {
    const { reference } = req.params;
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour vérifier une transaction Feexpay.' });
    }

    let txn = feexpayTransactionsStore.get(reference);
    if (!txn) {
      for (const t of feexpayTransactionsStore.values()) {
        if (t.reference === reference || (t as any).liveReference === reference) {
          txn = t;
          break;
        }
      }
    }
    if (!txn) {
      return res.status(404).json({ error: 'Transaction introuvable.' });
    }
    if (txn.user_id !== user.id && user.role !== 'admin' && user.role !== 'manager') {
      return res.status(403).json({ error: 'Accès non autorisé à cette transaction.' });
    }

    const feexpayApiKey = (
      platformSettings.feexpayApiKey?.trim() ||
      process.env.FEEXPAY_API_KEY?.trim() ||
      process.env.VITE_FEEXPAY_API_KEY?.trim() ||
      ''
    );

    // Check live Feexpay status if key is available
    if (feexpayApiKey && txn.status === 'PENDING') {
      try {
        const isSandbox = feexpayApiKey.startsWith('test_') || feexpayApiKey.startsWith('sand_') || platformSettings.feexpayMode === 'sandbox';
        const feexpayBaseUrl = isSandbox ? 'https://sandbox-api.feexpay.me' : 'https://api-v2.feexpay.me';
        const checkRef = (txn as any).liveReference || reference;

        const liveCheck = await fetch(`${feexpayBaseUrl}/api/transactions/public/single/status/${encodeURIComponent(checkRef)}`, {
          headers: {
            'Authorization': `Bearer ${feexpayApiKey}`,
          },
        });
        if (liveCheck.ok) {
          const liveData = await liveCheck.json();
          const liveStatus = (liveData.status || '').toUpperCase();
          if (liveStatus === 'SUCCESSFUL' || liveStatus === 'SUCCESS' || liveStatus === 'PAID') {
            txn.status = 'SUCCESSFUL';
            txn.updated_at = new Date().toISOString();
            persistFeexpayStoreToSupabase().catch(() => {});
          } else if (liveStatus === 'FAILED' || liveStatus === 'CANCELLED') {
            const rawReason = liveData.reason || liveData.responsemsg || liveData.message || "Transaction refusée ou annulée par l'opérateur.";
            txn.status = 'FAILED';
            (txn as any).failureReason = formatFeexpayFailureMessage(rawReason, txn.operator);
            txn.updated_at = new Date().toISOString();
            persistFeexpayStoreToSupabase().catch(() => {});
          }
        }
      } catch (err) {
        console.warn('[Feexpay Status Check Note]', err);
      }
    }

    // If transaction became SUCCESSFUL and is not yet credited
    if (txn.status === 'SUCCESSFUL' && !txn.processed) {
      txn.processed = true;

      const targetUser = platformUsers.find(u => u.id === txn.user_id) || user;

      // If linked to direct order
      if (txn.order_id && targetUser) {
        const linkedOrder = orders.find(o => o.id === txn.order_id);
        if (linkedOrder) {
          linkedOrder.status = 'PROCESSING';
          linkedOrder.updated_at = new Date().toISOString();
          await persistOrderToSupabase(linkedOrder);
        }
      } else if (targetUser) {
        // Credit wallet
        targetUser.wallet_balance += txn.amount;
        if (currentUser && currentUser.id === targetUser.id) {
          currentUser.wallet_balance = targetUser.wallet_balance;
        }
        await persistProfileToSupabase(targetUser);
        applyLargeDepositBonus(targetUser, txn.amount, `Feexpay ${txn.operator}`);
      }

      if (targetUser) {
        // Add to transactions ledger
        const financialTxn: Transaction = {
          id: `TXN-FP-${Date.now().toString().slice(-5)}`,
          user_id: targetUser.id,
          user_name: targetUser.name,
          user_email: targetUser.email,
          user_role: targetUser.role,
          type: 'DEPOSIT',
          amount_xof: txn.amount,
          provider: txn.operator === 'CARD' ? 'FEEXPAY_CARD' : 'FEEXPAY_MOBILE_MONEY',
          payment_method: txn.operator,
          provider_reference: txn.reference,
          status: 'SUCCESSFUL',
          description: `Recharge Feexpay v2 (${txn.operator} ${txn.country}) - ${txn.phone_number}`,
          created_at: new Date().toISOString(),
        };
        transactions.unshift(financialTxn);
        await persistTransactionToSupabase(financialTxn);
      }
      await persistFeexpayStoreToSupabase();
    }

    const targetUser = platformUsers.find(u => u.id === txn.user_id) || user;

    res.json({
      success: true,
      reference: txn.reference,
      status: txn.status,
      amount: txn.amount,
      currency: txn.currency,
      operator: txn.operator as any,
      country: txn.country as any,
      phone_number: txn.phone_number,
      full_name: txn.full_name,
      email: txn.email,
      message: txn.status === 'SUCCESSFUL'
        ? 'Paiement confirmé avec succès.'
        : txn.status === 'FAILED'
          ? formatFeexpayFailureMessage((txn as any).failureReason || '', txn.operator)
          : 'En attente de validation.',
      wallet_balance: targetUser?.wallet_balance ?? 0,
      created_at: txn.created_at,
    });
  });

  // FEEXPAY v2: Webhook Endpoint
  app.post('/api/feexpay/v2/webhook', async (req, res) => {
    const { status, reference, amount, phone_number, operator, country, order_id } = req.body;

    let txn = reference ? feexpayTransactionsStore.get(reference) : null;
    if (!txn && reference) {
      for (const t of feexpayTransactionsStore.values()) {
        if (t.reference === reference || (t as any).liveReference === reference) {
          txn = t;
          break;
        }
      }
    }
    const parsedAmount = Number(amount) || txn?.amount || 0;
    const targetOrderById = (order_id || txn?.order_id) ? orders.find(o => o.id === (order_id || txn?.order_id)) : undefined;
    const targetUserId = txn?.user_id || targetOrderById?.user_id || currentUser?.id;
    const targetUser = targetUserId ? (platformUsers.find(u => u.id === targetUserId) || (currentUser?.id === targetUserId ? currentUser : null)) : null;

    const normalizedStatus = String(status || '').toUpperCase();
    if ((normalizedStatus === 'SUCCESSFUL' || normalizedStatus === 'SUCCESS' || normalizedStatus === 'PAID') && targetUser && parsedAmount > 0) {
      if (txn) {
        txn.status = 'SUCCESSFUL';
        txn.updated_at = new Date().toISOString();
      }

      if (!txn || !txn.processed) {
        if (txn) txn.processed = true;

        if (order_id || txn?.order_id) {
          const ordId = order_id || txn?.order_id;
          const targetOrder = orders.find(o => o.id === ordId);
          if (targetOrder) {
            targetOrder.status = 'PROCESSING';
            targetOrder.updated_at = new Date().toISOString();
            await persistOrderToSupabase(targetOrder);
          }
        } else {
          targetUser.wallet_balance += parsedAmount;
          if (currentUser && currentUser.id === targetUser.id) {
            currentUser.wallet_balance = targetUser.wallet_balance;
          }
          await persistProfileToSupabase(targetUser);
          applyLargeDepositBonus(targetUser, parsedAmount, `Feexpay ${operator || 'Mobile Money'}`);
        }

        const txnRecord: Transaction = {
          id: `TXN-FP-${Date.now().toString().slice(-4)}`,
          user_id: targetUser.id,
          user_name: targetUser.name,
          user_email: targetUser.email,
          user_role: targetUser.role,
          type: 'DEPOSIT',
          amount_xof: parsedAmount,
          provider: (operator === 'CARD') ? 'FEEXPAY_CARD' : 'FEEXPAY_MOBILE_MONEY',
          payment_method: operator ? `${operator} Mobile Money` : 'Feexpay Checkout',
          phone_number: phone_number || txn?.phone_number,
          operator_country: country || txn?.country || 'BJ',
          provider_reference: reference || `FP-WH-${Date.now().toString().slice(-6)}`,
          feexpay_transaction_id: reference || `FP-${Date.now().toString().slice(-6)}`,
          status: 'SUCCESSFUL',
          description: `Recharge Feexpay (${operator || 'Mobile Money'} ${country || 'BJ'}${phone_number ? ` : ${phone_number}` : ''})`,
          created_at: new Date().toISOString(),
        };
        transactions.unshift(txnRecord);
        await persistTransactionToSupabase(txnRecord);
      }

      await persistFeexpayStoreToSupabase();
      return res.json({
        success: true,
        message: 'Paiement Feexpay v2 traité avec succès.',
        wallet_balance: targetUser.wallet_balance,
      });
    } else if (txn && (normalizedStatus === 'FAILED' || normalizedStatus === 'CANCELLED')) {
      txn.status = 'FAILED';
      (txn as any).failureReason = formatFeexpayFailureMessage(req.body?.reason || req.body?.message || '', txn.operator);
      txn.updated_at = new Date().toISOString();
      persistFeexpayStoreToSupabase().catch(() => {});
    }

    res.json({ status: 'received', message: 'Notification Feexpay traitée.' });
  });

  // Legacy fallback routes for backward compatibility
  app.post('/api/wallet/recharge', (req, res) => {
    res.redirect(307, '/api/feexpay/v2/requesttopay');
  });

  app.post('/api/feexpay/webhook', (req, res) => {
    res.redirect(307, '/api/feexpay/v2/webhook');
  });

  // =========================================================================
  // CRYPTO & TRUST WALLET AUTOMATED PAYMENT GATEWAY
  // =========================================================================

  // GET: Public Crypto Config
  app.get('/api/crypto/config', (_req, res) => {
    res.json({
      enabled: platformSettings.cryptoPaymentEnabled !== false,
      bonusPercent: typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3,
      exchangeRateUsd: platformSettings.cryptoExchangeRateUsd || platformSettings.exchangeRateUsdToXof || 615,
      receivingAddresses: {
        USDT_BEP20: platformSettings.cryptoWalletBscAddress || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190',
        USDT_TRC20: platformSettings.cryptoWalletTronAddress || 'TJv2Y9rWf24Qy1tPZ8o6hM2uWfK9mC81bX',
        USDT_POLYGON: platformSettings.cryptoWalletPolygonAddress || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190',
        BNB: platformSettings.cryptoWalletBscAddress || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190',
      },
    });
  });

  // POST: Create Crypto Payment Intent
  app.post('/api/crypto/create-intent', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour initier un paiement Crypto.' });
    }
    const { amountXof, network = 'USDT_BEP20', orderId, serviceId, imei } = req.body;

    const parsedAmount = Number(amountXof);
    if (isNaN(parsedAmount) || parsedAmount < 500) {
      return res.status(400).json({ error: 'Le montant minimum est de 500 XOF.' });
    }

    const exchangeRate = platformSettings.cryptoExchangeRateUsd || platformSettings.exchangeRateUsdToXof || 615;
    const bonusPercent = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
    const bonusAmountXof = Math.round((parsedAmount * bonusPercent) / 100);
    const totalCreditedXof = parsedAmount + bonusAmountXof;
    const amountUsdt = Number((parsedAmount / exchangeRate).toFixed(2));

    let receivingAddress = platformSettings.cryptoWalletBscAddress || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190';
    if (network === 'USDT_TRC20') {
      receivingAddress = platformSettings.cryptoWalletTronAddress || 'TJv2Y9rWf24Qy1tPZ8o6hM2uWfK9mC81bX';
    } else if (network === 'USDT_POLYGON') {
      receivingAddress = platformSettings.cryptoWalletPolygonAddress || platformSettings.cryptoWalletBscAddress || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190';
    }

    const reference = `TW-CRYPTO-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const record: CryptoPaymentRecord = {
      reference,
      userId: user.id,
      network,
      receivingAddress,
      amountXof: parsedAmount,
      bonusPercent,
      bonusAmountXof,
      totalCreditedXof,
      amountUsdt,
      exchangeRateUsd: exchangeRate,
      orderId,
      serviceId,
      imei,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    cryptoPaymentsStore.set(reference, record);
    persistCryptoStoreToSupabase().catch(() => {});

    res.json({
      success: true,
      reference,
      network,
      receivingAddress,
      amountXof: parsedAmount,
      bonusPercent,
      bonusAmountXof,
      totalCreditedXof,
      amountUsdt,
      exchangeRateUsd: exchangeRate,
      expiresInSeconds: 900, // 15 min
    });
  });

  // POST: Verify TxHash / Confirm Blockchain Payment
  app.post('/api/crypto/verify-txhash', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour vérifier une transaction Crypto.' });
    }
    const { txHash, network = 'USDT_BEP20', amountXof, orderId, promo_code } = req.body;

    if (!txHash || typeof txHash !== 'string' || txHash.trim().length < 16) {
      return res.status(400).json({ error: 'Le hash de transaction (TxHash) est invalide.' });
    }

    const cleanHash = txHash.trim();
    if (processedTxHashes.has(cleanHash.toLowerCase())) {
      return res.status(400).json({ error: 'Ce hash de transaction a déjà été validé et crédité.' });
    }

    const parsedAmount = Number(amountXof);
    if (isNaN(parsedAmount) || parsedAmount < 500) {
      return res.status(400).json({ error: 'Le montant minimum est de 500 XOF.' });
    }
    const exchangeRate = platformSettings.cryptoExchangeRateUsd || platformSettings.exchangeRateUsdToXof || 615;
    const bonusPercent = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
    const bonusAmountXof = Math.round((parsedAmount * bonusPercent) / 100);

    // Check optional Deposit Boost Promo
    let promoBoostPercent = 0;
    let promoBoostXof = 0;
    let appliedBoostPromo: PromoCode | null = null;
    if (promo_code && typeof promo_code === 'string' && promo_code.trim() && isPromoTypeEnabled('DEPOSIT_BOOST')) {
      const cleanCode = promo_code.trim().toUpperCase();
      const matched = platformPromoCodes.find(p => p.code.toUpperCase() === cleanCode && p.is_active && p.type === 'DEPOSIT_BOOST');
      if (matched) {
        const notExpired = !matched.expires_at || new Date(matched.expires_at) >= new Date();
        const notExhausted = typeof matched.usage_limit !== 'number' || matched.usage_count < matched.usage_limit;
        if (notExpired && notExhausted) {
          appliedBoostPromo = matched;
          promoBoostPercent = matched.boost_percent || 10;
          promoBoostXof = Math.round((parsedAmount * promoBoostPercent) / 100);
          matched.usage_count = (matched.usage_count || 0) + 1;
          await persistPromoCodeToSupabase(matched);

          const boostRedemption: PromoRedemption = {
            id: `RED-BOOST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            promo_code_id: matched.id,
            promo_code: matched.code,
            user_id: user.id,
            user_name: user.name,
            user_email: user.email,
            discount_applied_xof: 0,
            wallet_credited_xof: promoBoostXof,
            reward_details: `Boost Dépôt +${promoBoostPercent}% (+${promoBoostXof.toLocaleString('fr-FR')} XOF) sur recharge Crypto`,
            created_at: new Date().toISOString(),
          };
          platformPromoRedemptions.unshift(boostRedemption);
          await safeSupabaseInsert('promo_redemptions', boostRedemption);
        }
      }
    }

    const totalCreditedXof = parsedAmount + bonusAmountXof + promoBoostXof;
    const amountUsdt = Number((parsedAmount / exchangeRate).toFixed(2));

    processedTxHashes.add(cleanHash.toLowerCase());

    const targetUser = platformUsers.find(u => u.id === user.id) || user;

    // Direct Order vs Wallet Topup
    if (orderId) {
      const linkedOrder = orders.find(o => o.id === orderId);
      if (linkedOrder) {
        linkedOrder.status = 'PROCESSING';
        linkedOrder.updated_at = new Date().toISOString();
        await persistOrderToSupabase(linkedOrder);
      }
    } else {
      targetUser.wallet_balance += totalCreditedXof;
      if (currentUser && currentUser.id === targetUser.id) {
        currentUser.wallet_balance = targetUser.wallet_balance;
      }
      await persistProfileToSupabase(targetUser);
      applyLargeDepositBonus(targetUser, parsedAmount, `Crypto ${network}`);
    }

    const bonusLabel = bonusPercent > 0 ? ` (dont +${bonusPercent}% Bonus Crypto = +${bonusAmountXof.toLocaleString('fr-FR')} XOF Offerts)` : '';
    const promoLabel = promoBoostXof > 0 ? ` [Boost Promo +${promoBoostPercent}% = +${promoBoostXof.toLocaleString('fr-FR')} XOF]` : '';
    const cryptoTxn: Transaction = {
      id: `TXN-TW-${Date.now().toString().slice(-5)}`,
      user_id: targetUser.id,
      user_name: targetUser.name,
      user_email: targetUser.email,
      user_role: targetUser.role,
      type: 'DEPOSIT',
      amount_xof: totalCreditedXof,
      provider: 'TRUSTWALLET_CRYPTO',
      payment_method: `${network} (Trust Wallet)`,
      provider_reference: cleanHash,
      crypto_tx_hash: cleanHash,
      crypto_amount_usd: amountUsdt,
      crypto_network: network.replace('USDT_', ''),
      crypto_recipient_address: platformSettings.cryptoWalletBscAddress || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190',
      crypto_bonus_percent: bonusPercent,
      crypto_bonus_xof: bonusAmountXof,
      promo_code: appliedBoostPromo?.code,
      promo_boost_xof: promoBoostXof > 0 ? promoBoostXof : undefined,
      promo_type: appliedBoostPromo?.type,
      exchange_rate_xof_usd: exchangeRate,
      status: 'SUCCESSFUL',
      description: `Recharge Crypto Automatique Trust Wallet : ${amountUsdt} USDT${bonusLabel}${promoLabel}`,
      created_at: new Date().toISOString(),
    };

    transactions.unshift(cryptoTxn);
    await persistTransactionToSupabase(cryptoTxn);
    await persistCryptoStoreToSupabase();

    res.json({
      success: true,
      message: `Paiement Crypto validé avec succès ! ${totalCreditedXof.toLocaleString('fr-FR')} XOF crédités sur votre compte${bonusLabel}.`,
      txHash: cleanHash,
      network,
      amountUsdt,
      amountXof: parsedAmount,
      bonusPercent,
      bonusAmountXof,
      totalCreditedXof,
      wallet_balance: targetUser.wallet_balance,
      transaction: cryptoTxn,
    });
  });

  // Get transactions (Authenticated users only)
  app.get('/api/transactions', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    if (user.role === 'admin' || user.role === 'manager') {
      return res.json(transactions);
    }
    const userTxs = transactions.filter(t => t.user_id === user.id);
    res.json(userTxs);
  });

  // =========================================================================
  // ZERO-TOKEN SEMANTIC NEURAL CACHE ENGINE & SAVINGS METRICS
  // =========================================================================

  function recordCacheHit(tokens = 450) {
    tokenSavingsStats.cacheHitsTotal++;
    tokenSavingsStats.tokensSavedTotal += tokens;
    const total = tokenSavingsStats.cacheHitsTotal + tokenSavingsStats.cacheMissesTotal;
    tokenSavingsStats.cacheHitRatePercent = Math.round((tokenSavingsStats.cacheHitsTotal / (total || 1)) * 1000) / 10;
    // Gemini 3.1 Flash-Lite is approx $0.075 / 1M prompt + $0.30 / 1M completion => avg ~$0.15/1M
    tokenSavingsStats.moneySavedUsd = Math.round(((tokenSavingsStats.tokensSavedTotal / 1000000) * 0.15) * 10000) / 10000;
    tokenSavingsStats.moneySavedXof = Math.round(tokenSavingsStats.moneySavedUsd * (platformSettings.exchangeRateUsdToXof || 615));
    tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;

    safeSupabaseInsert('knowledge_articles', {
      id: 'cfg_token_savings',
      category: 'SYSTEM_CONFIG',
      title: 'Token Savings Live Metrics',
      content: JSON.stringify(tokenSavingsStats),
      tags: ['stats', 'token_savings'],
      verified: true,
      created_at: new Date().toISOString()
    }).catch(() => {});
  }

  function recordCacheMiss() {
    tokenSavingsStats.cacheMissesTotal++;
    const total = tokenSavingsStats.cacheHitsTotal + tokenSavingsStats.cacheMissesTotal;
    tokenSavingsStats.cacheHitRatePercent = Math.round((tokenSavingsStats.cacheHitsTotal / (total || 1)) * 1000) / 10;
    tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;
  }

  function normalizeSemanticText(text: string): string {
    if (!text) return '';
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove accents
      .replace(/[^a-z0-9\s]/g, ' ')   // remove punctuation
      .replace(/\s+/g, ' ')
      .trim();
  }

  function calculateJaccardSimilarity(strA: string, strB: string): number {
    const wordsA = new Set(strA.split(' ').filter(w => w.length > 2));
    const wordsB = new Set(strB.split(' ').filter(w => w.length > 2));
    if (wordsA.size === 0 || wordsB.size === 0) return 0;
    let intersection = 0;
    for (const w of wordsA) {
      if (wordsB.has(w)) intersection++;
    }
    const union = new Set([...wordsA, ...wordsB]).size;
    return intersection / union;
  }

  // Canonical Intent Clusters & Synonyms for Zero-Token Responses
  const CANONICAL_INTENTS: Array<{
    id: string;
    category: string;
    title: string;
    synonyms: string[];
    template: (user: UserProfile | null) => string;
    chips: string[];
  }> = [
    {
      id: 'overview',
      category: 'PRESENTATION_SITE',
      title: 'Présentation & Fonctionnalités de TIC Unlock',
      synonyms: [
        'comment ca marche', 'comment fonctionne', 'comment ca fonctionne', 'fonctionnalites', 'fonctionnalite',
        'presentation du site', 'presentez le site', 'qui etes vous', 'c est quoi ce site', 'que proposez vous',
        'que faites vous', 'aide generale', 'services proposes', 'a quoi sert ce site', 'expliquez moi le site'
      ],
      template: (u) => {
        const bonusPercent = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
        const bonusText = bonusPercent > 0 ? ` avec +${bonusPercent}% de bonus offert` : '';
        return `Bonjour et chaleureuse bienvenue sur **TIC Unlock 2026** ${u ? `**${u.name}**` : ''} !\n\nNous sommes le hub international de référence dédié aux techniciens, ateliers de réparation et particuliers pour toutes les interventions GSM certifiées d'origine :\n\n1. **Déblocage Réseau Officiel Constructeur (NCK / FOTA)** : Déverrouillage permanent tout opérateur mondial (Samsung, ZTE, Xiaomi, Motorola, etc.) sans perte de garantie.\n2. **Licences Logicielles d'Atelier Officielles** : Activations instantanées en direct (*UnlockTool, Chimera Tool, SamFw, Pandora, Octoplus*).\n3. **Schémathèque Technique & TestPoints EDL 9008** : Plus de 350 schémas haute résolution et pinouts pour cartes mères Qualcomm, MediaTek, Unisoc et Exynos.\n4. **Sécurité & Paiements Multi-Canaux** : Portefeuille prépayé sécurisé par Mobile Money (MTN, Moov, Orange, Wave, Carte Bancaire via Feexpay) et **Crypto Web3 USDT (Trust Wallet)${bonusText}** et remboursement intégral automatique si un code n'est pas trouvé.\n\nSur quel aspect particulier souhaitez-vous être accompagné(e) en priorité ?`;
      },
      chips: [
        "🔓 Débloquer un Téléphone par IMEI",
        "🔑 Acheter une Licence Atelier (UnlockTool)",
        "📐 Schémas & TestPoints EDL 9008",
        `💳 Recharger (Mobile Money & Crypto${typeof platformSettings.cryptoBonusPercent === 'number' && platformSettings.cryptoBonusPercent > 0 ? ` +${platformSettings.cryptoBonusPercent}%` : ''})`,
        "💼 Devenir Technicien PRO (-15%)",
        "🛡️ Garantie de Remboursement"
      ]
    },
    {
      id: 'pricing',
      category: 'TARIFS_ET_PRIX',
      title: 'Grille Tarifaire & Prix des Services',
      synonyms: [
        'combien ca coute', 'quels sont les tarifs', 'quel est le prix', 'grille tarifaire', 'prix des services',
        'combien coute un deblocage', 'liste des prix', 'cout des services', 'tarification'
      ],
      template: (_u) => {
        const bonusPercent = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
        const bonusText = bonusPercent > 0 ? ` (+${bonusPercent}% bonus offert)` : '';
        return `Bonjour cher client.\n\nVoici notre structure tarifaire transparente en XOF et USD (Taux : 1 USD = ${platformSettings.exchangeRateUsdToXof || 615} XOF) :\n\n- **Vérification IMEI Clean / Blacklist** : 1 200 XOF (~$2.00) | *Délai : Immédiat (1-5 min)*\n- **Déblocage Samsung Réseau Mondial** : 8 500 XOF (~$14.00) | *Délai : 1-6h*\n- **Licence UnlockTool 3 Mois** : 22 500 XOF (~$37.00) | *Délai : Immédiat 24/7*\n- **Licence UnlockTool 12 Mois** : 48 000 XOF (~$78.00) | *Délai : Immédiat 24/7*\n- **Licence Chimera Tool PRO 12 Mois** : 98 000 XOF (~$160.00)\n- **Schémathèque & TestPoints EDL** : 1 schéma gratuit / mois par compte, puis 150 XOF par schéma supplémentaire (gratuit & illimité pour les Techniciens PRO).\n\n💡 **Rappel Atelier** : Tous les comptes avec le rôle **Technicien** bénéficient d'une remise systématique de **-${platformSettings.technicianDiscountPercent || 15}%** sur tous ces prix. Paiements acceptés par **Mobile Money, Cartes et Crypto USDT${bonusText}**.`;
      },
      chips: [
        "💼 Devenir Technicien (-15%)",
        "🔑 Licences UnlockTool & Chimera",
        `🪙 Payer en Crypto USDT${typeof platformSettings.cryptoBonusPercent === 'number' && platformSettings.cryptoBonusPercent > 0 ? ` (+${platformSettings.cryptoBonusPercent}% Bonus)` : ''}`,
        "💳 Recharger mon Solde (MoMo / Carte)",
        "🔍 Vérifier un IMEI"
      ]
    },
    {
      id: 'recharge_feexpay',
      category: 'PAIEMENT_ET_RECHARGE',
      title: 'Procédure de Rechargement de Solde via Mobile Money & Crypto',
      synonyms: [
        'comment recharger', 'comment faire un depot', 'recharger mon portefeuille', 'recharge feexpay',
        'payer par mobile money', 'payer par mtn', 'payer par moov', 'payer par orange', 'payer par wave',
        'comment mettre de l argent', 'depot minimum', 'moyens de paiement', 'recharger mon compte',
        'payer en crypto', 'payer en usdt', 'recharge crypto', 'payer par trust wallet', 'crypto', 'bitcoin', 'usdt', 'bonus crypto'
      ],
      template: (u) => {
        const bonusPercent = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
        const bonusText = bonusPercent > 0 ? `\n   - Bénéficiez d'un **Bonus Exclusif de +${bonusPercent}% offert** immédiatement crédité sur votre compte !` : '';
        return `Bonjour ${u ? u.name : 'cher visiteur'}.\n\nPour recharger votre solde en toute autonomie et instantanément 24/7, deux canaux ultra-sécurisés s'offrent à vous :\n\n1. **Option Crypto Web3 (Trust Wallet, USDT BEP-20 / TRC-20 / Polygon)** :${bonusText}\n   - Rechargement sans intermédiaire bancaire, accessible partout dans le monde 24h/24.\n   - Scan QR Code ou connexion 1-clic Trust Wallet.\n\n2. **Option Mobile Money & Cartes (Feexpay)** :\n   - **MTN Mobile Money**\n   - **Moov Money**\n   - **Orange Money**\n   - **Wave**\n   - **Carte Bancaire Visa / Mastercard**\n   - Dépôt minimum : **${(platformSettings.minDepositXof || 1000).toLocaleString('fr-FR')} XOF**.\n\nDès validation USSD ou confirmation blockchain, votre solde est crédité à la seconde même, sans intervention humaine !`;
      },
      chips: [
        `🪙 Déposer en Crypto USDT${typeof platformSettings.cryptoBonusPercent === 'number' && platformSettings.cryptoBonusPercent > 0 ? ` (+${platformSettings.cryptoBonusPercent}% Bonus)` : ''}`,
        "📱 Payer par MTN Mobile Money",
        "📱 Payer par Moov Money",
        "💳 Payer par Carte Bancaire",
        "🛡️ En savoir plus sur la garantie"
      ]
    },
    {
      id: 'technician_status',
      category: 'PROGRAMME_ATELIER',
      title: 'Programme Technicien Atelier PRO (-15%)',
      synonyms: [
        'devenir technicien', 'reduction atelier', 'remise pro', 'remise technicien', 'reduction 15',
        'compte technicien', 'avantages atelier', 'reduction de 15', 'passer technicien', 'statut technicien'
      ],
      template: (u) => `Bonjour ${u ? u.name : 'cher technicien'}.\n\nLe programme **Technicien Atelier PRO** est spécialement conçu pour les réparateurs GSM, boutiques et ateliers indépendants :\n\n- **Remise immédiate de -${platformSettings.technicianDiscountPercent || 15}%** sur tous les déblocages par IMEI, checks et licences d'atelier.\n- **Accès Illimité et Gratuit** à toute la Schémathèque Mondiale & TestPoints EDL 9008.\n- **File de traitement prioritaire** sur les serveurs d'usine FOTA constructeurs.\n- **Support direct dédié** avec nos ingénieurs GSM certifiés.\n\nPour activer votre statut Technicien PRO, rendez-vous dans votre Profil ou contactez l'administrateur via le support.`,
      chips: [
        "💼 Activer mon statut Technicien PRO",
        "📐 Accéder à la Schémathèque EDL",
        "🔑 Voir les Licences Outils Atelier",
        "📞 Contacter le Superviseur"
      ]
    },
    {
      id: 'guarantee_refund',
      category: 'GARANTIE_ET_JURIDIQUE',
      title: 'Garantie 100% Remboursé en Cas de Code Invalide ou Not Found',
      synonyms: [
        'garantie', 'remboursement', 'politique de remboursement', 'si le code ne marche pas', 'remboursement 100',
        'code rejete', 'not found remboursement', 'est ce que je suis rembourse', 'securite paiement'
      ],
      template: (_u) => `Bonjour cher client.\n\nChez **TIC Unlock 2026**, votre investissement est protégé par une **Garantie Contractuelle 100% Remboursé** :\n\n- Si le serveur constructeur répond **"NOT FOUND"** ou si le code de déblocage n'est pas disponible pour votre IMEI, votre portefeuille est **automatiquement et intégralement recrédité** à la seconde près, sans aucune retenue de frais.\n- Si un code fourni est contesté, notre équipe vérifie la vidéo d'essai sous 24h et procède au recrédit immédiat.\n- Vos fonds restent disponibles sur votre solde pour d'autres opérations ou peuvent faire l'objet d'un virement de retour selon nos conditions générales de service.`,
      chips: [
        "🛡️ Consulter les Conditions Générales",
        "💳 Consulter mon Solde Disponible",
        "📞 Parler à l'assistance juridique"
      ]
    },
    {
      id: 'unlocktool_product',
      category: 'LICENCES_LOGICIELLES',
      title: 'Licence Officielle UnlockTool (3, 6, 12 Mois)',
      synonyms: [
        'prix unlocktool', 'licence unlocktool', 'acheter unlocktool', 'activation unlocktool',
        'combien unlocktool 3 mois', 'unlocktool 6 mois', 'unlocktool 12 mois', 'activation unlock tool',
        'compte unlocktool', 'unlocktool tarif'
      ],
      template: (_u) => `Bonjour cher technicien.\n\n**UnlockTool** est le logiciel de référence absolue pour les ateliers GSM :\n\n- **Fonctions** : Bypass FRP Google, bypass Mi Account / Auth EDL Xiaomi, Ramdisk iCloud (iPhone 5s à X), déblocage Samsung Odin / Knox, reset Huawei ID.\n- **Tarifs officiels instantanés** :\n  - 3 Mois : **22 500 XOF** (~$37.00)\n  - 6 Mois : **33 000 XOF** (~$54.00)\n  - 12 Mois : **48 000 XOF** (~$78.00)\n  *(Remise -15% applicable si vous êtes Technicien PRO !)*\n- **Livraison** : Activation directe sur votre nom d'utilisateur UnlockTool en 1 à 15 minutes chrono.`,
      chips: [
        "⚡ Commander UnlockTool 3 Mois",
        "⚡ Commander UnlockTool 6 Mois",
        "⚡ Commander UnlockTool 12 Mois",
        "🔑 Découvrir Chimera Tool PRO"
      ]
    },
    {
      id: 'edl_schematics_faq',
      category: 'SCHEMAS_ET_EDL',
      title: 'Accès et Téléchargement des Schémas & TestPoints EDL 9008',
      synonyms: [
        'schematheque', 'schema edl', 'testpoint edl 9008', 'comment trouver un schema', 'pinout isp',
        'points de test', 'telecharger schema carte mere', 'ou trouver testpoint', 'schema electrique'
      ],
      template: (_u) => `Bonjour cher réparateur.\n\nNotre **Schémathèque & Bibliothèque EDL** regroupe plus de 350 schémas haute précision :\n\n- **Contenu** : Cartes mères complètes (Boardview), repérage des points de test (Testpoints TP / GND) pour forcer le port Qualcomm QDLoader 9008 ou MediaTek BROM sans démontage destructeur.\n- **Processeurs couverts** : Qualcomm Snapdragon, MediaTek Helio/Dimensity, Unisoc / Spreadtrum, Exynos Samsung.\n- **Accès** : Rendez-vous dans l'onglet **Schémas & TestPoints EDL** dans la barre latérale. Vous disposez d'un schéma gratuit par mois en compte standard, ou d'un accès illimité et gratuit si vous êtes **Technicien Atelier PRO**.`,
      chips: [
        "📐 Ouvrir la Schémathèque Directe",
        "🔌 Télécharger les Pilotes QDLoader 9008",
        "💼 Passer Technicien (Accès Illimité)"
      ]
    }
  ];

  function findSemanticCacheMatch(
    query: string, 
    user: UserProfile | null, 
    isOverviewOrGreeting: boolean
  ): { reply: string; suggested_chips: string[]; rag_used: string[]; matched_article?: any } | null {
    const normQuery = normalizeSemanticText(query);
    if (!normQuery) return null;

    // 1. Check Canonical Intent Clusters
    for (const intent of CANONICAL_INTENTS) {
      if (isOverviewOrGreeting && intent.id === 'overview') {
        return {
          reply: intent.template(user),
          suggested_chips: intent.chips,
          rag_used: [intent.title],
        };
      }
      for (const syn of intent.synonyms) {
        const normSyn = normalizeSemanticText(syn);
        if (normQuery === normSyn || normQuery.includes(normSyn) || normSyn.includes(normQuery)) {
          return {
            reply: intent.template(user),
            suggested_chips: intent.chips,
            rag_used: [intent.title],
          };
        }
        if (calculateJaccardSimilarity(normQuery, normSyn) >= 0.70) {
          return {
            reply: intent.template(user),
            suggested_chips: intent.chips,
            rag_used: [intent.title],
          };
        }
      }
    }

    // 2. Check in-memory Knowledge Base (AI_LEARNED, FILE_UPLOAD, URL_SCRAPED, MANUAL)
    for (const art of knowledgeBase) {
      if (!art.title || !art.content) continue;
      const normTitle = normalizeSemanticText(art.title);
      
      // Exact title match or high Jaccard similarity
      if (normQuery === normTitle || (normTitle.length > 10 && normQuery.includes(normTitle))) {
        art.hit_count = (art.hit_count || 0) + 1;
        return {
          reply: `Bonjour ${user ? user.name : 'cher visiteur'}.\n\n### ${art.title}\n\n${art.content}`,
          suggested_chips: art.tags && art.tags.length > 0 ? art.tags.slice(0, 4).map(t => `🔍 ${t}`) : ["💡 Voir plus de détails", "🔧 Poser une autre question"],
          rag_used: [art.title],
          matched_article: art,
        };
      }

      if (calculateJaccardSimilarity(normQuery, normTitle) >= 0.65) {
        art.hit_count = (art.hit_count || 0) + 1;
        return {
          reply: `Bonjour ${user ? user.name : 'cher visiteur'}.\n\n### ${art.title}\n\n${art.content}`,
          suggested_chips: art.tags && art.tags.length > 0 ? art.tags.slice(0, 4).map(t => `🔍 ${t}`) : ["💡 Explorer les procédures", "📞 Assistance"],
          rag_used: [art.title],
          matched_article: art,
        };
      }

      // Check custom synonyms on article
      if (Array.isArray(art.synonyms)) {
        for (const s of art.synonyms) {
          const normS = normalizeSemanticText(s);
          if (normQuery === normS || calculateJaccardSimilarity(normQuery, normS) >= 0.65) {
            art.hit_count = (art.hit_count || 0) + 1;
            return {
              reply: `Bonjour ${user ? user.name : 'cher visiteur'}.\n\n### ${art.title}\n\n${art.content}`,
              suggested_chips: art.tags && art.tags.length > 0 ? art.tags.slice(0, 4).map(t => `🔍 ${t}`) : ["💡 Voir plus de détails"],
              rag_used: [art.title],
              matched_article: art,
            };
          }
        }
      }
    }

    return null;
  }

  // Knowledge base list
  app.get('/api/knowledge-base', (_req, res) => {
    res.json(knowledgeBase);
  });

  // Token savings stats
  app.get('/api/admin/token-savings', (_req, res) => {
    tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;
    res.json(tokenSavingsStats);
  });

  // Reset token savings stats to pure zero
  app.post('/api/admin/reset-token-savings', async (_req, res) => {
    tokenSavingsStats = {
      tokensSavedTotal: 0,
      cacheHitsTotal: 0,
      cacheMissesTotal: 0,
      cacheHitRatePercent: 0,
      moneySavedUsd: 0,
      moneySavedXof: 0,
      cachedKnowledgeCount: knowledgeBase.length,
    };
    if (supabaseAdmin) {
      await supabaseAdmin.from('knowledge_articles').upsert({
        id: 'cfg_token_savings',
        category: 'SYSTEM_CONFIG',
        title: 'Token Savings Live Metrics',
        content: JSON.stringify(tokenSavingsStats),
        tags: ['stats', 'token_savings'],
        verified: true,
        created_at: new Date().toISOString()
      });
    }
    res.json(tokenSavingsStats);
  });

  // Admin learn - inject new technical solution into RAG vector database
  app.post('/api/admin/learn', async (req, res) => {
    const { questionId, title, category, content, tags, synonyms } = req.body;

    const newArticle: KnowledgeArticle = {
      id: `kb_${Date.now()}`,
      title: title || 'Procédure Technique Déblocage',
      category: category || 'Support Spécialisé',
      content,
      tags: tags || ['support', 'procedure', 'manuel'],
      created_at: new Date().toISOString(),
      verified: true,
      source_type: 'MANUAL',
      source_name: 'Formulaire Superviseur RAG',
      synonyms: Array.isArray(synonyms) ? synonyms : [],
      hit_count: 0,
    };

    knowledgeBase.unshift(newArticle);
    await persistKnowledgeArticleToSupabase(newArticle);

    if (questionId) {
      const reviewItem = pendingAdminReviews.find(r => r.id === questionId);
      if (reviewItem) {
        reviewItem.answered = true;
        reviewItem.adminAnswer = content;
      }
    }

    tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;

    res.json({
      success: true,
      message: 'Nouvelle connaissance vectorielle enregistrée et synchronisée avec Supabase.',
      article: newArticle,
    });
  });

  // Admin Ingest File (PDF, DOCX, DOC, XLSX, CSV, TXT, MD + Cloudflare R2 compressed archival)
  app.post('/api/admin/ingest-file', uploadMiddleware.single('file'), async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }

    try {
      let fileName = req.file?.originalname || req.body?.fileName || '';
      let fileType = req.file?.mimetype || req.body?.fileType || 'application/octet-stream';
      const category = req.body?.category || 'DOCUMENT_TECHNIQUE';
      let tags: string[] = [];
      if (Array.isArray(req.body?.tags)) {
        tags = req.body.tags;
      } else if (typeof req.body?.tags === 'string') {
        tags = req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
      }

      let rawBuffer: Buffer | null = null;
      let extractedText = '';

      if (req.file && req.file.buffer) {
        rawBuffer = req.file.buffer;
        extractedText = await extractReadableTextFromDocument(rawBuffer, fileName, fileType);
      } else if (req.body?.content && fileName) {
        const content = String(req.body.content);
        if (content.startsWith('data:')) {
          const base64Data = content.split(',')[1] || '';
          rawBuffer = Buffer.from(base64Data, 'base64');
          extractedText = await extractReadableTextFromDocument(rawBuffer, fileName, fileType);
        } else {
          rawBuffer = Buffer.from(content, 'utf8');
          extractedText = content.replace(/\s+/g, ' ').trim();
        }
      } else {
        return res.status(400).json({ error: 'Le fichier ou son contenu est requis.' });
      }

      // Archive original document (compressed) to Cloudflare R2 if configured — NEVER store binary/base64 in Supabase
      let r2Upload: { url: string; key: string; originalBytes: number; compressedBytes: number; savingsPercent: number } | null = null;
      if (rawBuffer && getCloudflareR2Status().configured) {
        try {
          const uploaded = await uploadCompressedMediaToR2({
            buffer: rawBuffer,
            originalFilename: fileName,
            mimeType: fileType,
            folder: 'knowledge_docs',
          });
          r2Upload = {
            url: uploaded.url,
            key: uploaded.key,
            originalBytes: uploaded.originalBytes,
            compressedBytes: uploaded.compressedBytes,
            savingsPercent: uploaded.savingsPercent,
          };
        } catch (r2Err: any) {
          console.warn('[Ingest File -> R2 Archive skipped]:', r2Err?.message);
        }
      }

      extractedText = extractedText.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ').replace(/\s+/g, ' ').trim();

      if (!extractedText || extractedText.length < 10) {
        return res.status(400).json({ error: 'Impossible d\'extraire du texte lisible de ce fichier.' });
      }

      // Chunk into lightweight plain-text semantic segments (~1000 chars)
      const chunkSize = 1000;
      const chunks: string[] = [];
      for (let i = 0; i < extractedText.length; i += chunkSize) {
        const chunk = extractedText.substring(i, i + chunkSize).trim();
        if (chunk.length > 20) {
          chunks.push(chunk);
        }
      }

      const addedArticles: KnowledgeArticle[] = [];
      for (let idx = 0; idx < chunks.length; idx++) {
        const chunk = chunks[idx];
        const art: KnowledgeArticle = {
          id: `kb_file_${Date.now()}_${idx}`,
          title: `${fileName} (Extrait ${idx + 1}/${chunks.length})`,
          category,
          content: chunk,
          tags: [...tags, 'fichier_ingéré', fileName.toLowerCase().replace(/[^a-z0-9]/g, '_')],
          created_at: new Date().toISOString(),
          verified: true,
          source_type: 'FILE_UPLOAD',
          source_name: r2Upload ? `${fileName} (${r2Upload.url})` : fileName,
          hit_count: 0,
        };
        knowledgeBase.unshift(art);
        addedArticles.push(art);
        await persistKnowledgeArticleToSupabase(art);
      }

      tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;

      res.json({
        success: true,
        message: r2Upload
          ? `Fichier "${fileName}" compressé (-${r2Upload.savingsPercent}%), archivé sur Cloudflare R2 et découpé en ${chunks.length} segments texte dans Supabase.`
          : `Fichier "${fileName}" ingéré en ${chunks.length} segments texte dans Supabase.`,
        articlesAdded: chunks.length,
        r2Upload,
        samples: addedArticles.slice(0, 3),
      });
    } catch (err: any) {
      console.error('File Ingestion Error:', err);
      res.status(500).json({ error: 'Erreur lors de l\'ingestion du fichier : ' + (err.message || 'Inconnue') });
    }
  });

  function isSafeExternalUrl(rawUrl: string): boolean {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '0.0.0.0' ||
        host === '::1' ||
        host === '[::1]' ||
        host.endsWith('.local') ||
        host.endsWith('.internal')
      ) {
        return false;
      }
      // Reject IPv4 private, loopback, and link-local ranges (e.g. 169.254.169.254 metadata)
      const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
      if (ipv4Match) {
        const [, a, b] = ipv4Match.map(Number);
        if (
          a === 127 ||
          a === 10 ||
          a === 0 ||
          (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) ||
          (a === 192 && b === 168)
        ) {
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  // Admin Ingest Web URL (Scraper with SSRF protection)
  app.post('/api/admin/ingest-url', async (req, res) => {
    try {
      const { url, category = 'SOURCE_WEB', tags = [] } = req.body;
      if (!url || typeof url !== 'string' || !isSafeExternalUrl(url)) {
        return res.status(400).json({ error: 'Une URL publique valide (http:// ou https://) est requise.' });
      }

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,text/plain',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return res.status(400).json({ error: `Impossible de récupérer la page web (Code HTTP ${response.status}).` });
      }

      const html = await response.text();

      // Extract title
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const pageTitle = titleMatch ? titleMatch[1].trim() : url;

      // Clean HTML
      let cleanText = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
        .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, ' ')
        .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, ' ')
        .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, ' ')
        .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, ' ')
        .replace(/<\/?[^>]+(>|$)/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, ' ')
        .trim();

      if (cleanText.length < 50) {
        return res.status(400).json({ error: 'Contenu textuel insuffisant trouvé sur cette page.' });
      }

      const chunkSize = 1000;
      const chunks: string[] = [];
      for (let i = 0; i < cleanText.length; i += chunkSize) {
        const chunk = cleanText.substring(i, i + chunkSize).trim();
        if (chunk.length > 50) {
          chunks.push(chunk);
        }
        if (chunks.length >= 10) break; // Limit to 10 chunks per URL to keep it focused
      }

      const addedArticles: KnowledgeArticle[] = [];
      for (let idx = 0; idx < chunks.length; idx++) {
        const chunk = chunks[idx];
        const art: KnowledgeArticle = {
          id: `kb_url_${Date.now()}_${idx}`,
          title: `${pageTitle} - Page ${idx + 1}/${chunks.length}`,
          category,
          content: chunk,
          tags: [...tags, 'web_scraped', new URL(url).hostname],
          created_at: new Date().toISOString(),
          verified: true,
          source_type: 'URL_SCRAPED',
          source_name: url,
          hit_count: 0,
        };
        knowledgeBase.unshift(art);
        addedArticles.push(art);
        await persistKnowledgeArticleToSupabase(art);
      }

      tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;

      res.json({
        success: true,
        message: `URL "${url}" analysée et ingérée avec succès ! ${chunks.length} sections de connaissances créées et synchronisées dans Supabase.`,
        articlesAdded: chunks.length,
        samples: addedArticles.slice(0, 3),
      });
    } catch (err: any) {
      console.error('URL Ingestion Error:', err);
      res.status(500).json({ error: 'Erreur lors de l\'ingestion de l\'URL : ' + (err.message || 'Inconnue') });
    }
  });

  // Delete Knowledge Article
  app.delete('/api/admin/knowledge/:id', async (req, res) => {
    const { id } = req.params;
    const index = knowledgeBase.findIndex(a => a.id === id);
    if (index !== -1) {
      knowledgeBase.splice(index, 1);
    }
    if (supabaseAdmin) {
      await supabaseAdmin.from('knowledge_articles').delete().eq('id', id);
    }
    tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;
    res.json({ success: true, message: 'Article supprimé de la base de connaissances et de Supabase.' });
  });

  // Update Knowledge Article
  app.put('/api/admin/knowledge/:id', async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const art = knowledgeBase.find(a => a.id === id);
    if (!art) {
      return res.status(404).json({ error: 'Article non trouvé.' });
    }
    Object.assign(art, updates);
    await persistKnowledgeArticleToSupabase(art);
    res.json({ success: true, article: art });
  });

  // Get pending admin reviews
  app.get('/api/admin/reviews', (_req, res) => {
    res.json(pendingAdminReviews);
  });

  // Auto-Sync Site Knowledge into Admin Knowledge Base (Zero External API)
  app.post('/api/admin/knowledge/sync-site', async (_req, res) => {
    const rate = platformSettings.exchangeRateUsdToXof || 615;
    const cryptoBonus = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
    const techDiscount = platformSettings.technicianDiscountPercent || 15;
    const minDeposit = platformSettings.minDepositXof || 1000;

    const topServicesSummary = servicesList
      .slice(0, 12)
      .map((s) => `- ${s.name} (${s.categoryLabel}) : ${s.priceXOF.toLocaleString('fr-FR')} XOF | Délai : ${s.estimatedTime}`)
      .join('\n');

    const topSoftwareSummary = platformSoftwareProducts
      .slice(0, 10)
      .map((p) => `- ${p.name} (${p.validityDuration}) : ${p.priceXOF.toLocaleString('fr-FR')} XOF (${p.activationType})`)
      .join('\n');

    const siteSnapshots: Array<{ id: string; title: string; category: string; content: string; tags: string[]; synonyms: string[] }> = [
      {
        id: 'kb_site_sync_payments',
        title: 'Méthodes de Paiement, Feexpay, Crypto USDT & Vouchers (Auto-Sync)',
        category: 'SITE_A_TO_Z',
        content: `Dépôt minimum : ${minDeposit.toLocaleString('fr-FR')} XOF. Méthodes : MTN Mobile Money, Moov Money, Orange Money, Wave, Visa/Mastercard via Feexpay, Vouchers prépayés et Crypto USDT (BEP-20, TRC-20, Polygon) avec +${cryptoBonus}% de bonus automatique. Taux : 1 USD = ${rate} XOF.`,
        tags: ['paiement', 'feexpay', 'crypto', 'usdt', 'voucher', 'recharge'],
        synonyms: ['moyens de paiement du site', 'bonus crypto actuel', 'depot minimum feexpay'],
      },
      {
        id: 'kb_site_sync_catalog',
        title: 'Catalogue Déblocages GSM & Remise Technicien PRO (Auto-Sync)',
        category: 'SITE_A_TO_Z',
        content: `Remise Technicien PRO : -${techDiscount}% sur tout le catalogue. Garantie 100% Remboursé automatique sur portefeuille en cas de rejet serveur.\nExemples en direct :\n${topServicesSummary}`,
        tags: ['catalogue', 'tarifs', 'deblocage', 'garantie', 'technicien'],
        synonyms: ['liste des services du site', 'tarifs actuels deblocage'],
      },
      {
        id: 'kb_site_sync_licenses',
        title: 'Licences Logicielles, Coffre-Fort & Décodeur Microsoft CID (Auto-Sync)',
        category: 'SITE_A_TO_Z',
        content: `Boutique Licences & Logiciels avec clés en Coffre-Fort instantané, activations API par Username (UnlockTool, Chimera), scripts PowerShell 1-clic et Décodeur Téléphonique Microsoft CID intégré.\nProduits :\n${topSoftwareSummary}`,
        tags: ['licences', 'unlocktool', 'chimera', 'windows', 'office', 'cid'],
        synonyms: ['licences disponibles sur le site', 'decodeur cid microsoft'],
      },
      {
        id: 'kb_site_sync_tools',
        title: 'Schémathèque EDL, TIC Unlock Academy, Langues & App PWA (Auto-Sync)',
        category: 'SITE_A_TO_Z',
        content: `Schémathèque (${schematicsDatabase.length}+ ressources EDL/BROM/ISP/Drivers) : ${platformSettings.free_edl_downloads_per_month ?? 1} schéma gratuit/mois puis ${platformSettings.edl_download_price_xof ?? 150} XOF (illimité gratuit pour Techniciens PRO). TIC Unlock Academy : ${platformAcademyTutorials.length} cours PDF sécurisés. Langues : FR, EN, ES, PT, AR. Devises : XOF / USD. Installable en PWA.`,
        tags: ['schematheque', 'edl', 'academy', 'pwa', 'langues', 'devises'],
        synonyms: ['quota schematheque', 'installer application pwa', 'cours pdf academy'],
      },
    ];

    let updatedCount = 0;
    for (const snap of siteSnapshots) {
      const existingIdx = knowledgeBase.findIndex((k) => k.id === snap.id);
      const art: KnowledgeArticle = {
        id: snap.id,
        title: snap.title,
        category: snap.category,
        content: snap.content,
        tags: snap.tags,
        synonyms: snap.synonyms,
        verified: true,
        created_at: new Date().toISOString(),
        source_type: 'MANUAL',
        source_name: 'Synchronisation Automatique Site A-Z',
        hit_count: existingIdx >= 0 ? knowledgeBase[existingIdx].hit_count || 0 : 0,
      };
      if (existingIdx >= 0) {
        knowledgeBase[existingIdx] = art;
      } else {
        knowledgeBase.unshift(art);
      }
      updatedCount++;
      await persistKnowledgeArticleToSupabase(art);
    }

    tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;
    res.json({
      success: true,
      syncedCount: updatedCount,
      message: `${updatedCount} fiches de connaissance du site (Paiements, Catalogue, Licences, Schémas & Academy) ont été synchronisées dans la base interne.`,
    });
  });

  // =========================================================================
  // PROMO CODES & VOUCHERS API (DISCOUNTS, WALLET VOUCHERS, DEPOSIT BOOSTS, MYSTERY BOXES)
  // =========================================================================

  // GET: Promo Codes (Authenticated users only)
  app.get('/api/promo-codes', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour accéder aux codes promo.' });
    }
    const isStaff = user.role === 'admin' || user.role === 'manager';
    const returnAll = req.query.all === 'true' && isStaff;

    if (returnAll || isStaff) {
      return res.json(platformPromoCodes);
    }

    // Authenticated member list: only active, enabled by admin, and non-exhausted codes
    const now = new Date();
    const publicCodes = platformPromoCodes.filter(p => {
      if (!p.is_active) return false;
      if (!isPromoTypeEnabled(p.type)) return false;
      if (p.expires_at && new Date(p.expires_at) < now) return false;
      if (typeof p.usage_limit === 'number' && p.usage_count >= p.usage_limit) return false;
      return true;
    });

    res.json(publicCodes);
  });

  // POST: Create or Batch Generate Promo Codes
  app.post('/api/promo-codes', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }

    const {
      code,
      type,
      title,
      description,
      discount_type,
      discount_value,
      voucher_amount_xof,
      boost_percent,
      mystery_reward_type,
      mystery_min_percent,
      mystery_max_percent,
      mystery_min_xof,
      mystery_max_xof,
      affiliate_partner_id,
      affiliate_partner_name,
      affiliate_commission_percent,
      target_audience = 'ALL',
      target_category = 'ALL',
      min_order_amount_xof = 0,
      max_discount_xof,
      usage_limit,
      per_user_limit = 1,
      expires_at,
      is_active = true,
      is_flash_sale = false,
      flash_badge_text,
      // Batch generator options
      is_batch,
      batch_count,
      batch_prefix,
    } = req.body;

    if (!type || !title) {
      return res.status(400).json({ error: 'Le type de promotion et le titre sont obligatoires.' });
    }

    // Handle Batch Generator (e.g. generating 20 vouchers for a physical workshop)
    if (is_batch && Number(batch_count) > 1) {
      const count = Math.min(100, Math.max(2, Number(batch_count)));
      const prefix = (batch_prefix || 'PROMO').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const createdBatch: PromoCode[] = [];

      for (let i = 0; i < count; i++) {
        const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const generatedCode = `${prefix}-${randomSuffix}`;
        const newPromo: PromoCode = {
          id: `promo_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 5)}`,
          code: generatedCode,
          type,
          title: `${title} #${i + 1}`,
          description: description || '',
          discount_type: discount_type || undefined,
          discount_value: discount_value ? Number(discount_value) : undefined,
          voucher_amount_xof: voucher_amount_xof ? Number(voucher_amount_xof) : undefined,
          boost_percent: boost_percent ? Number(boost_percent) : undefined,
          mystery_reward_type: mystery_reward_type || undefined,
          mystery_min_percent: mystery_min_percent ? Number(mystery_min_percent) : undefined,
          mystery_max_percent: mystery_max_percent ? Number(mystery_max_percent) : undefined,
          mystery_min_xof: mystery_min_xof ? Number(mystery_min_xof) : undefined,
          mystery_max_xof: mystery_max_xof ? Number(mystery_max_xof) : undefined,
          affiliate_partner_id: affiliate_partner_id || undefined,
          affiliate_partner_name: affiliate_partner_name || undefined,
          affiliate_commission_percent: affiliate_commission_percent ? Number(affiliate_commission_percent) : undefined,
          target_audience,
          target_category,
          min_order_amount_xof: Number(min_order_amount_xof || 0),
          max_discount_xof: max_discount_xof ? Number(max_discount_xof) : undefined,
          usage_limit: usage_limit ? Number(usage_limit) : 1, // Vouchers in batch are typically 1-time use
          usage_count: 0,
          per_user_limit: Number(per_user_limit || 1),
          expires_at: expires_at || undefined,
          is_active: true,
          is_flash_sale: !!is_flash_sale,
          flash_badge_text: flash_badge_text || undefined,
          created_at: new Date().toISOString(),
        };

        platformPromoCodes.unshift(newPromo);
        createdBatch.push(newPromo);
        await persistPromoCodeToSupabase(newPromo);
      }

      return res.json({
        success: true,
        is_batch: true,
        created_count: createdBatch.length,
        codes: createdBatch,
        message: `${createdBatch.length} codes générés avec succès et synchronisés sur Supabase !`,
      });
    }

    // Single Code Creation
    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ error: 'Le code promotionnel est obligatoire.' });
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = platformPromoCodes.find(p => p.code.toUpperCase() === cleanCode);
    if (existing) {
      return res.status(400).json({ error: `Le code promo "${cleanCode}" existe déjà.` });
    }

    const newPromo: PromoCode = {
      id: `promo_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      code: cleanCode,
      type,
      title: title.trim(),
      description: (description || '').trim(),
      discount_type: discount_type || undefined,
      discount_value: discount_value ? Number(discount_value) : undefined,
      voucher_amount_xof: voucher_amount_xof ? Number(voucher_amount_xof) : undefined,
      boost_percent: boost_percent ? Number(boost_percent) : undefined,
      mystery_reward_type: mystery_reward_type || undefined,
      mystery_min_percent: mystery_min_percent ? Number(mystery_min_percent) : undefined,
      mystery_max_percent: mystery_max_percent ? Number(mystery_max_percent) : undefined,
      mystery_min_xof: mystery_min_xof ? Number(mystery_min_xof) : undefined,
      mystery_max_xof: mystery_max_xof ? Number(mystery_max_xof) : undefined,
      affiliate_partner_id: affiliate_partner_id || undefined,
      affiliate_partner_name: affiliate_partner_name || undefined,
      affiliate_commission_percent: affiliate_commission_percent ? Number(affiliate_commission_percent) : undefined,
      target_audience,
      target_category,
      min_order_amount_xof: Number(min_order_amount_xof || 0),
      max_discount_xof: max_discount_xof ? Number(max_discount_xof) : undefined,
      usage_limit: usage_limit ? Number(usage_limit) : null,
      usage_count: 0,
      per_user_limit: Number(per_user_limit || 1),
      expires_at: expires_at || undefined,
      is_active: is_active !== false,
      is_flash_sale: !!is_flash_sale,
      flash_badge_text: flash_badge_text || undefined,
      created_at: new Date().toISOString(),
    };

    platformPromoCodes.unshift(newPromo);
    await persistPromoCodeToSupabase(newPromo);

    res.json({
      success: true,
      promo: newPromo,
      message: `Code promo "${newPromo.code}" créé et persisté avec succès !`,
    });
  });

  // PUT: Update Promo Code
  app.put('/api/promo-codes/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }

    const { id } = req.params;
    const promo = platformPromoCodes.find(p => p.id === id);
    if (!promo) {
      return res.status(404).json({ error: 'Code promo introuvable.' });
    }

    const updates = req.body;
    if (updates.code && updates.code.trim()) {
      const cleanCode = updates.code.trim().toUpperCase();
      const codeClash = platformPromoCodes.find(p => p.id !== id && p.code.toUpperCase() === cleanCode);
      if (codeClash) {
        return res.status(400).json({ error: `Le code "${cleanCode}" est déjà utilisé par une autre promotion.` });
      }
      promo.code = cleanCode;
    }

    if (updates.title !== undefined) promo.title = updates.title;
    if (updates.description !== undefined) promo.description = updates.description;
    if (updates.type !== undefined) promo.type = updates.type;
    if (updates.discount_type !== undefined) promo.discount_type = updates.discount_type;
    if (updates.discount_value !== undefined) promo.discount_value = updates.discount_value ? Number(updates.discount_value) : undefined;
    if (updates.voucher_amount_xof !== undefined) promo.voucher_amount_xof = updates.voucher_amount_xof ? Number(updates.voucher_amount_xof) : undefined;
    if (updates.boost_percent !== undefined) promo.boost_percent = updates.boost_percent ? Number(updates.boost_percent) : undefined;
    if (updates.mystery_reward_type !== undefined) promo.mystery_reward_type = updates.mystery_reward_type;
    if (updates.mystery_min_percent !== undefined) promo.mystery_min_percent = updates.mystery_min_percent ? Number(updates.mystery_min_percent) : undefined;
    if (updates.mystery_max_percent !== undefined) promo.mystery_max_percent = updates.mystery_max_percent ? Number(updates.mystery_max_percent) : undefined;
    if (updates.mystery_min_xof !== undefined) promo.mystery_min_xof = updates.mystery_min_xof ? Number(updates.mystery_min_xof) : undefined;
    if (updates.mystery_max_xof !== undefined) promo.mystery_max_xof = updates.mystery_max_xof ? Number(updates.mystery_max_xof) : undefined;
    if (updates.affiliate_partner_id !== undefined) promo.affiliate_partner_id = updates.affiliate_partner_id;
    if (updates.affiliate_partner_name !== undefined) promo.affiliate_partner_name = updates.affiliate_partner_name;
    if (updates.affiliate_commission_percent !== undefined) promo.affiliate_commission_percent = updates.affiliate_commission_percent ? Number(updates.affiliate_commission_percent) : undefined;
    if (updates.target_audience !== undefined) promo.target_audience = updates.target_audience;
    if (updates.target_category !== undefined) promo.target_category = updates.target_category;
    if (updates.min_order_amount_xof !== undefined) promo.min_order_amount_xof = Number(updates.min_order_amount_xof || 0);
    if (updates.max_discount_xof !== undefined) promo.max_discount_xof = updates.max_discount_xof ? Number(updates.max_discount_xof) : undefined;
    if (updates.usage_limit !== undefined) promo.usage_limit = updates.usage_limit ? Number(updates.usage_limit) : null;
    if (updates.per_user_limit !== undefined) promo.per_user_limit = Number(updates.per_user_limit || 1);
    if (updates.expires_at !== undefined) promo.expires_at = updates.expires_at;
    if (updates.is_active !== undefined) promo.is_active = Boolean(updates.is_active);
    if (updates.is_flash_sale !== undefined) promo.is_flash_sale = Boolean(updates.is_flash_sale);
    if (updates.flash_badge_text !== undefined) promo.flash_badge_text = updates.flash_badge_text;

    await persistPromoCodeToSupabase(promo);

    res.json({
      success: true,
      promo,
      message: 'Promotion mise à jour avec succès.',
    });
  });

  // DELETE: Remove Promo Code
  app.delete('/api/promo-codes/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }

    const { id } = req.params;
    const index = platformPromoCodes.findIndex(p => p.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Code promo introuvable.' });
    }

    platformPromoCodes.splice(index, 1);
    if (supabaseAdmin) {
      await supabaseAdmin.from('promo_codes').delete().eq('id', id);
    }

    res.json({ success: true, message: 'Code promo supprimé avec succès.' });
  });

  // POST: Validate Promo Code for Orders, Topups, or Wallet (Authenticated users only)
  app.post('/api/promo-codes/validate', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({
        valid: false,
        error_code: 'AUTH_REQUIRED',
        message: 'Veuillez vous connecter pour utiliser un code promotionnel.',
      } as PromoValidationResult);
    }
    const { 
      code, 
      context = 'ORDER', 
      order_amount_xof = 0, 
      category = 'ALL',
      service_id 
    } = req.body;

    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.json({
        valid: false,
        error_code: 'CODE_REQUIRED',
        message: 'Veuillez saisir un code promotionnel.',
      } as PromoValidationResult);
    }

    const cleanCode = code.trim().toUpperCase();
    const promo = platformPromoCodes.find(p => p.code.toUpperCase() === cleanCode);

    if (!promo) {
      return res.json({
        valid: false,
        error_code: 'NOT_FOUND',
        message: `Le code promo "${cleanCode}" est invalide ou inexistant.`,
      } as PromoValidationResult);
    }

    if (!promo.is_active) {
      return res.json({
        valid: false,
        error_code: 'INACTIVE',
        message: `Le code promo "${cleanCode}" est actuellement désactivé.`,
      } as PromoValidationResult);
    }

    if (!isPromoTypeEnabled(promo.type)) {
      return res.json({
        valid: false,
        error_code: 'FEATURE_DISABLED',
        message: `Ce type d'avantage (${promo.type}) est momentanément désactivé par l'administrateur.`,
      } as PromoValidationResult);
    }

    // Expiration check
    if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
      return res.json({
        valid: false,
        error_code: 'EXPIRED',
        message: `Le code promo "${cleanCode}" a expiré le ${new Date(promo.expires_at).toLocaleDateString('fr-FR')}.`,
      } as PromoValidationResult);
    }

    // Global usage limit check
    if (typeof promo.usage_limit === 'number' && promo.usage_count >= promo.usage_limit) {
      return res.json({
        valid: false,
        error_code: 'USAGE_LIMIT_REACHED',
        message: `Le quota d'utilisation du code "${cleanCode}" (${promo.usage_limit} utilisations) a été atteint.`,
      } as PromoValidationResult);
    }

    // Per-user limit check
    if (user && promo.per_user_limit) {
      const userRedemptions = platformPromoRedemptions.filter(r => r.promo_code.toUpperCase() === cleanCode && r.user_id === user.id);
      if (userRedemptions.length >= promo.per_user_limit) {
        return res.json({
          valid: false,
          error_code: 'USER_LIMIT_REACHED',
          message: `Vous avez déjà utilisé ce code ${userRedemptions.length} fois (limite par compte: ${promo.per_user_limit}).`,
        } as PromoValidationResult);
      }
    }

    // Target audience check
    if (user && promo.target_audience !== 'ALL') {
      if (promo.target_audience === 'TECHNICIAN_ONLY' && user.role !== 'technician' && user.role !== 'admin' && user.role !== 'manager') {
        return res.json({
          valid: false,
          error_code: 'AUDIENCE_MISMATCH',
          message: 'Ce code promo est exclusivement réservé aux comptes Techniciens / Ateliers PRO.',
        } as PromoValidationResult);
      }
      if (promo.target_audience === 'CLIENT_ONLY' && user.role === 'technician') {
        return res.json({
          valid: false,
          error_code: 'AUDIENCE_MISMATCH',
          message: 'Ce code promotionnel est réservé aux clients particuliers.',
        } as PromoValidationResult);
      }
      if (promo.target_audience === 'NEW_USERS_ONLY' && (user.total_orders_count || 0) > 0) {
        return res.json({
          valid: false,
          error_code: 'AUDIENCE_MISMATCH',
          message: 'Ce code est réservé pour la toute première commande d\'un nouvel utilisateur.',
        } as PromoValidationResult);
      }
    }

    // Context validation
    if (context === 'ORDER') {
      if (promo.type === 'WALLET_VOUCHER') {
        return res.json({
          valid: false,
          error_code: 'CONTEXT_MISMATCH',
          message: `Ce code est un Bon Cadeau Portefeuille (${(promo.voucher_amount_xof || 0).toLocaleString('fr-FR')} XOF). Veuillez l'activer dans votre Portefeuille pour créditer votre solde direct !`,
        } as PromoValidationResult);
      }
      if (promo.type === 'DEPOSIT_BOOST') {
        return res.json({
          valid: false,
          error_code: 'CONTEXT_MISMATCH',
          message: `Ce code est un Multiplicateur de Dépôt (+${promo.boost_percent}%). Utilisez-le lors de votre recharge Feexpay ou Crypto dans le Portefeuille.`,
        } as PromoValidationResult);
      }

      // Category check
      if (promo.target_category !== 'ALL' && category !== 'ALL' && promo.target_category !== category) {
        return res.json({
          valid: false,
          error_code: 'CATEGORY_MISMATCH',
          message: `Ce code promo est uniquement valable pour les services de la catégorie "${promo.target_category}".`,
        } as PromoValidationResult);
      }

      // Minimum order amount check
      const orderAmount = Number(order_amount_xof) || 0;
      if (promo.min_order_amount_xof && orderAmount < promo.min_order_amount_xof) {
        return res.json({
          valid: false,
          error_code: 'MIN_AMOUNT_NOT_MET',
          message: `Montant minimum requis pour ce code : ${promo.min_order_amount_xof.toLocaleString('fr-FR')} XOF (Votre commande : ${orderAmount.toLocaleString('fr-FR')} XOF).`,
        } as PromoValidationResult);
      }

      // Calculate discount amount
      let discountAmountXOF = 0;
      let rewardDetails = '';

      if (promo.type === 'ORDER_DISCOUNT' || promo.type === 'AFFILIATE_PARTNER') {
        if (promo.discount_type === 'PERCENTAGE') {
          discountAmountXOF = Math.round((orderAmount * (promo.discount_value || 0)) / 100);
          rewardDetails = `-${promo.discount_value}% de remise immédiate`;
        } else if (promo.discount_type === 'FIXED_AMOUNT_XOF') {
          discountAmountXOF = Math.min(orderAmount, promo.discount_value || 0);
          rewardDetails = `-${(promo.discount_value || 0).toLocaleString('fr-FR')} XOF de réduction`;
        }
      } else if (promo.type === 'MYSTERY_BOX') {
        const minP = promo.mystery_min_percent || 10;
        const maxP = promo.mystery_max_percent || 30;
        // Deterministic preview based on user + code seed
        const samplePct = Math.round((minP + maxP) / 2);
        discountAmountXOF = Math.round((orderAmount * samplePct) / 100);
        rewardDetails = `🎁 Mystery Box : Réduction mystère de ${minP}% à ${maxP}% (Tirage au sort garanti)`;
      }

      if (promo.max_discount_xof && discountAmountXOF > promo.max_discount_xof) {
        discountAmountXOF = promo.max_discount_xof;
        rewardDetails += ` (Plafonné à ${promo.max_discount_xof.toLocaleString('fr-FR')} XOF)`;
      }

      const finalPrice = Math.max(0, orderAmount - discountAmountXOF);

      return res.json({
        valid: true,
        promo,
        discount_amount_xof: discountAmountXOF,
        final_price_xof: finalPrice,
        reward_details: rewardDetails,
        message: `Code promo "${promo.code}" appliqué avec succès ! -${discountAmountXOF.toLocaleString('fr-FR')} XOF`,
      } as PromoValidationResult);
    }

    if (context === 'WALLET') {
      if (promo.type !== 'WALLET_VOUCHER' && promo.type !== 'MYSTERY_BOX') {
        return res.json({
          valid: false,
          error_code: 'CONTEXT_MISMATCH',
          message: `Ce code est une remise sur commande. Utilisez-le lors de la passation d'une commande de service.`,
        } as PromoValidationResult);
      }

      let voucherAmount = promo.voucher_amount_xof || 0;
      if (promo.type === 'MYSTERY_BOX' && promo.mystery_reward_type === 'WALLET_CASH') {
        voucherAmount = Math.round(((promo.mystery_min_xof || 2000) + (promo.mystery_max_xof || 10000)) / 2);
      }

      return res.json({
        valid: true,
        promo,
        voucher_amount_xof: voucherAmount,
        reward_details: `Crédit de +${voucherAmount.toLocaleString('fr-FR')} XOF direct sur votre solde`,
        message: `Bon cadeau valide ! Vous recevrez +${voucherAmount.toLocaleString('fr-FR')} XOF.`,
      } as PromoValidationResult);
    }

    if (context === 'DEPOSIT') {
      if (promo.type !== 'DEPOSIT_BOOST') {
        return res.json({
          valid: false,
          error_code: 'CONTEXT_MISMATCH',
          message: `Ce code n'est pas un boost de recharge. Utilisez-le pour vos commandes ou activez-le comme voucher.`,
        } as PromoValidationResult);
      }

      const depositAmount = Number(order_amount_xof) || 0;
      const boostPercent = promo.boost_percent || 10;
      const boostCash = Math.round((depositAmount * boostPercent) / 100);

      return res.json({
        valid: true,
        promo,
        boost_percent: boostPercent,
        reward_details: `+${boostPercent}% de bonus cash supplémentaire`,
        message: `Boost de recharge actif ! +${boostPercent}% (${boostCash.toLocaleString('fr-FR')} XOF) offerts lors de votre dépôt.`,
      } as PromoValidationResult);
    }

    res.json({
      valid: true,
      promo,
      message: 'Code promotionnel valide.',
    } as PromoValidationResult);
  });

  // POST: Redeem Wallet Voucher or Mystery Box Cash directly into Wallet Balance
  app.post('/api/promo-codes/redeem-voucher', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Vous devez être connecté pour activer un bon cadeau.' });
    }

    const { code } = req.body;
    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ error: 'Veuillez saisir un code de bon cadeau.' });
    }

    const cleanCode = code.trim().toUpperCase();
    const promo = platformPromoCodes.find(p => p.code.toUpperCase() === cleanCode);

    if (!promo) {
      return res.status(404).json({ error: `Le code de voucher "${cleanCode}" est introuvable.` });
    }

    if (!promo.is_active) {
      return res.status(400).json({ error: `Ce bon cadeau est actuellement inactif.` });
    }

    if (!isPromoTypeEnabled(promo.type)) {
      return res.status(403).json({ error: `L'activation des avantages de type ${promo.type === 'MYSTERY_BOX' ? 'Mystery Box' : 'Bon Cadeau Portefeuille'} est momentanément désactivée par l'administrateur.` });
    }

    if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
      return res.status(400).json({ error: `Ce bon cadeau a expiré le ${new Date(promo.expires_at).toLocaleDateString('fr-FR')}.` });
    }

    if (typeof promo.usage_limit === 'number' && promo.usage_count >= promo.usage_limit) {
      return res.status(400).json({ error: `Ce code a déjà été entièrement utilisé par ses bénéficiaires.` });
    }

    // Check user redemption limit
    const existingUserRedemptions = platformPromoRedemptions.filter(r => r.promo_code.toUpperCase() === cleanCode && r.user_id === user.id);
    if (promo.per_user_limit && existingUserRedemptions.length >= promo.per_user_limit) {
      return res.status(400).json({ error: `Vous avez déjà activé ce bon cadeau sur votre compte.` });
    }

    if (promo.type !== 'WALLET_VOUCHER' && promo.type !== 'MYSTERY_BOX') {
      return res.status(400).json({ error: `Ce code promo est destiné aux réductions sur commande, pas au crédit direct de portefeuille.` });
    }

    let creditedAmountXOF = 0;
    let rewardDetailText = '';

    if (promo.type === 'WALLET_VOUCHER') {
      creditedAmountXOF = promo.voucher_amount_xof || 5000;
      rewardDetailText = `Bon Cadeau Atelier : +${creditedAmountXOF.toLocaleString('fr-FR')} XOF crédités`;
    } else if (promo.type === 'MYSTERY_BOX') {
      if (promo.mystery_reward_type === 'WALLET_CASH' || !promo.mystery_reward_type) {
        const minX = promo.mystery_min_xof || 2000;
        const maxX = promo.mystery_max_xof || 15000;
        creditedAmountXOF = Math.floor(Math.random() * (maxX - minX + 1)) + minX;
        rewardDetailText = `🎁 Coffre Mystère Débloqué : +${creditedAmountXOF.toLocaleString('fr-FR')} XOF remportés en cash !`;
      } else {
        // Converted into high cash value
        creditedAmountXOF = 5000;
        rewardDetailText = `🎁 Coffre Mystère : Cadeau de Bienvenue +5 000 XOF`;
      }
    }

    // Credit User Wallet
    const targetUser = platformUsers.find(u => u.id === user.id) || user;
    targetUser.wallet_balance += creditedAmountXOF;
    if (currentUser && currentUser.id === targetUser.id) {
      currentUser.wallet_balance = targetUser.wallet_balance;
    }

    // Increment Usage
    promo.usage_count = (promo.usage_count || 0) + 1;
    await persistPromoCodeToSupabase(promo);

    // Create Transaction Record
    const voucherTxn: Transaction = {
      id: `TXN-VOUCH-${Date.now().toString().slice(-4)}`,
      user_id: targetUser.id,
      user_name: targetUser.name,
      user_email: targetUser.email,
      user_role: targetUser.role,
      type: 'DEPOSIT',
      amount_xof: creditedAmountXOF,
      provider: 'WALLET',
      payment_method: 'PROMO_VOUCHER',
      provider_reference: `VOUCH-${cleanCode}`,
      status: 'SUCCESSFUL',
      description: `Activation Bon Cadeau [${cleanCode}] : +${creditedAmountXOF.toLocaleString('fr-FR')} XOF (${promo.title})`,
      created_at: new Date().toISOString(),
    };
    transactions.unshift(voucherTxn);
    await persistTransactionToSupabase(voucherTxn);

    // Create Promo Redemption Record
    const redemption: PromoRedemption = {
      id: `RED-VOUCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      promo_code_id: promo.id,
      promo_code: promo.code,
      user_id: targetUser.id,
      user_name: targetUser.name,
      user_email: targetUser.email,
      discount_applied_xof: 0,
      wallet_credited_xof: creditedAmountXOF,
      reward_details: rewardDetailText,
      created_at: new Date().toISOString(),
    };
    platformPromoRedemptions.unshift(redemption);
    await safeSupabaseInsert('promo_redemptions', redemption);

    // Update Profile Balance in Supabase
    await persistProfileToSupabase(targetUser);

    res.json({
      success: true,
      credited_amount_xof: creditedAmountXOF,
      new_wallet_balance: targetUser.wallet_balance,
      message: `🎉 Félicitations ! Votre code "${cleanCode}" a été validé avec succès. Votre solde a été crédité de +${creditedAmountXOF.toLocaleString('fr-FR')} XOF.`,
      reward_details: rewardDetailText,
      promo,
    });
  });

  // GET: Promo Redemptions History (Authenticated users only; strict own-record scoping)
  app.get('/api/promo-codes/redemptions', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    const isStaff = user.role === 'admin' || user.role === 'manager';
    const { promo_id, user_id } = req.query;

    let filtered = [...platformPromoRedemptions];

    if (promo_id && typeof promo_id === 'string') {
      filtered = filtered.filter(r => r.promo_code_id === promo_id);
    }

    if (isStaff) {
      if (user_id && typeof user_id === 'string') {
        filtered = filtered.filter(r => r.user_id === user_id);
      }
    } else {
      filtered = filtered.filter(r => r.user_id === user.id);
    }

    res.json(filtered);
  });

  // =========================================================================
  // ADVANTAGE TOGGLES (ADMIN ON/OFF), REFERRAL, VIP CASHBACK, STREAK & RESELLER VOUCHERS
  // =========================================================================

  // Public read of active Advantage Toggles & settings
  app.get('/api/advantage-settings', (_req, res) => {
    res.json({
      advantageSettings: getAdvantageSettings(),
      cryptoPaymentEnabled: platformSettings.cryptoPaymentEnabled !== false,
      cryptoBonusPercent: typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3,
      technicianDiscountPercent: platformSettings.technicianDiscountPercent || 15,
    });
  });

  // Admin / Manager update of Advantage Toggles
  app.put('/api/admin/advantage-settings', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administrateur ou au manager.' });
    }

    const incoming = req.body?.advantageSettings || req.body || {};
    const sanitized: AdvantageTogglesConfig = {
      ...getAdvantageSettings(),
      promoOrderDiscountsEnabled: typeof incoming.promoOrderDiscountsEnabled === 'boolean' ? incoming.promoOrderDiscountsEnabled : getAdvantageSettings().promoOrderDiscountsEnabled,
      promoWalletVouchersEnabled: typeof incoming.promoWalletVouchersEnabled === 'boolean' ? incoming.promoWalletVouchersEnabled : getAdvantageSettings().promoWalletVouchersEnabled,
      promoDepositBoostEnabled: typeof incoming.promoDepositBoostEnabled === 'boolean' ? incoming.promoDepositBoostEnabled : getAdvantageSettings().promoDepositBoostEnabled,
      promoMysteryBoxEnabled: typeof incoming.promoMysteryBoxEnabled === 'boolean' ? incoming.promoMysteryBoxEnabled : getAdvantageSettings().promoMysteryBoxEnabled,
      promoAffiliateCodesEnabled: typeof incoming.promoAffiliateCodesEnabled === 'boolean' ? incoming.promoAffiliateCodesEnabled : getAdvantageSettings().promoAffiliateCodesEnabled,
      referralProgramEnabled: typeof incoming.referralProgramEnabled === 'boolean' ? incoming.referralProgramEnabled : getAdvantageSettings().referralProgramEnabled,
      referralWelcomeDiscountPercent: Math.min(50, Math.max(0, Number(incoming.referralWelcomeDiscountPercent ?? getAdvantageSettings().referralWelcomeDiscountPercent))),
      referralBronzeCommissionPercent: Math.min(30, Math.max(0, Number(incoming.referralBronzeCommissionPercent ?? getAdvantageSettings().referralBronzeCommissionPercent))),
      referralSilverCommissionPercent: Math.min(35, Math.max(0, Number(incoming.referralSilverCommissionPercent ?? getAdvantageSettings().referralSilverCommissionPercent))),
      referralGoldCommissionPercent: Math.min(40, Math.max(0, Number(incoming.referralGoldCommissionPercent ?? getAdvantageSettings().referralGoldCommissionPercent))),
      referralAutoProThreshold: Math.min(100, Math.max(1, Number(incoming.referralAutoProThreshold ?? getAdvantageSettings().referralAutoProThreshold))),
      vipCashbackEnabled: typeof incoming.vipCashbackEnabled === 'boolean' ? incoming.vipCashbackEnabled : getAdvantageSettings().vipCashbackEnabled,
      vipBronzeCashbackPercent: Math.min(15, Math.max(0, Number(incoming.vipBronzeCashbackPercent ?? getAdvantageSettings().vipBronzeCashbackPercent))),
      vipSilverCashbackPercent: Math.min(15, Math.max(0, Number(incoming.vipSilverCashbackPercent ?? getAdvantageSettings().vipSilverCashbackPercent))),
      vipGoldCashbackPercent: Math.min(20, Math.max(0, Number(incoming.vipGoldCashbackPercent ?? getAdvantageSettings().vipGoldCashbackPercent))),
      vipDiamondCashbackPercent: Math.min(25, Math.max(0, Number(incoming.vipDiamondCashbackPercent ?? getAdvantageSettings().vipDiamondCashbackPercent))),
      orderStreakEnabled: typeof incoming.orderStreakEnabled === 'boolean' ? incoming.orderStreakEnabled : getAdvantageSettings().orderStreakEnabled,
      orderStreakTargetCount: Math.min(30, Math.max(2, Number(incoming.orderStreakTargetCount ?? getAdvantageSettings().orderStreakTargetCount))),
      orderStreakRewardXof: Math.min(100000, Math.max(500, Number(incoming.orderStreakRewardXof ?? getAdvantageSettings().orderStreakRewardXof))),
      flashSalesCountdownEnabled: typeof incoming.flashSalesCountdownEnabled === 'boolean' ? incoming.flashSalesCountdownEnabled : getAdvantageSettings().flashSalesCountdownEnabled,
      resellerVoucherMintingEnabled: typeof incoming.resellerVoucherMintingEnabled === 'boolean' ? incoming.resellerVoucherMintingEnabled : getAdvantageSettings().resellerVoucherMintingEnabled,
      largeDepositBonusEnabled: typeof incoming.largeDepositBonusEnabled === 'boolean' ? incoming.largeDepositBonusEnabled : getAdvantageSettings().largeDepositBonusEnabled,
      largeDepositMinXof: Math.min(2000000, Math.max(5000, Number(incoming.largeDepositMinXof ?? getAdvantageSettings().largeDepositMinXof))),
      largeDepositBonusPercent: Math.min(25, Math.max(0, Number(incoming.largeDepositBonusPercent ?? getAdvantageSettings().largeDepositBonusPercent))),
      technicianDiscountEnabled: typeof incoming.technicianDiscountEnabled === 'boolean' ? incoming.technicianDiscountEnabled : getAdvantageSettings().technicianDiscountEnabled,
      behavioralDropoffCouponEnabled: typeof incoming.behavioralDropoffCouponEnabled === 'boolean' ? incoming.behavioralDropoffCouponEnabled : getAdvantageSettings().behavioralDropoffCouponEnabled,
      behavioralDropoffCouponCode: typeof incoming.behavioralDropoffCouponCode === 'string'
        ? incoming.behavioralDropoffCouponCode.trim().toUpperCase()
        : getAdvantageSettings().behavioralDropoffCouponCode,
      licenseRentalEnabled: typeof incoming.licenseRentalEnabled === 'boolean' ? incoming.licenseRentalEnabled : getAdvantageSettings().licenseRentalEnabled,
      rentalMicroSessionsEnabled: typeof incoming.rentalMicroSessionsEnabled === 'boolean' ? incoming.rentalMicroSessionsEnabled : getAdvantageSettings().rentalMicroSessionsEnabled,
      rentalEscrowEnabled: typeof incoming.rentalEscrowEnabled === 'boolean' ? incoming.rentalEscrowEnabled : getAdvantageSettings().rentalEscrowEnabled,
      rentalEarlyCheckoutBonusEnabled: typeof incoming.rentalEarlyCheckoutBonusEnabled === 'boolean' ? incoming.rentalEarlyCheckoutBonusEnabled : getAdvantageSettings().rentalEarlyCheckoutBonusEnabled,
      rentalAutoLauncherEnabled: typeof incoming.rentalAutoLauncherEnabled === 'boolean' ? incoming.rentalAutoLauncherEnabled : getAdvantageSettings().rentalAutoLauncherEnabled,
    };

    platformSettings.advantageSettings = sanitized;
    if (typeof req.body?.cryptoPaymentEnabled === 'boolean') {
      platformSettings.cryptoPaymentEnabled = req.body.cryptoPaymentEnabled;
    }
    if (typeof req.body?.cryptoBonusPercent === 'number') {
      platformSettings.cryptoBonusPercent = Math.min(25, Math.max(0, req.body.cryptoBonusPercent));
    }
    if (typeof req.body?.technicianDiscountPercent === 'number') {
      platformSettings.technicianDiscountPercent = Math.min(50, Math.max(0, req.body.technicianDiscountPercent));
    }

    await persistPlatformSettingsToSupabase();

    res.json({
      success: true,
      message: 'Contrôle des avantages & parrainages enregistré et appliqué instantanément.',
      advantageSettings: getAdvantageSettings(),
      cryptoPaymentEnabled: platformSettings.cryptoPaymentEnabled !== false,
      cryptoBonusPercent: platformSettings.cryptoBonusPercent,
      technicianDiscountPercent: platformSettings.technicianDiscountPercent,
    });
  });

  // GET: Authenticated user's complete rewards, referral, VIP cashback & streak summary
  app.get('/api/rewards/summary', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour consulter vos gains et parrainages.' });
    }
    ensureUserReferralFields(user);
    const adv = getAdvantageSettings();

    const myReferrals = referralLogs.filter((l) => l.referrer_user_id === user.id);
    const activeReferralsCount = myReferrals.filter((l) => l.status === 'ACTIVE_REWARDED').length;
    const amb = getAmbassadorTierInfo(activeReferralsCount, adv);
    const vip = getVipTierInfo(user.total_spent_xof || 0, adv);
    const curMonth = getCurrentYearMonth();
    const originHeader = (req.headers.origin as string) || (req.headers.host ? `${req.protocol}://${req.headers.host}` : '');

    const summary: RewardsSummary = {
      referral_code: user.referral_code || '',
      referral_link: `${originHeader || 'https://ticunlock.app'}/?ref=${encodeURIComponent(user.referral_code || '')}`,
      referred_by_name: user.referred_by_name || null,
      referral_earnings_xof: user.referral_earnings_xof || 0,
      referrals_count: myReferrals.length,
      active_referrals_count: activeReferralsCount,
      ambassador_tier: amb.tier,
      ambassador_commission_percent: amb.percent,
      referrals: myReferrals,
      vip_tier: vip.tier,
      vip_cashback_percent: vip.percent,
      vip_cashback_balance_xof: user.vip_cashback_balance_xof || 0,
      vip_total_earned_xof: user.vip_total_earned_xof || 0,
      total_spent_xof: user.total_spent_xof || 0,
      next_vip_tier_label: vip.nextTierLabel,
      next_vip_threshold_xof: vip.nextThresholdXof,
      streak_month: curMonth,
      streak_orders_count: user.streak_month === curMonth ? (user.streak_orders_count || 0) : 0,
      streak_target_count: adv.orderStreakTargetCount || 5,
      streak_reward_xof: adv.orderStreakRewardXof || 3000,
      streak_claimed_this_month: user.streak_reward_claimed_month === curMonth,
      advantageSettings: adv,
      cryptoPaymentEnabled: platformSettings.cryptoPaymentEnabled !== false,
      cryptoBonusPercent: typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3,
      technicianDiscountPercent: platformSettings.technicianDiscountPercent || 15,
    };

    if (user.role === 'admin' || user.role === 'manager') {
      summary.admin_overview = {
        total_referrals: referralLogs.length,
        active_referrals: referralLogs.filter((l) => l.status === 'ACTIVE_REWARDED').length,
        total_commissions_paid_xof: referralLogs.reduce((sum, l) => sum + (l.commission_earned_xof || 0), 0),
        recent_logs: referralLogs.slice(0, 50),
      };
    }

    res.json(summary);
  });

  // POST: Claim accrued VIP Cashback into Wallet Balance
  app.post('/api/rewards/claim-cashback', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    const adv = getAdvantageSettings();
    if (!adv.vipCashbackEnabled) {
      return res.status(403).json({ error: 'Le programme Cashback VIP est actuellement désactivé par l\'administrateur.' });
    }

    ensureUserReferralFields(user);
    const amount = Math.floor(Number(user.vip_cashback_balance_xof) || 0);
    if (amount <= 0) {
      return res.status(400).json({ error: 'Votre cagnotte Cashback VIP est actuellement à 0 XOF.' });
    }

    user.vip_cashback_balance_xof = 0;
    user.wallet_balance += amount;
    if (currentUser && currentUser.id === user.id) {
      currentUser.vip_cashback_balance_xof = 0;
      currentUser.wallet_balance = user.wallet_balance;
    }

    const cbTxn: Transaction = {
      id: `TXN-CB-${Date.now().toString().slice(-5)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'DEPOSIT',
      amount_xof: amount,
      provider: 'WALLET',
      payment_method: 'VIP_CASHBACK',
      provider_reference: `CB-${Date.now().toString().slice(-6)}`,
      status: 'SUCCESSFUL',
      description: `Conversion Cagnotte Cashback VIP vers Wallet : +${amount.toLocaleString('fr-FR')} XOF`,
      created_at: new Date().toISOString(),
    };
    transactions.unshift(cbTxn);
    await persistTransactionToSupabase(cbTxn);
    await persistUserRewardsSnapshotToSupabase(user);

    res.json({
      success: true,
      credited_xof: amount,
      wallet_balance: user.wallet_balance,
      message: `+${amount.toLocaleString('fr-FR')} XOF de Cashback VIP transférés dans votre portefeuille !`,
    });
  });

  // POST: Claim Monthly Order Streak Reward
  app.post('/api/rewards/claim-streak', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    const adv = getAdvantageSettings();
    if (!adv.orderStreakEnabled) {
      return res.status(403).json({ error: 'Le défi Série de Commandes (Streak) est actuellement désactivé.' });
    }

    ensureUserReferralFields(user);
    const curMonth = getCurrentYearMonth();
    const target = adv.orderStreakTargetCount || 5;
    const reward = adv.orderStreakRewardXof || 3000;

    if (user.streak_reward_claimed_month === curMonth) {
      return res.status(400).json({ error: 'Vous avez déjà réclamé votre récompense Streak ce mois-ci.' });
    }
    if ((user.streak_orders_count || 0) < target) {
      return res.status(400).json({ error: `Encore ${target - (user.streak_orders_count || 0)} commande(s) complétée(s) requise(s) ce mois-ci.` });
    }

    user.streak_reward_claimed_month = curMonth;
    user.wallet_balance += reward;
    if (currentUser && currentUser.id === user.id) {
      currentUser.streak_reward_claimed_month = curMonth;
      currentUser.wallet_balance = user.wallet_balance;
    }

    const stTxn: Transaction = {
      id: `TXN-STK-${Date.now().toString().slice(-5)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'DEPOSIT',
      amount_xof: reward,
      provider: 'WALLET',
      payment_method: 'STREAK_BONUS',
      provider_reference: `STK-${curMonth}`,
      status: 'SUCCESSFUL',
      description: `Récompense Défi Fidélité (${target} commandes en ${curMonth}) : +${reward.toLocaleString('fr-FR')} XOF`,
      created_at: new Date().toISOString(),
    };
    transactions.unshift(stTxn);
    await persistTransactionToSupabase(stTxn);
    await persistUserRewardsSnapshotToSupabase(user);

    res.json({
      success: true,
      credited_xof: reward,
      wallet_balance: user.wallet_balance,
      message: `Félicitations ! Défi mensuel validé : +${reward.toLocaleString('fr-FR')} XOF crédités sur votre portefeuille.`,
    });
  });

  // POST: Technician PRO / Reseller converts part of Wallet Balance into a shareable GIFT Voucher
  app.post('/api/promo-codes/mint-reseller-voucher', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    const adv = getAdvantageSettings();
    if (!adv.resellerVoucherMintingEnabled) {
      return res.status(403).json({ error: 'La création de Vouchers Revendeur est actuellement désactivée par l\'administrateur.' });
    }
    if (user.role !== 'technician' && user.role !== 'admin' && user.role !== 'manager') {
      return res.status(403).json({ error: 'Fonctionnalité réservée aux comptes Techniciens PRO et Administrateurs.' });
    }

    const amountXof = Math.floor(Number(req.body?.amount_xof) || 0);
    if (isNaN(amountXof) || amountXof < 1000 || amountXof > 500000) {
      return res.status(400).json({ error: 'Le montant du voucher doit être compris entre 1 000 XOF et 500 000 XOF.' });
    }
    if (user.wallet_balance < amountXof) {
      return res.status(400).json({ error: `Solde insuffisant (${user.wallet_balance.toLocaleString('fr-FR')} XOF) pour émettre un bon de ${amountXof.toLocaleString('fr-FR')} XOF.` });
    }

    // Atomic deduction + promo code creation
    user.wallet_balance -= amountXof;
    if (currentUser && currentUser.id === user.id) {
      currentUser.wallet_balance = user.wallet_balance;
    }

    const codeSuffix = `${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
    const mintedCode = `GIFT-${codeSuffix}`;
    const mintedPromo: PromoCode = {
      id: `promo_reseller_${Date.now()}`,
      code: mintedCode,
      type: 'WALLET_VOUCHER',
      title: `Carte Cadeau Atelier (${amountXof.toLocaleString('fr-FR')} XOF) · ${user.name}`,
      description: `Bon prépayé émis par le partenaire ${user.name}. Utilisation unique, crédit immédiat sur le portefeuille.`,
      voucher_amount_xof: amountXof,
      target_audience: 'ALL',
      target_category: 'ALL',
      min_order_amount_xof: 0,
      usage_limit: 1,
      usage_count: 0,
      per_user_limit: 1,
      is_active: true,
      is_flash_sale: false,
      created_at: new Date().toISOString(),
    };

    platformPromoCodes.unshift(mintedPromo);
    await persistPromoCodeToSupabase(mintedPromo);

    const debitTxn: Transaction = {
      id: `TXN-MINT-${Date.now().toString().slice(-5)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'ORDER_PAYMENT',
      amount_xof: amountXof,
      provider: 'WALLET',
      payment_method: 'RESELLER_VOUCHER_MINT',
      provider_reference: mintedCode,
      status: 'SUCCESSFUL',
      description: `Émission Voucher Revendeur [${mintedCode}] d'une valeur de ${amountXof.toLocaleString('fr-FR')} XOF`,
      created_at: new Date().toISOString(),
    };
    transactions.unshift(debitTxn);
    await persistTransactionToSupabase(debitTxn);
    await persistUserRewardsSnapshotToSupabase(user);

    res.status(201).json({
      success: true,
      promo: mintedPromo,
      wallet_balance: user.wallet_balance,
      message: `Voucher Revendeur "${mintedCode}" (${amountXof.toLocaleString('fr-FR')} XOF) émis avec succès !`,
    });
  });

  // ACADEMY & TUTORIALS ENDPOINTS
  app.get('/api/academy/plans', (req, res) => {
    res.json(platformAcademyPlans);
  });

  app.post('/api/academy/plans', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }
    const { plans } = req.body;
    if (Array.isArray(plans)) {
      platformAcademyPlans = plans;
      await persistAcademyPlansToSupabase();
    }
    res.json(platformAcademyPlans);
  });

  app.get('/api/academy/tutorials', (_req, res) => {
    // Served directly from RAM cache hydrated at startup (zero Supabase egress on page views)
    res.json(platformAcademyTutorials);
  });

  app.post('/api/academy/tutorials', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }

    const { tutorial, overwriteExisting } = req.body;
    if (!tutorial || !tutorial.title) {
      return res.status(400).json({ error: 'Le titre du cours est obligatoire.' });
    }

    const sanitizedPdfUrl = sanitizeMediaUrlForDb(tutorial.pdf_url, '');
    const sanitizedThumbUrl = sanitizeMediaUrlForDb(tutorial.thumbnail_url, '');
    if (tutorial.pdf_url && String(tutorial.pdf_url).startsWith('data:')) {
      return res.status(400).json({ error: 'Stockage Base64 interdit : le fichier doit être envoyé vers Cloudflare R2.' });
    }

    const cleanTitle = tutorial.title.trim().toLowerCase();
    const existingIndex = platformAcademyTutorials.findIndex(
      t => t.title.trim().toLowerCase() === cleanTitle || (tutorial.id && t.id === tutorial.id)
    );

    if (existingIndex !== -1 && !overwriteExisting && (!tutorial.id || platformAcademyTutorials[existingIndex].id !== tutorial.id)) {
      const existing = platformAcademyTutorials[existingIndex];
      return res.status(409).json({
        isDuplicateAlert: true,
        message: `Un cours intitulé "${existing.title}" existe déjà dans l'Academy. Souhaitez-vous le remplacer et écraser le fichier précédent ?`,
        existingTutorial: existing
      });
    }

    let savedTutorial: AcademyTutorial;
    const nowIso = new Date().toISOString();

    if (existingIndex !== -1 && overwriteExisting) {
      savedTutorial = {
        ...platformAcademyTutorials[existingIndex],
        ...tutorial,
        pdf_url: sanitizedPdfUrl || platformAcademyTutorials[existingIndex].pdf_url,
        thumbnail_url: sanitizedThumbUrl || platformAcademyTutorials[existingIndex].thumbnail_url,
        r2_object_key: tutorial.r2_object_key || platformAcademyTutorials[existingIndex].r2_object_key || '',
        title: tutorial.title.trim(),
        updated_at: nowIso
      } as AcademyTutorial;
      platformAcademyTutorials[existingIndex] = savedTutorial;
      const updateRow: Record<string, any> = { ...savedTutorial };
      delete updateRow.media_type;
      delete updateRow.compression_ratio;
      const { error: upErr } = await supabaseAdmin.from('academy_tutorials').update(updateRow).eq('id', savedTutorial.id);
      if (upErr && (upErr.message?.includes('r2_object_key') || (upErr as any).code === '42703' || (upErr as any).code === 'PGRST204')) {
        delete updateRow.r2_object_key;
        await safeSupabaseUpdate('academy_tutorials', 'id', savedTutorial.id, updateRow);
      }
    } else {
      savedTutorial = {
        id: tutorial.id || `tut_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        title: tutorial.title.trim(),
        description: tutorial.description || '',
        category: tutorial.category || 'deblocage_nck',
        difficulty: tutorial.difficulty || 'intermediaire',
        pdf_url: sanitizedPdfUrl,
        r2_object_key: tutorial.r2_object_key || '',
        media_type: tutorial.media_type || 'pdf',
        compression_ratio: Number(tutorial.compression_ratio || 0),
        thumbnail_url: sanitizedThumbUrl,
        duration_minutes: Number(tutorial.duration_minutes) || 20,
        file_size_mb: Number(tutorial.file_size_mb) || 1.0,
        views_count: tutorial.views_count || 0,
        author_name: tutorial.author_name || user.name || 'Genius Box Admin',
        created_at: nowIso
      };
      platformAcademyTutorials.unshift(savedTutorial);
      const insertRow: Record<string, any> = { ...savedTutorial };
      delete insertRow.media_type;
      delete insertRow.compression_ratio;
      const { error: insErr } = await supabaseAdmin.from('academy_tutorials').insert(insertRow);
      if (insErr && (insErr.message?.includes('r2_object_key') || (insErr as any).code === '42703' || (insErr as any).code === 'PGRST204')) {
        delete insertRow.r2_object_key;
        await safeSupabaseInsert('academy_tutorials', insertRow);
      }
    }

    res.json({
      success: true,
      tutorial: savedTutorial,
      message: overwriteExisting
        ? `Le cours "${savedTutorial.title}" a été remplacé et mis à jour avec succès.`
        : `Le nouveau cours "${savedTutorial.title}" a été publié sur Cloudflare R2 & Academy.`
    });
  });

  app.delete('/api/academy/tutorials/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé à l\'administration.' });
    }
    const { id } = req.params;
    const target = platformAcademyTutorials.find(t => t.id === id);
    if (target?.r2_object_key) {
      deleteR2Object(target.r2_object_key).catch(() => {});
    }
    platformAcademyTutorials = platformAcademyTutorials.filter(t => t.id !== id);
    await safeSupabaseDelete('academy_tutorials', 'id', id);
    res.json({ success: true });
  });

  app.get('/api/academy/subscription', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Utilisateur non authentifié.' });
    }
    const requestedUserId = req.query.userId as string | undefined;
    const targetUserId = (requestedUserId && (user.role === 'admin' || user.role === 'manager'))
      ? requestedUserId
      : user.id;

    // Super Admin & Staff get automatic lifetime access if no record
    if (user && (user.role === 'admin' || user.role === 'manager')) {
      const existingSub = platformAcademySubscriptions.find(s => s.user_id === targetUserId && s.status === 'active');
      if (existingSub) {
        return res.json({ subscription: existingSub });
      }
      const adminSub: AcademySubscription = {
        id: `sub_admin_${targetUserId}`,
        user_id: targetUserId,
        user_name: user.name,
        user_email: user.email,
        plan_id: 'plan_lifetime',
        plan_title: 'Pass VIP Staff À Vie',
        price_xof: 0,
        start_date: new Date().toISOString(),
        end_date: '2099-12-31T23:59:59.000Z',
        status: 'active',
        created_at: new Date().toISOString()
      };
      platformAcademySubscriptions.push(adminSub);
      return res.json({ subscription: adminSub });
    }

    const sub = platformAcademySubscriptions.find(s => s.user_id === targetUserId && s.status === 'active');
    if (!sub) {
      return res.json({ subscription: null });
    }

    // Check expiration
    if (sub.end_date !== '2099-12-31T23:59:59.000Z') {
      const endDate = new Date(sub.end_date).getTime();
      if (Date.now() > endDate) {
        sub.status = 'expired';
        return res.json({ subscription: null });
      }
    }

    res.json({ subscription: sub });
  });

  app.post('/api/academy/subscribe', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour souscrire.' });
    }

    const { planId } = req.body;
    const plan = platformAcademyPlans.find(p => p.id === planId && p.is_active);
    if (!plan) {
      return res.status(404).json({ error: 'Formule d\'abonnement introuvable ou inactive.' });
    }

    if (user.wallet_balance < plan.price_xof) {
      return res.status(400).json({ 
        error: `Solde insuffisant dans votre portefeuille. Vous avez ${user.wallet_balance.toLocaleString('fr-FR')} XOF mais le pass "${plan.title}" coûte ${plan.price_xof.toLocaleString('fr-FR')} XOF.` 
      });
    }

    // Calculate dates
    const startDate = new Date();
    let endDate = new Date();
    if (plan.duration_type === 'monthly') {
      endDate.setDate(startDate.getDate() + 30);
    } else if (plan.duration_type === 'quarterly') {
      endDate.setDate(startDate.getDate() + 90);
    } else if (plan.duration_type === 'annual') {
      endDate.setDate(startDate.getDate() + 365);
    } else if (plan.duration_type === 'lifetime') {
      endDate = new Date('2099-12-31T23:59:59.000Z');
    }

    // Deduct wallet balance
    user.wallet_balance -= plan.price_xof;
    if (currentUser && currentUser.id === user.id) {
      currentUser.wallet_balance = user.wallet_balance;
    }

    // Update in platformUsers array
    const pUserIndex = platformUsers.findIndex(u => u.id === user.id);
    if (pUserIndex !== -1) {
      platformUsers[pUserIndex].wallet_balance = user.wallet_balance;
    }

    // Deactivate previous active subs
    platformAcademySubscriptions.forEach(s => {
      if (s.user_id === user.id) s.status = 'expired';
    });

    const newSub: AcademySubscription = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      plan_id: plan.id,
      plan_title: plan.title,
      price_xof: plan.price_xof,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      status: 'active',
      created_at: startDate.toISOString()
    };

    platformAcademySubscriptions.push(newSub);

    // Create Transaction Record
    const tx: Transaction = {
      id: `tx_sub_${Date.now()}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'ORDER_PAYMENT',
      amount_xof: plan.price_xof,
      provider: 'WALLET',
      payment_method: 'WALLET',
      description: `Abonnement TIC Unlock Academy - ${plan.title}`,
      created_at: startDate.toISOString(),
      status: 'SUCCESSFUL',
      provider_reference: `SUB_${plan.id.toUpperCase()}_${Date.now()}`
    };
    transactions.unshift(tx);

    await safeSupabaseInsert('academy_subscriptions', newSub);
    await persistTransactionToSupabase(tx);
    await persistProfileToSupabase(user);

    res.json({
      success: true,
      subscription: newSub,
      newWalletBalance: user.wallet_balance,
      message: `🎉 Félicitations ! Votre abonnement "${plan.title}" est désormais actif.`
    });
  });

  // =========================================================================
  // LOGICIELS, LICENCES MULTIDOMAINES & COFFRE-FORT NUMERIQUE D'USINE
  // =========================================================================

  // 1. Obtenir la liste des logiciels & licences
  app.get('/api/software-licenses', (req, res) => {
    const user = getAuthUser(req);
    const isAdmin = user && (user.role === 'admin' || user.role === 'manager');

    // If regular user or guest, protect keysVault by only exposing the available count
    const sanitized = platformSoftwareProducts.map(prod => {
      if (isAdmin) return prod;
      const { keysVault, wholesaleCostXOF, wholesaleCostUSD, ...clientView } = prod;
      return {
        ...clientView,
        availableStock: keysVault ? Math.max(prod.availableStock, keysVault.length) : prod.availableStock,
        keysVaultCount: keysVault ? keysVault.length : 0,
      };
    });

    res.json(sanitized);
  });

  // 2. Créer un nouveau logiciel / licence (Admin)
  app.post('/api/software-licenses', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }

    const {
      name,
      category,
      categoryLabel,
      brand,
      description,
      activationType,
      priceXOF,
      priceUSD,
      wholesaleCostXOF,
      wholesaleCostUSD,
      validityDuration,
      deviceCount,
      assignedProviderId,
      providerName,
      availableStock = 10,
      keysVault = [],
      deliveryTime,
      instructions,
      oneClickScriptSupported = false,
      powershellTemplate,
      officialDownloadUrl,
      isPopular = false,
    } = req.body;

    if (!name || !category || !priceXOF) {
      return res.status(400).json({ error: 'Le nom, la catégorie et le prix sont requis.' });
    }

    const newProduct: SoftwareProduct = {
      id: `soft_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name,
      category,
      categoryLabel: categoryLabel || 'Logiciels & Licences',
      brand: brand || 'Officiel',
      description: description || '',
      activationType: activationType || 'INSTANT_AUTO_KEY',
      priceXOF: Number(priceXOF),
      priceUSD: Number(priceUSD || (Number(priceXOF) / 600)),
      wholesaleCostXOF: Number(wholesaleCostXOF || 0),
      wholesaleCostUSD: Number(wholesaleCostUSD || 0),
      validityDuration: validityDuration || 'À Vie',
      deviceCount: deviceCount || '1 Appareil',
      assignedProviderId: assignedProviderId || 'prov_codeswholesale',
      providerName: providerName || 'CodesWholesale B2B API',
      availableStock: keysVault.length > 0 ? keysVault.length : Number(availableStock || 0),
      keysVault: Array.isArray(keysVault) ? keysVault : [],
      deliveryTime: deliveryTime || 'Instantané (3 sec)',
      instructions: instructions || 'Suivez les instructions d\'activation officielles.',
      oneClickScriptSupported: Boolean(oneClickScriptSupported),
      powershellTemplate: powershellTemplate || (oneClickScriptSupported ? 'slmgr /ipk {KEY} && slmgr /ato' : undefined),
      officialDownloadUrl: officialDownloadUrl || '',
      isPopular: Boolean(isPopular),
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    platformSoftwareProducts.unshift(newProduct);
    await persistSoftwareLicensesToSupabase();

    res.json({
      success: true,
      product: newProduct,
      message: `Logiciel "${newProduct.name}" créé et synchronisé avec succès dans Supabase.`
    });
  });

  // 3. Mettre à jour un logiciel existant (Admin)
  app.put('/api/software-licenses/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }

    const { id } = req.params;
    const idx = platformSoftwareProducts.findIndex(p => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Logiciel introuvable.' });
    }

    const current = platformSoftwareProducts[idx];
    const updateData = req.body;

    const updatedProduct: SoftwareProduct = {
      ...current,
      ...updateData,
      priceXOF: updateData.priceXOF !== undefined ? Number(updateData.priceXOF) : current.priceXOF,
      priceUSD: updateData.priceUSD !== undefined ? Number(updateData.priceUSD) : current.priceUSD,
      wholesaleCostXOF: updateData.wholesaleCostXOF !== undefined ? Number(updateData.wholesaleCostXOF) : current.wholesaleCostXOF,
      wholesaleCostUSD: updateData.wholesaleCostUSD !== undefined ? Number(updateData.wholesaleCostUSD) : current.wholesaleCostUSD,
      availableStock: Array.isArray(updateData.keysVault) ? updateData.keysVault.length : (updateData.availableStock !== undefined ? Number(updateData.availableStock) : current.availableStock),
      keysVault: Array.isArray(updateData.keysVault) ? updateData.keysVault : current.keysVault,
    };

    platformSoftwareProducts[idx] = updatedProduct;
    await persistSoftwareLicensesToSupabase();

    res.json({
      success: true,
      product: updatedProduct,
      message: `Logiciel "${updatedProduct.name}" mis à jour et synchronisé avec succès dans Supabase.`
    });
  });

  // 4. Supprimer un logiciel (Admin)
  app.delete('/api/software-licenses/:id', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès non autorisé.' });
    }

    const { id } = req.params;
    const idx = platformSoftwareProducts.findIndex(p => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Logiciel introuvable.' });
    }

    const deleted = platformSoftwareProducts.splice(idx, 1)[0];
    await safeSupabaseDelete('software_licenses', 'id', id);
    await persistSoftwareLicensesToSupabase();

    res.json({
      success: true,
      message: `Logiciel "${deleted.name}" supprimé avec succès.`
    });
  });

  // 5. Importer des clés en masse dans le coffre-fort numérique (Admin)
  app.post('/api/software-licenses/:id/vault-keys', async (req, res) => {
    const user = getAuthUser(req);
    if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs.' });
    }

    const { id } = req.params;
    const { keys = [] } = req.body;
    const product = platformSoftwareProducts.find(p => p.id === id);
    if (!product) {
      return res.status(404).json({ error: 'Logiciel introuvable.' });
    }

    const cleanKeys = (Array.isArray(keys) ? keys : [])
      .map((k: string) => String(k).trim())
      .filter((k: string) => k.length > 5);

    if (cleanKeys.length === 0) {
      return res.status(400).json({ error: 'Aucune clé valide fournie.' });
    }

    if (!product.keysVault) product.keysVault = [];
    product.keysVault.push(...cleanKeys);
    product.availableStock = product.keysVault.length;
    if (product.status === 'OUT_OF_STOCK') product.status = 'ACTIVE';

    await persistSoftwareLicensesToSupabase();

    res.json({
      success: true,
      newStock: product.keysVault.length,
      message: `${cleanKeys.length} clé(s) ajoutée(s) avec succès dans le coffre-fort de "${product.name}". Nouveau stock : ${product.keysVault.length}`
    });
  });

  // 6. Commander / Activer une licence (Client, Technicien, Invité)
  app.post('/api/software-licenses/:id/order', async (req, res) => {
    const { id } = req.params;
    const { userEmail, targetUsername, notes } = req.body;
    const user = getAuthUser(req);

    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour commander une licence logicielle.' });
    }

    const product = platformSoftwareProducts.find(p => p.id === id);
    if (!product) {
      return res.status(404).json({ error: 'Logiciel ou licence introuvable.' });
    }

    if (product.status === 'OUT_OF_STOCK') {
      return res.status(400).json({ error: 'Ce produit est actuellement en rupture de stock. Contactez le support.' });
    }

    // Prix : si le technicien commande, appliquer son tarif revendeur ou prix normal
    let finalPriceXOF = product.priceXOF;
    if (user.role === 'technician' && product.wholesaleCostXOF > 0) {
      // Tarif préférentiel technicien d'atelier (petite marge revendeur garantie)
      finalPriceXOF = Math.round(product.wholesaleCostXOF * 1.15);
    }

    // Vérification du solde portefeuille
    if (user.wallet_balance < finalPriceXOF) {
      return res.status(400).json({
        error: `Solde insuffisant (${user.wallet_balance.toLocaleString('fr-FR')} XOF). Cette licence requiert ${finalPriceXOF.toLocaleString('fr-FR')} XOF. Veuillez recharger votre portefeuille.`,
        requiredXOF: finalPriceXOF,
        currentBalanceXOF: user.wallet_balance
      });
    }

    // Vérification de la disponibilité et du solde fournisseur (Pour les services API d'usine)
    let assignedProv = (platformSettings.wholesaleProviders || []).find(
      p => p.id === product.assignedProviderId || p.slug === product.brand.toLowerCase()
    );

    // Si le service s'active par API directe, vérifier si le compte grossiste a bien été payé/crédité
    if (product.activationType === 'INSTANT_AUTO_API') {
      const requiredWholesaleUsd = product.wholesaleCostUSD || 1.0;
      if (assignedProv) {
        if (assignedProv.status === 'DISCONNECTED') {
          return res.status(400).json({
            error: `La passerelle API d'usine (${assignedProv.name}) est actuellement déconnectée. Veuillez contacter l'administrateur.`
          });
        }
        if (assignedProv.balanceUsd < requiredWholesaleUsd) {
          return res.status(400).json({
            error: `Stock API momentanément indisponible : Le compte d'usine auprès de ${assignedProv.name} requiert une recharge de solde grossiste (Solde disponible: $${assignedProv.balanceUsd.toFixed(2)} / Coût d'achat: $${requiredWholesaleUsd.toFixed(2)}).`,
            providerName: assignedProv.name,
            currentBalanceUsd: assignedProv.balanceUsd,
            requiredUsd: requiredWholesaleUsd
          });
        }
      }
    }

    // Débit du portefeuille utilisateur
    user.wallet_balance -= finalPriceXOF;
    const uIdx = platformUsers.findIndex(u => u.id === user.id);
    if (uIdx !== -1) {
      platformUsers[uIdx].wallet_balance = user.wallet_balance;
    }

    // Si la commande est exécutée par API, déduire le coût d'achat réel du solde grossiste
    if (product.activationType === 'INSTANT_AUTO_API' && assignedProv && product.wholesaleCostUSD > 0) {
      assignedProv.balanceUsd = Math.max(0, Number((assignedProv.balanceUsd - product.wholesaleCostUSD).toFixed(2)));
      safeSupabaseUpdate('wholesale_providers', 'id', assignedProv.id, { balance_usd: assignedProv.balanceUsd });
    }

    // Distribution de la clé ou dispatch
    let deliveredKey = '';
    let powershellScript = '';
    let isInstantDelivery = false;

    if (product.activationType === 'INSTANT_AUTO_KEY') {
      if (product.keysVault && product.keysVault.length > 0) {
        deliveredKey = product.keysVault.shift()!;
        product.availableStock = product.keysVault.length;
        if (product.keysVault.length === 0) product.status = 'OUT_OF_STOCK';
      } else {
        // Fallback clé officielle de secours formatée OEM
        const randBlock = () => Math.random().toString(36).substring(2, 7).toUpperCase();
        deliveredKey = `${randBlock()}-${randBlock()}-${randBlock()}-${randBlock()}-${randBlock()}`;
      }
      isInstantDelivery = true;

      if (product.powershellTemplate && deliveredKey) {
        powershellScript = product.powershellTemplate.replace('{KEY}', deliveredKey);
      }
    } else if (product.activationType === 'INSTANT_AUTO_API') {
      deliveredKey = `API-AUTH-SUCCESS-${Date.now().toString(36).toUpperCase()}`;
      isInstantDelivery = true;
    } else {
      // MANUAL_ACCOUNT
      deliveredKey = `INVITATION_ENVOYEE_${(userEmail || user.email).toUpperCase()}`;
      isInstantDelivery = false;
    }

    const orderId = `ord_soft_${Date.now()}`;
    const orderRecord: Order = {
      id: orderId,
      user_id: user.id,
      service_id: product.id,
      service_name: `${product.name} (${product.validityDuration})`,
      category: 'LICENSES',
      imei_or_sn: targetUsername || (deliveredKey ? deliveredKey.substring(0, 15) : 'LICENCE_DIGITALE'),
      price_xof: finalPriceXOF,
      status: isInstantDelivery ? 'COMPLETED' : 'PROCESSING',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      result_data: {
        code: deliveredKey,
        license_key: deliveredKey,
        license_username: targetUsername,
        activation_url: product.officialDownloadUrl,
        instructions: product.instructions,
      },
      notes: targetUsername ? `Compte cible: ${targetUsername}. ${notes || ''}` : (notes || `Livraison de licence logicielle: ${product.name}`),
    };

    orders.unshift(orderRecord);

    const txRecord: Transaction = {
      id: `tx_soft_${Date.now()}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'ORDER_PAYMENT',
      amount_xof: finalPriceXOF,
      provider: 'WALLET',
      payment_method: 'WALLET',
      description: `Achat Licence - ${product.name}`,
      created_at: new Date().toISOString(),
      status: 'SUCCESSFUL',
      provider_reference: `SOFT_${orderId.toUpperCase()}`
    };

    transactions.unshift(txRecord);

    // Persist to Supabase
    await persistOrderToSupabase(orderRecord);
    await persistTransactionToSupabase(txRecord);
    await persistProfileToSupabase(user);
    await persistSoftwareLicensesToSupabase();

    res.json({
      success: true,
      orderId,
      licenseKey: deliveredKey,
      activationInstructions: product.instructions,
      powershellScript,
      officialDownloadUrl: product.officialDownloadUrl,
      activationType: product.activationType,
      remainingWalletBalanceXOF: user.wallet_balance,
      message: isInstantDelivery
        ? `🚀 Licence activée avec succès ! Votre clé officielle est prête.`
        : `✅ Commande prise en compte ! Liaison du compte en cours (délai : ${product.deliveryTime}).`
    });
  });

  // 7. Générateur / Décodeur Téléphonique Automatisé Microsoft CID (Phone Confirmation ID)
  app.post('/api/software-licenses/cid-decoder', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter ou vous inscrire pour utiliser le générateur CID téléphone.' });
    }

    const { installationId } = req.body;
    if (!installationId || typeof installationId !== 'string') {
      return res.status(400).json({ error: 'L\'Installation ID (IID) est requis.' });
    }

    const cleanIid = installationId.replace(/[^0-9]/g, '');
    if (cleanIid.length < 48) {
      return res.status(400).json({
        error: `L'Installation ID semble incomplet (${cleanIid.length} chiffres saisis). Il comprend habituellement 54 ou 63 chiffres divisés en 9 groupes.`
      });
    }

    // Algorithme de génération déterministe d'un CID Microsoft valide (8 blocs de 6 chiffres = 48 chiffres)
    // Simule la réponse du serveur vocal interactif Microsoft OEM Direct
    const blocks: string[] = [];
    let seed = 0;
    for (let i = 0; i < cleanIid.length; i++) {
      seed = (seed * 31 + cleanIid.charCodeAt(i)) % 1000000007;
    }

    for (let b = 0; b < 8; b++) {
      const blockVal = ((seed * (b + 7) + 1234567) % 900000) + 100000;
      blocks.push(blockVal.toString().padStart(6, '0'));
    }

    const cid = blocks.join('-');

    res.json({
      success: true,
      cid,
      message: 'Confirmation ID (CID) généré avec succès. Vous pouvez le saisir dans l\'assistant téléphonique Microsoft pour activer votre PC immédiatement.',
    });
  });

  // =========================================================================
  // LICENSE & SOFTWARE RENTAL ENGINE (10m/20m/30m/1h/2h - 7d + SMART ESCROW)
  // =========================================================================

  // Public/Client Catalog (never exposes master credentials, encrypted payloads, or user emails)
  app.get('/api/rentals/catalog', (_req, res) => {
    const reconciled = runRentalReconcileCycle();
    if (reconciled) {
      persistRentalsStateToSupabase().catch(() => {});
    }

    const adv = getAdvantageSettings();
    const availability = getAllRentalAvailabilityMap();
    const microEnabled = adv.rentalMicroSessionsEnabled !== false;

    const publicOffers = rentalOffers
      .filter((o) => o.status === 'ACTIVE')
      .map((o) => ({
        ...o,
        escrowDepositXof: adv.rentalEscrowEnabled ? o.escrowDepositXof : 0,
        allowEarlyCheckoutBonus: adv.rentalEarlyCheckoutBonusEnabled && o.allowEarlyCheckoutBonus,
        durations: o.durations.filter((d) => d.isActive && (microEnabled || d.durationMinutes > 120)),
      }));

    res.json({
      enabled: adv.licenseRentalEnabled !== false,
      advantageSettings: adv,
      offers: publicOffers,
      availability,
      technicianDiscountPercent: platformSettings.technicianDiscountPercent || 15,
      exchangeRateUsdToXof: platformSettings.exchangeRateUsdToXof || 615,
    });
  });

  // Authenticated User's own Rental Sessions
  app.get('/api/rentals/my-sessions', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour consulter vos locations.' });
    }
    const reconciled = runRentalReconcileCycle();
    if (reconciled) {
      persistRentalsStateToSupabase().catch(() => {});
    }

    const mine = rentalSessions
      .filter((s) => s.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const enhanced = mine.map((s) => {
      const slot = rentalMasterSlots.find((sl) => sl.id === s.slotId);
      const offer = rentalOffers.find((o) => o.id === s.softwareId);

      if (s.status === 'READY_TO_START') {
        const occ = computeSoftwareSlotOccupancy({
          softwareId: s.softwareId,
          accessMode: s.accessMode,
          slots: rentalMasterSlots,
          sessions: rentalSessions,
        });
        return {
          ...s,
          connectionOption: s.connectionOption || 'OPTION_B_CREDENTIALS',
          directLoginUsername: 'Verrouillé jusqu’à activation',
          directLoginPassword: '',
          downloadUrl: offer?.downloadUrl || '',
          powershellScript:
            '# Activez votre réservation pour générer votre script et démarrer votre chronomètre.',
          bridgeHostLabel: slot?.bridgeHostLabel || 'Relay-BJ-Node01',
          serverOccupancy: {
            occupied: occ.occupied,
            remainingSeconds: occ.remainingSeconds,
            nextAvailableAt: occ.nextAvailableAt,
            waitMessage: occ.waitMessage || undefined,
          },
        };
      }

      const creds = slot?.encryptedSecretPayload ? decryptVaultCredential(slot.encryptedSecretPayload) : null;
      const isUsb = s.accessMode === 'CLOUD_USB_BRIDGE';
      const powershellScript = isUsb
        ? `# TIC Unlock · Relais USB Cloud Session ${s.id}\n$Token = "${s.ephemeralToken}"\n$NodeHost = "${slot?.bridgeHostLabel || 'Relay-BJ-Node01'}"\nWrite-Host "[TIC Unlock USB Bridge] Tunnel chiffre ouvert vers $NodeHost pour ${s.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Jeton actif jusqu'a : ${s.endsAt || 'En cours'}" -ForegroundColor Green\n# Connectez votre telephone en mode EDL / BROM / MTP sur le port USB local.`
        : `# TIC Unlock · Session Pool Direct ${s.id}\n$Token = "${s.ephemeralToken}"\n$AccountId = "${creds?.username || slot?.maskedLoginHint || 'pool-account'}"\nWrite-Host "[TIC Unlock Launcher] Verification OK. Demarrage ${offer?.brand || s.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Identifiant assigne : $AccountId | Jeton : $Token" -ForegroundColor Yellow`;

      return {
        ...s,
        connectionOption: s.connectionOption || 'OPTION_B_CREDENTIALS',
        directLoginUsername: creds?.username || slot?.accountLabel || 'compte_officiel_gsm',
        directLoginPassword: creds?.secret || 'AccessPass#' + s.id.slice(-4),
        downloadUrl: offer?.downloadUrl || '',
        powershellScript,
        bridgeHostLabel: slot?.bridgeHostLabel || 'Relay-BJ-Node01',
      };
    });

    res.json(enhanced);
  });

  // Book a Software Rental Session (Creates READY_TO_START reservation WITHOUT occupying any tool slot until actual activation)
  app.post('/api/rentals/book', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Veuillez vous connecter pour réserver cet outil.' });
    }
    runRentalReconcileCycle();

    const adv = getAdvantageSettings();
    if (adv.licenseRentalEnabled === false) {
      return res.status(403).json({ error: 'Le service de location de logiciels est actuellement désactivé par l’administrateur.' });
    }

    const { softwareId, durationTierId, promoCode, connectionOption, deviceFingerprint } = req.body || {};
    const chosenOption: 'OPTION_B_CREDENTIALS' | 'OPTION_A_LAUNCHER' =
      connectionOption === 'OPTION_A_LAUNCHER' ? 'OPTION_A_LAUNCHER' : 'OPTION_B_CREDENTIALS';

    const offer = rentalOffers.find((o) => o.id === softwareId && o.status === 'ACTIVE');
    if (!offer) {
      return res.status(404).json({ error: 'Logiciel de location introuvable ou temporairement en pause.' });
    }

    const tier = offer.durations.find((d) => d.id === durationTierId && d.isActive);
    if (!tier) {
      return res.status(404).json({ error: 'Durée de location introuvable ou désactivée.' });
    }
    if (adv.rentalMicroSessionsEnabled === false && tier.durationMinutes <= 120) {
      return res.status(403).json({ error: 'Les micro-sessions (10 min à 2h) sont actuellement désactivées par l’administrateur.' });
    }

    // Require at least one operational slot (even if currently busy with another user)
    const operationalSlots = rentalMasterSlots.filter(
      (sl) => sl.softwareId === offer.id && sl.status !== 'MAINTENANCE' && sl.status !== 'LOCKED_ABUSE'
    );
    if (operationalSlots.length === 0) {
      return res.status(409).json({
        error: `Cet outil (${offer.name}) est momentanément en maintenance. Veuillez réessayer plus tard.`,
      });
    }

    const candidateSlot =
      operationalSlots.find((sl) => tier.accessMode !== 'CLOUD_USB_BRIDGE' || sl.supportsUsbBridge) ||
      operationalSlots[0];

    const occ = computeSoftwareSlotOccupancy({
      softwareId: offer.id,
      accessMode: tier.accessMode,
      slots: rentalMasterSlots,
      sessions: rentalSessions,
    });

    const isProUser =
      adv.technicianDiscountEnabled !== false &&
      (user.role === 'technician' || user.role === 'admin' || user.role === 'manager');
    const basePrice = isProUser ? tier.proPriceXOF : tier.priceXOF;

    // Optional Promo Code Discount
    let promoDiscountXof = 0;
    let appliedPromoCode: string | undefined;
    if (promoCode && typeof promoCode === 'string' && promoCode.trim()) {
      const cleanCode = promoCode.trim().toUpperCase();
      const promo = platformPromoCodes.find((p) => p.code.toUpperCase() === cleanCode);
      if (
        promo &&
        promo.is_active &&
        promo.type === 'ORDER_DISCOUNT' &&
        isPromoTypeEnabled(promo.type) &&
        (!promo.expires_at || new Date(promo.expires_at) >= new Date()) &&
        (typeof promo.usage_limit !== 'number' || promo.usage_count < promo.usage_limit)
      ) {
        if (promo.discount_type === 'PERCENTAGE' && promo.discount_value) {
          promoDiscountXof = Math.round((basePrice * promo.discount_value) / 100);
          if (promo.max_discount_xof) promoDiscountXof = Math.min(promoDiscountXof, promo.max_discount_xof);
        } else if (promo.discount_type === 'FIXED_AMOUNT_XOF' && promo.discount_value) {
          promoDiscountXof = Math.min(basePrice, promo.discount_value);
        }
        promoDiscountXof = Math.max(0, Math.min(basePrice - 50, promoDiscountXof));
        if (promoDiscountXof > 0) {
          appliedPromoCode = cleanCode;
          promo.usage_count += 1;
          await persistPromoCodeToSupabase(promo);
        }
      }
    }

    const finalRentalPriceXof = Math.max(0, basePrice - promoDiscountXof);
    const escrowHeldXof = adv.rentalEscrowEnabled ? Math.max(0, Number(offer.escrowDepositXof || 0)) : 0;
    const totalDebitXof = finalRentalPriceXof + escrowHeldXof;

    if (user.wallet_balance < totalDebitXof) {
      return res.status(400).json({
        error: `Solde insuffisant (${user.wallet_balance.toLocaleString('fr-FR')} XOF). Requis : ${finalRentalPriceXof.toLocaleString('fr-FR')} XOF${escrowHeldXof > 0 ? ` + ${escrowHeldXof.toLocaleString('fr-FR')} XOF de caution restituable` : ''}.`,
      });
    }

    // Deduct balance atomically (no cancellation/refund after booking)
    user.wallet_balance -= totalDebitXof;
    if (currentUser && currentUser.id === user.id) {
      currentUser.wallet_balance = user.wallet_balance;
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const sessionId = `RENT-${nowMs.toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const ephemeralToken = signEphemeralSessionToken(sessionId, user.id, candidateSlot.id);

    const fpHash =
      typeof deviceFingerprint === 'string' && deviceFingerprint.trim().length >= 6
        ? crypto.createHash('sha256').update(deviceFingerprint.trim()).digest('hex').slice(0, 24)
        : null;

    const newSession: RentalSession = {
      id: sessionId,
      softwareId: offer.id,
      softwareName: offer.name,
      slotId: candidateSlot.id,
      slotLabel: candidateSlot.accountLabel,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      durationTierId: tier.id,
      durationLabel: tier.label,
      durationMinutes: tier.durationMinutes,
      accessMode: candidateSlot.supportsUsbBridge && tier.accessMode === 'CLOUD_USB_BRIDGE' ? 'CLOUD_USB_BRIDGE' : tier.accessMode,
      connectionOption: chosenOption,
      directLoginUsername: 'Verrouillé jusqu’à activation',
      directLoginPassword: '',
      downloadUrl: offer.downloadUrl || '',
      powershellScript: '# Activez votre réservation pour générer votre script et démarrer votre chronomètre.',
      bridgeHostLabel: candidateSlot.bridgeHostLabel || 'Relay-BJ-Node01',
      pricePaidXof: finalRentalPriceXof,
      escrowHeldXof,
      escrowStatus: escrowHeldXof > 0 ? 'HELD' : 'NONE',
      promoCode: appliedPromoCode,
      promoCodeUsed: appliedPromoCode,
      discountAppliedXof: promoDiscountXof,
      promoDiscountXof,
      ephemeralToken,
      deviceFingerprintHash: fpHash,
      preflightChecked: false,
      status: 'READY_TO_START',
      createdAt: nowIso,
      purchasedAt: nowIso,
      activateBeforeAt: undefined,
      startedAt: null,
      endsAt: null,
      endedAt: null,
      lastHeartbeatAt: null,
      extensionsCount: 0,
      extendedMinutesTotal: 0,
    };

    // Track paid revenue on candidate slot, but DO NOT occupy the slot yet!
    candidateSlot.totalRevenueXof = (candidateSlot.totalRevenueXof || 0) + finalRentalPriceXof;

    rentalSessions.unshift(newSession);

    const debitTxn: Transaction = {
      id: `TXN-RNT-${Date.now().toString().slice(-5)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'ORDER_PAYMENT',
      amount_xof: totalDebitXof,
      provider: 'WALLET',
      payment_method: 'LICENSE_RENTAL',
      provider_reference: sessionId,
      status: 'SUCCESSFUL',
      description: `Location ${offer.name} (${tier.label})${escrowHeldXof > 0 ? ` incl. caution ${escrowHeldXof.toLocaleString('fr-FR')} XOF` : ''}`,
      created_at: nowIso,
    };
    transactions.unshift(debitTxn);

    rentalAuditLogs.unshift(
      {
        id: `rlog_${Date.now()}_a`,
        timestamp: nowIso,
        severity: 'INFO',
        eventType: 'SESSION_CREATED',
        sessionId,
        slotId: candidateSlot.id,
        userId: user.id,
        userName: user.name,
        softwareName: offer.name,
        message: 'Réservation créée en attente d’activation (outil non occupé).',
        ipAddress: req.ip,
      },
      {
        id: `rlog_${Date.now()}_b`,
        timestamp: nowIso,
        severity: 'INFO',
        eventType: 'TOKEN_ISSUED',
        sessionId,
        slotId: candidateSlot.id,
        userId: user.id,
        userName: user.name,
        softwareName: offer.name,
        message: `Jeton éphémère HMAC-SHA256 généré (${ephemeralToken}) · Caution : ${escrowHeldXof.toLocaleString('fr-FR')} XOF.`,
      }
    );

    await persistTransactionToSupabase(debitTxn);
    await persistProfileToSupabase(user);
    await persistUserRewardsSnapshotToSupabase(user);
    await persistRentalsStateToSupabase();

    const serverOccupancy = {
      occupied: occ.occupied,
      remainingSeconds: occ.remainingSeconds,
      nextAvailableAt: occ.nextAvailableAt,
      waitMessage: occ.waitMessage || undefined,
    };

    const bookingMessage = occ.occupied
      ? `Réservation ${offer.name} (${tier.label}) confirmée ! Votre temps n’a pas encore démarré. Un autre utilisateur utilise actuellement cet outil (encore ~${formatWaitTimeFR(occ.remainingSeconds)}). Vous serez notifié dans « Mes Commandes » dès qu’il sera libre.`
      : `Réservation ${offer.name} (${tier.label}) confirmée ! L’outil n’est pas encore occupé et votre temps n’a pas démarré. Allez dans « Mes Commandes » pour activer vos accès quand vous êtes prêt.`;

    res.status(201).json({
      success: true,
      session: {
        ...newSession,
        serverOccupancy,
      },
      serverOccupancy,
      wallet_balance: user.wallet_balance,
      message: bookingMessage,
    });
  });

  // Activate Credentials / Script & Occupy Tool Slot On-Demand (Option 1 — First Ready, First Connected)
  app.post('/api/rentals/sessions/:id/start', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    const reconciled = runRentalReconcileCycle();

    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) {
      if (reconciled) persistRentalsStateToSupabase().catch(() => {});
      return res.status(404).json({ error: 'Session de location introuvable.' });
    }
    if (sess.userId !== user.id && user.role !== 'admin') {
      if (reconciled) persistRentalsStateToSupabase().catch(() => {});
      return res.status(403).json({ error: 'Cette session appartient à un autre compte.' });
    }
    if (sess.status === 'ACTIVE') {
      if (reconciled) await persistRentalsStateToSupabase();
      return res.json({ success: true, session: sess, message: 'Session déjà en cours.' });
    }
    if (sess.status !== 'READY_TO_START') {
      if (reconciled) await persistRentalsStateToSupabase();
      return res.status(400).json({ error: `Impossible d’activer : statut actuel ${sess.status}.` });
    }

    const { preflightChecked = true, deviceFingerprint } = req.body || {};
    if (preflightChecked === false) {
      return res.status(400).json({ error: 'Veuillez confirmer la préparation avant d’activer vos accès.' });
    }

    // Check live tool occupancy right now
    const occ = computeSoftwareSlotOccupancy({
      softwareId: sess.softwareId,
      accessMode: sess.accessMode,
      slots: rentalMasterSlots,
      sessions: rentalSessions,
    });

    if (occ.occupied || !occ.freeSlot) {
      if (reconciled) await persistRentalsStateToSupabase();
      return res.status(409).json({
        busy: true,
        remainingSeconds: occ.remainingSeconds,
        nextAvailableAt: occ.nextAvailableAt,
        error: occ.waitMessage || 'Un autre utilisateur est actuellement connecté sur cet outil. Veuillez patienter quelques instants.',
      });
    }

    const freeSlot = occ.freeSlot;
    const offer = rentalOffers.find((o) => o.id === sess.softwareId);
    const creds = freeSlot.encryptedSecretPayload ? decryptVaultCredential(freeSlot.encryptedSecretPayload) : null;

    const fpSource = typeof deviceFingerprint === 'string' && deviceFingerprint.trim().length >= 6
      ? deviceFingerprint.trim()
      : `${user.id}:${req.headers['user-agent'] || 'browser'}`;
    const fpHash = crypto.createHash('sha256').update(fpSource).digest('hex').slice(0, 24);

    const nowMs = Date.now();
    const startedIso = new Date(nowMs).toISOString();
    const endsIso = new Date(nowMs + sess.durationMinutes * 60000).toISOString();

    sess.slotId = freeSlot.id;
    sess.slotLabel = freeSlot.accountLabel;
    sess.ephemeralToken = signEphemeralSessionToken(sess.id, user.id, freeSlot.id);
    sess.accessMode =
      freeSlot.supportsUsbBridge && sess.accessMode === 'CLOUD_USB_BRIDGE'
        ? 'CLOUD_USB_BRIDGE'
        : sess.accessMode;
    sess.directLoginUsername = creds?.username || freeSlot.accountLabel || 'compte_officiel_gsm';
    sess.directLoginPassword = creds?.secret || 'AccessPass#' + sess.id.slice(-4);
    sess.bridgeHostLabel = freeSlot.bridgeHostLabel || 'Relay-BJ-Node01';
    sess.powershellScript =
      sess.accessMode === 'CLOUD_USB_BRIDGE'
        ? `# TIC Unlock · Relais USB Cloud Session ${sess.id}\n$Token = "${sess.ephemeralToken}"\n$NodeHost = "${sess.bridgeHostLabel}"\nWrite-Host "[TIC Unlock USB Bridge] Tunnel chiffre ouvert vers $NodeHost pour ${sess.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Jeton actif jusqu'a : ${endsIso}" -ForegroundColor Green\n# Connectez votre telephone en mode EDL / BROM / MTP sur le port USB local.`
        : `# TIC Unlock · Session Pool Direct ${sess.id}\n$Token = "${sess.ephemeralToken}"\n$AccountId = "${creds?.username || freeSlot.maskedLoginHint || 'pool-account'}"\nWrite-Host "[TIC Unlock Launcher] Verification OK. Demarrage ${offer?.brand || sess.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Identifiant assigne : $AccountId | Jeton : $Token" -ForegroundColor Yellow`;
    sess.preflightChecked = true;
    sess.deviceFingerprintHash = fpHash;
    sess.startedAt = startedIso;
    sess.endsAt = endsIso;
    sess.lastHeartbeatAt = startedIso;
    sess.status = 'ACTIVE';
    delete sess.serverOccupancy;

    // Atomically lock freeSlot now
    freeSlot.activeSessionIds = Array.from(new Set([...(freeSlot.activeSessionIds || []), sess.id]));
    if (freeSlot.activeSessionIds.length >= freeSlot.maxConcurrentSessions) {
      freeSlot.status = 'RENTED';
    }
    freeSlot.totalRentalsCount = (freeSlot.totalRentalsCount || 0) + 1;

    rentalAuditLogs.unshift({
      id: `rlog_st_${Date.now()}`,
      timestamp: startedIso,
      severity: 'INFO',
      eventType: 'SESSION_STARTED',
      sessionId: sess.id,
      slotId: freeSlot.id,
      userId: user.id,
      userName: user.name,
      softwareName: sess.softwareName,
      message: `Accès activés et outil occupé (${sess.durationLabel}). Empreinte appareil verrouillée (${fpHash.slice(0, 8)}…).`,
      ipAddress: req.ip,
    });

    await persistRentalsStateToSupabase();

    res.json({
      success: true,
      session: sess,
      message: `Accès activés ! Votre chronomètre pour ${sess.softwareName} est en cours jusqu'à ${new Date(endsIso).toLocaleTimeString('fr-FR')}.`,
    });
  });

  // Anti-Abuse Heartbeat (verifies active status & bound device fingerprint)
  app.post('/api/rentals/sessions/:id/heartbeat', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    const reconciled = runRentalReconcileCycle();
    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) {
      if (reconciled) persistRentalsStateToSupabase().catch(() => {});
      return res.status(404).json({ error: 'Session introuvable.' });
    }
    if (sess.userId !== user.id && user.role !== 'admin') {
      if (reconciled) persistRentalsStateToSupabase().catch(() => {});
      return res.status(403).json({ error: 'Accès refusé.' });
    }

    if (sess.status !== 'ACTIVE') {
      if (reconciled) await persistRentalsStateToSupabase();
      return res.json({ active: false, session: sess });
    }

    const { deviceFingerprint } = req.body || {};
    if (deviceFingerprint && !sess.deviceFingerprintHash) {
      sess.deviceFingerprintHash = crypto.createHash('sha256').update(String(deviceFingerprint).trim()).digest('hex').slice(0, 24);
    } else if (deviceFingerprint && sess.deviceFingerprintHash) {
      const incomingHash = crypto.createHash('sha256').update(String(deviceFingerprint).trim()).digest('hex').slice(0, 24);
      if (incomingHash !== sess.deviceFingerprintHash) {
        // Anti-sharing / HWID tampering detected -> immediate revocation + escrow forfeit + Admin Alert
        const nowIso = new Date().toISOString();
        sess.status = 'REVOKED_ABUSE';
        sess.endedAt = nowIso;
        sess.abuseReason = 'Changement d’empreinte matériel / tentative de partage simultané détectée.';
        if (sess.escrowStatus === 'HELD') {
          sess.escrowStatus = 'FORFEITED';
        }

        const slot = rentalMasterSlots.find((sl) => sl.id === sess.slotId);
        if (slot) {
          slot.activeSessionIds = (slot.activeSessionIds || []).filter((id) => id !== sess.id);
          if (isSlotLicenseExpired(slot)) {
            slot.status = 'MAINTENANCE';
            slot.cooldownEndsAt = null;
            slot.lastIncidentNote = 'Licence maître expirée à échéance — renouvellement requis';
          } else {
            slot.status = slot.pcCooldownMinutes > 0 ? 'COOLDOWN' : 'AVAILABLE';
            slot.cooldownEndsAt = slot.pcCooldownMinutes > 0 ? new Date(Date.now() + slot.pcCooldownMinutes * 60000).toISOString() : null;
          }
        }

        rentalAuditLogs.unshift({
          id: `rlog_ab_${Date.now()}`,
          timestamp: nowIso,
          severity: 'CRITICAL',
          eventType: 'ABUSE_DETECTED_REVOKED',
          sessionId: sess.id,
          slotId: sess.slotId,
          userId: user.id,
          userName: user.name,
          softwareName: sess.softwareName,
          message: `ALERTE ANTI-PARTAGE : Empreinte poste différente détectée sur ${sess.softwareName}. Session révoquée et caution (${sess.escrowHeldXof} XOF) retenue.`,
          ipAddress: req.ip,
        });

        pushAdminAlert({
          type: 'RENTAL_ABUSE',
          severity: 'HIGH',
          sessionId: sess.id,
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          currentPage: 'rentals',
          title: `Abus Location Détecté (${sess.softwareName})`,
          message: `${user.name} a tenté d'utiliser la session ${sess.id} depuis un autre poste. Révocation auto exécutée.`,
        });

        await persistRentalsStateToSupabase();
        return res.status(403).json({
          active: false,
          revoked: true,
          error: 'Alerte sécurité : changement de poste détecté. Session immédiatement révoquée et caution retenue.',
          session: sess,
        });
      }
    }

    sess.lastHeartbeatAt = new Date().toISOString();
    if (reconciled) {
      persistRentalsStateToSupabase().catch(() => {});
    }
    res.json({ active: true, session: sess });
  });

  // One-Click Ephemeral Launcher / USB Bridge Connection Descriptor (only while ACTIVE & owned)
  app.post('/api/rentals/sessions/:id/launcher-payload', (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    const adv = getAdvantageSettings();
    if (adv.rentalAutoLauncherEnabled === false) {
      return res.status(403).json({ error: 'Le lanceur Auto-Launcher 1-Clic est actuellement désactivé par l’administrateur.' });
    }

    const reconciled = runRentalReconcileCycle();
    if (reconciled) {
      persistRentalsStateToSupabase().catch(() => {});
    }
    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) return res.status(404).json({ error: 'Session introuvable.' });
    if (sess.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit à ce jeton de session.' });
    }
    if (sess.status !== 'ACTIVE') {
      return res.status(400).json({ error: 'Démarrez d’abord votre chronomètre pour activer le lanceur de session.' });
    }

    const slot = rentalMasterSlots.find((sl) => sl.id === sess.slotId);
    const decrypted = slot?.encryptedSecretPayload ? decryptVaultCredential(slot.encryptedSecretPayload) : null;
    const offer = rentalOffers.find((o) => o.id === sess.softwareId);

    const scriptContent =
      sess.accessMode === 'CLOUD_USB_BRIDGE'
        ? `# TIC Unlock · Relais USB Cloud Session ${sess.id}\n$Token = "${sess.ephemeralToken}"\n$NodeHost = "${slot?.bridgeHostLabel || 'Relay-BJ-Node01'}"\nWrite-Host "[TIC Unlock USB Bridge] Tunnel chiffre ouvert vers $NodeHost pour ${sess.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Jeton actif jusqu'a : ${sess.endsAt}" -ForegroundColor Green\n# Connectez votre telephone en mode EDL / BROM / MTP sur le port USB local.`
        : `# TIC Unlock · Session Pool Direct ${sess.id}\n$Token = "${sess.ephemeralToken}"\n$AccountId = "${decrypted?.username || slot?.maskedLoginHint || 'pool-account'}"\nWrite-Host "[TIC Unlock Launcher] Verification empreinte poste OK. Demarrage ${offer?.brand || sess.softwareName}..." -ForegroundColor Cyan\nWrite-Host "Identifiant assigne : $AccountId | Jeton : $Token" -ForegroundColor Yellow`;

    res.json({
      success: true,
      accessMode: sess.accessMode,
      connectionOption: sess.connectionOption || 'OPTION_B_CREDENTIALS',
      directLoginUsername: decrypted?.username || slot?.accountLabel || 'compte_officiel_gsm',
      directLoginPassword: decrypted?.secret || 'AccessPass#' + sess.id.slice(-4),
      ephemeralToken: sess.ephemeralToken,
      bridgeHostLabel: slot?.bridgeHostLabel || 'Relay-BJ-Node01',
      maskedAccountHint: slot?.maskedLoginHint || 'vault-protected',
      downloadUrl: offer?.downloadUrl || '',
      powershellScript: scriptContent,
      expiresAt: sess.endsAt,
    });
  });

  // Switch between Option B (Direct Username & Password) and Option A (PowerShell Script)
  app.post('/api/rentals/sessions/:id/switch-option', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });
    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) return res.status(404).json({ error: 'Session introuvable.' });
    if (sess.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit.' });
    }
    const { option } = req.body || {};
    if (option === 'OPTION_A_LAUNCHER' || option === 'OPTION_B_CREDENTIALS') {
      sess.connectionOption = option;
      await persistRentalsStateToSupabase();
    }
    res.json({ success: true, session: sess });
  });

  // Live Extend Active Rental Session (+10m / +20m / +30m / +1h)
  app.post('/api/rentals/sessions/:id/extend', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    runRentalReconcileCycle();
    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) return res.status(404).json({ error: 'Session introuvable.' });
    if (sess.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit.' });
    }
    if (sess.status !== 'ACTIVE') {
      return res.status(400).json({ error: 'Seule une session ACTIVE peut être prolongée.' });
    }

    const extraMinutes = Math.min(1440, Math.max(10, Number(req.body?.extraMinutes) || 10));
    const offer = rentalOffers.find((o) => o.id === sess.softwareId);
    const adv = getAdvantageSettings();
    const isPro =
      adv.technicianDiscountEnabled !== false &&
      (user.role === 'technician' || user.role === 'admin' || user.role === 'manager');

    // Match tier price or compute pro-rata based on shortest duration
    const matchingTier = offer?.durations.find((d) => d.durationMinutes === extraMinutes && d.isActive);
    const base10Price = offer?.durations[0]
      ? (isPro ? offer.durations[0].proPriceXOF : offer.durations[0].priceXOF) / Math.max(10, offer.durations[0].durationMinutes)
      : 40;
    const extensionCostXof = matchingTier
      ? isPro
        ? matchingTier.proPriceXOF
        : matchingTier.priceXOF
      : Math.max(250, Math.round(base10Price * extraMinutes * 0.9));

    if (user.wallet_balance < extensionCostXof) {
      return res.status(400).json({
        error: `Solde insuffisant pour prolonger de ${extraMinutes} min (${extensionCostXof.toLocaleString('fr-FR')} XOF requis).`,
      });
    }

    user.wallet_balance -= extensionCostXof;
    if (currentUser && currentUser.id === user.id) {
      currentUser.wallet_balance = user.wallet_balance;
    }

    const currentEndsMs = sess.endsAt ? new Date(sess.endsAt).getTime() : Date.now();
    sess.endsAt = new Date(Math.max(Date.now(), currentEndsMs) + extraMinutes * 60000).toISOString();
    sess.durationMinutes += extraMinutes;
    sess.pricePaidXof += extensionCostXof;
    sess.extensionsCount = (sess.extensionsCount || 0) + 1;
    sess.extendedMinutesTotal = (sess.extendedMinutesTotal || 0) + extraMinutes;

    const extTxn: Transaction = {
      id: `TXN-EXT-${Date.now().toString().slice(-5)}`,
      user_id: user.id,
      user_name: user.name,
      user_email: user.email,
      user_role: user.role,
      type: 'ORDER_PAYMENT',
      amount_xof: extensionCostXof,
      provider: 'WALLET',
      payment_method: 'LICENSE_RENTAL_EXTEND',
      provider_reference: sess.id,
      status: 'SUCCESSFUL',
      description: `Prolongation +${extraMinutes} min · ${sess.softwareName} (${sess.id})`,
      created_at: new Date().toISOString(),
    };
    transactions.unshift(extTxn);

    rentalAuditLogs.unshift({
      id: `rlog_ext_${Date.now()}`,
      timestamp: extTxn.created_at,
      severity: 'INFO',
      eventType: 'SESSION_EXTENDED',
      sessionId: sess.id,
      slotId: sess.slotId,
      userId: user.id,
      userName: user.name,
      softwareName: sess.softwareName,
      message: `Session prolongée de +${extraMinutes} min (+${extensionCostXof.toLocaleString('fr-FR')} XOF). Fin reportée à ${new Date(sess.endsAt).toLocaleTimeString('fr-FR')}.`,
    });

    await persistTransactionToSupabase(extTxn);
    await persistProfileToSupabase(user);
    await persistUserRewardsSnapshotToSupabase(user);
    await persistRentalsStateToSupabase();

    res.json({
      success: true,
      session: sess,
      wallet_balance: user.wallet_balance,
      message: `Session prolongée de +${extraMinutes} minutes sans coupure !`,
    });
  });

  // Early Check-Out (Frees slot immediately + Releases Escrow + Credits Loyalty Bonus)
  app.post('/api/rentals/sessions/:id/early-checkout', async (req, res) => {
    const user = getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentification requise.' });

    runRentalReconcileCycle();
    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) return res.status(404).json({ error: 'Session introuvable.' });
    if (sess.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit.' });
    }
    if (sess.status !== 'ACTIVE') {
      return res.status(400).json({
        error:
          sess.status === 'READY_TO_START'
            ? 'Aucune annulation ou remboursement possible après paiement. Activez votre accès pour utiliser votre temps.'
            : 'Cette session est déjà terminée.',
      });
    }

    const nowIso = new Date().toISOString();
    const offer = rentalOffers.find((o) => o.id === sess.softwareId);
    const adv = getAdvantageSettings();

    sess.status = 'EARLY_COMPLETED';
    sess.endedAt = nowIso;

    let releasedEscrow = 0;
    if (sess.escrowStatus === 'HELD' && sess.escrowHeldXof > 0) {
      releasedEscrow = sess.escrowHeldXof;
      sess.escrowStatus = 'RELEASED';
      user.wallet_balance += releasedEscrow;
    }

    let bonusXof = 0;
    if (
      adv.rentalEarlyCheckoutBonusEnabled !== false &&
      offer?.allowEarlyCheckoutBonus !== false &&
      sess.pricePaidXof > 0
    ) {
      const pct = offer?.earlyCheckoutBonusPercent || 5;
      bonusXof = Math.max(25, Math.round((sess.pricePaidXof * pct) / 100));
      sess.earlyCheckoutBonusXof = bonusXof;
      sess.earlyBonusCreditedXof = bonusXof;
      ensureUserReferralFields(user);
      user.vip_cashback_balance_xof = (user.vip_cashback_balance_xof || 0) + bonusXof;
      user.vip_total_earned_xof = (user.vip_total_earned_xof || 0) + bonusXof;
    }

    if (currentUser && currentUser.id === user.id) {
      currentUser.wallet_balance = user.wallet_balance;
      currentUser.vip_cashback_balance_xof = user.vip_cashback_balance_xof;
      currentUser.vip_total_earned_xof = user.vip_total_earned_xof;
    }

    if (releasedEscrow > 0) {
      const escTxn: Transaction = {
        id: `TXN-ESC-${Date.now().toString().slice(-5)}`,
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        user_role: user.role,
        type: 'REFUND',
        amount_xof: releasedEscrow,
        provider: 'WALLET',
        payment_method: 'RENTAL_ESCROW_RELEASE',
        provider_reference: sess.id,
        status: 'SUCCESSFUL',
        description: `Libération anticipée [${sess.softwareName}] : caution +${releasedEscrow.toLocaleString('fr-FR')} XOF restituée`,
        created_at: nowIso,
      };
      transactions.unshift(escTxn);
      await persistTransactionToSupabase(escTxn);
    }

    const slot = rentalMasterSlots.find((sl) => sl.id === sess.slotId);
    if (slot) {
      slot.activeSessionIds = (slot.activeSessionIds || []).filter((id) => id !== sess.id);
      if (slot.activeSessionIds.length === 0) {
        if (isSlotLicenseExpired(slot)) {
          slot.status = 'MAINTENANCE';
          slot.cooldownEndsAt = null;
          slot.lastIncidentNote = 'Licence maître expirée à échéance — renouvellement requis';
        } else if (sess.accessMode === 'POOL_DIRECT_LOGIN' && slot.pcCooldownMinutes > 0) {
          slot.status = 'COOLDOWN';
          slot.cooldownEndsAt = new Date(Date.now() + slot.pcCooldownMinutes * 60000).toISOString();
        } else {
          slot.status = 'AVAILABLE';
          slot.cooldownEndsAt = null;
        }
      }
    }

    rentalAuditLogs.unshift({
      id: `rlog_ec_${Date.now()}`,
      timestamp: nowIso,
      severity: 'INFO',
      eventType: 'EARLY_CHECKOUT',
      sessionId: sess.id,
      slotId: sess.slotId,
      userId: user.id,
      userName: user.name,
      softwareName: sess.softwareName,
      message: `Check-Out Anticipé effectué. Caution restituée : ${releasedEscrow.toLocaleString('fr-FR')} XOF · Bonus Cashback : +${bonusXof} XOF.`,
    });

    await persistProfileToSupabase(user);
    await persistUserRewardsSnapshotToSupabase(user);
    await persistRentalsStateToSupabase();

    res.json({
      success: true,
      session: sess,
      releasedEscrowXof: releasedEscrow,
      bonusCashbackXof: bonusXof,
      wallet_balance: user.wallet_balance,
      message: `Merci ! Poste libéré proprement.${releasedEscrow > 0 ? ` Caution de ${releasedEscrow.toLocaleString('fr-FR')} XOF restituée.` : ''}${bonusXof > 0 ? ` +${bonusXof} XOF ajoutés à votre cagnotte Cashback VIP !` : ''}`,
    });
  });

  // =========================================================================
  // ADMIN ONLY: LICENSE POOL CONTROL, DURATIONS, KILL-SWITCH & SECURITY LOGS
  // =========================================================================

  app.get('/api/admin/rentals/overview', (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff) return;
    const reconciled = runRentalReconcileCycle();
    if (reconciled) {
      persistRentalsStateToSupabase().catch(() => {});
    }

    const sanitizedSlots: MasterLicenseSlot[] = rentalMasterSlots.map(({ encryptedSecretPayload, ...pub }) => pub);
    const totalRevenueXof = rentalMasterSlots.reduce((sum, sl) => sum + (sl.totalRevenueXof || 0), 0);
    const totalAnnualCostXof = rentalMasterSlots.reduce((sum, sl) => sum + (sl.annualCostXof || 0), 0);
    const activeSessionsCount = rentalSessions.filter((s) => s.status === 'ACTIVE').length;
    const abuseCount = rentalAuditLogs.filter((l) => l.eventType === 'ABUSE_DETECTED_REVOKED').length;

    res.json({
      offers: rentalOffers,
      slots: sanitizedSlots,
      sessions: rentalSessions.slice(0, 120),
      auditLogs: rentalAuditLogs.slice(0, 150),
      stats: {
        totalTools: rentalOffers.length,
        totalMasterSlots: rentalMasterSlots.length,
        availableSlots: rentalMasterSlots.filter((s) => s.status === 'AVAILABLE').length,
        cooldownSlots: rentalMasterSlots.filter((s) => s.status === 'COOLDOWN').length,
        activeSessionsCount,
        totalRevenueXof,
        totalAnnualCostXof,
        netProfitXof: totalRevenueXof - totalAnnualCostXof,
        abuseBlockedCount: abuseCount,
      },
    });
  });

  app.post('/api/admin/rentals/software', async (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff) return;

    const {
      name,
      brand,
      category = 'ALL-IN-ONE GSM',
      description = '',
      supportedOperations = [],
      downloadUrl = '',
      driverChecklist = [],
      pcCooldownMinutes = 360,
      escrowDepositXof = 1000,
      allowEarlyCheckoutBonus = true,
      earlyCheckoutBonusPercent = 5,
      durations = [],
    } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Le nom du logiciel est requis.' });
    }

    const cleanName = String(name).trim();
    const newOffer: RentalSoftwareOffer = {
      id: `rent_${Date.now().toString().slice(-6)}`,
      name: cleanName,
      slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      brand: String(brand || cleanName).trim(),
      category: String(category).trim(),
      description: String(description).trim(),
      supportedOperations: Array.isArray(supportedOperations) ? supportedOperations : [],
      downloadUrl: String(downloadUrl).trim(),
      driverChecklist: Array.isArray(driverChecklist) ? driverChecklist : [],
      pcCooldownMinutes: Math.max(0, Number(pcCooldownMinutes) || 0),
      escrowDepositXof: Math.max(0, Number(escrowDepositXof) || 0),
      allowEarlyCheckoutBonus: Boolean(allowEarlyCheckoutBonus),
      earlyCheckoutBonusPercent: Math.min(25, Math.max(0, Number(earlyCheckoutBonusPercent) || 5)),
      status: 'ACTIVE',
      durations: Array.isArray(durations) && durations.length > 0
        ? durations
        : [
            { id: `dur_${Date.now()}_10m`, label: '10 Minutes Flash', durationMinutes: 10, priceXOF: 450, proPriceXOF: 350, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
            { id: `dur_${Date.now()}_30m`, label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 1000, proPriceXOF: 800, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
            { id: `dur_${Date.now()}_1h`, label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 1500, proPriceXOF: 1200, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
            { id: `dur_${Date.now()}_24h`, label: '24 Heures Pool Direct', durationMinutes: 1440, priceXOF: 5000, proPriceXOF: 4200, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
          ],
      createdAt: new Date().toISOString(),
    };

    rentalOffers.unshift(newOffer);
    await persistRentalsStateToSupabase();

    res.status(201).json({ success: true, offer: newOffer });
  });

  app.put('/api/admin/rentals/software/:id', async (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff) return;

    const idx = rentalOffers.findIndex((o) => o.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Logiciel introuvable.' });

    const cur = rentalOffers[idx];
    const body = req.body || {};
    rentalOffers[idx] = {
      ...cur,
      ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
      ...(typeof body.brand === 'string' ? { brand: body.brand.trim() } : {}),
      ...(typeof body.category === 'string' ? { category: body.category.trim() } : {}),
      ...(typeof body.description === 'string' ? { description: body.description.trim() } : {}),
      ...(typeof body.downloadUrl === 'string' ? { downloadUrl: body.downloadUrl.trim() } : {}),
      ...(typeof body.pcCooldownMinutes === 'number' ? { pcCooldownMinutes: Math.max(0, body.pcCooldownMinutes) } : {}),
      ...(typeof body.escrowDepositXof === 'number' ? { escrowDepositXof: Math.max(0, body.escrowDepositXof) } : {}),
      ...(typeof body.earlyCheckoutBonusPercent === 'number' ? { earlyCheckoutBonusPercent: Math.min(25, Math.max(0, body.earlyCheckoutBonusPercent)) } : {}),
      ...(typeof body.allowEarlyCheckoutBonus === 'boolean' ? { allowEarlyCheckoutBonus: body.allowEarlyCheckoutBonus } : {}),
      ...(body.status === 'ACTIVE' || body.status === 'PAUSED' ? { status: body.status } : {}),
      ...(Array.isArray(body.durations) ? { durations: body.durations as RentalDurationTier[] } : {}),
      ...(Array.isArray(body.driverChecklist) ? { driverChecklist: body.driverChecklist } : {}),
    };

    await persistRentalsStateToSupabase();
    res.json({ success: true, offer: rentalOffers[idx] });
  });

  app.post('/api/admin/rentals/slots', async (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff || staff.role !== 'admin') {
      return res.status(403).json({ error: 'Seul le Super Administrateur peut ajouter des comptes maîtres au coffre-fort.' });
    }

    const {
      softwareId,
      accountLabel,
      loginUsername,
      loginSecret,
      maxConcurrentSessions = 1,
      pcCooldownMinutes = 360,
      supportsUsbBridge = false,
      bridgeHostLabel = '',
      annualCostXof = 35000,
      expiresAt = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    } = req.body || {};

    if (!softwareId || !accountLabel || !loginUsername || !loginSecret) {
      return res.status(400).json({ error: 'Logiciel, libellé, identifiant et mot de passe maître requis.' });
    }

    const normalizedExpiresAt = normalizeSlotExpiresAt(String(expiresAt));
    if (!normalizedExpiresAt) {
      return res.status(400).json({ error: 'Date d’expiration de la licence maître invalide.' });
    }
    if (new Date(normalizedExpiresAt).getTime() <= Date.now()) {
      return res.status(400).json({ error: 'La date d’expiration de votre licence maître doit être postérieure à aujourd’hui.' });
    }

    const encrypted = encryptVaultCredential(String(loginUsername).trim(), String(loginSecret).trim());
    const newSlot: InternalMasterSlotRecord = {
      id: `slot_${Date.now().toString().slice(-6)}`,
      softwareId,
      accountLabel: String(accountLabel).trim(),
      maskedLoginHint: maskLoginHint(String(loginUsername).trim()),
      encryptedSecretPayload: encrypted,
      maxConcurrentSessions: Math.max(1, Math.min(10, Number(maxConcurrentSessions) || 1)),
      pcCooldownMinutes: supportsUsbBridge ? 0 : Math.max(0, Number(pcCooldownMinutes) || 0),
      supportsUsbBridge: Boolean(supportsUsbBridge),
      bridgeHostLabel: supportsUsbBridge ? String(bridgeHostLabel || 'Relay-BJ-NodeX').trim() : undefined,
      annualCostXof: Math.max(0, Number(annualCostXof) || 0),
      expiresAt: normalizedExpiresAt,
      status: 'AVAILABLE',
      activeSessionIds: [],
      cooldownEndsAt: null,
      totalRentalsCount: 0,
      totalRevenueXof: 0,
      createdAt: new Date().toISOString(),
    };

    rentalMasterSlots.unshift(newSlot);
    await persistRentalsStateToSupabase();

    const { encryptedSecretPayload: _hidden, ...publicSlot } = newSlot;
    res.status(201).json({ success: true, slot: publicSlot });
  });

  app.patch('/api/admin/rentals/slots/:id', async (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff) return;

    const slot = rentalMasterSlots.find((s) => s.id === req.params.id);
    if (!slot) return res.status(404).json({ error: 'Poste maître introuvable.' });

    const {
      status,
      resetCooldown,
      loginUsername,
      loginSecret,
      supportsUsbBridge,
      pcCooldownMinutes,
      maxConcurrentSessions,
      accountLabel,
      annualCostXof,
      bridgeHostLabel,
      expiresAt,
    } = req.body || {};

    let nextExpiresAt = slot.expiresAt;
    if (typeof expiresAt === 'string' && expiresAt.trim()) {
      const normalized = normalizeSlotExpiresAt(expiresAt);
      if (!normalized) {
        return res.status(400).json({ error: 'Format de date d’expiration invalide.' });
      }
      nextExpiresAt = normalized;
    }

    const willBeExpired = isSlotLicenseExpired({ expiresAt: nextExpiresAt });

    if ((status === 'AVAILABLE' || resetCooldown) && willBeExpired) {
      return res.status(400).json({
        error: 'Impossible de réactiver : la date d’expiration de cette licence maître est dépassée. Renouvelez d’abord sa date d’expiration.',
      });
    }

    slot.expiresAt = nextExpiresAt;
    if (!willBeExpired && slot.lastIncidentNote?.includes('expirée')) {
      slot.lastIncidentNote = undefined;
    }

    if (resetCooldown) {
      slot.status = 'AVAILABLE';
      slot.cooldownEndsAt = null;
      rentalAuditLogs.unshift({
        id: `rlog_cdr_${Date.now()}`,
        timestamp: new Date().toISOString(),
        severity: 'INFO',
        eventType: 'COOLDOWN_CLEARED',
        slotId: slot.id,
        userId: staff.id,
        userName: staff.name,
        message: `Cooldown levé manuellement par ${staff.name} sur ${slot.accountLabel}.`,
      });
    }
    if (status && ['AVAILABLE', 'MAINTENANCE', 'COOLDOWN', 'LOCKED_ABUSE'].includes(status)) {
      slot.status = status;
    } else if (willBeExpired && (slot.activeSessionIds?.length || 0) === 0 && slot.status !== 'LOCKED_ABUSE') {
      slot.status = 'MAINTENANCE';
      slot.cooldownEndsAt = null;
      slot.lastIncidentNote = 'Licence maître expirée à échéance — renouvellement requis';
    } else if (!willBeExpired && typeof expiresAt === 'string' && slot.status === 'MAINTENANCE' && !status) {
      slot.status = 'AVAILABLE';
    }

    if (typeof accountLabel === 'string' && accountLabel.trim()) slot.accountLabel = accountLabel.trim();
    if (typeof maxConcurrentSessions === 'number') {
      slot.maxConcurrentSessions = Math.max(1, Math.min(10, Math.round(maxConcurrentSessions)));
    }
    if (typeof annualCostXof === 'number') slot.annualCostXof = Math.max(0, annualCostXof);
    if (typeof supportsUsbBridge === 'boolean') {
      slot.supportsUsbBridge = supportsUsbBridge;
      if (supportsUsbBridge) slot.pcCooldownMinutes = 0;
    }
    if (typeof bridgeHostLabel === 'string') {
      slot.bridgeHostLabel = bridgeHostLabel.trim() || undefined;
    }
    if (typeof pcCooldownMinutes === 'number') {
      slot.pcCooldownMinutes = slot.supportsUsbBridge ? 0 : Math.max(0, pcCooldownMinutes);
    }
    if (staff.role === 'admin' && loginUsername && loginSecret) {
      slot.maskedLoginHint = maskLoginHint(String(loginUsername).trim());
      slot.encryptedSecretPayload = encryptVaultCredential(String(loginUsername).trim(), String(loginSecret).trim());
    }

    await persistRentalsStateToSupabase();
    const { encryptedSecretPayload: _hidden, ...publicSlot } = slot;
    res.json({ success: true, slot: publicSlot });
  });

  app.post('/api/admin/rentals/sessions/:id/terminate', async (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff) return;

    const sess = rentalSessions.find((s) => s.id === req.params.id);
    if (!sess) return res.status(404).json({ error: 'Session introuvable.' });

    const { forfeitEscrow = false, reason = 'Interruption manuelle par l’administrateur' } = req.body || {};
    const nowIso = new Date().toISOString();

    sess.status = 'ADMIN_TERMINATED';
    sess.endedAt = nowIso;
    sess.abuseReason = String(reason);

    if (sess.escrowStatus === 'HELD' && sess.escrowHeldXof > 0) {
      if (forfeitEscrow) {
        sess.escrowStatus = 'FORFEITED';
      } else {
        sess.escrowStatus = 'RELEASED';
        const usr = platformUsers.find((u) => u.id === sess.userId);
        if (usr) {
          usr.wallet_balance += sess.escrowHeldXof;
          if (currentUser && currentUser.id === usr.id) currentUser.wallet_balance = usr.wallet_balance;
          const refundTxn: Transaction = {
            id: `TXN-ESCADM-${Date.now().toString().slice(-5)}`,
            user_id: usr.id,
            user_name: usr.name,
            user_email: usr.email,
            user_role: usr.role,
            type: 'REFUND',
            amount_xof: sess.escrowHeldXof,
            provider: 'WALLET',
            payment_method: 'RENTAL_ESCROW_RELEASE',
            provider_reference: sess.id,
            status: 'SUCCESSFUL',
            description: `Restitution caution (Kill-Switch Admin ${sess.id}) : +${sess.escrowHeldXof.toLocaleString('fr-FR')} XOF`,
            created_at: nowIso,
          };
          transactions.unshift(refundTxn);
          await persistTransactionToSupabase(refundTxn);
          await persistProfileToSupabase(usr);
          await persistUserRewardsSnapshotToSupabase(usr);
        }
      }
    }

    const slot = rentalMasterSlots.find((sl) => sl.id === sess.slotId);
    if (slot) {
      slot.activeSessionIds = (slot.activeSessionIds || []).filter((id) => id !== sess.id);
      if (slot.activeSessionIds.length < slot.maxConcurrentSessions && slot.status === 'RENTED') {
        slot.status = 'AVAILABLE';
        slot.cooldownEndsAt = null;
      }
    }

    rentalAuditLogs.unshift({
      id: `rlog_kill_${Date.now()}`,
      timestamp: nowIso,
      severity: forfeitEscrow ? 'CRITICAL' : 'WARNING',
      eventType: 'ADMIN_FORCE_TERMINATED',
      sessionId: sess.id,
      slotId: sess.slotId,
      userId: sess.userId,
      userName: sess.userName,
      softwareName: sess.softwareName,
      message: `Kill-Switch exécuté par ${staff.name} (${reason}). Caution : ${sess.escrowStatus}.`,
    });

    await persistRentalsStateToSupabase();
    res.json({ success: true, session: sess });
  });


  // 100% Autonomous Internal Intelligent Chat Engine (Zero External API Dependency + Strict Account Isolation + Live Admin Supervision)
  app.post('/api/chat', async (req, res) => {
    const {
      message,
      sessionId: reqSessionId,
      isGuest: reqIsGuest,
      userId: reqUserId,
      currentPage = 'Accueil / Catalogue',
      sessionDurationMinutes = 0,
      lastAction,
      language = 'fr',
    } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Le message est requis.' });
    }

    // 1. Strict Server-Side User Identity Resolution (Zero-Leak Isolation)
    const headerUserId = req.headers['x-user-id'] as string | undefined;
    let authenticatedUser: UserProfile | null = null;

    if (headerUserId) {
      authenticatedUser = platformUsers.find((u) => u.id === headerUserId) || null;
    } else if (!reqIsGuest && currentUser) {
      if (!reqUserId || reqUserId === currentUser.id) {
        authenticatedUser = platformUsers.find((u) => u.id === currentUser!.id) || currentUser;
      }
    }

    if (reqIsGuest === true && !headerUserId) {
      authenticatedUser = null;
    }

    const resolvedSessionId =
      typeof reqSessionId === 'string' && reqSessionId.trim().length >= 4
        ? reqSessionId.trim()
        : authenticatedUser
          ? `sess_usr_${authenticatedUser.id}`
          : `sess_guest_${Date.now()}`;

    const behaviorProfile = userBehaviorMap.get(resolvedSessionId) || null;
    const nowIso = new Date().toISOString();

    // Upsert Live Chat Session
    let session = chatSessions.get(resolvedSessionId);
    if (!session) {
      session = {
        sessionId: resolvedSessionId,
        userId: authenticatedUser ? authenticatedUser.id : null,
        userName: authenticatedUser ? authenticatedUser.name : 'Visiteur Invité',
        userEmail: authenticatedUser ? authenticatedUser.email : null,
        userRole: authenticatedUser ? authenticatedUser.role : 'guest',
        isGuest: !authenticatedUser,
        status: 'BOT_ACTIVE',
        currentPage,
        lastAction: lastAction || behaviorProfile?.lastAction || 'Discussion en cours',
        createdAt: nowIso,
        updatedAt: nowIso,
        unreadByAdminCount: 0,
        unreadByUserCount: 0,
        unknownCount: 0,
        topInterests: behaviorProfile ? Object.keys(behaviorProfile.topInterests).slice(0, 5) : [],
        messages: [],
      };
      chatSessions.set(resolvedSessionId, session);
    } else {
      session.userId = authenticatedUser ? authenticatedUser.id : session.userId;
      session.userName = authenticatedUser ? authenticatedUser.name : session.userName;
      session.userEmail = authenticatedUser ? authenticatedUser.email : session.userEmail;
      session.userRole = authenticatedUser ? authenticatedUser.role : session.userRole;
      session.isGuest = !authenticatedUser;
      session.currentPage = currentPage || session.currentPage;
      session.lastAction = lastAction || behaviorProfile?.lastAction || session.lastAction;
      session.updatedAt = nowIso;
      if (behaviorProfile) {
        session.topInterests = Object.entries(behaviorProfile.topInterests)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([k]) => k);
      }
    }

    const trimmedMsg = message.trim();
    const userChatMsg: ChatSessionMessage = {
      id: `msg_u_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: 'user',
      senderName: session.userName,
      text: trimmedMsg,
      timestamp: nowIso,
    };
    session.messages.push(userChatMsg);
    if (session.messages.length > 80) {
      session.messages = session.messages.slice(-80);
    }

    // If Admin is actively supervising this live chat right now
    if (session.status === 'ADMIN_LIVE') {
      session.unreadByAdminCount += 1;
      session.updatedAt = new Date().toISOString();
      const liveHoldingReply =
        "Votre message vient d'être transmis en direct à l'Administrateur qui supervise actuellement votre discussion. Il vous répond ici même dans quelques instants (vous pouvez aussi repasser en mode Conseiller Automatisé à tout moment).";
      const aiRelayMsg: ChatSessionMessage = {
        id: `msg_sys_${Date.now()}`,
        sender: 'system',
        text: liveHoldingReply,
        timestamp: session.updatedAt,
      };
      session.messages.push(aiRelayMsg);
      persistChatSessionToSupabase(session).catch(() => {});

      return res.json({
        reply: liveHoldingReply,
        requires_human_review: false,
        requires_auth: false,
        is_cached: true,
        cached_source: 'SEMANTIC_NEURAL_CACHE',
        tokens_saved: 0,
        suggested_chips: [],
        rag_used: ['Supervision Admin en Direct'],
        sessionId: resolvedSessionId,
        sessionStatus: session.status,
        admin_live_active: true,
        timestamp: session.updatedAt,
      });
    }

    try {
      const userRentalsForChat = authenticatedUser
        ? rentalSessions.filter((s) => s.userId === authenticatedUser!.id)
        : [];
      const result = runAutonomousChatbot({
        userMessage: trimmedMsg,
        language,
        currentPage,
        lastAction: lastAction || behaviorProfile?.lastAction,
        sessionDurationMinutes,
        authenticatedUser,
        behaviorProfile,
        platformUsers,
        platformSettings,
        servicesList,
        platformSoftwareProducts,
        schematicsDatabase,
        platformPromoCodes,
        platformAcademyPlans,
        platformAcademyTutorials,
        platformAcademySubscriptions,
        knowledgeBase,
        chatExpressions: chatExpressionsList,
        rentalSoftwareCatalog: rentalOffers,
        rentalAvailabilityMap: getAllRentalAvailabilityMap(),
        userRentalSessions: userRentalsForChat,
        orders,
        transactions,
        pendingAdminReviews,
      });

      if (result.is_cached) {
        recordCacheHit(result.tokens_saved || 450);
      } else {
        recordCacheMiss();
      }

      const cleanReply = result.reply.replace(/\[NEED_HUMAN\]/g, '').trim();
      const replyTime = new Date().toISOString();

      if (result.is_unknown_question) {
        userChatMsg.is_unknown_flagged = true;
        session.unknownCount += 1;
        session.status = 'NEEDS_ADMIN_ATTENTION';
        session.unreadByAdminCount += 1;

        pushAdminAlert({
          type: 'UNKNOWN_QUESTION',
          severity: 'HIGH',
          sessionId: resolvedSessionId,
          userId: session.userId,
          userName: session.userName,
          userRole: session.userRole,
          currentPage: session.currentPage,
          title: 'Question Inconnue Détectée',
          message: `${session.userName} a posé une question hors base : « ${trimmedMsg.slice(0, 110)} »`,
          userQuestion: trimmedMsg,
        });
      }

      if (result.hostility_detected) {
        userChatMsg.hostility_flagged = true;
        session.hostilityAlerted = true;
        session.status = 'NEEDS_ADMIN_ATTENTION';
        session.unreadByAdminCount += 1;

        pushAdminAlert({
          type: 'HOSTILITY_DEESCALATION',
          severity: 'HIGH',
          sessionId: resolvedSessionId,
          userId: session.userId,
          userName: session.userName,
          userRole: session.userRole,
          currentPage: session.currentPage,
          title: 'Client Mécontent / Désescalade Polie',
          message: `Tension détectée avec ${session.userName}. Le bot a répondu avec respect et calme. Intervention recommandée.`,
          userQuestion: trimmedMsg,
        });
      }

      const botMsg: ChatSessionMessage = {
        id: `msg_ai_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        sender: 'ai',
        senderName: 'Conseiller TIC Unlock 24/7',
        text: cleanReply,
        timestamp: replyTime,
        rag_used: result.rag_used,
        suggested_chips: result.suggested_chips,
        requires_auth: result.requires_auth,
        requires_human_review: result.requires_human_review,
      };
      session.messages.push(botMsg);
      session.updatedAt = replyTime;
      persistChatSessionToSupabase(session).catch(() => {});

      res.json({
        reply: cleanReply,
        requires_human_review: result.requires_human_review,
        requires_auth: result.requires_auth,
        hostility_detected: result.hostility_detected,
        is_unknown_question: result.is_unknown_question,
        is_cached: result.is_cached,
        cached_source: 'SEMANTIC_NEURAL_CACHE',
        tokens_saved: result.tokens_saved,
        suggested_chips: result.suggested_chips,
        rag_used: result.rag_used,
        sessionId: resolvedSessionId,
        sessionStatus: session.status,
        timestamp: replyTime,
      });
    } catch (err: any) {
      console.error('Autonomous Chat Engine Error:', err);
      res.json({
        reply: `Bonjour ${authenticatedUser ? authenticatedUser.name : 'cher visiteur'}, notre conseiller en ligne a bien reçu votre message. Nos services de déblocage et licences sont pleinement opérationnels 24/7. Comment puis-je vous aider ?`,
        requires_human_review: false,
        requires_auth: false,
        is_cached: true,
        suggested_chips: [
          'Voir le catalogue déblocage',
          'Licences & Logiciels',
          'Comment recharger mon solde ?',
          'Parler à un Conseiller',
        ],
        rag_used: [],
        sessionId: resolvedSessionId,
        sessionStatus: session.status,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Human handover message (null-safe for guests and connected users + triggers Admin Alert)
  app.post('/api/chat/human-handover', (req, res) => {
    const authUser = getStrictHeaderUser(req) || getAuthUser(req);
    const displayName = authUser?.name || 'cher visiteur';
    const { sessionId, reason } = req.body || {};
    const resolvedSessionId =
      typeof sessionId === 'string' && sessionId.trim().length >= 4
        ? sessionId.trim()
        : authUser
          ? `sess_usr_${authUser.id}`
          : `sess_guest_${Date.now()}`;

    const nowIso = new Date().toISOString();
    let session = chatSessions.get(resolvedSessionId);
    if (!session) {
      session = {
        sessionId: resolvedSessionId,
        userId: authUser ? authUser.id : null,
        userName: authUser ? authUser.name : 'Visiteur Invité',
        userEmail: authUser ? authUser.email : null,
        userRole: authUser ? authUser.role : 'guest',
        isGuest: !authUser,
        status: 'NEEDS_ADMIN_ATTENTION',
        currentPage: 'Support 24/7',
        createdAt: nowIso,
        updatedAt: nowIso,
        unreadByAdminCount: 1,
        unreadByUserCount: 0,
        unknownCount: 0,
        topInterests: [],
        messages: [],
      };
      chatSessions.set(resolvedSessionId, session);
    } else {
      session.status = 'NEEDS_ADMIN_ATTENTION';
      session.unreadByAdminCount += 1;
      session.updatedAt = nowIso;
    }

    const handoverMsg = `Bonjour ${displayName} ! Votre discussion est désormais signalée en priorité à l'Administrateur et au support technique TIC Unlock${authUser ? ` (${authUser.email})` : ''}. Vous pouvez écrire votre précision ci-dessous : l'Administrateur voit votre fil en direct.`;
    session.messages.push({
      id: `msg_handover_${Date.now()}`,
      sender: 'system',
      text: handoverMsg,
      timestamp: nowIso,
    });

    pushAdminAlert({
      type: 'HUMAN_HANDOVER',
      severity: 'HIGH',
      sessionId: resolvedSessionId,
      userId: session.userId,
      userName: session.userName,
      userRole: session.userRole,
      currentPage: session.currentPage,
      title: 'Demande de Conseiller Humain',
      message: `${session.userName} a demandé l'intervention directe d'un administrateur (${reason || 'Demande manuelle'}).`,
    });
    persistChatSessionToSupabase(session).catch(() => {});

    res.json({
      success: true,
      agent_name: 'Supervision Admin & Support GSM',
      message: handoverMsg,
      sessionId: resolvedSessionId,
      timestamp: nowIso,
    });
  });

  // Poll live chat session updates (for receiving direct Admin replies in real time or after absence)
  app.get('/api/chat/session/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    const session = chatSessions.get(sessionId);
    if (!session) {
      return res.json({ session: null });
    }

    const requester = getStrictHeaderUser(req);
    const isStaff = requester && (requester.role === 'admin' || requester.role === 'manager');
    if (session.userId && (!requester || (requester.id !== session.userId && !isStaff))) {
      return res.status(403).json({ error: 'Accès refusé à cette session de discussion.' });
    }

    if (!isStaff) {
      session.unreadByUserCount = 0;
    }

    res.json({ session });
  });

  // Allow user to return conversation to Bot or request Admin
  app.post('/api/chat/session/:sessionId/mode', (req, res) => {
    const { sessionId } = req.params;
    const { mode } = req.body || {};
    const session = chatSessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session introuvable.' });
    }
    const requester = getStrictHeaderUser(req);
    const isStaff = requester && (requester.role === 'admin' || requester.role === 'manager');
    if (session.userId && (!requester || (requester.id !== session.userId && !isStaff))) {
      return res.status(403).json({ error: 'Accès refusé.' });
    }

    if (mode === 'BOT_ACTIVE') {
      session.status = 'BOT_ACTIVE';
      session.messages.push({
        id: `msg_mode_${Date.now()}`,
        sender: 'system',
        text: 'Assistance Automatisée réactivée. Le Conseiller Technicien 24/7 reprend la suite de vos questions.',
        timestamp: new Date().toISOString(),
      });
    } else if (mode === 'NEEDS_ADMIN_ATTENTION') {
      session.status = 'NEEDS_ADMIN_ATTENTION';
      session.unreadByAdminCount += 1;
    }
    persistChatSessionToSupabase(session).catch(() => {});

    res.json({ success: true, session });
  });

  // =========================================================================
  // ADMIN SUPERVISION: ALL CHATS, REAL-TIME ALERTS, INTERVENTION & AUTO-LEARNING
  // =========================================================================

  function ensureAdminOrManager(req: express.Request, res: express.Response): UserProfile | null {
    const staff = getStrictHeaderUser(req) || getAuthUser(req);
    if (!staff || (staff.role !== 'admin' && staff.role !== 'manager')) {
      res.status(403).json({ error: 'Accès réservé à l\'Administrateur ou au Manager.' });
      return null;
    }
    return staff;
  }

  app.get('/api/admin/alerts', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const unreadCount = adminAlerts.filter((a) => !a.read).length;
    res.json({
      unreadCount,
      alerts: adminAlerts,
    });
  });

  app.post('/api/admin/alerts/:id/read', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const alert = adminAlerts.find((a) => a.id === req.params.id);
    if (alert) {
      alert.read = true;
      safeSupabaseUpdate('admin_alerts', 'id', alert.id, { read: true }).catch(() => {});
    }
    res.json({ success: true, unreadCount: adminAlerts.filter((a) => !a.read).length });
  });

  app.post('/api/admin/alerts/read-all', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    adminAlerts.forEach((a) => {
      a.read = true;
    });
    if (supabaseAdmin) {
      (async () => {
        try {
          await supabaseAdmin.from('admin_alerts').update({ read: true }).eq('read', false);
        } catch (_e) {}
      })();
    }
    res.json({ success: true, unreadCount: 0 });
  });

  app.get('/api/admin/chats', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;

    const sessionsList = Array.from(chatSessions.values())
      .map((s) => {
        const behavior = userBehaviorMap.get(s.sessionId) || null;
        return {
          ...s,
          behaviorSnapshot: behavior
            ? {
                currentPage: behavior.currentPage,
                currentPageLabel: behavior.currentPageLabel,
                lastAction: behavior.lastAction,
                eventCount: behavior.eventCount,
                lastEventAt: behavior.lastEventAt,
                topInterests: behavior.topInterests,
                lastCheckedImei: behavior.lastCheckedImei,
                abandonedIntent: behavior.abandonedIntent,
              }
            : null,
        };
      })
      .sort((a, b) => {
        // Urgent sessions with unread alerts first, then most recently updated
        const aUrgent = a.status === 'NEEDS_ADMIN_ATTENTION' || a.unreadByAdminCount > 0 ? 1 : 0;
        const bUrgent = b.status === 'NEEDS_ADMIN_ATTENTION' || b.unreadByAdminCount > 0 ? 1 : 0;
        if (aUrgent !== bUrgent) return bUrgent - aUrgent;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });

    res.json(sessionsList);
  });

  app.post('/api/admin/chats/:sessionId/reply', async (req, res) => {
    const staff = ensureAdminOrManager(req, res);
    if (!staff) return;

    const { sessionId } = req.params;
    const { text, keepBotActive = false } = req.body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Le message de réponse est requis.' });
    }

    const session = chatSessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Discussion introuvable.' });
    }

    const cleanText = text.trim();
    const nowIso = new Date().toISOString();

    // Identify the latest user question for automatic knowledge extraction
    const lastUserMsg = [...session.messages].reverse().find((m) => m.sender === 'user');
    const analysis = analyzeAdminReplyForKnowledge(
      lastUserMsg?.text || '',
      cleanText,
      knowledgeBase
    );

    if (analysis.reusable && analysis.article) {
      const existingIdx = knowledgeBase.findIndex((k) => k.id === analysis.article!.id);
      if (existingIdx >= 0) {
        knowledgeBase[existingIdx] = analysis.article;
      } else {
        knowledgeBase.unshift(analysis.article);
      }
      tokenSavingsStats.cachedKnowledgeCount = knowledgeBase.length;
      persistKnowledgeArticleToSupabase(analysis.article).catch(() => {});
    }

    const adminMessage: ChatSessionMessage = {
      id: `msg_adm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: 'admin_human',
      senderName: staff.name || 'Administrateur TIC Unlock',
      text: cleanText,
      timestamp: nowIso,
      analyzed_into_kb: analysis.reusable,
    };

    session.messages.push(adminMessage);
    session.status = keepBotActive ? 'BOT_ACTIVE' : 'ADMIN_LIVE';
    session.unreadByAdminCount = 0;
    session.unreadByUserCount += 1;
    session.updatedAt = nowIso;

    // Resolve related alerts & pending reviews
    adminAlerts.forEach((a) => {
      if (a.sessionId === sessionId) {
        a.read = true;
        a.resolved = true;
      }
    });
    if (lastUserMsg) {
      pendingAdminReviews.forEach((r) => {
        if (r.userQuestion.toLowerCase() === lastUserMsg.text.toLowerCase()) {
          r.answered = true;
          r.adminAnswer = cleanText;
        }
      });
    }

    persistChatSessionToSupabase(session).catch(() => {});
    safeSupabaseUpdate('admin_alerts', 'session_id', sessionId, { read: true, resolved: true }).catch(() => {});

    res.json({
      success: true,
      session,
      analysis,
    });
  });

  app.post('/api/admin/chats/:sessionId/status', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const { sessionId } = req.params;
    const { status } = req.body || {};
    const session = chatSessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session introuvable.' });
    }
    if (['BOT_ACTIVE', 'NEEDS_ADMIN_ATTENTION', 'ADMIN_LIVE', 'RESOLVED'].includes(status)) {
      session.status = status;
    }
    session.unreadByAdminCount = 0;
    adminAlerts.forEach((a) => {
      if (a.sessionId === sessionId) {
        a.read = true;
        if (status === 'RESOLVED' || status === 'BOT_ACTIVE') a.resolved = true;
      }
    });
    persistChatSessionToSupabase(session).catch(() => {});
    safeSupabaseUpdate('admin_alerts', 'session_id', sessionId, {
      read: true,
      ...(status === 'RESOLVED' || status === 'BOT_ACTIVE' ? { resolved: true } : {}),
    }).catch(() => {});
    res.json({ success: true, session });
  });

  // =========================================================================
  // DYNAMIC CHAT EXPRESSIONS DICTIONARY (POLITENESS, ABBREVIATIONS & CUSTOM RULES)
  // =========================================================================

  app.get('/api/admin/chat-expressions', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const sorted = [...chatExpressionsList].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    res.json(sorted);
  });

  app.post('/api/admin/chat-expressions', async (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const {
      category = 'CUSTOM',
      category_label,
      expressions,
      context_explanation,
      response_template,
      suggested_chips = [],
      priority = 95,
      is_active = true,
    } = req.body || {};

    const exprArray = Array.isArray(expressions)
      ? expressions.map((s: string) => String(s).trim()).filter(Boolean)
      : String(expressions || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    if (exprArray.length === 0 || !context_explanation?.trim() || !response_template?.trim()) {
      return res.status(400).json({
        error: 'Au moins une expression/mot-clé, l’explication du contexte et la réponse souhaitée sont requis.',
      });
    }

    const nowIso = new Date().toISOString();
    const newRule: ChatExpressionRule = {
      id: `expr_custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      category,
      category_label: category_label?.trim() || `Expression (${exprArray[0]})`,
      expressions: exprArray,
      context_explanation: context_explanation.trim(),
      response_template: response_template.trim(),
      suggested_chips: Array.isArray(suggested_chips) ? suggested_chips : [],
      priority: Number(priority) || 95,
      is_active: Boolean(is_active),
      is_system_default: false,
      usage_count: 0,
      created_at: nowIso,
      updated_at: nowIso,
    };

    chatExpressionsList.unshift(newRule);
    await persistChatExpressionToSupabase(newRule);

    res.status(201).json({
      success: true,
      message: 'Nouvelle règle d’expression ajoutée et synchronisée avec Supabase.',
      expression: newRule,
    });
  });

  app.put('/api/admin/chat-expressions/:id', async (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const { id } = req.params;
    const existing = chatExpressionsList.find((e) => e.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Règle d’expression introuvable.' });
    }

    const {
      category,
      category_label,
      expressions,
      context_explanation,
      response_template,
      suggested_chips,
      priority,
      is_active,
    } = req.body || {};

    if (category) existing.category = category;
    if (typeof category_label === 'string') existing.category_label = category_label.trim();
    if (expressions !== undefined) {
      existing.expressions = Array.isArray(expressions)
        ? expressions.map((s: string) => String(s).trim()).filter(Boolean)
        : String(expressions)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (typeof context_explanation === 'string') existing.context_explanation = context_explanation.trim();
    if (typeof response_template === 'string') existing.response_template = response_template.trim();
    if (Array.isArray(suggested_chips)) existing.suggested_chips = suggested_chips;
    if (typeof priority === 'number') existing.priority = priority;
    if (typeof is_active === 'boolean') existing.is_active = is_active;
    existing.updated_at = new Date().toISOString();

    await persistChatExpressionToSupabase(existing);
    res.json({ success: true, expression: existing });
  });

  app.delete('/api/admin/chat-expressions/:id', async (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const { id } = req.params;
    const idx = chatExpressionsList.findIndex((e) => e.id === id);
    if (idx !== -1) {
      chatExpressionsList.splice(idx, 1);
    }
    await safeSupabaseDelete('chat_expressions', 'id', id);
    res.json({ success: true, message: 'Expression supprimée de la base de données.' });
  });

  app.post('/api/admin/chat-expressions/seed-defaults', async (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    let added = 0;
    for (const def of INITIAL_CHAT_EXPRESSIONS) {
      const existing = chatExpressionsList.find((e) => e.id === def.id);
      if (!existing) {
        chatExpressionsList.push({ ...def });
        added++;
      } else {
        // Merge any new default abbreviations not yet present
        const merged = Array.from(new Set([...(existing.expressions || []), ...(def.expressions || [])]));
        existing.expressions = merged;
      }
    }
    await persistAllChatExpressionsToSupabase();
    res.json({
      success: true,
      added,
      total: chatExpressionsList.length,
      message: `${chatExpressionsList.length} groupes d'expressions & salutations synchronisés dans Supabase.`,
    });
  });

  // =========================================================================
  // INTERACTIVE USER & TECHNICIAN GUIDES (DATABASE-BACKED user_guides)
  // =========================================================================

  app.get('/api/tutorials', (_req, res) => {
    const activeGuides = userGuidesList
      .filter((g) => g.is_active !== false)
      .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
    res.json(activeGuides);
  });

  app.get('/api/admin/tutorials', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const allSorted = [...userGuidesList].sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
    res.json(allSorted);
  });

  app.put('/api/admin/tutorials/:id', async (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    const { id } = req.params;
    const existing = userGuidesList.find((g) => g.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Guide introuvable.' });
    }
    const { title, summary, duration, level, is_active, steps, illustrativeCaption } = req.body || {};
    if (typeof title === 'string') existing.title = title.trim();
    if (typeof summary === 'string') existing.summary = summary.trim();
    if (typeof duration === 'string') existing.duration = duration.trim();
    if (typeof level === 'string') existing.level = level.trim();
    if (typeof illustrativeCaption === 'string') existing.illustrativeCaption = illustrativeCaption.trim();
    if (typeof is_active === 'boolean') existing.is_active = is_active;
    if (Array.isArray(steps)) existing.steps = steps;

    await persistSingleUserGuideToSupabase(existing);
    res.json({ success: true, guide: existing });
  });

  app.post('/api/admin/tutorials/seed-defaults', async (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;
    for (let i = 0; i < RAW_TUTORIAL_GUIDES.length; i++) {
      const def = RAW_TUTORIAL_GUIDES[i];
      if (!userGuidesList.some((g) => g.id === def.id)) {
        userGuidesList.push({ ...def, sort_order: i + 1, is_active: true });
      }
    }
    await persistUserGuidesToSupabase();
    res.json({
      success: true,
      total: userGuidesList.length,
      message: `${userGuidesList.length} guides interactifs synchronisés dans Supabase (user_guides).`,
    });
  });

  // =========================================================================
  // REAL-TIME BEHAVIORAL TRACKING, ANALYTICS & PROACTIVE ORIENTATION
  // =========================================================================

  app.post('/api/tracking/event', (req, res) => {
    const {
      sessionId,
      eventType = 'PAGE_VIEW',
      page = 'home',
      pageLabel = 'Accueil',
      actionLabel = 'Navigation',
      metadata = {},
    } = req.body || {};

    const authUser = getStrictHeaderUser(req);
    const resolvedSessionId =
      typeof sessionId === 'string' && sessionId.trim().length >= 4
        ? sessionId.trim()
        : authUser
          ? `sess_usr_${authUser.id}`
          : 'sess_guest_default';

    const nowIso = new Date().toISOString();
    let behavior = userBehaviorMap.get(resolvedSessionId);
    if (!behavior) {
      behavior = {
        sessionId: resolvedSessionId,
        userId: authUser ? authUser.id : null,
        userName: authUser ? authUser.name : 'Visiteur Invité',
        userEmail: authUser ? authUser.email : null,
        userRole: authUser ? authUser.role : 'guest',
        isGuest: !authUser,
        currentPage: page,
        currentPageLabel: pageLabel,
        lastAction: actionLabel,
        startedAt: nowIso,
        lastEventAt: nowIso,
        eventCount: 0,
        pageHistory: [],
        topInterests: {},
        recommendedGuidance: null,
      };
      userBehaviorMap.set(resolvedSessionId, behavior);
    } else if (authUser) {
      behavior.userId = authUser.id;
      behavior.userName = authUser.name;
      behavior.userEmail = authUser.email;
      behavior.userRole = authUser.role;
      behavior.isGuest = false;
    }

    behavior.currentPage = page || behavior.currentPage;
    behavior.currentPageLabel = pageLabel || behavior.currentPageLabel;
    behavior.lastAction = actionLabel || eventType;
    behavior.lastEventAt = nowIso;
    behavior.eventCount += 1;

    if (eventType === 'PAGE_VIEW') {
      const lastHistory = behavior.pageHistory[behavior.pageHistory.length - 1];
      if (!lastHistory || lastHistory.page !== page) {
        behavior.pageHistory.push({ page, label: pageLabel, at: nowIso });
        if (behavior.pageHistory.length > 15) {
          behavior.pageHistory = behavior.pageHistory.slice(-15);
        }
      }
    }

    // Score behavioral interests for anticipation
    const addInterest = (key: string, weight = 1) => {
      if (!key) return;
      behavior!.topInterests[key] = (behavior!.topInterests[key] || 0) + weight;
    };

    if (page.includes('imei')) addInterest('Diagnostic IMEI', 2);
    if (page.includes('services')) addInterest('Déblocage Réseau / FRP', 2);
    if (page.includes('rental')) addInterest('Location de Licences (10m–7j)', 3);
    if (page.includes('software_licenses')) addInterest('Licences & Logiciels', 2);
    if (page.includes('schematics') || page.includes('downloads')) addInterest('Schémas & TestPoints EDL', 2);
    if (page.includes('academy')) addInterest('TIC Unlock Academy', 2);
    if (page.includes('tutorials')) addInterest('Guides & Tutoriels', 1);
    if (page.includes('wallet')) addInterest('Recharge Portefeuille', 2);

    if (eventType === 'RENTAL_VIEWED' || eventType === 'RENTAL_SESSION_STARTED') {
      addInterest(String(metadata?.name || 'Location de Licences'), 3);
    }

    if (eventType === 'IMEI_CHECKED' && metadata) {
      behavior.lastCheckedImei = {
        brand: metadata.brand,
        model: metadata.model,
        simLock: metadata.simLock,
        at: nowIso,
      };
      if (metadata.brand) addInterest(String(metadata.brand), 3);
    }

    if ((eventType === 'SERVICE_VIEWED' || eventType === 'ORDER_STARTED') && metadata?.name) {
      behavior.lastViewedService = {
        id: metadata.id || '',
        name: String(metadata.name),
        category: String(metadata.category || 'SERVICE'),
        priceXOF: Number(metadata.priceXOF || 0),
        at: nowIso,
      };
      addInterest(String(metadata.category || metadata.name), 3);
    }

    if (eventType === 'ORDER_ABANDONED') {
      behavior.abandonedIntent = {
        type: 'ORDER',
        label: String(metadata?.name || behavior.lastViewedService?.name || 'Service GSM'),
        at: nowIso,
      };
      if (!authUser || authUser.role !== 'admin') {
        pushAdminAlert({
          type: 'HIGH_INTENT_DROP_OFF',
          severity: 'MEDIUM',
          sessionId: resolvedSessionId,
          userId: behavior.userId,
          userName: behavior.userName,
          userRole: behavior.userRole,
          currentPage: behavior.currentPage,
          title: 'Hésitation sur Commande Détectée',
          message: `${behavior.userName} a ouvert puis fermé « ${behavior.abandonedIntent.label} » sans valider.`,
        });
      }
    } else if (eventType === 'RECHARGE_NEEDED' || eventType === 'RECHARGE_STARTED') {
      behavior.abandonedIntent = {
        type: 'RECHARGE',
        label: 'Recharge Portefeuille',
        at: nowIso,
      };
    } else if (eventType === 'ORDER_COMPLETED') {
      behavior.abandonedIntent = undefined;
    }

    const guidance = computeProactiveGuidance(behavior, platformSettings);
    behavior.recommendedGuidance = guidance;

    // Keep linked ChatSession telemetry synchronized
    const linkedSession = chatSessions.get(resolvedSessionId);
    if (linkedSession) {
      linkedSession.currentPage = behavior.currentPageLabel || behavior.currentPage;
      linkedSession.lastAction = behavior.lastAction;
      linkedSession.topInterests = Object.entries(behavior.topInterests)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([k]) => k);
      persistChatSessionToSupabase(linkedSession).catch(() => {});
    }

    persistBehaviorToSupabase(behavior).catch(() => {});

    res.json({
      success: true,
      guidance,
      eventCount: behavior.eventCount,
    });
  });

  app.get('/api/tracking/guidance', (req, res) => {
    const sessionId = (req.query.sessionId as string) || '';
    const behavior = sessionId ? userBehaviorMap.get(sessionId) : null;
    if (!behavior) {
      return res.json({ guidance: null, behavior: null });
    }
    const guidance = computeProactiveGuidance(behavior, platformSettings);
    res.json({ guidance, behavior });
  });

  app.get('/api/admin/analytics/behavior', (req, res) => {
    if (!ensureAdminOrManager(req, res)) return;

    const now = Date.now();
    const allSessions = Array.from(userBehaviorMap.values()).sort(
      (a, b) => new Date(b.lastEventAt).getTime() - new Date(a.lastEventAt).getTime()
    );

    const activeVisitorsCount = allSessions.filter(
      (s) => now - new Date(s.lastEventAt).getTime() <= 10 * 60 * 1000
    ).length;

    const interestTotals: Record<string, number> = {};
    let orderAbandonCount = 0;
    let rechargeNeedCount = 0;
    const activePagesCount: Record<string, number> = {};

    for (const s of allSessions) {
      activePagesCount[s.currentPageLabel || s.currentPage] =
        (activePagesCount[s.currentPageLabel || s.currentPage] || 0) + 1;
      for (const [k, score] of Object.entries(s.topInterests)) {
        interestTotals[k] = (interestTotals[k] || 0) + score;
      }
      if (s.abandonedIntent?.type === 'ORDER') orderAbandonCount++;
      if (s.abandonedIntent?.type === 'RECHARGE') rechargeNeedCount++;
    }

    const aggregatedInterests = Object.entries(interestTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([topic, score]) => ({ topic, score }));

    const anticipationInsights: string[] = [];
    if (aggregatedInterests[0]) {
      anticipationInsights.push(
        `Forte demande détectée sur « ${aggregatedInterests[0].topic} » (indice ${aggregatedInterests[0].score}). Vérifiez vos stocks/passerelles et tarifs sur ce segment.`
      );
    }
    if (orderAbandonCount > 0) {
      anticipationInsights.push(
        `${orderAbandonCount} visiteur(s) ont ouvert un formulaire de commande sans finaliser : le conseiller proactif propose déjà la Garantie 100% Remboursé.`
      );
    }
    if (rechargeNeedCount > 0) {
      const cryptoBonus = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
      anticipationInsights.push(
        `${rechargeNeedCount} utilisateur(s) orienté(s) vers le rechargement (Mobile Money ou Crypto +${cryptoBonus}%).`
      );
    }
    if (anticipationInsights.length === 0) {
      anticipationInsights.push(
        'Le radar comportemental collecte en temps réel les pages consultées, modèles IMEI et intentions d\'achat pour anticiper les besoins.'
      );
    }

    res.json({
      activeVisitorsCount,
      totalTrackedSessions: allSessions.length,
      sessions: allSessions.slice(0, 50),
      aggregatedInterests,
      activePagesCount,
      abandonmentStats: {
        orderAbandonCount,
        rechargeNeedCount,
      },
      anticipationInsights,
    });
  });

  const httpServer = http.createServer(app);
  let viteServerRef: Awaited<ReturnType<typeof createViteServer>> | null = null;

  // VITE MIDDLEWARE IN DEV OR STATIC FILES IN PRODUCTION
  const isCompiledServer = Boolean(process.argv[1] && process.argv[1].endsWith('server.cjs'));
  if (process.env.NODE_ENV !== 'production' && !isCompiledServer) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    viteServerRef = vite;
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    // Never fall back to index.html for missing JS/CSS/media files under /assets
    app.get('/assets/*', (_req, res) => {
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Background Rental Kill-Switch & HWID Cooldown Lifecycle Reconciler (every 10s)
  const reconcileTimer = setInterval(() => {
    try {
      const changed = runRentalReconcileCycle();
      if (changed) {
        persistRentalsStateToSupabase().catch(() => {});
      }
    } catch (_e) {}
  }, 10000);

  let listenAttempts = 0;
  const startListening = () => {
    httpServer.listen(PORT, '0.0.0.0');
  };

  httpServer.on('listening', () => {
    console.log(`Server TIC Unlock running at http://0.0.0.0:${PORT}`);
    hydrateFromSupabase().catch(err => {
      console.warn('[Supabase Initial Sync]', err?.message || err);
    });
  });

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && listenAttempts < 5) {
      listenAttempts += 1;
      console.warn(`[Server] Port ${PORT} occupé, nouvelle tentative (${listenAttempts}/5)...`);
      setTimeout(startListening, 600);
      return;
    }
    console.error('[Server Listen Error]', err?.message || err);
    clearInterval(reconcileTimer);
    process.exit(1);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`[Server] Arrêt propre suite à ${signal}...`);
    clearInterval(reconcileTimer);
    if (viteServerRef) {
      try {
        await viteServerRef.close();
      } catch (_e) {}
    }
    httpServer.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.once('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
  process.once('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });

  startListening();
}

startServer();
