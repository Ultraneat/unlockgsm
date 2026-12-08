import QRCode from 'qrcode';
import { PlatformSettings } from '../types';

export type CryptoNetworkKey = 'USDT_BEP20' | 'USDT_TRC20' | 'USDT_POLYGON' | 'BNB';

export interface CryptoNetworkInfo {
  key: CryptoNetworkKey;
  name: string;
  shortName: string;
  symbol: string;
  networkName: string;
  trustAssetId?: string;
  feeNote: string;
  recommended: boolean;
  badgeBg: string;
  accentColor: string;
  iconBg: string;
  coinType: number; // SLIP-0044
  tokenAddress?: string;
}

export const CRYPTO_NETWORKS: Record<CryptoNetworkKey, CryptoNetworkInfo> = {
  USDT_BEP20: {
    key: 'USDT_BEP20',
    name: 'USDT (BNB Smart Chain - BEP-20)',
    shortName: 'USDT (BEP-20)',
    symbol: 'USDT',
    networkName: 'BNB Smart Chain (BSC)',
    trustAssetId: 'c56_t0x55d398326f99059fF775485246999027B3197955',
    tokenAddress: '0x55d398326f99059fF775485246999027B3197955',
    feeNote: 'Frais réseau minimes (< 0.05 $)',
    recommended: true,
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    accentColor: '#10B981',
    iconBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    coinType: 20000714,
  },
  USDT_TRC20: {
    key: 'USDT_TRC20',
    name: 'USDT (TRON Network - TRC-20)',
    shortName: 'USDT (TRC-20)',
    symbol: 'USDT',
    networkName: 'TRON Network',
    trustAssetId: 'c195_tTR7NHqJEKQxGTCi8q8ZY4pL8otSzgjLj6t',
    tokenAddress: 'TR7NHqJEKQxGTCi8q8ZY4pL8otSzgjLj6t',
    feeNote: 'Le standard mondial des ateliers GSM',
    recommended: false,
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    accentColor: '#EF4444',
    iconBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
    coinType: 195,
  },
  USDT_POLYGON: {
    key: 'USDT_POLYGON',
    name: 'USDT (Polygon Network - MATIC)',
    shortName: 'USDT (Polygon)',
    symbol: 'USDT',
    networkName: 'Polygon (POS)',
    trustAssetId: 'c966_t0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    tokenAddress: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    feeNote: 'Frais quasi nuls (< 0.01 $)',
    recommended: false,
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    accentColor: '#8B5CF6',
    iconBg: 'bg-purple-500/15 border-purple-500/30 text-purple-400',
    coinType: 966,
  },
  BNB: {
    key: 'BNB',
    name: 'BNB Native Coin (BSC)',
    shortName: 'BNB Direct',
    symbol: 'BNB',
    networkName: 'BNB Smart Chain',
    trustAssetId: 'c714',
    feeNote: 'Paiement direct en BNB',
    recommended: false,
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    accentColor: '#F59E0B',
    iconBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    coinType: 714,
  },
};

export interface CryptoCalculation {
  baseAmountXof: number;
  bonusPercent: number;
  bonusAmountXof: number;
  totalCreditedXof: number;
  amountUsdt: number;
  exchangeRateUsd: number;
}

export class CryptoPaymentService {
  /**
   * Calculate exact conversion, bonus and credited amounts
   */
  public calculate(
    amountXof: number,
    settings?: Partial<PlatformSettings>
  ): CryptoCalculation {
    const exchangeRate = settings?.cryptoExchangeRateUsd || settings?.exchangeRateUsdToXof || 615;
    const bonusPercent = typeof settings?.cryptoBonusPercent === 'number' ? settings.cryptoBonusPercent : 3;

    const baseAmountXof = Math.max(0, amountXof);
    const bonusAmountXof = Math.round((baseAmountXof * bonusPercent) / 100);
    const totalCreditedXof = baseAmountXof + bonusAmountXof;
    const rawUsdt = baseAmountXof / exchangeRate;
    // Format to 2 decimals rounded up slightly or clean standard
    const amountUsdt = Number(rawUsdt.toFixed(2));

    return {
      baseAmountXof,
      bonusPercent,
      bonusAmountXof,
      totalCreditedXof,
      amountUsdt,
      exchangeRateUsd: exchangeRate,
    };
  }

  /**
   * Get merchant receiving address for given network from platform settings
   */
  public getMerchantAddress(network: CryptoNetworkKey, settings?: Partial<PlatformSettings>): string {
    if (!settings) {
      if (network === 'USDT_TRC20') return 'TJv2Y9rWf24Qy1tPZ8o6hM2uWfK9mC81bX';
      return '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190';
    }

    switch (network) {
      case 'USDT_TRC20':
        return settings.cryptoWalletTronAddress?.trim() || 'TJv2Y9rWf24Qy1tPZ8o6hM2uWfK9mC81bX';
      case 'USDT_POLYGON':
        return settings.cryptoWalletPolygonAddress?.trim() || settings.cryptoWalletBscAddress?.trim() || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190';
      case 'BNB':
      case 'USDT_BEP20':
      default:
        return settings.cryptoWalletBscAddress?.trim() || '0x71C8A51C3C6e38A60eEAE2D8aF050c9044237190';
    }
  }

  /**
   * Generate Official Trust Wallet DeepLink & Universal Link
   * Documentation: https://developer.trustwallet.com/developer/deeplinks
   */
  public getTrustWalletLinks(network: CryptoNetworkKey, address: string, amount: number) {
    const info = CRYPTO_NETWORKS[network];
    const asset = info.trustAssetId || 'c56_t0x55d398326f99059fF775485246999027B3197955';
    
    // Schema 1: Native Trust Wallet URI (trust://)
    const nativeUri = `trust://send?asset=${asset}&address=${address}&amount=${amount}`;
    
    // Schema 2: Universal Web Link (link.trustwallet.com)
    const universalLink = `https://link.trustwallet.com/send?asset=${asset}&address=${address}&amount=${amount}`;

    // Schema 3: Ethereum standard ERC-681 / BIP-21 URI
    let standardUri = `ethereum:${address}?value=${amount}`;
    if (network === 'USDT_BEP20' && info.tokenAddress) {
      standardUri = `ethereum:${info.tokenAddress}@56/transfer?address=${address}&uint256=${Math.round(amount * 1e18)}`;
    } else if (network === 'USDT_TRC20') {
      standardUri = `tron:${address}?amount=${Math.round(amount * 1e6)}&token=USDT`;
    }

    return {
      nativeUri,
      universalLink,
      standardUri,
    };
  }

  /**
   * Generate high-res data URL for QR Code rendering
   */
  public async generateQrCodeDataUrl(text: string): Promise<string> {
    try {
      return await QRCode.toDataURL(text, {
        errorCorrectionLevel: 'M',
        margin: 1.5,
        width: 320,
        color: {
          dark: '#020617', // slate-950
          light: '#FFFFFF',
        },
      });
    } catch (err) {
      console.error('Error generating QR code:', err);
      return '';
    }
  }

  /**
   * Verify manual TxHash with backend
   */
  public async verifyTxHash(payload: {
    txHash: string;
    network: CryptoNetworkKey;
    expectedAmountUsdt: number;
    amountXof: number;
    bonusAmountXof: number;
    userId: string;
    orderId?: string;
    serviceId?: string;
    imei?: string;
    promo_code?: string;
  }) {
    const isLoggedOut = typeof window !== 'undefined' && localStorage.getItem('nextgen_logged_out') === 'true';
    const storedUserId = typeof window !== 'undefined' ? localStorage.getItem('nextgen_user_id') : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if ((storedUserId && !isLoggedOut) || payload.userId) {
      headers['x-user-id'] = (storedUserId && !isLoggedOut) ? storedUserId : payload.userId;
    }
    const res = await fetch('/api/crypto/verify-txhash', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Vérification du Hash échouée.');
    return data;
  }
}

export const cryptoPaymentService = new CryptoPaymentService();
