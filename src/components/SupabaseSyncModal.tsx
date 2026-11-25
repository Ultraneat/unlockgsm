import React, { useState, useEffect } from 'react';
import { 
  Database, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Copy, 
  Check, 
  ExternalLink, 
  Download, 
  ShieldCheck, 
  Layers, 
  X,
  Radio,
  FileCode,
  Zap
} from 'lucide-react';
import { SUPABASE_URL } from '../lib/supabase';

interface SupabaseSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSyncSuccess?: () => void;
}

interface TableStatus {
  exists: boolean;
  count: number;
  error?: string;
}

export const SupabaseSyncModal: React.FC<SupabaseSyncModalProps> = ({
  isOpen,
  onClose,
  onSyncSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sqlContent, setSqlContent] = useState<string>('');
  const [showSqlPreview, setShowSqlPreview] = useState(false);
  const [statusData, setStatusData] = useState<{
    connected: boolean;
    url: string;
    allTablesReady: boolean;
    tables: Record<string, TableStatus>;
    sqlDashboardUrl: string;
  } | null>(null);
  const [syncMessage, setSyncMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/supabase/status');
      const data = await res.json();
      setStatusData(data);
    } catch (err: any) {
      console.error('Error fetching Supabase status:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSql = async () => {
    try {
      const res = await fetch('/api/supabase/sql');
      const data = await res.json();
      if (data.sql) {
        setSqlContent(data.sql);
      }
    } catch (err) {
      console.error('Error loading SQL schema:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      fetchSql();
    }
  }, [isOpen]);

  const handleCopySql = async () => {
    if (!sqlContent) {
      await fetchSql();
    }
    if (sqlContent) {
      navigator.clipboard.writeText(sqlContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadSql = () => {
    const blob = new Blob([sqlContent], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'supabase_schema.sql';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTriggerSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/supabase/sync', { method: 'POST' });
      const result = await res.json();

      if (result.success) {
        setSyncMessage({
          type: 'success',
          text: `Synchronisation complète réussie ! ${result.counts?.services || 0} services, ${result.counts?.profiles || 0} comptes, ${result.counts?.software_licenses || 0} licences, ${result.counts?.rental_software_offers || 0} offres location (${result.counts?.rental_master_slots || 0} slots), ${result.counts?.schematics || 0} schémas et ${result.counts?.orders || 0} commandes synchronisés dans Supabase.`,
        });
        await fetchStatus();
        if (onSyncSuccess) onSyncSuccess();
      } else {
        setSyncMessage({
          type: 'error',
          text: result.message || 'Impossible de synchroniser. Assurez-vous d\'exécuter le script SQL dans Supabase.',
        });
      }
    } catch (err: any) {
      setSyncMessage({
        type: 'error',
        text: `Erreur de communication : ${err.message}`,
      });
    } finally {
      setSyncing(false);
    }
  };

  const handlePurgeAllData = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir vider toutes les opérations, transactions et remettre à 0 tous les soldes ? Cette action est irréversible.')) {
      return;
    }
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch('/api/admin/purge-all-data', { method: 'POST' });
      const result = await res.json();
      if (result.success) {
        setSyncMessage({
          type: 'success',
          text: result.message || 'Toutes les opérations et transactions ont été vidées avec succès.',
        });
        await fetchStatus();
        if (onSyncSuccess) onSyncSuccess();
      } else {
        setSyncMessage({
          type: 'error',
          text: result.error || 'Erreur lors de la purge.',
        });
      }
    } catch (err: any) {
      setSyncMessage({
        type: 'error',
        text: `Erreur : ${err.message}`,
      });
    } finally {
      setSyncing(false);
    }
  };

  if (!isOpen) return null;

  const tableLabels: Record<string, { label: string; desc: string }> = {
    profiles: { label: 'profiles', desc: 'Comptes utilisateurs, rôles RBAC & soldes Wallet XOF' },
    services: { label: 'services', desc: 'Catalogue GSM réel (UnlockTool, FRP, iCloud, NCK, MDM)' },
    orders: { label: 'orders', desc: 'Historique des commandes, IMEIs, tokens & codes NCK' },
    transactions: { label: 'transactions', desc: 'Transactions Wallet et passerelle Feexpay' },
    knowledge_articles: { label: 'knowledge_articles', desc: 'Base de connaissances techniques, synonymes & auto-apprentissage' },
    chat_expressions: { label: 'chat_expressions', desc: 'Dictionnaire expressions, abréviations (bjr, mrc...), politesse & contextes Chat' },
    platform_settings: { label: 'platform_settings', desc: 'Configuration système, devise, taux et maintenance' },
    admin_reviews: { label: 'admin_reviews', desc: 'Audit des requêtes IA et questions en attente' },
    chat_messages: { label: 'chat_messages', desc: 'Historique brut des échanges d\'assistance et de support' },
    chat_sessions: { label: 'chat_sessions', desc: 'Fils de discussion Live Chat (Client/Tech/Invité & Supervision Admin)' },
    admin_alerts: { label: 'admin_alerts', desc: 'Alertes Admin automatiques (Questions inconnues, Désescalade, Handover)' },
    user_behavior_sessions: { label: 'user_behavior_sessions', desc: 'Tracking comportemental en direct, radar visiteurs & anticipation' },
    user_guides: { label: 'user_guides', desc: 'Guides & Tutoriels interactifs Particuliers et Techniciens PRO (A à Z)' },
    promo_codes: { label: 'promo_codes', desc: 'Codes promotionnels, coupons et Mystery Box GSM' },
    promo_redemptions: { label: 'promo_redemptions', desc: 'Historique d\'utilisation des codes promos & vouchers' },
    referral_logs: { label: 'referral_logs', desc: 'Suivi parrainages ambassadeurs & commissions reversées' },
    academy_plans: { label: 'academy_plans', desc: 'Formules d\'abonnements aux cours NextGen Academy' },
    academy_tutorials: { label: 'academy_tutorials', desc: 'Catalogue officiel des cours PDF & documents techniques' },
    academy_subscriptions: { label: 'academy_subscriptions', desc: 'Souscriptions actives et abonnements des membres' },
    software_licenses: { label: 'software_licenses', desc: 'Catalogue licences logicielles & coffre-fort clés numériques' },
    wholesale_providers: { label: 'wholesale_providers', desc: 'Passerelles API grossistes multi-fournisseurs (DHRU, CodesWholesale...)' },
    schematics: { label: 'schematics', desc: 'Schémathèque matérielle, TestPoints EDL 9008 & Pinouts ISP' },
    rental_software_offers: { label: 'rental_software_offers', desc: 'Catalogue location de licences pro (10m, 20m, 30m, 1h à 7j)' },
    rental_master_slots: { label: 'rental_master_slots', desc: 'Coffre-fort AES-256 des licences maîtres & relais USB Cloud' },
    rental_sessions: { label: 'rental_sessions', desc: 'Sessions de location actives, cautions Escrow & empreintes HWID' },
    rental_security_logs: { label: 'rental_security_logs', desc: 'Journal d\'audit sécurité anti-partage & Kill-Switch Admin' },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100">Synchronisation Supabase PostgreSQL</h2>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  En direct
                </span>
              </div>
              <p className="text-xs text-slate-400 font-['JetBrains_Mono'] truncate max-w-md">
                {SUPABASE_URL}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchStatus}
              disabled={loading}
              title="Rafraîchir l'état"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Notification / Alert banner if needed */}
          {syncMessage && (
            <div className={`p-4 rounded-xl border flex items-start gap-3 ${
              syncMessage.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' 
                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
            }`}>
              {syncMessage.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-bold">{syncMessage.type === 'success' ? 'Succès de l\'opération' : 'Action requise'}</p>
                <p className="text-slate-300">{syncMessage.text}</p>
              </div>
            </div>
          )}

          {/* Quick Notice about Real Data Requirement */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-slate-200">Données Réelles GSM & RLS Sécurisées</span>
              </div>
              <p className="text-xs text-slate-400">
                La plateforme NextGenUnlockGSM est configurée pour synchroniser toutes les licences officielles, commandes et transactions avec votre instance Supabase.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={handleTriggerSync}
                disabled={syncing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all shadow-md shadow-emerald-500/20 disabled:opacity-50"
              >
                <Zap className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Synchronisation...' : 'Synchroniser Maintenant'}</span>
              </button>

              <button
                onClick={handlePurgeAllData}
                disabled={syncing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 transition-all disabled:opacity-50"
                title="Supprimer toutes les commandes, transactions et réinitialiser tous les soldes à 0"
              >
                <span>Vider & Remettre à Zéro</span>
              </button>
            </div>
          </div>

          {/* Table Status Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>État des Tables dans PostgreSQL</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                {statusData?.allTablesReady ? 'Toutes les tables sont actives' : 'Tables à déployer via SQL Editor'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {statusData?.tables && (Object.entries(statusData.tables) as [string, TableStatus][]).map(([table, stat]) => {
                const meta = tableLabels[table] || { label: table, desc: '' };
                const isReady = stat.exists;

                return (
                  <div 
                    key={table}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isReady 
                        ? 'bg-slate-950/60 border-emerald-500/20' 
                        : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-['JetBrains_Mono'] text-xs font-bold text-slate-200">
                          {meta.label}
                        </span>
                      </div>

                      {isReady ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Active ({stat.count} enreg.)</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          <AlertTriangle className="w-3 h-3" />
                          <span>En attente SQL</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{meta.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Guide for Schema Application */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-sky-400" />
                <span>Déploiement SQL en 1-Clic dans votre Supabase Dashboard</span>
              </h4>
              <a
                href="https://supabase.com/dashboard/project/mpvmggkhhqdrodfjucom/sql/new"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs font-bold text-sky-400 hover:text-sky-300 transition-colors"
              >
                <span>Ouvrir l'Éditeur SQL Supabase</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Pour initialiser l'ensemble des tables avec leurs règles RLS et injecter toutes les données réelles GSM (licences UnlockTool, FRP Samsung/Xiaomi, bypass iCloud, comptes techniciens et articles de base de connaissances) :
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                <span className="font-bold text-emerald-400 block mb-0.5">Étape 1</span>
                Copiez le script SQL complet avec le bouton ci-dessous.
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                <span className="font-bold text-emerald-400 block mb-0.5">Étape 2</span>
                Collez-le dans l'Éditeur SQL de votre tableau de bord Supabase.
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
                <span className="font-bold text-emerald-400 block mb-0.5">Étape 3</span>
                Cliquez sur "Run", puis revenez ici cliquer sur "Synchroniser Maintenant".
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                onClick={handleCopySql}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors border border-slate-700"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copied ? 'Copié dans le presse-papier !' : 'Copier supabase_schema.sql'}</span>
              </button>

              <button
                onClick={handleDownloadSql}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Télécharger le fichier .sql</span>
              </button>

              <button
                onClick={() => setShowSqlPreview(!showSqlPreview)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors border border-slate-800 ml-auto"
              >
                <span>{showSqlPreview ? 'Masquer le code SQL' : 'Aperçu du script SQL'}</span>
              </button>
            </div>

            {/* SQL Preview Box */}
            {showSqlPreview && (
              <div className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 max-h-60 overflow-y-auto">
                <pre className="text-[10px] font-['JetBrains_Mono'] text-slate-300 whitespace-pre leading-relaxed">
                  {sqlContent || '-- Chargement du script SQL...'}
                </pre>
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>Serveur NextGenUnlockGSM connecté à Supabase</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-colors"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
