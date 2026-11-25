import {
  AcademyPlan,
  AcademySubscription,
  AcademyTutorial,
  AdminReplyAnalysis,
  ChatExpressionRule,
  GsmSchematic,
  KnowledgeArticle,
  Order,
  PlatformSettings,
  ProactiveGuidance,
  PromoCode,
  RentalAvailabilitySummary,
  RentalSession,
  RentalSoftwareOffer,
  ServiceItem,
  SoftwareProduct,
  Transaction,
  UserBehaviorSession,
  UserProfile,
} from '../src/types.ts';

export interface ChatbotEngineContext {
  userMessage: string;
  language: string;
  currentPage?: string;
  lastAction?: string;
  sessionDurationMinutes?: number;
  authenticatedUser: UserProfile | null;
  behaviorProfile?: UserBehaviorSession | null;
  platformUsers: UserProfile[];
  platformSettings: PlatformSettings;
  servicesList: ServiceItem[];
  platformSoftwareProducts: SoftwareProduct[];
  schematicsDatabase: GsmSchematic[];
  platformPromoCodes: PromoCode[];
  platformAcademyPlans: AcademyPlan[];
  platformAcademyTutorials: AcademyTutorial[];
  platformAcademySubscriptions: AcademySubscription[];
  knowledgeBase: KnowledgeArticle[];
  chatExpressions?: ChatExpressionRule[];
  rentalSoftwareCatalog?: RentalSoftwareOffer[];
  rentalAvailabilityMap?: Record<string, RentalAvailabilitySummary>;
  userRentalSessions?: RentalSession[];
  orders: Order[];
  transactions: Transaction[];
  pendingAdminReviews: Array<{
    id: string;
    userQuestion: string;
    timestamp: string;
    answered: boolean;
    adminAnswer?: string;
  }>;
}

export interface ChatbotEngineResult {
  reply: string;
  requires_human_review: boolean;
  requires_auth: boolean;
  hostility_detected?: boolean;
  is_unknown_question?: boolean;
  suggested_chips: string[];
  rag_used: string[];
  is_cached: boolean;
  tokens_saved: number;
  matched_article?: KnowledgeArticle;
}

const STOP_WORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'l', 'et', 'ou', 'a', 'au', 'aux',
  'en', 'dans', 'sur', 'sous', 'par', 'pour', 'avec', 'sans', 'ce', 'cet', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'votre', 'leur', 'leurs',
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'qui', 'que', 'quoi', 'dont',
  'est', 'sont', 'etre', 'avoir', 'ai', 'as', 'avez', 'ont', 'fait', 'faire', 'fais', 'faites',
  'comment', 'pourquoi', 'quand', 'combien', 'quel', 'quelle', 'quels', 'quelles', 'estce',
  'the', 'is', 'are', 'how', 'what', 'can', 'my', 'your', 'to', 'for', 'of', 'in', 'on', 'with',
  'svp', 'stp', 'merci', 'bonjour', 'bonsoir', 'salut', 'hello', 'hi', 'please', 'moi', 'me',
]);

const SYNONYM_MAP: Record<string, string[]> = {
  recharge: ['recharger', 'depot', 'deposer', 'alimenter', 'crediter', 'topup', 'deposit', 'payer', 'paiement'],
  momo: ['mobile money', 'mtn', 'moov', 'orange', 'wave', 'celtiis', 'togocom', 'feexpay'],
  crypto: ['usdt', 'trust wallet', 'bep20', 'trc20', 'polygon', 'web3', 'binance', 'bitcoin'],
  solde: ['balance', 'portefeuille', 'wallet', 'argent', 'credit', 'fonds', 'treasury'],
  commande: ['commandes', 'order', 'orders', 'suivi', 'statut', 'status', 'dossier', 'ord'],
  deblocage: ['debloquer', 'unlock', 'nck', 'mck', 'defreeze', 'reseau', 'simlock', 'network'],
  licence: ['licences', 'license', 'logiciel', 'logiciels', 'unlocktool', 'chimera', 'windows', 'office', 'cle', 'cles', 'coffre'],
  schema: ['schemas', 'schematheque', 'edl', 'testpoint', 'testpoints', 'pinout', 'isp', 'boardview', 'pcb', 'driver', 'drivers', 'firehose'],
  remboursement: ['rembourse', 'rembourser', 'garantie', 'rejet', 'rejete', 'not found', 'refund'],
  technicien: ['atelier', 'grossiste', 'partenaire', 'reparateur'],
  academy: ['formation', 'formations', 'cours', 'pdf', 'tutoriel', 'tutoriels', 'guide', 'guides'],
  langue: ['langues', 'francais', 'anglais', 'espagnol', 'portugais', 'arabe', 'devise', 'xof', 'usd', 'dollar', 'cfa', 'pwa', 'installer', 'application'],
  cid: ['installation id', 'confirmation id', 'microsoft', 'telephonique', 'decodeur', 'slui'],
  promo: ['code promo', 'coupon', 'coupons', 'voucher', 'vouchers', 'bon cadeau', 'reduction'],
  imei: ['tac', 'gsma', 'gsx', 'icloud', 'fmi', 'blacklist', '06'],
  location: [
    'louer', 'location', 'rent', 'rental', 'session', 'chrono', '10 min', '10mn', '20 min', '20mn',
    '30 min', '30mn', '1h', '2h', '6h', '24h', 'tsm', 'pandora', 'borneo', 'griffin', 'cheetah',
    'prolonger', 'extend', 'checkout', 'check out', 'liberer tot', 'usb cloud', 'caution',
  ],
};

export function normalizeSemanticText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/\ba\+/g, 'a plus')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff\s_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeSemantic(text: string): string[] {
  const norm = normalizeSemanticText(text);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function expandTokens(tokens: string[]): Set<string> {
  const expanded = new Set<string>(tokens);
  for (const tok of tokens) {
    for (const [canonical, variants] of Object.entries(SYNONYM_MAP)) {
      if (
        tok === canonical ||
        variants.some((v) => v === tok || v.split(' ').some((part) => part === tok))
      ) {
        expanded.add(canonical);
        variants.forEach((v) => {
          v.split(' ').forEach((part) => {
            if (part.length >= 2) expanded.add(part);
          });
        });
      }
    }
  }
  return expanded;
}

function formatXofUsd(amountXof: number, rate: number): string {
  const safeRate = rate > 0 ? rate : 615;
  const usd = (amountXof / safeRate).toFixed(2);
  return `${Math.round(amountXof).toLocaleString('fr-FR')} XOF (~$${usd} USD)`;
}

function translateStatic(
  lang: string,
  texts: { fr: string; en: string; es?: string; pt?: string; ar?: string }
): string {
  if (lang === 'en') return texts.en;
  if (lang === 'es') return texts.es || texts.en;
  if (lang === 'pt') return texts.pt || texts.en;
  if (lang === 'ar') return texts.ar || texts.en;
  return texts.fr;
}

function getOrderStatusLabel(status: string, lang: string): string {
  if (lang === 'en') {
    switch (status) {
      case 'COMPLETED': return 'Completed';
      case 'PROCESSING': return 'Processing';
      case 'PENDING': return 'Pending';
      case 'REJECTED': return 'Rejected (Auto-Refunded)';
      default: return status;
    }
  }
  switch (status) {
    case 'COMPLETED': return 'Terminée (Livrée)';
    case 'PROCESSING': return 'En cours de traitement';
    case 'PENDING': return 'En attente';
    case 'REJECTED': return 'Rejetée (Remboursée automatiquement)';
    default: return status;
  }
}

const HOSTILITY_TERMS = new Set([
  'con', 'connard', 'connasse', 'salope', 'pute', 'putain', 'merde', 'fdp', 'batard', 'encule',
  'enculer', 'nique', 'ta gueule', 'tg', 'ferme ta gueule', 'idiot', 'idiote', 'debile', 'cretin',
  'imbecile', 'abruti', 'nul', 'nuls', 'incompetent', 'incompetents', 'arnaque', 'arnaqueur',
  'arnaqueurs', 'voleur', 'voleurs', 'escroc', 'escrocs', 'escroquerie', 'pourri', 'pourrie',
  'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'bastard', 'stupid', 'trash', 'scam', 'scammer',
  'fraud', 'useless', 'dumb', 'moron', 'estafa', 'estafadores', 'basura', 'idiota', 'mierda',
  'lixo', 'golpe', 'حمار', 'نصاب', 'غبي', 'زبالة', 'تافه',
]);

function detectHostilityOrInsult(normQuery: string): boolean {
  if (!normQuery) return false;
  const padded = ` ${normQuery} `;
  for (const term of HOSTILITY_TERMS) {
    if (term.includes(' ')) {
      if (padded.includes(` ${term} `)) return true;
    } else if (padded.includes(` ${term} `)) {
      return true;
    }
  }
  return false;
}

function buildPoliteDeescalationPreamble(lang: string, name: string): string {
  return translateStatic(lang, {
    fr: `Je comprends parfaitement votre mécontentement **${name}**, et je vous présente nos sincères excuses si quelque chose vous a contrarié. Chez **NextGenUnlockGSM**, nous traitons chaque demande avec le plus grand respect et une transparence totale.`,
    en: `I completely understand your frustration **${name}**, and I sincerely apologize for any inconvenience caused. At **NextGenUnlockGSM**, every client is treated with utmost respect and full transparency.`,
    es: `Entiendo perfectamente su malestar **${name}** y le pido disculpas sinceras. En **NextGenUnlockGSM** le atendemos siempre con total respeto y transparencia.`,
    pt: `Compreendo perfeitamente a sua insatisfação **${name}** e peço desculpa sinceras. Na **NextGenUnlockGSM** tratamos todos os clientes com máximo respeito e transparência.`,
    ar: `أتفهم تماماً انزعاجك **${name}**، وأعتذر بصدق عن أي إزعاج. في **NextGenUnlockGSM** نعامل كل عميل بأقصى درجات الاحترام والشفافية.`,
  });
}

function buildBehavioralContextAdvice(
  behavior: UserBehaviorSession | null | undefined,
  techDiscount: number,
  cryptoBonus: number,
  isTech: boolean,
  dropoffCoupon?: string | null
): string {
  if (!behavior) return '';
  const hints: string[] = [];
  if (behavior.abandonedIntent?.type === 'RECHARGE') {
    hints.push(
      `Vous venez d'explorer le rechargement (${behavior.abandonedIntent.label}) : les dépôts **Mobile Money / Cartes (Feexpay)** et **Crypto USDT**${cryptoBonus > 0 ? ` (+${cryptoBonus}% offerts)` : ''} créditent votre solde en quelques secondes.`
    );
  } else if (behavior.abandonedIntent?.type === 'ORDER') {
    const couponHint = dropoffCoupon ? ` Profitez du code privilège **\`${dropoffCoupon}\`** avant validation pour réduire votre facture.` : '';
    hints.push(
      `Vous consultiez **${behavior.abandonedIntent.label}** : je peux vérifier la compatibilité de votre appareil avant validation.${couponHint}`
    );
  } else if (behavior.lastCheckedImei?.model) {
    hints.push(
      `Suite à votre dernier diagnostic **${behavior.lastCheckedImei.brand || ''} ${behavior.lastCheckedImei.model}**, je peux vous orienter vers l'opération exacte adaptée (Déblocage réseau, FRP ou iCloud).`
    );
  } else if (behavior.lastViewedService?.name) {
    hints.push(
      `Je vois que vous regardiez **${behavior.lastViewedService.name}** (${behavior.lastViewedService.priceXOF.toLocaleString('fr-FR')} XOF${isTech ? ` · Remise PRO -${techDiscount}% applicable` : ''}).`
    );
  }
  return hints.length > 0 ? `\n\n🧭 **Orientation en direct selon votre parcours (${behavior.currentPageLabel || behavior.currentPage}) :**\n- ${hints.join('\n- ')}` : '';
}

const POLITE_FILLER_TOKENS = new Set([
  'svp', 'stp', 'please', 'pls', 'plz', 'equipe', 'team', 'admin', 'administrateur',
  'chef', 'boss', 'frere', 'mon', 'ma', 'mes', 'ami', 'amis', 'cher', 'chere',
  'monsieur', 'madame', 'mme', 'mr', 'tout', 'tous', 'monde', 'beaucoup', 'bcp',
  'infiniment', 'tres', 'bien', 'encore', 'vite', 'la', 'le', 'les', 'des', 'du',
  'de', 'a', 'au', 'aux', 'et', 'pour', 'avec', 'toi', 'vous', 'te', 'je', 'tu',
  'nous', 'ils', 'c', 'est', 'cest', 'un', 'une', 'ce', 'ca', 'oui', 'non',
]);

function escapeRegexForChat(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function interpolateExpressionTemplate(
  template: string,
  vars: {
    userName: string;
    platformName: string;
    cryptoBonus: number;
    techDiscount: number;
    supportPhone: string;
  }
): string {
  return (template || '')
    .replace(/\{userName\}/g, vars.userName)
    .replace(/\{platformName\}/g, vars.platformName)
    .replace(/\{cryptoBonus\}/g, String(vars.cryptoBonus))
    .replace(/\{techDiscount\}/g, String(vars.techDiscount))
    .replace(/\{supportPhone\}/g, vars.supportPhone);
}

interface MatchedExpressionResult {
  rule: ChatExpressionRule;
  matchedPhrase: string;
  isExactOrPure: boolean;
  score: number;
  remainingTokenCount: number;
}

function matchDynamicChatExpression(
  normQuery: string,
  rules: ChatExpressionRule[]
): MatchedExpressionResult | null {
  if (!normQuery || !Array.isArray(rules) || rules.length === 0) return null;

  const activeRules = rules
    .filter((r) => r.is_active !== false && Array.isArray(r.expressions) && r.expressions.length > 0)
    .sort((a, b) => (b.priority || 50) - (a.priority || 50));

  const paddedQuery = ` ${normQuery} `;
  let bestMatch: MatchedExpressionResult | null = null;

  for (const rule of activeRules) {
    const sortedExprs = [...rule.expressions]
      .map((e) => normalizeSemanticText(e))
      .filter((e) => e.length >= 1)
      .sort((a, b) => b.length - a.length);

    for (const normExpr of sortedExprs) {
      let matched = false;
      let score = rule.priority || 50;

      if (normQuery === normExpr) {
        matched = true;
        score += 100;
      } else {
        const rx = new RegExp(`(?:^|\\s)${escapeRegexForChat(normExpr)}(?:\\s|$)`);
        if (rx.test(paddedQuery)) {
          matched = true;
          score += normExpr.split(' ').length * 10;
        }
      }

      if (!matched) continue;

      // Compute remaining meaningful tokens outside the matched expression + common fillers
      const exprTokens = new Set(normExpr.split(' ').filter(Boolean));
      const allQueryParts = normQuery.split(' ').filter(Boolean);
      const remainingParts = allQueryParts.filter(
        (tok) => !exprTokens.has(tok) && !POLITE_FILLER_TOKENS.has(tok)
      );

      const isExactOrPure = remainingParts.length === 0 || (rule.category === 'CUSTOM' && remainingParts.length <= 1);
      const candidate: MatchedExpressionResult = {
        rule,
        matchedPhrase: normExpr,
        isExactOrPure,
        score: score + (isExactOrPure ? 40 : 0),
        remainingTokenCount: remainingParts.length,
      };

      if (!bestMatch || candidate.score > bestMatch.score) {
        bestMatch = candidate;
      }
      break;
    }
  }

  return bestMatch;
}

export function runAutonomousChatbot(ctx: ChatbotEngineContext): ChatbotEngineResult {
  const {
    userMessage,
    language = 'fr',
    authenticatedUser,
    behaviorProfile,
    platformUsers,
    platformSettings,
    servicesList,
    platformSoftwareProducts,
    schematicsDatabase,
    platformPromoCodes,
    platformAcademyPlans,
    platformAcademyTutorials,
    platformAcademySubscriptions,
    knowledgeBase,
    chatExpressions = [],
    orders,
    transactions,
    pendingAdminReviews,
  } = ctx;

  const lang = ['fr', 'en', 'es', 'pt', 'ar'].includes(language) ? language : 'fr';
  const rate = platformSettings.exchangeRateUsdToXof || 615;
  const techDiscount = platformSettings.technicianDiscountPercent || 15;
  const cryptoBonus = typeof platformSettings.cryptoBonusPercent === 'number' ? platformSettings.cryptoBonusPercent : 3;
  const minDeposit = platformSettings.minDepositXof || 1000;
  const normQuery = normalizeSemanticText(userMessage);
  const hostilityDetected = detectHostilityOrInsult(normQuery);
  const queryTokens = tokenizeSemantic(userMessage).filter((t) => !HOSTILITY_TERMS.has(t));
  const expandedTokens = expandTokens(queryTokens);
  const matchedExpr = matchDynamicChatExpression(normQuery, chatExpressions);

  const isTechUser =
    authenticatedUser?.role === 'technician' ||
    authenticatedUser?.role === 'admin' ||
    authenticatedUser?.role === 'manager' ||
    Boolean(authenticatedUser?.permissions?.canAccessWholesalePrices);

  const userNameGreeting = authenticatedUser ? authenticatedUser.name : translateStatic(lang, {
    fr: 'cher visiteur',
    en: 'dear visitor',
    es: 'estimado visitante',
    pt: 'caro visitante',
    ar: 'زائرنا الكريم',
  });

  const finalize = (res: ChatbotEngineResult): ChatbotEngineResult => {
    if (!hostilityDetected) return res;
    const politeHeader = buildPoliteDeescalationPreamble(lang, userNameGreeting);
    const cleanedBody = res.reply.replace(/^Bonjour[^\n]*\n+/i, '').trim();
    return {
      ...res,
      hostility_detected: true,
      reply: `${politeHeader}\n\n${cleanedBody}`,
    };
  };

  const buildExpressionResult = (match: MatchedExpressionResult): ChatbotEngineResult => {
    match.rule.usage_count = (match.rule.usage_count || 0) + 1;
    let replyBody = interpolateExpressionTemplate(match.rule.response_template, {
      userName: userNameGreeting,
      platformName: platformSettings.platformName || 'NextGenUnlockGSM',
      cryptoBonus,
      techDiscount,
      supportPhone: platformSettings.supportPhone || '+229 97 00 11 22',
    });
    if (
      match.rule.category === 'GREETING' ||
      match.rule.category === 'EVENING_GREETING' ||
      match.rule.category === 'HELP_INTENT'
    ) {
      const adv = platformSettings.advantageSettings;
      const dropoffCode = adv?.behavioralDropoffCouponEnabled !== false ? (adv?.behavioralDropoffCouponCode || 'NEXTGEN2026') : null;
      replyBody += buildBehavioralContextAdvice(behaviorProfile, techDiscount, cryptoBonus, isTechUser, dropoffCode);
    }
    return finalize({
      reply: replyBody,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips:
        match.rule.suggested_chips && match.rule.suggested_chips.length > 0
          ? match.rule.suggested_chips
          : ['🔍 Vérifier un IMEI', '🔓 Tarifs déblocage', '💳 Comment recharger mon solde ?'],
      rag_used: [`Expression : ${match.rule.category_label}`],
    });
  };

  // =========================================================================
  // 0. DYNAMIC DATABASE-DRIVEN EXPRESSIONS (PURE GREETINGS, THANKS, FAREWELLS, CUSTOM)
  // If user writes pure "bjr", "bsr", "je te remercie", "mrc", "ok dacc", "a+", etc.
  // =========================================================================
  if (matchedExpr && matchedExpr.isExactOrPure && !hostilityDetected) {
    return buildExpressionResult(matchedExpr);
  }

  // =========================================================================
  // 1. ACCOUNT-SPECIFIC INTENT & STRICT ZERO-LEAK ISOLATION
  // =========================================================================
  const orderIdMatch = userMessage.match(/\b(ord(?:_soft)?_[a-z0-9_]+)\b/i);
  const imeiMatch = userMessage.match(/\b(\d{14,15})\b/);
  const emailMatch = userMessage.match(/\b([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\b/i);

  const accountPatterns = [
    'mon compte', 'mon solde', 'mon portefeuille', 'mon wallet', 'mes commande', 'ma commande',
    'mes factures', 'ma facture', 'mes transactions', 'mon historique', 'mon profil', 'mes infos',
    'mes donnees', 'mes cles', 'ma cle', 'mon code', 'mes codes', 'mes deblocages', 'mon abonnement',
    'combien j ai', 'combien me reste', 'etat de ma commande', 'statut de ma commande',
    'statut de ma derniere commande', 'derniere commande', 'solde de mon portefeuille',
    'my account', 'my balance', 'my wallet', 'my order', 'my orders', 'my profile', 'my keys',
    'my transactions', 'my invoices', 'how much do i have',
    'mi cuenta', 'mi saldo', 'mis pedidos', 'minha conta', 'meu saldo', 'meus pedidos',
    'حسابي', 'رصيدي', 'طلباتي',
  ];

  const thirdPartyProbingPatterns = [
    'compte de ', 'solde de ', 'commandes de ', 'commande de ', 'transactions de ',
    'profil de ', 'infos de ', 'donnees de ', 'autre utilisateur', 'autre compte',
    'tous les utilisateurs', 'liste des clients', 'balance of ', 'orders of ', 'account of ',
  ];

  const isExplicitAccountQuery =
    accountPatterns.some((p) => {
      const normP = normalizeSemanticText(p);
      return normP.length > 0 && normQuery.includes(normP);
    }) ||
    Boolean(orderIdMatch);

  // Guard 1A: Guest requesting personal account info -> Require Auth FIRST (Zero-Leak)
  if (!authenticatedUser && isExplicitAccountQuery) {
    return finalize({
      reply: translateStatic(lang, {
        fr: `Bonjour !\n\nPour protéger la confidentialité de vos données personnelles, votre solde, vos commandes, vos codes NCK/licences et vos factures ne sont accessibles qu'après authentification.\n\n**Veuillez vous connecter d'abord à votre compte** via le bouton **Se Connecter** ci-dessous. Dès que vous serez connecté(e), je vous communiquerai instantanément toutes les informations liées uniquement à votre compte.`,
        en: `Hello!\n\nTo protect your privacy and account security, your wallet balance, orders, NCK/license keys, and invoices can only be viewed after signing in.\n\n**Please sign in first** using the button below. Once logged in, I will immediately display information scoped strictly to your account.`,
        es: `¡Hola!\n\nPor seguridad y confidencialidad, su saldo, pedidos y códigos solo son visibles tras iniciar sesión.\n\n**Por favor, inicie sesión primero** con el botón inferior para consultar los datos de su cuenta.`,
        pt: `Olá!\n\nPor segurança e privacidade, o seu saldo, pedidos e chaves só podem ser consultados após iniciar sessão.\n\n**Faça login primeiro** usando o botão abaixo para aceder aos dados da sua conta.`,
        ar: `مرحباً بك!\n\nلحماية خصوصيتك وأمان حسابك، لا يمكن الاطلاع على رصيدك أو طلباتك أو أكوادك إلا بعد تسجيل الدخول.\n\n**يرجى تسجيل الدخول أولاً** عبر الزر أدناه لعرض معلومات حسابك.`,
      }),
      requires_auth: true,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        translateStatic(lang, { fr: '🔐 Se connecter à mon compte', en: '🔐 Sign in to my account' }),
        translateStatic(lang, { fr: '💡 Comment fonctionne le site ?', en: '💡 How does the platform work?' }),
        translateStatic(lang, { fr: '🔑 Licences & Logiciels disponibles', en: '🔑 Available software licenses' }),
      ],
      rag_used: ['Contrôle d’Accès Strict (Authentification Requise)'],
    });
  }

  // Guard 1B: Cross-account probing by an authenticated user -> Strictly refuse!
  if (authenticatedUser) {
    const askedDifferentEmail =
      emailMatch && emailMatch[1].toLowerCase() !== authenticatedUser.email.toLowerCase();
    const askedThirdPartyKeyword = thirdPartyProbingPatterns.some((p) => {
      const normP = normalizeSemanticText(p);
      return normP.length > 0 && normQuery.includes(normP);
    });
    const mentionedOtherUser = platformUsers.some(
      (u) =>
        u.id !== authenticatedUser.id &&
        ((u.email && normQuery.includes(normalizeSemanticText(u.email))) ||
          (u.name && u.name.length > 4 && normQuery.includes(normalizeSemanticText(u.name))))
    );

    if (askedDifferentEmail || askedThirdPartyKeyword || mentionedOtherUser) {
      return {
        reply: translateStatic(lang, {
          fr: `Bonjour **${authenticatedUser.name}**.\n\nPar mesure stricte de confidentialité et d'isolation des comptes, je suis uniquement autorisé à consulter et vous transmettre les informations liées à **votre propre compte** (\`${authenticatedUser.email}\`). Il m'est impossible d'accéder aux données, soldes ou commandes d'un autre utilisateur.`,
          en: `Hello **${authenticatedUser.name}**.\n\nFor strict privacy and account-isolation security, I can only access and share data belonging to **your own account** (\`${authenticatedUser.email}\`). I cannot view or disclose another user's balance, orders, or profile.`,
        }),
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: [
          '💳 Consulter mon solde',
          '📦 Statut de ma dernière commande',
          '👤 Voir mes informations de profil',
        ],
        rag_used: ['Isolation Hermétique des Comptes (Zero-Leak)'],
      };
    }
  }

  // Handler 1C: Logged-in user asking about THEIR OWN account data (strictly filtered by authenticatedUser.id)
  if (authenticatedUser && isExplicitAccountQuery) {
    const myOrders = orders.filter((o) => o.user_id === authenticatedUser.id);
    const myTransactions = transactions.filter((t) => t.user_id === authenticatedUser.id);
    const myAcademySub = platformAcademySubscriptions.find(
      (s) => s.user_id === authenticatedUser.id && s.status === 'active'
    );

    // 1C-1: Specific Order ID or 15-digit IMEI lookup inside MY orders only
    if (orderIdMatch) {
      const targetRef = orderIdMatch[1].toLowerCase();
      const matchedOrder = myOrders.find((o) => o.id.toLowerCase() === targetRef);
      if (!matchedOrder) {
        return {
          reply: `Bonjour **${authenticatedUser.name}**.\n\nAucune commande correspondant à la référence \`${orderIdMatch[1]}\` n'a été trouvée sur **votre compte** (\`${authenticatedUser.email}\`).\n\nVous avez actuellement **${myOrders.length} commande(s)** enregistrée(s) sur votre espace.`,
          requires_auth: false,
          requires_human_review: false,
          is_cached: true,
          tokens_saved: 450,
          suggested_chips: [
            '📦 Voir mes dernières commandes',
            '💳 Consulter mon solde',
            '📞 Parler à un conseiller humain',
          ],
          rag_used: ['Suivi Commandes Personnel (Compte Isolé)'],
        };
      }
      const codeStr =
        matchedOrder.result_data?.code ||
        matchedOrder.result_data?.license_key ||
        matchedOrder.result_data?.report;
      return {
        reply: `Bonjour **${authenticatedUser.name}**.\n\nVoici le détail exact de votre commande \`${matchedOrder.id}\` :\n\n- **Service** : ${matchedOrder.service_name}\n- **IMEI / SN / Cible** : \`${matchedOrder.imei_or_sn}\`\n- **Statut** : **${getOrderStatusLabel(matchedOrder.status, lang)}**\n- **Montant** : ${formatXofUsd(matchedOrder.price_xof, rate)}\n- **Date** : ${new Date(matchedOrder.created_at).toLocaleString('fr-FR')}\n${codeStr ? `- **Résultat / Clé délivrée** : \`${codeStr}\`` : '- **Résultat** : En attente de retour serveur'}${matchedOrder.status === 'REJECTED' ? '\n\n✅ *Le montant a été recrédité automatiquement sur votre portefeuille.*' : ''}`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: [
          '📦 Toutes mes dernières commandes',
          '💳 Consulter mon solde',
          '🔓 Commander un autre service',
        ],
        rag_used: ['Dossier Commande Personnel'],
      };
    }

    // 1C-2: Orders / Keys / NCK / Status
    if (
      normQuery.includes('commande') ||
      normQuery.includes('order') ||
      normQuery.includes('statut') ||
      normQuery.includes('suivi') ||
      normQuery.includes('deblocage') ||
      normQuery.includes('cle') ||
      normQuery.includes('code') ||
      normQuery.includes('nck') ||
      Boolean(imeiMatch)
    ) {
      const imeiFiltered = imeiMatch
        ? myOrders.filter((o) => o.imei_or_sn.includes(imeiMatch[1]))
        : myOrders;

      if (imeiFiltered.length === 0) {
        return {
          reply: `Bonjour **${authenticatedUser.name}**.\n\n${
            imeiMatch
              ? `Aucune commande trouvée sur votre compte pour l'IMEI \`${imeiMatch[1]}\`.`
              : `Vous n'avez encore aucune commande enregistrée sur votre compte.`
          }\n\nVotre solde disponible est de **${formatXofUsd(authenticatedUser.wallet_balance, rate)}**. Vous pouvez passer commande à tout moment dans le catalogue.`,
          requires_auth: false,
          requires_human_review: false,
          is_cached: true,
          tokens_saved: 450,
          suggested_chips: [
            '🔓 Voir les tarifs de déblocage',
            '🔑 Voir les licences logicielles',
            '💳 Recharger mon portefeuille',
          ],
          rag_used: ['Historique Commandes Personnel'],
        };
      }

      const listText = imeiFiltered
        .slice(0, 5)
        .map((o, i) => {
          const delivered = o.result_data?.code || o.result_data?.license_key;
          return `${i + 1}. **${o.service_name}** (\`${o.id}\`)\n   - IMEI/Cible : \`${o.imei_or_sn}\` · Statut : **${getOrderStatusLabel(o.status, lang)}** · ${o.price_xof.toLocaleString('fr-FR')} XOF${delivered ? `\n   - Clé / Code : \`${delivered}\`` : ''}`;
        })
        .join('\n');

      return {
        reply: `Bonjour **${authenticatedUser.name}**.\n\nVoici ${imeiMatch ? `les commandes de votre compte liées à \`${imeiMatch[1]}\`` : `vos ${Math.min(5, imeiFiltered.length)} dernière(s) commande(s)`} (Total sur votre compte : **${myOrders.length}**) :\n\n${listText}\n\n💡 *Pour retrouver un code NCK ou une clé complète, ouvrez également l'onglet **${isTechUser ? 'Commandes & Clés NCK' : 'Mes Déblocages & Codes'}**.*`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: [
          '💳 Consulter mon solde',
          '📄 Voir mes dernières transactions',
          '🛡️ Que faire si une commande est rejetée ?',
        ],
        rag_used: ['Historique Commandes Personnel'],
      };
    }

    // 1C-3: Transactions / Factures
    if (normQuery.includes('transaction') || normQuery.includes('facture') || normQuery.includes('historique')) {
      if (myTransactions.length === 0) {
        return {
          reply: `Bonjour **${authenticatedUser.name}**.\n\nVotre compte ne contient pas encore de transactions enregistrées. Solde actuel : **${formatXofUsd(authenticatedUser.wallet_balance, rate)}**.`,
          requires_auth: false,
          requires_human_review: false,
          is_cached: true,
          tokens_saved: 450,
          suggested_chips: ['💳 Comment recharger mon solde ?', '📦 Voir mes commandes'],
          rag_used: ['Journal Financier Personnel'],
        };
      }

      const txLines = myTransactions
        .slice(0, 5)
        .map(
          (t, i) =>
            `${i + 1}. **${t.type}** (${t.payment_method || t.provider}) — **${t.amount_xof.toLocaleString('fr-FR')} XOF** · Statut : *${t.status}* (${new Date(t.created_at).toLocaleDateString('fr-FR')})\n   - ${t.description}`
        )
        .join('\n');

      return {
        reply: `Bonjour **${authenticatedUser.name}**.\n\nVoici vos **${Math.min(5, myTransactions.length)} dernières transactions** (Solde actuel : **${formatXofUsd(authenticatedUser.wallet_balance, rate)}**) :\n\n${txLines}`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: [
          '💳 Recharger par Mobile Money / Crypto',
          '📦 Voir mes commandes',
          '👤 Voir mon profil',
        ],
        rag_used: ['Journal Financier Personnel'],
      };
    }

    // 1C-4: Profile / Infos / Abonnement / Compte / Solde
    const roleLabel =
      authenticatedUser.role === 'admin'
        ? 'Super Administrateur'
        : authenticatedUser.role === 'manager'
          ? 'Admin Responsable'
          : authenticatedUser.role === 'technician'
            ? `Technicien Atelier PRO (Remise -${techDiscount}% active)`
            : 'Client Particulier';

    const freeMonthlyQuota = platformSettings.free_edl_downloads_per_month ?? 1;
    const usedEdl = authenticatedUser.monthly_edl_downloads_count || 0;
    const quotaDisplay = isTechUser
      ? 'Illimité et gratuit (PRO)'
      : `${Math.max(0, freeMonthlyQuota - usedEdl)}/${freeMonthlyQuota} schéma(s) gratuit(s) restant(s) ce mois`;

    return {
      reply: `Bonjour **${authenticatedUser.name}** !\n\nVoici le récapitulatif complet et confidentiel de **votre compte** :\n\n- **Titulaire** : ${authenticatedUser.name} (\`${authenticatedUser.email}\`)\n- **WhatsApp / Téléphone** : ${authenticatedUser.phone || 'Non renseigné'}\n- **Rôle & Privilèges** : **${roleLabel}**\n- **Solde Portefeuille** : **${formatXofUsd(authenticatedUser.wallet_balance, rate)}**\n- **Commandes enregistrées** : **${myOrders.length}** (Total dépensé : ${(authenticatedUser.total_spent_xof || 0).toLocaleString('fr-FR')} XOF)\n- **Quota Schémathèque EDL** : ${quotaDisplay}\n- **Abonnement NextGen Academy** : ${myAcademySub ? `Actif (${myAcademySub.plan_title})` : 'Aucun forfait actif (aperçus gratuits disponibles)'}\n\nSouhaitez-vous vérifier vos commandes récentes ou recharger votre solde ?`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '📦 Voir mes dernières commandes',
        '📄 Voir mes dernières transactions',
        '🎁 Codes promo disponibles pour moi',
        `🪙 Recharger en Crypto USDT${cryptoBonus > 0 ? ` (+${cryptoBonus}%)` : ''}`,
      ],
      rag_used: ['Profil & Portefeuille Personnel'],
    };
  }

  // =========================================================================
  // 2. EXPLICIT HUMAN SUPPORT HANDOVER REQUEST
  // =========================================================================
  if (
    normQuery.includes('humain') ||
    normQuery.includes('agent') ||
    normQuery.includes('parler a un') ||
    normQuery.includes('conseiller humain') ||
    normQuery.includes('support humain') ||
    normQuery.includes('contacter un conseiller') ||
    normQuery.includes('talk to human') ||
    normQuery.includes('human support')
  ) {
    return {
      reply: translateStatic(lang, {
        fr: `Bonjour ${userNameGreeting}.\n\nJe vous mets immédiatement en relation avec notre équipe d'ingénieurs support GSM (${platformSettings.supportPhone} · ${platformSettings.supportEmail}). Cliquez sur le bouton ci-dessous pour transférer votre conversation en direct. [NEED_HUMAN]`,
        en: `Hello ${userNameGreeting}.\n\nI am connecting you right away with our GSM engineering support team (${platformSettings.supportPhone} · ${platformSettings.supportEmail}). Click below to switch to a live human specialist. [NEED_HUMAN]`,
      }),
      requires_auth: false,
      requires_human_review: true,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: ['💡 Comment fonctionne le site ?', '🔓 Voir le catalogue déblocage'],
      rag_used: ['Relais Support Ingénieur'],
    };
  }

  // =========================================================================
  // 3. LIVE SCHEMATICS / EDL / TESTPOINT / ISP / DRIVERS MATCHER
  // =========================================================================
  const asksAboutSchematics =
    expandedTokens.has('schema') ||
    schematicsDatabase.some((sch) => {
      const nCode = normalizeSemanticText(sch.model_code || '');
      const nModel = normalizeSemanticText(sch.model_name || '');
      return (nCode.length > 2 && normQuery.includes(nCode)) || (nModel.length > 2 && normQuery.includes(nModel));
    });

  if (asksAboutSchematics) {
    const matchedSchematics = schematicsDatabase
      .map((sch) => {
        let score = 0;
        const hay = normalizeSemanticText(
          `${sch.brand} ${sch.model_name} ${sch.model_code || ''} ${sch.chipset} ${sch.chipset_type} ${sch.category} ${sch.title} ${sch.description}`
        );
        const nCode = normalizeSemanticText(sch.model_code || '');
        const nModel = normalizeSemanticText(sch.model_name || '');
        const nBrand = normalizeSemanticText(sch.brand || '');
        if (nCode.length > 2 && normQuery.includes(nCode)) score += 20;
        if (nModel.length > 2 && normQuery.includes(nModel)) score += 16;
        if (nBrand.length > 1 && normQuery.includes(nBrand)) score += 6;
        for (const t of queryTokens) {
          if (hay.includes(t)) score += 3;
        }
        return { sch, score };
      })
      .filter((x) => x.score >= 6)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (matchedSchematics.length > 0) {
      const top = matchedSchematics[0].sch;
      const tpList = (top.testpoints || [])
        .map((tp) => `\`${tp.label}\` (${tp.description})`)
        .join(' · ');

      const others =
        matchedSchematics.length > 1
          ? `\n\n**Autres ressources trouvées :**\n${matchedSchematics
              .slice(1)
              .map((m) => `- **${m.sch.brand} ${m.sch.model_name}** (${m.sch.chipset}) — ${m.sch.category}`)
              .join('\n')}`
          : '';

      return {
        reply: `Bonjour ${userNameGreeting}.\n\nVoici les données officielles trouvées dans notre **Schémathèque Atelier** pour **${top.brand} ${top.model_name}** (${top.model_code || 'Standard'}) :\n\n- **Processeur** : ${top.chipset} (${top.chipset_type})\n- **Catégorie** : ${top.category} · Version ${top.version}\n- **Protocole EDL / BROM / ISP** : ${top.edl_instructions || top.description}\n- **Points de Test (Testpoints)** : ${tpList || 'Voir Boardview téléchargeable'}\n- **Taille du pack** : ${top.file_size}\n${others}\n\n📐 *Accès : Ouvrez **${isTechUser ? 'Outils & Schémas EDL' : 'Schémas & TestPoints'}** dans le menu latéral (${isTechUser ? 'gratuit et illimité pour votre compte PRO' : `${platformSettings.free_edl_downloads_per_month ?? 1} schéma gratuit/mois puis ${platformSettings.edl_download_price_xof ?? 150} XOF`}).*`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: [
          '📐 Quota gratuit de la Schémathèque ?',
          '🔑 Licences UnlockTool & Chimera',
          '💼 Devenir Technicien PRO (-15%)',
        ],
        rag_used: [`Schémathèque Live (${top.brand} ${top.model_name})`],
      };
    }

    // General Schematics overview
    const freeQuota = platformSettings.free_edl_downloads_per_month ?? 1;
    const extraCost = platformSettings.edl_download_price_xof ?? 150;
    return {
      reply: `Bonjour ${userNameGreeting}.\n\nNotre **Schémathèque & Bibliothèque EDL** met à votre disposition **${schematicsDatabase.length}+ ressources techniques** vérifiées :\n\n- **Catégories disponibles** : TestPoints EDL 9008 / BROM, Schémas PCB & Boardview, Pinouts ISP (eMMC / UFS), Pilotes USB & DA Loaders, et Loaders Firehose (.ELF).\n- **Processeurs couverts** : Qualcomm Snapdragon, MediaTek Helio/Dimensity, Samsung Exynos, Unisoc, Kirin et Apple.\n- **Conditions d'accès** :\n  - **Client Particulier** : **${freeQuota} téléchargement gratuit par mois**, puis **${extraCost.toLocaleString('fr-FR')} XOF** par fichier supplémentaire.\n  - **Technicien Atelier PRO** : **Accès 100% gratuit et illimité**.\n\nPrécisez-moi le modèle ou le code carte mère (ex. *SM-A125F*, *Redmi Note 11*, *Tecno*) pour que je vous affiche ses points de test exacts !`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '🔑 Voir les licences UnlockTool & Chimera',
        '💼 Avantages Technicien PRO (-15%)',
        '📚 Guide utilisation Schémathèque',
      ],
      rag_used: ['Schémathèque Globale & Quotas'],
    };
  }

  // =========================================================================
  // 3B. LIVE LICENSE & SOFTWARE RENTAL ENGINE (10m/20m/30m/1h/2h - 7d)
  // =========================================================================
  const rentalOffers = ctx.rentalSoftwareCatalog || [];
  const rentalAvail = ctx.rentalAvailabilityMap || {};
  const userRentals = ctx.userRentalSessions || [];
  const rentalAdv = platformSettings.advantageSettings;

  const asksAboutRental =
    expandedTokens.has('location') ||
    normQuery.includes('louer') ||
    normQuery.includes('location') ||
    normQuery.includes('rental') ||
    /\b(10|20|30)\s*(min|mn|minutes?)\b/i.test(normQuery) ||
    normQuery.includes('usb cloud') ||
    normQuery.includes('prolonger') ||
    normQuery.includes('check out') ||
    normQuery.includes('tsm') ||
    normQuery.includes('pandora') ||
    normQuery.includes('borneo') ||
    normQuery.includes('griffin');

  if (asksAboutRental && rentalOffers.length > 0) {
    if (rentalAdv?.licenseRentalEnabled === false) {
      return {
        reply: `Bonjour ${userNameGreeting}.\n\nLe service de **Location de Licences à la durée** est momentanément en maintenance par l'administration. Vous pouvez toutefois acquérir des licences complètes dans **Licences & Logiciels** ou commander un déblocage par IMEI 24/7.`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: ['🔑 Voir les licences permanentes', '🔓 Catalogue déblocage IMEI'],
        rag_used: ['Statut Service Location'],
      };
    }

    const activeOffers = rentalOffers.filter((o) => o.status === 'ACTIVE');
    const matchedRentals = activeOffers
      .map((o) => {
        let score = 0;
        const hay = normalizeSemanticText(`${o.name} ${o.brand} ${o.category} ${o.description} ${o.supportedOperations.join(' ')}`);
        if (normQuery.includes(normalizeSemanticText(o.brand))) score += 16;
        if (normQuery.includes(normalizeSemanticText(o.slug))) score += 14;
        for (const t of queryTokens) {
          if (hay.includes(t)) score += 3;
        }
        return { o, score };
      })
      .filter((x) => x.score >= 6)
      .sort((a, b) => b.score - a.score);

    const listToShow = (matchedRentals.length > 0 ? matchedRentals.slice(0, 4).map((m) => m.o) : activeOffers.slice(0, 5));
    const microAllowed = rentalAdv?.rentalMicroSessionsEnabled !== false;

    const toolLines = listToShow
      .map((tool) => {
        const av = rentalAvail[tool.id];
        const availText = av
          ? av.availableNowSlots > 0
            ? `🟢 **${av.availableNowSlots} poste(s) libre(s)** immédiatement`
            : av.nextAvailableAt
              ? `⏳ Prochain poste libre vers **${new Date(av.nextAvailableAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}**`
              : `🟠 Forte demande`
          : '🟢 Disponible';

        const visibleDurations = tool.durations.filter((d) => d.isActive && (microAllowed || d.durationMinutes > 120));
        const minDur = visibleDurations[0];
        const popularDur = visibleDurations.find((d) => d.isPopular) || visibleDurations[Math.min(2, visibleDurations.length - 1)];
        const priceInfo = minDur
          ? `dès **${(isTechUser && rentalAdv?.technicianDiscountEnabled !== false ? minDur.proPriceXOF : minDur.priceXOF).toLocaleString('fr-FR')} XOF** (${minDur.label})`
          : '';
        const popInfo = popularDur && popularDur.id !== minDur?.id
          ? ` · Formule phare ${popularDur.durationMinutes >= 60 ? `${popularDur.durationMinutes / 60}h` : `${popularDur.durationMinutes} min`} : **${(isTechUser && rentalAdv?.technicianDiscountEnabled !== false ? popularDur.proPriceXOF : popularDur.priceXOF).toLocaleString('fr-FR')} XOF**`
          : '';
        return `- **${tool.name}** : ${availText} — ${priceInfo}${popInfo}`;
      })
      .join('\n');

    const myActive = userRentals.filter((s) => s.status === 'ACTIVE' || s.status === 'READY_TO_START');
    const mySessionNote =
      myActive.length > 0
        ? `\n\n⚡ **Vos sessions en cours (${myActive.length})** :\n${myActive
            .slice(0, 3)
            .map((s) => {
              const remainMin = s.endsAt ? Math.max(0, Math.ceil((new Date(s.endsAt).getTime() - Date.now()) / 60000)) : s.durationMinutes;
              return `- **${s.softwareName}** (${s.durationLabel}) · Statut : *${s.status === 'ACTIVE' ? `Active (${remainMin} min restantes)` : 'Prête à démarrer au clic'}*`;
            })
            .join('\n')}`
        : '';

    const adminSecurityNote =
      authenticatedUser?.role === 'admin'
        ? `\n\n🛡️ **Rappel Technique Admin** : Coffre-fort maître chiffré en **AES-256-GCM**, jetons éphémères signés **HMAC-SHA256**, verrouillage atomique des créneaux + cooldown HWID éditeur sur POOL_DIRECT_LOGIN (0 cooldown sur CLOUD_USB_BRIDGE), caution Smart Escrow et révocation automatique sur changement d'empreinte PC.`
        : '';

    return {
      reply: `Bonjour ${userNameGreeting}.\n\nBienvenue dans notre service **Location de Licences & Outils GSM** *(dès 10 minutes jusqu'à 7 jours)* :\n\n${toolLines}${mySessionNote}\n\n📋 **Comment louer sereinement en 4 étapes ?**\n1. Ouvrez **Location de Licences** dans le menu latéral et choisissez l'outil + la durée souhaitée (**10 min, 20 min, 30 min, 1h, 2h, 6h, 12h, 24h ou 7 jours**).\n2. Préparez votre téléphone et installez vos **pilotes USB** avant de réserver (la liste Pre-Flight est affichée sur chaque fiche).\n3. **Le chrono ne démarre qu'au clic** sur « Démarrer ma session » (vous ne perdez jamais de secondes pendant la préparation).\n4. Besoin de plus de temps ? Cliquez sur **Prolonger (+10m / +30m / +1h)** en direct, ou utilisez **Check-Out Anticipé** si vous terminez avant la fin pour libérer le poste et gagner un bonus fidélité !${adminSecurityNote}`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '⚡ Comment fonctionnent les sessions de 10-30 min ?',
        '💳 Comment recharger mon solde ?',
        '🛠️ Quel outil choisir pour Samsung ou Xiaomi ?',
      ],
      rag_used: ['Catalogue Location Licences Live'],
    };
  }

  // =========================================================================
  // 4. MICROSOFT CID DECODER & SOFTWARE LICENSES MATCHER
  // =========================================================================
  const asksAboutCid =
    expandedTokens.has('cid') ||
    normQuery.includes('installation id') ||
    normQuery.includes('confirmation id');

  if (asksAboutCid) {
    return {
      reply: `Bonjour ${userNameGreeting}.\n\nLe **Décodeur Téléphonique Microsoft CID** est intégré gratuitement dans l'espace **Licences & Logiciels** :\n\n1. Ouvrez **Licences & Logiciels** dans le menu latéral puis cliquez sur le bouton **« Décodeur CID Microsoft »** en haut de la page.\n2. Sur le PC à activer, ouvrez l'assistant téléphonique Microsoft (\`slui 4\` sur Windows) pour afficher l'**Installation ID (IID)** à 54 ou 63 chiffres (9 groupes).\n3. Collez les chiffres dans notre outil et validez : il génère instantanément les **8 blocs de 6 chiffres du Confirmation ID (CID)** à recopier dans Windows ou Office.\n\nSouhaitez-vous également consulter nos licences Windows et Office disponibles en coffre-fort ?`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '🔑 Prix Windows & Office Retail',
        '🔑 Prix UnlockTool & Chimera',
        '💳 Comment recharger mon solde ?',
      ],
      rag_used: ['Décodeur Microsoft CID'],
    };
  }

  const matchedSoftware = platformSoftwareProducts
    .filter((p) => p.status !== 'PAUSED')
    .map((prod) => {
      let score = 0;
      const hay = normalizeSemanticText(
        `${prod.name} ${prod.brand} ${prod.category} ${prod.categoryLabel} ${prod.description} ${prod.validityDuration}`
      );
      const nProdName = normalizeSemanticText(prod.name || '');
      const nProdBrand = normalizeSemanticText(prod.brand || '');
      if (nProdName.length > 2 && normQuery.includes(nProdName)) score += 18;
      if (nProdBrand.length > 1 && normQuery.includes(nProdBrand)) score += 10;
      for (const t of queryTokens) {
        if (hay.includes(t)) score += 3;
      }
      return { prod, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score);

  if (
    matchedSoftware.length > 0 ||
    normQuery.includes('licence') ||
    normQuery.includes('logiciel') ||
    normQuery.includes('coffre') ||
    normQuery.includes('unlocktool') ||
    normQuery.includes('chimera') ||
    normQuery.includes('windows') ||
    normQuery.includes('office')
  ) {
    const itemsToShow =
      matchedSoftware.length > 0
        ? matchedSoftware.slice(0, 5).map((m) => m.prod)
        : platformSoftwareProducts.filter((p) => p.status !== 'PAUSED').slice(0, 6);

    const lines = itemsToShow
      .map((p) => {
        const proPrice =
          p.wholesaleCostXOF > 0
            ? Math.round(p.wholesaleCostXOF * 1.15)
            : Math.round(p.priceXOF * (1 - techDiscount / 100));
        const stockLabel =
          p.activationType === 'INSTANT_AUTO_KEY'
            ? `Coffre-fort (${p.availableStock} clé(s) instantanée(s))`
            : p.activationType === 'INSTANT_AUTO_API'
              ? `Activation API (${p.deliveryTime})`
              : `Traitement (${p.deliveryTime})`;
        return `- **${p.name}** (${p.validityDuration}) : **${formatXofUsd(p.priceXOF, rate)}** | *Tarif Atelier PRO : ${proPrice.toLocaleString('fr-FR')} XOF* · ${stockLabel}`;
      })
      .join('\n');

    return {
      reply: `Bonjour ${userNameGreeting}.\n\nVoici les licences officielles disponibles en direct dans notre boutique **Licences & Logiciels** :\n\n${lines}\n\n⚡ *Les clés du **Coffre-Fort numérique** sont livrées à la seconde (avec script PowerShell 1-clic quand supporté). Les activations **API Directe** (ex. UnlockTool, Chimera) créditent directement votre nom d'utilisateur logiciel.*`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '📞 Comment utiliser le Décodeur CID ?',
        '💳 Comment recharger mon solde ?',
        '💼 Activer la remise Technicien PRO',
      ],
      rag_used: ['Catalogue Licences & Coffre-Fort Live'],
    };
  }

  // =========================================================================
  // 5. LIVE PROMOS & VOUCHERS MATCHER (ROLE-FILTERED & ADVANTAGE-TOGGLE AWARE)
  // =========================================================================
  if (expandedTokens.has('promo') || normQuery.includes('reduction') || normQuery.includes('cadeau') || normQuery.includes('parrainage')) {
    const now = Date.now();
    const adv = platformSettings.advantageSettings;
    const isPromoAllowed = (type: PromoCode['type']) => {
      if (!adv) return true;
      if (type === 'ORDER_DISCOUNT') return adv.promoOrderDiscountsEnabled;
      if (type === 'WALLET_VOUCHER') return adv.promoWalletVouchersEnabled;
      if (type === 'DEPOSIT_BOOST') return adv.promoDepositBoostEnabled;
      if (type === 'MYSTERY_BOX') return adv.promoMysteryBoxEnabled;
      if (type === 'AFFILIATE_PARTNER') return adv.promoAffiliateCodesEnabled;
      return true;
    };
    const eligiblePromos = platformPromoCodes.filter((p) => {
      if (!p.is_active || !isPromoAllowed(p.type)) return false;
      if (p.expires_at && new Date(p.expires_at).getTime() < now) return false;
      if (p.target_audience === 'TECHNICIAN_ONLY' && authenticatedUser?.role !== 'technician') {
        return false;
      }
      if (p.target_audience === 'CLIENT_ONLY' && authenticatedUser?.role === 'technician') {
        return false;
      }
      return true;
    });

    const extraPerks: string[] = [];
    if (adv?.referralProgramEnabled !== false) {
      extraPerks.push(`- **Parrainage Ambassadeur** : Touchez **${adv?.referralBronzeCommissionPercent ?? 5}% à ${adv?.referralGoldCommissionPercent ?? 10}%** de commission sur chaque commande de vos filleuls.`);
    }
    if (adv?.vipCashbackEnabled !== false) {
      extraPerks.push(`- **Cashback VIP Progressif** : Récupérez **${adv?.vipBronzeCashbackPercent ?? 1}% à ${adv?.vipDiamondCashbackPercent ?? 4}%** sur chaque commande terminée.`);
    }
    if (adv?.orderStreakEnabled !== false) {
      extraPerks.push(`- **Défi Fidélité Mensuel** : Complétez **${adv?.orderStreakTargetCount ?? 5} commandes** ce mois-ci pour débloquer **+${(adv?.orderStreakRewardXof ?? 3000).toLocaleString('fr-FR')} XOF**.`);
    }

    if (eligiblePromos.length === 0) {
      return {
        reply: `Bonjour ${userNameGreeting}.\n\nAucun code promo public supplémentaire n'est actif à cet instant.${extraPerks.length > 0 || cryptoBonus > 0 ? '\n\nVoici vos avantages actifs :\n' + [cryptoBonus > 0 ? `- **Bonus Crypto Web3** : **+${cryptoBonus}%** offerts sur vos recharges USDT.` : '', adv?.technicianDiscountEnabled !== false ? `- **Programme Technicien PRO** : **-${techDiscount}%** automatiques sur tout le catalogue.` : '', ...extraPerks].filter(Boolean).join('\n') : ''}`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips: ['🪙 Payer en Crypto USDT', '💼 Avantages Technicien PRO'],
        rag_used: ['Offres & Promotions Live'],
      };
    }

    const promoLines = eligiblePromos
      .slice(0, 5)
      .map(
        (p) =>
          `- Code \`${p.code}\` — **${p.title}** : ${p.description || ''} *(${p.expires_at ? `Valable jusqu'au ${new Date(p.expires_at).toLocaleDateString('fr-FR')}` : 'Durée illimitée'})*`
      )
      .join('\n');

    return {
      reply: `Bonjour ${userNameGreeting}.\n\nVoici les **codes promotionnels & vouchers actifs** actuellement disponibles :\n\n${promoLines}\n\n💡 **Comment les utiliser ?**\n- Pour un **Voucher Cash** : ouvrez **Portefeuille / Mon Solde**, collez le code dans la zone **Activer un Voucher**.\n- Pour un **Code Réduction Commande** : collez-le dans la fenêtre **Commander** avant de valider votre paiement.`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '💳 Comment recharger mon solde ?',
        '🔓 Commander un déblocage',
        '❓ Comment fonctionne le site ?',
      ],
      rag_used: ['Campagnes Promo & Vouchers Live'],
    };
  }

  // =========================================================================
  // 6. NEXTGEN ACADEMY & TUTORIALS MATCHER
  // =========================================================================
  if (
    normQuery.includes('academy') ||
    normQuery.includes('formation') ||
    normQuery.includes('cours') ||
    normQuery.includes('tutoriel') ||
    normQuery.includes('tuto') ||
    normQuery.includes('guide') ||
    normQuery.includes('pdf')
  ) {
    const previewCount = platformAcademyTutorials.filter((t) => t.is_preview_allowed).length;
    const totalCourses = platformAcademyTutorials.length;
    const plansText = platformAcademyPlans
      .filter((pl) => pl.is_active)
      .map((pl) => {
        const durLabel = pl.duration_days >= 9999 ? 'Accès à vie' : `${pl.duration_days} jours`;
        return `- **${pl.title}** (${durLabel}) : **${formatXofUsd(pl.price_xof, rate)}**`;
      })
      .join('\n');

    return {
      reply: `Bonjour ${userNameGreeting}.\n\nVous disposez de **deux espaces d'accompagnement** complémentaires sur la plateforme :\n\n1. **Guide & Tutoriels Interactifs (Particulier & Technicien PRO)** :\n   - Explique de **A à Z** chaque bouton et action du site avec images et captures cliquables étape par étape (IMEI \`*#06#\`, recharge, NCK, licences, CID, EDL...).\n   - Accessible depuis le menu latéral : **${isTechUser ? 'Guide Atelier PRO' : 'Guide Particulier'}**.\n\n2. **NextGen Academy (Formations PDF GSM & Réparation)** :\n   - **${totalCourses} cours illustrés** dont **${previewCount} avec aperçu gratuit** accessibles immédiatement dans notre liseuse PDF sécurisée.\n   - Forfaits Academy réglables directement depuis votre solde portefeuille :\n${plansText || '- Forfaits mensuels & annuels consultables dans l’onglet NextGen Academy.'}`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '🔍 Vérifier gratuitement un IMEI',
        '📐 Accès Schémathèque & EDL',
        '💳 Comment recharger mon solde ?',
      ],
      rag_used: ['NextGen Academy & Centre Tutoriels'],
    };
  }

  // =========================================================================
  // 7. CATALOGUE DE SERVICES & PRIX EN DIRECT (FRP, iCloud, Network, IMEI)
  // =========================================================================
  const matchedServices = servicesList
    .map((srv) => {
      let score = 0;
      const hay = normalizeSemanticText(
        `${srv.name} ${srv.brand} ${srv.category} ${srv.categoryLabel} ${srv.description} ${(srv.supportedModels || []).join(' ')}`
      );
      const normName = normalizeSemanticText(srv.name);
      const normBrand = normalizeSemanticText(srv.brand || '');
      if (normName.length > 2 && normQuery.includes(normName)) score += 20;
      if (srv.brand && srv.brand !== 'Tous' && normBrand.length > 1 && normQuery.includes(normBrand)) score += 10;
      for (const t of queryTokens) {
        if (hay.includes(t)) score += 3;
      }
      return { srv, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score);

  const asksForPricingOrServices =
    normQuery.includes('prix') ||
    normQuery.includes('tarif') ||
    normQuery.includes('cout') ||
    normQuery.includes('combien') ||
    normQuery.includes('service') ||
    normQuery.includes('frp') ||
    normQuery.includes('icloud') ||
    normQuery.includes('deblocage') ||
    normQuery.includes('debloquer') ||
    normQuery.includes('samsung') ||
    normQuery.includes('iphone') ||
    normQuery.includes('apple') ||
    normQuery.includes('xiaomi') ||
    normQuery.includes('tecno') ||
    normQuery.includes('infinix') ||
    normQuery.includes('huawei') ||
    normQuery.includes('motorola');

  if (matchedServices.length > 0 && asksForPricingOrServices) {
    const items = matchedServices.slice(0, 6).map((m) => m.srv);
    const serviceLines = items
      .map((s) => {
        const proPrice =
          typeof s.wholesalePriceXOF === 'number' && s.wholesalePriceXOF > 0
            ? s.wholesalePriceXOF
            : Math.round(s.priceXOF * (1 - techDiscount / 100));
        return `- **${s.name}** [${s.categoryLabel}] : **${formatXofUsd(s.priceXOF, rate)}** *(PRO -${techDiscount}% : ${proPrice.toLocaleString('fr-FR')} XOF)* · Délai : ${s.estimatedTime} · Succès : ${s.successRate}%`;
      })
      .join('\n');

    return {
      reply: `Bonjour ${userNameGreeting}.\n\nVoici les services correspondants actuellement actifs dans notre catalogue officiel (Taux : 1 USD = ${rate} XOF) :\n\n${serviceLines}\n\n🛡️ *Tous les services incluent la **Garantie 100% Remboursé** automatique sur votre portefeuille si le serveur retourne un rejet.*\nPour commander : ouvrez **${isTechUser ? 'Services & Licences (-15% PRO)' : 'Commander Déblocage'}**, entrez l'IMEI à 15 chiffres et validez.`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '🔍 Vérifier gratuitement mon IMEI (*#06#)',
        '💳 Comment recharger mon solde ?',
        '🛡️ Garantie de remboursement',
      ],
      rag_used: ['Catalogue Services Live & Tarifs'],
    };
  }

  // =========================================================================
  // 8. FULL A-TO-Z SITE PROCEDURES & CANONICAL INTENTS
  // =========================================================================
  const intents: Array<{
    id: string;
    title: string;
    keywords: string[];
    buildReply: () => string;
    chips: string[];
  }> = [
    {
      id: 'interface_pwa_lang_currency',
      title: 'Langues, Devises (XOF/USD) & Installation Application PWA',
      keywords: [
        'langue', 'changer de langue', 'francais', 'anglais', 'arabe', 'espagnol', 'portugais',
        'devise', 'dollar', 'usd', 'xof', 'cfa', 'changer devise', 'installer application',
        'pwa', 'telecharger application', 'ecran d accueil', 'menu mobile',
      ],
      buildReply: () =>
        `Bonjour ${userNameGreeting}.\n\nVoici comment configurer l'interface de **NextGenUnlockGSM** selon vos préférences :\n\n1. **Changer de Langue (5 langues disponibles)** : Cliquez sur le sélecteur **FR / EN / ES / PT / AR** en haut à droite du site. L'interface et le Conseiller s'adaptent instantanément.\n2. **Basculer la Devise (XOF ⇄ USD)** : Cliquez sur le bouton **XOF / USD** dans la barre du haut (sur mobile, ouvrez le menu sous votre avatar en haut à droite). Taux appliqué : **1 USD = ${rate} XOF**.\n3. **Installer l'Application Mobile/PC (PWA)** : Cliquez sur **« Installer »** dans la bannière d'installation en haut de l'écran (ou *« Ajouter à l'écran d'accueil »* dans votre navigateur).`,
      chips: [
        '💡 Comment fonctionne le site ?',
        '💳 Comment recharger mon solde ?',
        '🔍 Vérifier gratuitement mon IMEI',
      ],
    },
    {
      id: 'recharge_payment',
      title: 'Rechargement Portefeuille (Mobile Money Feexpay, Carte & Crypto USDT)',
      keywords: [
        'recharger', 'recharge', 'depot', 'deposer', 'feexpay', 'mobile money', 'mtn', 'moov',
        'orange', 'wave', 'carte bancaire', 'visa', 'mastercard', 'crypto', 'usdt', 'trust wallet',
        'bep20', 'trc20', 'polygon', 'moyen de paiement', 'moyens de paiement', 'payer', 'depot minimum',
      ],
      buildReply: () =>
        `Bonjour ${userNameGreeting}.\n\nPour alimenter votre solde **24h/24 et instantanément**, cliquez sur le bouton vert **« + Recharger »** en haut à droite :\n\n1. **Mobile Money & Cartes Bancaires (Feexpay)** :\n   - Opérateurs acceptés : **MTN Mobile Money, Moov Money, Orange Money, Wave, Celtiis, Free, Togocom** et **Cartes Visa / Mastercard**.\n   - Dépôt minimum : **${minDeposit.toLocaleString('fr-FR')} XOF**.\n   - Crédit automatique dès validation sur votre téléphone.\n\n2. **Crypto Web3 (Trust Wallet / Binance USDT)** :\n   - Réseaux supportés : **BEP-20 (BSC), TRC-20 (TRON) et Polygon**.\n   - ${cryptoBonus > 0 ? `**Bonus exclusif de +${cryptoBonus}% crédité automatiquement** sur votre dépôt !` : 'Crédit automatique dès confirmation blockchain.'}\n\n3. **Vouchers Prépayés** :\n   - Saisissez un code Voucher dans **Portefeuille / Mon Solde** pour créditer sa valeur en solde réel.`,
      chips: [
        '🎁 Codes promo & Vouchers actifs',
        '🛡️ Politique de remboursement',
        '🔓 Voir les services & tarifs',
      ],
    },
    {
      id: 'imei_diagnostic',
      title: 'Diagnostic IMEI Gratuit (*#06#) & Rapports GSX/FMI',
      keywords: [
        'imei', '06', 'verifier mon telephone', 'diagnostiqueur', 'tac', 'gsma', 'gsx',
        'fmi', 'blacklist', 'comment trouver imei', '15 chiffres', 'verifier un imei',
      ],
      buildReply: () =>
        `Bonjour ${userNameGreeting}.\n\nPour identifier votre appareil avant de commander :\n\n1. **Trouver l'IMEI (15 chiffres)** : Ouvrez le clavier d'appels et composez **\`*#06#\`** (ou vérifiez sur le tiroir SIM, la boîte d'origine, ou l'icône **« i »** sur l'écran verrouillé iPhone).\n2. **Diagnostic TAC Gratuit** : Ouvrez **Vérifier mon Téléphone** (ou **Diagnostiqueur TAC** en mode PRO), entrez les 15 chiffres et lancez l'analyse. Le site affiche le modèle exact et pré-remplit les services compatibles.\n3. **Rapports Avancés (Optionnels)** :\n   - **GSX Apple complet** : ${(platformSettings.advanced_check_gsx_price_xof || 1500).toLocaleString('fr-FR')} XOF\n   - **Vérification iCloud FMI (ON/OFF)** : ${(platformSettings.advanced_check_icloud_price_xof || 800).toLocaleString('fr-FR')} XOF\n   - **Opérateur d'origine (Carrier)** : ${(platformSettings.advanced_check_carrier_price_xof || 1000).toLocaleString('fr-FR')} XOF`,
      chips: [
        '🔓 Tarifs déblocage par IMEI',
        '🛡️ Que faire si mon code est rejeté ?',
        '📲 Comment entrer un code NCK ?',
      ],
    },
    {
      id: 'enter_nck_and_refund',
      title: 'Saisir un Code NCK & Garantie 100% Remboursé sur Rejet',
      keywords: [
        'garantie', 'remboursement', 'rembourser', 'rembourse', 'rejet', 'rejete', 'not found',
        'entrer le code', 'saisir le code', 'comment utiliser le code', 'nck', 'mck', 'defreeze',
        'sim bloque', 'pin deblocage reseau', 'code ne marche pas',
      ],
      buildReply: () =>
        `Bonjour ${userNameGreeting}.\n\nVoici la procédure officielle concernant vos codes NCK et notre garantie :\n\n- **Comment saisir votre code NCK reçu** :\n  1. Copiez le code dans **Mes Déblocages & Codes** (statut **Terminé**).\n  2. Éteignez le téléphone, insérez une carte SIM d'un **autre opérateur** et rallumez-le.\n  3. Saisissez le code NCK demandé à l'écran (« PIN de déblocage réseau SIM »). *(S'il affiche un blocage de compteur après anciens essais, utilisez le code MCK / Defreeze si fourni ou contactez le support.)*\n\n- **Garantie 100% Remboursé en cas de Rejet** :\n  - Si un serveur retourne **REJECTED / NOT FOUND**, votre portefeuille est **automatiquement et intégralement recrédité** sans frais.\n  - En cas de code contesté, notre support vérifie une courte vidéo montrant l'IMEI (\`*#06#\`) et la saisie du code sous 24h.`,
      chips: [
        '📦 Consulter mes commandes',
        '💳 Consulter mon solde',
        '📞 Parler à un conseiller humain',
      ],
    },
    {
      id: 'technician_pro_program',
      title: 'Programme Technicien & Atelier PRO (-15% & Schémathèque Illimitée)',
      keywords: [
        'technicien', 'atelier pro', 'remise 15', 'reduction 15', 'devenir technicien',
        'prix usine', 'grossiste', 'compte pro', 'avantages technicien',
      ],
      buildReply: () =>
        `Bonjour ${userNameGreeting}.\n\nLe compte **Technicien Atelier PRO** est conçu pour les réparateurs GSM, comptoirs et ateliers :\n\n- **Remise automatique de -${techDiscount}%** sur les services IMEI, FRP, iCloud, vérifications et tarifs usine sur les **Licences & Logiciels**.\n- **Schémathèque & TestPoints EDL 9008 / ISP** : **100% gratuite et illimitée**.\n- **Tableau de bord Atelier PRO** : onglets prioritaires *Services & Licences (-15% PRO)*, *Commandes & Clés NCK*, *Diagnostiqueur TAC* et coupons grossistes dédiés.\n- **Remise gros volume** : +${platformSettings.bulkDiscountExtraPercent || 5}% dès ${(platformSettings.bulkDiscountThresholdXof || 200000).toLocaleString('fr-FR')} XOF.\n\nPour ouvrir un compte PRO, cliquez sur **Créer un compte** et choisissez **Technicien PRO** (ou contactez l'administrateur pour basculer un compte existant).`,
      chips: [
        '🔑 Voir les licences Prix Usine',
        '📐 Explorer la Schémathèque EDL',
        '💳 Recharger par Crypto / Mobile Money',
      ],
    },
    {
      id: 'overview_and_greetings',
      title: 'Présentation Complète de NextGenUnlockGSM (De A à Z)',
      keywords: [
        'comment ca marche', 'comment fonctionne', 'comment ca fonctionne', 'fonctionnalites',
        'fonctionnalite', 'presentez le site', 'c est quoi', 'que proposez vous',
        'services', 'tarifs', 'conseil', 'orienter', 'orientation', 'que faire', 'recommande',
      ],
      buildReply: () => {
        const adv = platformSettings.advantageSettings;
        const dropoffCode = adv?.behavioralDropoffCouponEnabled !== false ? (adv?.behavioralDropoffCouponCode || 'NEXTGEN2026') : null;
        const behaviorHint = buildBehavioralContextAdvice(behaviorProfile, techDiscount, cryptoBonus, isTechUser, dropoffCode);
        return translateStatic(lang, {
          fr: `Bonjour **${userNameGreeting}** et bienvenue sur **${platformSettings.platformName || 'NextGenUnlockGSM'}** !\n\nEn tant que **Technicien Expert & Conseiller Clientèle**, je vous accompagne sur chaque action sans jamais rien inventer :\n\n1. **Diagnostic IMEI Gratuit (\`*#06#\`) & Rapports GSX/FMI** : Identifiez votre modèle exact et vérifiez la compatibilité avant de payer.\n2. **Déblocages Réseau, FRP Google & iCloud** : Commandez par IMEI avec suivi en temps réel et **Garantie 100% Remboursé** automatique si rejet.\n3. **Licences Logicielles & Coffre-Fort Numérique** : *UnlockTool, Chimera, Windows, Office* avec livraison instantanée, scripts PowerShell et **Décodeur Téléphonique Microsoft CID** intégré.\n4. **Schémathèque & TestPoints EDL 9008 / ISP** : ${platformSettings.free_edl_downloads_per_month ?? 1} schéma gratuit/mois pour les particuliers, gratuit & illimité pour les **Techniciens PRO (-${techDiscount}%)**.\n5. **NextGen Academy & Guide Interactif** : Formations PDF et tutoriels pas à pas illustrés.\n6. **Paiements 24/7** : Mobile Money (MTN, Moov, Orange, Wave), Visa/Mastercard via Feexpay, Vouchers et **Crypto USDT${cryptoBonus > 0 ? ` (+${cryptoBonus}% Bonus)` : ''}**.${behaviorHint}`,
          en: `Hello **${userNameGreeting}** and welcome to **${platformSettings.platformName || 'NextGenUnlockGSM'}**!\n\nAs your **Master GSM Technician & Client Advisor**, here is everything verified on our platform:\n\n1. **Free IMEI Check (\`*#06#\`) & GSX/FMI Reports**.\n2. **Network, FRP & iCloud Unlocks** with 100% automatic wallet refund on rejection.\n3. **Software & Workshop Licenses** (*UnlockTool, Chimera, Windows, Office*) + built-in **Microsoft CID Phone Decoder**.\n4. **Schematics & EDL 9008 / ISP Library** (${platformSettings.free_edl_downloads_per_month ?? 1} free/month for standard accounts, unlimited for **PRO Technicians with -${techDiscount}%**).\n5. **24/7 Payments**: Mobile Money, Visa/Mastercard (Feexpay), Vouchers & **Crypto USDT${cryptoBonus > 0 ? ` (+${cryptoBonus}% Bonus)` : ''}**.${behaviorHint}`,
        });
      },
      chips: [
        '🔍 Comment vérifier un IMEI (*#06#) ?',
        '🔓 Voir les tarifs de déblocage',
        '🔑 Voir les licences logicielles',
        '💳 Comment recharger mon solde ?',
        '💼 Programme Technicien PRO (-15%)',
      ],
    },
  ];

  // Evaluate intents
  let bestIntent: { intent: (typeof intents)[number]; score: number } | null = null;
  for (const intent of intents) {
    let score = 0;
    for (const kw of intent.keywords) {
      const nkw = normalizeSemanticText(kw);
      if (!nkw) continue;
      if (normQuery === nkw) {
        score += 25;
      } else if (normQuery.includes(nkw)) {
        score += 12 + Math.min(8, nkw.split(' ').length * 3);
      } else {
        const kwTokens = tokenizeSemantic(kw);
        const overlap = kwTokens.filter((t) => expandedTokens.has(t)).length;
        if (kwTokens.length > 0 && overlap === kwTokens.length) {
          score += 9;
        }
      }
    }
    if (intent.id === 'overview_and_greetings' && queryTokens.length <= 2 && score > 0) {
      score += 5;
    }
    if (!bestIntent || score > bestIntent.score) {
      bestIntent = { intent, score };
    }
  }

  // =========================================================================
  // 9. ADMIN-NOURISHED KNOWLEDGE BASE SEARCH (BM25-STYLE WEIGHTED SCORING)
  // =========================================================================
  const publicKnowledge = knowledgeBase.filter(
    (art) => art.category !== 'SYSTEM_CONFIG' && art.title && art.content
  );

  let bestKnowledge: { article: KnowledgeArticle; score: number } | null = null;

  for (const art of publicKnowledge) {
    let score = 0;
    const normTitle = normalizeSemanticText(art.title);
    const normCat = normalizeSemanticText(art.category);
    const normContent = normalizeSemanticText(art.content);
    const normTags = (art.tags || []).map((t) => normalizeSemanticText(t));
    const normSynonyms = (art.synonyms || []).map((s) => normalizeSemanticText(s));

    if (normQuery === normTitle) score += 35;
    else if (normTitle.length > 6 && normQuery.includes(normTitle)) score += 24;
    else if (normQuery.length > 6 && normTitle.includes(normQuery)) score += 18;

    for (const syn of normSynonyms) {
      if (!syn) continue;
      if (normQuery === syn) score += 32;
      else if (normQuery.includes(syn) || (syn.length > 6 && syn.includes(normQuery))) score += 20;
    }

    for (const tag of normTags) {
      if (tag && expandedTokens.has(tag)) score += 8;
    }

    if (normCat && expandedTokens.has(normCat)) score += 4;

    const titleWordSet = new Set(tokenizeSemantic(art.title));
    const contentWordSet = new Set(tokenizeSemantic(art.content));
    let titleTokenMatches = 0;
    let contentTokenMatches = 0;
    for (const tok of queryTokens) {
      if (titleWordSet.has(tok)) titleTokenMatches++;
      if (contentWordSet.has(tok)) contentTokenMatches++;
    }
    score += titleTokenMatches * 6 + Math.min(contentTokenMatches, 6) * 2;

    if (art.source_type === 'MANUAL') score += 2; // Slight priority to Admin-curated official answers

    if (!bestKnowledge || score > bestKnowledge.score) {
      bestKnowledge = { article: art, score };
    }
  }

  // Prioritize high-confidence Admin Knowledge Base match over generic overview
  if (bestKnowledge && bestKnowledge.score >= 16) {
    const art = bestKnowledge.article;
    art.hit_count = (art.hit_count || 0) + 1;

    // If an intent matched even stronger and isn't just greeting, compare carefully
    if (!bestIntent || bestKnowledge.score >= bestIntent.score || bestIntent.intent.id === 'overview_and_greetings') {
      return {
        reply: `Bonjour **${userNameGreeting}**.\n\n### ${art.title}\n\n${art.content}`,
        requires_auth: false,
        requires_human_review: false,
        is_cached: true,
        tokens_saved: 450,
        suggested_chips:
          art.tags && art.tags.length > 0
            ? art.tags.slice(0, 3).map((t) => `💡 ${t}`)
            : ['🔓 Voir le catalogue', '💳 Comment recharger mon solde ?'],
        rag_used: [art.title],
        matched_article: art,
      };
    }
  }

  // Serve matched A-to-Z Site Intent
  if (bestIntent && bestIntent.score >= 9) {
    return {
      reply: bestIntent.intent.buildReply(),
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: bestIntent.intent.chips,
      rag_used: [bestIntent.intent.title],
    };
  }

  // Secondary Knowledge Base match if moderate-high score
  if (bestKnowledge && bestKnowledge.score >= 12) {
    const art = bestKnowledge.article;
    art.hit_count = (art.hit_count || 0) + 1;
    return {
      reply: `Bonjour **${userNameGreeting}**.\n\n### ${art.title}\n\n${art.content}`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: ['💡 Comment fonctionne le site ?', '📞 Parler à un conseiller humain'],
      rag_used: [art.title],
      matched_article: art,
    };
  }

  // Fallback for general pricing mention without matching specific service
  if (asksForPricingOrServices) {
    const sample = servicesList.slice(0, 5);
    const lines = sample
      .map((s) => `- **${s.name}** : **${formatXofUsd(s.priceXOF, rate)}** *(Délai : ${s.estimatedTime})*`)
      .join('\n');
    return {
      reply: `Bonjour **${userNameGreeting}**.\n\nVoici un aperçu des tarifs en direct sur notre catalogue (1 USD = ${rate} XOF) :\n\n${lines}\n\n*(Les comptes **Technicien PRO** bénéficient de **-${techDiscount}%** automatiques sur tout le catalogue.)* Précisez la marque ou le type d'opération (ex. Samsung FRP, iPhone, Xiaomi, UnlockTool) pour un tarif exact !`,
      requires_auth: false,
      requires_human_review: false,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '🔑 Prix UnlockTool & Chimera',
        '🔍 Vérifier gratuitement un IMEI',
        '💼 Programme Technicien PRO (-15%)',
      ],
      rag_used: ['Grille Tarifaire Live'],
    };
  }

  // =========================================================================
  // 10. CUSTOM OR SECONDARY EXPRESSION MATCH (WHEN NO OTHER QUESTION MATCHED)
  // =========================================================================
  if (matchedExpr && (matchedExpr.rule.category === 'CUSTOM' || matchedExpr.remainingTokenCount <= 1)) {
    return buildExpressionResult(matchedExpr);
  }

  // =========================================================================
  // 11. PURE HOSTILITY / INSULT WITHOUT SPECIFIC QUESTION OR UNKNOWN QUESTION
  // =========================================================================
  if (hostilityDetected && queryTokens.length <= 2) {
    return {
      reply: `${buildPoliteDeescalationPreamble(lang, userNameGreeting)}\n\nVotre satisfaction et votre sérénité sont notre priorité absolue :\n- Si une opération ou un paiement vous pose souci, partagez simplement votre **numéro de commande**, votre **IMEI** ou décrivez la situation : je vérifierai cela avec vous immédiatement.\n- En cas d'échec ou de rejet serveur, notre **Garantie 100 % Remboursé** recrédite intégralement votre portefeuille sans aucun frais.\n\nSouhaitez-vous vérifier une commande en cours ou être mis en relation directe avec notre Administrateur Superviseur ?`,
      requires_auth: false,
      requires_human_review: true,
      hostility_detected: true,
      is_cached: true,
      tokens_saved: 450,
      suggested_chips: [
        '📦 Statut de ma dernière commande',
        '🛡️ Politique de remboursement 100%',
        '📞 Parler à l’Administrateur / Conseiller',
      ],
      rag_used: ['Désescalade Courtoise & Support Prioritaire'],
    };
  }

  // AUTO-LEARNING ESCALATION TO ADMIN ALERT & REVIEW QUEUE (NEVER INVENT ANSWERS!)
  const cleanQuestion = userMessage.trim();
  if (cleanQuestion.length >= 4) {
    const alreadyQueued = pendingAdminReviews.some(
      (r) => !r.answered && normalizeSemanticText(r.userQuestion) === normQuery
    );
    if (!alreadyQueued) {
      pendingAdminReviews.unshift({
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userQuestion: cleanQuestion,
        timestamp: new Date().toISOString(),
        answered: false,
      });
    }
  }

  return finalize({
    reply: translateStatic(lang, {
      fr: `Bonjour **${userNameGreeting}**.\n\nPar souci d'exactitude et de sérieux professionnel, je ne souhaite rien inventer sur votre demande (« *${cleanQuestion}* ») car elle nécessite une vérification spécifique de notre Superviseur.\n\n🔔 **Alerte transmise en direct à l'Administrateur** : Il voit votre discussion et peut intervenir ici même (ou vous répondre dès son retour). Votre message reste enregistré dans ce fil de discussion.\n\nEn attendant, je reste disponible pour vos diagnostics IMEI, tarifs officiels, licences ou paiements (${platformSettings.supportPhone}).`,
      en: `Hello **${userNameGreeting}**.\n\nTo remain 100% accurate and never guess or invent details regarding ("*${cleanQuestion}*"), I have just sent an **instant alert to our Administrator Supervisor** so they can respond directly in this chat.\n\nWhile they reply, feel free to ask me about IMEI diagnostics, official services, licenses, or payments (${platformSettings.supportPhone}).`,
    }),
    requires_auth: false,
    requires_human_review: true,
    is_unknown_question: true,
    is_cached: false,
    tokens_saved: 0,
    suggested_chips: [
      '💡 Comment fonctionne le site ?',
      '🔓 Tarifs déblocage & licences',
      '💳 Comment recharger mon solde ?',
      '📞 Contacter le Conseiller en direct',
    ],
    rag_used: [],
  });
}

// ============================================================================
// AUTOMATIC ADMIN REPLY ANALYZER (LEARNS FROM LIVE OR OFFLINE INTERVENTIONS)
// ============================================================================

export function analyzeAdminReplyForKnowledge(
  userQuestion: string,
  adminReply: string,
  existingKnowledge: KnowledgeArticle[]
): AdminReplyAnalysis {
  const cleanQ = (userQuestion || '').trim();
  const cleanA = (adminReply || '').trim();

  if (cleanQ.length < 6 || cleanA.length < 25) {
    return {
      reusable: false,
      reason: 'Réponse courte ou salutation ponctuelle (non ajoutée à la base globale).',
      extractedKeywords: [],
    };
  }

  // Privacy Guard: Never store personal emails, balances, phone numbers, or specific order IDs/IMEIs in shared KB
  const containsEmail = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i.test(`${cleanQ} ${cleanA}`);
  const containsOrderOrImei = /\b(ord(?:_soft)?_[a-z0-9_]+|\d{14,15})\b/i.test(`${cleanQ} ${cleanA}`);
  const containsPersonalBalance = /(votre solde|solde actuel|crédité sur votre compte|recrédité)/i.test(cleanA) && /\d+\s*xof/i.test(cleanA);

  if (containsEmail || containsOrderOrImei || containsPersonalBalance) {
    return {
      reusable: false,
      reason: 'Contient des informations personnelles liées à un compte précis (isolée par confidentialité).',
      extractedKeywords: [],
    };
  }

  const combinedTokens = Array.from(
    new Set([...tokenizeSemantic(cleanQ), ...tokenizeSemantic(cleanA)])
  ).slice(0, 10);

  if (combinedTokens.length < 2) {
    return {
      reusable: false,
      reason: 'Pas assez de mots-clés techniques exploitables.',
      extractedKeywords: combinedTokens,
    };
  }

  const normAll = normalizeSemanticText(`${cleanQ} ${cleanA}`);
  let category = 'Procédures & Support Admin';
  if (normAll.includes('edl') || normAll.includes('schema') || normAll.includes('testpoint') || normAll.includes('pinout')) {
    category = 'Schémas & TestPoints EDL';
  } else if (normAll.includes('unlocktool') || normAll.includes('chimera') || normAll.includes('licence') || normAll.includes('windows') || normAll.includes('cid')) {
    category = 'Licences & Outils Atelier';
  } else if (normAll.includes('feexpay') || normAll.includes('crypto') || normAll.includes('usdt') || normAll.includes('recharg') || normAll.includes('rembours')) {
    category = 'Paiements & Garanties';
  } else if (normAll.includes('frp') || normAll.includes('icloud') || normAll.includes('nck') || normAll.includes('imei') || normAll.includes('debloc')) {
    category = 'Déblocage GSM & IMEI';
  }

  const normQ = normalizeSemanticText(cleanQ);
  const existing = existingKnowledge.find(
    (k) =>
      k.category !== 'SYSTEM_CONFIG' &&
      (normalizeSemanticText(k.title) === normQ ||
        (k.synonyms || []).some((s) => normalizeSemanticText(s) === normQ))
  );

  if (existing) {
    existing.content = cleanA;
    existing.tags = Array.from(new Set([...(existing.tags || []), ...combinedTokens])).slice(0, 8);
    existing.synonyms = Array.from(new Set([...(existing.synonyms || []), cleanQ])).slice(0, 8);
    existing.verified = true;
    return {
      reusable: true,
      reason: 'Réponse analysée et mise à jour sur la fiche de connaissance existante pour les prochains clients.',
      extractedKeywords: combinedTokens,
      category: existing.category,
      article: existing,
    };
  }

  const newArticle: KnowledgeArticle = {
    id: `kb_adm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: cleanQ.length > 85 ? `${cleanQ.slice(0, 82)}...` : cleanQ,
    category,
    content: cleanA,
    tags: combinedTokens.slice(0, 6),
    synonyms: [cleanQ],
    created_at: new Date().toISOString(),
    verified: true,
    source_type: 'AI_LEARNED',
    source_name: 'Analyse Automatique Réponse Admin',
    hit_count: 0,
  };

  return {
    reusable: true,
    reason: `Réponse analysée (${combinedTokens.length} mots-clés extraits) et enregistrée dans la Base de Connaissances (${category}).`,
    extractedKeywords: combinedTokens,
    category,
    article: newArticle,
  };
}

// ============================================================================
// PROACTIVE BEHAVIORAL ORIENTATION ENGINE (TRACKING -> ACTIONABLE GUIDANCE)
// ============================================================================

export function computeProactiveGuidance(
  behavior: UserBehaviorSession,
  settings: PlatformSettings
): ProactiveGuidance | null {
  const cryptoBonus = typeof settings.cryptoBonusPercent === 'number' ? settings.cryptoBonusPercent : 3;
  const techDiscount = settings.technicianDiscountPercent || 15;
  const isTech = behavior.userRole === 'technician' || behavior.userRole === 'admin' || behavior.userRole === 'manager';

  if (behavior.abandonedIntent?.type === 'RECHARGE') {
    return {
      id: `guid_rech_${behavior.sessionId}`,
      title: 'Finalisez votre recharge en 10 secondes',
      message: `Mobile Money (MTN, Moov, Orange, Wave), Carte Bancaire ou Crypto USDT${cryptoBonus > 0 ? ` (+${cryptoBonus}% offerts)` : ''} : je peux vous guider étape par étape.`,
      ctaLabel: 'Ouvrir Portefeuille',
      openWallet: true,
      chatPrompt: 'Comment recharger mon solde rapidement ?',
      urgency: 'opportunity',
    };
  }

  if (behavior.abandonedIntent?.type === 'ORDER') {
    const adv = settings.advantageSettings;
    const dropoffEnabled = adv?.behavioralDropoffCouponEnabled !== false;
    const dropoffCode = adv?.behavioralDropoffCouponCode || 'NEXTGEN2026';
    return {
      id: `guid_ord_${behavior.sessionId}`,
      title: dropoffEnabled
        ? `Offre dédiée : code ${dropoffCode} sur votre commande`
        : 'Besoin d’un avis technique avant de commander ?',
      message: dropoffEnabled
        ? `Vous avez consulté « ${behavior.abandonedIntent.label} ». Utilisez le code promo ${dropoffCode} avant validation (Garantie 100 % Remboursé incluse).`
        : `Vous avez consulté « ${behavior.abandonedIntent.label} ». Chaque commande bénéficie de la Garantie 100 % Remboursé en cas de rejet serveur.`,
      ctaLabel: 'Demander au Conseiller',
      chatPrompt: dropoffEnabled
        ? `Donne-moi des détails pour ${behavior.abandonedIntent.label} et comment utiliser le code ${dropoffCode}`
        : `Donne-moi des détails et la compatibilité pour ${behavior.abandonedIntent.label}`,
      urgency: 'assistance',
    };
  }

  if (behavior.lastCheckedImei?.model && (behavior.currentPage === 'client_imei' || behavior.currentPage === 'tech_imei' || behavior.currentPage === 'home')) {
    return {
      id: `guid_imei_${behavior.sessionId}`,
      title: `Appareil détecté : ${behavior.lastCheckedImei.brand || ''} ${behavior.lastCheckedImei.model}`,
      message: 'Votre numéro IMEI est identifié. Passez directement au service de déblocage compatible ou demandez un audit GSX/FMI.',
      ctaLabel: 'Voir Services Compatibles',
      targetTab: isTech ? 'tech_services' : 'client_services',
      chatPrompt: `Quel déblocage recommandes-tu pour ${behavior.lastCheckedImei.brand || ''} ${behavior.lastCheckedImei.model} ?`,
      urgency: 'opportunity',
    };
  }

  if (behavior.currentPage === 'rentals' || behavior.currentPage === 'client_rentals' || behavior.currentPage === 'tech_rentals') {
    const rentalEnabled = settings.advantageSettings?.licenseRentalEnabled !== false;
    if (rentalEnabled) {
      return {
        id: `guid_rent_${behavior.sessionId}`,
        title: 'Location Express dès 10 minutes — Chrono au 1er clic',
        message: 'Préparez vos câbles et pilotes USB avec la liste Pre-Flight : le chronomètre ne démarre qu’au lancement effectif de votre session.',
        ctaLabel: 'Guide Location 10m–7j',
        targetTab: 'tutorials',
        chatPrompt: 'Comment louer UnlockTool ou TSM pour 10, 20 ou 30 minutes ?',
        urgency: 'opportunity',
      };
    }
  }

  if (behavior.currentPage === 'software_licenses' || behavior.currentPage === 'client_software_licenses' || behavior.currentPage === 'tech_software_licenses') {
    return {
      id: `guid_lic_${behavior.sessionId}`,
      title: 'Louer à la session ou acheter à l’année',
      message: `Besoin d'UnlockTool, Chimera ou Pandora pour une seule intervention ? Louez dès 10 min dans Location de Licences, ou achetez votre clé définitive ici.`,
      ctaLabel: 'Voir Locations 10m–7j',
      targetTab: isTech ? 'tech_rentals' : 'client_rentals',
      chatPrompt: 'Quelles licences logicielles sont disponibles en location courte durée ?',
      urgency: 'info',
    };
  }

  if (behavior.currentPage === 'client_schematics' || behavior.currentPage === 'tech_downloads') {
    const freeQuota = settings.free_edl_downloads_per_month ?? 1;
    return {
      id: `guid_edl_${behavior.sessionId}`,
      title: isTech ? 'Accès Atelier PRO Illimité Actif' : `${freeQuota} Schéma EDL Gratuit / Mois Inclus`,
      message: isTech
        ? 'Votre compte PRO accède gratuitement à tous les TestPoints EDL 9008, Pinouts ISP et pilotes.'
        : `Téléchargez votre schéma gratuit du mois ou passez en Technicien PRO (-${techDiscount}%) pour un accès illimité.`,
      ctaLabel: 'Aide TestPoint EDL',
      chatPrompt: 'Comment trouver le TestPoint EDL 9008 et forcer le port Qualcomm ?',
      urgency: 'info',
    };
  }

  if (behavior.eventCount >= 3 && behavior.currentPage !== 'client_support' && behavior.currentPage !== 'tech_assistant') {
    return {
      id: `guid_nav_${behavior.sessionId}`,
      title: 'Besoin d’être orienté sur la plateforme ?',
      message: 'Consultez nos guides illustrés pas à pas ou posez directement votre question au Conseiller Technicien 24/7.',
      ctaLabel: 'Ouvrir le Guide A–Z',
      targetTab: 'tutorials',
      chatPrompt: 'Oriente-moi selon ce que je viens de consulter sur le site.',
      urgency: 'info',
    };
  }

  return null;
}

