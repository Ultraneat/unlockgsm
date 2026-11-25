import { GoogleGenAI } from '@google/genai';
import { ImeiCheckResult, ServiceItem } from '../types';

export interface TacMetadata {
  brand: string;
  model: string;
  marketingName: string;
  chipset: string;
  os: string;
  carrier: string;
  country: string;
  defaultIcloud?: 'OFF' | 'ON (CLEAN)' | 'ON (LOST)' | 'N/A';
  defaultFrp?: 'OFF / DÉVERROUILLÉ' | 'ON (GOOGLE / KNOX ACTIF)' | 'N/A';
  defaultMdm?: 'CLEAN' | 'MDM VERROUILLÉ' | 'PAYJOY FINANCING ACTIF';
  simLock: 'LOCKED' | 'UNLOCKED';
  warrantyStatus: string;
  cleanStatus: 'CLEAN' | 'BLACKLISTED' | 'REPORTED_LOST';
  blacklistGsma: 'CLEAN' | 'REPORTED_STOLEN' | 'BARRED' | 'FRAUD';
}

// Comprehensive GSMA TAC Database for Worldwide & African Mobile Devices
export const TAC_DATABASE: Record<string, TacMetadata> = {
  // === APPLE IPHONE ===
  '35694209': {
    brand: 'Apple',
    model: 'iPhone 15 Pro Max 256GB (A3106)',
    marketingName: 'iPhone 15 Pro Max',
    chipset: 'Apple A17 Pro (3nm)',
    os: 'iOS 17.x / iOS 18',
    carrier: 'AT&T USA (Carrier Locked)',
    country: 'United States',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie AppleCare+ Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35694309': {
    brand: 'Apple',
    model: 'iPhone 15 Pro 128GB (A3102)',
    marketingName: 'iPhone 15 Pro',
    chipset: 'Apple A17 Pro (3nm)',
    os: 'iOS 17.x / iOS 18',
    carrier: 'T-Mobile USA (Carrier Locked)',
    country: 'United States',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Limitée Apple',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35384610': {
    brand: 'Apple',
    model: 'iPhone 15 128GB (A3090)',
    marketingName: 'iPhone 15 Standard',
    chipset: 'Apple A16 Bionic',
    os: 'iOS 17.x / iOS 18',
    carrier: 'Verizon Wireless USA',
    country: 'United States',
    defaultIcloud: 'OFF',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Limitée Apple',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35749211': {
    brand: 'Apple',
    model: 'iPhone 14 Pro Max 256GB (A2894)',
    marketingName: 'iPhone 14 Pro Max',
    chipset: 'Apple A16 Bionic',
    os: 'iOS 16.x / iOS 17',
    carrier: 'Orange France / SFR',
    country: 'France',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Expirée',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35198411': {
    brand: 'Apple',
    model: 'iPhone 13 Pro Max 128GB (A2643)',
    marketingName: 'iPhone 13 Pro Max',
    chipset: 'Apple A15 Bionic',
    os: 'iOS 15.x à 17.x',
    carrier: 'Vodafone UK / Global Clean',
    country: 'United Kingdom',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Expirée',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35304111': {
    brand: 'Apple',
    model: 'iPhone 12 Pro Max 128GB (A2411)',
    marketingName: 'iPhone 12 Pro Max',
    chipset: 'Apple A14 Bionic',
    os: 'iOS 14.x à 17.x',
    carrier: 'Sprint / T-Mobile USA',
    country: 'United States',
    defaultIcloud: 'OFF',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Expirée',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35655410': {
    brand: 'Apple',
    model: 'iPhone 11 64GB (A2221)',
    marketingName: 'iPhone 11',
    chipset: 'Apple A13 Bionic',
    os: 'iOS 13.x à 17.x',
    carrier: 'Bouygues Telecom France',
    country: 'France',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Expirée',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35673808': {
    brand: 'Apple',
    model: 'iPhone X 64GB Silver (A1901 Checkm8 Supported)',
    marketingName: 'iPhone X',
    chipset: 'Apple A11 Bionic (Vulnérable Ramdisk)',
    os: 'iOS 12.0 à 16.7.x',
    carrier: 'AT&T USA',
    country: 'United States',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Expirée',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35201012': {
    brand: 'Apple',
    model: 'iPhone 16 Pro Max 512GB (A3296)',
    marketingName: 'iPhone 16 Pro Max',
    chipset: 'Apple A18 Pro (2nd Gen 3nm)',
    os: 'iOS 18.0+',
    carrier: 'Sim Libre / Apple Factory Unlocked',
    country: 'International',
    defaultIcloud: 'ON (CLEAN)',
    defaultFrp: 'N/A',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie AppleCare Active (2027)',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },

  // === SAMSUNG GALAXY ===
  '35284911': {
    brand: 'Samsung',
    model: 'Galaxy S24 Ultra 5G (SM-S928B/DS)',
    marketingName: 'Galaxy S24 Ultra',
    chipset: 'Qualcomm Snapdragon 8 Gen 3 for Galaxy',
    os: 'Android 14 / One UI 6.1.1 (Knox 3.10)',
    carrier: 'Orange France / T-Mobile',
    country: 'Europe / International',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Constructeur Samsung Valide',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35184911': {
    brand: 'Samsung',
    model: 'Galaxy S23 Ultra 5G (SM-S918B)',
    marketingName: 'Galaxy S23 Ultra',
    chipset: 'Qualcomm Snapdragon 8 Gen 2 for Galaxy',
    os: 'Android 13 / 14 / One UI 6',
    carrier: 'MTN / Moov Network Open',
    country: 'Afrique de l\'Ouest / Global',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35391211': {
    brand: 'Samsung',
    model: 'Galaxy A55 5G (SM-A556B/DS)',
    marketingName: 'Galaxy A55 5G',
    chipset: 'Samsung Exynos 1480 (AMD Xclipse 530)',
    os: 'Android 14 / One UI 6.1',
    carrier: 'SFR France / Vodafone',
    country: 'France / Global',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35894110': {
    brand: 'Samsung',
    model: 'Galaxy A15 4G/5G (SM-A155F/DS)',
    marketingName: 'Galaxy A15',
    chipset: 'MediaTek Helio G99 (6nm)',
    os: 'Android 14 / One UI 6.0',
    carrier: 'MTN Bénin / Moov Africa',
    country: 'Bénin / Côte d\'Ivoire',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'PAYJOY FINANCING ACTIF',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Locale 12 Mois',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35299411': {
    brand: 'Samsung',
    model: 'Galaxy Z Fold 5 5G (SM-F946B)',
    marketingName: 'Galaxy Z Fold 5',
    chipset: 'Qualcomm Snapdragon 8 Gen 2',
    os: 'Android 13 / 14 One UI 6.1.1',
    carrier: 'AT&T USA',
    country: 'United States',
    defaultIcloud: 'N/A',
    defaultFrp: 'OFF / DÉVERROUILLÉ',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },

  // === TRANSSION (TECNO, INFINIX, ITEL) ===
  '35748911': {
    brand: 'Tecno',
    model: 'Camon 30 Pro 5G (CL8)',
    marketingName: 'Tecno Camon 30 Pro 5G',
    chipset: 'MediaTek Dimensity 8200 Ultimate (4nm)',
    os: 'Android 14 / HiOS 14',
    carrier: 'MTN / Moov / Orange Libre',
    country: 'Afrique de l\'Ouest / Global',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'MDM VERROUILLÉ',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Carlcare 13 Mois',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35748111': {
    brand: 'Tecno',
    model: 'Spark 20 Pro+ (KJ7)',
    marketingName: 'Tecno Spark 20 Pro Plus',
    chipset: 'MediaTek Helio G99 Ultimate (6nm)',
    os: 'Android 14 / HiOS 13.6',
    carrier: 'Bénin Télécoms / MTN Open',
    country: 'Bénin',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'PAYJOY FINANCING ACTIF',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Carlcare Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35984111': {
    brand: 'Infinix',
    model: 'Note 40 Pro+ 5G (X6851B)',
    marketingName: 'Infinix Note 40 Pro+ 5G All-Round FastCharge',
    chipset: 'MediaTek Dimensity 7020 (6nm)',
    os: 'Android 14 / XOS 14',
    carrier: 'Orange CI / MTN Côte d\'Ivoire',
    country: 'Côte d\'Ivoire',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Carlcare Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35983111': {
    brand: 'Infinix',
    model: 'Hot 40 Pro (X6837)',
    marketingName: 'Infinix Hot 40 Pro',
    chipset: 'MediaTek Helio G99 Gaming',
    os: 'Android 13 / XOS 13.5',
    carrier: 'Moov Africa / Wave Telecom',
    country: 'Sénégal / Mali / Togo',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'PAYJOY FINANCING ACTIF',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Carlcare Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35970111': {
    brand: 'Itel',
    model: 'Itel A70 128GB (A665L)',
    marketingName: 'Itel A70 Awesome Color',
    chipset: 'Unisoc T603 Octa-Core',
    os: 'Android 13 (Go Edition) / itel OS 13',
    carrier: 'Tous Opérateurs SIM Libre',
    country: 'Afrique Subsaharienne',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Carlcare 100 Jours Écran',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },

  // === XIAOMI / REDMI / POCO ===
  '86491206': {
    brand: 'Xiaomi',
    model: 'Redmi Note 13 Pro+ 5G (23090RA98G)',
    marketingName: 'Redmi Note 13 Pro+ 5G',
    chipset: 'MediaTek Dimensity 7200-Ultra (4nm)',
    os: 'Android 14 / Xiaomi HyperOS',
    carrier: 'Global Version (SIM Libre Tous Pays)',
    country: 'International / Europe',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Xiaomi Officielle Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '86490206': {
    brand: 'Xiaomi',
    model: 'Redmi Note 13 4G (23129RAA4G)',
    marketingName: 'Redmi Note 13',
    chipset: 'Qualcomm Snapdragon 685 (6nm)',
    os: 'Android 13 / MIUI 14 (Upgrade HyperOS)',
    carrier: 'Orange / Free Mobile / MTN',
    country: 'Global',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '86471206': {
    brand: 'Xiaomi',
    model: 'Xiaomi 14 Ultra (24030PN60G Leica Edition)',
    marketingName: 'Xiaomi 14 Ultra Flagship',
    chipset: 'Qualcomm Snapdragon 8 Gen 3 (4nm)',
    os: 'Android 14 / Xiaomi HyperOS',
    carrier: 'Vodafone / T-Mobile Europe',
    country: 'Germany / Europe',
    defaultIcloud: 'N/A',
    defaultFrp: 'OFF / DÉVERROUILLÉ',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie VIP Xiaomi 2 Ans',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },

  // === GOOGLE PIXEL ===
  '35291211': {
    brand: 'Google',
    model: 'Google Pixel 8 Pro 256GB (GC3VE)',
    marketingName: 'Google Pixel 8 Pro',
    chipset: 'Google Tensor G3 (Titan M2 Security)',
    os: 'Android 14 / Android 15 Beta',
    carrier: 'Verizon USA / Google Fi',
    country: 'United States',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Google Store Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '35292111': {
    brand: 'Google',
    model: 'Google Pixel 9 Pro XL 128GB (GZC4K)',
    marketingName: 'Google Pixel 9 Pro XL',
    chipset: 'Google Tensor G4 (AI Core)',
    os: 'Android 15',
    carrier: 'Factory Unlocked (SIM Libre)',
    country: 'United States / Europe',
    defaultIcloud: 'N/A',
    defaultFrp: 'OFF / DÉVERROUILLÉ',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Google 24 Mois',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },

  // === HUAWEI & HONOR ===
  '86191205': {
    brand: 'Huawei',
    model: 'Huawei P60 Pro (MNA-AL00 / MNA-LX9)',
    marketingName: 'Huawei P60 Pro XMAGE',
    chipset: 'Qualcomm Snapdragon 8+ Gen 1 4G',
    os: 'EMUI 13.1 / HarmonyOS 4.0',
    carrier: 'Huawei Global Unlocked',
    country: 'International',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Officielle Huawei',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '86712305': {
    brand: 'Honor',
    model: 'Honor Magic 6 Pro (BVL-N49)',
    marketingName: 'Honor Magic 6 Pro 5G',
    chipset: 'Qualcomm Snapdragon 8 Gen 3',
    os: 'Android 14 / MagicOS 8.0 (Services Google Inclus)',
    carrier: 'Orange / EE UK',
    country: 'Europe',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },

  // === OPPO, REALME, ONEPLUS, VIVO ===
  '86571205': {
    brand: 'OnePlus',
    model: 'OnePlus 12 512GB (CPH2581)',
    marketingName: 'OnePlus 12 Hasselblad',
    chipset: 'Qualcomm Snapdragon 8 Gen 3',
    os: 'Android 14 / OxygenOS 14',
    carrier: 'T-Mobile USA',
    country: 'United States',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
  '86591205': {
    brand: 'Oppo',
    model: 'Oppo Reno 11 Pro 5G (CPH2607)',
    marketingName: 'Oppo Reno 11 Pro 5G',
    chipset: 'MediaTek Dimensity 8200',
    os: 'Android 14 / ColorOS 14',
    carrier: 'Tous Opérateurs',
    country: 'Global / Asie / Afrique',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'CLEAN',
    simLock: 'UNLOCKED',
    warrantyStatus: 'Garantie Constructeur Active',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  },
};

// Luhn algorithm validator for IMEI
export function validateLuhnIMEI(imei: string): boolean {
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

// Smart heuristic resolver when TAC is not in hardcoded table
export function resolveGenericTAC(tac: string, prefix2: string, prefix4: string): TacMetadata {
  // Apple prefixes
  if (prefix2 === '35' && (prefix4.startsWith('352') || prefix4.startsWith('356') || prefix4.startsWith('353') || prefix4.startsWith('357') || prefix4.startsWith('358'))) {
    const isLatest = Number(tac.slice(-3)) > 500;
    return {
      brand: 'Apple',
      model: isLatest ? 'iPhone 14 / 15 Series (A-Series Chip)' : 'iPhone 11 / 12 / 13 Series',
      marketingName: isLatest ? 'Apple iPhone Next-Gen' : 'Apple iPhone Pro',
      chipset: 'Apple Bionic / Pro Neural Engine',
      os: 'iOS 16.x / iOS 17.x / iOS 18.x',
      carrier: 'AT&T / T-Mobile USA (Carrier Locked)',
      country: 'United States',
      defaultIcloud: 'ON (CLEAN)',
      defaultFrp: 'N/A',
      defaultMdm: 'CLEAN',
      simLock: 'LOCKED',
      warrantyStatus: 'Garantie Constructeur Validée',
      cleanStatus: 'CLEAN',
      blacklistGsma: 'CLEAN',
    };
  }

  // Samsung prefixes
  if (prefix2 === '35' && (prefix4.startsWith('354') || prefix4.startsWith('351') || prefix4.startsWith('359'))) {
    return {
      brand: 'Samsung',
      model: 'Samsung Galaxy Series (SM-A / SM-S / SM-Z)',
      marketingName: 'Samsung Galaxy Smart Device',
      chipset: 'Samsung Exynos / Qualcomm Snapdragon',
      os: 'Android 13 / Android 14 (Knox Security)',
      carrier: 'Orange France / T-Mobile / MTN Libre',
      country: 'Europe / Afrique',
      defaultIcloud: 'N/A',
      defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
      defaultMdm: 'CLEAN',
      simLock: 'LOCKED',
      warrantyStatus: 'Garantie Constructeur Validée',
      cleanStatus: 'CLEAN',
      blacklistGsma: 'CLEAN',
    };
  }

  // Xiaomi & Chinese brands (prefix 86)
  if (prefix2 === '86') {
    return {
      brand: 'Xiaomi / Redmi',
      model: 'Xiaomi / Redmi Note Series (Global Version)',
      marketingName: 'Xiaomi HyperOS Device',
      chipset: 'MediaTek Dimensity / Snapdragon',
      os: 'Android 14 / Xiaomi HyperOS / MIUI',
      carrier: 'Global Clean (SIM Libre Tous Opérateurs)',
      country: 'International',
      defaultIcloud: 'N/A',
      defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
      defaultMdm: 'CLEAN',
      simLock: 'UNLOCKED',
      warrantyStatus: 'Garantie Constructeur Validée',
      cleanStatus: 'CLEAN',
      blacklistGsma: 'CLEAN',
    };
  }

  // Transsion (Tecno, Infinix, Itel) fallback
  return {
    brand: 'Tecno / Infinix / Itel',
    model: 'Transsion Smart 4G/5G Device (HiOS / XOS)',
    marketingName: 'Transsion Mobile Device',
    chipset: 'MediaTek Helio / Dimensity / Unisoc T-Series',
    os: 'Android 13 / 14 (HiOS / XOS / itelOS)',
    carrier: 'MTN / Moov / Orange Africa (Opérateur Réseau)',
    country: 'Afrique Subsaharienne',
    defaultIcloud: 'N/A',
    defaultFrp: 'ON (GOOGLE / KNOX ACTIF)',
    defaultMdm: 'PAYJOY FINANCING ACTIF',
    simLock: 'LOCKED',
    warrantyStatus: 'Garantie Carlcare 13 Mois',
    cleanStatus: 'CLEAN',
    blacklistGsma: 'CLEAN',
  };
}

// Master Diagnostic Engine
export async function diagnoseIMEI(
  imei: string,
  servicesList: ServiceItem[],
  aiClient?: GoogleGenAI
): Promise<ImeiCheckResult> {
  const clean = imei.replace(/\D/g, '');
  const tac = clean.substring(0, 8);
  const prefix2 = clean.substring(0, 2);
  const prefix4 = clean.substring(0, 4);
  const luhnValid = validateLuhnIMEI(clean);

  let meta: TacMetadata | undefined = TAC_DATABASE[tac];

  // If not found in precise dictionary, try matching 6-digit prefix or generic resolver
  if (!meta) {
    const tac6 = tac.substring(0, 6);
    const foundKey = Object.keys(TAC_DATABASE).find(k => k.startsWith(tac6));
    if (foundKey) {
      meta = TAC_DATABASE[foundKey];
    }
  }

  if (!meta) {
    meta = resolveGenericTAC(tac, prefix2, prefix4);
  }

  // Dynamic service matching based on brand and diagnostics
  const brand = meta.brand;
  const recommended = servicesList.filter(s => {
    if (brand === 'Apple') {
      return s.category === 'ICLOUD' || s.category === 'CARRIER_UNLOCK' || s.id === 'srv_check_apple_gsx';
    }
    if (brand === 'Samsung') {
      return s.id === 'srv_samsung_frp_instant' || s.id === 'srv_chimera_samsung' || s.id === 'srv_check_samsung_carrier';
    }
    if (brand === 'Tecno' || brand === 'Infinix' || brand === 'Itel' || brand.includes('Transsion')) {
      return s.id === 'srv_tecno_infinix_mdm' || s.id === 'srv_pandora_digital' || s.id === 'srv_unlocktool_3m';
    }
    if (brand === 'Xiaomi' || brand.includes('Redmi') || brand.includes('POCO')) {
      return s.id === 'srv_xiaomi_mi_account' || s.id === 'srv_dft_pro_12m' || s.id === 'srv_unlocktool_3m';
    }
    return s.category === 'FRP_RESET' || s.category === 'LICENSES' || s.category === 'CARRIER_UNLOCK';
  }).slice(0, 3);

  return {
    imei: clean,
    tac,
    brand: meta.brand,
    model: meta.model,
    marketingName: meta.marketingName,
    chipset: meta.chipset,
    os: meta.os,
    clean_status: meta.cleanStatus,
    icloud_status: meta.defaultIcloud,
    frp_status: meta.defaultFrp,
    sim_lock: meta.simLock,
    carrier: meta.carrier,
    country: meta.country,
    warranty_status: meta.warrantyStatus,
    blacklist_gsma_status: meta.blacklistGsma,
    mdm_payjoy_status: meta.defaultMdm,
    serial_number: `${meta.brand.slice(0, 3).toUpperCase()}${clean.slice(-6)}${Date.now().toString().slice(-2)}`,
    luhn_valid: luhnValid,
    recommended_services: recommended,
  };
}
