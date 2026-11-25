import clientHeroImg from '../assets/images/tutorial_client_hero_1795346961813.jpg';
import techHeroImg from '../assets/images/tutorial_tech_hero_1795346962216.jpg';
import imeiCheckImg from '../assets/images/tutorial_imei_check_1795348884035.jpg';
import paymentCryptoImg from '../assets/images/tutorial_payment_crypto_1795348881764.jpg';
import unlockLicenseImg from '../assets/images/tutorial_unlock_license_1795348882721.jpg';
import schematicsEdlImg from '../assets/images/tutorial_schematics_edl_1795348882834.jpg';
import rentalLicenseImg from '../assets/images/tutorial_license_rental_1795545829648.jpg';

import {
  TutorialAudience,
  TutorialCategory,
  TutorialVisualScene,
  TutorialStep,
  TutorialGuide,
  TutorialImageKey,
  TUTORIAL_CATEGORIES,
  RAW_TUTORIAL_GUIDES,
} from './tutorialsCatalog';

export type {
  TutorialAudience,
  TutorialCategory,
  TutorialVisualScene,
  TutorialStep,
  TutorialGuide,
  TutorialImageKey,
};
export { TUTORIAL_CATEGORIES };

const IMAGE_ASSET_MAP: Record<TutorialImageKey, string> = {
  clientHeroImg,
  techHeroImg,
  imeiCheckImg,
  paymentCryptoImg,
  unlockLicenseImg,
  schematicsEdlImg,
  rentalLicenseImg,
};

export function resolveTutorialImage(keyOrUrl?: string): string {
  if (!keyOrUrl) return clientHeroImg;
  if (keyOrUrl in IMAGE_ASSET_MAP) {
    return IMAGE_ASSET_MAP[keyOrUrl as TutorialImageKey];
  }
  return keyOrUrl;
}

export const TUTORIAL_HERO_IMAGES: Record<TutorialAudience, string> = {
  client: clientHeroImg,
  technician: techHeroImg,
};

export const TUTORIAL_GUIDES: TutorialGuide[] = RAW_TUTORIAL_GUIDES.map((guide) => ({
  ...guide,
  illustrativeImage: IMAGE_ASSET_MAP[guide.illustrativeImage] || clientHeroImg,
}));
