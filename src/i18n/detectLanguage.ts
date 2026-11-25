import { LanguageCode } from './types';

const STORAGE_KEY = 'nextgen_gsm_lang';

// Map known country codes to language
const COUNTRY_TO_LANG: Record<string, LanguageCode> = {
  // Francophone
  FR: 'fr', BJ: 'fr', CI: 'fr', SN: 'fr', TG: 'fr', CM: 'fr', ML: 'fr', BF: 'fr',
  NE: 'fr', GN: 'fr', GA: 'fr', CD: 'fr', CG: 'fr', MG: 'fr', BE: 'fr', CH: 'fr',
  LU: 'fr', HT: 'fr', MC: 'fr', RW: 'fr', BI: 'fr', TD: 'fr', DJ: 'fr',

  // Anglophone
  US: 'en', GB: 'en', CA: 'en', AU: 'en', NG: 'en', GH: 'en', KE: 'en', ZA: 'en',
  IN: 'en', IE: 'en', NZ: 'en', SG: 'en', PH: 'en', PK: 'en', UG: 'en', TZ: 'en',
  ZW: 'en', ZM: 'en', LR: 'en', SL: 'en', GM: 'en',

  // Hispanophone
  ES: 'es', MX: 'es', CO: 'es', AR: 'es', PE: 'es', VE: 'es', CL: 'es', EC: 'es',
  GT: 'es', CU: 'es', BO: 'es', DO: 'es', HN: 'es', PY: 'es', SV: 'es', NI: 'es',
  CR: 'es', PA: 'es', UY: 'es', PR: 'es', GQ: 'es',

  // Lusophone
  PT: 'pt', BR: 'pt', AO: 'pt', MZ: 'pt', CV: 'pt', GW: 'pt', ST: 'pt', TL: 'pt',

  // Arabic
  SA: 'ar', AE: 'ar', EG: 'ar', DZ: 'ar', MA: 'ar', TN: 'ar', IQ: 'ar', SY: 'ar',
  JO: 'ar', LB: 'ar', KW: 'ar', QA: 'ar', OM: 'ar', BH: 'ar', LY: 'ar', SD: 'ar',
  YE: 'ar', PS: 'ar', MR: 'ar',
};

// Map timezones to language for zero-cost, zero-latency detection
const TIMEZONE_TO_LANG: Record<string, LanguageCode> = {
  // Francophone
  'Europe/Paris': 'fr',
  'Africa/Porto-Novo': 'fr', // Bénin
  'Africa/Abidjan': 'fr', // Côte d'Ivoire
  'Africa/Dakar': 'fr', // Sénégal
  'Africa/Lome': 'fr', // Togo
  'Africa/Douala': 'fr', // Cameroun
  'Africa/Bamako': 'fr', // Mali
  'Africa/Ouagadougou': 'fr', // Burkina Faso
  'Africa/Conakry': 'fr', // Guinée
  'Africa/Libreville': 'fr', // Gabon
  'Africa/Kinshasa': 'fr', // RD Congo
  'Africa/Brazzaville': 'fr', // Congo
  'Africa/Niamey': 'fr', // Niger
  'Europe/Brussels': 'fr',
  'Europe/Zurich': 'fr',

  // Anglophone
  'Africa/Lagos': 'en', // Nigéria
  'Africa/Accra': 'en', // Ghana
  'Africa/Nairobi': 'en', // Kenya
  'Africa/Johannesburg': 'en', // Afrique du Sud
  'Europe/London': 'en',
  'America/New_York': 'en',
  'America/Chicago': 'en',
  'America/Los_Angeles': 'en',
  'America/Toronto': 'en',
  'Asia/Kolkata': 'en',
  'Australia/Sydney': 'en',

  // Hispanophone
  'Europe/Madrid': 'es',
  'America/Mexico_City': 'es',
  'America/Bogota': 'es',
  'America/Buenos_Aires': 'es',
  'America/Lima': 'es',
  'America/Santiago': 'es',
  'America/Caracas': 'es',

  // Lusophone
  'Europe/Lisbon': 'pt',
  'America/Sao_Paulo': 'pt',
  'America/Fortaleza': 'pt',
  'Africa/Luanda': 'pt', // Angola
  'Africa/Maputo': 'pt', // Mozambique

  // Arabic
  'Asia/Riyadh': 'ar',
  'Asia/Dubai': 'ar',
  'Africa/Cairo': 'ar',
  'Africa/Casablanca': 'ar',
  'Africa/Algiers': 'ar',
  'Africa/Tunis': 'ar',
  'Asia/Baghdad': 'ar',
  'Asia/Amman': 'ar',
  'Asia/Beirut': 'ar',
};

/**
 * Detect language synchronously on startup without network delay.
 * Default is always French ('fr') unless the user explicitly chose another language.
 */
export function detectInitialLanguage(): LanguageCode {
  // 1. Check user explicit preference in storage
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (saved && ['fr', 'en', 'es', 'pt', 'ar'].includes(saved)) {
      return saved;
    }
  }

  // Pure default is French
  return 'fr';
}

/**
 * Asynchronously checks if user has not set preference
 */
export async function detectCountryLanguageAsync(): Promise<LanguageCode | null> {
  // Always keep French as default unless user explicitly clicks language selector
  return null;
}

export function saveLanguagePreference(lang: LanguageCode): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, lang);
  }
}
