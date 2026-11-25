import { AcademyPlan, AcademyTutorial, AcademySubscription } from '../types';

export const INITIAL_ACADEMY_PLANS: AcademyPlan[] = [
  {
    id: 'plan_mensuel',
    title: 'Pass Mensuel Academy',
    duration_type: 'monthly',
    duration_days: 30,
    price_xof: 5000,
    description: 'Accès illimité à tous les cours et tutoriels pendant 30 jours',
    features: [
      'Accès illimité à tous les PDF de formation',
      'Lecture sécurisée HD sur lecteur Canvas DRM',
      'Filigrane de protection dynamique anti-copie',
      'Accès aux nouveaux cours ajoutés dans le mois',
      'Support par le conseiller virtuel 24/7'
    ],
    is_popular: false,
    is_active: true
  },
  {
    id: 'plan_trimestriel',
    title: 'Pass Trimestriel PRO',
    duration_type: 'quarterly',
    duration_days: 90,
    price_xof: 12000,
    description: 'Accès illimité pendant 3 mois — Économisez 3 000 XOF !',
    features: [
      'Accès 90 jours à 100% du catalogue de tutoriels',
      'Guides avancés micro-soudure & Testpoints EDL 9008',
      'Support prioritaire atelier',
      'Économie immédiate de 20% par rapport au pass mensuel',
      'Mises à jour gratuites pendant toute la durée'
    ],
    is_popular: true,
    is_active: true
  },
  {
    id: 'plan_annuel',
    title: 'Pass Annuel Master PRO',
    duration_type: 'annual',
    duration_days: 365,
    price_xof: 35000,
    description: 'Accès illimité pendant 1 an — Économisez 25 000 XOF !',
    features: [
      'Accès 365 jours illimité à toute l\'Academy',
      'Mises à jour iOS 18, iPadOS & Android 15 incluses',
      'Badge de certification Technicien Expert',
      'Accès avant-première aux nouveaux schémas et failles',
      'Remises exclusives sur les licences logiciels d\'atelier'
    ],
    is_popular: false,
    is_active: true
  },
  {
    id: 'plan_lifetime',
    title: 'Pass VIP À Vie / Illimité',
    duration_type: 'lifetime',
    duration_days: 99999,
    price_xof: 75000,
    description: 'Paiement unique pour un accès permanent à vie sans réabonnement',
    features: [
      'Accès illimité PERMANENT à vie',
      'Aucun abonnement récurrent requis',
      'Tous les cours actuels et FUTURS inclus à 100%',
      'Ligne directe avec l\'équipe d\'ingénieurs Genius Box',
      'Privilège VIP et téléchargements illimités'
    ],
    is_popular: false,
    is_active: true
  }
];

export const INITIAL_ACADEMY_TUTORIALS: AcademyTutorial[] = [];

export const INITIAL_ACADEMY_SUBSCRIPTIONS: AcademySubscription[] = [];
