import React, { useMemo, useState } from 'react';
import {
  Bot,
  Cpu,
  Database,
  Gift,
  KeyRound,
  Lock,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Terminal,
  Usb,
  Wallet,
} from 'lucide-react';
import { UserProfile } from '../types';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AdminSystemBlueprintViewProps {
  currentUser: UserProfile;
  onNavigateAdminTab?: (tab: string) => void;
}

type BlueprintChapter =
  | 'RENTAL_SECURITY'
  | 'GSM_SERVICES'
  | 'SOFTWARE_CID'
  | 'FINANCE_WEB3'
  | 'LOYALTY_CONTROLS'
  | 'AI_SUPABASE';

interface BlueprintBlock {
  title: string;
  summary: string;
  mechanism: string[];
  adminActions: string[];
  clientVisibility: string;
}

const CHAPTERS: {
  id: BlueprintChapter;
  label: string;
  icon: React.ElementType;
  headline: string;
  subtitle: string;
  blocks: BlueprintBlock[];
}[] = [
  {
    id: 'RENTAL_SECURITY',
    label: 'Location & 6 Boucliers Sécurité',
    icon: Lock,
    headline: 'Architecture & Sécurité Totale du Moteur de Location (10m – 7j)',
    subtitle:
      'Document confidentiel Administrateur détaillant comment vos licences annuelles (UnlockTool, TSM, Pandora, Chimera, Borneo) sont rentabilisées sans jamais exposer les comptes maîtres ni dépasser les limites HWID éditeurs.',
    blocks: [
      {
        title: '1. Coffre-Fort Maître AES-256-GCM (Zéro Exposition Publique)',
        summary:
          'Vos identifiants et mots de passe maîtres saisis dans « Location & Pool Licences » ne sortent jamais en clair vers les navigateurs ou le catalogue public.',
        mechanism: [
          'Chiffrement authentifié AES-256-GCM à la création du slot via clé dérivée scrypt (`RENTAL_VAULT_SECRET` ou CSPRNG serveur 256 bits) + vecteur IV 12 octets unique et AuthTag.',
          'Les API publiques (`/api/rentals/catalog`, `/api/rentals/my-sessions`) ne renvoient jamais `encryptedSecretPayload` : seul un indice masqué (`ut***@nextgenunlockgsm.pro`) existe.',
          'Seul le Super Administrateur (`role === "admin"`) peut ajouter ou modifier les identifiants maîtres.',
        ],
        adminActions: [
          'Ajoutez vos comptes dans Admin → Location & Pool Licences → Postes Maîtres.',
          'Définissez `RENTAL_VAULT_SECRET` dans vos variables d’environnement de production pour persister la clé de déchiffrement entre redéploiements.',
        ],
        clientVisibility: 'Le client ne voit aucun identifiant maître ni mécanique de chiffrement.',
      },
      {
        title: '2. Architecture Double Moteur : USB Cloud Bridge (10m–2h) vs Pool Direct (6h–7j)',
        summary:
          'Résout le blocage des éditeurs GSM (cooldown HWID de 6h à 48h quand on change de PC) tout en permettant les micro-locations dès 10 minutes.',
        mechanism: [
          'Mode `CLOUD_USB_BRIDGE` (10m, 20m, 30m, 1h, 2h) : la licence reste ancrée sur votre poste/VM relais dédié (`Relay-BJ-NodeXX`). Le HWID éditeur ne change jamais : cooldown = 0 minute ! Un nouveau client peut réserver 30 secondes après la fin précédente.',
          'Mode `POOL_DIRECT_LOGIN` (6h, 12h, 24h, 48h, 7j) : affecte un compte dédié avec machine à états stricte. À la fin de session, le slot bascule automatiquement en statut `COOLDOWN` pour la durée exacte de l’éditeur (360 min UnlockTool/TSM, 1440 min Pandora, 2880 min Chimera).',
          'Verrouillage atomique de concurrence (`maxConcurrentSessions`) empêchant toute double réservation au-delà de la limite de votre licence.',
        ],
        adminActions: [
          'Cochez « Nœud USB Cloud (0 Cooldown) » sur vos postes relais pour autoriser la rotation flash 10m–2h.',
          'Utilisez « Lever Cooldown » uniquement si vous savez qu’un compte éditeur n’a pas subi de switch HWID.',
        ],
        clientVisibility: 'Le client voit uniquement s’il loue en Relais USB Cloud ou Poste Direct et l’heure estimée du prochain poste libre.',
      },
      {
        title: '3. Jetons Éphémères HMAC-SHA256 & Démarrage Chrono au 1er Clic',
        summary:
          'Chaque location génère un jeton signé cryptographiquement (`RENT-XXXX-YYYY`) qui expire côté serveur à la seconde exacte.',
        mechanism: [
          'Signature HMAC-SHA256 liant `sessionId : userId : slotId : nonce` : impossible à falsifier ou deviner.',
          'Lors de la réservation, la session démarre en statut `READY_TO_START` (chrono en pause) afin que le client vérifie ses pilotes USB (check-list Pre-Flight) sans perdre de minutes.',
          'Au clic sur « Démarrer ma session », le serveur vérifie `preflightChecked: true`, fige `startedAt` et `endsAt`, puis autorise le endpoint `/launcher-payload`.',
        ],
        adminActions: [
          'Vous pouvez activer/désactiver le générateur de scripts Auto-Launcher via le switch `rentalAutoLauncherEnabled`.',
        ],
        clientVisibility: 'Le client voit son jeton temporaire, la check-list Pre-Flight et un bouton Démarrer clair.',
      },
      {
        title: '4. Anti-Partage par Empreinte Poste (SHA-256) & Heartbeat 20s',
        summary:
          'Empêche qu’un client achète une session 30m ou 24h et la partage simultanément avec 5 collègues sur d’autres ordinateurs.',
        mechanism: [
          'Dès le démarrage (`POST /api/rentals/sessions/:id/start`), l’empreinte du poste est hachée en SHA-256 (`deviceFingerprintHash`) et verrouillée sur la session.',
          'Le Cockpit client envoie un heartbeat régulier (`POST /api/rentals/sessions/:id/heartbeat`). Si un autre appareil ou une empreinte altérée tente d’utiliser la session active : révocation immédiate (`REVOKED_ABUSE`), rétention de la caution (`FORFEITED`), entrée `CRITICAL` dans le Journal Audit et Alerte Admin prioritaire.',
        ],
        adminActions: [
          'Consultez les événements CRITICAL dans Location & Pool Licences → Journal Audit Sécurité et dans la cloche d’Alertes.',
        ],
        clientVisibility: 'Non divulgué techniquement : le guide explique simplement de garder la session ouverte sur le même poste.',
      },
      {
        title: '5. Smart Wallet Escrow & Check-Out Anticipé (+Cashback VIP)',
        summary:
          'Protège votre pool par une garantie temporaire et accélère la rotation des créneaux grâce à une récompense de libération rapide.',
        mechanism: [
          'À la réservation, `escrowHeldXof` est prélevé en plus du tarif de location avec statut `HELD`.',
          'En fin normale (Kill-Switch) ou en Check-Out Anticipé, la caution est restituée à 100 % sur le portefeuille via une transaction `RENTAL_ESCROW_RELEASE`.',
          'Si l’utilisateur clique sur « Check-Out Anticipé » avant expiration, le slot est immédiatement libéré pour le prochain acheteur et `earlyCheckoutBonusPercent` (ex. 5 %) est crédité dans sa cagnotte Cashback VIP.',
        ],
        adminActions: [
          'Activez/désactivez séparément la Caution (`rentalEscrowEnabled`) et le Bonus Check-Out (`rentalEarlyCheckoutBonusEnabled`) dans Promos & Avantages.',
        ],
        clientVisibility: 'Affiché comme une garantie temporaire 100 % restituée et un bonus de libération rapide.',
      },
      {
        title: '6. Réconciliateur Kill-Switch Automatique (Toutes les 10s) & Kill-Switch Manuel',
        summary:
          'Assure qu’aucune session expirée ne reste bloquée ou ouverte indéfiniment même si l’utilisateur ferme son navigateur.',
        mechanism: [
          'Une boucle serveur (`setInterval` 10 secondes) exécute `reconcileRentalLifecycle` : toute session ayant dépassé `endsAt` passe en `EXPIRED`, restitue l’escrow sain, démarre ou lève le timer de `COOLDOWN` et journalise `KILL_SWITCH_EXPIRED`.',
          'Côté Admin, l’onglet « Sessions & Kill-Switch » offre un bouton d’interruption immédiate avec choix de restituer ou retenir la caution.',
        ],
        adminActions: [
          'Surveillez toutes les sessions live depuis Location & Pool Licences → Sessions & Kill-Switch.',
        ],
        clientVisibility: 'Chronomètre temps réel synchronisé serveur + fin automatique propre.',
      },
    ],
  },
  {
    id: 'GSM_SERVICES',
    label: 'Services GSM, IMEI & Grossistes',
    icon: Smartphone,
    headline: 'Diagnostics IMEI, Déblocages Réseau/FRP/iCloud & Hub Multi-API',
    subtitle:
      'Fonctionnement détaillé de la chaîne complète de services de déblocage et de la garantie automatique.',
    blocks: [
      {
        title: 'Diagnostiqueur IMEI / TAC Gratuit & Audits GSX/FMI Payants',
        summary:
          'Vérifie le chiffre de contrôle Luhn à 15 chiffres et identifie la marque/modèle via la base TAC avant toute commande.',
        mechanism: [
          'Vérification Luhn instantanée sans coût côté serveur (`POST /api/imei/check`).',
          'Rapports avancés configurables (GSX Apple complet, FMI ON/OFF, Opérateur d’origine) débitant le portefeuille aux tarifs définis dans Paramètres.',
        ],
        adminActions: [
          'Ajustez les tarifs des checks avancés dans Paramètres Système.',
        ],
        clientVisibility: 'Accessible gratuitement à tous (y compris visiteurs sur l’Accueil).',
      },
      {
        title: 'Catalogue Commandes, Remise PRO (-15%) & Garantie 100 % Remboursé',
        summary:
          'Traitement des commandes IMEI, FRP, iCloud, NCK/MCK avec protection financière automatique en cas de rejet serveur.',
        mechanism: [
          'Calcul dynamique du prix Standard vs Tarif Technicien PRO (`technicianDiscountPercent`, par défaut -15 %) + codes promo `ORDER_DISCOUNT` ou `AFFILIATE_PARTNER`.',
          'Si une commande passe en statut `REJECTED` (Admin ou retour API grossiste), le montant exact payé est automatiquement recrédité en transaction `REFUND` sur le portefeuille.',
          'Chaque commande terminée (`COMPLETED`) déclenche `processCompletedOrderRewards` (Cashback VIP, progression Streak mensuel, commission Parrainage).',
        ],
        adminActions: [
          'Gérez les statuts et les codes NCK livrés depuis Commandes & Dossiers.',
        ],
        clientVisibility: 'Suivi clair dans Mes Déblocages & Codes avec notification.',
      },
      {
        title: 'Hub Grossistes Multi-API (Dhru Fusion, GSM Servers & Routage)',
        summary:
          'Connecte vos fournisseurs grossistes en arrière-plan avec test de ping, solde USD et transfert automatique.',
        mechanism: [
          'Configuration stockée dans `wholesale_providers` et `knowledge_articles` (`cfg_wholesale_providers`).',
          'Permet d’aiguiller chaque type de service vers le fournisseur optimal selon le coût et la rapidité.',
        ],
        adminActions: [
          'Configurez clés API et soldes USD dans API Grossistes.',
        ],
        clientVisibility: 'Strictement masqué (l’utilisateur final ne voit jamais vos fournisseurs grossistes).',
      },
    ],
  },
  {
    id: 'SOFTWARE_CID',
    label: 'Licences Coffre-Fort & Décodeur CID',
    icon: KeyRound,
    headline: 'Boutique Licences Définitives, Scripts PowerShell & Décodeur Microsoft CID',
    subtitle:
      'Gestion des ventes unitaires de clés Windows, Office, Antivirus, Outils GSM et activation téléphonique.',
    blocks: [
      {
        title: 'Coffre-Fort Numérique & Livraison Instantanée à la Seconde',
        summary:
          'Stocke vos séries de clés pré-achetées et les délivre automatiquement une par une dès paiement.',
        mechanism: [
          'Type `INSTANT_AUTO_KEY` : extrait atomiquement une clé de `keysVault` (jamais exposée aux routes publiques) et met à jour le stock.',
          'Type `INSTANT_AUTO_API` : transmet le nom d’utilisateur logiciel pour créditer l’activation constructeur (ex. UnlockTool 1 an).',
          'Support de templates PowerShell 1-clic (`slmgr /ipk ...`) injectés directement sur le reçu client.',
        ],
        adminActions: [
          'Rechargez le stock `keysVault` et éditez les prix achat/vente dans Gestion Logiciels.',
        ],
        clientVisibility: 'Clé livrée immédiatement dans le reçu & l’historique de commandes.',
      },
      {
        title: 'Décodeur Téléphonique Microsoft CID Intégré',
        summary:
          'Convertit un Installation ID (IID) à 54 ou 63 chiffres (`slui 4`) en Confirmation ID (CID) à 8 blocs de 6 chiffres.',
        mechanism: [
          'Endpoint dédié `/api/software-licenses/decode-cid` validant le format IID et générant le CID de réactivation sans coût.',
        ],
        adminActions: [
          'Disponible automatiquement dans la boutique Licences pour clients & techniciens PRO.',
        ],
        clientVisibility: 'Outil autonome en haut de la page Licences & Logiciels.',
      },
    ],
  },
  {
    id: 'FINANCE_WEB3',
    label: 'Finances, Feexpay & Web3 Crypto',
    icon: Wallet,
    headline: 'Portefeuille XOF/USD, Passerelle Feexpay, Crypto USDT & Remises Volume',
    subtitle:
      'Traçabilité complète des recharges, conversions et bonus de dépôt.',
    blocks: [
      {
        title: 'Feexpay Mobile Money & Cartes Bancaires + Bonus Gros Dépôt',
        summary:
          'Accepte MTN, Moov, Orange, Wave, Celtiis, Free, Togocom, Visa et Mastercard avec crédit instantané.',
        mechanism: [
          'Vérifie le seuil minimum (`minDepositXof`) et valide les références webhooks/transactions Feexpay.',
          'Si `largeDepositBonusEnabled` est actif et que la recharge atteint `largeDepositMinXof`, un bonus automatique de `largeDepositBonusPercent`% est ajouté au wallet.',
        ],
        adminActions: [
          'Configurez API Key, Shop ID et Mode (Test/Live) dans Paramètres Système.',
        ],
        clientVisibility: 'Bouton vert « + Recharger » accessible partout dans l’interface.',
      },
      {
        title: 'Passerelle Crypto Web3 (USDT BEP-20, TRC-20, Polygon) + Bonus',
        summary:
          'Permet aux techniciens et clients internationaux de déposer en USDT 24/7 avec bonus configurable.',
        mechanism: [
          'Conversion instantanée USD → XOF au taux plateforme (`exchangeRateUsdToXof`), vérification du hash Tx et ajout du `cryptoBonusPercent` (ex. +3 %) si activé.',
        ],
        adminActions: [
          'Activez/désactivez et modifiez le % Crypto dans Promos & Avantages ou Paramètres.',
        ],
        clientVisibility: 'Affiche l’adresse réseau exacte et calcule le montant reçu avec bonus.',
      },
    ],
  },
  {
    id: 'LOYALTY_CONTROLS',
    label: 'Promos, Parrainage & Switchs ON/OFF',
    icon: Gift,
    headline: 'Écosystème Complet d’Avantages & Contrôle Granulaire Admin',
    subtitle:
      'Chaque mécanique commerciale dispose de son propre interrupteur ON/OFF côté serveur et côté interface.',
    blocks: [
      {
        title: '5 Types de Codes Promo & Générateur de Lots',
        summary:
          'Réduction Commande (`ORDER_DISCOUNT`), Voucher Wallet (`WALLET_VOUCHER`), Deposit Boost (`DEPOSIT_BOOST`), Boîte Mystère (`MYSTERY_BOX`) et Code Affilié Partenaire (`AFFILIATE_PARTNER`).',
        mechanism: [
          'Validation stricte sur `/api/promo-codes/validate` : vérification d’activation du type, dates d’expiration, quotas globaux, limites par compte utilisateur et rôle cible (`ALL`, `TECHNICIAN_ONLY`, `CLIENT_ONLY`, `NEW_USERS_ONLY`).',
          'Génération en lot de Vouchers ou cartes cadeaux prépayées et suivi complet des utilisations (`promo_redemptions`).',
        ],
        adminActions: [
          'Créez et activez/désactivez chaque mécanique dans Promos, Vouchers & Parrainage.',
        ],
        clientVisibility: 'Bandeau Ventes Flash + saisie code dans Commande, Location et Portefeuille.',
      },
      {
        title: 'Parrainage Ambassadeur (3 Paliers), Cashback VIP, Streak & Vouchers Revendeur',
        summary:
          'Transforme vos clients et ateliers en apporteurs d’affaires automatisés.',
        mechanism: [
          'Parrainage : lien `/?ref=NGU-XXXX`, remise bienvenue filleul, commissions Bronze/Argent/Or versées automatiquement dans le wallet du parrain à chaque commande terminée, et auto-passage en Technicien PRO au seuil défini (`referralAutoProThreshold`).',
          'Cashback VIP (Bronze/Argent/Or/Diamant) cumulable en cagnotte et convertible en solde réel à tout moment.',
          'Défi Série mensuelle (Order Streak) + Vouchers Revendeur (`GIFT-XXXX`) émis par les Techniciens PRO depuis leur propre solde.',
          'Plus de 20 switches indépendants ON/OFF permettant d’activer exactement les avantages désirés (incluant les 5 switches Location de Licences).',
        ],
        adminActions: [
          'Ouvrez Promos & Avantages → Interrupteurs ON/OFF pour piloter chaque mécanisme à la seconde.',
        ],
        clientVisibility: 'Onglet « Parrainage & Cashback VIP » dédié côté Client et Technicien PRO.',
      },
    ],
  },
  {
    id: 'AI_SUPABASE',
    label: 'IA Autonome, Guides, Radar & Supabase',
    icon: Bot,
    headline: 'Agent Conversationnel Autonome, Schémathèque, Academy & Base Supabase',
    subtitle:
      'Intelligence interne sans dépendance payante externe, apprentissage Admin, tracking temps réel et persistance PostgreSQL.',
    blocks: [
      {
        title: 'Conseiller Autonome 24/7, Isolation des Comptes & Dictionnaire d’Expressions',
        summary:
          'Répond en direct aux salutations/abréviations (`bjr`, `slm`, `cc`, `mrc`), tarifs, IMEI, commandes et disponibilités de location sans jamais inventer.',
        mechanism: [
          'Isolation stricte : chaque utilisateur authentifié ne peut interroger que ses propres commandes, solde et locations ; un invité ne reçoit jamais de données privées.',
          'Apprentissage Admin : toute réponse humaine dans « Chat Live & Alertes » est analysée (`analyzeAdminReplyForKnowledge`) pour enrichir la Base de Connaissances avec protection vie privée.',
          'Dictionnaire dynamique (`chat_expressions`) administrable pour ajouter n’importe quelle abréviation ou contexte.',
          'Sécurité réponses Location : cache automatiquement l’architecture de sécurité aux clients/visiteurs, tout en vous affichant le résumé technique si vous posez la question en tant qu’Admin.',
        ],
        adminActions: [
          'Supervisez les discussions live, alertes d’hostilité et questions inconnues dans Chat Live & Alertes.',
        ],
        clientVisibility: 'Bulle de chat flottante + onglet Conseiller 24/7.',
      },
      {
        title: 'Radar Comportemental, Guides A–Z, Schémathèque EDL & NextGen Academy',
        summary:
          'Accompagnement complet du parcours utilisateur et stockage cloud persistant.',
        mechanism: [
          'Radar Comportemental (`/api/tracking/event`) : détecte hésitations et centres d’intérêt pour déclencher des suggestions proactives et alerter l’Admin.',
          'Schémathèque EDL 9008 / ISP : quota mensuel gratuit configurable pour clients (`free_edl_downloads_per_month`), illimité pour Techniciens PRO.',
          'NextGen Academy : cours PDF avec aperçus gratuits et abonnements mensuels/annuels/à vie.',
          'Guides Interactifs (`user_guides`) : captures cliquables 1-2-3 expliquant chaque outil (y compris la Location de Licences sans aspects techniques internes).',
        ],
        adminActions: [
          'Contrôlez l’état de toutes les tables PostgreSQL dans l’onglet Supabase DB Sync.',
        ],
        clientVisibility: 'Navigation fluide avec barres défilantes `ScrollableTabsRow` sur mobile et desktop.',
      },
    ],
  },
];

export const AdminSystemBlueprintView: React.FC<AdminSystemBlueprintViewProps> = ({
  currentUser,
  onNavigateAdminTab,
}) => {
  const [activeChapter, setActiveChapter] = useState<BlueprintChapter>('RENTAL_SECURITY');
  const [searchTerm, setSearchTerm] = useState('');

  if (currentUser.role !== 'admin') {
    return (
      <div className="rounded-3xl border border-rose-500/40 bg-rose-500/10 p-8 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-lg font-black text-slate-100">Accès Strictement Réservé au Super Administrateur</h2>
        <p className="text-xs text-slate-300 max-w-md mx-auto">
          Ce dossier technique détaille les couches de sécurité internes, le coffre-fort cryptographique et l’architecture des services. Il est inaccessible aux autres rôles.
        </p>
      </div>
    );
  }

  const currentChapter = CHAPTERS.find((c) => c.id === activeChapter) || CHAPTERS[0];

  const filteredBlocks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return currentChapter.blocks;
    const allMatches: BlueprintBlock[] = [];
    for (const ch of CHAPTERS) {
      for (const b of ch.blocks) {
        const hay = `${b.title} ${b.summary} ${b.mechanism.join(' ')} ${b.adminActions.join(' ')}`.toLowerCase();
        if (hay.includes(q)) allMatches.push(b);
      }
    }
    return allMatches;
  }, [currentChapter, searchTerm]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header Banner */}
      <section className="rounded-3xl border border-amber-500/30 bg-slate-900/95 p-6 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400 font-['JetBrains_Mono'] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>DOSSIER CONFIDENTIEL ADMINISTRATEUR · ARCHITECTURE & ENCYCLOPÉDIE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
              Explication Complète des Services, Sécurités & Moteur de Location
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-3xl">
              Cette page est visible uniquement par votre compte Administrateur. Elle documente en détail chaque bouclier cryptographique de la Location de Licences (10m–7j) ainsi que toutes les fonctionnalités de la plateforme.
            </p>
          </div>

          {onNavigateAdminTab && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateAdminTab('admin_rentals')}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs whitespace-nowrap cursor-pointer"
              >
                Ouvrir Pool Location
              </button>
              <button
                type="button"
                onClick={() => onNavigateAdminTab('admin_promos')}
                className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs whitespace-nowrap cursor-pointer"
              >
                Switchs ON/OFF
              </button>
            </div>
          )}
        </div>

        {/* Search Input */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher un mécanisme (ex: AES-256, HWID, Escrow, Feexpay, CID...)"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500"
          />
        </div>
      </section>

      {/* Scrollable Chapters Navigation */}
      <ScrollableTabsRow accentColor="amber">
        {CHAPTERS.map((ch) => {
          const Icon = ch.icon;
          const active = activeChapter === ch.id && !searchTerm.trim();
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setSearchTerm('');
                setActiveChapter(ch.id);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-amber-500 text-slate-950 font-black'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{ch.label}</span>
            </button>
          );
        })}
      </ScrollableTabsRow>

      {/* Chapter Header */}
      {!searchTerm.trim() && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <h2 className="text-lg font-black text-slate-100">{currentChapter.headline}</h2>
          <p className="text-xs text-slate-400 mt-1">{currentChapter.subtitle}</p>
        </div>
      )}

      {/* Detailed Blueprint Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredBlocks.map((block, idx) => (
          <article
            key={`${block.title}_${idx}`}
            className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <h3 className="text-base font-black text-amber-300 leading-snug">{block.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{block.summary}</p>

              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5" />
                  <span>Fonctionnement Technique & Sécurité</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside leading-relaxed">
                  {block.mechanism.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-800 text-xs">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-1">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Contrôle Administrateur</span>
                </span>
                <ul className="space-y-1 text-slate-300 list-disc list-inside">
                  {block.adminActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-[11px] text-slate-400">
                <strong className="text-slate-200">Visibilité Client : </strong>
                {block.clientVisibility}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Quick Matrix Overview */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6 space-y-3">
        <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
          <Database className="w-4 h-4 text-sky-400" />
          <span>Résumé de Séparation des Vues (Client vs Admin)</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-1">
            <div className="font-black text-sky-400 flex items-center gap-1.5">
              <Usb className="w-3.5 h-3.5" />
              <span>Page Publique Location</span>
            </div>
            <p className="text-slate-400">
              Affiche disponibilités temps réel, durées 10m–7j, check-list Pre-Flight, chrono live, Prolongation et Check-Out Bonus. Zéro clé maître ni détail de sécurité.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-1">
            <div className="font-black text-emerald-400 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>Guides & Bot Clients</span>
            </div>
            <p className="text-slate-400">
              Expliquent clairement comment louer, préparer les pilotes et libérer le poste plus tôt sans jamais mentionner AES-256, HMAC, ni détection d’empreinte.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-1">
            <div className="font-black text-amber-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Console Admin & Dossier</span>
            </div>
            <p className="text-slate-400">
              Donne le plein pouvoir sur le coffre AES-256-GCM, l’audit des abus, le Kill-Switch, les durées personnalisées et la documentation complète.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
