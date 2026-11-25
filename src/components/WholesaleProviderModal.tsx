import React, { useState, useEffect } from 'react';
import { X, Key, Globe, DollarSign, CheckCircle2, AlertTriangle, Sparkles, RefreshCw, Server, ShieldCheck, Trash2, Layers, Tag } from 'lucide-react';
import { WholesaleProvider, ServiceCategory } from '../types';
import { api } from '../services/api';

interface WholesaleProviderModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: WholesaleProvider | null;
  isNew?: boolean;
  onSaved: (savedProvider: WholesaleProvider, isNew?: boolean) => void;
  onDeleted?: (providerId: string) => void;
}

const PROVIDER_TEMPLATES = [
  {
    name: 'Grossiste Personnalisé',
    slug: 'custom',
    categorySpecialty: 'ALL' as ServiceCategory | 'ALL',
    specialtyLabel: 'Multi-Services GSM & Déblocage',
    apiUrl: 'https://',
    description: 'Passerelle API directe personnalisée configurée par l\'administrateur.',
  },
  {
    name: 'UnlockBase World API',
    slug: 'unlockbase',
    categorySpecialty: 'CARRIER_UNLOCK' as ServiceCategory | 'ALL',
    specialtyLabel: 'Codes NCK & Déblocages Réseau',
    apiUrl: 'https://api.unlockbase.com/v2/json',
    description: 'Codes NCK constructeurs (Samsung, ZTE, Alcatel, Motorola) avec serveurs FOTA en direct.',
  },
  {
    name: 'SickW Global API',
    slug: 'sickw',
    categorySpecialty: 'IMEI_CHECKS' as ServiceCategory | 'ALL',
    specialtyLabel: 'Audits & Checks IMEI / iCloud',
    apiUrl: 'https://api.sickw.com/v1/check',
    description: 'Vérifications instantanées IMEI, FRP, Blacklist opérateur et statut iCloud.',
  },
  {
    name: 'HalabTech Direct API',
    slug: 'halabtech',
    categorySpecialty: 'LICENSES' as ServiceCategory | 'ALL',
    specialtyLabel: 'Licences & Outils d\'Atelier',
    apiUrl: 'https://api.halabtech.com/v1/reseller',
    description: 'Licences d\'outils d\'atelier (UnlockTool, SamFw, Chimera, Pandora, Octoplus).',
  },
  {
    name: 'DHRU Fusion Universal API',
    slug: 'dhru',
    categorySpecialty: 'ALL' as ServiceCategory | 'ALL',
    specialtyLabel: 'Hub DHRU Fusion Universel',
    apiUrl: 'https://dhru-server.com/api/index.php',
    description: 'Passerelle compatible avec tous les serveurs DHRU Fusion mondiaux.',
  },
  {
    name: 'GSMServer Central API',
    slug: 'gsmserver',
    categorySpecialty: 'FRP_RESET' as ServiceCategory | 'ALL',
    specialtyLabel: 'Déblocage FRP & Mi Account / iCloud',
    apiUrl: 'https://api.gsmserver.com/v3/dhru',
    description: 'Suppression Mi Account Xiaomi, FRP Samsung Knox et Apple iCloud.',
  },
];

export const WholesaleProviderModal: React.FC<WholesaleProviderModalProps> = ({
  isOpen,
  onClose,
  provider,
  isNew = false,
  onSaved,
  onDeleted,
}) => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [specialtyLabel, setSpecialtyLabel] = useState('Codes NCK & Déblocages');
  const [categorySpecialty, setCategorySpecialty] = useState<ServiceCategory | 'ALL'>('ALL');
  const [description, setDescription] = useState('');
  const [apiUrl, setApiUrl] = useState('');
  const [username, setUsername] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [balanceUsd, setBalanceUsd] = useState<number>(0);
  
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (provider) {
      setName(provider.name || '');
      setSlug(provider.slug || '');
      setSpecialtyLabel(provider.specialtyLabel || 'Multi-Services GSM');
      setCategorySpecialty(provider.categorySpecialty || 'ALL');
      setDescription(provider.description || '');
      setApiUrl(provider.apiUrl || '');
      setUsername(provider.username || '');
      setApiKey(provider.apiKey || '');
      setBalanceUsd(typeof provider.balanceUsd === 'number' ? provider.balanceUsd : 0);
      setTestResult(null);
      setError(null);
    } else if (isNew) {
      setName('');
      setSlug('');
      setSpecialtyLabel('Codes NCK & Déblocages');
      setCategorySpecialty('ALL');
      setDescription('');
      setApiUrl('');
      setUsername('');
      setApiKey('');
      setBalanceUsd(0);
      setTestResult(null);
      setError(null);
    }
  }, [provider, isNew]);

  if (!isOpen) return null;

  const handleApplyTemplate = (tmpl: typeof PROVIDER_TEMPLATES[0]) => {
    setName(tmpl.name);
    setSlug(tmpl.slug);
    setSpecialtyLabel(tmpl.specialtyLabel);
    setCategorySpecialty(tmpl.categorySpecialty);
    setApiUrl(tmpl.apiUrl);
    setDescription(tmpl.description);
  };

  const handleTestConnection = async () => {
    if (!apiUrl.trim()) {
      setError('Veuillez saisir l\'URL de l\'API du grossiste.');
      return;
    }
    setTesting(true);
    setTestResult(null);
    setError(null);

    try {
      const res = await api.testProviderConnection({
        dhruApiUrl: apiUrl,
        dhruUsername: username,
        dhruApiKey: apiKey,
      });

      setTestResult({
        success: true,
        message: `Connexion établie avec ${name || 'le serveur'} ! L'API est accessible et prête.`,
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Impossible de joindre l\'API du grossiste.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Le nom du grossiste est requis.');
      return;
    }
    if (!apiUrl.trim()) {
      setError('L\'URL de l\'API est requise.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const parsedBalance = Number(balanceUsd) || 0;
      const payload: Partial<WholesaleProvider> = {
        name: name.trim(),
        slug: slug.trim() || name.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 15),
        specialtyLabel: specialtyLabel.trim() || 'Services GSM',
        categorySpecialty,
        description: description.trim(),
        apiUrl: apiUrl.trim(),
        username: username.trim(),
        apiKey: apiKey.trim(),
        balanceUsd: parsedBalance,
        status: apiKey.trim() ? 'CONNECTED' : 'DISCONNECTED',
      };

      if (isNew) {
        const res = await api.createWholesaleProvider(payload);
        if (res.success && res.provider) {
          onSaved(res.provider, true);
          onClose();
        } else {
          throw new Error(res.message || 'Erreur lors de la création.');
        }
      } else if (provider) {
        const res = await api.updateWholesaleProvider(provider.id, payload);
        if (res.success && res.provider) {
          onSaved(res.provider, false);
          onClose();
        } else {
          throw new Error(res.message || 'Erreur lors de la mise à jour.');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'enregistrement.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!provider) return;
    if (!confirm(`Êtes-vous sûr de vouloir supprimer définitivement le grossiste "${provider.name}" ?`)) {
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      const res = await api.deleteWholesaleProvider(provider.id);
      if (res.success) {
        if (onDeleted) onDeleted(provider.id);
        onClose();
      } else {
        throw new Error(res.message || 'Erreur lors de la suppression.');
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de supprimer ce grossiste.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">
                {isNew ? 'Ajouter un Nouveau Grossiste API' : `Configurer : ${name || 'Grossiste'}`}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isNew ? 'Ajoutez vos propres passerelles revendeur officielles' : 'Liaison de clé API & Synchronisation de solde réel'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
          {/* Quick Templates selector for new provider */}
          {isNew && (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                Modèles rapides préconfigurés (Optionnel) :
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PROVIDER_TEMPLATES.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyTemplate(tmpl)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-amber-500/40 transition-colors"
                  >
                    {tmpl.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Info note */}
          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
            <div>
              <strong className="font-semibold block text-blue-200">Fonctionnement du Solde Grossiste :</strong>
              Indiquez ici le montant exact que vous avez payé / déposé chez votre grossiste. Vos clients paient sur votre Feexpay local, et l'API débitera ce solde dédié en USD lors des déblocages.
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Provider Name and Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-slate-400" />
                <span>Nom du Grossiste</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Mon Grossiste Privé / SickW"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                <span>Code Court / Slug</span>
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="Ex: DHRU_PRO"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs font-mono uppercase focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>

          {/* Category / Specialty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                <span>Catégorie Spécialité</span>
              </label>
              <select
                value={categorySpecialty}
                onChange={(e) => setCategorySpecialty(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              >
                <option value="ALL">Tous Services GSM (Universel)</option>
                <option value="CARRIER_UNLOCK">Codes NCK & Déblocage Réseau</option>
                <option value="IMEI_CHECKS">Audits & Checks IMEI</option>
                <option value="LICENSES">Licences & Activations Outils</option>
                <option value="FRP_RESET">FRP Reset & Comptes Cloud</option>
                <option value="ICLOUD_BYPASS">Services Apple & iCloud</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                <span>Libellé Spécialité</span>
              </label>
              <input
                type="text"
                value={specialtyLabel}
                onChange={(e) => setSpecialtyLabel(e.target.value)}
                placeholder="Ex: Codes NCK Réseau & FOTA"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
              />
            </div>
          </div>

          {/* API URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>URL du Endpoint API Grossiste</span>
            </label>
            <input
              type="url"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="https://api.votre-grossiste.com/v2/json"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs font-mono focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {/* Username / Reseller ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-400" />
              <span>Identifiant ou Nom d'Utilisateur Revendeur (Optionnel)</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Identifiant ou email du compte grossiste"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs font-mono focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {/* API Key */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>Clé API Secrète / Token Grossiste</span>
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Collez ici votre clé API fournie par le grossiste..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs font-mono focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {/* Balance USD */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                <span>Solde Réel Crédité chez ce Grossiste ($ USD)</span>
              </span>
              <span className="text-[11px] text-slate-400">
                Solde: <strong className="text-emerald-400 font-mono">${(Number(balanceUsd) || 0).toFixed(2)} USD</strong>
              </span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">$</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={balanceUsd}
                onChange={(e) => setBalanceUsd(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                className="w-full pl-8 pr-16 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 text-sm font-bold font-mono focus:outline-none focus:border-emerald-500/50"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">USD</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Renseignez le montant exact payé sur votre compte grossiste. Les 0.00 $ s'actualiseront avec votre versement.
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              <span>Description / Notes Internes</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Serveur principal pour les commandes NCK d'usine..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {/* Test connection feedback */}
          {testResult && (
            <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              testResult.success 
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' 
                : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
            }`}>
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing || !apiUrl.trim()}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30 text-xs font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                <span>{testing ? 'Test en cours...' : 'Tester Connexion API'}</span>
              </button>

              {!isNew && provider && onDeleted && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-3 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
                  title="Supprimer ce grossiste"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deleting ? 'Suppression...' : 'Supprimer'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{loading ? 'Enregistrement...' : isNew ? 'Ajouter le Grossiste' : 'Enregistrer les Modifications'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
