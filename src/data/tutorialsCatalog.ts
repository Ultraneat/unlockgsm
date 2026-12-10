export type TutorialAudience = 'client' | 'technician';

export type TutorialCategory =
  | 'ALL'
  | 'ACCOUNT'
  | 'WALLET'
  | 'DIAGNOSTIC'
  | 'ORDERS'
  | 'TOOLS';

export type TutorialVisualScene =
  | 'interface_home_pwa'
  | 'auth_profile'
  | 'wallet_recharge'
  | 'imei_checker'
  | 'service_order'
  | 'software_licenses'
  | 'orders_vault'
  | 'client_schematics_edl'
  | 'academy_support'
  | 'tech_overview'
  | 'tech_tac_gsma'
  | 'tech_services_order'
  | 'tech_orders_nck'
  | 'tech_software_factory'
  | 'tech_wallet_crypto'
  | 'tech_edl_ai'
  | 'tech_academy_ai'
  | 'rental_client_flow'
  | 'rental_tech_flow'
  | 'rental_preflight_flow'
  | 'rental_cockpit_flow';

export interface TutorialStep {
  stepNumber: number;
  title: string;
  actionInstruction: string;
  explanation: string;
  tip: string;
  calloutTargetLabel: string;
}

export type TutorialImageKey = 'clientHeroImg' | 'techHeroImg' | 'imeiCheckImg' | 'paymentCryptoImg' | 'unlockLicenseImg' | 'schematicsEdlImg' | 'rentalLicenseImg';

export interface RawTutorialGuide {
  id: string;
  audience: TutorialAudience;
  category: Exclude<TutorialCategory, 'ALL'>;
  categoryLabel: string;
  level: string;
  duration: string;
  title: string;
  summary: string;
  targetTab: string;
  actionButtonLabel: string;
  triggersWalletModal?: boolean;
  visualScene: TutorialVisualScene;
  illustrativeImage: TutorialImageKey;
  illustrativeCaption: string;
  steps: TutorialStep[];
}

export const TUTORIAL_CATEGORIES: { id: TutorialCategory; label: string }[] = [
  { id: 'ALL', label: 'Tous les guides' },
  { id: 'ACCOUNT', label: 'Compte & Navigation' },
  { id: 'WALLET', label: 'Paiements & Solde' },
  { id: 'DIAGNOSTIC', label: 'IMEI & Diagnostic' },
  { id: 'ORDERS', label: 'Commandes, Clés & Location' },
  { id: 'TOOLS', label: 'Schémas, PDF & Aide' },
];

export interface TutorialGuide extends Omit<RawTutorialGuide, 'illustrativeImage'> {
  illustrativeImage: string;
}

export const RAW_TUTORIAL_GUIDES: RawTutorialGuide[] = [
  // =========================================================================
  // PARCOURS CLIENT PARTICULIER (DE A À Z)
  // =========================================================================
  {
    id: 'client-interface-home',
    audience: 'client',
    category: 'ACCOUNT',
    categoryLabel: 'Interface & App PWA',
    level: 'Débutant',
    duration: '1 min',
    title: 'Découvrir l’Accueil, Langues, Devise (XOF/USD) & App Mobile PWA',
    summary:
      'Maîtrisez la barre supérieure : changez de langue (FR, EN, ES, PT, AR), basculez l’affichage entre XOF et USD, copiez les promos et installez l’application.',
    targetTab: 'home',
    actionButtonLabel: 'Aller à la Page d’Accueil',
    visualScene: 'interface_home_pwa',
    illustrativeImage: 'clientHeroImg',
    illustrativeCaption: 'Navigation multilingue, devises XOF/USD et accès instantané sur mobile ou PC',
    steps: [
      {
        stepNumber: 1,
        title: 'Choisir la langue et la devise (XOF ou USD)',
        actionInstruction:
          'En haut à droite, cliquez sur le sélecteur de langue (FR/EN/ES/PT/AR) puis sur le bouton XOF / USD (ou dans le menu Profil sur mobile).',
        explanation:
          'Tout le site, les tarifs catalogue et même le Conseiller 24/7 s’adaptent immédiatement à la langue et à la devise choisies.',
        tip: 'Les paiements sont réglés de façon sécurisée tout en gardant un équivalent clair en Franc CFA (XOF) et Dollar (USD).',
        calloutTargetLabel: 'Sélecteur Langue & Bouton XOF/USD',
      },
      {
        stepNumber: 2,
        title: 'Copier une offre promo et lancer un IMEI depuis l’Accueil',
        actionInstruction:
          'Sur la Page d’Accueil, cliquez sur le code de la bannière promo pour le copier ou saisissez votre IMEI dans la barre rapide.',
        explanation:
          'Dès l’ouverture du site, vous pouvez tester un IMEI, consulter les marques supportées (Apple, Samsung, Xiaomi, Tecno...) et copier les codes promotionnels actifs.',
        tip: 'Sur smartphone, ouvrez le tiroir de gauche via le bouton menu (☰) en haut à gauche pour accéder à toutes les rubriques.',
        calloutTargetLabel: 'Bannière Promo & Barre IMEI Accueil',
      },
      {
        stepNumber: 3,
        title: 'Installer TIC Unlock en Application (PWA)',
        actionInstruction:
          'Lorsque la bannière d’installation apparaît en haut (ou via « Ajouter à l’écran d’accueil » dans votre navigateur), cliquez sur « Installer ».',
        explanation:
          'L’application s’ajoute sur votre téléphone ou ordinateur comme une vraie appli native, sans passer par le Play Store ni occuper d’espace lourd.',
        tip: 'Une fois installée, vous accédez en 1 clic à vos suivis de codes NCK et à vos licences.',
        calloutTargetLabel: 'Bouton Installer l’Application PWA',
      },
    ],
  },
  {
    id: 'client-account',
    audience: 'client',
    category: 'ACCOUNT',
    categoryLabel: 'Compte & Profil',
    level: 'Débutant',
    duration: '1 min',
    title: 'Créer son compte Particulier, WhatsApp & sécuriser son Profil',
    summary:
      'Créez votre espace personnel, enregistrez votre numéro WhatsApp avec indicatif pour les notifications de déblocage et gérez vos coordonnées.',
    targetTab: 'profile',
    actionButtonLabel: 'Ouvrir Mon Profil',
    visualScene: 'auth_profile',
    illustrativeImage: 'clientHeroImg',
    illustrativeCaption: 'Création de compte Particulier et vérification des coordonnées de suivi',
    steps: [
      {
        stepNumber: 1,
        title: 'Choisir le type de compte Particulier',
        actionInstruction:
          'Cliquez sur « Créer un compte » puis sélectionnez « Compte Client Particulier ».',
        explanation:
          'Lors de l’inscription, vous choisissez entre Client Particulier (parcours simple pour vos appareils personnels) et Technicien PRO (pour ateliers avec remise -15%).',
        tip: 'Utilisez une adresse e-mail valide : vos reçus, licences et suivis de commandes y sont liés.',
        calloutTargetLabel: 'Sélecteur Compte Client Particulier',
      },
      {
        stepNumber: 2,
        title: 'Renseigner votre nom et numéro WhatsApp',
        actionInstruction:
          'Saisissez votre nom complet, votre numéro WhatsApp et un mot de passe sécurisé.',
        explanation:
          'Votre numéro WhatsApp permet à notre équipe technique de vous joindre rapidement si un détail complémentaire est nécessaire pour débloquer votre appareil.',
        tip: 'Indiquez toujours l’indicatif pays (ex. +229, +225, +221, +33) sans espaces inutiles.',
        calloutTargetLabel: 'Champ WhatsApp & Validation',
      },
      {
        stepNumber: 3,
        title: 'Vérifier ou modifier vos informations dans Mon Profil',
        actionInstruction:
          'Dans le menu latéral ou sous votre avatar en haut à droite, ouvrez « Mon Profil & Coordonnées » puis cliquez sur « Enregistrer » après modification.',
        explanation:
          'Depuis votre page profil, vous pouvez mettre à jour votre nom, votre numéro WhatsApp et consulter l’état actif de votre compte.',
        tip: 'Vérifiez vos coordonnées avant de commander une licence par e-mail ou un service serveur.',
        calloutTargetLabel: 'Bouton Enregistrer les modifications',
      },
    ],
  },
  {
    id: 'client-wallet',
    audience: 'client',
    category: 'WALLET',
    categoryLabel: 'Paiements & Solde',
    level: 'Essentiel',
    duration: '2 min',
    title: 'Recharger son solde (Mobile Money, CB, Crypto) & Activer un Voucher',
    summary:
      'Alimentez votre portefeuille par Mobile Money (MTN, Moov, Wave, Orange), Carte Bancaire ou Crypto USDT avec bonus, ou encaissez un bon cadeau Voucher.',
    targetTab: 'client_wallet',
    actionButtonLabel: 'Ouvrir Mon Solde',
    triggersWalletModal: true,
    visualScene: 'wallet_recharge',
    illustrativeImage: 'paymentCryptoImg',
    illustrativeCaption: 'Rechargement instantané Mobile Money Feexpay, Carte Visa/Mastercard et Crypto USDT',
    steps: [
      {
        stepNumber: 1,
        title: 'Ouvrir la fenêtre de recharge sécurisée',
        actionInstruction:
          'Cliquez sur le bouton vert « + Recharger » en haut à droite ou depuis « Mon Solde & Paiements ».',
        explanation:
          'Votre solde est affiché en permanence dans la barre du haut. Cliquer sur « + Recharger » ouvre le module de dépôt 24/7.',
        tip: 'Vous pouvez aussi utiliser l’historique de « Mon Solde & Paiements » pour télécharger ou vérifier toutes vos transactions.',
        calloutTargetLabel: 'Bouton + Recharger (Barre du haut)',
      },
      {
        stepNumber: 2,
        title: 'Choisir le montant et la passerelle (Feexpay ou Crypto USDT)',
        actionInstruction:
          'Indiquez le montant en XOF (au moins le minimum affiché) puis sélectionnez Mobile Money / Carte Bancaire ou Crypto USDT.',
        explanation:
          'MTN Mobile Money, Moov Money, Wave, Orange Money et Visa/Mastercard créditent votre portefeuille immédiatement après validation. La passerelle Crypto USDT (Trust Wallet BEP-20 / TRC-20 / Polygon) applique le bonus actif du site.',
        tip: 'Vérifiez le taux et le pourcentage de bonus crypto affichés en temps réel avant d’envoyer vos USDT.',
        calloutTargetLabel: 'Choix Mobile Money ou Crypto USDT',
      },
      {
        stepNumber: 3,
        title: 'Encaisser un Voucher Cash ou Code Cadeau',
        actionInstruction:
          'Ouvrez « Mon Solde & Paiements », collez votre code dans la zone Voucher et cliquez sur « Activer ».',
        explanation:
          'Un Voucher prépayé crédite instantanément sa valeur en solde réel utilisable sur tous les déblocages et licences du site.',
        tip: 'Les coupons de réduction (%) s’appliquent eux directement au moment de passer une commande.',
        calloutTargetLabel: 'Zone d’activation Code Voucher',
      },
    ],
  },
  {
    id: 'client-imei',
    audience: 'client',
    category: 'DIAGNOSTIC',
    categoryLabel: 'Diagnostic IMEI',
    level: 'Débutant',
    duration: '1 min',
    title: 'Vérifier gratuitement son IMEI (*#06#) & Rapports Avancés (GSX/FMI)',
    summary:
      'Trouvez votre IMEI à 15 chiffres, lancez une identification gratuite ou demandez un rapport avancé opérateur / iCloud avant de commander.',
    targetTab: 'client_imei',
    actionButtonLabel: 'Vérifier mon Téléphone',
    visualScene: 'imei_checker',
    illustrativeImage: 'imeiCheckImg',
    illustrativeCaption: 'Composer *#06# ou lire le tiroir SIM pour obtenir l’IMEI officiel à 15 chiffres',
    steps: [
      {
        stepNumber: 1,
        title: 'Récupérer l’IMEI directement sur votre smartphone',
        actionInstruction:
          'Ouvrez le clavier d’appels de votre téléphone et composez *#06# (ou regardez sur le tiroir SIM / la boîte).',
        explanation:
          'Une fenêtre affiche automatiquement l’IMEI1 composé de 15 chiffres. S’il s’agit d’un double SIM, utilisez en priorité l’IMEI 1.',
        tip: 'Sur écran verrouillé Apple iPhone (Hello), touchez la petite icône « i » en bas à droite pour voir l’IMEI.',
        calloutTargetLabel: 'Clavier d’appel : composer *#06#',
      },
      {
        stepNumber: 2,
        title: 'Lancer le diagnostic gratuit ou un rapport avancé',
        actionInstruction:
          'Dans « Vérifier mon Téléphone », saisissez les 15 chiffres et cliquez sur « Analyser l’IMEI ».',
        explanation:
          'Le contrôle TAC gratuit identifie le modèle exact et filtre les services compatibles. Si vous devez connaître le statut FMI (Find My iPhone), Blacklist GSMA ou l’opérateur exact, des boutons de rapports avancés payants sont proposés juste en dessous.',
        tip: 'Un IMEI valide comporte exactement 15 chiffres et aucune lettre.',
        calloutTargetLabel: 'Champ IMEI + Bouton Analyser',
      },
      {
        stepNumber: 3,
        title: 'Commander directement le service recommandé',
        actionInstruction:
          'Cliquez sur « Commander » sur l’un des services affichés sous le résultat du diagnostic.',
        explanation:
          'Votre IMEI est automatiquement pré-rempli dans la fenêtre de commande : zéro risque de faute de frappe.',
        tip: 'Comparez toujours le modèle détecté avec celui inscrit au dos de votre appareil.',
        calloutTargetLabel: 'Bouton Commander pré-rempli',
      },
    ],
  },
  {
    id: 'client-order',
    audience: 'client',
    category: 'ORDERS',
    categoryLabel: 'Déblocage & Commande',
    level: 'Essentiel',
    duration: '2 min',
    title: 'Commander un déblocage Réseau, FRP ou iCloud & utiliser un Code Promo',
    summary:
      'Choisissez votre service, appliquez un code promo si vous en avez un, réglez en sécurité et profitez de la garantie 100% remboursé.',
    targetTab: 'client_services',
    actionButtonLabel: 'Voir le Catalogue Déblocage',
    visualScene: 'service_order',
    illustrativeImage: 'unlockLicenseImg',
    illustrativeCaption: 'Commande sécurisée par IMEI avec code promo et garantie de remboursement 100%',
    steps: [
      {
        stepNumber: 1,
        title: 'Filtrer le catalogue par marque ou type de blocage',
        actionInstruction:
          'Dans « Commander Déblocage », utilisez la recherche ou les filtres (Réseau SIM, FRP Google, iCloud, Vérifications IMEI).',
        explanation:
          'Chaque carte affiche le délai estimé (ex. Instantané, 1–24h), le taux de succès serveur et le prix exact en XOF ou USD.',
        tip: 'Lisez attentivement la description pour vérifier la compatibilité pays/opérateur avant de payer.',
        calloutTargetLabel: 'Filtres de marque & Recherche',
      },
      {
        stepNumber: 2,
        title: 'Saisir l’IMEI / Numéro de Série et votre Code Promo',
        actionInstruction:
          'Cliquez sur « Commander », vérifiez l’IMEI (voyant vert) puis entrez éventuellement un Code Promo et cliquez sur « Appliquer ».',
        explanation:
          'La remise du code promo est déduite en direct du total à payer avant même de choisir le mode de paiement.',
        tip: 'Relisez vos 15 chiffres IMEI une dernière fois : un chiffre erroné bloquerait le traitement sur le mauvais appareil.',
        calloutTargetLabel: 'Champ IMEI validé + Code Promo',
      },
      {
        stepNumber: 3,
        title: 'Choisir le mode de règlement',
        actionInstruction:
          'Sélectionnez « Solde Portefeuille », « Mobile Money / CB » ou « Crypto Web3 ».',
        explanation:
          'Si votre solde est insuffisant, le bouton « Recharger » apparaît sur place. L’option Crypto affiche dynamiquement le bonus en vigueur.',
        tip: 'Régler via le Solde Portefeuille est immédiat et évite tout délai de redirection bancaire.',
        calloutTargetLabel: 'Grille des 3 modes de paiement',
      },
      {
        stepNumber: 4,
        title: 'Confirmer avec la Garantie 100% Remboursé',
        actionInstruction:
          'Cliquez sur « Confirmer la Commande » en bas de la fenêtre.',
        explanation:
          'Votre demande part vers nos serveurs 24/7. Si jamais le serveur retourne un rejet (Not Found), le montant est recrédité automatiquement à 100% sur votre portefeuille.',
        tip: 'Ne fermez pas la page avant l’affichage du message de confirmation.',
        calloutTargetLabel: 'Bouton Confirmer la Commande',
      },
    ],
  },
  {
    id: 'client-software',
    audience: 'client',
    category: 'ORDERS',
    categoryLabel: 'Licences & CID Microsoft',
    level: 'Rapide',
    duration: '2 min',
    title: 'Acheter une Licence Logicielle, Script PowerShell & Décodeur CID',
    summary:
      'Commandez vos licences Windows, Office, Antivirus ou VPN, exécutez le script 1-clic et décodez un Installation ID Microsoft par téléphone (CID).',
    targetTab: 'client_software_licenses',
    actionButtonLabel: 'Ouvrir Licences & Logiciels',
    visualScene: 'software_licenses',
    illustrativeImage: 'unlockLicenseImg',
    illustrativeCaption: 'Délivrance instantanée depuis le Coffre-Fort numérique et décodeur téléphonique CID',
    steps: [
      {
        stepNumber: 1,
        title: 'Choisir votre logiciel ou système d’exploitation',
        actionInstruction:
          'Ouvrez « Licences & Logiciels », filtrez par catégorie (Windows, Office, Antivirus, Utilitaires/VPN...) et vérifiez la compatibilité.',
        explanation:
          'Vous voyez en direct si la licence est délivrée immédiatement depuis notre Coffre-Fort numérique (clé instantanée) ou activée par API / e-mail.',
        tip: 'Notez le nombre de postes autorisés (1 PC, Multi-appareils...) et la durée (À vie ou 1 an).',
        calloutTargetLabel: 'Catalogue Licences & Coffre-Fort',
      },
      {
        stepNumber: 2,
        title: 'Commander et récupérer clé + Script PowerShell 1-clic',
        actionInstruction:
          'Cliquez sur « Commander », renseignez l’e-mail de réception si demandé puis copiez la clé ou le script PowerShell fourni.',
        explanation:
          'Pour certaines licences Windows/Office, un script d’activation prêt à copier-coller est généré afin d’activer votre système en quelques secondes.',
        tip: 'Conservez la fenêtre de résultat ouverte le temps de copier votre clé, elle reste aussi archivée dans vos commandes.',
        calloutTargetLabel: 'Clé Numérique & Script PowerShell',
      },
      {
        stepNumber: 3,
        title: 'Utiliser le Décodeur Téléphonique Microsoft CID intégré',
        actionInstruction:
          'Si Windows/Office demande une activation téléphonique, cliquez sur « Décodeur CID Microsoft » en haut de la page Licences et collez votre Installation ID (54 ou 63 chiffres).',
        explanation:
          'Le décodeur génère instantanément les 8 blocs du Confirmation ID (CID) officiel à saisir dans l’assistant Windows sans appeler Microsoft.',
        tip: 'Collez uniquement les chiffres des 9 groupes de votre Installation ID (exemple : slui 4).',
        calloutTargetLabel: 'Assistant Décodeur Microsoft CID',
      },
    ],
  },
  {
    id: 'client-orders',
    audience: 'client',
    category: 'ORDERS',
    categoryLabel: 'Suivi & Codes NCK',
    level: 'Essentiel',
    duration: '1 min',
    title: 'Suivre ses commandes, comprendre les statuts & entrer un code NCK',
    summary:
      'Suivez vos déblocages en direct, vérifiez les remboursements automatiques sur rejet et saisissez correctement votre code NCK sur le téléphone.',
    targetTab: 'client_orders',
    actionButtonLabel: 'Voir Mes Déblocages',
    visualScene: 'orders_vault',
    illustrativeImage: 'unlockLicenseImg',
    illustrativeCaption: 'Tableau de suivi en temps réel et utilisation sécurisée du code NCK',
    steps: [
      {
        stepNumber: 1,
        title: 'Consulter la liste Mes Déblocages & Codes',
        actionInstruction:
          'Cliquez sur « Mes Déblocages & Codes » dans le menu latéral.',
        explanation:
          'Chaque commande indique son identifiant unique (#ORD...), le service acheté, votre IMEI/SN et sa date de création.',
        tip: 'Le chiffre vert à côté du menu indique combien de commandes sont encore en cours de traitement.',
        calloutTargetLabel: 'Menu Mes Déblocages & Codes',
      },
      {
        stepNumber: 2,
        title: 'Comprendre chaque statut serveur',
        actionInstruction:
          'Repérez l’état de la ligne : En attente (PENDING), En cours (PROCESSING), Terminé (COMPLETED) ou Rejeté (REJECTED).',
        explanation:
          '« Terminé » signifie que votre code NCK / licence est prêt à être copié. « Rejeté » signifie que le serveur n’a pas trouvé de code : votre portefeuille est alors remboursé à 100% automatiquement.',
        tip: 'Actualisez la page à la fin du délai indiqué sur le service pour voir apparaître le résultat.',
        calloutTargetLabel: 'Badges de Statut Temps Réel',
      },
      {
        stepNumber: 3,
        title: 'Entrer votre code NCK dans le téléphone verrouillé',
        actionInstruction:
          'Copiez le code avec le bouton « Copier », éteignez le téléphone, insérez une carte SIM d’un autre opérateur et rallumez-le.',
        explanation:
          'Lorsque l’écran affiche « PIN de déblocage réseau SIM » ou « Code NCK », saisissez exactement la suite de chiffres copiée et validez.',
        tip: 'Si un code MCK (Defreeze) est également affiché, n’hésitez pas à demander conseil au support avant d’épuiser vos essais.',
        calloutTargetLabel: 'Bouton Copier le code NCK',
      },
    ],
  },
  {
    id: 'client-schematics',
    audience: 'client',
    category: 'TOOLS',
    categoryLabel: 'Schémathèque',
    level: 'Avancé',
    duration: '1 min',
    title: 'Explorer la Schémathèque & Test-Points (1 schéma gratuit par mois)',
    summary:
      'Recherchez le schéma matériel ou point de test de votre smartphone et profitez de votre quota gratuit mensuel offert sur chaque compte.',
    targetTab: 'client_schematics',
    actionButtonLabel: 'Ouvrir la Schémathèque',
    visualScene: 'client_schematics_edl',
    illustrativeImage: 'schematicsEdlImg',
    illustrativeCaption: 'Accès à la schémathèque mondiale avec quota mensuel gratuit inclus',
    steps: [
      {
        stepNumber: 1,
        title: 'Rechercher votre appareil par marque ou référence',
        actionInstruction:
          'Dans « Schémas & TestPoints », filtrez par marque ou tapez la référence exacte (ex. A125F, Redmi Note 11...).',
        explanation:
          'La bibliothèque répertorie les points de test EDL 9008, pinouts ISP, plans PCB et pilotes USB classés par processeur.',
        tip: 'Vérifiez le code modèle exact gravé au dos du téléphone ou dans Paramètres → À propos.',
        calloutTargetLabel: 'Filtres Marque & Référence Modèle',
      },
      {
        stepNumber: 2,
        title: 'Comprendre votre quota mensuel gratuit',
        actionInstruction:
          'Consultez votre compteur mensuel affiché en haut de la bibliothèque avant de cliquer sur « Télécharger ».',
        explanation:
          'Chaque compte Particulier bénéficie de 1 téléchargement gratuit par mois. Au-delà, chaque fichier supplémentaire est facturé au tarif mini indiqué (ex. 150 XOF) sur votre portefeuille.',
        tip: 'Les comptes Technicien PRO disposent eux d’un accès gratuit et illimité.',
        calloutTargetLabel: 'Indicateur Quota Gratuit Mensuel',
      },
      {
        stepNumber: 3,
        title: 'Visualiser la fiche et télécharger le fichier',
        actionInstruction:
          'Cliquez sur « Voir les détails » pour lire les instructions de connexion, puis téléchargez le pack complet.',
        explanation:
          'Les coordonnées des points de contact et remarques de sécurité sont affichées directement dans la fiche.',
        tip: 'En cas de doute technique, cliquez sur « Demander à l’Assistant » dans la fiche.',
        calloutTargetLabel: 'Aperçu Schéma & Téléchargement',
      },
    ],
  },
  {
    id: 'client-support',
    audience: 'client',
    category: 'TOOLS',
    categoryLabel: 'Academy & Conseiller',
    level: 'Utile',
    duration: '2 min',
    title: 'Utiliser TIC Unlock Academy (PDF & Forfaits) et le Conseiller 24/7',
    summary:
      'Consultez des formations PDF dans la liseuse sécurisée ou posez toute question sur le site et votre compte au Conseiller intelligent 24/7.',
    targetTab: 'client_support',
    actionButtonLabel: 'Ouvrir l’Aide 24/7',
    visualScene: 'academy_support',
    illustrativeImage: 'clientHeroImg',
    illustrativeCaption: 'Cours PDF sécurisés TIC Unlock Academy et Conseiller intégré disponible 24h/24',
    steps: [
      {
        stepNumber: 1,
        title: 'Lire les cours PDF dans TIC Unlock Academy',
        actionInstruction:
          'Ouvrez « TIC Unlock Academy » dans le menu latéral, choisissez un tutoriel et cliquez sur « Lire le Cours ».',
        explanation:
          'Les guides gratuits s’ouvrent immédiatement dans la liseuse intégrée sécurisée. Les modules Premium sont débloqués en souscrivant un forfait Academy directement depuis votre Solde.',
        tip: 'Utilisez les filtres par niveau (Débutant, Intermédiaire, Expert) pour progresser à votre rythme.',
        calloutTargetLabel: 'Liseuse PDF & Forfaits Academy',
      },
      {
        stepNumber: 2,
        title: 'Interroger le Conseiller 24/7 (Site & Compte)',
        actionInstruction:
          'Ouvrez « Aide & Support en Ligne », tapez votre question ou cliquez sur une suggestion rapide.',
        explanation:
          'Le chatbot intégré maîtrise 100% du site sans dépendre d’un service externe : prix en direct, délais, procédures, licences, et lorsque vous êtes connecté, votre solde exact et vos codes de commandes personnels.',
        tip: 'Pour consulter vos commandes ou votre solde via le chat, connectez-vous d’abord à votre compte.',
        calloutTargetLabel: 'Zone de saisie Conseiller 24/7',
      },
      {
        stepNumber: 3,
        title: 'Passer à un ingénieur support humain si nécessaire',
        actionInstruction:
          'Si votre situation demande une vérification spéciale, cliquez sur « Passer à un Conseiller » dans l’en-tête du chat.',
        explanation:
          'Votre demande est aussitôt transmise à l’équipe support avec le contexte de votre session.',
        tip: 'Indiquez votre numéro de commande (#ORD...) ou votre IMEI pour accélérer le traitement.',
        calloutTargetLabel: 'Bouton Passer à un Conseiller',
      },
    ],
  },

  // =========================================================================
  // PARCOURS TECHNICIEN & ATELIER PRO (DE A À Z)
  // =========================================================================
  {
    id: 'tech-interface-nav',
    audience: 'technician',
    category: 'ACCOUNT',
    categoryLabel: 'Navigation & App PWA',
    level: 'Essentiel',
    duration: '1 min',
    title: 'Maîtriser l’Interface Globale, Langues, Devises & App Atelier PWA',
    summary:
      'Passez instantanément entre XOF et USD pour vos devis comptoir, changez la langue du poste et installez TIC Unlock sur PC ou tablette.',
    targetTab: 'home',
    actionButtonLabel: 'Aller à l’Accueil Global',
    visualScene: 'interface_home_pwa',
    illustrativeImage: 'techHeroImg',
    illustrativeCaption: 'Poste de travail multidevise XOF/USD et raccourci PWA sur PC ou mobile d’atelier',
    steps: [
      {
        stepNumber: 1,
        title: 'Basculer XOF / USD et Langue pour vos devis clients',
        actionInstruction:
          'Utilisez le bouton « XOF / USD » et le menu langue (FR, EN, ES, PT, AR) dans la barre supérieure.',
        explanation:
          'Convertissez tous les prix catalogues et licences en un clic pour facturer des clients locaux en Franc CFA ou des clients internationaux en Dollar USD.',
        tip: 'Votre taux de change officiel est synchronisé automatiquement depuis la configuration plateforme.',
        calloutTargetLabel: 'Sélecteur Langue & Devise XOF/USD',
      },
      {
        stepNumber: 2,
        title: 'Naviguer entre Menu Latéral et Onglets Rapides PRO',
        actionInstruction:
          'Sur ordinateur, réduisez ou développez le menu latéral gauche avec la flèche ; sur mobile, ouvrez le tiroir via (☰).',
        explanation:
          'La vue « Page d’Accueil » reste accessible à tout moment via le bouton Accueil ou le logo pour vérifier les bannières promos générales.',
        tip: 'Épinglez le raccourci « Espace Atelier Pro » pour vos opérations comptoir quotidiennes.',
        calloutTargetLabel: 'Barre Supérieure & Tiroir Latéral',
      },
      {
        stepNumber: 3,
        title: 'Installer la Web App PWA sur le PC de l’atelier',
        actionInstruction:
          'Cliquez sur « Installer » dans la bannière PWA (ou l’icône d’installation dans Chrome/Edge) pour lancer l’atelier dans sa propre fenêtre.',
        explanation:
          'Vous disposez d’une application dédiée en plein écran pour vos réceptions client, sans la mélanger à vos onglets personnels.',
        tip: 'Compatible Windows, macOS, Android et iOS Safari (« Sur l’écran d’accueil »).',
        calloutTargetLabel: 'Installation Application PWA Atelier',
      },
    ],
  },
  {
    id: 'tech-pro-space',
    audience: 'technician',
    category: 'ACCOUNT',
    categoryLabel: 'Atelier PRO',
    level: 'Essentiel',
    duration: '1 min',
    title: 'Piloter l’Espace Atelier PRO, Barre d’onglets, KPIs & Coupons -15%',
    summary:
      'Optimisez votre rythme au comptoir avec l’ordre prioritaire des onglets, vos 4 KPIs en direct et les coupons atelier réservés aux pros.',
    targetTab: 'tech_overview',
    actionButtonLabel: 'Ouvrir Atelier Pro',
    visualScene: 'tech_overview',
    illustrativeImage: 'techHeroImg',
    illustrativeCaption: 'Tableau de bord Atelier PRO avec onglets prioritaires et remise grossiste -15%',
    steps: [
      {
        stepNumber: 1,
        title: 'Utiliser la barre d’onglets optimisée comptoir',
        actionInstruction:
          'Naviguez en un clic : Atelier Pro → Services & Licences (-15% PRO) → Commandes & Clés NCK → Diagnostiqueur TAC → Portefeuille.',
        explanation:
          'Les onglets de commande et de récupération de codes sont placés directement en tête après Atelier Pro pour enchaîner vos dossiers clients sans détour.',
        tip: 'Vérifiez la présence du badge vert « Remise Grossiste Active (-15%) » confirmant vos tarifs réduits.',
        calloutTargetLabel: 'Barre d’onglets supérieure PRO',
      },
      {
        stepNumber: 2,
        title: 'Contrôler vos 4 compteurs de rendement',
        actionInstruction:
          'Suivez en direct : Solde Atelier PRO, Déblocages Réussis, En File d’Attente et Économie PRO (-15%).',
        explanation:
          'Le bouton « + Recharger » intégré à la carte Solde permet d’alimenter la trésorerie immédiatement avant un gros lot d’appareils.',
        tip: 'Consultez « En File d’Attente » avant de promettre un délai de restitution au client.',
        calloutTargetLabel: 'Cartes KPI Atelier PRO',
      },
      {
        stepNumber: 3,
        title: 'Copier les Offres Pro & Coupons Atelier Actifs',
        actionInstruction:
          'Faites défiler le carrousel « Offres Pro & Coupons Atelier Actifs » et cliquez sur un code pour le copier.',
        explanation:
          'Appliquez les passes spécialisés (Pass Samsung, Ventes Flash...) sur vos commandes pour augmenter votre marge nette par téléphone.',
        tip: 'Contrôlez la date d’expiration en haut à droite de chaque carte coupon.',
        calloutTargetLabel: 'Carrousel Offres & Coupons PRO',
      },
    ],
  },
  {
    id: 'tech-imei',
    audience: 'technician',
    category: 'DIAGNOSTIC',
    categoryLabel: 'Diagnostic TAC / GSX',
    level: 'Atelier',
    duration: '1 min',
    title: 'Diagnostiqueur TAC, GSMA Blacklist & Rapports GSX/FMI avant devis',
    summary:
      'Vérifiez le modèle TAC exact, la propreté GSMA, le statut FMI (iCloud) ou l’opérateur d’origine avant d’annoncer votre tarif au comptoir.',
    targetTab: 'tech_imei',
    actionButtonLabel: 'Ouvrir Diagnostiqueur TAC',
    visualScene: 'tech_tac_gsma',
    illustrativeImage: 'imeiCheckImg',
    illustrativeCaption: 'Contrôle TAC gratuit et rapports GSMA / GSX / iCloud avant prise en charge atelier',
    steps: [
      {
        stepNumber: 1,
        title: 'Saisir l’IMEI à l’entrée de l’appareil en atelier',
        actionInstruction:
          'Ouvrez « Diagnostiqueur TAC » (ou « Diagnostiqueur IMEI »), entrez les 15 chiffres et cliquez sur « Diagnostic TAC ».',
        explanation:
          'Pour un téléphone hors-service ou écran cassé, relevez l’IMEI sur le tiroir SIM, via Fastboot (`fastboot getvar all`) ou lecture USB box.',
        tip: 'Toujours vérifier le TAC évite de confondre une variante US opérateur avec un modèle Global.',
        calloutTargetLabel: 'Barre de saisie IMEI GSMA Live',
      },
      {
        stepNumber: 2,
        title: 'Lancer un rapport avancé GSX, iCloud ou Carrier si besoin',
        actionInstruction:
          'Utilisez les boutons de rapport avancé sous l’analyse gratuite pour vérifier FMI ON/OFF, statut Blacklist ou opérateur d’origine.',
        explanation:
          'Un contrôle préalable à faible coût vous évite de lancer un déblocage coûteux sur un appareil déclaré perdu ou volé.',
        tip: 'Archivez le rapport généré dans votre historique de commandes pour le montrer au client.',
        calloutTargetLabel: 'Fiche Modèle & Rapports Avancés',
      },
      {
        stepNumber: 3,
        title: 'Convertir directement en commande -15% PRO',
        actionInstruction:
          'Cliquez sur « Commander » sur le service compatible affiché sous le résultat.',
        explanation:
          'L’IMEI vérifié est injecté automatiquement dans le formulaire avec votre tarif atelier -15% déjà appliqué.',
        tip: 'Annoncez au client le délai serveur majoré d’une petite marge de sécurité.',
        calloutTargetLabel: 'Bouton Lancer le Service PRO',
      },
    ],
  },
  {
    id: 'tech-services',
    audience: 'technician',
    category: 'ORDERS',
    categoryLabel: 'Services PRO (-15%)',
    level: 'Quotidien',
    duration: '2 min',
    title: 'Commander des Services PRO (-15% Automatique) & Codes Promo',
    summary:
      'Passez vos ordres FRP, Network Unlock, iCloud ou Mi Account au tarif technicien remisé et cumulez vos coupons de campagne.',
    targetTab: 'tech_services',
    actionButtonLabel: 'Ouvrir Services & Licences',
    visualScene: 'tech_services_order',
    illustrativeImage: 'unlockLicenseImg',
    illustrativeCaption: 'Tarification PRO -15% calculée automatiquement sur tout le catalogue serveur',
    steps: [
      {
        stepNumber: 1,
        title: 'Filtrer rapidement le catalogue PRO',
        actionInstruction:
          'Ouvrez « Services & Licences (-15% PRO) » et sélectionnez la catégorie ou la marque recherchée.',
        explanation:
          'Votre remise technicien (-15% ou tarif grossiste défini par l’admin) est appliquée automatiquement sur les montants affichés.',
        tip: 'Repérez les services marqués « Populaire » ou « Instantané » pour les clients pressés au comptoir.',
        calloutTargetLabel: 'Catalogue Services & Licences PRO',
      },
      {
        stepNumber: 2,
        title: 'Saisir IMEI/Username, Code Promo et débiter le Solde PRO',
        actionInstruction:
          'Entrez l’IMEI (ou username si demandé), ajoutez un éventuel Code Promo puis sélectionnez « Solde Portefeuille » et confirmez.',
        explanation:
          'Le paiement par Solde Atelier PRO enclenche la commande serveur 24/7 en une fraction de seconde.',
        tip: 'Pour les opérations nécessitant une prise en main USB/Server, assurez-vous d’avoir le téléphone connecté sur votre poste avant validation.',
        calloutTargetLabel: 'Fenêtre de commande tarif PRO',
      },
      {
        stepNumber: 3,
        title: 'Enchaîner vers Commandes & Clés NCK',
        actionInstruction:
          'Après confirmation, vous êtes redirigé vers « Commandes & Clés NCK » où la nouvelle ligne apparaît en tête.',
        explanation:
          'Vous pouvez lancer immédiatement d’autres appareils en parallèle pendant que les serveurs FOTA traitent la file.',
        tip: 'Écrivez le numéro #ORD sur le sachet ou l’étiquette du téléphone client.',
        calloutTargetLabel: 'Redirection vers Commandes & Clés NCK',
      },
    ],
  },
  {
    id: 'tech-orders',
    audience: 'technician',
    category: 'ORDERS',
    categoryLabel: 'Commandes & Clés NCK',
    level: 'Quotidien',
    duration: '1 min',
    title: 'Gérer les Commandes en série, copier les Clés NCK & Suivi Rejets',
    summary:
      'Suivez tous vos appareils en cours, copiez les codes NCK / MCK en 1 clic et vérifiez le remboursement automatique des rejets serveur.',
    targetTab: 'tech_orders',
    actionButtonLabel: 'Ouvrir Commandes & Clés NCK',
    visualScene: 'tech_orders_nck',
    illustrativeImage: 'unlockLicenseImg',
    illustrativeCaption: 'Centralisation atelier des codes NCK / MCK livrés et remboursements instantanés',
    steps: [
      {
        stepNumber: 1,
        title: 'Retrouver chaque dossier par IMEI ou ID',
        actionInstruction:
          'Ouvrez l’onglet « Commandes & Clés NCK » pour consulter la file complète de vos dossiers atelier.',
        explanation:
          'Chaque ligne précise le service, les 15 chiffres de l’IMEI, le prix PRO débité, le statut et la réponse serveur.',
        tip: 'Triez visuellement vos appareils sur l’établi grâce à la correspondance exacte IMEI.',
        calloutTargetLabel: 'Tableau Commandes & Clés NCK',
      },
      {
        stepNumber: 2,
        title: 'Copier les codes NCK, MCK ou Defreeze en 1 clic',
        actionInstruction:
          'Sur toute commande « Terminée », cliquez sur « Copier » pour récupérer le code réseau ou identifiant généré.',
        explanation:
          'Le code est copié proprement sans espaces afin de le saisir ou l’imprimer sur le ticket de caisse du client.',
        tip: 'Testez toujours le déblocage devant le client avec une carte SIM d’un opérateur différent.',
        calloutTargetLabel: 'Action Copier Clé NCK',
      },
      {
        stepNumber: 3,
        title: 'Gérer les statuts Rejeté / Remboursement',
        actionInstruction:
          'Si une ligne passe en « Rejeté », vérifiez le crédit automatiquement restitué dans votre Solde Atelier PRO.',
        explanation:
          'Aucun fonds n’est perdu en cas d’indisponibilité serveur : vous pouvez aussitôt basculer vers une méthode alternative.',
        tip: 'Pour un code contesté, conservez une courte vidéo montrant l’IMEI (*#06#) et la saisie du code avant de contacter le support.',
        calloutTargetLabel: 'Statut Rejeté / Remboursé',
      },
    ],
  },
  {
    id: 'tech-software',
    audience: 'technician',
    category: 'ORDERS',
    categoryLabel: 'Licences Prix Usine',
    level: 'Atelier',
    duration: '2 min',
    title: 'Licences Prix Usine (UnlockTool, Chimera), PowerShell & Décodeur CID',
    summary:
      'Activez vos logiciels GSM au prix grossiste, déployez les scripts Windows/Office et générez vos Confirmation ID Microsoft hors ligne.',
    targetTab: 'tech_software_licenses',
    actionButtonLabel: 'Ouvrir Licences & Logiciels',
    visualScene: 'tech_software_factory',
    illustrativeImage: 'unlockLicenseImg',
    illustrativeCaption: 'Boutique Licences & Outils GSM Prix Usine + Décodeur Microsoft CID intégré',
    steps: [
      {
        stepNumber: 1,
        title: 'Accéder aux Licences & Logiciels (Badge Prix Usine)',
        actionInstruction:
          'Cliquez sur « Licences & Logiciels » dans le menu latéral pour voir les outils GSM (UnlockTool, Chimera, EFT...) et systèmes PC.',
        explanation:
          'Votre compte Technicien PRO débloque automatiquement le tarif usine calculé sur le coût grossiste sur chaque licence éligible.',
        tip: 'Vérifiez si le produit est en « Coffre-fort instantané » (clé sur-le-champ) ou en « Activation Username API ».',
        calloutTargetLabel: 'Menu Licences & Logiciels (Prix Usine)',
      },
      {
        stepNumber: 2,
        title: 'Renseigner le Username cible ou récupérer clé + script',
        actionInstruction:
          'Pour UnlockTool/Chimera, saisissez exactement votre username de compte logiciel puis validez ; pour Windows/Office, copiez la clé et le script PowerShell.',
        explanation:
          'L’activation par API crédite votre compte outil en quelques minutes. Les clés en coffre s’affichent à l’écran dès le clic.',
        tip: 'Fermez et relancez complètement UnlockTool ou Chimera sur votre PC atelier pour voir la nouvelle durée active.',
        calloutTargetLabel: 'Saisie Username & Clé Coffre-Fort',
      },
      {
        stepNumber: 3,
        title: 'Décodeur Téléphonique Microsoft CID pour vos clients PC',
        actionInstruction:
          'Cliquez sur « Décodeur CID Microsoft » en haut de l’écran Licences, entrez l’Installation ID à 54/63 chiffres et générez le Confirmation ID.',
        explanation:
          'Idéal lorsque vous réinstallez des PC clients sous Windows/Office Retail : vous obtenez les 8 groupes de 6 chiffres en 1 seconde.',
        tip: 'Facturez la prestation d’installation propre + activation OEM en toute autonomie à votre comptoir.',
        calloutTargetLabel: 'Décodeur Téléphonique CID 8 blocs',
      },
    ],
  },
  {
    id: 'tech-wallet',
    audience: 'technician',
    category: 'WALLET',
    categoryLabel: 'Finances & Crypto PRO',
    level: 'Gestion',
    duration: '2 min',
    title: 'Finances Atelier, Crypto USDT (+Bonus), Mobile Money & Vouchers',
    summary:
      'Maximisez vos marges avec les dépôts Crypto Web3 bonifiés, Mobile Money Feexpay, la remise gros volume et le journal comptable.',
    targetTab: 'tech_wallet',
    actionButtonLabel: 'Ouvrir Portefeuille & Factures',
    visualScene: 'tech_wallet_crypto',
    illustrativeImage: 'paymentCryptoImg',
    illustrativeCaption: 'Trésorerie atelier en direct : dépôts Crypto USDT bonifiés, Mobile Money et journal de factures',
    steps: [
      {
        stepNumber: 1,
        title: 'Suivre Solde, Total Déposé et Total Dépensé',
        actionInstruction:
          'Ouvrez « Portefeuille & Factures » pour contrôler chaque entrée, débit commande et remboursement horodaté.',
        explanation:
          'Votre journal de transactions sert de livre comptable clair pour distinguer vos achats serveur de vos encaissements boutique.',
        tip: 'Maintenez un fonds de roulement suffisant pour traiter les urgences clients de nuit ou le week-end.',
        calloutTargetLabel: 'Tableau Solde & Historique Factures',
      },
      {
        stepNumber: 2,
        title: 'Profiter du Bonus Crypto USDT (BEP-20, TRC-20, Polygon)',
        actionInstruction:
          'Cliquez sur « Déposer en Crypto USDT », choisissez votre réseau et envoyez via Trust Wallet / Binance.',
        explanation:
          'Chaque recharge Crypto ajoute automatiquement le pourcentage de bonus actif configuré par la plateforme directement sur votre solde XOF.',
        tip: 'Vérifiez impérativement que le réseau sélectionné (ex. USDT BEP-20) correspond des deux côtés avant d’envoyer.',
        calloutTargetLabel: 'Passerelle Crypto USDT (+Bonus)',
      },
      {
        stepNumber: 3,
        title: 'Utiliser Mobile Money, Remise Volume & Vouchers Grossistes',
        actionInstruction:
          'Réglez par MTN/Moov/Wave/Orange/Carte via Feexpay ou encaissez vos Vouchers dans la zone dédiée.',
        explanation:
          'Les recharges en gros volume dépassant le seuil plateforme déclenchent également les avantages volume définis dans les paramètres.',
        tip: 'Surveillez les offres flash sur « Atelier Pro » pour récupérer des Vouchers cadeaux.',
        calloutTargetLabel: 'Feexpay & Activation Voucher Grossiste',
      },
    ],
  },
  {
    id: 'tech-edl',
    audience: 'technician',
    category: 'TOOLS',
    categoryLabel: 'EDL, Pinouts & Drivers',
    level: 'Avancé',
    duration: '2 min',
    title: 'Schémathèque Illimitée, Test-Points EDL 9008 / ISP & Drivers USB',
    summary:
      'Accédez en illimité gratuit aux schémas PCB, Test-Points Qualcomm EDL 9008, pinouts ISP eMMC/UFS, loaders Firehose et drivers USB.',
    targetTab: 'tech_downloads',
    actionButtonLabel: 'Ouvrir Outils & Schémas EDL',
    visualScene: 'tech_edl_ai',
    illustrativeImage: 'schematicsEdlImg',
    illustrativeCaption: 'Micro-soudure et repérage de Test-Point Qualcomm EDL 9008 / BROM / ISP sans erreur',
    steps: [
      {
        stepNumber: 1,
        title: 'Filtrer par Marque, Catégorie et Processeur',
        actionInstruction:
          'Ouvrez « Outils & Schémas EDL », filtrez par type (EDL_TESTPOINT, PCB_SCHEMATIC, ISP_PINOUT, DRIVERS_DA, FIREHOSE) et processeur.',
        explanation:
          'En tant que Technicien PRO, tous les téléchargements de la schémathèque sont gratuits et illimités sans décompte de quota.',
        tip: 'Cherchez toujours par le code exact gravé sur la carte mère (ex. SM-A125F, 2201117TG).',
        calloutTargetLabel: 'Filtres Schémas EDL, ISP & Chipset',
      },
      {
        stepNumber: 2,
        title: 'Suivre le protocole Test-Point et installer les drivers WHQL',
        actionInstruction:
          'Ouvrez la fiche schéma pour lire la position précise (X/Y) des points TP, débranchez la batterie et reliez le TP à la masse GND avec des pinces ESD.',
        explanation:
          'Dès insertion du câble USB, le Gestionnaire de périphériques doit afficher « Qualcomm HS-USB QDLoader 9008 » ou « MediaTek Preloader ».',
        tip: 'Installez les packs Drivers & DA Loaders fournis dans la bibliothèque pour éviter les erreurs de port COM.',
        calloutTargetLabel: 'Aperçu Test-Point & Téléchargement Driver',
      },
      {
        stepNumber: 3,
        title: 'Télécharger le Loader Firehose (.ELF) adapté',
        actionInstruction:
          'Récupérez le fichier Firehose ou DA Loader compatible directement depuis la fiche technique.',
        explanation:
          'Un loader authentique évite les blocages d’authentification SLA/DA sur Xiaomi, Tecno, Infinix ou Samsung.',
        tip: 'Vérifiez le checksum et la version Android avant tout flash complet.',
        calloutTargetLabel: 'Packs Drivers & Firehose .ELF',
      },
    ],
  },
  {
    id: 'tech-academy-ai',
    audience: 'technician',
    category: 'TOOLS',
    categoryLabel: 'Academy & Conseiller IA',
    level: 'Expert',
    duration: '2 min',
    title: 'TIC Unlock Academy PRO, Conseiller Atelier 24/7 & Support Ingénieur',
    summary:
      'Perfectionnez votre équipe avec les formations PDF avancées et utilisez le Conseiller 24/7 intégré pour diagnostics, prix et commandes.',
    targetTab: 'tech_assistant',
    actionButtonLabel: 'Ouvrir Conseiller Atelier 24/7',
    visualScene: 'tech_academy_ai',
    illustrativeImage: 'techHeroImg',
    illustrativeCaption: 'Formations techniques PDF et Conseiller Atelier intelligent connecté en direct aux données PRO',
    steps: [
      {
        stepNumber: 1,
        title: 'Former votre équipe avec TIC Unlock Academy',
        actionInstruction:
          'Ouvrez « TIC Unlock Academy » dans le menu latéral pour accéder aux modules avancés (EDL, ISP, Micro-soudure, iCloud, FRP).',
        explanation:
          'Les cours gratuits sont ouverts directement et les modules certifiés sont accessibles via un forfait Academy réglé sur votre Solde Atelier PRO.',
        tip: 'La liseuse sécurisée permet de consulter les fiches directement au poste de réparation.',
        calloutTargetLabel: 'Modules TIC Unlock Academy PRO',
      },
      {
        stepNumber: 2,
        title: 'Consulter le Conseiller Atelier 24/7 autonome',
        actionInstruction:
          'Ouvrez « Conseiller Atelier 24/7 » et posez votre question (tarif PRO d’un service, schéma EDL d’un modèle, état d’une commande, solde).',
        explanation:
          'Le moteur intelligent interne interroge directement la base de connaissances atelier, vos commandes personnelles, les schémas et les prix usine en temps réel sans dépendre d’une API externe.',
        tip: 'Indiquez un numéro de commande (#ORD...) ou un nom de processeur pour obtenir une fiche technique ciblée.',
        calloutTargetLabel: 'Conseiller Atelier 24/7 en direct',
      },
      {
        stepNumber: 3,
        title: 'Escalader vers un ingénieur support si nécessaire',
        actionInstruction:
          'Cliquez sur « Passer à un Conseiller » pour transmettre une panne complexe ou un litige fournisseur à un technicien humain.',
        explanation:
          'Si une question technique inédite n’a pas encore de fiche dédiée, elle est automatiquement remontée à l’administrateur pour enrichir la base de connaissances.',
        tip: 'Copiez exactement le log d’erreur de votre outil (UnlockTool/Odin/SP Flash) dans la conversation.',
        calloutTargetLabel: 'Relais Ingénieur Support GSM',
      },
    ],
  },
  {
    id: 'client-license-rental',
    audience: 'client',
    category: 'ORDERS',
    categoryLabel: 'Location · 1. Catalogue & Modes',
    level: 'Débutant',
    duration: '2 min',
    title: 'Location (Partie 1) : Choisir Modes (USB Cloud vs Pool), Durées (10m–7j) & Réserver',
    summary:
      'Découvrez les 2 modes de location, filtrez le catalogue live par durée (10 min à 7 jours), vérifiez la disponibilité et réservez avec code promo et garantie restituable.',
    targetTab: 'rentals',
    actionButtonLabel: 'Ouvrir Location de Licences',
    visualScene: 'rental_client_flow',
    illustrativeImage: 'rentalLicenseImg',
    illustrativeCaption: 'Catalogue live, choix des modes Relais USB Cloud (10m–2h) ou Poste Direct (6h–7j) et réservation',
    steps: [
      {
        stepNumber: 1,
        title: 'Comprendre les 2 modes : Relais USB Cloud vs Poste Direct',
        actionInstruction:
          'Ouvrez « Location de Licences » et repérez la section explicative présentant « Relais USB Cloud (10m–2h) » et « Poste Direct Atelier (6h–7j) ».',
        explanation:
          'Le mode Relais USB Cloud est conçu pour une opération rapide à petit tarif (10 min, 20 min, 30 min, 1h, 2h) avec disponibilité quasi immédiate. Le mode Poste Direct vous réserve un créneau prolongé (6h, 12h, 24h ou 7 jours) pour plusieurs appareils.',
        tip: 'Pour un seul déblocage FRP Samsung, Xiaomi ou Infinix déjà prêt à brancher, 10 à 30 minutes suffisent largement.',
        calloutTargetLabel: 'Modes Relais USB Cloud & Poste Direct',
      },
      {
        stepNumber: 2,
        title: 'Filtrer le catalogue live et lire la disponibilité en direct',
        actionInstruction:
          'Utilisez les filtres (« Toutes durées », « Flash 10m – 2h », « Atelier 6h – 7j » et catégories), choisissez votre outil puis cliquez sur la durée voulue.',
        explanation:
          'Chaque fiche affiche en vert le nombre de postes libres immédiatement, ou l’heure estimée de prochaine disponibilité lorsqu’un poste est momentanément occupé.',
        tip: 'Les opérations supportées et les tarifs exacts s’actualisent aussitôt en XOF ou USD selon votre choix en haut du site.',
        calloutTargetLabel: 'Filtres Durées & Grille de Tarifs Live',
      },
      {
        stepNumber: 3,
        title: 'Réserver avec Code Promo et garantie temporaire restituable',
        actionInstruction:
          'Cliquez sur « Louer ce créneau », saisissez un code promo si vous en avez un, vérifiez le montant total (location + garantie restituable éventuelle) et confirmez.',
        explanation:
          'Le montant de la location et l’éventuelle garantie temporaire sont prélevés sur votre portefeuille. Cette garantie vous est restituée à 100 % sur votre solde à la fin normale de votre location.',
        tip: 'Si votre solde est insuffisant, le bouton « Recharger » vous permet de créditer votre portefeuille sans quitter la page.',
        calloutTargetLabel: 'Confirmation de Réservation & Caution',
      },
    ],
  },
  {
    id: 'client-rental-preflight',
    audience: 'client',
    category: 'ORDERS',
    categoryLabel: 'Location · 2. Pre-Flight & Lanceur',
    level: 'Essentiel',
    duration: '2 min',
    title: 'Location (Partie 2) : Check-list Pre-Flight, Chrono au 1er clic & Lanceur 1-Clic',
    summary:
      'Préparez votre téléphone et vos pilotes USB pendant que le chronomètre reste en pause, validez la check-list Pre-Flight, démarrez au clic et ouvrez le lanceur.',
    targetTab: 'rentals',
    actionButtonLabel: 'Accéder au Cockpit Pre-Flight',
    visualScene: 'rental_preflight_flow',
    illustrativeImage: 'rentalLicenseImg',
    illustrativeCaption: 'Préparation sans stress avant le démarrage du compte à rebours et accès en 1 clic',
    steps: [
      {
        stepNumber: 1,
        title: 'Installer le logiciel & préparer l’appareil (Statut EN PAUSE)',
        actionInstruction:
          'Dans le « Cockpit de vos Sessions » en haut de la page Location, cliquez sur « Télécharger le logiciel » puis installez vos pilotes USB.',
        explanation:
          'Juste après votre réservation, la session reste en statut « EN PAUSE » : aucune minute n’est décomptée tant que vous installez le programme et préparez votre câble USB.',
        tip: 'Branchez d’abord votre téléphone et vérifiez qu’il est bien reconnu par Windows avant de démarrer le chronomètre.',
        calloutTargetLabel: 'Statut EN PAUSE & Téléchargement Logiciel',
      },
      {
        stepNumber: 2,
        title: 'Cocher la Check-list Pre-Flight et démarrer le chrono au 1er clic',
        actionInstruction:
          'Vérifiez les points affichés dans la Check-list Pre-Flight, cochez la case de confirmation puis cliquez sur « Démarrer ma session ».',
        explanation:
          'Votre compte à rebours officiel démarre uniquement à l’instant où vous cliquez sur « Démarrer ma session ». Votre session reste liée à l’ordinateur utilisé pour le lancement.',
        tip: 'Utilisez toujours un seul et même PC du début jusqu’à la fin de votre session de location.',
        calloutTargetLabel: 'Check-list Pre-Flight & Bouton Démarrer',
      },
      {
        stepNumber: 3,
        title: 'Choisir votre mode d’accès : Option B (Simple) ou Option A (Script)',
        actionInstruction:
          'Cliquez sur « Ouvrir Lanceur / Accès » ou consultez votre page « Mes Commandes > Locations » : choisissez entre Option B (Identifiant + Mot de passe direct) et Option A (Script PowerShell).',
        explanation:
          'L’Option B (Recommandée) vous fournit directement le nom d’utilisateur et le mot de passe officiels à coller dans la fenêtre du logiciel sur votre PC, sans aucune ligne de commande. L’Option A fournit un script PowerShell 1-clic pour les utilisateurs avancés. Vous pouvez basculer entre les deux options à tout moment.',
        tip: 'Toutes vos locations (en cours, prêtes ou terminées) sont également consultables dans l’onglet « Commandes » avec identifiants et boutons de copie.',
        calloutTargetLabel: 'Option B (Identifiants) & Option A (Script)',
      },
    ],
  },
  {
    id: 'client-rental-cockpit',
    audience: 'client',
    category: 'ORDERS',
    categoryLabel: 'Location · 3. Prolongation & Bonus',
    level: 'Essentiel',
    duration: '1 min',
    title: 'Location (Partie 3) : Prolonger en direct, Check-Out Anticipé (+Bonus) & Historique',
    summary:
      'Ajoutez +10m ou +30m en un clic sans interruption, libérez le poste plus tôt pour gagner du Cashback VIP et consultez l’historique complet de vos locations.',
    targetTab: 'rentals',
    actionButtonLabel: 'Voir le Cockpit & Historique',
    visualScene: 'rental_cockpit_flow',
    illustrativeImage: 'rentalLicenseImg',
    illustrativeCaption: 'Chronomètre live, prolongations instantanées, libération anticipée bonifiée et historique',
    steps: [
      {
        stepNumber: 1,
        title: 'Surveiller le chronomètre live et la barre de progression',
        actionInstruction:
          'Suivez le compte à rebours (HH:MM:SS) et la barre d’avancement directement en haut de la page « Location de Licences ».',
        explanation:
          'La jauge reste verte tant qu’il vous reste du temps confortable, puis passe en alerte visuelle à l’approche des dernières minutes.',
        tip: 'Dès que votre appareil redémarre et confirme le déblocage, vous pouvez clôturer la session pour économiser.',
        calloutTargetLabel: 'Compteur Temps Restant & Jauge Live',
      },
      {
        stepNumber: 2,
        title: 'Prolonger en direct (+10m ou +30m) sans aucune coupure',
        actionInstruction:
          'Si l’opération prend plus de temps que prévu, cliquez simplement sur « + 10m » ou « + 30m » dans votre carte de session active.',
        explanation:
          'Le supplément est réglé depuis votre portefeuille et les minutes s’ajoutent immédiatement au compteur en cours, sans avoir besoin de réserver un nouveau poste.',
        tip: 'Prévoyez toujours un peu de marge sur votre solde si vous flasher de gros firmwares.',
        calloutTargetLabel: 'Boutons Prolongation +10m / +30m',
      },
      {
        stepNumber: 3,
        title: 'Check-Out Anticipé (+Bonus Cashback) & Tableau Historique',
        actionInstruction:
          'Dès que vous avez terminé avant la fin du chrono, cliquez sur « Check-Out Anticipé (+Bonus) », puis consultez le tableau « Historique de vos Locations » en bas de page.',
        explanation:
          'Le Check-Out Anticipé libère le poste aussitôt, vous reverse immédiatement la garantie temporaire sur votre solde et crédite un bonus de fidélité dans votre cagnotte Cashback VIP. L’historique conserve chaque montant, caution et bonus gagné.',
        tip: 'Vous pouvez ensuite convertir votre cagnotte Cashback VIP en solde réel depuis l’onglet Fidélité & Parrainages.',
        calloutTargetLabel: 'Bouton Check-Out Anticipé & Historique',
      },
    ],
  },
  {
    id: 'tech-license-rental',
    audience: 'technician',
    category: 'ORDERS',
    categoryLabel: 'Location PRO · 1. Catalogue',
    level: 'Atelier PRO',
    duration: '2 min',
    title: 'Location PRO (Partie 1) : Tarifs Atelier, Modes (USB Cloud / Pool) & Réservation',
    summary:
      'Rentabilisez chaque intervention comptoir sans immobiliser de trésorerie annuelle : tarifs réduits Technicien PRO dès 10 minutes, disponibilité en direct et codes promo.',
    targetTab: 'tech_rentals',
    actionButtonLabel: 'Ouvrir Pool Location PRO',
    visualScene: 'rental_tech_flow',
    illustrativeImage: 'rentalLicenseImg',
    illustrativeCaption: 'Catalogue Location PRO avec remise atelier automatique et durées flexibles 10m–7j',
    steps: [
      {
        stepNumber: 1,
        title: 'Choisir entre Relais USB Cloud (10m–2h) et Poste Direct (6h–7j)',
        actionInstruction:
          'Ouvrez « Location de Licences » depuis votre espace Technicien PRO et comparez les offres Flash USB Cloud et Poste Direct Atelier.',
        explanation:
          'Utilisez les micro-sessions 10m, 20m, 30m, 1h ou 2h pour un client ponctuel (FRP, Xiaomi, Pandora) et les formules 6h à 7 jours lorsque vous traitez plusieurs téléphones dans la journée.',
        tip: 'Idéal pour rentabiliser un outil que vous n’avez pas encore acheté à l’année dès le premier client.',
        calloutTargetLabel: 'Modes USB Cloud & Poste Direct PRO',
      },
      {
        stepNumber: 2,
        title: 'Profiter de la grille Tarifaire PRO et lire les postes libres',
        actionInstruction:
          'Filtrez par catégorie ou durée (« Flash 10m – 2h », « Atelier 6h – 7j »), vérifiez les postes disponibles et sélectionnez votre créneau.',
        explanation:
          'Vos tarifs réduits Technicien PRO s’affichent automatiquement sur chaque durée. Si tous les postes sont pris, l’heure estimée de libération s’affiche en temps réel.',
        tip: 'Affichez le catalogue en XOF ou USD selon la devise de facturation de votre comptoir.',
        calloutTargetLabel: 'Grille Tarifaire PRO & Disponibilité Live',
      },
      {
        stepNumber: 3,
        title: 'Réserver le créneau avec Code Promo & Garantie restituable',
        actionInstruction:
          'Cliquez sur « Louer ce créneau », appliquez un coupon compatible si disponible, vérifiez le récapitulatif et confirmez depuis votre Solde Atelier PRO.',
        explanation:
          'La réservation bloque immédiatement votre créneau tout en gardant le chronomètre en pause le temps de préparer votre poste.',
        tip: 'La garantie temporaire éventuellement affichée vous est restituée intégralement en fin de session normale.',
        calloutTargetLabel: 'Confirmation Réservation Atelier PRO',
      },
    ],
  },
  {
    id: 'tech-rental-preflight',
    audience: 'technician',
    category: 'ORDERS',
    categoryLabel: 'Location PRO · 2. Pre-Flight & Lanceur',
    level: 'Atelier PRO',
    duration: '2 min',
    title: 'Location PRO (Partie 2) : Drivers d’Établi, Check-list Pre-Flight & Auto-Launcher',
    summary:
      'Optimisez chaque minute louée au comptoir : préparez le téléphone client pendant que la session est EN PAUSE, validez la check-list et ouvrez le lanceur 1-clic.',
    targetTab: 'tech_rentals',
    actionButtonLabel: 'Ouvrir Cockpit Pre-Flight PRO',
    visualScene: 'rental_preflight_flow',
    illustrativeImage: 'rentalLicenseImg',
    illustrativeCaption: 'Mise en place des drivers atelier avant démarrage du chronomètre et lanceur rapide',
    steps: [
      {
        stepNumber: 1,
        title: 'Préparer le téléphone client avant le chrono (Statut EN PAUSE)',
        actionInstruction:
          'Téléchargez le logiciel si nécessaire depuis la carte de session EN PAUSE et connectez le smartphone du client en mode EDL 9008, BROM, Download ou MTP.',
        explanation:
          'Votre temps loué ne commence pas encore à s’écouler : vous ne consommez aucune seconde pendant la recherche de Test-Point ou l’installation des drivers USB.',
        tip: 'Appuyez-vous sur la Schémathèque EDL PRO si vous avez besoin d’un point TP sur carte mère avant de lancer le chrono.',
        calloutTargetLabel: 'Session EN PAUSE & Préparation Drivers',
      },
      {
        stepNumber: 2,
        title: 'Valider la Check-list Pre-Flight et démarrer au 1er clic',
        actionInstruction:
          'Cochez la confirmation Pre-Flight lorsque le port COM / ADB / MTP est stable dans le Gestionnaire de périphériques Windows, puis cliquez sur « Démarrer ma session ».',
        explanation:
          'Le compte à rebours démarre au clic sur votre poste de travail atelier. Utilisez exclusivement ce même PC pendant toute la durée de la session.',
        tip: 'Pour les micro-sessions 10 min, préparez toujours le téléphone et le câble avant de cliquer sur Démarrer.',
        calloutTargetLabel: 'Validation Pre-Flight & Démarrage Chrono',
      },
      {
        stepNumber: 3,
        title: 'Accès Comptoir : Option B (Identifiants Directs) ou Option A (Script)',
        actionInstruction:
          'Ouvrez « Accès / Lanceur » ou votre onglet « Commandes & Clés NCK » : sélectionnez Option B pour copier-coller identifiant et mot de passe, ou Option A pour le script PowerShell automatisé.',
        explanation:
          'L’Option B vous donne le compte officiel (username + password) prêt à saisir dans l’outil d’atelier, idéal pour enchaîner les déblocages rapidement. L’Option A configure le relais USB via PowerShell. Vos accès restent disponibles pendant toute la durée louée.',
        tip: 'Retrouvez toutes vos sessions actives ou passées dans l’onglet Commandes PRO avec l’historique des accès utilisés.',
        calloutTargetLabel: 'Option B & Option A Lanceur PRO',
      },
    ],
  },
  {
    id: 'tech-rental-cockpit',
    audience: 'technician',
    category: 'ORDERS',
    categoryLabel: 'Location PRO · 3. Prolongation & Cashback',
    level: 'Atelier PRO',
    duration: '1 min',
    title: 'Location PRO (Partie 3) : Prolongation Express, Check-Out Cashback & Historique',
    summary:
      'Enchaînez plusieurs appareils avec +10m/+30m en direct, empochez votre bonus Cashback VIP sur Check-Out Anticipé et suivez vos coûts dans l’Historique.',
    targetTab: 'tech_rentals',
    actionButtonLabel: 'Gérer Cockpit & Historique PRO',
    visualScene: 'rental_cockpit_flow',
    illustrativeImage: 'rentalLicenseImg',
    illustrativeCaption: 'Prolongation sans coupure pour les appareils en série et bonus de libération anticipée',
    steps: [
      {
        stepNumber: 1,
        title: 'Prolonger en 1 clic (+10m ou +30m) pour un second appareil',
        actionInstruction:
          'Si un autre client se présente au comptoir ou si un flash dure plus longtemps, cliquez sur « + 10m » ou « + 30m » sur la session active.',
        explanation:
          'La durée s’allonge instantanément sans déconnexion ni redémarrage d’outil, en conservant vos tarifs Technicien PRO.',
        tip: 'Gardez une petite réserve de trésorerie sur votre Solde Atelier PRO pour activer les prolongations en un clic.',
        calloutTargetLabel: 'Prolongation Express +10m / +30m',
      },
      {
        stepNumber: 2,
        title: 'Exécuter le Check-Out Anticipé (+Bonus Cashback VIP)',
        actionInstruction:
          'Dès le dernier appareil terminé, cliquez sur « Check-Out Anticipé (+Bonus) » dans votre Cockpit.',
        explanation:
          'Le poste est libéré immédiatement, votre garantie temporaire est recréditée sur le Solde Atelier PRO et le bonus est ajouté à votre cagnotte Cashback VIP.',
        tip: 'Sur une série de micro-locations, les bonus Check-Out cumulés réduisent sensiblement vos coûts d’outillage mensuels.',
        calloutTargetLabel: 'Check-Out Anticipé & Crédit Cashback',
      },
      {
        stepNumber: 3,
        title: 'Suivre coûts, cautions et bonus dans l’Historique des Locations',
        actionInstruction:
          'Faites défiler vers le bas de la page Location pour consulter le tableau « Historique de vos Locations ».',
        explanation:
          'Chaque ligne détaille l’outil loué, la durée, le montant payé, le statut de restitution de la garantie et le bonus Cashback généré.',
        tip: 'Combinez l’Historique des Locations et le journal Portefeuille & Factures pour votre bilan comptable atelier.',
        calloutTargetLabel: 'Tableau Historique & Cautions Restituées',
      },
    ],
  },
];


