import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  User, 
  ShieldCheck, 
  CheckCircle2,
  Headphones, 
  Sparkles, 
  Clock, 
  AlertTriangle, 
  BookOpen, 
  Zap,
  LogIn,
  Activity,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { UserProfile, ChatMessage } from '../types';
import { api } from '../services/api';
import { useTranslation } from '../i18n/LanguageContext';
import { getVisitorSessionId, resetVisitorSessionOnLogout, trackUserEvent } from '../services/tracker';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface ChatBotProps {
  user: UserProfile | null;
  orderCount?: number;
  initialPrompt?: string;
  onOpenAuth?: () => void;
  currentPage?: string;
  lastAction?: string;
}

export const ChatBot: React.FC<ChatBotProps> = ({ 
  user, 
  orderCount = 0, 
  initialPrompt, 
  onOpenAuth,
  currentPage = 'Accueil / Catalogue',
  lastAction = 'Navigation générale'
}) => {
  const { t, language } = useTranslation();
  const isGuest = !user || user.id === 'usr_guest';

  const [cryptoBonusPercent, setCryptoBonusPercent] = useState<number>(3);

  useEffect(() => {
    api.getPlatformSettings()
      .then(s => {
        if (typeof s.cryptoBonusPercent === 'number') {
          setCryptoBonusPercent(s.cryptoBonusPercent);
        }
      })
      .catch(console.error);
  }, []);

  // Session timer tracking
  const [sessionStartTime] = useState<number>(Date.now());
  const [sessionMinutes, setSessionMinutes] = useState<number>(1);
  const [pendingGuestQuestion, setPendingGuestQuestion] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.max(1, Math.floor((Date.now() - sessionStartTime) / 60000));
      setSessionMinutes(elapsed);
    }, 30000);
    return () => clearInterval(timer);
  }, [sessionStartTime]);

  const getWelcomeText = (lang: string, bonus: number) => {
    const bonusTag = bonus > 0 ? `(+${bonus}% bonus)` : '';
    const bonusTagFr = bonus > 0 ? `(+${bonus}% bonus offert)` : '';

    if (lang === 'en') {
      return isGuest
        ? `Hello and warm welcome to **NextGenUnlockGSM 2026**! 👋\n\nI am your **Online Technical Advisor** developed by **Genius Box**.\nI have real-time knowledge of our entire platform: official **manufacturer unlocks**, workshop **software licenses** (UnlockTool, Chimera, etc.), our factory **schematics database**, and secure payments via **Mobile Money, Cards, and Web3 Crypto USDT ${bonusTag}**.\n\n*Note: You are currently browsing as a Guest. For inquiries regarding personal accounts or order status, I will guide you to sign in securely.*`
        : `Hello **${user?.name}**! 👋\n\nGlad to assist you in your **NextGenUnlockGSM 2026** workspace.\nYour current role: **${
            user?.role === 'admin' 
              ? 'Super Administrator' 
              : user?.role === 'manager' 
                ? 'Manager Admin' 
                : user?.role === 'technician' 
                  ? 'PRO Workshop Technician (-15% discount applied)' 
                  : 'Standard Client'
          }**.\nAvailable balance: **${(user?.wallet_balance || 0).toLocaleString('en-US')} XOF** (${orderCount} active order(s)).\n\nHow can I help you today (IMEI status, tool license order, EDL 9008 testpoint protocol, or wallet top-up via Mobile Money / Crypto USDT ${bonusTag})?`;
    }
    if (lang === 'es') {
      return isGuest
        ? `¡Hola y bienvenido a **NextGenUnlockGSM 2026**! 👋\n\nSoy su **Asesor Técnico en Línea** desarrollado por **Genius Box**.\nConozco toda la plataforma: **desbloqueos oficiales de fabricantes**, **licencias de software de taller** (UnlockTool, Chimera, etc.), **esquemas de fábrica** y pagos seguros vía **Mobile Money, Tarjetas y Cripto USDT ${bonusTag}**.\n\n*Nota: Está en modo visitante invitado.*`
        : `¡Hola **${user?.name}**! 👋\n\nUn placer asistirle en su espacio **NextGenUnlockGSM 2026**.\nRol: **${user?.role}** | Saldo disponible: **${(user?.wallet_balance || 0).toLocaleString()} XOF**.\n\n¿En qué puedo ayudarle hoy (recarga de saldo en MoMo/Cripto ${bonusTag}, licencias, IMEI)?`;
    }
    if (lang === 'pt') {
      return isGuest
        ? `Olá e seja bem-vindo ao **NextGenUnlockGSM 2026**! 👋\n\nSou seu **Consultor Técnico Online** desenvolvido pela **Genius Box**.\nConheço toda a plataforma: **desbloqueios oficiais por IMEI**, **licenças de software de oficina** (UnlockTool, Chimera, etc.), **esquemas de fábrica** e pagamentos via **Mobile Money, Cartões e Cripto USDT ${bonusTag}**.\n\n*Nota: Você está como visitante convidado.*`
        : `Olá **${user?.name}**! 👋\n\nPrazer em ajudá-lo no seu espaço **NextGenUnlockGSM 2026**.\nSaldo disponível: **${(user?.wallet_balance || 0).toLocaleString()} XOF**.\n\nComo posso ajudar hoje (recarga MoMo/Cripto ${bonusTag}, licenças, IMEI)?`;
    }
    if (lang === 'ar') {
      return isGuest
        ? `مرحباً بكم في **NextGenUnlockGSM 2026**! 👋\n\nأنا **مستشارك التقني الذكي**.\nلدي دراية كاملة بجميع خدمات الموقع: **فتح الشبكات الرسمي عبر IMEI**، **تراخيص برامج الصيانة** (UnlockTool، Chimera)، **مخططات الهواتف ونقاط فحص EDL 9008**، والدفع الآمن عبر **Mobile Money والبطاقات والعملات المشفرة Crypto USDT ${bonusTag}**.\n\n*ملاحظة: أنت تتصفح حالياً كزائر.*`
        : `مرحباً **${user?.name}**! 👋\n\nيسعدني مساعدتك في حسابك **NextGenUnlockGSM 2026**.\nرصيدك المتاح: **${(user?.wallet_balance || 0).toLocaleString()} XOF**.\n\nكيف يمكنني مساعدتك اليوم؟`;
    }

    // Default French
    return isGuest
      ? `Bonjour et chaleureuse bienvenue sur **NextGenUnlockGSM 2026** ! 👋\n\nJe suis votre **Conseiller Technique en Ligne** développé par **Genius Box**.\nJe connais en direct l'intégralité du site : notre catalogue de **déblocages constructeurs**, nos **licences logicielles d'atelier** (UnlockTool, Chimera, etc.), notre **schémathèque d'usine**, et nos procédures de paiement sécurisé via **Mobile Money, Cartes Bancaires et Crypto USDT ${bonusTagFr}**.\n\n*Note : Vous êtes actuellement en mode Visiteur Invité. Pour toute question sur un compte ou le suivi de vos commandes, je vous guiderai vers une connexion sécurisée.*`
      : `Bonjour **${user?.name || 'Client'}** ! 👋\n\nRavi de vous accompagner sur votre espace **NextGenUnlockGSM 2026**.\nVotre statut actuel : **${
          user?.role === 'admin' 
            ? 'Super Administrateur' 
            : user?.role === 'manager' 
              ? 'Admin Responsable' 
              : user?.role === 'technician' 
                ? 'Technicien Atelier PRO (-15% appliqué)' 
                : 'Client Standard'
        }**.\nSolde disponible : **${(user?.wallet_balance || 0).toLocaleString('fr-FR')} XOF** (${orderCount} commande(s) active(s)).\n\nComment puis-je vous assister aujourd'hui (statut d'un IMEI, commande de licence d'atelier, protocole testpoint EDL 9008 ou recharge par Mobile Money / Crypto USDT ${bonusTagFr}) ?`;
  };

  const getSuggestedChips = (bonus: number) => {
    const bonusTag = bonus > 0 ? `(+${bonus}% bonus)` : '';
    const bonusTagOffert = bonus > 0 ? `(+${bonus}% bonus offert)` : '';

    return isGuest ? [
      "Comment fonctionne le site ?",
      `Payer en Crypto USDT ${bonusTag} ou Mobile Money ?`,
      "Quelles sont les licences disponibles ?",
      "Quels sont vos tarifs de déblocage ?",
      "Se connecter à mon compte"
    ] : [
      "Quel est le statut de ma dernière commande ?",
      `Recharger en Crypto USDT ${bonusTagOffert}`,
      "Recharger par Mobile Money (MTN, Moov, Orange, Wave)",
      "Licence UnlockTool 3 mois",
      "Parler à un conseiller humain"
    ];
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      sender: 'ai',
      text: getWelcomeText(language, cryptoBonusPercent),
      timestamp: new Date().toISOString(),
      suggested_chips: getSuggestedChips(cryptoBonusPercent)
    }
  ]);

  // Update welcome message if language or cryptoBonusPercent changed
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'msg_welcome') {
        return [{
          ...prev[0],
          text: getWelcomeText(language, cryptoBonusPercent),
          suggested_chips: getSuggestedChips(cryptoBonusPercent)
        }];
      }
      return prev;
    });
  }, [language, cryptoBonusPercent]);

  const [sessionId, setSessionId] = useState<string>(() => getVisitorSessionId());
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isHumanHandover, setIsHumanHandover] = useState(false);
  const [agentName, setAgentName] = useState('Supervision Admin & Support GSM');
  const [ragSources, setRagSources] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const initialPromptSentRef = useRef<string | null>(null);
  const previousUserRef = useRef<string | null>(user?.id || null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Track Chat Open once
  useEffect(() => {
    trackUserEvent('CHAT_OPENED', {
      page: currentPage,
      pageLabel: currentPage,
      actionLabel: 'Ouverture Conseiller 24/7',
    });
  }, []);

  // Poll server session every 3.5s for live & offline Admin replies
  useEffect(() => {
    let active = true;
    const syncSessionFromServer = async () => {
      try {
        const { session } = await api.getChatSession(sessionId);
        if (!active || !session) return;

        setIsHumanHandover(session.status === 'ADMIN_LIVE');

        if (session.messages && session.messages.length > 0) {
          setMessages((prev) => {
            const knownTexts = new Set(prev.map((m) => `${m.sender}::${m.text}`));
            const newAdminOrSystemMsgs: ChatMessage[] = [];

            for (const sm of session.messages) {
              if (sm.sender === 'admin_human') {
                const key = `admin_human::${sm.text}`;
                if (!knownTexts.has(key) && !prev.some((m) => m.id === sm.id)) {
                  newAdminOrSystemMsgs.push({
                    id: sm.id,
                    sender: 'admin_human',
                    senderName: sm.senderName || 'Administrateur NextGen',
                    text: sm.text,
                    timestamp: sm.timestamp,
                  });
                }
              }
            }

            if (newAdminOrSystemMsgs.length === 0) return prev;
            return [...prev, ...newAdminOrSystemMsgs];
          });
        }
      } catch {
        // silent poll
      }
    };

    syncSessionFromServer();
    const timer = setInterval(syncSessionFromServer, 3500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [sessionId]);

  // Handle external initial prompt
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim() && initialPromptSentRef.current !== initialPrompt) {
      initialPromptSentRef.current = initialPrompt;
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  // Detect login & logout transitions cleanly
  useEffect(() => {
    const currentUserId = user?.id || null;
    if (previousUserRef.current === null && currentUserId && currentUserId !== 'usr_guest') {
      // User just logged in!
      const loginNotificationMsg: ChatMessage = {
        id: `msg_login_sync_${Date.now()}`,
        sender: 'system',
        text: `Connexion détectée avec succès ! Ravi de vous retrouver, **${user?.name || 'Client'}** (${
          user?.role === 'technician' ? 'Technicien Atelier PRO - Remise -15%' : (user?.role || 'CLIENT').toUpperCase()
        }). Vos données personnelles et votre solde (${(user?.wallet_balance || 0).toLocaleString('fr-FR')} XOF) sont isolés et synchronisés en direct.`,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, loginNotificationMsg]);

      // If user had an unanswered account question while guest, automatically resolve it!
      if (pendingGuestQuestion) {
        const questionToResolve = pendingGuestQuestion;
        setPendingGuestQuestion(null);
        setTimeout(() => {
          handleSend(questionToResolve);
        }, 600);
      }
    } else if (previousUserRef.current && previousUserRef.current !== 'usr_guest' && !currentUserId) {
      // User logged out: reset thread & visitor session so no personal account data stays visible
      setPendingGuestQuestion(null);
      setIsHumanHandover(false);
      setRagSources([]);
      const freshSession = resetVisitorSessionOnLogout();
      setSessionId(freshSession);
      setMessages([
        {
          id: 'msg_welcome',
          sender: 'ai',
          text: getWelcomeText(language, cryptoBonusPercent),
          timestamp: new Date().toISOString(),
          suggested_chips: getSuggestedChips(cryptoBonusPercent),
        },
      ]);
    }
    previousUserRef.current = currentUserId;
  }, [user]);

  const handleSend = async (textToSend?: string) => {
    const messageText = textToSend || input;
    if (!messageText.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      sender: 'user',
      text: messageText.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages.slice(-5).map(m => ({
        role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
        text: m.text,
      }));

      const data = await api.sendChatMessage({
        message: messageText,
        sessionId,
        conversationHistory: historyPayload,
        isGuest,
        userId: user?.id,
        userRole: user?.role,
        userName: user?.name,
        userEmail: user?.email,
        currentPage,
        sessionDurationMinutes: sessionMinutes,
        sessionStartedAt: new Date(sessionStartTime).toISOString(),
        lastAction,
        language,
      });

      if (data.sessionId && data.sessionId !== sessionId) {
        setSessionId(data.sessionId);
      }

      if (data.admin_live_active) {
        setIsHumanHandover(true);
      }

      // If response requires authentication, remember the pending question
      if (data.requires_auth) {
        setPendingGuestQuestion(messageText);
      }

      const aiMsg: ChatMessage = {
        id: `msg_ai_${Date.now()}`,
        sender: data.admin_live_active ? 'system' : 'ai',
        text: data.reply,
        timestamp: data.timestamp,
        requires_human_review: data.requires_human_review,
        requires_auth: data.requires_auth,
        suggested_chips: data.suggested_chips,
        is_cached: data.is_cached,
        cached_source: data.cached_source,
        tokens_saved: data.tokens_saved,
      };

      setMessages((prev) => [...prev, aiMsg]);

      if (data.rag_used && data.rag_used.length > 0) {
        setRagSources(data.rag_used);
      }

      if (data.requires_human_review && !data.admin_live_active) {
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `msg_sys_${Date.now()}`,
              sender: 'system',
              text: "Votre question a été transmise automatiquement à l'Administrateur en priorité. Vous pouvez aussi demander une intervention directe ci-contre.",
              timestamp: new Date().toISOString(),
              is_handover: true,
            }
          ]);
        }, 450);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_err_${Date.now()}`,
          sender: 'ai',
          text: `Désolé ${user?.name || 'cher visiteur'}, une micro-coupure réseau est survenue. Vos données restent sécurisées. Veuillez réitérer votre question.`,
          timestamp: new Date().toISOString(),
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleHandover = async () => {
    setLoading(true);
    try {
      const res = await api.requestHumanHandover('Demande manuelle utilisateur', sessionId);
      setIsHumanHandover(true);
      setAgentName(res.agent_name);

      setMessages((prev) => [
        ...prev,
        {
          id: `msg_handover_${Date.now()}`,
          sender: 'system',
          text: res.message,
          timestamp: res.timestamp,
        }
      ]);
    } catch (e) {
      setIsHumanHandover(true);
    } finally {
      setLoading(false);
    }
  };

  const handleResumeBot = async () => {
    setIsHumanHandover(false);
    try {
      await api.setChatSessionMode(sessionId, 'BOT_ACTIVE');
    } catch {
      // ignore
    }
  };

  const quickPills = isGuest ? [
    "Comment ça fonctionne ?",
    "Quelles sont les licences ?",
    "Comment recharger par Feexpay ?",
    "Politique de remboursement ?",
    "Se connecter",
  ] : [
    "Statut de ma dernière commande",
    "Solde de mon portefeuille",
    "Licence UnlockTool 3 mois",
    "Procédure EDL 9008 Xiaomi",
    "Contacter un conseiller",
  ];

  return (
    <div className="w-full h-[calc(100vh-140px)] min-h-[560px] max-h-[760px] bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl relative">
      {/* Top Telemetry & Identity Banner */}
      <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              isHumanHandover 
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            }`}>
              {isHumanHandover ? <Headphones className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                <span>{isHumanHandover ? agentName : (t('chat.title') || 'Conseiller NextGenUnlockGSM')}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                  {t('chat.agentOnline')}
                </span>
              </h3>
            </div>

            {/* Telemetry bar */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-400 mt-0.5">
              {isGuest ? (
                <span className="flex items-center gap-1 text-amber-400 font-medium">
                  <ShieldAlert className="w-3 h-3" />
                  Mode Visiteur Invité (Non connecté)
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <ShieldCheck className="w-3 h-3" />
                  Connecté : <strong className="text-slate-200">{user?.name || 'Client'}</strong> ({(user?.wallet_balance || 0).toLocaleString('fr-FR')} XOF)
                </span>
              )}
              <span className="text-slate-600 hidden sm:inline">•</span>
              <span className="flex items-center gap-1 text-slate-400 text-[10px]">
                <Activity className="w-2.5 h-2.5 text-sky-400" />
                Session : {sessionMinutes} min
              </span>
              <span className="text-slate-600 hidden sm:inline">•</span>
              <span className="text-slate-400 text-[10px] hidden md:inline truncate max-w-[180px]">
                Page : {currentPage}
              </span>
            </div>
          </div>
        </div>

        {/* Right CTA buttons */}
        <div className="flex items-center gap-2">
          {isGuest && onOpenAuth && (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs transition-colors shadow-sm"
              title="Se connecter ou créer un compte"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Se Connecter</span>
            </button>
          )}

          {!isHumanHandover ? (
            <button
              onClick={handleHandover}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            >
              <Headphones className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Passer à un Conseiller</span>
              <span className="sm:hidden">Humain</span>
            </button>
          ) : (
            <button
              onClick={handleResumeBot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            >
              <Bot className="w-3.5 h-3.5 text-emerald-400" />
              <span>Repasser au Conseiller Auto</span>
            </button>
          )}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const isSystem = msg.sender === 'system';
          const isHuman = msg.sender === 'human_agent';
          const isAdminHuman = msg.sender === 'admin_human';

          if (isSystem) {
            return (
              <div key={msg.id} className="p-3 bg-slate-950/80 border border-emerald-500/30 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                </div>
                {msg.is_handover && !isHumanHandover && (
                  <button
                    onClick={handleHandover}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap transition-colors mt-2 sm:mt-0"
                  >
                    Signaler à l'Admin
                  </button>
                )}
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar Icon */}
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold shadow-sm ${
                isUser 
                  ? 'bg-emerald-500 text-slate-950' 
                  : isAdminHuman
                    ? 'bg-sky-500 text-slate-950'
                    : isHuman
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-emerald-400 border border-slate-700'
              }`}>
                {isUser ? <User className="w-4 h-4" /> : isAdminHuman ? <ShieldCheck className="w-4 h-4" /> : isHuman ? <Headphones className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div className={`max-w-[88%] sm:max-w-[80%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                isUser
                  ? 'bg-emerald-500 text-slate-950 font-medium rounded-tr-none shadow-md'
                  : isAdminHuman
                    ? 'bg-sky-950/60 border border-sky-500/40 text-sky-100 rounded-tl-none shadow-md'
                    : isHuman
                      ? 'bg-amber-950/40 border border-amber-500/40 text-amber-100 rounded-tl-none shadow-md'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-none shadow-md'
              }`}>
                {isAdminHuman && (
                  <div className="mb-1.5 text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                    <span>{msg.senderName || 'Administrateur NextGen'} · Réponse Directe</span>
                  </div>
                )}
                <div className="whitespace-pre-wrap">{msg.text}</div>

                {/* Verified Source Indicator Badge */}
                {!isUser && !isHuman && !isAdminHuman && !isSystem && (
                  <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-400">
                    {msg.is_cached ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Réponse Instantanée Vérifiée</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sky-400 font-medium">
                        <Sparkles className="w-3 h-3 text-sky-400" />
                        <span>Conseiller Technicien 24/7</span>
                      </span>
                    )}
                  </div>
                )}

                {/* Authentication Required Card */}
                {msg.requires_auth && onOpenAuth && (
                  <div className="mt-3.5 p-3 rounded-xl bg-slate-900 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                      <LogIn className="w-4 h-4 text-amber-400 flex-shrink-0" />
                      <span>Connexion requise pour consulter votre compte</span>
                    </div>
                    <button
                      onClick={onOpenAuth}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <span>Se Connecter / S'inscrire</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Suggested Chips under the message */}
                {msg.suggested_chips && msg.suggested_chips.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      💡 Suggestions de questions rapides :
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggested_chips.map((chip, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            const lower = chip.toLowerCase();
                            if ((lower.includes('se connecter') || lower.includes('sign in') || lower.includes('iniciar sesión') || lower.includes('entrar na conta') || chip.includes('تسجيل الدخول')) && onOpenAuth) {
                              onOpenAuth();
                            } else {
                              handleSend(chip);
                            }
                          }}
                          className="text-[11px] bg-slate-900 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 border border-slate-800 hover:border-emerald-500/40 px-2.5 py-1 rounded-lg transition-all text-left flex items-center gap-1 active:scale-95"
                        >
                          <span>{chip}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Human Handover CTA */}
                {msg.requires_human_review && !isHumanHandover && (
                  <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Assistance humaine suggérée
                    </span>
                    <button
                      onClick={handleHandover}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors"
                    >
                      Parler à un Conseiller
                    </button>
                  </div>
                )}

                <div className={`text-[9px] mt-2 flex items-center justify-end gap-1 ${
                  isUser ? 'text-slate-900/70' : 'text-slate-500'
                }`}>
                  <Clock className="w-2.5 h-2.5" />
                  <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-slate-400 text-xs p-2">
            <div className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400">
              <Bot className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="flex items-center gap-1">
              <span className="animate-pulse">Consultation de la mémoire du site et génération de la réponse...</span>
              <div className="flex gap-1 ml-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Verified Knowledge Reference Indicator */}
      {ragSources.length > 0 && (
        <div className="px-4 py-1.5 bg-slate-950/90 border-t border-slate-800 flex items-center gap-2 text-[11px] text-slate-400 overflow-x-auto tab-scrollbar pb-2">
          <BookOpen className="w-3 h-3 text-emerald-400 flex-shrink-0" />
          <span className="font-semibold text-emerald-400 flex-shrink-0">Guides & Procédures d'atelier associés :</span>
          {ragSources.map((src, i) => (
            <span key={i} className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md truncate max-w-[220px] shrink-0">
              {src}
            </span>
          ))}
        </div>
      )}

      {/* Fast Pre-filled Question Pills */}
      <div className="px-3 py-1.5 bg-slate-950/70 border-t border-slate-800/80">
        <ScrollableTabsRow accentColor="emerald" className="!pb-1.5 !pt-0">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mr-1" />
          {quickPills.map((q, idx) => (
            <button
              key={idx}
              onClick={() => {
                if (q === "Se connecter" && onOpenAuth) {
                  onOpenAuth();
                } else {
                  handleSend(q);
                }
              }}
              className="text-[11px] whitespace-nowrap bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 px-2.5 py-1 rounded-lg border border-slate-800 transition-colors flex-shrink-0 active:scale-95"
            >
              {q}
            </button>
          ))}
        </ScrollableTabsRow>
      </div>

      {/* Chat Input Bar */}
      <div className="p-3 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isHumanHandover
                ? "Écrivez votre message à l'ingénieur support en direct..."
                : t('chat.placeholder')
            }
            className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
          />

          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold p-2.5 rounded-xl transition-all shadow-md shadow-emerald-500/20 active:scale-95 flex items-center justify-center"
          >
            <Send className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>
      </div>
    </div>
  );
};
