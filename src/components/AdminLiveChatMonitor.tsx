import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  MessageSquare,
  Bell,
  Send,
  User,
  Bot,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Compass,
  CheckCircle2,
  RefreshCw,
  Search,
  Sparkles,
  BookOpen,
  ArrowLeft,
  Eye,
  Clock,
  Lock,
} from 'lucide-react';
import {
  AdminAlert,
  AdminReplyAnalysis,
  ChatSession,
  ChatSessionStatus,
  UserBehaviorSession,
} from '../types';
import { api } from '../services/api';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AdminLiveChatMonitorProps {
  onAlertsCountChange?: (count: number) => void;
  onNotify?: (notif: {
    type: 'success' | 'error' | 'info' | 'warning';
    title: string;
    message: string;
    badge?: string;
  }) => void;
}

export const AdminLiveChatMonitor: React.FC<AdminLiveChatMonitorProps> = ({
  onAlertsCountChange,
  onNotify,
}) => {
  const [subView, setSubView] = useState<'chats' | 'radar'>('chats');
  const [chats, setChats] = useState<Array<ChatSession & { behaviorSnapshot?: any }>>([]);
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState<number>(0);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'ALL' | 'URGENT' | 'LIVE' | 'USERS' | 'GUESTS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [keepBotActiveAfterReply, setKeepBotActiveAfterReply] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<AdminReplyAnalysis | null>(null);

  // Behavior Analytics state
  const [behaviorData, setBehaviorData] = useState<{
    activeVisitorsCount: number;
    totalTrackedSessions: number;
    sessions: UserBehaviorSession[];
    aggregatedInterests: Array<{ topic: string; score: number }>;
    activePagesCount: Record<string, number>;
    abandonmentStats: { orderAbandonCount: number; rechargeNeedCount: number };
    anticipationInsights: string[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [chatsRes, alertsRes, behaviorRes] = await Promise.all([
        api.getAdminChats(),
        api.getAdminAlerts(),
        api.getAdminBehaviorAnalytics(),
      ]);
      setChats(chatsRes);
      setAlerts(alertsRes.alerts || []);
      setUnreadAlertsCount(alertsRes.unreadCount || 0);
      setBehaviorData(behaviorRes);
      if (onAlertsCountChange) {
        onAlertsCountChange(alertsRes.unreadCount || 0);
      }
      setSelectedSessionId((prev) => {
        if (prev && chatsRes.some((c) => c.sessionId === prev)) return prev;
        return chatsRes.length > 0 ? chatsRes[0].sessionId : null;
      });
    } catch (err) {
      console.error('Erreur supervision chats admin:', err);
    } finally {
      setLoading(false);
    }
  }, [onAlertsCountChange]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 4500);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const selectedChat = chats.find((c) => c.sessionId === selectedSessionId) || null;

  useEffect(() => {
    if (selectedChat) {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedChat?.messages.length, selectedSessionId]);

  const handleOpenAlertSession = async (alert: AdminAlert) => {
    setSubView('chats');
    setSelectedSessionId(alert.sessionId);
    setLastAnalysis(null);
    if (!alert.read) {
      const res = await api.markAdminAlertRead(alert.id);
      setUnreadAlertsCount(res.unreadCount);
      setAlerts((prev) => prev.map((a) => (a.id === alert.id ? { ...a, read: true } : a)));
      if (onAlertsCountChange) onAlertsCountChange(res.unreadCount);
    }
  };

  const handleMarkAllAlertsRead = async () => {
    await api.markAllAdminAlertsRead();
    setUnreadAlertsCount(0);
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    if (onAlertsCountChange) onAlertsCountChange(0);
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChat || !replyText.trim() || sendingReply) return;

    setSendingReply(true);
    try {
      const res = await api.replyToAdminChat(selectedChat.sessionId, {
        text: replyText.trim(),
        keepBotActive: keepBotActiveAfterReply,
      });
      setReplyText('');
      setLastAnalysis(res.analysis);
      setChats((prev) =>
        prev.map((c) => (c.sessionId === selectedChat.sessionId ? { ...c, ...res.session } : c))
      );
      await fetchAll();

      if (onNotify) {
        onNotify({
          type: res.analysis.reusable ? 'success' : 'info',
          title: 'Réponse Admin Envoyée en Direct',
          message: res.analysis.reusable
            ? `Réponse transmise au client et assimilée dans la Base de Connaissances (${res.analysis.category}).`
            : `Réponse transmise au client. ${res.analysis.reason}`,
          badge: res.analysis.reusable ? 'APPRENTISSAGE AUTO' : 'INTERVENTION LIVE',
        });
      }
    } catch (err: any) {
      if (onNotify) {
        onNotify({
          type: 'error',
          title: 'Erreur d\'envoi',
          message: err.message || 'Impossible d\'envoyer la réponse.',
        });
      }
    } finally {
      setSendingReply(false);
    }
  };

  const handleChangeStatus = async (status: ChatSessionStatus) => {
    if (!selectedChat) return;
    try {
      const res = await api.updateAdminChatStatus(selectedChat.sessionId, status);
      setChats((prev) =>
        prev.map((c) => (c.sessionId === selectedChat.sessionId ? { ...c, ...res.session } : c))
      );
      fetchAll();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredChats = chats.filter((c) => {
    if (filterMode === 'URGENT' && c.status !== 'NEEDS_ADMIN_ATTENTION' && c.unreadByAdminCount === 0) {
      return false;
    }
    if (filterMode === 'LIVE' && c.status !== 'ADMIN_LIVE') return false;
    if (filterMode === 'USERS' && c.isGuest) return false;
    if (filterMode === 'GUESTS' && !c.isGuest) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hitName = c.userName.toLowerCase().includes(q);
      const hitEmail = (c.userEmail || '').toLowerCase().includes(q);
      const hitMsg = c.messages.some((m) => m.text.toLowerCase().includes(q));
      return hitName || hitEmail || hitMsg;
    }
    return true;
  });

  const urgentCount = chats.filter(
    (c) => c.status === 'NEEDS_ADMIN_ATTENTION' || c.unreadByAdminCount > 0
  ).length;

  const unresolvedAlerts = alerts.filter((a) => !a.resolved).slice(0, 6);

  const getStatusLabel = (status: ChatSessionStatus) => {
    switch (status) {
      case 'NEEDS_ADMIN_ATTENTION':
        return { text: 'Action Requise', cls: 'text-amber-300 bg-amber-500/15 border-amber-500/30' };
      case 'ADMIN_LIVE':
        return { text: 'Admin Live', cls: 'text-sky-300 bg-sky-500/15 border-sky-500/30' };
      case 'RESOLVED':
        return { text: 'Résolu', cls: 'text-slate-400 bg-slate-800 border-slate-700' };
      default:
        return { text: 'Bot Actif', cls: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' };
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Supervision Header & Sub-Navigation */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-400" />
            <span>Supervision Discussions Live, Alertes & Radar Visiteurs</span>
          </h2>
          <p className="text-xs text-slate-400">
            Consultez toutes les conversations en direct ou passées, intervenez à tout moment (analyse auto pour la Base de Connaissances) et anticipez la demande via le suivi comportemental.
          </p>
        </div>

        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <ScrollableTabsRow accentColor="amber" className="flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSubView('chats')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                subView === 'chats'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Chats & Alertes</span>
              {(urgentCount > 0 || unreadAlertsCount > 0) && (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-mono tabular-nums">
                  {Math.max(urgentCount, unreadAlertsCount)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSubView('radar')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                subView === 'radar'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Radar & Anticipation</span>
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-mono tabular-nums">
                {behaviorData?.activeVisitorsCount ?? 0}
              </span>
            </button>
          </ScrollableTabsRow>

          <button
            type="button"
            onClick={fetchAll}
            className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors shrink-0"
            title="Actualiser"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUBVIEW 1: CHATS LIVE & ALERTES ADMIN                                 */}
      {/* ===================================================================== */}
      {subView === 'chats' && (
        <div className="space-y-4">
          {/* Unresolved Admin Alerts Queue */}
          {unresolvedAlerts.length > 0 && (
            <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>
                    Alertes Automatiques en Attente ({unresolvedAlerts.length}) — Questions inconnues, désescalades ou demandes d'intervention
                  </span>
                </div>
                {unreadAlertsCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAlertsRead}
                    className="text-[11px] font-semibold text-slate-300 hover:text-emerald-400 underline"
                  >
                    Tout marquer lu
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {unresolvedAlerts.map((alt) => (
                  <div
                    key={alt.id}
                    className={`p-3 rounded-xl border bg-slate-950/90 flex flex-col justify-between gap-2 ${
                      !alt.read ? 'border-amber-500/50' : 'border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={`font-bold ${alt.type === 'HOSTILITY_DEESCALATION' ? 'text-rose-400' : 'text-amber-300'}`}>
                          {alt.title}
                        </span>
                        <span className="text-slate-500 font-mono tabular-nums">
                          {new Date(alt.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 line-clamp-2">{alt.message}</p>
                      <div className="text-[10px] text-slate-500">
                        {alt.userName} · {alt.currentPage}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenAlertSession(alt)}
                      className="w-full py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 font-bold text-[11px] transition-colors"
                    >
                      Ouvrir & Répondre
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Split Conversation Inbox & Live Transcript */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
            {/* Left Inbox List */}
            <div className={`lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden ${selectedChat ? 'hidden lg:flex' : 'flex'}`}>
              <div className="p-3 border-b border-slate-800 space-y-2.5 bg-slate-950/60">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un client ou un message..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-100 outline-none"
                  />
                </div>

                <ScrollableTabsRow accentColor="amber" className="gap-1">
                  {[
                    { id: 'ALL', label: `Tous (${chats.length})` },
                    { id: 'URGENT', label: `Urgents (${urgentCount})` },
                    { id: 'LIVE', label: 'Admin Live' },
                    { id: 'USERS', label: 'Inscrits' },
                    { id: 'GUESTS', label: 'Visiteurs' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterMode(tab.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        filterMode === tab.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </ScrollableTabsRow>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80 max-h-[560px]">
                {filteredChats.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                    <MessageSquare className="w-7 h-7 mx-auto text-slate-700" />
                    <p>Aucune discussion enregistrée pour ce filtre.</p>
                  </div>
                ) : (
                  filteredChats.map((chat) => {
                    const lastMsg = chat.messages[chat.messages.length - 1];
                    const statusBadge = getStatusLabel(chat.status);
                    const isSelected = chat.sessionId === selectedSessionId;
                    return (
                      <button
                        key={chat.sessionId}
                        type="button"
                        onClick={() => {
                          setSelectedSessionId(chat.sessionId);
                          setLastAnalysis(null);
                        }}
                        className={`w-full text-left p-3.5 transition-colors hover:bg-slate-800/50 ${
                          isSelected ? 'bg-slate-800/80' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-100 truncate">
                            {chat.userName}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">
                            {new Date(chat.updatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span>{chat.isGuest ? 'Visiteur' : chat.userRole.toUpperCase()}</span>
                          <span>·</span>
                          <span className="truncate">{chat.currentPage}</span>
                        </div>

                        {lastMsg && (
                          <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-1">
                            {lastMsg.sender === 'admin_human' ? 'Admin : ' : lastMsg.sender === 'ai' ? 'Bot : ' : ''}
                            {lastMsg.text}
                          </p>
                        )}

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold ${statusBadge.cls}`}>
                            {statusBadge.text}
                          </span>
                          {chat.unreadByAdminCount > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-rose-500 text-white font-bold font-mono tabular-nums">
                              +{chat.unreadByAdminCount}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Conversation Transcript & Direct Intervention */}
            <div className={`lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden ${!selectedChat ? 'hidden lg:flex' : 'flex'}`}>
              {!selectedChat ? (
                <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-500 space-y-2">
                  <MessageSquare className="w-10 h-10 text-slate-700" />
                  <p className="text-sm font-semibold text-slate-300">Sélectionnez une discussion à superviser</p>
                  <p className="text-xs max-w-md">
                    Toutes les conversations (en cours ou pendant votre absence) apparaissent à gauche. Vos réponses directes sont analysées automatiquement pour enrichir l'agent.
                  </p>
                </div>
              ) : (
                <>
                  {/* Selected User Header & Live Telemetry Strip */}
                  <div className="p-4 border-b border-slate-800 bg-slate-950/70 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedSessionId(null)}
                          className="lg:hidden p-1.5 rounded-lg bg-slate-800 text-slate-200"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold text-xs">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                            <span>{selectedChat.userName}</span>
                            {selectedChat.userEmail && (
                              <span className="text-[11px] font-normal text-slate-400">{selectedChat.userEmail}</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {selectedChat.isGuest ? 'Visiteur non connecté' : `Compte ${selectedChat.userRole}`} · Page : <strong className="text-slate-200">{selectedChat.currentPage}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {selectedChat.status !== 'BOT_ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => handleChangeStatus('BOT_ACTIVE')}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] font-semibold border border-slate-700"
                          >
                            Rendre au Bot
                          </button>
                        )}
                        {selectedChat.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            onClick={() => handleChangeStatus('RESOLVED')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30"
                          >
                            Marquer Résolu
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Behavioral Telemetry Snapshot */}
                    {(selectedChat.behaviorSnapshot || selectedChat.topInterests.length > 0) && (
                      <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1 text-sky-400 font-semibold">
                          <Activity className="w-3.5 h-3.5" />
                          Parcours Live :
                        </span>
                        <span>
                          Dernière action : <strong className="text-slate-200">{selectedChat.behaviorSnapshot?.lastAction || selectedChat.lastAction || 'Consultation'}</strong>
                        </span>
                        {selectedChat.behaviorSnapshot?.lastCheckedImei?.model && (
                          <span>
                            IMEI testé : <strong className="text-emerald-300">{selectedChat.behaviorSnapshot.lastCheckedImei.brand} {selectedChat.behaviorSnapshot.lastCheckedImei.model}</strong>
                          </span>
                        )}
                        {selectedChat.behaviorSnapshot?.abandonedIntent && (
                          <span className="text-amber-300 font-semibold">
                            Hésitation : {selectedChat.behaviorSnapshot.abandonedIntent.label}
                          </span>
                        )}
                        {selectedChat.topInterests.length > 0 && (
                          <span>
                            Intérêts : <strong className="text-slate-200">{selectedChat.topInterests.slice(0, 3).join(', ')}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Conversation Transcript */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px] bg-slate-950/30">
                    {selectedChat.messages.map((m) => {
                      const isUser = m.sender === 'user';
                      const isAdmin = m.sender === 'admin_human';
                      const isSystem = m.sender === 'system';

                      if (isSystem) {
                        return (
                          <div key={m.id} className="text-center text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded-xl px-3 py-2">
                            {m.text}
                          </div>
                        );
                      }

                      return (
                        <div key={m.id} className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isUser
                                ? 'bg-slate-800 text-slate-200 border border-slate-700'
                                : isAdmin
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}
                          >
                            {isUser ? <User className="w-3.5 h-3.5" /> : isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                          </div>

                          <div
                            className={`max-w-[82%] rounded-2xl p-3 text-xs leading-relaxed ${
                              isUser
                                ? 'bg-slate-800 text-slate-100 rounded-tr-none'
                                : isAdmin
                                  ? 'bg-amber-500/15 border border-amber-500/40 text-amber-100 rounded-tl-none'
                                  : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-none'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-1 text-[10px] text-slate-400">
                              <span className="font-bold">
                                {isUser ? selectedChat.userName : isAdmin ? `${m.senderName || 'Admin'} (Direct)` : 'Conseiller Automatisé'}
                              </span>
                              <span className="font-mono tabular-nums">
                                {new Date(m.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            <div className="whitespace-pre-wrap">{m.text}</div>

                            {(m.is_unknown_flagged || m.hostility_flagged || m.analyzed_into_kb) && (
                              <div className="mt-2 pt-1.5 border-t border-slate-800/70 flex flex-wrap gap-2 text-[10px]">
                                {m.is_unknown_flagged && (
                                  <span className="text-amber-300 font-semibold flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />
                                    Question hors base
                                  </span>
                                )}
                                {m.hostility_flagged && (
                                  <span className="text-rose-300 font-semibold flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" />
                                    Hostilité désamorcée poliment
                                  </span>
                                )}
                                {m.analyzed_into_kb && (
                                  <span className="text-emerald-300 font-semibold flex items-center gap-1">
                                    <BookOpen className="w-3 h-3" />
                                    Appris automatiquement en Base de Connaissances
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={transcriptEndRef} />
                  </div>

                  {/* Auto-Analysis Result Banner (after Admin sends a reply) */}
                  {lastAnalysis && (
                    <div
                      className={`mx-4 mt-3 p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                        lastAnalysis.reusable
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300'
                      }`}
                    >
                      {lastAnalysis.reusable ? (
                        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1">
                        <div className="font-bold">
                          {lastAnalysis.reusable
                            ? 'Analyse Automatique : Réponse mémorisée pour les futurs clients'
                            : 'Analyse Automatique : Réponse gardée confidentielle (non généralisée)'}
                        </div>
                        <p className="text-[11px] opacity-90">{lastAnalysis.reason}</p>
                        {lastAnalysis.extractedKeywords.length > 0 && (
                          <div className="text-[10px] text-emerald-300 font-mono">
                            Mots-clés extraits : {lastAnalysis.extractedKeywords.join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Admin Direct Reply Composer */}
                  <form onSubmit={handleSendAdminReply} className="p-4 border-t border-slate-800 bg-slate-950/90 space-y-2.5">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Répondez directement à ce client/visiteur... (Les réponses techniques générales sont analysées et intégrées automatiquement à l'agent)"
                      className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 outline-none resize-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={keepBotActiveAfterReply}
                          onChange={(e) => setKeepBotActiveAfterReply(e.target.checked)}
                          className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500"
                        />
                        <span>Rendre la main au Conseiller Automatisé après l'envoi</span>
                      </label>

                      <button
                        type="submit"
                        disabled={!replyText.trim() || sendingReply}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{sendingReply ? 'Envoi & Analyse...' : 'Envoyer en Direct'}</span>
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SUBVIEW 2: RADAR VISITEURS, TRACKING & ANTICIPATION                   */}
      {/* ===================================================================== */}
      {subView === 'radar' && (
        <div className="space-y-4">
          {/* KPIs Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-semibold">Visiteurs Actifs (10 min)</div>
              <div className="text-2xl font-extrabold text-emerald-400 font-mono tabular-nums mt-1">
                {behaviorData?.activeVisitorsCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Sur le site en direct</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-semibold">Sessions Analysées</div>
              <div className="text-2xl font-extrabold text-slate-100 font-mono tabular-nums mt-1">
                {behaviorData?.totalTrackedSessions ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Parcours mémorisés</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-semibold">Hésitations Commande</div>
              <div className="text-2xl font-extrabold text-amber-400 font-mono tabular-nums mt-1">
                {behaviorData?.abandonmentStats.orderAbandonCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Relances proactives actives</div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-semibold">Besoins Rechargement</div>
              <div className="text-2xl font-extrabold text-sky-400 font-mono tabular-nums mt-1">
                {behaviorData?.abandonmentStats.rechargeNeedCount ?? 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Orientés MoMo / Crypto</div>
            </div>
          </div>

          {/* Anticipation Insights + Aggregated Interests */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Analyse & Anticipation Stratégique</span>
              </h3>
              <div className="space-y-2">
                {(behaviorData?.anticipationInsights || []).map((insight, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{insight}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Sujets les Plus Consultés</span>
              </h3>
              {(!behaviorData || behaviorData.aggregatedInterests.length === 0) ? (
                <p className="text-xs text-slate-500">En attente de navigation utilisateur...</p>
              ) : (
                <div className="space-y-2.5">
                  {behaviorData.aggregatedInterests.map((item) => {
                    const max = behaviorData.aggregatedInterests[0]?.score || 1;
                    const pct = Math.max(10, Math.round((item.score / max) * 100));
                    return (
                      <div key={item.topic} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200 font-medium truncate">{item.topic}</span>
                          <span className="text-slate-400 font-mono tabular-nums">{item.score} pts</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Live Visitors & Users Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Eye className="w-4 h-4 text-sky-400" />
                <span>Parcours Utilisateurs & Visiteurs en Direct</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                {behaviorData?.sessions.length ?? 0} sessions récentes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Utilisateur / Visiteur</th>
                    <th className="py-2.5 px-4 font-semibold">Page Actuelle</th>
                    <th className="py-2.5 px-4 font-semibold">Dernière Action</th>
                    <th className="py-2.5 px-4 font-semibold">Intérêt & IMEI</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Activité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {(!behaviorData || behaviorData.sessions.length === 0) ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Aucune session suivie pour l'instant.
                      </td>
                    </tr>
                  ) : (
                    behaviorData.sessions.map((s) => {
                      const topTopic = Object.entries(s.topInterests).sort((a, b) => b[1] - a[1])[0]?.[0];
                      return (
                        <tr key={s.sessionId} className="hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-100">{s.userName}</div>
                            <div className="text-[11px] text-slate-400">
                              {s.isGuest ? 'Visiteur Invité' : `${s.userRole.toUpperCase()} · ${s.userEmail || ''}`}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-200 font-medium">{s.currentPageLabel || s.currentPage}</td>
                          <td className="py-3 px-4 text-slate-300">{s.lastAction}</td>
                          <td className="py-3 px-4 text-slate-300">
                            {s.lastCheckedImei?.model
                              ? `${s.lastCheckedImei.brand || ''} ${s.lastCheckedImei.model}`
                              : topTopic || 'Exploration générale'}
                            {s.abandonedIntent && (
                              <div className="text-[10px] text-amber-300 mt-0.5">
                                Hésitation : {s.abandonedIntent.label}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right text-slate-400 font-mono tabular-nums">
                            <div>{s.eventCount} évts</div>
                            <div className="text-[10px] flex items-center justify-end gap-1 text-slate-500">
                              <Clock className="w-3 h-3" />
                              {new Date(s.lastEventAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
