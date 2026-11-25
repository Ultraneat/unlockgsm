/**
 * Feexpay REST API v2 Client Service
 * Documentation: https://docs.feexpay.me/?section=api-rest-integrations&version=v2
 */

import { 
  FeexpayCountryCode, 
  FeexpayOperator, 
  FeexpayCountry, 
  FeexpayOperatorInfo,
  FeexpayRequestToPayPayload,
  FeexpayTransactionResponse 
} from '../types/feexpay';

export const FEEXPAY_COUNTRIES: FeexpayCountry[] = [
  {
    code: 'BJ',
    name: 'Bénin',
    flag: '🇧🇯',
    phonePrefix: '+229',
    currency: 'XOF',
    operators: ['MTN', 'MOOV', 'CELTIIS', 'CARD'],
  },
  {
    code: 'CI',
    name: "Côte d'Ivoire",
    flag: '🇨🇮',
    phonePrefix: '+225',
    currency: 'XOF',
    operators: ['ORANGE', 'MTN', 'WAVE', 'MOOV', 'CARD'],
  },
  {
    code: 'TG',
    name: 'Togo',
    flag: '🇹🇬',
    phonePrefix: '+228',
    currency: 'XOF',
    operators: ['TOGOCOM', 'MOOV', 'CARD'],
  },
  {
    code: 'SN',
    name: 'Sénégal',
    flag: '🇸🇳',
    phonePrefix: '+221',
    currency: 'XOF',
    operators: ['ORANGE', 'WAVE', 'FREE', 'CARD'],
  },
  {
    code: 'CM',
    name: 'Cameroun',
    flag: '🇨🇲',
    phonePrefix: '+237',
    currency: 'XAF',
    operators: ['MTN', 'ORANGE', 'CARD'],
  },
  {
    code: 'BF',
    name: 'Burkina Faso',
    flag: '🇧🇫',
    phonePrefix: '+226',
    currency: 'XOF',
    operators: ['ORANGE', 'MOOV', 'CARD'],
  },
  {
    code: 'ML',
    name: 'Mali',
    flag: '🇲🇱',
    phonePrefix: '+223',
    currency: 'XOF',
    operators: ['ORANGE', 'MOOV', 'CARD'],
  },
  {
    code: 'GN',
    name: 'Guinée Conakry',
    flag: '🇬🇳',
    phonePrefix: '+224',
    currency: 'GNF',
    operators: ['ORANGE', 'MTN', 'CARD'],
  },
  {
    code: 'INT',
    name: 'International (Carte Bancaire)',
    flag: '🌍',
    phonePrefix: '+',
    currency: 'USD',
    operators: ['CARD'],
  },
];

export const FEEXPAY_OPERATORS_INFO: Record<FeexpayOperator, FeexpayOperatorInfo> = {
  MTN: {
    id: 'MTN',
    name: 'MTN Mobile Money',
    shortName: 'MTN MoMo',
    colorBg: 'bg-yellow-500/15',
    colorText: 'text-yellow-400',
    borderColor: 'border-yellow-500/40 hover:border-yellow-400',
    logoText: 'MTN',
    requiresOtp: false,
    otpInstructions: 'Un message USSD va apparaître sur votre écran pour saisir votre code PIN secret MTN Mobile Money.',
  },
  MOOV: {
    id: 'MOOV',
    name: 'Moov Money / Flooz',
    shortName: 'Moov Money',
    colorBg: 'bg-blue-600/15',
    colorText: 'text-blue-400',
    borderColor: 'border-blue-500/40 hover:border-blue-400',
    logoText: 'MOOV',
    requiresOtp: false,
    otpInstructions: 'Approuvez la demande de débit sur votre téléphone avec votre code secret Moov Money.',
  },
  ORANGE: {
    id: 'ORANGE',
    name: 'Orange Money (OM)',
    shortName: 'Orange Money',
    colorBg: 'bg-orange-500/15',
    colorText: 'text-orange-400',
    borderColor: 'border-orange-500/40 hover:border-orange-400',
    logoText: 'OM',
    requiresOtp: true,
    otpInstructions: "Générez votre code d'autorisation en composant le #144*82# (ou #144#) sur votre téléphone Orange.",
  },
  WAVE: {
    id: 'WAVE',
    name: 'Wave Mobile Money',
    shortName: 'Wave',
    colorBg: 'bg-cyan-500/15',
    colorText: 'text-cyan-400',
    borderColor: 'border-cyan-500/40 hover:border-cyan-400',
    logoText: 'WAVE',
    requiresOtp: false,
    otpInstructions: 'Ouvrez votre application Wave ou scannez le QR code pour valider le paiement instantané sans frais.',
  },
  CELTIIS: {
    id: 'CELTIIS',
    name: 'Celtiis Cash',
    shortName: 'Celtiis',
    colorBg: 'bg-red-500/15',
    colorText: 'text-red-400',
    borderColor: 'border-red-500/40 hover:border-red-400',
    logoText: 'CELT',
    requiresOtp: false,
    otpInstructions: 'Validez la notification Celtiis Cash sur votre combiné pour finaliser la transaction.',
  },
  TOGOCOM: {
    id: 'TOGOCOM',
    name: 'T-Money Togocom',
    shortName: 'TMoney',
    colorBg: 'bg-emerald-600/15',
    colorText: 'text-emerald-400',
    borderColor: 'border-emerald-500/40 hover:border-emerald-400',
    logoText: 'TM',
    requiresOtp: false,
    otpInstructions: 'Composez *145# ou approuvez le message T-Money avec votre code secret.',
  },
  FREE: {
    id: 'FREE',
    name: 'Free Money Sénégal',
    shortName: 'Free Money',
    colorBg: 'bg-rose-600/15',
    colorText: 'text-rose-400',
    borderColor: 'border-rose-500/40 hover:border-rose-400',
    logoText: 'FREE',
    requiresOtp: false,
    otpInstructions: 'Validez le prélèvement Free Money sur votre téléphone avec votre code secret.',
  },
  CARD: {
    id: 'CARD',
    name: 'Carte Bancaire (Visa / Mastercard)',
    shortName: 'Carte Bancaire',
    colorBg: 'bg-emerald-500/15',
    colorText: 'text-emerald-300',
    borderColor: 'border-emerald-500/40 hover:border-emerald-400',
    logoText: 'VISA/MC',
    requiresOtp: false,
    otpInstructions: 'Paiement sécurisé avec authentification 3D-Secure par SMS auprès de votre banque.',
  },
};

function getFeexpayAuthHeaders(additional: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...additional,
  };
  try {
    const isLoggedOut = localStorage.getItem('nextgen_logged_out') === 'true';
    const storedUserId = localStorage.getItem('nextgen_user_id');
    if (storedUserId && !isLoggedOut) {
      headers['x-user-id'] = storedUserId;
    }
  } catch (_e) {}
  return headers;
}

export const feexpayService = {
  /**
   * Initialize a Feexpay REST API v2 payment (Request to Pay)
   */
  async requestToPay(payload: FeexpayRequestToPayPayload & { userId?: string }): Promise<FeexpayTransactionResponse> {
    const storedUserId = (() => {
      try {
        const isLoggedOut = localStorage.getItem('nextgen_logged_out') === 'true';
        return !isLoggedOut ? (localStorage.getItem('nextgen_user_id') || undefined) : undefined;
      } catch {
        return undefined;
      }
    })();

    const resolvedUserId = payload.userId || storedUserId;
    const finalPayload = {
      ...payload,
      userId: resolvedUserId,
    };

    const headers = getFeexpayAuthHeaders(resolvedUserId ? { 'x-user-id': resolvedUserId } : {});

    const res = await fetch('/api/feexpay/v2/requesttopay', {
      method: 'POST',
      headers,
      body: JSON.stringify(finalPayload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || data.message || "Échec de l'initialisation du paiement Feexpay.");
    }
    return data;
  },

  /**
   * Poll live transaction status by reference
   */
  async getTransactionStatus(reference: string): Promise<FeexpayTransactionResponse> {
    const headers = getFeexpayAuthHeaders();
    const res = await fetch(`/api/feexpay/v2/status/${encodeURIComponent(reference)}`, {
      headers,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Erreur lors de la vérification du statut Feexpay.');
    }
    return data;
  },
};
