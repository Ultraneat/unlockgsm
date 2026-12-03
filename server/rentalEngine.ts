import crypto from 'crypto';
import {
  MasterLicenseSlot,
  RentalAvailabilitySummary,
  RentalSecurityAuditLog,
  RentalSession,
  RentalSoftwareOffer,
  Transaction,
  UserProfile,
} from '../src/types.ts';

// Server-side cryptographic key for AES-256-GCM Master Credential Vault & HMAC Ephemeral Tokens
const RUNTIME_VAULT_KEY_SEED =
  process.env.RENTAL_VAULT_SECRET && process.env.RENTAL_VAULT_SECRET.trim().length >= 16
    ? process.env.RENTAL_VAULT_SECRET.trim()
    : crypto
        .createHash('sha256')
        .update(process.env.SUPABASE_SERVICE_ROLE_KEY || 'nextgenunlockgsm_persistent_vault_key_v1')
        .digest('hex');

const AES_VAULT_KEY = crypto.scryptSync(RUNTIME_VAULT_KEY_SEED, 'nextgen_rental_vault_salt_v1', 32);

export interface InternalMasterSlotRecord extends MasterLicenseSlot {
  encryptedSecretPayload?: string;
}

export function maskLoginHint(username: string): string {
  const clean = (username || '').trim();
  if (!clean) return 'vault-protected';
  if (clean.includes('@')) {
    const [local, domain] = clean.split('@');
    const head = local.slice(0, 2);
    return `${head}***@${domain}`;
  }
  if (clean.length <= 4) return `${clean[0]}***`;
  return `${clean.slice(0, 3)}***${clean.slice(-2)}`;
}

export function encryptVaultCredential(username: string, secret: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_VAULT_KEY, iv);
  const payload = JSON.stringify({ username, secret, ts: Date.now() });
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptVaultCredential(cipherText: string): { username: string; secret: string } | null {
  try {
    const parts = cipherText.split(':');
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const data = Buffer.from(parts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', AES_VAULT_KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted);
    return { username: parsed.username || '', secret: parsed.secret || '' };
  } catch {
    return null;
  }
}

export function signEphemeralSessionToken(sessionId: string, userId: string, slotId: string): string {
  const nonce = crypto.randomBytes(4).toString('hex').toUpperCase();
  const sig = crypto
    .createHmac('sha256', AES_VAULT_KEY)
    .update(`${sessionId}:${userId}:${slotId}:${nonce}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  return `RENT-${nonce}-${sig}`;
}

export function createDefaultRentalSoftwareOffers(): RentalSoftwareOffer[] {
  return [
    {
      id: 'rent_unlocktool',
      name: 'UnlockTool Server Edition',
      slug: 'unlocktool',
      brand: 'UnlockTool',
      category: 'ALL-IN-ONE GSM',
      description:
        'Outil de référence pour Xiaomi EDL/Bootloader, Samsung FRP/MDM, Tecno/Infinix, Oppo, Vivo et iPhone Ramdisk. Choisissez une micro-session (10m–2h) en relais instantané ou une session atelier (6h–7j).',
      supportedOperations: [
        'FRP Samsung / Xiaomi / Tecno / Infinix',
        'Xiaomi Mi Account & EDL Auth',
        'iPhone Passcode / Hello Ramdisk',
        'Unlock Bootloader & Flash',
      ],
      downloadUrl: 'https://unlocktool.net/download/',
      driverChecklist: [
        'UnlockTool.exe dernière version installé sur Windows 10/11',
        'Pilotes USB MediaTek VCOM & Qualcomm HS-USB QDLoader 9008 installés',
        'Câble USB-C / Micro-USB fiable connecté directement au PC (sans hub instable)',
      ],
      pcCooldownMinutes: 360, // 6h cooldown officiel éditeur sur changement de PC
      escrowDepositXof: 1000,
      allowEarlyCheckoutBonus: true,
      earlyCheckoutBonusPercent: 5,
      status: 'ACTIVE',
      durations: [
        { id: 'ut_10m', label: '10 Minutes Flash', durationMinutes: 10, priceXOF: 450, proPriceXOF: 350, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'ut_20m', label: '20 Minutes Express', durationMinutes: 20, priceXOF: 700, proPriceXOF: 550, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'ut_30m', label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 1000, proPriceXOF: 800, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
        { id: 'ut_1h', label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 1400, proPriceXOF: 1150, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'ut_2h', label: '2 Heures USB Cloud', durationMinutes: 120, priceXOF: 2200, proPriceXOF: 1800, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'ut_6h', label: '6 Heures Pool Direct', durationMinutes: 360, priceXOF: 2500, proPriceXOF: 2100, accessMode: 'POOL_DIRECT_LOGIN', isPopular: true, isActive: true },
        { id: 'ut_12h', label: '12 Heures Pool Direct', durationMinutes: 720, priceXOF: 3800, proPriceXOF: 3200, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
        { id: 'ut_24h', label: '24 Heures Journée Pro', durationMinutes: 1440, priceXOF: 5500, proPriceXOF: 4600, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
        { id: 'ut_7d', label: '7 Jours Semaine Atelier', durationMinutes: 10080, priceXOF: 18000, proPriceXOF: 15000, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
      ],
      createdAt: '2026-01-10T08:00:00Z',
    },
    {
      id: 'rent_tsm_pro',
      name: 'TSM Tool PRO',
      slug: 'tsm-pro',
      brand: 'TSM',
      category: 'MTK & QUALCOMM',
      description:
        'Spécialiste ultra-rapide Samsung MDM/KG, Motorola FRP, Realme/Oppo Qualcomm & MediaTek sans crédit supplémentaire.',
      supportedOperations: [
        'Samsung KG / MDM / FRP ADB & MTP',
        'MediaTek Auth Bypass & Format',
        'Qualcomm Firehose Read/Write',
        'Motorola Fastboot / Factory Unlock',
      ],
      downloadUrl: 'https://tsm-tool.com/',
      driverChecklist: [
        'Client TSM Tool Pro installé et à jour',
        'Pilotes Samsung Mobile USB & Qualcomm 9008 actifs',
        'Antivirus mis en pause pour le dossier TSM',
      ],
      pcCooldownMinutes: 360,
      escrowDepositXof: 800,
      allowEarlyCheckoutBonus: true,
      earlyCheckoutBonusPercent: 5,
      status: 'ACTIVE',
      durations: [
        { id: 'tsm_10m', label: '10 Minutes Flash', durationMinutes: 10, priceXOF: 400, proPriceXOF: 300, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'tsm_20m', label: '20 Minutes Express', durationMinutes: 20, priceXOF: 650, proPriceXOF: 500, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'tsm_30m', label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 900, proPriceXOF: 700, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
        { id: 'tsm_1h', label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 1300, proPriceXOF: 1050, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'tsm_2h', label: '2 Heures USB Cloud', durationMinutes: 120, priceXOF: 2000, proPriceXOF: 1650, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'tsm_12h', label: '12 Heures Pool Direct', durationMinutes: 720, priceXOF: 3200, proPriceXOF: 2700, accessMode: 'POOL_DIRECT_LOGIN', isPopular: true, isActive: true },
        { id: 'tsm_24h', label: '24 Heures Journée Pro', durationMinutes: 1440, priceXOF: 4800, proPriceXOF: 4000, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
      ],
      createdAt: '2026-01-12T08:00:00Z',
    },
    {
      id: 'rent_pandora',
      name: 'Pandora Digital (Z3X Team)',
      slug: 'pandora-digital',
      brand: 'Z3X Pandora',
      category: 'MTK & UNISOC',
      description:
        'L’outil ultime MediaTek & Unisoc (SPD) pour les marques Tecno, Infinix, Itel, Xiaomi, Oppo et Nokia récents.',
      supportedOperations: [
        'Déblocage Réseau & Bootloader MTK/Unisoc',
        'Réparation NVRAM / Baseband & IMEI Original',
        'Suppression PayJoy / MDM Tecno & Infinix',
        'Dump Partition & Read Firmware',
      ],
      downloadUrl: 'https://z3x-team.com/',
      driverChecklist: [
        'Pandora Digital Software v7+ installé',
        'Drivers LibUSB Win32 & Mediatek Preloader installés',
        'Téléphone chargé à au moins 40%',
      ],
      pcCooldownMinutes: 1440, // 24h cooldown éditeur
      escrowDepositXof: 1500,
      allowEarlyCheckoutBonus: true,
      earlyCheckoutBonusPercent: 6,
      status: 'ACTIVE',
      durations: [
        { id: 'pan_20m', label: '20 Minutes Express', durationMinutes: 20, priceXOF: 950, proPriceXOF: 800, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'pan_30m', label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 1400, proPriceXOF: 1150, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
        { id: 'pan_1h', label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 2100, proPriceXOF: 1750, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'pan_2h', label: '2 Heures USB Cloud', durationMinutes: 120, priceXOF: 3400, proPriceXOF: 2800, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'pan_24h', label: '24 Heures Pool Direct', durationMinutes: 1440, priceXOF: 7500, proPriceXOF: 6300, accessMode: 'POOL_DIRECT_LOGIN', isPopular: true, isActive: true },
        { id: 'pan_48h', label: '48 Heures Atelier Intensif', durationMinutes: 2880, priceXOF: 12500, proPriceXOF: 10500, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
      ],
      createdAt: '2026-01-15T08:00:00Z',
    },
    {
      id: 'rent_chimera',
      name: 'Chimera Tool PRO',
      slug: 'chimera',
      brand: 'ChimeraTool',
      category: 'SAMSUNG & MULTI-BRAND',
      description:
        'Solution premium Samsung Exynos/Qualcomm, Huawei, LG et Xiaomi pour réparation réseau, FRP et certificats.',
      supportedOperations: [
        'Samsung Carrier Relock / Patch Cert',
        'Reset FRP Samsung / Huawei / Motorola',
        'Lecture Informations RMM / Knox',
        'Flash Firmware Officiel Automatisé',
      ],
      downloadUrl: 'https://chimeratool.com/en/download',
      driverChecklist: [
        'Installateur ChimeraTool complet (avec tous pilotes) installé',
        'Connexion Internet stable minimum 5 Mbps',
      ],
      pcCooldownMinutes: 2880, // 48h cooldown Chimera officiel
      escrowDepositXof: 2000,
      allowEarlyCheckoutBonus: true,
      earlyCheckoutBonusPercent: 5,
      status: 'ACTIVE',
      durations: [
        { id: 'chi_20m', label: '20 Minutes Express', durationMinutes: 20, priceXOF: 1200, proPriceXOF: 950, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'chi_30m', label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 1700, proPriceXOF: 1400, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
        { id: 'chi_1h', label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 2600, proPriceXOF: 2150, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'chi_2h', label: '2 Heures USB Cloud', durationMinutes: 120, priceXOF: 4200, proPriceXOF: 3500, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'chi_48h', label: '48 Heures Pool Direct', durationMinutes: 2880, priceXOF: 14500, proPriceXOF: 12000, accessMode: 'POOL_DIRECT_LOGIN', isPopular: true, isActive: true },
      ],
      createdAt: '2026-01-18T08:00:00Z',
    },
    {
      id: 'rent_griffin_cheetah',
      name: 'Griffin Unlocker & Cheetah Pro',
      slug: 'griffin-cheetah',
      brand: 'Griffin / Cheetah',
      category: 'APPLE & ANDROID',
      description:
        'Duo spécialisé Bypass iPhone iOS 12–17, Samsung FRP One-Click et diagnostic matériel avancé.',
      supportedOperations: [
        'Bypass iCloud iPhone avec Signal (modèles compatibles)',
        'Samsung FRP MTP / Download Mode',
        'Xiaomi Sideload & Qualcomm Reset',
      ],
      downloadUrl: 'https://griffin-unlocker.com/',
      driverChecklist: [
        'iTunes & Apple Mobile Device Support installés',
        'Pilotes Samsung & ADB actifs',
      ],
      pcCooldownMinutes: 360,
      escrowDepositXof: 800,
      allowEarlyCheckoutBonus: true,
      earlyCheckoutBonusPercent: 5,
      status: 'ACTIVE',
      durations: [
        { id: 'grf_10m', label: '10 Minutes Flash', durationMinutes: 10, priceXOF: 450, proPriceXOF: 350, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'grf_20m', label: '20 Minutes Express', durationMinutes: 20, priceXOF: 750, proPriceXOF: 600, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'grf_30m', label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 1050, proPriceXOF: 850, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
        { id: 'grf_1h', label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 1500, proPriceXOF: 1250, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'grf_6h', label: '6 Heures Pool Direct', durationMinutes: 360, priceXOF: 2600, proPriceXOF: 2150, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
        { id: 'grf_24h', label: '24 Heures Journée Pro', durationMinutes: 1440, priceXOF: 5200, proPriceXOF: 4300, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
      ],
      createdAt: '2026-01-20T08:00:00Z',
    },
    {
      id: 'rent_borneo',
      name: 'Borneo Schematics & Bitmaps',
      slug: 'borneo-schematics',
      brand: 'Borneo',
      category: 'MICROSOLDOUT & SCHÉMAS',
      description:
        'Base mondiale de schémas cartes mères, valeurs de diode, lignes d’alimentation, ISP Pinouts et solutions de panne matérielle.',
      supportedOperations: [
        'Bitmap PCB Interactif iPhone, Samsung, Xiaomi, Tecno',
        'Valeurs Ohm / Diode sur connecteurs FPC',
        'Tracés Charge, Affichage, Réseau, Audio & Backlight',
      ],
      downloadUrl: 'https://borneoschematics.com/',
      driverChecklist: [
        'Client Windows Borneo Schematics installé',
        'Connexion Internet stable',
      ],
      pcCooldownMinutes: 720,
      escrowDepositXof: 500,
      allowEarlyCheckoutBonus: true,
      earlyCheckoutBonusPercent: 5,
      status: 'ACTIVE',
      durations: [
        { id: 'brn_30m', label: '30 Minutes Diagnostic', durationMinutes: 30, priceXOF: 600, proPriceXOF: 450, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'brn_1h', label: '1 Heure Atelier', durationMinutes: 60, priceXOF: 950, proPriceXOF: 750, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
        { id: 'brn_2h', label: '2 Heures Microsoudure', durationMinutes: 120, priceXOF: 1500, proPriceXOF: 1200, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
        { id: 'brn_24h', label: '24 Heures Poste Double', durationMinutes: 1440, priceXOF: 2800, proPriceXOF: 2200, accessMode: 'POOL_DIRECT_LOGIN', isPopular: true, isActive: true },
        { id: 'brn_7d', label: '7 Jours Semaine Atelier', durationMinutes: 10080, priceXOF: 9500, proPriceXOF: 7500, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
      ],
      createdAt: '2026-01-22T08:00:00Z',
    },
  ];
}

export function createDefaultMasterSlots(): InternalMasterSlotRecord[] {
  const mkSlot = (
    id: string,
    softwareId: string,
    accountLabel: string,
    user: string,
    pass: string,
    maxConcurrentSessions: number,
    pcCooldownMinutes: number,
    supportsUsbBridge: boolean,
    bridgeHostLabel: string | undefined,
    annualCostXof: number,
    totalRentalsCount: number,
    totalRevenueXof: number
  ): InternalMasterSlotRecord => ({
    id,
    softwareId,
    accountLabel,
    maskedLoginHint: maskLoginHint(user),
    encryptedSecretPayload: encryptVaultCredential(user, pass),
    maxConcurrentSessions,
    pcCooldownMinutes,
    supportsUsbBridge,
    bridgeHostLabel,
    annualCostXof,
    expiresAt: '2027-06-30T23:59:59Z',
    status: 'AVAILABLE',
    activeSessionIds: [],
    cooldownEndsAt: null,
    totalRentalsCount,
    totalRevenueXof,
    createdAt: '2026-01-10T09:00:00Z',
  });

  return [
    mkSlot('slot_ut_1', 'rent_unlocktool', 'UnlockTool Master #1 (Node USB Cloud A)', 'ut_master_01@nextgenunlockgsm.pro', 'VaultMasterUT#01', 1, 0, true, 'Relay-BJ-Node01', 35000, 0, 0),
    mkSlot('slot_ut_2', 'rent_unlocktool', 'UnlockTool Master #2 (Pool Direct A)', 'ut_pool_02@nextgenunlockgsm.pro', 'VaultPoolUT#02', 1, 360, false, undefined, 35000, 0, 0),
    mkSlot('slot_ut_3', 'rent_unlocktool', 'UnlockTool Master #3 (Pool Direct B)', 'ut_pool_03@nextgenunlockgsm.pro', 'VaultPoolUT#03', 1, 360, false, undefined, 35000, 0, 0),
    mkSlot('slot_tsm_1', 'rent_tsm_pro', 'TSM PRO Master #1 (Node USB Cloud)', 'tsm_cloud_01@nextgenunlockgsm.pro', 'VaultTSM#01', 1, 0, true, 'Relay-BJ-Node02', 28000, 0, 0),
    mkSlot('slot_tsm_2', 'rent_tsm_pro', 'TSM PRO Master #2 (Pool Direct)', 'tsm_pool_02@nextgenunlockgsm.pro', 'VaultTSM#02', 1, 360, false, undefined, 28000, 0, 0),
    mkSlot('slot_pan_1', 'rent_pandora', 'Pandora Digital #1 (Node USB Cloud)', 'pandora_cloud_01@nextgenunlockgsm.pro', 'VaultPandora#01', 1, 0, true, 'Relay-BJ-Node03', 55000, 0, 0),
    mkSlot('slot_pan_2', 'rent_pandora', 'Pandora Digital #2 (Pool Direct 24h)', 'pandora_pool_02@nextgenunlockgsm.pro', 'VaultPandora#02', 1, 1440, false, undefined, 55000, 0, 0),
    mkSlot('slot_chi_1', 'rent_chimera', 'Chimera PRO #1 (Node USB Cloud)', 'chimera_cloud_01@nextgenunlockgsm.pro', 'VaultChimera#01', 1, 0, true, 'Relay-BJ-Node04', 65000, 0, 0),
    mkSlot('slot_chi_2', 'rent_chimera', 'Chimera PRO #2 (Pool Direct 48h)', 'chimera_pool_02@nextgenunlockgsm.pro', 'VaultChimera#02', 1, 2880, false, undefined, 65000, 0, 0),
    mkSlot('slot_grf_1', 'rent_griffin_cheetah', 'Griffin/Cheetah #1 (USB Cloud + Pool)', 'griffin_01@nextgenunlockgsm.pro', 'VaultGriffin#01', 1, 360, true, 'Relay-BJ-Node05', 32000, 0, 0),
    mkSlot('slot_brn_1', 'rent_borneo', 'Borneo Dual-PC Master #1', 'borneo_dual_01@nextgenunlockgsm.pro', 'VaultBorneo#01', 2, 720, true, 'Relay-BJ-Node06', 30000, 0, 0),
  ];
}

export function formatWaitTimeFR(totalSeconds: number): string {
  const safe = Math.max(1, Math.ceil(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return mins > 0 ? `${hrs} h ${mins} min` : `${hrs} h`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins} min ${secs} s` : `${mins} min`;
  }
  return `${secs} s`;
}

export function isSlotLicenseExpired(
  slot: Pick<InternalMasterSlotRecord, 'expiresAt'>,
  nowMs = Date.now()
): boolean {
  if (!slot.expiresAt) return false;
  const expMs = new Date(slot.expiresAt).getTime();
  return !isNaN(expMs) && expMs <= nowMs;
}

export function normalizeSlotExpiresAt(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const dt = new Date(`${trimmed}T23:59:59.000Z`);
    return isNaN(dt.getTime()) ? null : dt.toISOString();
  }
  const dt = new Date(trimmed);
  return isNaN(dt.getTime()) ? null : dt.toISOString();
}

export function computeSoftwareSlotOccupancy(params: {
  softwareId: string;
  accessMode: string;
  slots: InternalMasterSlotRecord[];
  sessions: RentalSession[];
}): {
  occupied: boolean;
  hasOperationalSlot: boolean;
  freeSlot: InternalMasterSlotRecord | null;
  remainingSeconds: number;
  nextAvailableAt: string | null;
  waitMessage: string | null;
} {
  const { softwareId, accessMode, slots, sessions } = params;
  const nowMs = Date.now();

  const operationalSlots = slots.filter(
    (sl) =>
      sl.softwareId === softwareId &&
      sl.status !== 'MAINTENANCE' &&
      sl.status !== 'LOCKED_ABUSE' &&
      !isSlotLicenseExpired(sl, nowMs)
  );

  if (operationalSlots.length === 0) {
    return {
      occupied: true,
      hasOperationalSlot: false,
      freeSlot: null,
      remainingSeconds: 0,
      nextAvailableAt: null,
      waitMessage: 'Cet outil est momentanément en maintenance. Veuillez réessayer plus tard.',
    };
  }

  const isFree = (sl: InternalMasterSlotRecord) =>
    !isSlotLicenseExpired(sl, nowMs) &&
    (sl.status === 'AVAILABLE' ||
      (sl.status === 'RENTED' && (sl.activeSessionIds?.length || 0) < sl.maxConcurrentSessions));

  const preferredFree =
    operationalSlots.find((sl) => isFree(sl) && (accessMode !== 'CLOUD_USB_BRIDGE' || sl.supportsUsbBridge)) ||
    operationalSlots.find((sl) => isFree(sl));

  if (preferredFree) {
    return {
      occupied: false,
      hasOperationalSlot: true,
      freeSlot: preferredFree,
      remainingSeconds: 0,
      nextAvailableAt: null,
      waitMessage: null,
    };
  }

  // No slot free right now -> calculate remaining time from active users / cooldown
  const candidateEndTimes: number[] = [];
  for (const sl of operationalSlots) {
    if (sl.status === 'COOLDOWN' && sl.cooldownEndsAt) {
      const t = new Date(sl.cooldownEndsAt).getTime();
      if (!isNaN(t) && t > nowMs) candidateEndTimes.push(t);
    } else if (sl.status === 'RENTED') {
      const activeForSlot = sessions.filter(
        (sess) => sess.slotId === sl.id && sess.status === 'ACTIVE'
      );
      for (const sess of activeForSlot) {
        const endMs = sess.endsAt
          ? new Date(sess.endsAt).getTime() + (sl.supportsUsbBridge ? 0 : (sl.pcCooldownMinutes || 0) * 60000)
          : nowMs + sess.durationMinutes * 60000;
        if (!isNaN(endMs) && endMs > nowMs) {
          candidateEndTimes.push(endMs);
        }
      }
    }
  }

  const earliestMs = candidateEndTimes.length > 0 ? Math.min(...candidateEndTimes) : nowMs + 60000;
  const remainingSeconds = Math.max(1, Math.ceil((earliestMs - nowMs) / 1000));
  const nextAvailableAt = new Date(earliestMs).toISOString();

  return {
    occupied: true,
    hasOperationalSlot: true,
    freeSlot: null,
    remainingSeconds,
    nextAvailableAt,
    waitMessage: `Un autre utilisateur est actuellement connecté sur cet outil. Veuillez patienter encore ${formatWaitTimeFR(remainingSeconds)} avant de vous connecter.`,
  };
}

export function computeOfferAvailability(
  offer: RentalSoftwareOffer,
  slots: InternalMasterSlotRecord[],
  sessions: RentalSession[]
): RentalAvailabilitySummary {
  const nowMs = Date.now();
  const offerSlots = slots.filter((s) => s.softwareId === offer.id);
  const availableNowSlots = offerSlots.filter(
    (s) =>
      !isSlotLicenseExpired(s, nowMs) &&
      (s.status === 'AVAILABLE' || (s.status === 'RENTED' && (s.activeSessionIds?.length || 0) < s.maxConcurrentSessions))
  ).length;
  const rentedSlots = offerSlots.filter((s) => s.status === 'RENTED').length;
  const cooldownSlots = offerSlots.filter((s) => s.status === 'COOLDOWN' && !isSlotLicenseExpired(s, nowMs)).length;
  const usbBridgeSlots = offerSlots.filter(
    (s) => s.supportsUsbBridge && s.status !== 'MAINTENANCE' && s.status !== 'LOCKED_ABUSE' && !isSlotLicenseExpired(s, nowMs)
  ).length;

  let nextAvailableAt: string | null = null;
  if (availableNowSlots === 0 && offerSlots.length > 0) {
    const candidateTimes: number[] = [];
    for (const sl of offerSlots) {
      if (isSlotLicenseExpired(sl, nowMs)) continue;
      if (sl.status === 'COOLDOWN' && sl.cooldownEndsAt) {
        const t = new Date(sl.cooldownEndsAt).getTime();
        if (!isNaN(t)) candidateTimes.push(t);
      } else if (sl.status === 'RENTED') {
        const slotSessions = sessions.filter(
          (sess) => sess.slotId === sl.id && sess.status === 'ACTIVE'
        );
        for (const sess of slotSessions) {
          const endMs = sess.endsAt
            ? new Date(sess.endsAt).getTime() + (sl.supportsUsbBridge ? 0 : (sl.pcCooldownMinutes || 0) * 60000)
            : nowMs + sess.durationMinutes * 60000;
          if (!isNaN(endMs)) candidateTimes.push(endMs);
        }
      }
    }
    if (candidateTimes.length > 0) {
      nextAvailableAt = new Date(Math.min(...candidateTimes)).toISOString();
    }
  }

  const activeSessionsCount = sessions.filter(
    (sess) => sess.softwareId === offer.id && sess.status === 'ACTIVE'
  ).length;

  return {
    totalSlots: offerSlots.length,
    availableNowSlots,
    rentedSlots,
    cooldownSlots,
    usbBridgeSlots,
    nextAvailableAt,
    activeSessionsCount,
  };
}

export function reconcileRentalLifecycle(params: {
  slots: InternalMasterSlotRecord[];
  sessions: RentalSession[];
  offers: RentalSoftwareOffer[];
  auditLogs: RentalSecurityAuditLog[];
  users: UserProfile[];
  transactions: Transaction[];
  currentUser: UserProfile | null;
  onUserRefundEscrow?: (user: UserProfile, txn: Transaction) => void;
}): boolean {
  const { slots, sessions, offers, auditLogs, users, transactions, currentUser, onUserRefundEscrow } = params;
  const nowMs = Date.now();
  let changed = false;

  // 1A. Ensure slots only track currently ACTIVE sessions (READY_TO_START or finished sessions never lock a slot)
  const activeSessionIdSet = new Set(sessions.filter((s) => s.status === 'ACTIVE').map((s) => s.id));
  for (const slot of slots) {
    const prevIds = Array.isArray(slot.activeSessionIds) ? slot.activeSessionIds : [];
    const filteredIds = prevIds.filter((id) => activeSessionIdSet.has(id));
    if (filteredIds.length !== prevIds.length) {
      slot.activeSessionIds = filteredIds;
      changed = true;
    }
    if (slot.status === 'RENTED' && filteredIds.length < slot.maxConcurrentSessions) {
      slot.status = isSlotLicenseExpired(slot, nowMs) ? 'MAINTENANCE' : 'AVAILABLE';
      slot.cooldownEndsAt = null;
      changed = true;
    }
  }

  // 1B. Auto-expire ACTIVE sessions whose countdown hit 0 (Kill-Switch)
  for (const sess of sessions) {
    if (sess.status === 'ACTIVE' && sess.endsAt && new Date(sess.endsAt).getTime() <= nowMs) {
      sess.status = 'EXPIRED';
      sess.endedAt = new Date(nowMs).toISOString();
      changed = true;

      auditLogs.unshift({
        id: `rlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: sess.endedAt,
        severity: 'INFO',
        eventType: 'KILL_SWITCH_EXPIRED',
        sessionId: sess.id,
        slotId: sess.slotId,
        userId: sess.userId,
        userName: sess.userName,
        softwareName: sess.softwareName,
        message: `Fin automatique de session (${sess.durationLabel}) sur ${sess.slotLabel}. Kill-Switch exécuté et jeton révoqué.`,
      });

      // Release Escrow cleanly if held
      if (sess.escrowStatus === 'HELD' && sess.escrowHeldXof > 0) {
        sess.escrowStatus = 'RELEASED';
        const usr = users.find((u) => u.id === sess.userId);
        if (usr) {
          usr.wallet_balance += sess.escrowHeldXof;
          if (currentUser && currentUser.id === usr.id) {
            currentUser.wallet_balance = usr.wallet_balance;
          }
          const refundTxn: Transaction = {
            id: `TXN-ESC-${Date.now().toString().slice(-5)}`,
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
            description: `Restitution caution location [${sess.softwareName} · ${sess.durationLabel}] : +${sess.escrowHeldXof.toLocaleString('fr-FR')} XOF`,
            created_at: sess.endedAt,
          };
          transactions.unshift(refundTxn);
          if (onUserRefundEscrow) onUserRefundEscrow(usr, refundTxn);
        }
        auditLogs.unshift({
          id: `rlog_esc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: sess.endedAt,
          severity: 'INFO',
          eventType: 'ESCROW_RELEASED',
          sessionId: sess.id,
          slotId: sess.slotId,
          userId: sess.userId,
          userName: sess.userName,
          softwareName: sess.softwareName,
          message: `Caution de ${sess.escrowHeldXof.toLocaleString('fr-FR')} XOF restituée automatiquement au portefeuille.`,
        });
      }

      // Free slot, lock if master license expired, or trigger PC-Change Cooldown
      const slot = slots.find((sl) => sl.id === sess.slotId);
      if (slot) {
        slot.activeSessionIds = (slot.activeSessionIds || []).filter((id) => id !== sess.id);
        if (slot.activeSessionIds.length === 0 && slot.status === 'RENTED') {
          if (isSlotLicenseExpired(slot, nowMs)) {
            slot.status = 'MAINTENANCE';
            slot.cooldownEndsAt = null;
          } else if (sess.accessMode === 'POOL_DIRECT_LOGIN' && slot.pcCooldownMinutes > 0) {
            slot.status = 'COOLDOWN';
            slot.cooldownEndsAt = new Date(nowMs + slot.pcCooldownMinutes * 60000).toISOString();
            auditLogs.unshift({
              id: `rlog_cd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              timestamp: sess.endedAt,
              severity: 'WARNING',
              eventType: 'COOLDOWN_STARTED',
              slotId: slot.id,
              softwareName: sess.softwareName,
              message: `Cooldown HWID éditeur (${slot.pcCooldownMinutes} min) démarré sur ${slot.accountLabel} avant prochaine affectation.`,
            });
          } else {
            slot.status = 'AVAILABLE';
            slot.cooldownEndsAt = null;
          }
        }
      }
    }
  }

  // 2. Lift COOLDOWN slots whose timer finished (unless master license expired)
  for (const slot of slots) {
    if (slot.status === 'COOLDOWN' && slot.cooldownEndsAt && new Date(slot.cooldownEndsAt).getTime() <= nowMs) {
      slot.status = isSlotLicenseExpired(slot, nowMs) ? 'MAINTENANCE' : 'AVAILABLE';
      slot.cooldownEndsAt = null;
      changed = true;
    }
  }

  // 3. Auto-lock idle slots whose master license expiresAt has passed
  for (const slot of slots) {
    if (
      isSlotLicenseExpired(slot, nowMs) &&
      (slot.activeSessionIds?.length || 0) === 0 &&
      slot.status !== 'MAINTENANCE' &&
      slot.status !== 'LOCKED_ABUSE'
    ) {
      const offer = offers.find((o) => o.id === slot.softwareId);
      slot.status = 'MAINTENANCE';
      slot.cooldownEndsAt = null;
      slot.lastIncidentNote = 'Licence maître expirée à échéance — renouvellement requis';
      changed = true;
      auditLogs.unshift({
        id: `rlog_exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date(nowMs).toISOString(),
        severity: 'WARNING',
        eventType: 'SLOT_EXPIRED_LOCKED',
        slotId: slot.id,
        softwareName: offer?.name || slot.softwareId,
        message: `Licence maître "${slot.accountLabel}" expirée (${new Date(slot.expiresAt).toLocaleDateString('fr-FR')}). Bascule automatique en Maintenance.`,
      });
    }
  }

  return changed;
}
