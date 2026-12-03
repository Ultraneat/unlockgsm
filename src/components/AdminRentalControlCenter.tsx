import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Clock,
  Cpu,
  ExternalLink,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Unlock,
  Usb,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import {
  MasterLicenseSlot,
  RentalAccessMode,
  RentalDurationTier,
  RentalSecurityAuditLog,
  RentalSession,
  RentalSoftwareOffer,
  UserProfile,
} from '../types';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AdminRentalControlCenterProps {
  currentUser: UserProfile;
  onAddNotification?: (notif: { type: 'success' | 'error' | 'info' | 'warning'; title: string; message: string; badge?: string }) => void;
}

type AdminRentalSubTab = 'POOL_SLOTS' | 'SOFTWARE_DURATIONS' | 'ACTIVE_SESSIONS' | 'SECURITY_AUDIT';

export const AdminRentalControlCenter: React.FC<AdminRentalControlCenterProps> = ({
  currentUser,
  onAddNotification,
}) => {
  const [activeTab, setActiveTab] = useState<AdminRentalSubTab>('POOL_SLOTS');
  const [loading, setLoading] = useState(true);
  const [offers, setOffers] = useState<RentalSoftwareOffer[]>([]);
  const [slots, setSlots] = useState<MasterLicenseSlot[]>([]);
  const [sessions, setSessions] = useState<RentalSession[]>([]);
  const [auditLogs, setAuditLogs] = useState<RentalSecurityAuditLog[]>([]);
  const [stats, setStats] = useState({
    totalTools: 0,
    totalMasterSlots: 0,
    availableSlots: 0,
    cooldownSlots: 0,
    activeSessionsCount: 0,
    totalRevenueXof: 0,
    totalAnnualCostXof: 0,
    netProfitXof: 0,
    abuseBlockedCount: 0,
  });

  // Add Master Slot state
  const [newSlotSoftwareId, setNewSlotSoftwareId] = useState('rent_unlocktool');
  const [newSlotLabel, setNewSlotLabel] = useState('');
  const [newSlotUser, setNewSlotUser] = useState('');
  const [newSlotSecret, setNewSlotSecret] = useState('');
  const [newSlotConcurrency, setNewSlotConcurrency] = useState(1);
  const [newSlotCooldown, setNewSlotCooldown] = useState(360);
  const [newSlotUsbBridge, setNewSlotUsbBridge] = useState(true);
  const [newSlotBridgeHost, setNewSlotBridgeHost] = useState('Relay-BJ-Node07');
  const [newSlotCostXof, setNewSlotCostXof] = useState(35000);
  const [newSlotExpiresAt, setNewSlotExpiresAt] = useState(() =>
    new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
  );
  const [creatingSlot, setCreatingSlot] = useState(false);

  // Edit / Renew existing Master Slot state
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [editSlotForm, setEditSlotForm] = useState<{
    expiresAt: string;
    maxConcurrentSessions: number;
    pcCooldownMinutes: number;
    supportsUsbBridge: boolean;
    annualCostXof: number;
  }>({
    expiresAt: '',
    maxConcurrentSessions: 1,
    pcCooldownMinutes: 360,
    supportsUsbBridge: false,
    annualCostXof: 35000,
  });
  const [savingSlotEdit, setSavingSlotEdit] = useState(false);

  // Add New Duration Tier state per software
  const [newDurLabel, setNewDurLabel] = useState<Record<string, string>>({});
  const [newDurMins, setNewDurMins] = useState<Record<string, number>>({});
  const [newDurPrice, setNewDurPrice] = useState<Record<string, number>>({});
  const [newDurProPrice, setNewDurProPrice] = useState<Record<string, number>>({});
  const [newDurMode, setNewDurMode] = useState<Record<string, RentalAccessMode>>({});

  // Edit existing duration tier inline state
  const [editingDurationKey, setEditingDurationKey] = useState<string | null>(null);
  const [editDurForm, setEditDurForm] = useState<{
    label: string;
    durationMinutes: number;
    priceXOF: number;
    proPriceXOF: number;
    accessMode: RentalAccessMode;
  }>({
    label: '',
    durationMinutes: 30,
    priceXOF: 1000,
    proPriceXOF: 800,
    accessMode: 'CLOUD_USB_BRIDGE',
  });
  const [savingDurEdit, setSavingDurEdit] = useState(false);

  const buildDefaultNewSoftDurations = (): RentalDurationTier[] => [
    { id: 'tpl_10m', label: '10 Minutes Flash', durationMinutes: 10, priceXOF: 450, proPriceXOF: 350, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
    { id: 'tpl_30m', label: '30 Minutes Atelier', durationMinutes: 30, priceXOF: 1000, proPriceXOF: 800, accessMode: 'CLOUD_USB_BRIDGE', isPopular: true, isActive: true },
    { id: 'tpl_1h', label: '1 Heure USB Cloud', durationMinutes: 60, priceXOF: 1500, proPriceXOF: 1200, accessMode: 'CLOUD_USB_BRIDGE', isActive: true },
    { id: 'tpl_24h', label: '24 Heures Pool Direct', durationMinutes: 1440, priceXOF: 5000, proPriceXOF: 4200, accessMode: 'POOL_DIRECT_LOGIN', isActive: true },
  ];

  // Create new software state
  const [newSoftName, setNewSoftName] = useState('');
  const [newSoftBrand, setNewSoftBrand] = useState('');
  const [newSoftCat, setNewSoftCat] = useState('ALL-IN-ONE GSM');
  const [newSoftDesc, setNewSoftDesc] = useState('');
  const [newSoftDownloadUrl, setNewSoftDownloadUrl] = useState('');
  const [newSoftEscrow, setNewSoftEscrow] = useState(1000);
  const [newSoftCooldown, setNewSoftCooldown] = useState(360);
  const [newSoftDurations, setNewSoftDurations] = useState<RentalDurationTier[]>(buildDefaultNewSoftDurations);
  const [creatingSoft, setCreatingSoft] = useState(false);

  // Edit existing software info state
  const [editingSoftId, setEditingSoftId] = useState<string | null>(null);
  const [editSoftForm, setEditSoftForm] = useState<{
    name: string;
    brand: string;
    category: string;
    description: string;
    downloadUrl: string;
    pcCooldownMinutes: number;
    escrowDepositXof: number;
  }>({
    name: '',
    brand: '',
    category: '',
    description: '',
    downloadUrl: '',
    pcCooldownMinutes: 360,
    escrowDepositXof: 1000,
  });
  const [savingSoftEdit, setSavingSoftEdit] = useState(false);

  const [auditFilter, setAuditFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING'>('ALL');
  const [nowMs, setNowMs] = useState(Date.now());

  const loadOverview = useCallback(async () => {
    try {
      const data = await api.getAdminRentalsOverview();
      setOffers(data.offers || []);
      setSlots(data.slots || []);
      setSessions(data.sessions || []);
      setAuditLogs(data.auditLogs || []);
      setStats(data.stats);
      if (data.offers?.length > 0 && !data.offers.some((o) => o.id === newSlotSoftwareId)) {
        setNewSlotSoftwareId(data.offers[0].id);
      }
    } catch (err) {
      console.error('Failed to load admin rental overview:', err);
    } finally {
      setLoading(false);
    }
  }, [newSlotSoftwareId]);

  useEffect(() => {
    loadOverview();
    const refreshInt = setInterval(loadOverview, 12000);
    const clockInt = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(refreshInt);
      clearInterval(clockInt);
    };
  }, [loadOverview]);

  const notify = (type: 'success' | 'error' | 'info' | 'warning', title: string, message: string) => {
    if (onAddNotification) onAddNotification({ type, title, message });
  };

  const handleAddMasterSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingSlot(true);
    try {
      await api.createAdminRentalSlot({
        softwareId: newSlotSoftwareId,
        accountLabel: newSlotLabel,
        loginUsername: newSlotUser,
        loginSecret: newSlotSecret,
        maxConcurrentSessions: newSlotConcurrency,
        pcCooldownMinutes: newSlotUsbBridge ? 0 : newSlotCooldown,
        supportsUsbBridge: newSlotUsbBridge,
        bridgeHostLabel: newSlotUsbBridge ? newSlotBridgeHost : undefined,
        annualCostXof: newSlotCostXof,
        expiresAt: newSlotExpiresAt,
      });
      setNewSlotLabel('');
      setNewSlotUser('');
      setNewSlotSecret('');
      notify('success', 'Compte Maître Chiffré & Ajouté', 'Identifiants scellés en AES-256-GCM dans le coffre serveur.');
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur ajout poste', err.message || 'Impossible de créer le poste maître.');
    } finally {
      setCreatingSlot(false);
    }
  };

  const openSlotEditor = (slot: MasterLicenseSlot) => {
    const expDate = slot.expiresAt ? new Date(slot.expiresAt).toISOString().slice(0, 10) : '';
    setEditingSlotId(slot.id);
    setEditSlotForm({
      expiresAt: expDate,
      maxConcurrentSessions: slot.maxConcurrentSessions || 1,
      pcCooldownMinutes: slot.pcCooldownMinutes || 0,
      supportsUsbBridge: Boolean(slot.supportsUsbBridge),
      annualCostXof: slot.annualCostXof || 0,
    });
  };

  const handleSaveSlotEdit = async (slotId: string) => {
    setSavingSlotEdit(true);
    try {
      await api.updateAdminRentalSlot(slotId, {
        expiresAt: editSlotForm.expiresAt,
        maxConcurrentSessions: editSlotForm.maxConcurrentSessions,
        pcCooldownMinutes: editSlotForm.supportsUsbBridge ? 0 : editSlotForm.pcCooldownMinutes,
        supportsUsbBridge: editSlotForm.supportsUsbBridge,
        annualCostXof: editSlotForm.annualCostXof,
      });
      setEditingSlotId(null);
      notify('success', 'Licence Maître Mise à Jour', 'Date d’expiration et limites éditeur enregistrées.');
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur mise à jour poste', err.message || 'Impossible de modifier ce poste.');
    } finally {
      setSavingSlotEdit(false);
    }
  };

  const handleSlotAction = async (slot: MasterLicenseSlot, action: 'RESET_COOLDOWN' | 'MAINTENANCE' | 'ACTIVATE') => {
    try {
      if (action === 'RESET_COOLDOWN') {
        await api.updateAdminRentalSlot(slot.id, { resetCooldown: true });
        notify('info', 'Cooldown Levé', `${slot.accountLabel} remis en disponibilité immédiate.`);
      } else if (action === 'MAINTENANCE') {
        await api.updateAdminRentalSlot(slot.id, { status: 'MAINTENANCE' });
      } else {
        await api.updateAdminRentalSlot(slot.id, { status: 'AVAILABLE' });
      }
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur action poste', err.message);
    }
  };

  const handleToggleSoftwareStatus = async (offer: RentalSoftwareOffer) => {
    try {
      const nextStatus = offer.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
      await api.saveAdminRentalSoftware(offer.id, { status: nextStatus });
      notify('info', 'Statut mis à jour', `${offer.name} est maintenant ${nextStatus === 'ACTIVE' ? 'ACTIF' : 'EN PAUSE'}.`);
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur statut logiciel', err.message);
    }
  };

  const handleToggleDurationActive = async (offer: RentalSoftwareOffer, durId: string) => {
    const nextDurations = offer.durations.map((d) =>
      d.id === durId ? { ...d, isActive: !d.isActive } : d
    );
    await api.saveAdminRentalSoftware(offer.id, { durations: nextDurations });
    await loadOverview();
  };

  const handleRemoveDuration = async (offer: RentalSoftwareOffer, durId: string) => {
    const nextDurations = offer.durations.filter((d) => d.id !== durId);
    await api.saveAdminRentalSoftware(offer.id, { durations: nextDurations });
    await loadOverview();
  };

  const openDurationEditor = (offerId: string, dur: RentalDurationTier) => {
    setEditingDurationKey(`${offerId}::${dur.id}`);
    setEditDurForm({
      label: dur.label,
      durationMinutes: dur.durationMinutes,
      priceXOF: dur.priceXOF,
      proPriceXOF: dur.proPriceXOF,
      accessMode: dur.accessMode,
    });
  };

  const handleSaveDurationEdit = async (offer: RentalSoftwareOffer, durId: string) => {
    setSavingDurEdit(true);
    try {
      const updated = offer.durations
        .map((d) =>
          d.id === durId
            ? {
                ...d,
                label: editDurForm.label.trim() || `${editDurForm.durationMinutes} min`,
                durationMinutes: Math.max(5, Number(editDurForm.durationMinutes) || 10),
                priceXOF: Math.max(100, Number(editDurForm.priceXOF) || 100),
                proPriceXOF: Math.max(100, Number(editDurForm.proPriceXOF) || 100),
                accessMode: editDurForm.accessMode,
              }
            : d
        )
        .sort((a, b) => a.durationMinutes - b.durationMinutes);
      await api.saveAdminRentalSoftware(offer.id, { durations: updated });
      setEditingDurationKey(null);
      notify('success', 'Tarif & Durée mis à jour', `${editDurForm.label} enregistré sur ${offer.name}.`);
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur modification tarif', err.message || 'Impossible de modifier ce palier.');
    } finally {
      setSavingDurEdit(false);
    }
  };

  const handleAddDurationTier = async (offer: RentalSoftwareOffer) => {
    const mins = Math.max(5, Number(newDurMins[offer.id] || 15));
    const label = (newDurLabel[offer.id] || `${mins} Minutes Custom`).trim();
    const priceXOF = Math.max(100, Number(newDurPrice[offer.id] || 600));
    const proPriceXOF = Math.max(100, Number(newDurProPrice[offer.id] || Math.round(priceXOF * 0.8)));
    const accessMode: RentalAccessMode = newDurMode[offer.id] || (mins <= 120 ? 'CLOUD_USB_BRIDGE' : 'POOL_DIRECT_LOGIN');

    const newTier: RentalDurationTier = {
      id: `dur_${Date.now().toString().slice(-5)}`,
      label,
      durationMinutes: mins,
      priceXOF,
      proPriceXOF,
      accessMode,
      isActive: true,
    };

    const updated = [...offer.durations, newTier].sort((a, b) => a.durationMinutes - b.durationMinutes);
    await api.saveAdminRentalSoftware(offer.id, { durations: updated });
    setNewDurLabel((p) => ({ ...p, [offer.id]: '' }));
    notify('success', 'Durée ajoutée', `${label} ajoutée sur ${offer.name}.`);
    await loadOverview();
  };

  const handleCreateSoftware = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSoftName.trim()) return;
    setCreatingSoft(true);
    try {
      const preparedDurations = newSoftDurations
        .map((d, idx) => ({
          ...d,
          id: `dur_${Date.now()}_${idx}`,
          label: d.label.trim() || `${d.durationMinutes} min`,
          durationMinutes: Math.max(5, Number(d.durationMinutes) || 10),
          priceXOF: Math.max(100, Number(d.priceXOF) || 100),
          proPriceXOF: Math.max(100, Number(d.proPriceXOF) || 100),
        }))
        .sort((a, b) => a.durationMinutes - b.durationMinutes);

      await api.createAdminRentalSoftware({
        name: newSoftName,
        brand: newSoftBrand || newSoftName,
        category: newSoftCat,
        description: newSoftDesc,
        downloadUrl: newSoftDownloadUrl,
        escrowDepositXof: newSoftEscrow,
        pcCooldownMinutes: newSoftCooldown,
        durations: preparedDurations,
      });
      setNewSoftName('');
      setNewSoftBrand('');
      setNewSoftDesc('');
      setNewSoftDownloadUrl('');
      setNewSoftDurations(buildDefaultNewSoftDurations());
      notify('success', 'Logiciel ajouté au Pool', 'Nouvel outil enregistré avec ses durées et tarifs personnalisés.');
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur création', err.message);
    } finally {
      setCreatingSoft(false);
    }
  };

  const openSoftwareEditor = (offer: RentalSoftwareOffer) => {
    setEditingSoftId(offer.id);
    setEditSoftForm({
      name: offer.name,
      brand: offer.brand,
      category: offer.category,
      description: offer.description || '',
      downloadUrl: offer.downloadUrl || '',
      pcCooldownMinutes: offer.pcCooldownMinutes || 0,
      escrowDepositXof: offer.escrowDepositXof || 0,
    });
  };

  const handleSaveSoftwareEdit = async (offerId: string) => {
    if (!editSoftForm.name.trim()) return;
    setSavingSoftEdit(true);
    try {
      await api.saveAdminRentalSoftware(offerId, {
        name: editSoftForm.name,
        brand: editSoftForm.brand,
        category: editSoftForm.category,
        description: editSoftForm.description,
        downloadUrl: editSoftForm.downloadUrl,
        pcCooldownMinutes: editSoftForm.pcCooldownMinutes,
        escrowDepositXof: editSoftForm.escrowDepositXof,
      });
      setEditingSoftId(null);
      notify('success', 'Fiche logiciel mise à jour', 'Description, lien officiel et paramètres enregistrés.');
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur modification logiciel', err.message);
    } finally {
      setSavingSoftEdit(false);
    }
  };

  const handleKillSwitch = async (sess: RentalSession, forfeitEscrow: boolean) => {
    try {
      await api.terminateAdminRentalSession(sess.id, {
        forfeitEscrow,
        reason: forfeitEscrow
          ? 'Kill-Switch Admin + Confiscation Caution (Abus)'
          : 'Interruption manuelle Admin avec restitution caution',
      });
      notify(
        forfeitEscrow ? 'warning' : 'info',
        'Kill-Switch Exécuté',
        `Session ${sess.id} révoquée. Caution : ${forfeitEscrow ? 'Retenue' : 'Restituée'}.`
      );
      await loadOverview();
    } catch (err: any) {
      notify('error', 'Erreur Kill-Switch', err.message);
    }
  };

  const filteredLogs = auditLogs.filter((l) => auditFilter === 'ALL' || l.severity === auditFilter);

  return (
    <div className="space-y-6 pb-8">
      {/* Header & KPI Bar */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400 font-['JetBrains_Mono']">
              ADMINISTRATION POOL & SÉCURITÉ LOCATION
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-100 mt-0.5">
              Contrôle Pool Licences, Durées (10m–7j) & Kill-Switch
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeTab !== 'SOFTWARE_DURATIONS' && (
              <button
                type="button"
                onClick={() => setActiveTab('SOFTWARE_DURATIONS')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-xs font-black text-sky-300 whitespace-nowrap cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Configurer Durées & Tarifs</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-['JetBrains_Mono'] tabular-nums">
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Revenu Locatif Cumulé</div>
            <div className="text-lg font-black text-emerald-400 mt-0.5">
              {stats.totalRevenueXof.toLocaleString('fr-FR')} XOF
            </div>
            <div className="text-[10px] text-slate-500">
              Coût annuel : {stats.totalAnnualCostXof.toLocaleString('fr-FR')} XOF
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Bénéfice Net Pool</div>
            <div className={`text-lg font-black mt-0.5 ${stats.netProfitXof >= 0 ? 'text-sky-400' : 'text-amber-400'}`}>
              {stats.netProfitXof >= 0 ? '+' : ''}
              {stats.netProfitXof.toLocaleString('fr-FR')} XOF
            </div>
            <div className="text-[10px] text-slate-500">{stats.totalTools} logiciels actifs</div>
          </div>
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Postes Maîtres Libres</div>
            <div className="text-lg font-black text-slate-100 mt-0.5">
              {stats.availableSlots} / {stats.totalMasterSlots}
            </div>
            <div className="text-[10px] text-amber-400">
              {stats.cooldownSlots} en cooldown HWID · {stats.activeSessionsCount} sessions live
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5">
            <div className="text-[11px] text-slate-400">Abus Bloqués Auto</div>
            <div className="text-lg font-black text-rose-400 mt-0.5">{stats.abuseBlockedCount}</div>
            <div className="text-[10px] text-slate-500">Coffre AES-256-GCM actif</div>
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs with ScrollableTabsRow */}
      <ScrollableTabsRow accentColor="amber">
        {[
          { id: 'POOL_SLOTS' as const, label: `Postes Maîtres (${slots.length})`, icon: KeyRound },
          { id: 'SOFTWARE_DURATIONS' as const, label: `Logiciels, Durées & Tarifs (${offers.length})`, icon: Clock },
          { id: 'ACTIVE_SESSIONS' as const, label: `Sessions & Kill-Switch (${sessions.length})`, icon: Activity },
          { id: 'SECURITY_AUDIT' as const, label: `Journal Audit Sécurité (${auditLogs.length})`, icon: ShieldAlert },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-amber-500 text-slate-950 font-black'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </ScrollableTabsRow>

      {/* ================================================================= */}
      {/* TAB 1: MASTER LICENSE SLOTS & AES-256-GCM VAULT                   */}
      {/* ================================================================= */}
      {activeTab === 'POOL_SLOTS' && (
        <div className="space-y-6">
          {currentUser.role === 'admin' && (
            <form
              onSubmit={handleAddMasterSlot}
              className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 space-y-4"
            >
              <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Ajouter une Licence Maître dans le Coffre-Fort AES-256-GCM</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Logiciel cible</label>
                  <select
                    value={newSlotSoftwareId}
                    onChange={(e) => setNewSlotSoftwareId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                  >
                    {offers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Nom du Poste / Slot</label>
                  <input
                    type="text"
                    required
                    value={newSlotLabel}
                    onChange={(e) => setNewSlotLabel(e.target.value)}
                    placeholder="Ex: UnlockTool Master #4"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Identifiant Maître (Chiffré)</label>
                  <input
                    type="text"
                    required
                    value={newSlotUser}
                    onChange={(e) => setNewSlotUser(e.target.value)}
                    placeholder="licence@atelier.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Mot de Passe / Clé (Chiffré)</label>
                  <input
                    type="password"
                    required
                    value={newSlotSecret}
                    onChange={(e) => setNewSlotSecret(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Concurrence Max PC</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newSlotConcurrency}
                    onChange={(e) => setNewSlotConcurrency(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Cooldown Éditeur (min)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={newSlotUsbBridge}
                    value={newSlotUsbBridge ? 0 : newSlotCooldown}
                    onChange={(e) => setNewSlotCooldown(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono'] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Coût Achat (XOF)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={newSlotCostXof}
                    onChange={(e) => setNewSlotCostXof(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Expiration Licence Maître</label>
                  <input
                    type="date"
                    required
                    value={newSlotExpiresAt}
                    onChange={(e) => setNewSlotExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-200 font-bold pb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSlotUsbBridge}
                    onChange={(e) => setNewSlotUsbBridge(e.target.checked)}
                    className="accent-sky-500 w-4 h-4"
                  />
                  <span>Nœud USB Cloud (0 Cooldown)</span>
                </label>
                <button
                  type="submit"
                  disabled={creatingSlot}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap"
                >
                  {creatingSlot ? 'Chiffrement...' : '+ Sceller & Ajouter'}
                </button>
              </div>
              {newSlotUsbBridge && (
                <div className="max-w-xs">
                  <label className="text-[11px] text-slate-400 block mb-1">Nom du Serveur Relais USB</label>
                  <input
                    type="text"
                    value={newSlotBridgeHost}
                    onChange={(e) => setNewSlotBridgeHost(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-['JetBrains_Mono']"
                  />
                </div>
              )}
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {slots.map((slot) => {
              const offer = offers.find((o) => o.id === slot.softwareId);
              const roiPct =
                slot.annualCostXof > 0
                  ? Math.round((slot.totalRevenueXof / slot.annualCostXof) * 100)
                  : 100;
              const expMs = slot.expiresAt ? new Date(slot.expiresAt).getTime() : NaN;
              const isExpired = !isNaN(expMs) && expMs <= nowMs;
              const isExpiringSoon = !isNaN(expMs) && expMs > nowMs && expMs - nowMs <= 15 * 86400000;
              const isEditingThisSlot = editingSlotId === slot.id;
              return (
                <div
                  key={slot.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    isExpired
                      ? 'border-rose-500/45 bg-rose-950/15'
                      : 'border-slate-800 bg-slate-900/85'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="text-sky-400 truncate">{offer?.brand || slot.softwareId}</span>
                      <span
                        className={`font-['JetBrains_Mono'] ${
                          slot.status === 'AVAILABLE'
                            ? 'text-emerald-400'
                            : slot.status === 'COOLDOWN'
                              ? 'text-amber-400'
                              : slot.status === 'RENTED'
                                ? 'text-sky-400'
                                : 'text-rose-400'
                        }`}
                      >
                        {slot.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-100">{slot.accountLabel}</h4>
                    <div className="text-[11px] text-slate-400 font-['JetBrains_Mono']">
                      Compte : {slot.maskedLoginHint} · Concurrence max : {slot.maxConcurrentSessions} PC
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        {slot.supportsUsbBridge ? (
                          <Usb className="w-3.5 h-3.5 text-sky-400" />
                        ) : (
                          <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        {slot.supportsUsbBridge ? `USB Bridge (${slot.bridgeHostLabel || 'Relay'})` : 'Pool Direct'}
                      </span>
                      <span>·</span>
                      <span>Cooldown : {slot.pcCooldownMinutes} min</span>
                    </div>
                    <div
                      className={`inline-flex items-center gap-1.5 text-[11px] font-['JetBrains_Mono'] ${
                        isExpired ? 'text-rose-400 font-bold' : isExpiringSoon ? 'text-amber-300 font-bold' : 'text-slate-400'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        Expire le :{' '}
                        {!isNaN(expMs) ? new Date(expMs).toLocaleDateString('fr-FR') : 'Non définie'}
                        {isExpired ? ' (EXPIRÉE — BLOQUÉE AUTO)' : isExpiringSoon ? ' (Expire bientôt)' : ''}
                      </span>
                    </div>
                    {slot.lastIncidentNote && (
                      <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-2.5 py-1.5">
                        {slot.lastIncidentNote}
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 flex items-center justify-between text-xs font-['JetBrains_Mono'] tabular-nums">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Recettes ({slot.totalRentalsCount} loc.)</span>
                        <strong className="text-emerald-400">{slot.totalRevenueXof.toLocaleString('fr-FR')} XOF</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">ROI vs Licence</span>
                        <strong className="text-amber-300">{roiPct}%</strong>
                      </div>
                    </div>

                    {isEditingThisSlot && (
                      <div className="rounded-xl bg-slate-950 border border-amber-500/35 p-3 space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Nouvelle expiration</label>
                            <input
                              type="date"
                              value={editSlotForm.expiresAt}
                              onChange={(e) => setEditSlotForm((p) => ({ ...p, expiresAt: e.target.value }))}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 font-['JetBrains_Mono']"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Concurrence Max PC</label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={editSlotForm.maxConcurrentSessions}
                              onChange={(e) =>
                                setEditSlotForm((p) => ({ ...p, maxConcurrentSessions: Number(e.target.value) }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 font-['JetBrains_Mono']"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Cooldown (min)</label>
                            <input
                              type="number"
                              min={0}
                              disabled={editSlotForm.supportsUsbBridge}
                              value={editSlotForm.supportsUsbBridge ? 0 : editSlotForm.pcCooldownMinutes}
                              onChange={(e) =>
                                setEditSlotForm((p) => ({ ...p, pcCooldownMinutes: Number(e.target.value) }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 font-['JetBrains_Mono'] disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Coût Achat (XOF)</label>
                            <input
                              type="number"
                              min={0}
                              step={1000}
                              value={editSlotForm.annualCostXof}
                              onChange={(e) =>
                                setEditSlotForm((p) => ({ ...p, annualCostXof: Number(e.target.value) }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-100 font-['JetBrains_Mono']"
                            />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editSlotForm.supportsUsbBridge}
                            onChange={(e) =>
                              setEditSlotForm((p) => ({ ...p, supportsUsbBridge: e.target.checked }))
                            }
                            className="accent-sky-500"
                          />
                          <span>Nœud USB Cloud (0 Cooldown)</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingSlotEdit}
                            onClick={() => handleSaveSlotEdit(slot.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
                          >
                            <Save className="w-3 h-3" /> {savingSlotEdit ? 'Enregistrement...' : 'Enregistrer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSlotId(null)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold cursor-pointer"
                          >
                            <X className="w-3 h-3" /> Annuler
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                    {slot.status === 'COOLDOWN' && (
                      <button
                        type="button"
                        onClick={() => handleSlotAction(slot, 'RESET_COOLDOWN')}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold cursor-pointer"
                      >
                        Lever Cooldown
                      </button>
                    )}
                    {slot.status === 'MAINTENANCE' ? (
                      <button
                        type="button"
                        onClick={() => handleSlotAction(slot, 'ACTIVATE')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold cursor-pointer"
                      >
                        <Unlock className="w-3 h-3" /> Réactiver
                      </button>
                    ) : slot.status !== 'RENTED' ? (
                      <button
                        type="button"
                        onClick={() => handleSlotAction(slot, 'MAINTENANCE')}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
                      >
                        Pause Maintenance
                      </button>
                    ) : null}
                    {!isEditingThisSlot && (
                      <button
                        type="button"
                        onClick={() => openSlotEditor(slot)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-bold cursor-pointer ml-auto"
                      >
                        <Pencil className="w-3 h-3" /> {isExpired ? 'Renouveler' : 'Limites / Date'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: SOFTWARE CATALOG & CUSTOM DURATION TIERS (10m - 7j)        */}
      {/* ================================================================= */}
      {activeTab === 'SOFTWARE_DURATIONS' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateSoftware}
            className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 space-y-4"
          >
            <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-400" />
              <span>Ajouter un Nouveau Logiciel à Louer (avec paliers 10m–24h auto)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2">
                <label className="text-[11px] text-slate-400 block mb-1">Nom du logiciel</label>
                <input
                  type="text"
                  required
                  value={newSoftName}
                  onChange={(e) => setNewSoftName(e.target.value)}
                  placeholder="Ex: EFT Pro Dongle"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Marque / Éditeur</label>
                <input
                  type="text"
                  value={newSoftBrand}
                  onChange={(e) => setNewSoftBrand(e.target.value)}
                  placeholder="Ex: Easy Firmware"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Catégorie</label>
                <input
                  type="text"
                  value={newSoftCat}
                  onChange={(e) => setNewSoftCat(e.target.value)}
                  placeholder="Catégorie"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Caution (XOF)</label>
                <input
                  type="number"
                  min={0}
                  value={newSoftEscrow}
                  onChange={(e) => setNewSoftEscrow(Number(e.target.value))}
                  placeholder="Caution XOF"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cooldown Éditeur (min)</label>
                <input
                  type="number"
                  min={0}
                  value={newSoftCooldown}
                  onChange={(e) => setNewSoftCooldown(Number(e.target.value))}
                  placeholder="360"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-4">
                <label className="text-[11px] text-slate-400 block mb-1">Description (affichée aux clients)</label>
                <input
                  type="text"
                  value={newSoftDesc}
                  onChange={(e) => setNewSoftDesc(e.target.value)}
                  placeholder="Ex: Outil professionnel FRP, flash et déblocage multi-marques."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="text-[11px] text-slate-400 block mb-1">Lien de téléchargement officiel (URL)</label>
                <input
                  type="url"
                  value={newSoftDownloadUrl}
                  onChange={(e) => setNewSoftDownloadUrl(e.target.value)}
                  placeholder="https://site-officiel.com/download"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-sky-300 font-['JetBrains_Mono']"
                />
              </div>
            </div>

            {/* Paliers de Durées & Tarifs personnalisables dès la création */}
            <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-slate-100">
                    Grille des Durées & Tarifs pour ce logiciel ({newSoftDurations.length})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Définissez autant de durées que vous voulez (ex. 10 min, 30 min, 1h, 24h, 7j) avec leur tarif Standard et Technicien PRO.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setNewSoftDurations((prev) => [
                      ...prev,
                      {
                        id: `tpl_${Date.now().toString().slice(-5)}`,
                        label: '2 Heures',
                        durationMinutes: 120,
                        priceXOF: 2500,
                        proPriceXOF: 2000,
                        accessMode: 'CLOUD_USB_BRIDGE',
                        isActive: true,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-300 text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un palier
                </button>
              </div>
              <div className="space-y-2">
                {newSoftDurations.map((tier, idx) => (
                  <div key={tier.id} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Libellé</label>
                      <input
                        type="text"
                        value={tier.label}
                        onChange={(e) =>
                          setNewSoftDurations((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, label: e.target.value } : t))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Durée (min)</label>
                      <input
                        type="number"
                        min={5}
                        value={tier.durationMinutes}
                        onChange={(e) =>
                          setNewSoftDurations((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, durationMinutes: Number(e.target.value) } : t))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Tarif Std (XOF)</label>
                      <input
                        type="number"
                        min={100}
                        value={tier.priceXOF}
                        onChange={(e) =>
                          setNewSoftDurations((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, priceXOF: Number(e.target.value) } : t))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Tarif PRO (XOF)</label>
                      <input
                        type="number"
                        min={100}
                        value={tier.proPriceXOF}
                        onChange={(e) =>
                          setNewSoftDurations((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, proPriceXOF: Number(e.target.value) } : t))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Mode</label>
                      <select
                        value={tier.accessMode}
                        onChange={(e) =>
                          setNewSoftDurations((prev) =>
                            prev.map((t, i) =>
                              i === idx ? { ...t, accessMode: e.target.value as RentalAccessMode } : t
                            )
                          )
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200"
                      >
                        <option value="CLOUD_USB_BRIDGE">USB Cloud</option>
                        <option value="POOL_DIRECT_LOGIN">Pool Direct</option>
                      </select>
                    </div>
                    <div className="flex justify-end">
                      {newSoftDurations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setNewSoftDurations((prev) => prev.filter((_, i) => i !== idx))}
                          title="Retirer ce palier"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creatingSoft}
                className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs cursor-pointer whitespace-nowrap"
              >
                {creatingSoft ? 'Création...' : '+ Créer Outil & Enregistrer les Tarifs'}
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {offers.map((offer) => {
              const isEditingThisSoft = editingSoftId === offer.id;
              return (
              <div
                key={offer.id}
                className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-bold text-sky-400 uppercase tracking-wider">
                      {offer.brand} · {offer.category} · Cooldown Éditeur : {offer.pcCooldownMinutes} min · Caution :{' '}
                      {offer.escrowDepositXof.toLocaleString('fr-FR')} XOF
                    </div>
                    <h4 className="text-base font-black text-slate-100">{offer.name}</h4>
                    {offer.description && (
                      <p className="text-xs text-slate-400">{offer.description}</p>
                    )}
                    {offer.downloadUrl && (
                      <a
                        href={offer.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300 font-['JetBrains_Mono'] break-all"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span>{offer.downloadUrl}</span>
                      </a>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => (isEditingThisSoft ? setEditingSoftId(null) : openSoftwareEditor(offer))}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isEditingThisSoft ? 'Fermer' : 'Éditer infos & lien'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSoftwareStatus(offer)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap shrink-0 ${
                        offer.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300'
                          : 'bg-slate-800 border border-slate-700 text-slate-400'
                      }`}
                    >
                      {offer.status === 'ACTIVE' ? 'ACTIF (Cliquer pour pause)' : 'EN PAUSE (Réactiver)'}
                    </button>
                  </div>
                </div>

                {isEditingThisSoft && (
                  <div className="rounded-2xl bg-slate-950/90 border border-sky-500/35 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <div className="lg:col-span-2">
                        <label className="text-[10px] text-slate-400 block mb-1">Nom du logiciel</label>
                        <input
                          type="text"
                          value={editSoftForm.name}
                          onChange={(e) => setEditSoftForm((p) => ({ ...p, name: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Marque</label>
                        <input
                          type="text"
                          value={editSoftForm.brand}
                          onChange={(e) => setEditSoftForm((p) => ({ ...p, brand: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Caution (XOF)</label>
                        <input
                          type="number"
                          min={0}
                          value={editSoftForm.escrowDepositXof}
                          onChange={(e) => setEditSoftForm((p) => ({ ...p, escrowDepositXof: Number(e.target.value) }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 font-['JetBrains_Mono']"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Cooldown Éditeur (min)</label>
                        <input
                          type="number"
                          min={0}
                          value={editSoftForm.pcCooldownMinutes}
                          onChange={(e) => setEditSoftForm((p) => ({ ...p, pcCooldownMinutes: Number(e.target.value) }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 font-['JetBrains_Mono']"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Description client</label>
                        <input
                          type="text"
                          value={editSoftForm.description}
                          onChange={(e) => setEditSoftForm((p) => ({ ...p, description: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Lien de téléchargement officiel (URL)</label>
                        <input
                          type="url"
                          value={editSoftForm.downloadUrl}
                          onChange={(e) => setEditSoftForm((p) => ({ ...p, downloadUrl: e.target.value }))}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-sky-300 font-['JetBrains_Mono']"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingSoftEdit}
                        onClick={() => handleSaveSoftwareEdit(offer.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingSoftEdit ? 'Sauvegarde...' : 'Enregistrer les modifications'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSoftId(null)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}

                {/* Durations & Tariffs List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Durées & Tarifs configurés ({offer.durations.length}) — cliquez sur Modifier pour ajuster un prix
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {offer.durations.map((dur) => {
                      const isEditingThisDur = editingDurationKey === `${offer.id}::${dur.id}`;
                      if (isEditingThisDur) {
                        return (
                          <div
                            key={dur.id}
                            className="rounded-xl border border-amber-500/45 bg-slate-950 p-3 space-y-2.5 sm:col-span-2 lg:col-span-1"
                          >
                            <div className="grid grid-cols-2 gap-2">
                              <div className="col-span-2">
                                <label className="text-[10px] text-slate-400 block mb-0.5">Libellé affiché</label>
                                <input
                                  type="text"
                                  value={editDurForm.label}
                                  onChange={(e) => setEditDurForm((p) => ({ ...p, label: e.target.value }))}
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-400 block mb-0.5">Durée (min)</label>
                                <input
                                  type="number"
                                  min={5}
                                  value={editDurForm.durationMinutes}
                                  onChange={(e) =>
                                    setEditDurForm((p) => ({ ...p, durationMinutes: Number(e.target.value) }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 font-['JetBrains_Mono']"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-400 block mb-0.5">Mode d’accès</label>
                                <select
                                  value={editDurForm.accessMode}
                                  onChange={(e) =>
                                    setEditDurForm((p) => ({ ...p, accessMode: e.target.value as RentalAccessMode }))
                                  }
                                  className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
                                >
                                  <option value="CLOUD_USB_BRIDGE">USB Cloud</option>
                                  <option value="POOL_DIRECT_LOGIN">Pool Direct</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-400 block mb-0.5">Tarif Standard (XOF)</label>
                                <input
                                  type="number"
                                  min={100}
                                  value={editDurForm.priceXOF}
                                  onChange={(e) =>
                                    setEditDurForm((p) => ({ ...p, priceXOF: Number(e.target.value) }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 font-['JetBrains_Mono']"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-400 block mb-0.5">Tarif PRO (XOF)</label>
                                <input
                                  type="number"
                                  min={100}
                                  value={editDurForm.proPriceXOF}
                                  onChange={(e) =>
                                    setEditDurForm((p) => ({ ...p, proPriceXOF: Number(e.target.value) }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 font-['JetBrains_Mono']"
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingDurEdit}
                                onClick={() => handleSaveDurationEdit(offer, dur.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black cursor-pointer"
                              >
                                <Save className="w-3 h-3" /> {savingDurEdit ? 'Sauvegarde...' : 'Enregistrer'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingDurationKey(null)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold cursor-pointer"
                              >
                                <X className="w-3 h-3" /> Annuler
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={dur.id}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                            dur.isActive ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-950/40 border-slate-800/40 opacity-55'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black text-slate-100 truncate">
                              {dur.label} ({dur.durationMinutes} min)
                            </div>
                            <div className="text-[11px] text-sky-300 font-['JetBrains_Mono'] tabular-nums">
                              Std: {dur.priceXOF.toLocaleString('fr-FR')} XOF · PRO: {dur.proPriceXOF.toLocaleString('fr-FR')} XOF
                            </div>
                            <div className="text-[10px] text-slate-500">{dur.accessMode}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openDurationEditor(offer.id, dur)}
                              title="Modifier cette durée et son tarif"
                              className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleDurationActive(offer, dur.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                                dur.isActive ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {dur.isActive ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveDuration(offer, dur.id)}
                              title="Supprimer cette durée"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Add Custom Duration & Tariff Form */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-sky-300">
                      + Ajouter une nouvelle durée & tarif sur {offer.name}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {[
                        { label: '15 Min Flash', mins: 15, price: 600, pro: 480 },
                        { label: '2 Heures', mins: 120, price: 2400, pro: 1900 },
                        { label: '6 Heures', mins: 360, price: 3200, pro: 2600 },
                        { label: '7 Jours', mins: 10080, price: 15000, pro: 12000 },
                      ].map((preset) => (
                        <button
                          key={preset.mins}
                          type="button"
                          onClick={() => {
                            setNewDurLabel((p) => ({ ...p, [offer.id]: preset.label }));
                            setNewDurMins((p) => ({ ...p, [offer.id]: preset.mins }));
                            setNewDurPrice((p) => ({ ...p, [offer.id]: preset.price }));
                            setNewDurProPrice((p) => ({ ...p, [offer.id]: preset.pro }));
                            setNewDurMode((p) => ({
                              ...p,
                              [offer.id]: preset.mins <= 120 ? 'CLOUD_USB_BRIDGE' : 'POOL_DIRECT_LOGIN',
                            }));
                          }}
                          className="px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-300 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Libellé</label>
                      <input
                        type="text"
                        value={newDurLabel[offer.id] || ''}
                        onChange={(e) => setNewDurLabel((p) => ({ ...p, [offer.id]: e.target.value }))}
                        placeholder="Ex: 15 Min Flash"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Durée (min)</label>
                      <input
                        type="number"
                        min={5}
                        value={newDurMins[offer.id] ?? 15}
                        onChange={(e) => setNewDurMins((p) => ({ ...p, [offer.id]: Number(e.target.value) }))}
                        placeholder="Minutes"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Tarif Standard (XOF)</label>
                      <input
                        type="number"
                        min={100}
                        value={newDurPrice[offer.id] ?? 600}
                        onChange={(e) => setNewDurPrice((p) => ({ ...p, [offer.id]: Number(e.target.value) }))}
                        placeholder="Prix Std"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Tarif PRO (XOF)</label>
                      <input
                        type="number"
                        min={100}
                        value={newDurProPrice[offer.id] ?? 480}
                        onChange={(e) => setNewDurProPrice((p) => ({ ...p, [offer.id]: Number(e.target.value) }))}
                        placeholder="Prix PRO"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-['JetBrains_Mono']"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Mode d’accès</label>
                      <select
                        value={newDurMode[offer.id] || 'CLOUD_USB_BRIDGE'}
                        onChange={(e) =>
                          setNewDurMode((p) => ({ ...p, [offer.id]: e.target.value as RentalAccessMode }))
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
                      >
                        <option value="CLOUD_USB_BRIDGE">USB Cloud Bridge</option>
                        <option value="POOL_DIRECT_LOGIN">Pool Direct</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddDurationTier(offer)}
                      className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                    >
                      + Ajouter Durée
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: LIVE SESSIONS & EMERGENCY KILL-SWITCH                      */}
      {/* ================================================================= */}
      {activeTab === 'ACTIVE_SESSIONS' && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 space-y-4">
          <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>Supervision des Sessions Utilisateurs & Kill-Switch Instantané</span>
          </h3>

          {sessions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Aucune session enregistrée pour l’instant.
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((sess) => {
                const remainMin = sess.endsAt
                  ? Math.max(0, Math.ceil((new Date(sess.endsAt).getTime() - nowMs) / 60000))
                  : sess.durationMinutes;
                const isLive = sess.status === 'ACTIVE' || sess.status === 'READY_TO_START';
                return (
                  <div
                    key={sess.id}
                    className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-bold font-['JetBrains_Mono'] text-slate-400">
                        {sess.id} · {sess.ephemeralToken} · {sess.slotLabel}
                      </div>
                      <div className="text-sm font-black text-slate-100 truncate">
                        {sess.softwareName} ({sess.durationLabel}) —{' '}
                        <span className="text-sky-400">{sess.userName}</span> ({sess.userRole})
                      </div>
                      <div className="text-xs text-slate-400">
                        Payé : {sess.pricePaidXof.toLocaleString('fr-FR')} XOF · Caution :{' '}
                        {sess.escrowHeldXof.toLocaleString('fr-FR')} XOF ({sess.escrowStatus}) · Statut :{' '}
                        <strong className={isLive ? 'text-emerald-400' : 'text-slate-300'}>
                          {sess.status}
                          {sess.status === 'ACTIVE' ? ` (${remainMin} min restantes)` : ''}
                        </strong>
                      </div>
                    </div>

                    {isLive && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleKillSwitch(sess, false)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-bold cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>Kill-Switch (Rembourser Caution)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleKillSwitch(sess, true)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-bold cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Kill-Switch (Retenir Caution)</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: SECURITY AUDIT TRAIL                                       */}
      {/* ================================================================= */}
      {activeTab === 'SECURITY_AUDIT' && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-rose-400" />
              <span>Journal Cryptographique & Anti-Abus en Temps Réel</span>
            </h3>
            <div className="flex items-center gap-1.5">
              {(['ALL', 'CRITICAL', 'WARNING'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setAuditFilter(sev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    auditFilter === sev
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-950 border border-slate-800 text-slate-300'
                  }`}
                >
                  {sev === 'ALL' ? 'Tous' : sev}
                </button>
              ))}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Aucun événement enregistré dans ce filtre.
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className={`rounded-xl border p-3 text-xs space-y-1 ${
                    log.severity === 'CRITICAL'
                      ? 'bg-rose-500/10 border-rose-500/35'
                      : log.severity === 'WARNING'
                        ? 'bg-amber-500/10 border-amber-500/35'
                        : 'bg-slate-950/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-['JetBrains_Mono'] text-[11px]">
                    <span
                      className={
                        log.severity === 'CRITICAL'
                          ? 'text-rose-400 font-black'
                          : log.severity === 'WARNING'
                            ? 'text-amber-300 font-bold'
                            : 'text-sky-400 font-bold'
                      }
                    >
                      [{log.severity}] {log.eventType}
                    </span>
                    <span className="text-slate-500">
                      {new Date(log.timestamp).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <div className="text-slate-200">{log.message}</div>
                  {(log.userName || log.softwareName) && (
                    <div className="text-[11px] text-slate-400">
                      {log.softwareName ? `${log.softwareName} · ` : ''}
                      {log.userName || ''}
                      {log.ipAddress ? ` · IP ${log.ipAddress}` : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
