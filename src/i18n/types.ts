export type LanguageCode = 'fr' | 'en' | 'es' | 'pt' | 'ar';

export interface LanguageInfo {
  code: LanguageCode;
  label: string;
  nativeName: string;
  flag: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'fr', label: 'Français', nativeName: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'en', label: 'English', nativeName: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'es', label: 'Español', nativeName: 'Español', flag: '🇪🇸', dir: 'ltr' },
  { code: 'pt', label: 'Português', nativeName: 'Português', flag: '🇵🇹', dir: 'ltr' },
  { code: 'ar', label: 'Arabe', nativeName: 'العربية', flag: '🇸🇦', dir: 'rtl' },
];
