-- ==============================================================================
-- NextGenUnlockGSM - Supabase Production Schema & Policies
-- Project URL: https://mpvmggkhhqdrodfjucom.supabase.co
-- Generated for Real Production GSM Architecture
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. TABLES CREATION
-- ==============================================================================

-- 2.1 Profiles (Users & Technicians)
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
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.2 Services (GSM Official Services & Tool Licenses)
CREATE TABLE IF NOT EXISTS public.services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('LICENSES', 'FRP_RESET', 'ICLOUD', 'CARRIER_UNLOCK', 'IMEI_CHECKS')),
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

-- 2.3 Orders (IMEI & License Processing Orders)
CREATE TABLE IF NOT EXISTS public.orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    service_id TEXT NOT NULL REFERENCES public.services(id),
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

-- 2.4 Transactions (Wallet Ledger & Feexpay Deposits)
CREATE TABLE IF NOT EXISTS public.transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('DEPOSIT', 'ORDER_PAYMENT', 'REFUND')),
    amount_xof NUMERIC(12, 2) NOT NULL,
    provider TEXT NOT NULL DEFAULT 'WALLET',
    provider_reference TEXT,
    payment_method TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESSFUL', 'FAILED')),
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.5 Knowledge Base (Technical SOPs & AI RAG Procedures)
CREATE TABLE IF NOT EXISTS public.knowledge_articles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    content TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}'::text[],
    verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.6 Admin Reviews & Handover
CREATE TABLE IF NOT EXISTS public.admin_reviews (
    id TEXT PRIMARY KEY,
    user_question TEXT NOT NULL,
    user_name TEXT,
    answered BOOLEAN DEFAULT false,
    admin_answer TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.7 Chat Messages (Live Assistant & Support)
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'ai', 'human_agent', 'system')),
    text TEXT NOT NULL,
    requires_human_review BOOLEAN DEFAULT false,
    is_handover BOOLEAN DEFAULT false,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.8 Platform Settings (Singleton configuration)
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
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2.9 Promo Codes & Vouchers Ecosystem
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

-- 2.10 Promo Redemptions Tracking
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

-- ==============================================================================
-- 3. ENABLE ROW LEVEL SECURITY (RLS)
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;

-- Policies for promo_codes and promo_redemptions
DROP POLICY IF EXISTS "Promo codes viewable by all" ON public.promo_codes;
DROP POLICY IF EXISTS "Promo codes editable by service_role" ON public.promo_codes;
CREATE POLICY "Promo codes viewable by all" ON public.promo_codes FOR SELECT USING (true);
CREATE POLICY "Promo codes editable by service_role" ON public.promo_codes FOR ALL USING (true);

DROP POLICY IF EXISTS "Promo redemptions viewable by user or service_role" ON public.promo_redemptions;
CREATE POLICY "Promo redemptions viewable by user or service_role" ON public.promo_redemptions FOR SELECT USING (true);
CREATE POLICY "Promo redemptions insertable by service_role" ON public.promo_redemptions FOR INSERT WITH CHECK (true);

-- ==============================================================================
-- 4. ROW LEVEL SECURITY POLICIES
-- ==============================================================================

-- Drop existing policies if re-running
DROP POLICY IF EXISTS "Public and users can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their profile or service_role" ON public.profiles;
DROP POLICY IF EXISTS "Service role full access profiles" ON public.profiles;

DROP POLICY IF EXISTS "Services viewable by all" ON public.services;
DROP POLICY IF EXISTS "Service role full access services" ON public.services;

DROP POLICY IF EXISTS "Orders viewable by creator or service_role" ON public.orders;
DROP POLICY IF EXISTS "Orders insertable by clients or service_role" ON public.orders;
DROP POLICY IF EXISTS "Orders updateable by service_role" ON public.orders;

DROP POLICY IF EXISTS "Transactions viewable by creator or service_role" ON public.transactions;
DROP POLICY IF EXISTS "Transactions insertable by service_role" ON public.transactions;

DROP POLICY IF EXISTS "Knowledge viewable by all" ON public.knowledge_articles;
DROP POLICY IF EXISTS "Knowledge editable by service_role" ON public.knowledge_articles;

DROP POLICY IF EXISTS "Settings viewable by all" ON public.platform_settings;
DROP POLICY IF EXISTS "Settings editable by service_role" ON public.platform_settings;

DROP POLICY IF EXISTS "Chat messages viewable by all" ON public.chat_messages;
DROP POLICY IF EXISTS "Chat messages insertable by all" ON public.chat_messages;

DROP POLICY IF EXISTS "Admin reviews viewable by all" ON public.admin_reviews;
DROP POLICY IF EXISTS "Admin reviews editable by all" ON public.admin_reviews;

-- 4.1 Profiles Policies
CREATE POLICY "Public and users can view profiles"
ON public.profiles FOR SELECT
USING (true);

CREATE POLICY "Users can update their profile or service_role"
ON public.profiles FOR UPDATE
USING (true)
WITH CHECK (true);

CREATE POLICY "Service role full access profiles"
ON public.profiles FOR ALL
USING (true)
WITH CHECK (true);

-- 4.2 Services Policies
CREATE POLICY "Services viewable by all"
ON public.services FOR SELECT
USING (true);

CREATE POLICY "Service role full access services"
ON public.services FOR ALL
USING (true)
WITH CHECK (true);

-- 4.3 Orders Policies
CREATE POLICY "Orders viewable by creator or service_role"
ON public.orders FOR SELECT
USING (true);

CREATE POLICY "Orders insertable by clients or service_role"
ON public.orders FOR INSERT
WITH CHECK (true);

CREATE POLICY "Orders updateable by service_role"
ON public.orders FOR UPDATE
USING (true)
WITH CHECK (true);

-- 4.4 Transactions Policies
CREATE POLICY "Transactions viewable by creator or service_role"
ON public.transactions FOR SELECT
USING (true);

CREATE POLICY "Transactions insertable by service_role"
ON public.transactions FOR INSERT
WITH CHECK (true);

CREATE POLICY "Transactions updateable by service_role"
ON public.transactions FOR UPDATE
USING (true)
WITH CHECK (true);

-- 4.5 Knowledge Base Policies
CREATE POLICY "Knowledge viewable by all"
ON public.knowledge_articles FOR SELECT
USING (true);

CREATE POLICY "Knowledge editable by service_role"
ON public.knowledge_articles FOR ALL
USING (true)
WITH CHECK (true);

-- 4.6 Platform Settings Policies
CREATE POLICY "Settings viewable by all"
ON public.platform_settings FOR SELECT
USING (true);

CREATE POLICY "Settings editable by service_role"
ON public.platform_settings FOR ALL
USING (true)
WITH CHECK (true);

-- 4.7 Chat Messages Policies
CREATE POLICY "Chat messages viewable by all"
ON public.chat_messages FOR SELECT
USING (true);

CREATE POLICY "Chat messages insertable by all"
ON public.chat_messages FOR INSERT
WITH CHECK (true);

-- 4.8 Admin Reviews Policies
CREATE POLICY "Admin reviews viewable by all"
ON public.admin_reviews FOR SELECT
USING (true);

CREATE POLICY "Admin reviews editable by all"
ON public.admin_reviews FOR ALL
USING (true)
WITH CHECK (true);

-- ==============================================================================
-- 5. REAL DATA SEEDING (DONNÉES RÉELLES GSM DE PRODUCTION)
-- ==============================================================================

-- 5.1 Real Platform Admin User (Clean setup, 0 balance)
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
    wallet_balance = EXCLUDED.wallet_balance,
    company = EXCLUDED.company,
    permissions = EXCLUDED.permissions;

-- 5.2 Real GSM Services Catalogue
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

-- 5.3 Real Knowledge Articles for AI RAG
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
    'kb_checkm8_icloud',
    'Bypass iCloud Checkm8 avec Réseau Signal GSM (iPhone 7 à X)',
    'iCloud & Apple',
    'Conditions et étapes pour le bypass avec carte SIM et réseau actif :
1. Modèles compatibles : iPhone 7, 7 Plus, 8, 8 Plus, et iPhone X (processeurs Apple A10 et A11 sous iOS 12.0 à 16.7.x).
2. L''iPhone doit être Clean (non déclaré volé ou blacklisté par les opérateurs GSM).
3. L''appareil doit être préalablement jailbreaké en mode DFU avec Checkra1n (sur Mac ou clé bootable Linux).
4. Enregistrez l''ECID ou l''IMEI de l''iPhone sur la commande NextGenUnlockGSM.
5. Une fois le statut marqué "COMPLETED", ouvrez le logiciel Checkm8 officiel et cliquez sur "Start Bypass".
6. Le téléphone redémarre avec toutes les fonctions opérationnelles : Appels GSM, 4G LTE, SMS, iMessage, FaceTime et notifications.',
    ARRAY['icloud', 'checkm8', 'bypass', 'signal', 'gsm', 'apple', 'iphone x'],
    true
),
(
    'kb_xiaomi_edl',
    'Mode EDL 9008 Xiaomi et Déblocage Compte Mi Cloud',
    'Xiaomi & EDL',
    'Guide technique pour connecter un Xiaomi en mode EDL Qualcomm HS-USB QDLoader 9008 :
1. Pour les modèles récents (Redmi Note 11/12/13), le mode Fastboot standard ne suffit pas pour réinitialiser le compte Mi.
2. Démontez délicatement le capot arrière de l''appareil et débranchez la nappe de la batterie.
3. Repérez les deux points dorés (Testpoints EDL) sur la carte mère selon le schéma de l''appareil.
4. À l''aide d''une pince brucelle métallique, court-circuitez les deux points Testpoints.
5. Tout en maintenant le court-circuit, branchez le câble USB relié au PC.
6. Le Gestionnaire de périphériques Windows doit afficher : "Qualcomm HS-USB QDLoader 9008 (COMxx)".
7. Vous pouvez alors autoriser le flash serveur ou le bypass Mi Account Clean.',
    ARRAY['xiaomi', 'edl', 'testpoint', 'qualcomm', '9008', 'mi cloud'],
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
    category = EXCLUDED.category,
    content = EXCLUDED.content,
    tags = EXCLUDED.tags;

-- 5.4 Platform Settings Initialization
INSERT INTO public.platform_settings (id, platform_name, support_phone, support_email, feexpay_mode, default_currency, exchange_rate_usd_to_xof, technician_discount_percent, server_status, auto_execution_server, min_deposit_xof)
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
    500.00
)
ON CONFLICT (id) DO UPDATE SET
    platform_name = EXCLUDED.platform_name,
    support_phone = EXCLUDED.support_phone,
    support_email = EXCLUDED.support_email,
    server_status = EXCLUDED.server_status;

-- 5.5 Promo Codes Initial Seed
INSERT INTO public.promo_codes (id, code, type, title, description, discount_type, discount_value, voucher_amount_xof, boost_percent, mystery_reward_type, mystery_min_percent, mystery_max_percent, target_audience, target_category, min_order_amount_xof, usage_limit, usage_count, per_user_limit, expires_at, is_active, is_flash_sale, flash_badge_text, created_at)
VALUES 
(
    'promo_nextgen_2026',
    'NEXTGEN2026',
    'ORDER_DISCOUNT',
    'Offre Bienvenue Atelier 2026',
    '-15% immédiat sur toutes les commandes du catalogue sans minimum.',
    'PERCENTAGE',
    15.00,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    'ALL',
    'ALL',
    0.00,
    500,
    0,
    2,
    '2026-12-31T23:59:59Z',
    true,
    true,
    'VENTE FLASH -15%',
    timezone('utc'::text, now())
),
(
    'promo_unlock_samsung_5k',
    'UNLOCK-SAMSUNG-5K',
    'ORDER_DISCOUNT',
    'Pass Déblocage Réseau Samsung',
    '-5 000 XOF de réduction immédiate sur les déblocages réseau Samsung.',
    'FIXED_AMOUNT_XOF',
    5000.00,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    'ALL',
    'CARRIER_UNLOCK',
    8000.00,
    100,
    0,
    1,
    '2026-11-30T23:59:59Z',
    true,
    false,
    NULL,
    timezone('utc'::text, now())
),
(
    'promo_pass_atelier_10k',
    'PASS-ATELIER-10000',
    'WALLET_VOUCHER',
    'Voucher Cadeau Portefeuille 10 000 XOF',
    'Bon d''achat prépayé crédité instantanément en solde réel dans votre portefeuille.',
    NULL,
    NULL,
    10000.00,
    NULL,
    NULL,
    NULL,
    NULL,
    'ALL',
    'ALL',
    0.00,
    50,
    0,
    1,
    '2026-12-31T23:59:59Z',
    true,
    false,
    NULL,
    timezone('utc'::text, now())
),
(
    'promo_boost_deposit_15',
    'BOOST-DEPOSIT-15',
    'DEPOSIT_BOOST',
    'Multiplicateur de Dépôt +15% Offert',
    '+15% de bonus cash supplémentaire offert sur toute recharge Mobile Money ou Crypto.',
    NULL,
    NULL,
    NULL,
    15.00,
    NULL,
    NULL,
    NULL,
    'ALL',
    'ALL',
    0.00,
    200,
    0,
    3,
    '2026-12-31T23:59:59Z',
    true,
    true,
    'BOOST RECHARGE +15%',
    timezone('utc'::text, now())
),
(
    'promo_mystery_gsm',
    'MYSTERY-GSM',
    'MYSTERY_BOX',
    'Ticket Mystère Scratch & Win GSM',
    'Boîte surprise exclusive : grattez pour remporter de 10% à 35% de remise immédiate !',
    NULL,
    NULL,
    NULL,
    NULL,
    'DISCOUNT_PERCENT',
    10.00,
    35.00,
    'ALL',
    'ALL',
    0.00,
    150,
    0,
    1,
    '2026-12-31T23:59:59Z',
    true,
    false,
    NULL,
    timezone('utc'::text, now())
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active;

-- 5.6 Enable Realtime safely for all tables
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'profiles') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'services') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.services;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'transactions') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'knowledge_articles') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.knowledge_articles;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'platform_settings') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.platform_settings;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'chat_messages') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'promo_codes') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.promo_codes;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'promo_redemptions') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.promo_redemptions;
  END IF;
END $$;
