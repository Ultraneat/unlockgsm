/**
 * Feexpay REST API v2 Types & Specifications
 * Reference: https://docs.feexpay.me/?section=api-rest-integrations&version=v2
 */

export type FeexpayCountryCode = 'BJ' | 'CI' | 'TG' | 'SN' | 'BF' | 'ML' | 'CM' | 'GN' | 'INT';

export type FeexpayOperator = 
  | 'MTN' 
  | 'MOOV' 
  | 'ORANGE' 
  | 'CELTIIS' 
  | 'WAVE' 
  | 'FREE' 
  | 'TOGOCOM' 
  | 'CARD';

export interface FeexpayCountry {
  code: FeexpayCountryCode;
  name: string;
  flag: string;
  phonePrefix: string;
  currency: 'XOF' | 'XAF' | 'GNF' | 'USD';
  operators: FeexpayOperator[];
}

export interface FeexpayOperatorInfo {
  id: FeexpayOperator;
  name: string;
  shortName: string;
  colorBg: string;
  colorText: string;
  borderColor: string;
  logoText: string;
  requiresOtp?: boolean;
  otpInstructions?: string;
}

export interface FeexpayRequestToPayPayload {
  amount: number;
  phoneNumber: string;
  country: FeexpayCountryCode;
  operator: FeexpayOperator;
  fullName: string;
  email: string;
  userId?: string;
  otp?: string;
  card_number?: string;
  card_expiry?: string;
  card_cvv?: string;
  order_id?: string;
  description?: string;
  callback_url?: string;
}

export interface FeexpayTransactionResponse {
  success: boolean;
  reference: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'CANCELLED';
  amount: number;
  currency: string;
  operator: FeexpayOperator;
  country: FeexpayCountryCode;
  phone_number: string;
  full_name: string;
  email: string;
  message: string;
  ussd_prompt?: string;
  manual_ussd_code?: string;
  payment_url?: string;
  created_at: string;
  wallet_balance?: number;
}
