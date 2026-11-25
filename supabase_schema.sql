-- ==============================================================================
-- NextGenUnlockGSM - Production Supabase SQL Database Script
-- Compatible PostgreSQL 14+ / 15+ / 16+ on Supabase Cloud
-- Execute this entire script in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. TABLES CREATION
-- ==============================================================================

-- 2.1 Profiles (Technicians, Clients, Managers, Admins)
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'technician' CHECK (role IN ('client', 'technician', 'manager', 'admin')),
    wallet_balance NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    avatar TEXT,
    company TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION')),
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    total_orders_count INTEGER DEFAULT 0,
    total_spent_xof NUMERIC(15, 2) DEFAULT 0.00,
    monthly_edl_downloads_count INTEGER DEFAULT 0,
    last_download_month TEXT,
    referral_code TEXT,
    referred_by_user_id TEXT,
    referred_by_name TEXT,
    referral_earnings_xof NUMERIC(12, 2) DEFAULT 0.00,
    referrals_count INTEGER DEFAULT 0,
    vip_cashback_balance_xof NUMERIC(12, 2) DEFAULT 0.00,
    vip_total_earned_xof NUMERIC(12, 2) DEFAULT 0.00,
    streak_orders_count INTEGER DEFAULT 0,
    streak_month TEXT,
    streak_reward_claimed_month TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.2 Services (GSM Cloud Unlock, Licenses, FRP, IMEI)
CREATE TABLE IF NOT EXISTS public.services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('LICENSES', 'SOFTWARE_LICENSES', 'FRP_RESET', 'ICLOUD', 'CARRIER_UNLOCK', 'IMEI_CHECKS')),
    category_label TEXT NOT NULL,
    brand TEXT NOT NULL,
    description TEXT NOT NULL,
    estimated_time TEXT NOT NULL,
    price_xof NUMERIC(12, 2) NOT NULL,
    price_usd NUMERIC(10, 2) NOT NULL,
    requires_imei BOOLEAN NOT NULL DEFAULT false,
    requires_username BOOLEAN NOT NULL DEFAULT false,
    is_popular BOOLEAN DEFAULT false,
    success_rate NUMERIC(5, 2) DEFAULT 99.00,
    supported_models JSONB DEFAULT '[]'::jsonb,
    instructions TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'DISABLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.3 Orders (Live GSM Processing)
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    service_id TEXT NOT NULL,
    service_name TEXT NOT NULL,
    category TEXT NOT NULL,
    imei_or_sn TEXT NOT NULL,
    device_model TEXT,
    provider_reference TEXT,
    price_xof NUMERIC(12, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED')),
    result_data JSONB DEFAULT '{}'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    estimated_completion_at TIMESTAMPTZ
);

-- 2.4 Transactions (Wallet Ledger & Deposits)
CREATE TABLE IF NOT EXISTS public.transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('DEPOSIT', 'ORDER_PAYMENT', 'REFUND')),
    amount_xof NUMERIC(12, 2) NOT NULL,
    provider TEXT NOT NULL DEFAULT 'WALLET',
    provider_reference TEXT,
    payment_method TEXT,
    crypto_amount_usd NUMERIC(10, 2),
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESSFUL', 'FAILED')),
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.5 Software Licenses Catalog & Digital Vault
CREATE TABLE IF NOT EXISTS public.software_licenses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    category_label TEXT,
    brand TEXT NOT NULL,
    description TEXT,
    activation_type TEXT DEFAULT 'AUTO_API',
    price_xof NUMERIC(12, 2) NOT NULL,
    price_usd NUMERIC(10, 2) NOT NULL,
    wholesale_cost_xof NUMERIC(12, 2) DEFAULT 0,
    wholesale_cost_usd NUMERIC(10, 2) DEFAULT 0,
    validity_duration TEXT,
    device_count INT DEFAULT 1,
    assigned_provider_id TEXT,
    provider_name TEXT,
    available_stock INT DEFAULT 0,
    keys_vault JSONB DEFAULT '[]'::jsonb,
    delivery_time TEXT DEFAULT 'Instantané (0-5 min)',
    instructions TEXT,
    one_click_script_supported BOOLEAN DEFAULT false,
    powershell_template TEXT,
    official_download_url TEXT,
    is_popular BOOLEAN DEFAULT false,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 2.6 Wholesale Providers Hub (DHRU, CodesWholesale, Kinguin, etc.)
CREATE TABLE IF NOT EXISTS public.wholesale_providers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    category_specialty TEXT NOT NULL DEFAULT 'ALL',
    specialty_label TEXT NOT NULL,
    api_url TEXT NOT NULL,
    username TEXT DEFAULT '',
    api_key TEXT DEFAULT '',
    api_secret TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'DISCONNECTED' CHECK (status IN ('CONNECTED', 'DISCONNECTED', 'MAINTENANCE')),
    balance_usd NUMERIC(12, 2) DEFAULT 0.00,
    ping_ms INT DEFAULT 20,
    is_primary BOOLEAN DEFAULT false,
    description TEXT,
    badge_bg TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 2.7 Hardware Schematics & Pinouts Database
CREATE TABLE IF NOT EXISTS public.schematics (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('MOTHERBOARD', 'PINOUT_ISP', 'TESTPOINT', 'EDL_TESTPOINT', 'PCB_SCHEMATIC', 'ISP_PINOUT', 'DRIVERS_DA', 'FIREHOSE', 'VOLTAGE_BITMAP', 'COMPONENT_MAP')),
    description TEXT,
    preview_image_url TEXT NOT NULL,
    schematic_pdf_url TEXT,
    soc_chipset TEXT,
    file_size_mb NUMERIC(6, 2) DEFAULT 1.5,
    is_vip_only BOOLEAN DEFAULT false,
    views_count INT DEFAULT 0,
    downloads_count INT DEFAULT 0,
    tags TEXT[] DEFAULT '{}'::text[],
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 2.8 GSM Academy Plans (Subscription Tiers)
CREATE TABLE IF NOT EXISTS public.academy_plans (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    duration_type TEXT NOT NULL,
    duration_days INT NOT NULL,
    price_xof NUMERIC(12, 2) NOT NULL,
    description TEXT,
    features JSONB DEFAULT '[]'::jsonb,
    is_popular BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 2.9 GSM Academy Tutorials (Real Masterclasses & PDFs)
CREATE TABLE IF NOT EXISTS public.academy_tutorials (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    pdf_url TEXT NOT NULL,
    cloudinary_public_id TEXT,
    thumbnail_url TEXT,
    duration_minutes INT DEFAULT 20,
    file_size_mb NUMERIC(6, 2) DEFAULT 5.0,
    views_count INT DEFAULT 0,
    author_name TEXT DEFAULT 'NextGen GSM Academy',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 2.10 GSM Academy Subscriptions
CREATE TABLE IF NOT EXISTS public.academy_subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_name TEXT,
    user_email TEXT,
    plan_id TEXT NOT NULL,
    plan_title TEXT NOT NULL,
    price_xof NUMERIC(12, 2) NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

-- 2.11 Knowledge Base (RAG & Procedures)
CREATE TABLE IF NOT EXISTS public.knowledge_articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    content TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}'::text[],
    synonyms TEXT[] DEFAULT '{}'::text[],
    source_type TEXT DEFAULT 'MANUAL',
    source_name TEXT,
    hit_count INTEGER DEFAULT 0,
    verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.12 Promo Codes & Vouchers Ecosystem
CREATE TABLE IF NOT EXISTS public.promo_codes (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('ORDER_DISCOUNT', 'WALLET_VOUCHER', 'DEPOSIT_BOOST', 'MYSTERY_BOX', 'AFFILIATE_PARTNER')),
    title TEXT NOT NULL,
    description TEXT,
    discount_type TEXT CHECK (discount_type IN ('PERCENTAGE', 'FIXED_AMOUNT_XOF', 'FIXED_AMOUNT_USD')),
    discount_value NUMERIC(12, 2),
    voucher_amount_xof NUMERIC(12, 2),
    boost_percent NUMERIC(5, 2),
    mystery_reward_type TEXT CHECK (mystery_reward_type IN ('DISCOUNT_PERCENT', 'WALLET_CASH')),
    mystery_min_percent NUMERIC(5, 2),
    mystery_max_percent NUMERIC(5, 2),
    mystery_min_xof NUMERIC(12, 2),
    mystery_max_xof NUMERIC(12, 2),
    affiliate_partner_id TEXT REFERENCES public.profiles(id) ON DELETE SET NULL,
    affiliate_partner_name TEXT,
    affiliate_commission_percent NUMERIC(5, 2),
    target_audience TEXT NOT NULL DEFAULT 'ALL' CHECK (target_audience IN ('ALL', 'CLIENT_ONLY', 'TECHNICIAN_ONLY', 'NEW_USERS_ONLY')),
    target_category TEXT NOT NULL DEFAULT 'ALL',
    min_order_amount_xof NUMERIC(12, 2) DEFAULT 0.00,
    max_discount_xof NUMERIC(12, 2),
    usage_limit INTEGER,
    usage_count INTEGER DEFAULT 0,
    per_user_limit INTEGER DEFAULT 1,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    is_flash_sale BOOLEAN DEFAULT false,
    flash_badge_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.13 Promo Redemptions Tracking
CREATE TABLE IF NOT EXISTS public.promo_redemptions (
    id TEXT PRIMARY KEY,
    promo_code_id TEXT NOT NULL REFERENCES public.promo_codes(id) ON DELETE CASCADE,
    promo_code TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_name TEXT,
    user_email TEXT,
    order_id TEXT,
    transaction_id TEXT,
    discount_applied_xof NUMERIC(12, 2) DEFAULT 0.00,
    wallet_credited_xof NUMERIC(12, 2) DEFAULT 0.00,
    affiliate_commission_xof NUMERIC(12, 2) DEFAULT 0.00,
    reward_details TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.14 Platform Settings
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id TEXT PRIMARY KEY DEFAULT 'primary',
    platform_name TEXT NOT NULL DEFAULT 'NextGenUnlockGSM SaaS Core',
    support_phone TEXT DEFAULT '+229 97 00 11 22',
    support_email TEXT DEFAULT 'contact@nextgenunlockgsm.pro',
    feexpay_mode TEXT DEFAULT 'live',
    feexpay_api_key TEXT DEFAULT '',
    feexpay_shop_id TEXT DEFAULT '',
    exchange_rate_usd_to_xof NUMERIC(10, 2) DEFAULT 615.00,
    technician_discount_percent NUMERIC(5, 2) DEFAULT 15.00,
    default_currency TEXT DEFAULT 'XOF',
    server_status TEXT DEFAULT 'ONLINE',
    auto_execution_server BOOLEAN DEFAULT true,
    min_deposit_xof NUMERIC(10, 2) DEFAULT 500.00,
    crypto_payment_enabled BOOLEAN DEFAULT true,
    crypto_bonus_percent NUMERIC(5, 2) DEFAULT 5.00,
    crypto_wallet_bsc_address TEXT DEFAULT '0x71C...BScWallet',
    crypto_wallet_tron_address TEXT DEFAULT 'TRX...TronWallet',
    crypto_wallet_polygon_address TEXT DEFAULT '0x71C...PolyWallet',
    crypto_exchange_rate_usd NUMERIC(10, 2) DEFAULT 615.00,
    advantage_settings JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.15 Chat Messages & Live Support
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT,
    user_id TEXT,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'ai', 'human_agent', 'admin_human', 'system')),
    sender_name TEXT,
    text TEXT NOT NULL,
    rag_used TEXT[] DEFAULT '{}'::text[],
    is_unknown_flagged BOOLEAN DEFAULT false,
    hostility_flagged BOOLEAN DEFAULT false,
    analyzed_into_kb BOOLEAN DEFAULT false,
    requires_human_review BOOLEAN DEFAULT false,
    is_handover BOOLEAN DEFAULT false,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.16 Admin Reviews
CREATE TABLE IF NOT EXISTS public.admin_reviews (
    id TEXT PRIMARY KEY,
    user_question TEXT NOT NULL,
    user_name TEXT,
    answered BOOLEAN DEFAULT false,
    admin_answer TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.17 Live Chat Sessions (Supervision User & Admin 24/7 + Auto-Learning)
CREATE TABLE IF NOT EXISTS public.chat_sessions (
    session_id TEXT PRIMARY KEY,
    user_id TEXT,
    user_name TEXT NOT NULL DEFAULT 'Visiteur Invité',
    user_email TEXT,
    user_role TEXT NOT NULL DEFAULT 'guest',
    is_guest BOOLEAN NOT NULL DEFAULT true,
    status TEXT NOT NULL DEFAULT 'BOT_ACTIVE' CHECK (status IN ('BOT_ACTIVE', 'NEEDS_ADMIN_ATTENTION', 'ADMIN_LIVE', 'RESOLVED')),
    current_page TEXT DEFAULT 'Accueil / Catalogue',
    last_action TEXT,
    unread_by_admin_count INTEGER NOT NULL DEFAULT 0,
    unread_by_user_count INTEGER NOT NULL DEFAULT 0,
    unknown_count INTEGER NOT NULL DEFAULT 0,
    hostility_alerted BOOLEAN NOT NULL DEFAULT false,
    top_interests JSONB NOT NULL DEFAULT '[]'::jsonb,
    messages JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.18 Admin Real-Time Alerts (Questions Inconnues, Désescalade Polie, Demandes Conseiller, Abandons)
CREATE TABLE IF NOT EXISTS public.admin_alerts (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('UNKNOWN_QUESTION', 'HOSTILITY_DEESCALATION', 'HUMAN_HANDOVER', 'HIGH_INTENT_DROP_OFF')),
    severity TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (severity IN ('HIGH', 'MEDIUM')),
    session_id TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT NOT NULL DEFAULT 'Visiteur Invité',
    user_role TEXT NOT NULL DEFAULT 'guest',
    current_page TEXT DEFAULT 'Accueil',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    user_question TEXT,
    read BOOLEAN NOT NULL DEFAULT false,
    resolved BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.19 User Behavioral Tracking & Proactive Guidance Radar
CREATE TABLE IF NOT EXISTS public.user_behavior_sessions (
    session_id TEXT PRIMARY KEY,
    user_id TEXT,
    user_name TEXT NOT NULL DEFAULT 'Visiteur Invité',
    user_email TEXT,
    user_role TEXT NOT NULL DEFAULT 'guest',
    is_guest BOOLEAN NOT NULL DEFAULT true,
    current_page TEXT NOT NULL DEFAULT 'home',
    current_page_label TEXT NOT NULL DEFAULT 'Accueil',
    last_action TEXT NOT NULL DEFAULT 'Navigation',
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    last_event_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    event_count INTEGER NOT NULL DEFAULT 0,
    page_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    top_interests JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_checked_imei JSONB,
    last_viewed_service JSONB,
    abandoned_intent JSONB,
    recommended_guidance JSONB,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.20 Interactive User & Technician Guides (Particulier & Technicien PRO A-Z)
CREATE TABLE IF NOT EXISTS public.user_guides (
    id TEXT PRIMARY KEY,
    audience TEXT NOT NULL CHECK (audience IN ('client', 'technician')),
    category TEXT NOT NULL CHECK (category IN ('ACCOUNT', 'WALLET', 'DIAGNOSTIC', 'ORDERS', 'TOOLS')),
    category_label TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'Débutant',
    duration TEXT NOT NULL DEFAULT '1 min',
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    target_tab TEXT NOT NULL,
    action_button_label TEXT NOT NULL,
    triggers_wallet_modal BOOLEAN DEFAULT false,
    visual_scene TEXT NOT NULL,
    illustrative_image TEXT NOT NULL,
    illustrative_caption TEXT NOT NULL,
    steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.21 Dynamic Chat Expressions, Politeness & Context Rules
CREATE TABLE IF NOT EXISTS public.chat_expressions (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL DEFAULT 'CUSTOM' CHECK (category IN ('GREETING', 'EVENING_GREETING', 'HOW_ARE_YOU', 'THANKS', 'FAREWELL', 'ACKNOWLEDGMENT', 'COMPLIMENT', 'POLITE_WAIT', 'HELP_INTENT', 'IDENTITY_HOURS', 'CUSTOM')),
    category_label TEXT NOT NULL,
    expressions JSONB NOT NULL DEFAULT '[]'::jsonb,
    context_explanation TEXT NOT NULL,
    response_template TEXT NOT NULL,
    suggested_chips JSONB NOT NULL DEFAULT '[]'::jsonb,
    priority INTEGER NOT NULL DEFAULT 80,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_system_default BOOLEAN NOT NULL DEFAULT false,
    usage_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.22 Multi-Level Referral & Ambassador Commissions Ledger
CREATE TABLE IF NOT EXISTS public.referral_logs (
    id TEXT PRIMARY KEY,
    referrer_user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    referrer_name TEXT,
    referred_user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    referred_user_name TEXT NOT NULL,
    referred_user_role TEXT,
    referral_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING_FIRST_ORDER' CHECK (status IN ('PENDING_FIRST_ORDER', 'ACTIVE_REWARDED')),
    orders_completed INTEGER DEFAULT 0,
    commission_earned_xof NUMERIC(12, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    last_rewarded_at TIMESTAMPTZ
);

-- 2.23 Software & License Rental Catalog (10m, 20m, 30m, 1h - 7j + custom)
CREATE TABLE IF NOT EXISTS public.rental_software_offers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    brand TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    supported_operations JSONB NOT NULL DEFAULT '[]'::jsonb,
    download_url TEXT,
    driver_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
    pc_cooldown_minutes INTEGER NOT NULL DEFAULT 360,
    escrow_deposit_xof NUMERIC(12, 2) NOT NULL DEFAULT 1000.00,
    allow_early_checkout_bonus BOOLEAN NOT NULL DEFAULT true,
    early_checkout_bonus_percent INTEGER NOT NULL DEFAULT 5,
    durations JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'MAINTENANCE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.24 Master License Pool Slots (AES-256-GCM Vault Protected)
CREATE TABLE IF NOT EXISTS public.rental_master_slots (
    id TEXT PRIMARY KEY,
    software_id TEXT NOT NULL REFERENCES public.rental_software_offers(id) ON DELETE CASCADE,
    account_label TEXT NOT NULL,
    masked_login_hint TEXT NOT NULL,
    encrypted_secret_payload TEXT,
    max_concurrent_sessions INTEGER NOT NULL DEFAULT 1,
    pc_cooldown_minutes INTEGER NOT NULL DEFAULT 360,
    supports_usb_bridge BOOLEAN NOT NULL DEFAULT false,
    bridge_host_label TEXT,
    annual_cost_xof NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    expires_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RENTED', 'OCCUPIED', 'COOLDOWN', 'MAINTENANCE', 'LOCKED_MAINTENANCE', 'LOCKED_ABUSE')),
    active_session_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    cooldown_ends_at TIMESTAMPTZ,
    total_rentals_count INTEGER NOT NULL DEFAULT 0,
    total_revenue_xof NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.25 Active & Historical License Rental Sessions (Escrow + Ephemeral Token + HWID Binding)
CREATE TABLE IF NOT EXISTS public.rental_sessions (
    id TEXT PRIMARY KEY,
    software_id TEXT NOT NULL REFERENCES public.rental_software_offers(id) ON DELETE CASCADE,
    software_name TEXT NOT NULL,
    slot_id TEXT NOT NULL,
    slot_label TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_email TEXT NOT NULL,
    user_role TEXT NOT NULL,
    duration_tier_id TEXT NOT NULL,
    duration_label TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    access_mode TEXT NOT NULL CHECK (access_mode IN ('CLOUD_USB_BRIDGE', 'POOL_DIRECT_LOGIN')),
    price_paid_xof NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    escrow_held_xof NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    escrow_status TEXT NOT NULL DEFAULT 'HELD' CHECK (escrow_status IN ('NONE', 'HELD', 'RELEASED', 'REFUNDED', 'FORFEITED')),
    early_checkout_bonus_xof NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    promo_code_used TEXT,
    promo_discount_xof NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    ephemeral_token TEXT NOT NULL,
    device_fingerprint_hash TEXT,
    preflight_checked BOOLEAN NOT NULL DEFAULT false,
    status TEXT NOT NULL DEFAULT 'READY_TO_START' CHECK (status IN ('READY_TO_START', 'ACTIVE', 'COMPLETED', 'EARLY_COMPLETED', 'REVOKED_ABUSE', 'EXPIRED', 'ADMIN_TERMINATED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    started_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    last_heartbeat_at TIMESTAMPTZ,
    extensions_count INTEGER NOT NULL DEFAULT 0,
    abuse_reason TEXT
);

-- 2.26 Rental Security Audit & Anti-Abuse Logs (Admin Only)
CREATE TABLE IF NOT EXISTS public.rental_security_logs (
    id TEXT PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    severity TEXT NOT NULL DEFAULT 'INFO' CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
    event_type TEXT NOT NULL,
    session_id TEXT,
    slot_id TEXT,
    user_id TEXT,
    user_name TEXT,
    software_name TEXT,
    message TEXT NOT NULL,
    ip_address TEXT
);

-- ==============================================================================
-- 3. SCHEMA MIGRATIONS (ENSURE MISSING COLUMNS ARE ADDED TO EXISTING TABLES)
-- ==============================================================================

-- 3.1 Profiles columns
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_orders_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_spent_xof NUMERIC(15, 2) DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS monthly_edl_downloads_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_download_month TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_code TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referred_by_user_id TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referred_by_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referral_earnings_xof NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referrals_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vip_cashback_balance_xof NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vip_total_earned_xof NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_orders_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_month TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_reward_claimed_month TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- 3.2 Services columns
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS category_label TEXT DEFAULT 'Service GSM';
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS estimated_time TEXT DEFAULT '1 - 15 minutes';
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS price_usd NUMERIC(10, 2) DEFAULT 0.00;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS requires_imei BOOLEAN DEFAULT false;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS requires_username BOOLEAN DEFAULT false;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS is_popular BOOLEAN DEFAULT false;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS success_rate NUMERIC(5, 2) DEFAULT 99.00;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS supported_models JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';

-- 3.3 Orders columns
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS device_model TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS provider_reference TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS result_data JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS estimated_completion_at TIMESTAMPTZ;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- 3.4 Transactions columns
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT 'WALLET';
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS provider_reference TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS crypto_amount_usd NUMERIC(10, 2);

-- 3.5 Software Licenses columns
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS category_label TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS activation_type TEXT DEFAULT 'AUTO_API';
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS wholesale_cost_xof NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS wholesale_cost_usd NUMERIC(10, 2) DEFAULT 0;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS validity_duration TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS device_count INT DEFAULT 1;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS assigned_provider_id TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS provider_name TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS available_stock INT DEFAULT 0;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS keys_vault JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS delivery_time TEXT DEFAULT 'Instantané (0-5 min)';
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS one_click_script_supported BOOLEAN DEFAULT false;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS powershell_template TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS official_download_url TEXT;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS is_popular BOOLEAN DEFAULT false;
ALTER TABLE public.software_licenses ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';

-- 3.6 Wholesale Providers columns
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS category_specialty TEXT DEFAULT 'ALL';
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS specialty_label TEXT;
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS username TEXT DEFAULT '';
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS api_key TEXT DEFAULT '';
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS api_secret TEXT DEFAULT '';
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS balance_usd NUMERIC(12, 2) DEFAULT 0.00;
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS ping_ms INT DEFAULT 20;
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS is_primary BOOLEAN DEFAULT false;
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.wholesale_providers ADD COLUMN IF NOT EXISTS badge_bg TEXT;

-- 3.7 Platform Settings columns (Fix for any pre-existing schemas)
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS platform_name TEXT DEFAULT 'NextGenUnlockGSM SaaS Core';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS support_phone TEXT DEFAULT '+229 97 00 11 22';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS support_email TEXT DEFAULT 'contact@nextgenunlockgsm.pro';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS feexpay_mode TEXT DEFAULT 'live';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS feexpay_api_key TEXT DEFAULT '';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS feexpay_shop_id TEXT DEFAULT '';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS exchange_rate_usd_to_xof NUMERIC(10, 2) DEFAULT 615.00;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS technician_discount_percent NUMERIC(5, 2) DEFAULT 15.00;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS default_currency TEXT DEFAULT 'XOF';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS server_status TEXT DEFAULT 'ONLINE';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS auto_execution_server BOOLEAN DEFAULT true;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS min_deposit_xof NUMERIC(10, 2) DEFAULT 500.00;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS crypto_payment_enabled BOOLEAN DEFAULT true;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS crypto_bonus_percent NUMERIC(5, 2) DEFAULT 5.00;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS crypto_wallet_bsc_address TEXT DEFAULT '0x71C...BScWallet';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS crypto_wallet_tron_address TEXT DEFAULT 'TRX...TronWallet';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS crypto_wallet_polygon_address TEXT DEFAULT '0x71C...PolyWallet';
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS crypto_exchange_rate_usd NUMERIC(10, 2) DEFAULT 615.00;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS advantage_settings JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.platform_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- 3.8 Knowledge Articles & Chat Messages extended columns
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS synonyms TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'MANUAL';
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS source_name TEXT;
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS hit_count INTEGER DEFAULT 0;

ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS session_id TEXT;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS sender_name TEXT;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS rag_used TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS is_unknown_flagged BOOLEAN DEFAULT false;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS hostility_flagged BOOLEAN DEFAULT false;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS analyzed_into_kb BOOLEAN DEFAULT false;
ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_sender_check;
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_sender_check CHECK (sender IN ('user', 'ai', 'human_agent', 'admin_human', 'system'));

-- 3.9 License Rental & Schematics Constraint Updates
ALTER TABLE public.schematics DROP CONSTRAINT IF EXISTS schematics_category_check;
ALTER TABLE public.schematics ADD CONSTRAINT schematics_category_check CHECK (category IN ('MOTHERBOARD', 'PINOUT_ISP', 'TESTPOINT', 'EDL_TESTPOINT', 'PCB_SCHEMATIC', 'ISP_PINOUT', 'DRIVERS_DA', 'FIREHOSE', 'VOLTAGE_BITMAP', 'COMPONENT_MAP'));

ALTER TABLE public.rental_master_slots DROP CONSTRAINT IF EXISTS rental_master_slots_status_check;
ALTER TABLE public.rental_master_slots ADD CONSTRAINT rental_master_slots_status_check CHECK (status IN ('AVAILABLE', 'RENTED', 'OCCUPIED', 'COOLDOWN', 'MAINTENANCE', 'LOCKED_MAINTENANCE', 'LOCKED_ABUSE'));

ALTER TABLE public.rental_sessions ADD COLUMN IF NOT EXISTS connection_option TEXT DEFAULT 'OPTION_B_CREDENTIALS';

ALTER TABLE public.rental_sessions DROP CONSTRAINT IF EXISTS rental_sessions_escrow_status_check;
ALTER TABLE public.rental_sessions ADD CONSTRAINT rental_sessions_escrow_status_check CHECK (escrow_status IN ('NONE', 'HELD', 'RELEASED', 'REFUNDED', 'FORFEITED'));

ALTER TABLE public.rental_sessions DROP CONSTRAINT IF EXISTS rental_sessions_status_check;
ALTER TABLE public.rental_sessions ADD CONSTRAINT rental_sessions_status_check CHECK (status IN ('READY_TO_START', 'ACTIVE', 'COMPLETED', 'EARLY_COMPLETED', 'REVOKED_ABUSE', 'EXPIRED', 'ADMIN_TERMINATED'));

-- ==============================================================================
-- 4. INDEXES FOR HIGH-PERFORMANCE QUERYING
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_services_category ON public.services(category);
CREATE INDEX IF NOT EXISTS idx_services_status ON public.services(status);
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_software_category ON public.software_licenses(category);
CREATE INDEX IF NOT EXISTS idx_schematics_brand ON public.schematics(brand);
CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON public.promo_codes(code);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_status ON public.chat_sessions(status);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated ON public.chat_sessions(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_alerts_unread ON public.admin_alerts(read, resolved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_behavior_last_event ON public.user_behavior_sessions(last_event_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_guides_audience ON public.user_guides(audience, category, sort_order);
CREATE INDEX IF NOT EXISTS idx_chat_expressions_active ON public.chat_expressions(is_active, priority DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_referral_code ON public.profiles(referral_code);
CREATE INDEX IF NOT EXISTS idx_referral_logs_referrer ON public.referral_logs(referrer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rental_slots_software ON public.rental_master_slots(software_id, status);
CREATE INDEX IF NOT EXISTS idx_rental_sessions_user ON public.rental_sessions(user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rental_sessions_slot ON public.rental_sessions(slot_id, status);
CREATE INDEX IF NOT EXISTS idx_rental_security_logs_ts ON public.rental_security_logs(timestamp DESC);

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.software_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wholesale_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schematics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_tutorials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_behavior_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_expressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_software_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_master_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_security_logs ENABLE ROW LEVEL SECURITY;

-- Drop prior policies to avoid conflict on re-run
DO $$ 
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN (SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public') 
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- Universal Read & Service Role Access Policies
CREATE POLICY "Public profiles read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Service role full profiles" ON public.profiles FOR ALL USING (true);

CREATE POLICY "Public services read" ON public.services FOR SELECT USING (true);
CREATE POLICY "Service role full services" ON public.services FOR ALL USING (true);

CREATE POLICY "Users and admin read orders" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Users insert orders" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Service role full orders" ON public.orders FOR ALL USING (true);

CREATE POLICY "Users and admin read tx" ON public.transactions FOR SELECT USING (true);
CREATE POLICY "Service role full tx" ON public.transactions FOR ALL USING (true);

CREATE POLICY "Public software read" ON public.software_licenses FOR SELECT USING (true);
CREATE POLICY "Service role full software" ON public.software_licenses FOR ALL USING (true);

CREATE POLICY "Public providers read" ON public.wholesale_providers FOR SELECT USING (true);
CREATE POLICY "Service role full providers" ON public.wholesale_providers FOR ALL USING (true);

CREATE POLICY "Public schematics read" ON public.schematics FOR SELECT USING (true);
CREATE POLICY "Service role full schematics" ON public.schematics FOR ALL USING (true);

CREATE POLICY "Public academy plans read" ON public.academy_plans FOR SELECT USING (true);
CREATE POLICY "Service role full academy plans" ON public.academy_plans FOR ALL USING (true);

CREATE POLICY "Public academy tutorials read" ON public.academy_tutorials FOR SELECT USING (true);
CREATE POLICY "Service role full academy tutorials" ON public.academy_tutorials FOR ALL USING (true);

CREATE POLICY "Public academy sub read" ON public.academy_subscriptions FOR SELECT USING (true);
CREATE POLICY "Service role full academy sub" ON public.academy_subscriptions FOR ALL USING (true);

CREATE POLICY "Public knowledge read" ON public.knowledge_articles FOR SELECT USING (true);
CREATE POLICY "Service role full knowledge" ON public.knowledge_articles FOR ALL USING (true);

CREATE POLICY "Public promo codes read" ON public.promo_codes FOR SELECT USING (true);
CREATE POLICY "Service role full promo codes" ON public.promo_codes FOR ALL USING (true);

CREATE POLICY "Public promo redemptions read" ON public.promo_redemptions FOR SELECT USING (true);
CREATE POLICY "Service role full promo redemptions" ON public.promo_redemptions FOR ALL USING (true);

CREATE POLICY "Public settings read" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "Service role full settings" ON public.platform_settings FOR ALL USING (true);

CREATE POLICY "Public chat read" ON public.chat_messages FOR SELECT USING (true);
CREATE POLICY "Public chat insert" ON public.chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Service role full chat" ON public.chat_messages FOR ALL USING (true);

CREATE POLICY "Public reviews read" ON public.admin_reviews FOR SELECT USING (true);
CREATE POLICY "Service role full reviews" ON public.admin_reviews FOR ALL USING (true);

CREATE POLICY "Public chat sessions read" ON public.chat_sessions FOR SELECT USING (true);
CREATE POLICY "Service role full chat sessions" ON public.chat_sessions FOR ALL USING (true);

CREATE POLICY "Public admin alerts read" ON public.admin_alerts FOR SELECT USING (true);
CREATE POLICY "Service role full admin alerts" ON public.admin_alerts FOR ALL USING (true);

CREATE POLICY "Public behavior read" ON public.user_behavior_sessions FOR SELECT USING (true);
CREATE POLICY "Service role full behavior" ON public.user_behavior_sessions FOR ALL USING (true);

CREATE POLICY "Public guides read" ON public.user_guides FOR SELECT USING (true);
CREATE POLICY "Service role full guides" ON public.user_guides FOR ALL USING (true);

CREATE POLICY "Public chat expressions read" ON public.chat_expressions FOR SELECT USING (true);
CREATE POLICY "Service role full chat expressions" ON public.chat_expressions FOR ALL USING (true);

CREATE POLICY "Public referral logs read" ON public.referral_logs FOR SELECT USING (true);
CREATE POLICY "Service role full referral logs" ON public.referral_logs FOR ALL USING (true);

CREATE POLICY "Public rental offers read" ON public.rental_software_offers FOR SELECT USING (true);
CREATE POLICY "Service role full rental offers" ON public.rental_software_offers FOR ALL USING (true);

CREATE POLICY "Service role full rental slots" ON public.rental_master_slots FOR ALL USING (true);
CREATE POLICY "Users and admin rental sessions" ON public.rental_sessions FOR ALL USING (true);
CREATE POLICY "Service role full rental security logs" ON public.rental_security_logs FOR ALL USING (true);

-- ==============================================================================
-- 5. REAL PRODUCTION DATA SEEDING (DONNÉES GSM AUTHENTIQUES)
-- ==============================================================================

-- 5.1 Real Production Administrator
INSERT INTO public.profiles (id, name, email, phone, role, wallet_balance, company, status, permissions, total_orders_count, total_spent_xof)
VALUES 
(
    'usr_admin_001',
    'Admin Superviseur NextGenUnlockGSM',
    'admin@nextgenunlockgsm.pro',
    '+229 90 00 00 01',
    'admin',
    0.00,
    'Direction Technique NextGenUnlockGSM',
    'ACTIVE',
    '{"canAccessWholesalePrices": true, "canAccessDirectUnlockApi": true, "canCheckImeiUnlimited": true, "canDownloadFirmware": true, "canManageRag": true, "canValidateOrders": true, "canManageUsers": true, "canAdjustBalances": true, "canManageServices": true, "canViewFinancials": true, "hasOverdraftCredit": true}'::jsonb,
    0,
    0.00
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    company = EXCLUDED.company,
    permissions = EXCLUDED.permissions;

-- 5.2 Real GSM Official Services Catalogue
INSERT INTO public.services (id, name, category, category_label, brand, description, estimated_time, price_xof, price_usd, requires_imei, requires_username, is_popular, success_rate, supported_models, instructions, status)
VALUES
(
    'srv_ut_3m',
    'UnlockTool Activation Digitale 3 Mois',
    'LICENSES',
    'Licences Logicielles',
    'UnlockTool',
    'Activation officielle directe sur le serveur UnlockTool. Déblocage FRP Samsung, Xiaomi EDL, MTK & Qualcomm.',
    '1 - 5 minutes (Auto)',
    14000.00,
    22.50,
    false,
    true,
    true,
    99.8,
    '["Xiaomi", "Samsung", "Oppo", "Vivo", "Realme", "Tecno", "Infinix", "Huawei", "Apple"]'::jsonb,
    'Renseignez votre Username officiel unlocktool.net (pas d''adresse email). L''activation est transmise au serveur par API instantanément.',
    'ACTIVE'
),
(
    'srv_ut_6m',
    'UnlockTool Activation Digitale 6 Mois',
    'LICENSES',
    'Licences Logicielles',
    'UnlockTool',
    'Activation officielle 6 mois illimitée UnlockTool. Déblocages Samsung Knox, Xiaomi Mi Account, Spreadtrum, MTK bypass.',
    '1 - 5 minutes (Auto)',
    23000.00,
    37.00,
    false,
    true,
    false,
    99.8,
    '["Xiaomi", "Samsung", "Oppo", "Vivo", "Realme", "Tecno", "Infinix", "Huawei", "Apple"]'::jsonb,
    'Saisissez votre Username exact déjà enregistré sur unlocktool.net.',
    'ACTIVE'
),
(
    'srv_ut_12m',
    'UnlockTool Activation Digitale 12 Mois (PRO)',
    'LICENSES',
    'Licences Logicielles',
    'UnlockTool',
    'Licence officielle 1 an complet UnlockTool. Le meilleur rapport rentabilité pour ateliers GSM professionnels.',
    '1 - 5 minutes (Auto)',
    35000.00,
    56.00,
    false,
    true,
    true,
    99.9,
    '["Xiaomi", "Samsung", "Oppo", "Vivo", "Realme", "Tecno", "Infinix", "Huawei", "Apple"]'::jsonb,
    'Saisissez votre Username officiel unlocktool.net.',
    'ACTIVE'
),
(
    'srv_chm_pro',
    'Chimera Tool PRO 1 An (Toutes Marques)',
    'LICENSES',
    'Licences Logicielles',
    'Chimera Tool',
    'Activation Chimera Tool PRO 12 mois. Réparation IMEI Samsung, Huawei Cert, LG, MTK, Qualcomm et BlackBerry.',
    '5 - 15 minutes',
    85000.00,
    138.00,
    false,
    true,
    true,
    99.5,
    '["Samsung", "Huawei", "Xiaomi", "Motorola", "Qualcomm", "MTK"]'::jsonb,
    'Renseignez votre identifiant Chimera Tool enregistré sur chimeratool.com.',
    'ACTIVE'
),
(
    'srv_pandora',
    'Pandora Box Tool Digital Online 1 An',
    'LICENSES',
    'Licences Logicielles',
    'Pandora Box',
    'Activation digitale 1 an sans dongle physique. Spécialiste MTK, Unisoc/Spreadtrum, ZTE, Tecno, Infinix, Itel.',
    '5 - 30 minutes',
    42000.00,
    68.00,
    false,
    true,
    false,
    99.0,
    '["Tecno", "Infinix", "Itel", "Samsung", "Xiaomi", "ZTE"]'::jsonb,
    'Saisissez votre login Pandora Box enregistré.',
    'ACTIVE'
),
(
    'srv_frp_sam_mtp',
    'Samsung FRP Knox All Android (11/12/13/14) 1-Click',
    'FRP_RESET',
    'Réinitialisation FRP',
    'Samsung',
    'Suppression instantanée compte Google FRP sur tous modèles Samsung via Test Mode (*#0*# ou Appel d''urgence).',
    'Instantané (1 - 3 min)',
    3500.00,
    5.70,
    true,
    false,
    true,
    98.5,
    '["Galaxy S24", "S23", "S22", "S21", "S20", "A55", "A54", "A35", "A25", "A15", "A05", "Z Fold", "Z Flip"]'::jsonb,
    'Allumez le Samsung sur l''écran de bienvenue FRP. Tapez Appel d''urgence > composez *#0*#. Connectez en USB.',
    'ACTIVE'
),
(
    'srv_frp_mi_server',
    'Xiaomi Mi Account Server Clean Unlink (Auth EDL)',
    'FRP_RESET',
    'Réinitialisation FRP',
    'Xiaomi',
    'Suppression officielle permanente compte Mi Cloud sur serveurs Xiaomi. Débloque le verrouillage mondial Clean.',
    '30 min - 4 heures',
    12500.00,
    20.30,
    true,
    false,
    true,
    96.0,
    '["Redmi Note 13/12/11", "Xiaomi 14/13/12", "Poco X6/X5/F5", "Mi 11/10"]'::jsonb,
    'Soumettez le code de déverrouillage affiché sur l''écran verrouillé (Lock Code à 12 caractères) ou l''IMEI 1.',
    'ACTIVE'
),
(
    'srv_chk8_signal',
    'Checkm8 iPhone Signal & Network Bypass (iOS 12 à 16)',
    'ICLOUD',
    'Bypass iCloud',
    'Apple',
    'Bypass iCloud Hello Screen avec réseau actif (Appels GSM, 4G/LTE, SMS, iMessage, FaceTime, Notifications push).',
    '10 - 20 minutes',
    18500.00,
    30.00,
    true,
    false,
    true,
    99.2,
    '["iPhone X", "iPhone 8/8 Plus", "iPhone 7/7 Plus", "iPhone 6s/SE 1st", "iPad 5/6/7", "iPad Pro 10.5"]'::jsonb,
    'Enregistrement de l''ECID ou IMEI sur la base officielle Checkm8. Téléchargez ensuite le logiciel client Mac/Windows pour finaliser.',
    'ACTIVE'
),
(
    'srv_icloud_openmenu',
    'iCloud FMI OFF Clean Open Menu (Proxy Token)',
    'ICLOUD',
    'Bypass iCloud',
    'Apple',
    'Suppression permanente Localiser Mon iPhone (FMI OFF) pour appareils avec menu accessible et stockage iCloud actif.',
    '5 - 15 minutes',
    9500.00,
    15.50,
    true,
    false,
    false,
    97.8,
    '["iPhone 15/14/13/12/11/XS/XR", "Tous modèles iOS 14 - 18"]'::jsonb,
    'L''appareil doit être déverrouillé avec écran d''accueil fonctionnel et pouvoir ouvrir Réglages > Nom.',
    'ACTIVE'
),
(
    'srv_net_orange_fr',
    'Orange France iPhone Déblocage Réseau Officiel IMEI',
    'CARRIER_UNLOCK',
    'Déblocage Réseau',
    'Apple',
    'Désimlockage usine permanent tous modèles iPhone bloqués sur Orange / Sosh France. Fonctionne avec toute carte SIM.',
    '1 - 24 heures',
    15000.00,
    24.50,
    true,
    false,
    false,
    99.0,
    '["Tous les modèles iPhone (iPhone 6 à iPhone 16 Pro Max)"]'::jsonb,
    'Assurez-vous que l''iPhone est bien bloqué sur Orange France et clean (non déclaré volé).',
    'ACTIVE'
),
(
    'srv_net_att_clean',
    'AT&T USA iPhone & Android Factory Unlock (Clean IMEI)',
    'CARRIER_UNLOCK',
    'Déblocage Réseau',
    'Multi-marques',
    'Déblocage officiel permanent opérateurs AT&T États-Unis pour appareils en règle (Out of contract / Clean IMEI).',
    '1 - 48 heures',
    9500.00,
    15.50,
    true,
    false,
    true,
    98.0,
    '["iPhone", "Samsung", "Motorola", "Google Pixel"]'::jsonb,
    'Vérifiez au préalable le statut Clean de l''IMEI via notre vérificateur GSMA.',
    'ACTIVE'
),
(
    'srv_chk_gsma_bl',
    'Vérification Officielle GSMA Blacklist & Stolen Status',
    'IMEI_CHECKS',
    'Diagnostic & IMEI Checks',
    'Multi-marques',
    'Interrogation en temps réel de la base mondiale GSMA : statut Clean, Perdu, Volé ou Facture impayée opérateur.',
    'Instantané (30 sec)',
    1200.00,
    1.95,
    true,
    false,
    true,
    100.0,
    '["Tous téléphones GSM mondiaux (15 chiffres IMEI)"]'::jsonb,
    'Saisissez le numéro IMEI à 15 chiffres obtenu en tapant *#06#.',
    'ACTIVE'
),
(
    'srv_chk_apple_carrier',
    'Diagnostic Apple GSMA : Opérateur + Simlock + iCloud FMI',
    'IMEI_CHECKS',
    'Diagnostic & IMEI Checks',
    'Apple',
    'Rapport officiel complet serveurs Apple : Opérateur d''origine, statut SIM Lock, iCloud ON/OFF et statut Clean/Lost.',
    'Instantané (1 - 2 min)',
    1800.00,
    2.90,
    true,
    false,
    true,
    100.0,
    '["Tous modèles iPhone, iPad et Apple Watch"]'::jsonb,
    'Renseignez l''IMEI ou le Numéro de Série (Serial Number) de l''appareil Apple.',
    'ACTIVE'
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    price_xof = EXCLUDED.price_xof,
    price_usd = EXCLUDED.price_usd,
    estimated_time = EXCLUDED.estimated_time,
    description = EXCLUDED.description,
    instructions = EXCLUDED.instructions;

-- 5.3 Real Software Licenses & Digital Product Keys
INSERT INTO public.software_licenses (id, name, category, category_label, brand, description, activation_type, price_xof, price_usd, wholesale_cost_xof, wholesale_cost_usd, validity_duration, device_count, assigned_provider_id, provider_name, available_stock, delivery_time, instructions, one_click_script_supported, powershell_template, official_download_url, is_popular, status)
VALUES
(
    'soft_win11_pro_retail',
    'Windows 11 Professionnel (Clé Retail / OEM Digitale)',
    'OS_WINDOWS',
    'Systèmes d''Exploitation',
    'Microsoft',
    'Clé d''activation officielle 25 caractères pour Windows 11 Pro 64-bit. Déverrouille BitLocker, Hyper-V, Sandbox et toutes les fonctionnalités professionnelles.',
    'AUTO_API',
    12500.00,
    20.00,
    6500.00,
    10.50,
    'À vie (Perpétuelle)',
    1,
    'prov_codeswholesale',
    'CodesWholesale B2B API',
    42,
    'Instantané (1-3 min)',
    'Ouvrez Paramètres > Système > Activation > Modifier la clé de produit et saisissez votre clé à 25 caractères.',
    true,
    'irm https://get.activated.win | iex',
    'https://www.microsoft.com/software-download/windows11',
    true,
    'ACTIVE'
),
(
    'soft_office_2024_pro',
    'Microsoft Office 2024 Professionnel Plus (Bind Account)',
    'OFFICE_SUITES',
    'Suites Bureautiques',
    'Microsoft',
    'Licence officielle perpétuelle Office 2024 Pro Plus liée à votre compte Microsoft (Word, Excel, PowerPoint, Outlook, Access, Publisher, OneNote).',
    'AUTO_API',
    18000.00,
    29.00,
    9500.00,
    15.50,
    'À vie (Liée au Compte Microsoft)',
    1,
    'prov_codeswholesale',
    'CodesWholesale B2B API',
    28,
    'Instantané (1-3 min)',
    'Rendez-vous sur setup.office.com, connectez votre compte Microsoft et entrez la clé de produit pour télécharger.',
    true,
    'irm https://get.activated.win | iex',
    'https://setup.office.com',
    true,
    'ACTIVE'
),
(
    'soft_kaspersky_plus_3d',
    'Kaspersky Plus 2026 (3 Postes / 1 An)',
    'ANTIVIRUS',
    'Cybersécurité & Antivirus',
    'Kaspersky Lab',
    'Protection complète anti-malware, anti-ransomware, VPN illimité et gestionnaire de mots de passe pour 3 appareils (PC, Mac, Android, iOS).',
    'AUTO_API',
    16500.00,
    27.00,
    8000.00,
    13.00,
    '1 An (365 Jours)',
    3,
    'prov_kaspersky_hub',
    'Kaspersky & ESET Security OEM Hub',
    19,
    'Instantané (1-3 min)',
    'Téléchargez l''application sur my.kaspersky.com et activez le code dans l''onglet Activation.',
    false,
    NULL,
    'https://www.kaspersky.fr/downloads',
    true,
    'ACTIVE'
),
(
    'soft_adobe_cc_12m',
    'Adobe Creative Cloud Toutes Applications (12 Mois)',
    'GRAPHICS_DESIGN',
    'Création Graphique & Multimédia',
    'Adobe Inc.',
    'Accès officiel complet à Photoshop, Illustrator, Premiere Pro, After Effects, InDesign, Acrobat Pro DC + 100 Go Cloud Storage.',
    'AUTO_API',
    120000.00,
    195.00,
    75000.00,
    122.00,
    '12 Mois (1 An)',
    2,
    'prov_kinguin',
    'Kinguin Merchant Direct API',
    8,
    '5 - 15 minutes',
    'Le code de rédemption est activable sur redeem.adobe.com avec votre adresse email Adobe ID.',
    false,
    NULL,
    'https://creativecloud.adobe.com',
    false,
    'ACTIVE'
),
(
    'soft_idm_lifetime',
    'Internet Download Manager (IDM) Licence Officielle À Vie',
    'PRODUCTIVITY',
    'Productivité & Outils',
    'Tonec Inc.',
    'Accélérateur de téléchargement n°1 au monde avec reprise automatique et intégration multi-navigateurs Chrome/Firefox/Edge.',
    'AUTO_API',
    15000.00,
    24.50,
    7500.00,
    12.00,
    'À vie (Mises à jour 3 ans incluses)',
    1,
    'prov_codeswholesale',
    'CodesWholesale B2B API',
    50,
    'Instantané (1 min)',
    'Téléchargez la dernière version sur internetdownloadmanager.com, cliquez sur Enregistrement et entrez votre clé.',
    false,
    NULL,
    'https://www.internetdownloadmanager.com/download.html',
    true,
    'ACTIVE'
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    price_xof = EXCLUDED.price_xof,
    price_usd = EXCLUDED.price_usd,
    wholesale_cost_xof = EXCLUDED.wholesale_cost_xof,
    available_stock = EXCLUDED.available_stock;

-- 5.4 Real Wholesale Providers Gateways & Factory Direct APIs
INSERT INTO public.wholesale_providers (id, name, slug, category_specialty, specialty_label, api_url, username, api_key, api_secret, status, balance_usd, ping_ms, is_primary, description, badge_bg)
VALUES
(
    'prov_codeswholesale',
    'CodesWholesale B2B API',
    'codeswholesale',
    'SOFTWARE_LICENSES',
    'Grossiste N°1 Windows, Office, Antivirus & Jeux',
    'https://api.codeswholesale.com/v2',
    '',
    '',
    '',
    'CONNECTED',
    1240.50,
    16,
    true,
    'Leader européen B2B connecté directement aux distributeurs d''usines. Délivrance instantanée de clés OEM et Retail en REST API.',
    'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
),
(
    'prov_kinguin',
    'Kinguin Merchant Direct API',
    'kinguin',
    'SOFTWARE_LICENSES',
    'Grossiste Digital Global & Clés Électroniques',
    'https://gateway.kinguin.net/esa/api/v1',
    '',
    '',
    '',
    'CONNECTED',
    890.00,
    22,
    false,
    'Plateforme mondiale d''approvisionnement d''usines en clés numériques logicielles avec dispatch automatique sans friction.',
    'bg-orange-500/20 text-orange-300 border-orange-500/40'
),
(
    'prov_microsoft_csp',
    'Microsoft CSP Direct Tier-1 (TD SYNNEX / Ingram)',
    'microsoft_csp',
    'SOFTWARE_LICENSES',
    'Canal Officiel Microsoft Cloud & Perpétuel',
    'https://api.partnercenter.microsoft.com/v1',
    '',
    '',
    '',
    'CONNECTED',
    3500.00,
    14,
    false,
    'Distributeur officiel agréé pour les souscriptions Microsoft 365, Windows Enterprise et licences perpétuelles d''entreprises.',
    'bg-blue-500/20 text-blue-300 border-blue-500/40'
),
(
    'prov_kaspersky_hub',
    'Kaspersky & ESET Security OEM Hub',
    'kaspersky_oem',
    'SOFTWARE_LICENSES',
    'Grossiste Licences Antivirus Afrique & Global',
    'https://b2b-licensing.kaspersky-partner.net/api/v1',
    '',
    '',
    '',
    'CONNECTED',
    450.00,
    28,
    false,
    'Pool de distribution grossiste pour les antivirus Kaspersky, ESET, Bitdefender à tarifs négociés pour la zone Afrique/Monde.',
    'bg-teal-500/20 text-teal-300 border-teal-500/40'
),
(
    'prov_unlocktool',
    'UnlockTool Official Server API',
    'unlocktool',
    'LICENSES',
    'Serveur Officiel UnlockTool (FRP, EDL, Mi Account, MTK)',
    'https://api.unlocktool.net/v1/auth/reseller',
    '',
    '',
    '',
    'CONNECTED',
    2150.00,
    19,
    true,
    'Serveur officiel d''usine UnlockTool pour activation instantanée 3, 6 et 12 mois sans délai.',
    'bg-amber-500/20 text-amber-300 border-amber-500/40'
),
(
    'prov_chimera',
    'Chimera Tool Factory API',
    'chimera',
    'LICENSES',
    'Serveur Officiel Chimera (Samsung, Huawei, MTK, Qualcomm)',
    'https://chimeratool.com/api/reseller/v2',
    '',
    '',
    '',
    'CONNECTED',
    1680.00,
    25,
    false,
    'Connexion directe API d''usine pour activations Chimera Tool PRO, Samsung et crédits serveurs.',
    'bg-red-500/20 text-red-300 border-red-500/40'
),
(
    'prov_pandora',
    'Pandora Box Tool Digital Online API',
    'pandora',
    'LICENSES',
    'Serveur Officiel Pandora (Tecno, Infinix, MTK, Unisoc)',
    'https://api.pandora-box.org/v1/licenses',
    '',
    '',
    '',
    'CONNECTED',
    790.00,
    34,
    false,
    'Activation digitale 1 an sans dongle physique dédiée aux réparations processeurs MTK & Spreadtrum.',
    'bg-violet-500/20 text-violet-300 border-violet-500/40'
),
(
    'prov_halabtech',
    'HalabTech Direct Reseller API',
    'halabtech',
    'LICENSES',
    'Hub Grossiste Licences GSM & Support Fichiers',
    'https://api.halabtech.com/v1/reseller',
    '',
    '',
    '',
    'CONNECTED',
    1850.00,
    24,
    true,
    'Grossiste officiel d''usine pour les licences SamFw, Borneo Schematics, Octoplus, UMT, EFT Dongle et fichiers certifiés.',
    'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
),
(
    'prov_gsmserver',
    'GSMServer DHRU Fusion Central API',
    'gsmserver',
    'FRP_RESET',
    'Serveur Central Déblocage FRP, Mi Account & IMEI Checks',
    'https://api.gsmserver.com/v3/dhru',
    '',
    '',
    '',
    'CONNECTED',
    620.00,
    31,
    true,
    'Serveur DHRU certifié pour suppression Mi Account, FRP Samsung Knox et routage mondial des commandes GSM.',
    'bg-purple-500/20 text-purple-300 border-purple-500/40'
),
(
    'prov_checkm8',
    'Checkm8 & iRemove Official Server API',
    'checkm8',
    'ICLOUD',
    'Serveur Officiel Bypass iCloud avec Signal GSM & MDM',
    'https://api.checkm8.info/v2/orders',
    '',
    '',
    '',
    'CONNECTED',
    940.00,
    27,
    false,
    'Serveur officiel d''enregistrement d''ECID/IMEI pour bypass iCloud iOS avec réseau GSM actif et notifications.',
    'bg-sky-500/20 text-sky-300 border-sky-500/40'
),
(
    'prov_carrier_gateway',
    'US & Europe Direct Carrier Factory Unlock API',
    'carrier_gateway',
    'CARRIER_UNLOCK',
    'Passerelle Déblocage Réseau Opérateurs (AT&T, Orange, T-Mobile)',
    'https://api.carrier-unlock-hub.com/v1/requests',
    '',
    '',
    '',
    'CONNECTED',
    1420.00,
    38,
    false,
    'Déblocage officiel permanent base usine pour opérateurs Orange France, AT&T USA, T-Mobile, Verizon et SFR.',
    'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
),
(
    'prov_gsma_central',
    'GSMArena & GSMA Worldwide Blacklist API',
    'gsma_central',
    'IMEI_CHECKS',
    'Diagnostic GSMA Blacklist, iCloud FMI & Opérateur en Temps Réel',
    'https://api.gsma-check.pro/v1/imei-report',
    '',
    '',
    '',
    'CONNECTED',
    310.00,
    12,
    false,
    'Interrogation instantanée de la base mondiale GSMA : statut Clean/Lost/Stolen, statut iCloud FMI et opérateur d''origine.',
    'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    category_specialty = EXCLUDED.category_specialty,
    specialty_label = EXCLUDED.specialty_label,
    api_url = EXCLUDED.api_url,
    description = EXCLUDED.description,
    badge_bg = EXCLUDED.badge_bg;

-- 5.5 Real GSM Schematics & Hardware Pinouts
INSERT INTO public.schematics (id, brand, model, title, category, description, preview_image_url, schematic_pdf_url, soc_chipset, file_size_mb, is_vip_only, views_count, downloads_count, tags)
VALUES
(
    'sch_sam_s23_ultra',
    'Samsung',
    'Galaxy S23 Ultra (SM-S918B)',
    'Schéma Carte Mère & Voltage Bitmap S23 Ultra',
    'MOTHERBOARD',
    'Schéma complet haute définition : circuits de charge PMIC, réseau 5G RF et lignes d''alimentation CPU Snapdragon 8 Gen 2.',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    'https://schematics.nextgenunlockgsm.pro/pdf/samsung_s23_ultra_schematic.pdf',
    'Snapdragon 8 Gen 2 (SM8550-AC)',
    3.8,
    false,
    1420,
    630,
    ARRAY['samsung', 's23 ultra', 'motherboard', 'pmic', 'snapdragon']
),
(
    'sch_iphone_15_pro_max',
    'Apple',
    'iPhone 15 Pro Max (A3106)',
    'Pinout ISP & Lignes d''Alimentation A17 Pro',
    'PINOUT_ISP',
    'Tracé des points de test ISP NAND NVMe, contrôleur USB-C Type C et circuit de charge sans fil MagSafe.',
    'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
    'https://schematics.nextgenunlockgsm.pro/pdf/apple_iphone15promax_isp.pdf',
    'Apple A17 Pro (3nm)',
    4.5,
    true,
    2890,
    1150,
    ARRAY['apple', 'iphone 15 pro max', 'isp', 'nand', 'a17 pro']
),
(
    'sch_redmi_note_13_pro',
    'Xiaomi',
    'Redmi Note 13 Pro 5G',
    'Testpoint EDL 9008 & Points de Flashage',
    'TESTPOINT',
    'Emplacement précis des deux points dorés EDL Testpoint pour déblocage Mi Account et unbrick Qualcomm.',
    'https://images.unsplash.com/photo-1588508065123-287b28e013da?auto=format&fit=crop&w=800&q=80',
    'https://schematics.nextgenunlockgsm.pro/pdf/xiaomi_redminote13pro_testpoint.pdf',
    'Snapdragon 7s Gen 2',
    2.1,
    false,
    3120,
    1840,
    ARRAY['xiaomi', 'redmi note 13 pro', 'edl', 'testpoint', 'qualcomm']
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description;

-- 5.6 Real GSM Academy Plans & Masterclasses
INSERT INTO public.academy_plans (id, title, duration_type, duration_days, price_xof, description, features, is_popular, is_active)
VALUES
(
    'plan_pass_mensuel',
    'Pass Découverte Mensuel',
    'MONTHLY',
    30,
    15000.00,
    'Accès illimité pendant 30 jours à tous les cours PDF, tutoriels vidéo et schémas d''ateliers.',
    '["Accès illimité à tous les guides PDF", "Schémas de cartes mères téléchargeables", "Support technique priorité standard", "Certificat de participation en fin de module"]'::jsonb,
    false,
    true
),
(
    'plan_pass_annuel_pro',
    'Abonnement Annuel Master PRO',
    'ANNUAL',
    365,
    95000.00,
    'La formation intégrale pour techniciens GSM d''élite avec mise à jour hebdomadaire des protocoles de sécurité 2026.',
    '["Tous les cours & masterclasses vidéo HD", "Base complète des schémas PCB & Pinouts ISP", "Accès prioritaire direct aux ingénieurs par WhatsApp & Chat", "Remise permanente de 10% sur tous les services de déblocage", "Certificat d''Excellence Professionnel"]'::jsonb,
    true,
    true
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    price_xof = EXCLUDED.price_xof,
    description = EXCLUDED.description;

INSERT INTO public.academy_tutorials (id, title, description, category, difficulty, pdf_url, thumbnail_url, duration_minutes, file_size_mb, views_count, author_name)
VALUES
(
    'tut_sam_frp_mastery',
    'Masterclass : Déblocage FRP Samsung Sécurités 2026',
    'Guide technique exhaustif sur le contournement des protections Knox et Google FRP sur Android 13/14/15 via Test Mode et protocoles MTP.',
    'Samsung & Android',
    'Intermédiaire',
    'https://academy.nextgenunlockgsm.pro/pdf/samsung_frp_masterclass_2026.pdf',
    'https://images.unsplash.com/photo-1580910051074-3eb694886505?auto=format&fit=crop&w=800&q=80',
    45,
    12.4,
    3840,
    'Ing. Koffi Mensah - Formateur Référent'
),
(
    'tut_microsoldering_isp',
    'Micro-Soudure & Extraction Données ISP eMMC / UFS',
    'Manuel pas-à-pas pour souder des fils fins (0.02mm) sur les lignes CLK, CMD, DAT0 et alimentations VCC/VCCQ pour unbrick matériel.',
    'Micro-Soudure & Hardware',
    'Avancé',
    'https://academy.nextgenunlockgsm.pro/pdf/microsoldering_isp_guide.pdf',
    'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    60,
    18.2,
    2190,
    'Direction Technique NextGen'
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description;

-- 5.7 Knowledge Base SOPs for AI RAG
INSERT INTO public.knowledge_articles (id, title, category, content, tags, verified)
VALUES
(
    'kb_unlocktool_activation',
    'Procédure d''activation officielle UnlockTool (3, 6, 12 Mois)',
    'Licences & Outils',
    'Guide étape par étape pour recevoir et activer votre licence UnlockTool :
1. Créez un compte gratuit sur le portail officiel https://unlocktool.net si vous ne possédez pas encore d''identifiant.
2. Choisissez la formule souhaitée sur NextGenUnlockGSM (3 mois, 6 mois ou 12 mois PRO).
3. Entrez votre USERNAME officiel dans le champ requis. Attention : NE PAS saisir votre adresse email, uniquement le USERNAME enregistré.
4. Validez le paiement par votre Solde Portefeuille ou Feexpay Mobile Money (MTN, Moov, Orange, Wave).
5. Notre API connectée aux serveurs de licence valide votre compte sous 1 à 5 minutes 24h/24.',
    ARRAY['unlocktool', 'licence', 'activation', 'username', 'outil'],
    true
),
(
    'kb_samsung_frp_mtp',
    'Guide Réinitialisation Samsung FRP Knox MTP (All Android 11/12/13/14)',
    'Procédures FRP',
    'Procédure technique pour contourner le verrouillage Google FRP sur Samsung :
1. Allumez le smartphone Samsung sur l''écran de démarrage "Bienvenue".
2. Cliquez en bas à gauche sur "Appel d''urgence".
3. Composez le code d''accès au mode de test usine : *#0*# (ou *#06# pour afficher l''IMEI).
4. Un écran blanc avec des carreaux de test de capteurs doit s''afficher (Factory Test Mode).
5. Connectez le smartphone au PC avec un câble USB de bonne qualité.
6. Lancez votre logiciel (UnlockTool ou SamFW) et sélectionnez "Remove FRP MTP (Security 2024)".
7. Acceptez le pop-up d''autorisation Débogage USB (ADB) sur l''écran du téléphone.
8. Le téléphone redémarre débloqué directement sur le menu d''accueil.',
    ARRAY['samsung', 'frp', 'knox', 'mtp', 'test mode', 'adb'],
    true
),
(
    'kb_refund_policy',
    'Politique Officielle de Remboursement et Garantie NextGenUnlockGSM',
    'Garanties & Support',
    'Chez NextGenUnlockGSM, la sécurité financière des techniciens est garantie à 100% :
1. Si un service de déblocage réseau ou vérification IMEI est rejeté par le serveur mondial (ex: IMEI non éligible, opérateur incompatible), le montant est 100% RECRÉDITÉ AUTOMATIQUEMENT sur votre portefeuille en moins de 60 secondes.
2. Pour les licences logicielles (UnlockTool, Chimera, etc.) : une fois validées sur les serveurs officiels avec un identifiant valide, elles ne sont pas remboursables par les éditeurs de logiciels. Veillez à vérifier scrupuleusement l''orthographe de votre Username avant soumission.
3. Support technique réactif 7j/7 par Chatbot IA vectoriel et escalade vers opérateur ingénieur en direct.',
    ARRAY['garantie', 'remboursement', 'politique', 'portefeuille', 'securite'],
    true
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    content = EXCLUDED.content;

-- 5.8 Platform Settings Singleton
INSERT INTO public.platform_settings (id, platform_name, support_phone, support_email, feexpay_mode, default_currency, exchange_rate_usd_to_xof, technician_discount_percent, server_status, auto_execution_server, min_deposit_xof, crypto_payment_enabled, crypto_bonus_percent)
VALUES 
(
    'primary',
    'NextGenUnlockGSM SaaS Core',
    '+229 97 00 11 22',
    'contact@nextgenunlockgsm.pro',
    'live',
    'XOF',
    615.00,
    15.00,
    'ONLINE',
    true,
    500.00,
    true,
    5.00
)
ON CONFLICT (id) DO UPDATE SET
    platform_name = EXCLUDED.platform_name,
    support_phone = EXCLUDED.support_phone,
    support_email = EXCLUDED.support_email,
    server_status = EXCLUDED.server_status;

-- 5.9 Dictionnaire Dynamique des Expressions, Salutations & Politesse Chat
INSERT INTO public.chat_expressions (id, category, category_label, expressions, context_explanation, response_template, suggested_chips, priority, is_active, is_system_default, usage_count)
VALUES
(
  'expr_greeting_morning_day',
  'GREETING',
  'Salutations d’usage & Abréviations (Matin / Journée)',
  '["bonjour","bjr","bj","bjour","bonjoure","bonjr","bonjour a vous","bonjour a tous","bonjour l equipe","bonjour equipe","bonjour admin","bonjour monsieur","bonjour madame","salut","slt","slu","sltu","salutations","coucou","cc","kiko","kikou","hello","helo","hlo","hi","hey","yo","wesh","allo","bon matin","bonne journee","re","rebonjour","salam","slm","asalam","assalam","assalamou alaykoum","salam aleikoum","salam alaykoum","good morning","gm","good afternoon","hola","buenos dias","bom dia","ola","oi","مرحبا","السلام عليكم","صباح الخير"]'::jsonb,
  'L’utilisateur ouvre la discussion avec une salutation complète ou abrégée (ex. bjr, slt, cc, salam, hello, gm). Contexte : accueil initial chaleureux, poli et professionnel, présentant brièvement les capacités du Conseiller 24/7 (IMEI, déblocage, licences, solde, schémas) et orientant selon le besoin.',
  'Bonjour **{userName}** et bienvenue sur **{platformName}** ! 👋

Je suis votre **Conseiller Technicien & Clientèle 24/7**. Comment puis-je vous aider aujourd’hui ?

- 🔍 **Diagnostic IMEI gratuit (`*#06#`)**
- 🔓 **Déblocage Réseau, FRP Google & iCloud** *(Garantie 100 % Remboursé si rejet)*
- 🔑 **Licences & Logiciels** *(UnlockTool, Chimera, Windows, Office + Décodeur CID)*
- 💳 **Recharge Mobile Money / Cartes / Crypto USDT (+{cryptoBonus}%)** ou suivi de **votre compte**',
  '["🔍 Vérifier gratuitement un IMEI","🔓 Tarifs déblocage & services","🔑 Licences & Logiciels","💳 Comment recharger mon solde ?"]'::jsonb,
  100,
  true,
  true,
  0
),
(
  'expr_greeting_evening',
  'EVENING_GREETING',
  'Salutations du Soir & Abréviations',
  '["bonsoir","bsr","bs","bsoir","bonsoire","bonsoir a vous","bonsoir a tous","bonsoir l equipe","good evening","ge","buenas tardes","buenas noches","boa noite","boa tarde","مساء الخير"]'::jsonb,
  'L’utilisateur salue en fin de journée ou en soirée (ex. bonsoir, bsr, bsoir, good evening). Contexte : salutation de soirée chaleureuse rappelant que les serveurs automatiques, le rechargement et le support 24/7 restent actifs même la nuit.',
  'Bonsoir **{userName}** et bienvenue sur **{platformName}** ! 🌙

Nos serveurs automatiques et notre assistance **24h/24 et 7j/7** sont pleinement opérationnels ce soir. Dites-moi ce dont vous avez besoin :

- 🔍 **Tester un IMEI** ou vérifier un appareil
- 🔓 **Lancer un déblocage** ou commander une **licence instantanée**
- 💳 **Recharger votre portefeuille** ou consulter **vos commandes**',
  '["🔓 Voir le catalogue déblocage","🔑 Licences instantanées 24/7","💳 Recharger mon solde maintenant"]'::jsonb,
  100,
  true,
  true,
  0
),
(
  'expr_polite_how_are_you',
  'HOW_ARE_YOU',
  'Prise de nouvelles & Politesse d’ouverture',
  '["ca va","ça va","cv","cva","cava","sa va","sv","comment ca va","comment allez vous","comment allez-vous","comment vas tu","comment vas-tu","vous allez bien","tu vas bien","la forme","la sante","tout va bien","quoi de neuf","how are you","hru","how r u","how you doing","whats up","sup","que tal","como estas","tudo bem","labas","كيف حالك"]'::jsonb,
  'L’utilisateur demande comment va l’assistant / l’équipe par courtoisie (ex. ça va, cv, comment allez-vous, how are you). Contexte : répondre avec grande courtoisie, rassurer sur le parfait état des serveurs, puis demander comment l’aider.',
  'Merci beaucoup de demander, **{userName}** ! Tout va à merveille et nos serveurs d’exécution **24/7** tournent à plein régime pour vous servir. 😊

Et de votre côté, j’espère que vous allez très bien ! Quel service, appareil ou question puis-je traiter avec vous aujourd’hui ?',
  '["💡 Comment fonctionne le site ?","🔍 Vérifier un IMEI gratuitement","📦 Voir mes commandes"]'::jsonb,
  95,
  true,
  true,
  0
),
(
  'expr_thanks_gratitude',
  'THANKS',
  'Remerciements & Formules de Gratitude',
  '["merci","mrc","mci","mrci","mercii","merciii","merci beaucoup","merci bcp","mrc bcp","mille mercis","grand merci","un grand merci","merci infiniment","merci bien","merci d avance","merci davance","merci pour tout","merci pour votre aide","merci pour ton aide","merci pour la reponse","merci l equipe","merci chef","merci boss","merci frere","merci mon frere","je te remercie","je vous remercie","je vous remercie infiniment","je tenais a vous remercier","remerciement","remerciements","c est gentil","tres gentil","trop gentil","aimable a vous","dieu vous benisse","que dieu vous benisse","dieu vous garde","barakallahu fik","baraka lahou fik","jazakallah","choukran","shukran","thank you","thank you very much","thanks","thanks a lot","thx","tx","ty","tysm","appreciate it","much appreciated","gracias","muchas gracias","obrigado","obrigada","muito obrigado","obg","شكرا","شكراً جزيلاً"]'::jsonb,
  'L’utilisateur exprime sa gratitude ou remercie l’assistant/l’équipe (ex. je te remercie, merci beaucoup, mrc, thx, choukran, c’est gentil). Contexte : accueillir ce remerciement avec humilité, chaleur et professionnalisme, et rappeler que le support reste disponible à toute heure.',
  'Avec immense plaisir, **{userName}** ! 🙏 C’est toujours un honneur de vous accompagner sur **{platformName}**.

N’hésitez surtout pas à revenir vers moi à tout moment si vous avez un autre appareil à diagnostiquer, un code NCK à suivre ou une question technique. Excellente continuation à vous !',
  '["🔍 Vérifier un autre IMEI","🔓 Retour au catalogue","📞 Contacter le Support 24/7"]'::jsonb,
  105,
  true,
  true,
  0
),
(
  'expr_farewell_closing',
  'FAREWELL',
  'Au Revoir & Formules de Clôture',
  '["au revoir","aurevoir","a bientot","a tres bientot","a plus","a+","a plus tard","a la prochaine","a demain","bye","byebye","bye bye","goodbye","good bye","cya","see you","see ya","bonne journee","bne journee","passez une bonne journee","bonne soiree","bne soiree","bonne nuit","bne nuit","good night","gn","bonne continuation","bon courage","bonne suite","ciao","tchao","cordialement","bien cordialement","adios","hasta luego","tchau","ate logo","مع السلامة","إلى اللقاء"]'::jsonb,
  'L’utilisateur clôture la conversation ou dit au revoir (ex. au revoir, a+, bye, bonne journée, bonne nuit, cordialement). Contexte : souhaiter cordialement une excellente journée/soirée et rappeler que son historique et ses commandes restent enregistrés 24/7.',
  'Au revoir **{userName}** et très belle continuation à vous ! 👋

Votre espace **{platformName}** reste ouvert **24h/24 et 7j/7** : vos commandes, codes NCK et licences restent accessibles à tout moment dans votre tableau de bord. À très bientôt !',
  '["📦 Consulter mes commandes","📚 Ouvrir les Guides A–Z"]'::jsonb,
  100,
  true,
  true,
  0
),
(
  'expr_acknowledgment_ok',
  'ACKNOWLEDGMENT',
  'Accords, Confirmations & Accusés de Réception',
  '["ok","okay","oki","okidoki","okk","k","kk","daccord","d accord","dac","dacc","c est daccord","compris","bien compris","j ai compris","jai compris","c est note","note","bien note","bien recu","recu","parfait","tres bien","ca marche","ça marche","entendu","c est clair","clair","super merci","got it","understood","sounds good","alright","fine","roger","vale","certo","tudo certo","tamam","حسنا","مفهوم"]'::jsonb,
  'L’utilisateur confirme avoir compris l’instruction ou valide la proposition (ex. ok, dacc, dac, compris, bien reçu, parfait, ça marche, got it). Contexte : accuser réception avec courtoisie et lui demander s’il souhaite passer à l’étape suivante ou poser une autre question.',
  'Parfait **{userName}** ! 👍 Tout est bien noté.

Je reste ici si vous avez besoin d’aide pour l’étape suivante (lancement d’une commande, vérification IMEI, saisie de code ou rechargement).',
  '["🔓 Commander un service","💳 Recharger mon solde","📞 Parler à un Conseiller"]'::jsonb,
  90,
  true,
  true,
  0
),
(
  'expr_compliment_satisfaction',
  'COMPLIMENT',
  'Compliments, Satisfaction & Encouragements',
  '["bravo","felicitations","excellent","genial","génial","magnifique","incroyable","super","super site","super service","meilleur site","vous etes les meilleurs","efficace","rapide","tres rapide","travail propre","top","au top","top niveau","nickel","impeccable","chapeau","j aime","j aime beaucoup","jaime beaucoup","cool","nice","good job","well done","great","great service","awesome","amazing","best platform","love it","perfect","ممتاز","رائع"]'::jsonb,
  'L’utilisateur félicite la plateforme, exprime sa satisfaction ou adresse un compliment (ex. bravo, génial, nickel, top, excellent service, good job). Contexte : remercier chaleureusement le client pour sa confiance et lui rappeler les avantages fidélité/PRO ou parrainage.',
  'Un immense merci pour ce retour positif, **{userName}** ! 🌟 Votre satisfaction est notre plus belle récompense sur **{platformName}**.

Nous mettons tout en œuvre chaque jour pour maintenir des serveurs rapides, des prix compétitifs (jusqu’à **-{techDiscount}% en Technicien PRO**) et une fiabilité exemplaire. Comment puis-je continuer à vous être utile ?',
  '["🎁 Voir les codes promo actifs","💼 Programme Technicien PRO (-15%)","🔓 Explorer le catalogue"]'::jsonb,
  92,
  true,
  true,
  0
),
(
  'expr_polite_excuse_sorry',
  'POLITE_WAIT',
  'Formules d’Excuse, S’il vous plaît & Patience',
  '["svp","stp","sil vous plait","s il vous plait","sil te plait","s il te plait","please","pls","plz","desole","désolé","dsl","pardon","excusez moi","excusez-moi","excuse moi","je m excuse","desole du derangement","sorry","my bad","oops","oups","un instant","attends","attendez","une seconde","je verifie","patientez","عفوا","من فضلك"]'::jsonb,
  'L’utilisateur utilise une formule de politesse pure (svp, stp, please), présente une excuse (dsl, désolé, pardon, sorry) ou demande de patienter un instant (un instant, je vérifie). Contexte : rassurer avec bienveillance et l’inviter à partager sa demande à son rythme.',
  'Ne vous excusez surtout pas, **{userName}** — c’est un réel plaisir de vous accompagner ! 😊

Prenez tout votre temps : écrivez-moi simplement votre question, votre **IMEI**, ou le nom du service souhaité dès que vous êtes prêt(e).',
  '["🔍 Vérifier un IMEI (*#06#)","💡 Comment fonctionne le site ?","📞 Parler à un conseiller humain"]'::jsonb,
  85,
  true,
  true,
  0
),
(
  'expr_help_orientation',
  'HELP_INTENT',
  'Demandes Générales d’Aide & Orientation Débutant',
  '["aide","aide moi","aidez moi","aidez-moi","besoin d aide","besoin daide","je suis perdu","je ne comprends pas","je comprends pas","explique moi","expliquez moi","je suis nouveau","nouveau ici","premier pas","comment demarrer","comment commencer","par ou commencer","help","help me","need help","im lost","ayuda","ajuda","مساعدة"]'::jsonb,
  'L’utilisateur demande de l’aide générale ou exprime qu’il débute sur le site (ex. aide moi, je suis perdu, par où commencer, need help). Contexte : proposer un parcours guidé simple en 4 étapes et orienter vers les Guides & Tutoriels illustrés.',
  'Pas d’inquiétude **{userName}**, je vais vous guider pas à pas sur **{platformName}** ! 🧭

Voici le parcours idéal pour démarrer sans stress :
1. **Identifiez votre téléphone gratuitement** : ouvrez **Vérifier mon Téléphone** et tapez votre IMEI (`*#06#`).
2. **Rechargez votre portefeuille** via **« + Recharger »** (Mobile Money, Visa/Mastercard ou Crypto USDT +{cryptoBonus}%).
3. **Commandez votre déblocage ou licence** *(remboursement 100 % automatique si un serveur rejette l’IMEI)*.
4. **Consultez « Guide & Tutoriels »** dans le menu : chaque écran du site y est expliqué en images !',
  '["🔍 Comment trouver mon IMEI (*#06#) ?","💳 Comment recharger mon solde ?","🔓 Voir les services populaires","📞 Contacter un Conseiller Humain"]'::jsonb,
  88,
  true,
  true,
  0
),
(
  'expr_identity_and_hours',
  'IDENTITY_HOURS',
  'Identité du Conseiller & Horaires d’Ouverture 24/7',
  '["qui es tu","qui es-tu","qui etes vous","qui êtes-vous","tu es un robot","es tu un robot","es tu humain","c est un bot","vous etes ouverts","horaires","heure douverture","heures d ouverture","disponible 24h","support ouvert","vous travaillez quand","who are you","are you a bot","are you human","opening hours"]'::jsonb,
  'L’utilisateur demande qui lui répond (bot ou humain) ou quels sont les horaires d’ouverture du support et des serveurs. Contexte : présenter honnêtement le rôle de Conseiller Technicien Automatisé 24/7 connecté à la supervision directe de l’Administrateur.',
  'Je suis le **Conseiller Technicien & Clientèle autonome de {platformName}**, disponible **24h/24 et 7j/7** (week-ends et jours fériés inclus) ! 🤖⚡

- **Traitement instantané** : je maîtrise l’ensemble du catalogue, vos diagnostics IMEI, les licences, la schémathèque et le suivi confidentiel de votre compte.
- **Supervision humaine en direct** : notre Administrateur & notre équipe support ({supportPhone}) supervisent les conversations et peuvent intervenir directement ici dès que vous cliquez sur **« Passer à un Conseiller »**.',
  '["💡 Comment fonctionne le site ?","📞 Passer à un Conseiller Humain","🔓 Voir le catalogue déblocage"]'::jsonb,
  86,
  true,
  true,
  0
)
ON CONFLICT (id) DO UPDATE SET
  category = EXCLUDED.category,
  category_label = EXCLUDED.category_label,
  expressions = EXCLUDED.expressions,
  context_explanation = EXCLUDED.context_explanation,
  response_template = EXCLUDED.response_template,
  suggested_chips = EXCLUDED.suggested_chips,
  priority = EXCLUDED.priority,
  is_active = EXCLUDED.is_active;

-- 5.10 Guides & Tutoriels Interactifs (Particuliers & Techniciens PRO A-Z)
INSERT INTO public.user_guides (id, audience, category, category_label, level, duration, title, summary, target_tab, action_button_label, triggers_wallet_modal, visual_scene, illustrative_image, illustrative_caption, steps, sort_order, is_active)
VALUES
(
  'client-interface-home',
  'client',
  'ACCOUNT',
  'Interface & App PWA',
  'Débutant',
  '1 min',
  'Découvrir l’Accueil, Langues, Devise (XOF/USD) & App Mobile PWA',
  'Maîtrisez la barre supérieure : changez de langue (FR, EN, ES, PT, AR), basculez l’affichage entre XOF et USD, copiez les promos et installez l’application.',
  'home',
  'Aller à la Page d’Accueil',
  false,
  'interface_home_pwa',
  'clientHeroImg',
  'Navigation multilingue, devises XOF/USD et accès instantané sur mobile ou PC',
  '[{"stepNumber":1,"title":"Choisir la langue et la devise (XOF ou USD)","actionInstruction":"En haut à droite, cliquez sur le sélecteur de langue (FR/EN/ES/PT/AR) puis sur le bouton XOF / USD (ou dans le menu Profil sur mobile).","explanation":"Tout le site, les tarifs catalogue et même le Conseiller 24/7 s’adaptent immédiatement à la langue et à la devise choisies.","tip":"Les paiements sont réglés de façon sécurisée tout en gardant un équivalent clair en Franc CFA (XOF) et Dollar (USD).","calloutTargetLabel":"Sélecteur Langue & Bouton XOF/USD"},{"stepNumber":2,"title":"Copier une offre promo et lancer un IMEI depuis l’Accueil","actionInstruction":"Sur la Page d’Accueil, cliquez sur le code de la bannière promo pour le copier ou saisissez votre IMEI dans la barre rapide.","explanation":"Dès l’ouverture du site, vous pouvez tester un IMEI, consulter les marques supportées (Apple, Samsung, Xiaomi, Tecno...) et copier les codes promotionnels actifs.","tip":"Sur smartphone, ouvrez le tiroir de gauche via le bouton menu (☰) en haut à gauche pour accéder à toutes les rubriques.","calloutTargetLabel":"Bannière Promo & Barre IMEI Accueil"},{"stepNumber":3,"title":"Installer NextGenUnlockGSM en Application (PWA)","actionInstruction":"Lorsque la bannière d’installation apparaît en haut (ou via « Ajouter à l’écran d’accueil » dans votre navigateur), cliquez sur « Installer ».","explanation":"L’application s’ajoute sur votre téléphone ou ordinateur comme une vraie appli native, sans passer par le Play Store ni occuper d’espace lourd.","tip":"Une fois installée, vous accédez en 1 clic à vos suivis de codes NCK et à vos licences.","calloutTargetLabel":"Bouton Installer l’Application PWA"}]'::jsonb,
  1,
  true
),
(
  'client-account',
  'client',
  'ACCOUNT',
  'Compte & Profil',
  'Débutant',
  '1 min',
  'Créer son compte Particulier, WhatsApp & sécuriser son Profil',
  'Créez votre espace personnel, enregistrez votre numéro WhatsApp avec indicatif pour les notifications de déblocage et gérez vos coordonnées.',
  'profile',
  'Ouvrir Mon Profil',
  false,
  'auth_profile',
  'clientHeroImg',
  'Création de compte Particulier et vérification des coordonnées de suivi',
  '[{"stepNumber":1,"title":"Choisir le type de compte Particulier","actionInstruction":"Cliquez sur « Créer un compte » puis sélectionnez « Compte Client Particulier ».","explanation":"Lors de l’inscription, vous choisissez entre Client Particulier (parcours simple pour vos appareils personnels) et Technicien PRO (pour ateliers avec remise -15%).","tip":"Utilisez une adresse e-mail valide : vos reçus, licences et suivis de commandes y sont liés.","calloutTargetLabel":"Sélecteur Compte Client Particulier"},{"stepNumber":2,"title":"Renseigner votre nom et numéro WhatsApp","actionInstruction":"Saisissez votre nom complet, votre numéro WhatsApp et un mot de passe sécurisé.","explanation":"Votre numéro WhatsApp permet à notre équipe technique de vous joindre rapidement si un détail complémentaire est nécessaire pour débloquer votre appareil.","tip":"Indiquez toujours l’indicatif pays (ex. +229, +225, +221, +33) sans espaces inutiles.","calloutTargetLabel":"Champ WhatsApp & Validation"},{"stepNumber":3,"title":"Vérifier ou modifier vos informations dans Mon Profil","actionInstruction":"Dans le menu latéral ou sous votre avatar en haut à droite, ouvrez « Mon Profil & Coordonnées » puis cliquez sur « Enregistrer » après modification.","explanation":"Depuis votre page profil, vous pouvez mettre à jour votre nom, votre numéro WhatsApp et consulter l’état actif de votre compte.","tip":"Vérifiez vos coordonnées avant de commander une licence par e-mail ou un service serveur.","calloutTargetLabel":"Bouton Enregistrer les modifications"}]'::jsonb,
  2,
  true
),
(
  'client-wallet',
  'client',
  'WALLET',
  'Paiements & Solde',
  'Essentiel',
  '2 min',
  'Recharger son solde (Mobile Money, CB, Crypto) & Activer un Voucher',
  'Alimentez votre portefeuille par Mobile Money (MTN, Moov, Wave, Orange), Carte Bancaire ou Crypto USDT avec bonus, ou encaissez un bon cadeau Voucher.',
  'client_wallet',
  'Ouvrir Mon Solde',
  true,
  'wallet_recharge',
  'paymentCryptoImg',
  'Rechargement instantané Mobile Money Feexpay, Carte Visa/Mastercard et Crypto USDT',
  '[{"stepNumber":1,"title":"Ouvrir la fenêtre de recharge sécurisée","actionInstruction":"Cliquez sur le bouton vert « + Recharger » en haut à droite ou depuis « Mon Solde & Paiements ».","explanation":"Votre solde est affiché en permanence dans la barre du haut. Cliquer sur « + Recharger » ouvre le module de dépôt 24/7.","tip":"Vous pouvez aussi utiliser l’historique de « Mon Solde & Paiements » pour télécharger ou vérifier toutes vos transactions.","calloutTargetLabel":"Bouton + Recharger (Barre du haut)"},{"stepNumber":2,"title":"Choisir le montant et la passerelle (Feexpay ou Crypto USDT)","actionInstruction":"Indiquez le montant en XOF (au moins le minimum affiché) puis sélectionnez Mobile Money / Carte Bancaire ou Crypto USDT.","explanation":"MTN Mobile Money, Moov Money, Wave, Orange Money et Visa/Mastercard créditent votre portefeuille immédiatement après validation. La passerelle Crypto USDT (Trust Wallet BEP-20 / TRC-20 / Polygon) applique le bonus actif du site.","tip":"Vérifiez le taux et le pourcentage de bonus crypto affichés en temps réel avant d’envoyer vos USDT.","calloutTargetLabel":"Choix Mobile Money ou Crypto USDT"},{"stepNumber":3,"title":"Encaisser un Voucher Cash ou Code Cadeau","actionInstruction":"Ouvrez « Mon Solde & Paiements », collez votre code dans la zone Voucher et cliquez sur « Activer ».","explanation":"Un Voucher prépayé crédite instantanément sa valeur en solde réel utilisable sur tous les déblocages et licences du site.","tip":"Les coupons de réduction (%) s’appliquent eux directement au moment de passer une commande.","calloutTargetLabel":"Zone d’activation Code Voucher"}]'::jsonb,
  3,
  true
),
(
  'client-imei',
  'client',
  'DIAGNOSTIC',
  'Diagnostic IMEI',
  'Débutant',
  '1 min',
  'Vérifier gratuitement son IMEI (*#06#) & Rapports Avancés (GSX/FMI)',
  'Trouvez votre IMEI à 15 chiffres, lancez une identification gratuite ou demandez un rapport avancé opérateur / iCloud avant de commander.',
  'client_imei',
  'Vérifier mon Téléphone',
  false,
  'imei_checker',
  'imeiCheckImg',
  'Composer *#06# ou lire le tiroir SIM pour obtenir l’IMEI officiel à 15 chiffres',
  '[{"stepNumber":1,"title":"Récupérer l’IMEI directement sur votre smartphone","actionInstruction":"Ouvrez le clavier d’appels de votre téléphone et composez *#06# (ou regardez sur le tiroir SIM / la boîte).","explanation":"Une fenêtre affiche automatiquement l’IMEI1 composé de 15 chiffres. S’il s’agit d’un double SIM, utilisez en priorité l’IMEI 1.","tip":"Sur écran verrouillé Apple iPhone (Hello), touchez la petite icône « i » en bas à droite pour voir l’IMEI.","calloutTargetLabel":"Clavier d’appel : composer *#06#"},{"stepNumber":2,"title":"Lancer le diagnostic gratuit ou un rapport avancé","actionInstruction":"Dans « Vérifier mon Téléphone », saisissez les 15 chiffres et cliquez sur « Analyser l’IMEI ».","explanation":"Le contrôle TAC gratuit identifie le modèle exact et filtre les services compatibles. Si vous devez connaître le statut FMI (Find My iPhone), Blacklist GSMA ou l’opérateur exact, des boutons de rapports avancés payants sont proposés juste en dessous.","tip":"Un IMEI valide comporte exactement 15 chiffres et aucune lettre.","calloutTargetLabel":"Champ IMEI + Bouton Analyser"},{"stepNumber":3,"title":"Commander directement le service recommandé","actionInstruction":"Cliquez sur « Commander » sur l’un des services affichés sous le résultat du diagnostic.","explanation":"Votre IMEI est automatiquement pré-rempli dans la fenêtre de commande : zéro risque de faute de frappe.","tip":"Comparez toujours le modèle détecté avec celui inscrit au dos de votre appareil.","calloutTargetLabel":"Bouton Commander pré-rempli"}]'::jsonb,
  4,
  true
),
(
  'client-order',
  'client',
  'ORDERS',
  'Déblocage & Commande',
  'Essentiel',
  '2 min',
  'Commander un déblocage Réseau, FRP ou iCloud & utiliser un Code Promo',
  'Choisissez votre service, appliquez un code promo si vous en avez un, réglez en sécurité et profitez de la garantie 100% remboursé.',
  'client_services',
  'Voir le Catalogue Déblocage',
  false,
  'service_order',
  'unlockLicenseImg',
  'Commande sécurisée par IMEI avec code promo et garantie de remboursement 100%',
  '[{"stepNumber":1,"title":"Filtrer le catalogue par marque ou type de blocage","actionInstruction":"Dans « Commander Déblocage », utilisez la recherche ou les filtres (Réseau SIM, FRP Google, iCloud, Vérifications IMEI).","explanation":"Chaque carte affiche le délai estimé (ex. Instantané, 1–24h), le taux de succès serveur et le prix exact en XOF ou USD.","tip":"Lisez attentivement la description pour vérifier la compatibilité pays/opérateur avant de payer.","calloutTargetLabel":"Filtres de marque & Recherche"},{"stepNumber":2,"title":"Saisir l’IMEI / Numéro de Série et votre Code Promo","actionInstruction":"Cliquez sur « Commander », vérifiez l’IMEI (voyant vert) puis entrez éventuellement un Code Promo et cliquez sur « Appliquer ».","explanation":"La remise du code promo est déduite en direct du total à payer avant même de choisir le mode de paiement.","tip":"Relisez vos 15 chiffres IMEI une dernière fois : un chiffre erroné bloquerait le traitement sur le mauvais appareil.","calloutTargetLabel":"Champ IMEI validé + Code Promo"},{"stepNumber":3,"title":"Choisir le mode de règlement","actionInstruction":"Sélectionnez « Solde Portefeuille », « Mobile Money / CB » ou « Crypto Web3 ».","explanation":"Si votre solde est insuffisant, le bouton « Recharger » apparaît sur place. L’option Crypto affiche dynamiquement le bonus en vigueur.","tip":"Régler via le Solde Portefeuille est immédiat et évite tout délai de redirection bancaire.","calloutTargetLabel":"Grille des 3 modes de paiement"},{"stepNumber":4,"title":"Confirmer avec la Garantie 100% Remboursé","actionInstruction":"Cliquez sur « Confirmer la Commande » en bas de la fenêtre.","explanation":"Votre demande part vers nos serveurs 24/7. Si jamais le serveur retourne un rejet (Not Found), le montant est recrédité automatiquement à 100% sur votre portefeuille.","tip":"Ne fermez pas la page avant l’affichage du message de confirmation.","calloutTargetLabel":"Bouton Confirmer la Commande"}]'::jsonb,
  5,
  true
),
(
  'client-software',
  'client',
  'ORDERS',
  'Licences & CID Microsoft',
  'Rapide',
  '2 min',
  'Acheter une Licence Logicielle, Script PowerShell & Décodeur CID',
  'Commandez vos licences Windows, Office, Antivirus ou VPN, exécutez le script 1-clic et décodez un Installation ID Microsoft par téléphone (CID).',
  'client_software_licenses',
  'Ouvrir Licences & Logiciels',
  false,
  'software_licenses',
  'unlockLicenseImg',
  'Délivrance instantanée depuis le Coffre-Fort numérique et décodeur téléphonique CID',
  '[{"stepNumber":1,"title":"Choisir votre logiciel ou système d’exploitation","actionInstruction":"Ouvrez « Licences & Logiciels », filtrez par catégorie (Windows, Office, Antivirus, Utilitaires/VPN...) et vérifiez la compatibilité.","explanation":"Vous voyez en direct si la licence est délivrée immédiatement depuis notre Coffre-Fort numérique (clé instantanée) ou activée par API / e-mail.","tip":"Notez le nombre de postes autorisés (1 PC, Multi-appareils...) et la durée (À vie ou 1 an).","calloutTargetLabel":"Catalogue Licences & Coffre-Fort"},{"stepNumber":2,"title":"Commander et récupérer clé + Script PowerShell 1-clic","actionInstruction":"Cliquez sur « Commander », renseignez l’e-mail de réception si demandé puis copiez la clé ou le script PowerShell fourni.","explanation":"Pour certaines licences Windows/Office, un script d’activation prêt à copier-coller est généré afin d’activer votre système en quelques secondes.","tip":"Conservez la fenêtre de résultat ouverte le temps de copier votre clé, elle reste aussi archivée dans vos commandes.","calloutTargetLabel":"Clé Numérique & Script PowerShell"},{"stepNumber":3,"title":"Utiliser le Décodeur Téléphonique Microsoft CID intégré","actionInstruction":"Si Windows/Office demande une activation téléphonique, cliquez sur « Décodeur CID Microsoft » en haut de la page Licences et collez votre Installation ID (54 ou 63 chiffres).","explanation":"Le décodeur génère instantanément les 8 blocs du Confirmation ID (CID) officiel à saisir dans l’assistant Windows sans appeler Microsoft.","tip":"Collez uniquement les chiffres des 9 groupes de votre Installation ID (exemple : slui 4).","calloutTargetLabel":"Assistant Décodeur Microsoft CID"}]'::jsonb,
  6,
  true
),
(
  'client-orders',
  'client',
  'ORDERS',
  'Suivi & Codes NCK',
  'Essentiel',
  '1 min',
  'Suivre ses commandes, comprendre les statuts & entrer un code NCK',
  'Suivez vos déblocages en direct, vérifiez les remboursements automatiques sur rejet et saisissez correctement votre code NCK sur le téléphone.',
  'client_orders',
  'Voir Mes Déblocages',
  false,
  'orders_vault',
  'unlockLicenseImg',
  'Tableau de suivi en temps réel et utilisation sécurisée du code NCK',
  '[{"stepNumber":1,"title":"Consulter la liste Mes Déblocages & Codes","actionInstruction":"Cliquez sur « Mes Déblocages & Codes » dans le menu latéral.","explanation":"Chaque commande indique son identifiant unique (#ORD...), le service acheté, votre IMEI/SN et sa date de création.","tip":"Le chiffre vert à côté du menu indique combien de commandes sont encore en cours de traitement.","calloutTargetLabel":"Menu Mes Déblocages & Codes"},{"stepNumber":2,"title":"Comprendre chaque statut serveur","actionInstruction":"Repérez l’état de la ligne : En attente (PENDING), En cours (PROCESSING), Terminé (COMPLETED) ou Rejeté (REJECTED).","explanation":"« Terminé » signifie que votre code NCK / licence est prêt à être copié. « Rejeté » signifie que le serveur n’a pas trouvé de code : votre portefeuille est alors remboursé à 100% automatiquement.","tip":"Actualisez la page à la fin du délai indiqué sur le service pour voir apparaître le résultat.","calloutTargetLabel":"Badges de Statut Temps Réel"},{"stepNumber":3,"title":"Entrer votre code NCK dans le téléphone verrouillé","actionInstruction":"Copiez le code avec le bouton « Copier », éteignez le téléphone, insérez une carte SIM d’un autre opérateur et rallumez-le.","explanation":"Lorsque l’écran affiche « PIN de déblocage réseau SIM » ou « Code NCK », saisissez exactement la suite de chiffres copiée et validez.","tip":"Si un code MCK (Defreeze) est également affiché, n’hésitez pas à demander conseil au support avant d’épuiser vos essais.","calloutTargetLabel":"Bouton Copier le code NCK"}]'::jsonb,
  7,
  true
),
(
  'client-schematics',
  'client',
  'TOOLS',
  'Schémathèque',
  'Avancé',
  '1 min',
  'Explorer la Schémathèque & Test-Points (1 schéma gratuit par mois)',
  'Recherchez le schéma matériel ou point de test de votre smartphone et profitez de votre quota gratuit mensuel offert sur chaque compte.',
  'client_schematics',
  'Ouvrir la Schémathèque',
  false,
  'client_schematics_edl',
  'schematicsEdlImg',
  'Accès à la schémathèque mondiale avec quota mensuel gratuit inclus',
  '[{"stepNumber":1,"title":"Rechercher votre appareil par marque ou référence","actionInstruction":"Dans « Schémas & TestPoints », filtrez par marque ou tapez la référence exacte (ex. A125F, Redmi Note 11...).","explanation":"La bibliothèque répertorie les points de test EDL 9008, pinouts ISP, plans PCB et pilotes USB classés par processeur.","tip":"Vérifiez le code modèle exact gravé au dos du téléphone ou dans Paramètres → À propos.","calloutTargetLabel":"Filtres Marque & Référence Modèle"},{"stepNumber":2,"title":"Comprendre votre quota mensuel gratuit","actionInstruction":"Consultez votre compteur mensuel affiché en haut de la bibliothèque avant de cliquer sur « Télécharger ».","explanation":"Chaque compte Particulier bénéficie de 1 téléchargement gratuit par mois. Au-delà, chaque fichier supplémentaire est facturé au tarif mini indiqué (ex. 150 XOF) sur votre portefeuille.","tip":"Les comptes Technicien PRO disposent eux d’un accès gratuit et illimité.","calloutTargetLabel":"Indicateur Quota Gratuit Mensuel"},{"stepNumber":3,"title":"Visualiser la fiche et télécharger le fichier","actionInstruction":"Cliquez sur « Voir les détails » pour lire les instructions de connexion, puis téléchargez le pack complet.","explanation":"Les coordonnées des points de contact et remarques de sécurité sont affichées directement dans la fiche.","tip":"En cas de doute technique, cliquez sur « Demander à l’Assistant » dans la fiche.","calloutTargetLabel":"Aperçu Schéma & Téléchargement"}]'::jsonb,
  8,
  true
),
(
  'client-support',
  'client',
  'TOOLS',
  'Academy & Conseiller',
  'Utile',
  '2 min',
  'Utiliser NextGen Academy (PDF & Forfaits) et le Conseiller 24/7',
  'Consultez des formations PDF dans la liseuse sécurisée ou posez toute question sur le site et votre compte au Conseiller intelligent 24/7.',
  'client_support',
  'Ouvrir l’Aide 24/7',
  false,
  'academy_support',
  'clientHeroImg',
  'Cours PDF sécurisés NextGen Academy et Conseiller intégré disponible 24h/24',
  '[{"stepNumber":1,"title":"Lire les cours PDF dans NextGen Academy","actionInstruction":"Ouvrez « NextGen Academy » dans le menu latéral, choisissez un tutoriel et cliquez sur « Lire le Cours ».","explanation":"Les guides gratuits s’ouvrent immédiatement dans la liseuse intégrée sécurisée. Les modules Premium sont débloqués en souscrivant un forfait Academy directement depuis votre Solde.","tip":"Utilisez les filtres par niveau (Débutant, Intermédiaire, Expert) pour progresser à votre rythme.","calloutTargetLabel":"Liseuse PDF & Forfaits Academy"},{"stepNumber":2,"title":"Interroger le Conseiller 24/7 (Site & Compte)","actionInstruction":"Ouvrez « Aide & Support en Ligne », tapez votre question ou cliquez sur une suggestion rapide.","explanation":"Le chatbot intégré maîtrise 100% du site sans dépendre d’un service externe : prix en direct, délais, procédures, licences, et lorsque vous êtes connecté, votre solde exact et vos codes de commandes personnels.","tip":"Pour consulter vos commandes ou votre solde via le chat, connectez-vous d’abord à votre compte.","calloutTargetLabel":"Zone de saisie Conseiller 24/7"},{"stepNumber":3,"title":"Passer à un ingénieur support humain si nécessaire","actionInstruction":"Si votre situation demande une vérification spéciale, cliquez sur « Passer à un Conseiller » dans l’en-tête du chat.","explanation":"Votre demande est aussitôt transmise à l’équipe support avec le contexte de votre session.","tip":"Indiquez votre numéro de commande (#ORD...) ou votre IMEI pour accélérer le traitement.","calloutTargetLabel":"Bouton Passer à un Conseiller"}]'::jsonb,
  9,
  true
),
(
  'tech-interface-nav',
  'technician',
  'ACCOUNT',
  'Navigation & App PWA',
  'Essentiel',
  '1 min',
  'Maîtriser l’Interface Globale, Langues, Devises & App Atelier PWA',
  'Passez instantanément entre XOF et USD pour vos devis comptoir, changez la langue du poste et installez NextGenUnlockGSM sur PC ou tablette.',
  'home',
  'Aller à l’Accueil Global',
  false,
  'interface_home_pwa',
  'techHeroImg',
  'Poste de travail multidevise XOF/USD et raccourci PWA sur PC ou mobile d’atelier',
  '[{"stepNumber":1,"title":"Basculer XOF / USD et Langue pour vos devis clients","actionInstruction":"Utilisez le bouton « XOF / USD » et le menu langue (FR, EN, ES, PT, AR) dans la barre supérieure.","explanation":"Convertissez tous les prix catalogues et licences en un clic pour facturer des clients locaux en Franc CFA ou des clients internationaux en Dollar USD.","tip":"Votre taux de change officiel est synchronisé automatiquement depuis la configuration plateforme.","calloutTargetLabel":"Sélecteur Langue & Devise XOF/USD"},{"stepNumber":2,"title":"Naviguer entre Menu Latéral et Onglets Rapides PRO","actionInstruction":"Sur ordinateur, réduisez ou développez le menu latéral gauche avec la flèche ; sur mobile, ouvrez le tiroir via (☰).","explanation":"La vue « Page d’Accueil » reste accessible à tout moment via le bouton Accueil ou le logo pour vérifier les bannières promos générales.","tip":"Épinglez le raccourci « Espace Atelier Pro » pour vos opérations comptoir quotidiennes.","calloutTargetLabel":"Barre Supérieure & Tiroir Latéral"},{"stepNumber":3,"title":"Installer la Web App PWA sur le PC de l’atelier","actionInstruction":"Cliquez sur « Installer » dans la bannière PWA (ou l’icône d’installation dans Chrome/Edge) pour lancer l’atelier dans sa propre fenêtre.","explanation":"Vous disposez d’une application dédiée en plein écran pour vos réceptions client, sans la mélanger à vos onglets personnels.","tip":"Compatible Windows, macOS, Android et iOS Safari (« Sur l’écran d’accueil »).","calloutTargetLabel":"Installation Application PWA Atelier"}]'::jsonb,
  10,
  true
),
(
  'tech-pro-space',
  'technician',
  'ACCOUNT',
  'Atelier PRO',
  'Essentiel',
  '1 min',
  'Piloter l’Espace Atelier PRO, Barre d’onglets, KPIs & Coupons -15%',
  'Optimisez votre rythme au comptoir avec l’ordre prioritaire des onglets, vos 4 KPIs en direct et les coupons atelier réservés aux pros.',
  'tech_overview',
  'Ouvrir Atelier Pro',
  false,
  'tech_overview',
  'techHeroImg',
  'Tableau de bord Atelier PRO avec onglets prioritaires et remise grossiste -15%',
  '[{"stepNumber":1,"title":"Utiliser la barre d’onglets optimisée comptoir","actionInstruction":"Naviguez en un clic : Atelier Pro → Services & Licences (-15% PRO) → Commandes & Clés NCK → Diagnostiqueur TAC → Portefeuille.","explanation":"Les onglets de commande et de récupération de codes sont placés directement en tête après Atelier Pro pour enchaîner vos dossiers clients sans détour.","tip":"Vérifiez la présence du badge vert « Remise Grossiste Active (-15%) » confirmant vos tarifs réduits.","calloutTargetLabel":"Barre d’onglets supérieure PRO"},{"stepNumber":2,"title":"Contrôler vos 4 compteurs de rendement","actionInstruction":"Suivez en direct : Solde Atelier PRO, Déblocages Réussis, En File d’Attente et Économie PRO (-15%).","explanation":"Le bouton « + Recharger » intégré à la carte Solde permet d’alimenter la trésorerie immédiatement avant un gros lot d’appareils.","tip":"Consultez « En File d’Attente » avant de promettre un délai de restitution au client.","calloutTargetLabel":"Cartes KPI Atelier PRO"},{"stepNumber":3,"title":"Copier les Offres Pro & Coupons Atelier Actifs","actionInstruction":"Faites défiler le carrousel « Offres Pro & Coupons Atelier Actifs » et cliquez sur un code pour le copier.","explanation":"Appliquez les passes spécialisés (Pass Samsung, Ventes Flash...) sur vos commandes pour augmenter votre marge nette par téléphone.","tip":"Contrôlez la date d’expiration en haut à droite de chaque carte coupon.","calloutTargetLabel":"Carrousel Offres & Coupons PRO"}]'::jsonb,
  11,
  true
),
(
  'tech-imei',
  'technician',
  'DIAGNOSTIC',
  'Diagnostic TAC / GSX',
  'Atelier',
  '1 min',
  'Diagnostiqueur TAC, GSMA Blacklist & Rapports GSX/FMI avant devis',
  'Vérifiez le modèle TAC exact, la propreté GSMA, le statut FMI (iCloud) ou l’opérateur d’origine avant d’annoncer votre tarif au comptoir.',
  'tech_imei',
  'Ouvrir Diagnostiqueur TAC',
  false,
  'tech_tac_gsma',
  'imeiCheckImg',
  'Contrôle TAC gratuit et rapports GSMA / GSX / iCloud avant prise en charge atelier',
  '[{"stepNumber":1,"title":"Saisir l’IMEI à l’entrée de l’appareil en atelier","actionInstruction":"Ouvrez « Diagnostiqueur TAC » (ou « Diagnostiqueur IMEI »), entrez les 15 chiffres et cliquez sur « Diagnostic TAC ».","explanation":"Pour un téléphone hors-service ou écran cassé, relevez l’IMEI sur le tiroir SIM, via Fastboot (`fastboot getvar all`) ou lecture USB box.","tip":"Toujours vérifier le TAC évite de confondre une variante US opérateur avec un modèle Global.","calloutTargetLabel":"Barre de saisie IMEI GSMA Live"},{"stepNumber":2,"title":"Lancer un rapport avancé GSX, iCloud ou Carrier si besoin","actionInstruction":"Utilisez les boutons de rapport avancé sous l’analyse gratuite pour vérifier FMI ON/OFF, statut Blacklist ou opérateur d’origine.","explanation":"Un contrôle préalable à faible coût vous évite de lancer un déblocage coûteux sur un appareil déclaré perdu ou volé.","tip":"Archivez le rapport généré dans votre historique de commandes pour le montrer au client.","calloutTargetLabel":"Fiche Modèle & Rapports Avancés"},{"stepNumber":3,"title":"Convertir directement en commande -15% PRO","actionInstruction":"Cliquez sur « Commander » sur le service compatible affiché sous le résultat.","explanation":"L’IMEI vérifié est injecté automatiquement dans le formulaire avec votre tarif atelier -15% déjà appliqué.","tip":"Annoncez au client le délai serveur majoré d’une petite marge de sécurité.","calloutTargetLabel":"Bouton Lancer le Service PRO"}]'::jsonb,
  12,
  true
),
(
  'tech-services',
  'technician',
  'ORDERS',
  'Services PRO (-15%)',
  'Quotidien',
  '2 min',
  'Commander des Services PRO (-15% Automatique) & Codes Promo',
  'Passez vos ordres FRP, Network Unlock, iCloud ou Mi Account au tarif technicien remisé et cumulez vos coupons de campagne.',
  'tech_services',
  'Ouvrir Services & Licences',
  false,
  'tech_services_order',
  'unlockLicenseImg',
  'Tarification PRO -15% calculée automatiquement sur tout le catalogue serveur',
  '[{"stepNumber":1,"title":"Filtrer rapidement le catalogue PRO","actionInstruction":"Ouvrez « Services & Licences (-15% PRO) » et sélectionnez la catégorie ou la marque recherchée.","explanation":"Votre remise technicien (-15% ou tarif grossiste défini par l’admin) est appliquée automatiquement sur les montants affichés.","tip":"Repérez les services marqués « Populaire » ou « Instantané » pour les clients pressés au comptoir.","calloutTargetLabel":"Catalogue Services & Licences PRO"},{"stepNumber":2,"title":"Saisir IMEI/Username, Code Promo et débiter le Solde PRO","actionInstruction":"Entrez l’IMEI (ou username si demandé), ajoutez un éventuel Code Promo puis sélectionnez « Solde Portefeuille » et confirmez.","explanation":"Le paiement par Solde Atelier PRO enclenche la commande serveur 24/7 en une fraction de seconde.","tip":"Pour les opérations nécessitant une prise en main USB/Server, assurez-vous d’avoir le téléphone connecté sur votre poste avant validation.","calloutTargetLabel":"Fenêtre de commande tarif PRO"},{"stepNumber":3,"title":"Enchaîner vers Commandes & Clés NCK","actionInstruction":"Après confirmation, vous êtes redirigé vers « Commandes & Clés NCK » où la nouvelle ligne apparaît en tête.","explanation":"Vous pouvez lancer immédiatement d’autres appareils en parallèle pendant que les serveurs FOTA traitent la file.","tip":"Écrivez le numéro #ORD sur le sachet ou l’étiquette du téléphone client.","calloutTargetLabel":"Redirection vers Commandes & Clés NCK"}]'::jsonb,
  13,
  true
),
(
  'tech-orders',
  'technician',
  'ORDERS',
  'Commandes & Clés NCK',
  'Quotidien',
  '1 min',
  'Gérer les Commandes en série, copier les Clés NCK & Suivi Rejets',
  'Suivez tous vos appareils en cours, copiez les codes NCK / MCK en 1 clic et vérifiez le remboursement automatique des rejets serveur.',
  'tech_orders',
  'Ouvrir Commandes & Clés NCK',
  false,
  'tech_orders_nck',
  'unlockLicenseImg',
  'Centralisation atelier des codes NCK / MCK livrés et remboursements instantanés',
  '[{"stepNumber":1,"title":"Retrouver chaque dossier par IMEI ou ID","actionInstruction":"Ouvrez l’onglet « Commandes & Clés NCK » pour consulter la file complète de vos dossiers atelier.","explanation":"Chaque ligne précise le service, les 15 chiffres de l’IMEI, le prix PRO débité, le statut et la réponse serveur.","tip":"Triez visuellement vos appareils sur l’établi grâce à la correspondance exacte IMEI.","calloutTargetLabel":"Tableau Commandes & Clés NCK"},{"stepNumber":2,"title":"Copier les codes NCK, MCK ou Defreeze en 1 clic","actionInstruction":"Sur toute commande « Terminée », cliquez sur « Copier » pour récupérer le code réseau ou identifiant généré.","explanation":"Le code est copié proprement sans espaces afin de le saisir ou l’imprimer sur le ticket de caisse du client.","tip":"Testez toujours le déblocage devant le client avec une carte SIM d’un opérateur différent.","calloutTargetLabel":"Action Copier Clé NCK"},{"stepNumber":3,"title":"Gérer les statuts Rejeté / Remboursement","actionInstruction":"Si une ligne passe en « Rejeté », vérifiez le crédit automatiquement restitué dans votre Solde Atelier PRO.","explanation":"Aucun fonds n’est perdu en cas d’indisponibilité serveur : vous pouvez aussitôt basculer vers une méthode alternative.","tip":"Pour un code contesté, conservez une courte vidéo montrant l’IMEI (*#06#) et la saisie du code avant de contacter le support.","calloutTargetLabel":"Statut Rejeté / Remboursé"}]'::jsonb,
  14,
  true
),
(
  'tech-software',
  'technician',
  'ORDERS',
  'Licences Prix Usine',
  'Atelier',
  '2 min',
  'Licences Prix Usine (UnlockTool, Chimera), PowerShell & Décodeur CID',
  'Activez vos logiciels GSM au prix grossiste, déployez les scripts Windows/Office et générez vos Confirmation ID Microsoft hors ligne.',
  'tech_software_licenses',
  'Ouvrir Licences & Logiciels',
  false,
  'tech_software_factory',
  'unlockLicenseImg',
  'Boutique Licences & Outils GSM Prix Usine + Décodeur Microsoft CID intégré',
  '[{"stepNumber":1,"title":"Accéder aux Licences & Logiciels (Badge Prix Usine)","actionInstruction":"Cliquez sur « Licences & Logiciels » dans le menu latéral pour voir les outils GSM (UnlockTool, Chimera, EFT...) et systèmes PC.","explanation":"Votre compte Technicien PRO débloque automatiquement le tarif usine calculé sur le coût grossiste sur chaque licence éligible.","tip":"Vérifiez si le produit est en « Coffre-fort instantané » (clé sur-le-champ) ou en « Activation Username API ».","calloutTargetLabel":"Menu Licences & Logiciels (Prix Usine)"},{"stepNumber":2,"title":"Renseigner le Username cible ou récupérer clé + script","actionInstruction":"Pour UnlockTool/Chimera, saisissez exactement votre username de compte logiciel puis validez ; pour Windows/Office, copiez la clé et le script PowerShell.","explanation":"L’activation par API crédite votre compte outil en quelques minutes. Les clés en coffre s’affichent à l’écran dès le clic.","tip":"Fermez et relancez complètement UnlockTool ou Chimera sur votre PC atelier pour voir la nouvelle durée active.","calloutTargetLabel":"Saisie Username & Clé Coffre-Fort"},{"stepNumber":3,"title":"Décodeur Téléphonique Microsoft CID pour vos clients PC","actionInstruction":"Cliquez sur « Décodeur CID Microsoft » en haut de l’écran Licences, entrez l’Installation ID à 54/63 chiffres et générez le Confirmation ID.","explanation":"Idéal lorsque vous réinstallez des PC clients sous Windows/Office Retail : vous obtenez les 8 groupes de 6 chiffres en 1 seconde.","tip":"Facturez la prestation d’installation propre + activation OEM en toute autonomie à votre comptoir.","calloutTargetLabel":"Décodeur Téléphonique CID 8 blocs"}]'::jsonb,
  15,
  true
),
(
  'tech-wallet',
  'technician',
  'WALLET',
  'Finances & Crypto PRO',
  'Gestion',
  '2 min',
  'Finances Atelier, Crypto USDT (+Bonus), Mobile Money & Vouchers',
  'Maximisez vos marges avec les dépôts Crypto Web3 bonifiés, Mobile Money Feexpay, la remise gros volume et le journal comptable.',
  'tech_wallet',
  'Ouvrir Portefeuille & Factures',
  false,
  'tech_wallet_crypto',
  'paymentCryptoImg',
  'Trésorerie atelier en direct : dépôts Crypto USDT bonifiés, Mobile Money et journal de factures',
  '[{"stepNumber":1,"title":"Suivre Solde, Total Déposé et Total Dépensé","actionInstruction":"Ouvrez « Portefeuille & Factures » pour contrôler chaque entrée, débit commande et remboursement horodaté.","explanation":"Votre journal de transactions sert de livre comptable clair pour distinguer vos achats serveur de vos encaissements boutique.","tip":"Maintenez un fonds de roulement suffisant pour traiter les urgences clients de nuit ou le week-end.","calloutTargetLabel":"Tableau Solde & Historique Factures"},{"stepNumber":2,"title":"Profiter du Bonus Crypto USDT (BEP-20, TRC-20, Polygon)","actionInstruction":"Cliquez sur « Déposer en Crypto USDT », choisissez votre réseau et envoyez via Trust Wallet / Binance.","explanation":"Chaque recharge Crypto ajoute automatiquement le pourcentage de bonus actif configuré par la plateforme directement sur votre solde XOF.","tip":"Vérifiez impérativement que le réseau sélectionné (ex. USDT BEP-20) correspond des deux côtés avant d’envoyer.","calloutTargetLabel":"Passerelle Crypto USDT (+Bonus)"},{"stepNumber":3,"title":"Utiliser Mobile Money, Remise Volume & Vouchers Grossistes","actionInstruction":"Réglez par MTN/Moov/Wave/Orange/Carte via Feexpay ou encaissez vos Vouchers dans la zone dédiée.","explanation":"Les recharges en gros volume dépassant le seuil plateforme déclenchent également les avantages volume définis dans les paramètres.","tip":"Surveillez les offres flash sur « Atelier Pro » pour récupérer des Vouchers cadeaux.","calloutTargetLabel":"Feexpay & Activation Voucher Grossiste"}]'::jsonb,
  16,
  true
),
(
  'tech-edl',
  'technician',
  'TOOLS',
  'EDL, Pinouts & Drivers',
  'Avancé',
  '2 min',
  'Schémathèque Illimitée, Test-Points EDL 9008 / ISP & Drivers USB',
  'Accédez en illimité gratuit aux schémas PCB, Test-Points Qualcomm EDL 9008, pinouts ISP eMMC/UFS, loaders Firehose et drivers USB.',
  'tech_downloads',
  'Ouvrir Outils & Schémas EDL',
  false,
  'tech_edl_ai',
  'schematicsEdlImg',
  'Micro-soudure et repérage de Test-Point Qualcomm EDL 9008 / BROM / ISP sans erreur',
  '[{"stepNumber":1,"title":"Filtrer par Marque, Catégorie et Processeur","actionInstruction":"Ouvrez « Outils & Schémas EDL », filtrez par type (EDL_TESTPOINT, PCB_SCHEMATIC, ISP_PINOUT, DRIVERS_DA, FIREHOSE) et processeur.","explanation":"En tant que Technicien PRO, tous les téléchargements de la schémathèque sont gratuits et illimités sans décompte de quota.","tip":"Cherchez toujours par le code exact gravé sur la carte mère (ex. SM-A125F, 2201117TG).","calloutTargetLabel":"Filtres Schémas EDL, ISP & Chipset"},{"stepNumber":2,"title":"Suivre le protocole Test-Point et installer les drivers WHQL","actionInstruction":"Ouvrez la fiche schéma pour lire la position précise (X/Y) des points TP, débranchez la batterie et reliez le TP à la masse GND avec des pinces ESD.","explanation":"Dès insertion du câble USB, le Gestionnaire de périphériques doit afficher « Qualcomm HS-USB QDLoader 9008 » ou « MediaTek Preloader ».","tip":"Installez les packs Drivers & DA Loaders fournis dans la bibliothèque pour éviter les erreurs de port COM.","calloutTargetLabel":"Aperçu Test-Point & Téléchargement Driver"},{"stepNumber":3,"title":"Télécharger le Loader Firehose (.ELF) adapté","actionInstruction":"Récupérez le fichier Firehose ou DA Loader compatible directement depuis la fiche technique.","explanation":"Un loader authentique évite les blocages d’authentification SLA/DA sur Xiaomi, Tecno, Infinix ou Samsung.","tip":"Vérifiez le checksum et la version Android avant tout flash complet.","calloutTargetLabel":"Packs Drivers & Firehose .ELF"}]'::jsonb,
  17,
  true
),
(
  'tech-academy-ai',
  'technician',
  'TOOLS',
  'Academy & Conseiller IA',
  'Expert',
  '2 min',
  'NextGen Academy PRO, Conseiller Atelier 24/7 & Support Ingénieur',
  'Perfectionnez votre équipe avec les formations PDF avancées et utilisez le Conseiller 24/7 intégré pour diagnostics, prix et commandes.',
  'tech_assistant',
  'Ouvrir Conseiller Atelier 24/7',
  false,
  'tech_academy_ai',
  'techHeroImg',
  'Formations techniques PDF et Conseiller Atelier intelligent connecté en direct aux données PRO',
  '[{"stepNumber":1,"title":"Former votre équipe avec NextGen Academy","actionInstruction":"Ouvrez « NextGen Academy » dans le menu latéral pour accéder aux modules avancés (EDL, ISP, Micro-soudure, iCloud, FRP).","explanation":"Les cours gratuits sont ouverts directement et les modules certifiés sont accessibles via un forfait Academy réglé sur votre Solde Atelier PRO.","tip":"La liseuse sécurisée permet de consulter les fiches directement au poste de réparation.","calloutTargetLabel":"Modules NextGen Academy PRO"},{"stepNumber":2,"title":"Consulter le Conseiller Atelier 24/7 autonome","actionInstruction":"Ouvrez « Conseiller Atelier 24/7 » et posez votre question (tarif PRO d’un service, schéma EDL d’un modèle, état d’une commande, solde).","explanation":"Le moteur intelligent interne interroge directement la base de connaissances atelier, vos commandes personnelles, les schémas et les prix usine en temps réel sans dépendre d’une API externe.","tip":"Indiquez un numéro de commande (#ORD...) ou un nom de processeur pour obtenir une fiche technique ciblée.","calloutTargetLabel":"Conseiller Atelier 24/7 en direct"},{"stepNumber":3,"title":"Escalader vers un ingénieur support si nécessaire","actionInstruction":"Cliquez sur « Passer à un Conseiller » pour transmettre une panne complexe ou un litige fournisseur à un technicien humain.","explanation":"Si une question technique inédite n’a pas encore de fiche dédiée, elle est automatiquement remontée à l’administrateur pour enrichir la base de connaissances.","tip":"Copiez exactement le log d’erreur de votre outil (UnlockTool/Odin/SP Flash) dans la conversation.","calloutTargetLabel":"Relais Ingénieur Support GSM"}]'::jsonb,
  18,
  true
),
(
  'client-license-rental',
  'client',
  'ORDERS',
  'Location · 1. Catalogue & Modes',
  'Débutant',
  '2 min',
  'Location (Partie 1) : Choisir Modes (USB Cloud vs Pool), Durées (10m–7j) & Réserver',
  'Découvrez les 2 modes de location, filtrez le catalogue live par durée (10 min à 7 jours), vérifiez la disponibilité et réservez avec code promo et garantie restituable.',
  'rentals',
  'Ouvrir Location de Licences',
  false,
  'rental_client_flow',
  'rentalLicenseImg',
  'Catalogue live, choix des modes Relais USB Cloud (10m–2h) ou Poste Direct (6h–7j) et réservation',
  '[{"stepNumber":1,"title":"Comprendre les 2 modes : Relais USB Cloud vs Poste Direct","actionInstruction":"Ouvrez « Location de Licences » et repérez la section explicative présentant « Relais USB Cloud (10m–2h) » et « Poste Direct Atelier (6h–7j) ».","explanation":"Le mode Relais USB Cloud est conçu pour une opération rapide à petit tarif (10 min, 20 min, 30 min, 1h, 2h) avec disponibilité quasi immédiate. Le mode Poste Direct vous réserve un créneau prolongé (6h, 12h, 24h ou 7 jours) pour plusieurs appareils.","tip":"Pour un seul déblocage FRP Samsung, Xiaomi ou Infinix déjà prêt à brancher, 10 à 30 minutes suffisent largement.","calloutTargetLabel":"Modes Relais USB Cloud & Poste Direct"},{"stepNumber":2,"title":"Filtrer le catalogue live et lire la disponibilité en direct","actionInstruction":"Utilisez les filtres (« Toutes durées », « Flash 10m – 2h », « Atelier 6h – 7j » et catégories), choisissez votre outil puis cliquez sur la durée voulue.","explanation":"Chaque fiche affiche en vert le nombre de postes libres immédiatement, ou l’heure estimée de prochaine disponibilité lorsqu’un poste est momentanément occupé.","tip":"Les opérations supportées et les tarifs exacts s’actualisent aussitôt en XOF ou USD selon votre choix en haut du site.","calloutTargetLabel":"Filtres Durées & Grille de Tarifs Live"},{"stepNumber":3,"title":"Réserver avec Code Promo et garantie temporaire restituable","actionInstruction":"Cliquez sur « Louer ce créneau », saisissez un code promo si vous en avez un, vérifiez le montant total (location + garantie restituable éventuelle) et confirmez.","explanation":"Le montant de la location et l’éventuelle garantie temporaire sont prélevés sur votre portefeuille. Cette garantie vous est restituée à 100 % sur votre solde à la fin normale de votre location.","tip":"Si votre solde est insuffisant, le bouton « Recharger » vous permet de créditer votre portefeuille sans quitter la page.","calloutTargetLabel":"Confirmation de Réservation & Caution"}]'::jsonb,
  19,
  true
),
(
  'client-rental-preflight',
  'client',
  'ORDERS',
  'Location · 2. Pre-Flight & Lanceur',
  'Essentiel',
  '2 min',
  'Location (Partie 2) : Check-list Pre-Flight, Chrono au 1er clic & Lanceur 1-Clic',
  'Préparez votre téléphone et vos pilotes USB pendant que le chronomètre reste en pause, validez la check-list Pre-Flight, démarrez au clic et ouvrez le lanceur.',
  'rentals',
  'Accéder au Cockpit Pre-Flight',
  false,
  'rental_preflight_flow',
  'rentalLicenseImg',
  'Préparation sans stress avant le démarrage du compte à rebours et accès en 1 clic',
  '[{"stepNumber":1,"title":"Installer le logiciel & préparer l’appareil (Statut EN PAUSE)","actionInstruction":"Dans le « Cockpit de vos Sessions » en haut de la page Location, cliquez sur « Télécharger le logiciel » puis installez vos pilotes USB.","explanation":"Juste après votre réservation, la session reste en statut « EN PAUSE » : aucune minute n’est décomptée tant que vous installez le programme et préparez votre câble USB.","tip":"Branchez d’abord votre téléphone et vérifiez qu’il est bien reconnu par Windows avant de démarrer le chronomètre.","calloutTargetLabel":"Statut EN PAUSE & Téléchargement Logiciel"},{"stepNumber":2,"title":"Cocher la Check-list Pre-Flight et démarrer le chrono au 1er clic","actionInstruction":"Vérifiez les points affichés dans la Check-list Pre-Flight, cochez la case de confirmation puis cliquez sur « Démarrer ma session ».","explanation":"Votre compte à rebours officiel démarre uniquement à l’instant où vous cliquez sur « Démarrer ma session ». Votre session reste liée à l’ordinateur utilisé pour le lancement.","tip":"Utilisez toujours un seul et même PC du début jusqu’à la fin de votre session de location.","calloutTargetLabel":"Check-list Pre-Flight & Bouton Démarrer"},{"stepNumber":3,"title":"Ouvrir le Lanceur / Accès 1-Clic pour travailler immédiatement","actionInstruction":"Une fois le chronomètre lancé, cliquez sur « Ouvrir Lanceur / Accès » pour afficher votre script de connexion ou les informations d’accès dédiées.","explanation":"La fenêtre du lanceur vous donne directement les instructions prêtes à copier et le lien de téléchargement officiel avec l’heure exacte de fin de session.","tip":"Gardez l’onglet du Cockpit ouvert pendant votre manipulation pour garder un œil sur le temps restant.","calloutTargetLabel":"Bouton Ouvrir Lanceur / Accès"}]'::jsonb,
  20,
  true
),
(
  'client-rental-cockpit',
  'client',
  'ORDERS',
  'Location · 3. Prolongation & Bonus',
  'Essentiel',
  '1 min',
  'Location (Partie 3) : Prolonger en direct, Check-Out Anticipé (+Bonus) & Historique',
  'Ajoutez +10m ou +30m en un clic sans interruption, libérez le poste plus tôt pour gagner du Cashback VIP et consultez l’historique complet de vos locations.',
  'rentals',
  'Voir le Cockpit & Historique',
  false,
  'rental_cockpit_flow',
  'rentalLicenseImg',
  'Chronomètre live, prolongations instantanées, libération anticipée bonifiée et historique',
  '[{"stepNumber":1,"title":"Surveiller le chronomètre live et la barre de progression","actionInstruction":"Suivez le compte à rebours (HH:MM:SS) et la barre d’avancement directement en haut de la page « Location de Licences ».","explanation":"La jauge reste verte tant qu’il vous reste du temps confortable, puis passe en alerte visuelle à l’approche des dernières minutes.","tip":"Dès que votre appareil redémarre et confirme le déblocage, vous pouvez clôturer la session pour économiser.","calloutTargetLabel":"Compteur Temps Restant & Jauge Live"},{"stepNumber":2,"title":"Prolonger en direct (+10m ou +30m) sans aucune coupure","actionInstruction":"Si l’opération prend plus de temps que prévu, cliquez simplement sur « + 10m » ou « + 30m » dans votre carte de session active.","explanation":"Le supplément est réglé depuis votre portefeuille et les minutes s’ajoutent immédiatement au compteur en cours, sans avoir besoin de réserver un nouveau poste.","tip":"Prévoyez toujours un peu de marge sur votre solde si vous flasher de gros firmwares.","calloutTargetLabel":"Boutons Prolongation +10m / +30m"},{"stepNumber":3,"title":"Check-Out Anticipé (+Bonus Cashback) & Tableau Historique","actionInstruction":"Dès que vous avez terminé avant la fin du chrono, cliquez sur « Check-Out Anticipé (+Bonus) », puis consultez le tableau « Historique de vos Locations » en bas de page.","explanation":"Le Check-Out Anticipé libère le poste aussitôt, vous reverse immédiatement la garantie temporaire sur votre solde et crédite un bonus de fidélité dans votre cagnotte Cashback VIP. L’historique conserve chaque montant, caution et bonus gagné.","tip":"Vous pouvez ensuite convertir votre cagnotte Cashback VIP en solde réel depuis l’onglet Fidélité & Parrainages.","calloutTargetLabel":"Bouton Check-Out Anticipé & Historique"}]'::jsonb,
  21,
  true
),
(
  'tech-license-rental',
  'technician',
  'ORDERS',
  'Location PRO · 1. Catalogue',
  'Atelier PRO',
  '2 min',
  'Location PRO (Partie 1) : Tarifs Atelier, Modes (USB Cloud / Pool) & Réservation',
  'Rentabilisez chaque intervention comptoir sans immobiliser de trésorerie annuelle : tarifs réduits Technicien PRO dès 10 minutes, disponibilité en direct et codes promo.',
  'tech_rentals',
  'Ouvrir Pool Location PRO',
  false,
  'rental_tech_flow',
  'rentalLicenseImg',
  'Catalogue Location PRO avec remise atelier automatique et durées flexibles 10m–7j',
  '[{"stepNumber":1,"title":"Choisir entre Relais USB Cloud (10m–2h) et Poste Direct (6h–7j)","actionInstruction":"Ouvrez « Location de Licences » depuis votre espace Technicien PRO et comparez les offres Flash USB Cloud et Poste Direct Atelier.","explanation":"Utilisez les micro-sessions 10m, 20m, 30m, 1h ou 2h pour un client ponctuel (FRP, Xiaomi, Pandora) et les formules 6h à 7 jours lorsque vous traitez plusieurs téléphones dans la journée.","tip":"Idéal pour rentabiliser un outil que vous n’avez pas encore acheté à l’année dès le premier client.","calloutTargetLabel":"Modes USB Cloud & Poste Direct PRO"},{"stepNumber":2,"title":"Profiter de la grille Tarifaire PRO et lire les postes libres","actionInstruction":"Filtrez par catégorie ou durée (« Flash 10m – 2h », « Atelier 6h – 7j »), vérifiez les postes disponibles et sélectionnez votre créneau.","explanation":"Vos tarifs réduits Technicien PRO s’affichent automatiquement sur chaque durée. Si tous les postes sont pris, l’heure estimée de libération s’affiche en temps réel.","tip":"Affichez le catalogue en XOF ou USD selon la devise de facturation de votre comptoir.","calloutTargetLabel":"Grille Tarifaire PRO & Disponibilité Live"},{"stepNumber":3,"title":"Réserver le créneau avec Code Promo & Garantie restituable","actionInstruction":"Cliquez sur « Louer ce créneau », appliquez un coupon compatible si disponible, vérifiez le récapitulatif et confirmez depuis votre Solde Atelier PRO.","explanation":"La réservation bloque immédiatement votre créneau tout en gardant le chronomètre en pause le temps de préparer votre poste.","tip":"La garantie temporaire éventuellement affichée vous est restituée intégralement en fin de session normale.","calloutTargetLabel":"Confirmation Réservation Atelier PRO"}]'::jsonb,
  22,
  true
),
(
  'tech-rental-preflight',
  'technician',
  'ORDERS',
  'Location PRO · 2. Pre-Flight & Lanceur',
  'Atelier PRO',
  '2 min',
  'Location PRO (Partie 2) : Drivers d’Établi, Check-list Pre-Flight & Auto-Launcher',
  'Optimisez chaque minute louée au comptoir : préparez le téléphone client pendant que la session est EN PAUSE, validez la check-list et ouvrez le lanceur 1-clic.',
  'tech_rentals',
  'Ouvrir Cockpit Pre-Flight PRO',
  false,
  'rental_preflight_flow',
  'rentalLicenseImg',
  'Mise en place des drivers atelier avant démarrage du chronomètre et lanceur rapide',
  '[{"stepNumber":1,"title":"Préparer le téléphone client avant le chrono (Statut EN PAUSE)","actionInstruction":"Téléchargez le logiciel si nécessaire depuis la carte de session EN PAUSE et connectez le smartphone du client en mode EDL 9008, BROM, Download ou MTP.","explanation":"Votre temps loué ne commence pas encore à s’écouler : vous ne consommez aucune seconde pendant la recherche de Test-Point ou l’installation des drivers USB.","tip":"Appuyez-vous sur la Schémathèque EDL PRO si vous avez besoin d’un point TP sur carte mère avant de lancer le chrono.","calloutTargetLabel":"Session EN PAUSE & Préparation Drivers"},{"stepNumber":2,"title":"Valider la Check-list Pre-Flight et démarrer au 1er clic","actionInstruction":"Cochez la confirmation Pre-Flight lorsque le port COM / ADB / MTP est stable dans le Gestionnaire de périphériques Windows, puis cliquez sur « Démarrer ma session ».","explanation":"Le compte à rebours démarre au clic sur votre poste de travail atelier. Utilisez exclusivement ce même PC pendant toute la durée de la session.","tip":"Pour les micro-sessions 10 min, préparez toujours le téléphone et le câble avant de cliquer sur Démarrer.","calloutTargetLabel":"Validation Pre-Flight & Démarrage Chrono"},{"stepNumber":3,"title":"Ouvrir le Lanceur / Accès 1-Clic au comptoir","actionInstruction":"Cliquez sur « Ouvrir Lanceur / Accès » pour récupérer votre script PowerShell prêt à exécuter ou vos éléments d’accès assignés.","explanation":"Vous disposez aussitôt des paramètres de connexion de la session active et du rappel exact de l’heure d’expiration.","tip":"Ne fermez pas la fenêtre Cockpit de votre navigateur pendant l’opération afin de conserver le suivi en direct.","calloutTargetLabel":"Auto-Launcher PowerShell & Accès PRO"}]'::jsonb,
  23,
  true
),
(
  'tech-rental-cockpit',
  'technician',
  'ORDERS',
  'Location PRO · 3. Prolongation & Cashback',
  'Atelier PRO',
  '1 min',
  'Location PRO (Partie 3) : Prolongation Express, Check-Out Cashback & Historique',
  'Enchaînez plusieurs appareils avec +10m/+30m en direct, empochez votre bonus Cashback VIP sur Check-Out Anticipé et suivez vos coûts dans l’Historique.',
  'tech_rentals',
  'Gérer Cockpit & Historique PRO',
  false,
  'rental_cockpit_flow',
  'rentalLicenseImg',
  'Prolongation sans coupure pour les appareils en série et bonus de libération anticipée',
  '[{"stepNumber":1,"title":"Prolonger en 1 clic (+10m ou +30m) pour un second appareil","actionInstruction":"Si un autre client se présente au comptoir ou si un flash dure plus longtemps, cliquez sur « + 10m » ou « + 30m » sur la session active.","explanation":"La durée s’allonge instantanément sans déconnexion ni redémarrage d’outil, en conservant vos tarifs Technicien PRO.","tip":"Gardez une petite réserve de trésorerie sur votre Solde Atelier PRO pour activer les prolongations en un clic.","calloutTargetLabel":"Prolongation Express +10m / +30m"},{"stepNumber":2,"title":"Exécuter le Check-Out Anticipé (+Bonus Cashback VIP)","actionInstruction":"Dès le dernier appareil terminé, cliquez sur « Check-Out Anticipé (+Bonus) » dans votre Cockpit.","explanation":"Le poste est libéré immédiatement, votre garantie temporaire est recréditée sur le Solde Atelier PRO et le bonus est ajouté à votre cagnotte Cashback VIP.","tip":"Sur une série de micro-locations, les bonus Check-Out cumulés réduisent sensiblement vos coûts d’outillage mensuels.","calloutTargetLabel":"Check-Out Anticipé & Crédit Cashback"},{"stepNumber":3,"title":"Suivre coûts, cautions et bonus dans l’Historique des Locations","actionInstruction":"Faites défiler vers le bas de la page Location pour consulter le tableau « Historique de vos Locations ».","explanation":"Chaque ligne détaille l’outil loué, la durée, le montant payé, le statut de restitution de la garantie et le bonus Cashback généré.","tip":"Combinez l’Historique des Locations et le journal Portefeuille & Factures pour votre bilan comptable atelier.","calloutTargetLabel":"Tableau Historique & Cautions Restituées"}]'::jsonb,
  24,
  true
)
ON CONFLICT (id) DO UPDATE SET
  audience = EXCLUDED.audience,
  category = EXCLUDED.category,
  category_label = EXCLUDED.category_label,
  level = EXCLUDED.level,
  duration = EXCLUDED.duration,
  title = EXCLUDED.title,
  summary = EXCLUDED.summary,
  target_tab = EXCLUDED.target_tab,
  action_button_label = EXCLUDED.action_button_label,
  triggers_wallet_modal = EXCLUDED.triggers_wallet_modal,
  visual_scene = EXCLUDED.visual_scene,
  illustrative_image = EXCLUDED.illustrative_image,
  illustrative_caption = EXCLUDED.illustrative_caption,
  steps = EXCLUDED.steps,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

-- ==============================================================================
-- 6. REALTIME REPLICATION CONFIGURATION
-- ==============================================================================

DO $$ 
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'profiles', 
    'services', 
    'orders', 
    'transactions', 
    'software_licenses', 
    'wholesale_providers', 
    'schematics', 
    'academy_plans', 
    'academy_tutorials', 
    'academy_subscriptions', 
    'knowledge_articles', 
    'promo_codes', 
    'promo_redemptions', 
    'platform_settings', 
    'chat_messages', 
    'admin_reviews',
    'chat_sessions',
    'admin_alerts',
    'user_behavior_sessions',
    'user_guides',
    'chat_expressions',
    'referral_logs',
    'rental_software_offers',
    'rental_master_slots',
    'rental_sessions',
    'rental_security_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables 
      WHERE pubname = 'supabase_realtime' 
      AND schemaname = 'public' 
      AND tablename = tbl
    ) THEN
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END;
    END IF;
  END LOOP;
END $$;
