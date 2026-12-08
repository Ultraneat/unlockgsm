import React, { useState, useEffect } from 'react';
import { 
  FolderDown, 
  Search, 
  Download, 
  Cpu, 
  Eye, 
  CheckCircle2, 
  AlertTriangle, 
  Layers, 
  Zap, 
  FileText, 
  Maximize2, 
  Copy, 
  Check, 
  ExternalLink, 
  Smartphone, 
  Wrench, 
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Bot,
  Globe,
  Server,
  HardDrive,
  CloudDownload,
  FileCode,
  Plus,
  UploadCloud,
  Trash2,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { GsmSchematic, SchematicCategory, ChipsetType, DownloadMirror, UserProfile, PlatformSettings } from '../types';
import { api } from '../services/api';
import { uploadMediaToCloudflareR2, formatMediaBytes, ACCEPTED_MEDIA_EXTENSIONS } from '../services/cloudflareR2';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface SchematicsLibraryProps {
  onOpenAiAssistant?: (prefilledPrompt?: string) => void;
  isAdmin?: boolean;
  currentUser?: UserProfile | null;
}

const BRANDS = ['ALL', 'Tecno', 'Infinix', 'Itel', 'Samsung', 'Xiaomi', 'Apple', 'Huawei', 'Universal GSM'];

const CATEGORIES: { id: string; label: string; icon: any }[] = [
  { id: 'ALL', label: 'Toutes les ressources', icon: Layers },
  { id: 'EDL_TESTPOINT', label: 'TestPoints EDL 9008 / BROM', icon: Zap },
  { id: 'PCB_SCHEMATIC', label: 'Schémas PCB & Boardview', icon: Cpu },
  { id: 'ISP_PINOUT', label: 'Pinouts ISP (eMMC / UFS)', icon: Wrench },
  { id: 'DRIVERS_DA', label: 'Pilotes & DA Loaders', icon: FolderDown },
  { id: 'FIREHOSE', label: 'Loaders Firehose (.ELF)', icon: FileText },
];

const CHIPSETS: { id: string; label: string }[] = [
  { id: 'ALL', label: 'Tous Processeurs' },
  { id: 'QUALCOMM', label: 'Qualcomm Snapdragon' },
  { id: 'MEDIATEK', label: 'MediaTek Dimensity / Helio' },
  { id: 'EXYNOS', label: 'Samsung Exynos' },
  { id: 'UNISOC', label: 'Unisoc / Spreadtrum' },
  { id: 'APPLE_SILICON', label: 'Apple Bionic' },
  { id: 'KIRIN', label: 'HiSilicon Kirin' },
];

export const SchematicsLibrary: React.FC<SchematicsLibraryProps> = ({ 
  onOpenAiAssistant,
  isAdmin = false,
  currentUser: propUser,
}) => {
  const [schematics, setSchematics] = useState<GsmSchematic[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedChipset, setSelectedChipset] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModalItem, setActiveModalItem] = useState<GsmSchematic | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [activePinpoint, setActivePinpoint] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(propUser || null);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);

  // Admin Create Schematic Modal + Cloudflare R2 Upload state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingSchematic, setCreatingSchematic] = useState(false);
  const [uploadingPreview, setUploadingPreview] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [previewInfo, setPreviewInfo] = useState<string | null>(null);
  const [docInfo, setDocInfo] = useState<string | null>(null);
  const [formBrand, setFormBrand] = useState('Tecno');
  const [formSeries, setFormSeries] = useState('Camon');
  const [formModelName, setFormModelName] = useState('');
  const [formModelCode, setFormModelCode] = useState('');
  const [formChipset, setFormChipset] = useState('Qualcomm Snapdragon / MediaTek');
  const [formChipsetType, setFormChipsetType] = useState<ChipsetType>('QUALCOMM');
  const [formCategory, setFormCategory] = useState<SchematicCategory>('EDL_TESTPOINT');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formEdlInstructions, setFormEdlInstructions] = useState('');
  const [formPreviewUrl, setFormPreviewUrl] = useState('');
  const [formDocUrl, setFormDocUrl] = useState('');
  const [formFileSize, setFormFileSize] = useState('');

  const canManageSchematics = isAdmin || userProfile?.role === 'admin' || userProfile?.role === 'manager';

  useEffect(() => {
    if (propUser) setUserProfile(propUser);
  }, [propUser]);

  useEffect(() => {
    loadUserAndSettings();
  }, []);

  useEffect(() => {
    const activeUser = propUser || userProfile;
    if (activeUser && activeUser.role !== 'client') {
      loadSchematics();
    } else {
      setSchematics([]);
      setLoading(false);
    }
  }, [selectedBrand, selectedCategory, selectedChipset, propUser?.id, propUser?.role, userProfile?.id, userProfile?.role]);

  const loadUserAndSettings = async () => {
    try {
      const [u, s] = await Promise.all([
        api.getProfile().catch(() => null),
        api.getPlatformSettings().catch(() => null),
      ]);
      setUserProfile(u);
      if (s) setSettings(s);
    } catch (e) {
      console.error(e);
    }
  };

  const loadSchematics = async () => {
    const activeUser = propUser || userProfile;
    if (!activeUser || activeUser.role === 'client') {
      setSchematics([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getSchematics({
        brand: selectedBrand,
        category: selectedCategory,
        chipset_type: selectedChipset,
        search: searchQuery
      });
      setSchematics(data);
    } catch (err) {
      console.error('Erreur chargement schémas:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadSchematics();
  };

  const handleDownload = async (item: GsmSchematic) => {
    setDownloadingId(item.id);
    setDownloadNotice(null);
    try {
      const result = await api.downloadSchematic(item.id);
      
      // Update local downloads count
      setSchematics(prev => prev.map(s => s.id === item.id ? { ...s, downloads_count: result.downloads_count } : s));
      if (activeModalItem?.id === item.id) {
        setActiveModalItem(prev => prev ? { ...prev, downloads_count: result.downloads_count } : null);
      }

      if (result.charged) {
        setDownloadNotice({
          type: 'success',
          message: `⚡ Téléchargement effectué ! ${result.charged_amount} XOF ont été déduits de votre solde. Nouveau solde : ${result.wallet_balance?.toLocaleString('fr-FR')} XOF.`
        });
      } else {
        setDownloadNotice({
          type: 'success',
          message: `🎁 Téléchargement gratuit réussi ! (Inclus dans votre quota mensuel atelier).`
        });
      }

      // Refresh profile to keep balance & download quota updated
      loadUserAndSettings();

      // Trigger actual file download
      const link = document.createElement('a');
      link.href = result.download_url;
      link.setAttribute('download', result.filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      setDownloadNotice({
        type: 'error',
        message: err.message || 'Erreur lors du téléchargement'
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const handleUploadSchematicMedia = async (e: React.ChangeEvent<HTMLInputElement>, target: 'preview' | 'doc') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'preview') {
      setUploadingPreview(true);
      setPreviewInfo(null);
    } else {
      setUploadingDoc(true);
      setDocInfo(null);
    }
    try {
      const uploaded = await uploadMediaToCloudflareR2(file, 'schematics');
      if (target === 'preview') {
        setFormPreviewUrl(uploaded.url);
        setPreviewInfo(`Photo compressée (${formatMediaBytes(uploaded.originalBytes)} → ${formatMediaBytes(uploaded.compressedBytes)}, -${uploaded.savingsPercent}%)`);
      } else {
        setFormDocUrl(uploaded.url);
        setFormFileSize(formatMediaBytes(uploaded.compressedBytes));
        setDocInfo(`Fichier R2 (${formatMediaBytes(uploaded.originalBytes)} → ${formatMediaBytes(uploaded.compressedBytes)}, -${uploaded.savingsPercent}%)`);
      }
    } catch (err: any) {
      setDownloadNotice({
        type: 'error',
        message: err?.message || 'Erreur lors de la compression/envoi vers Cloudflare R2.',
      });
    } finally {
      if (target === 'preview') setUploadingPreview(false);
      else setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleCreateSchematic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formModelName.trim() || !formBrand.trim()) return;
    setCreatingSchematic(true);
    try {
      const res = await api.createSchematic({
        brand: formBrand.trim(),
        series: formSeries.trim() || 'Général',
        model_name: formModelName.trim(),
        model_code: formModelCode.trim(),
        chipset: formChipset.trim() || 'Multi-Chipset',
        chipset_type: formChipsetType,
        category: formCategory,
        title: formTitle.trim() || `Schéma ${formBrand} ${formModelName}`,
        description: formDescription.trim(),
        edl_instructions: formEdlInstructions.trim(),
        preview_image_url: formPreviewUrl.trim() || undefined,
        schematic_pdf_url: formDocUrl.trim() || undefined,
        file_url: formDocUrl.trim() || '#',
        file_size: formFileSize.trim() || '1.0 MB',
      });
      setDownloadNotice({ type: 'success', message: res.message });
      setShowCreateModal(false);
      setFormModelName('');
      setFormModelCode('');
      setFormTitle('');
      setFormDescription('');
      setFormEdlInstructions('');
      setFormPreviewUrl('');
      setFormDocUrl('');
      setFormFileSize('');
      setPreviewInfo(null);
      setDocInfo(null);
      await loadSchematics();
    } catch (err: any) {
      setDownloadNotice({ type: 'error', message: err?.message || 'Erreur création schéma' });
    } finally {
      setCreatingSchematic(false);
    }
  };

  const handleDeleteSchematic = async (item: GsmSchematic) => {
    if (!confirm(`Supprimer le schéma "${item.title}" ?`)) return;
    try {
      const res = await api.deleteSchematic(item.id);
      setDownloadNotice({ type: 'success', message: res.message });
      setSchematics(prev => prev.filter(s => s.id !== item.id));
    } catch (err: any) {
      setDownloadNotice({ type: 'error', message: err?.message || 'Erreur suppression schéma' });
    }
  };

  const handleMirrorClick = async (item: GsmSchematic, mirrorUrl: string) => {
    try {
      const result = await api.downloadSchematic(item.id);
      setSchematics(prev => prev.map(s => s.id === item.id ? { ...s, downloads_count: result.downloads_count } : s));
      if (activeModalItem?.id === item.id) {
        setActiveModalItem(prev => prev ? { ...prev, downloads_count: result.downloads_count } : null);
      }
    } catch (err) {
      console.error('Erreur suivi miroir:', err);
    }
    window.open(mirrorUrl, '_blank', 'noopener,noreferrer');
  };

  const getMirrorSourceBadge = (source: DownloadMirror['source']) => {
    switch (source) {
      case 'SAMFW':
        return { name: 'SamFw Direct', bg: 'bg-blue-500/15 text-blue-300 border-blue-500/30' };
      case 'SAMMOBILE':
        return { name: 'SamMobile FOTA', bg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
      case 'XIAOMIFIRMWARE':
        return { name: 'XiaomiFirmwareUpdater', bg: 'bg-orange-500/15 text-orange-300 border-orange-500/30' };
      case 'MIFIRM':
        return { name: 'MiFirmware Official', bg: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
      case 'HOVATEK':
        return { name: 'Hovatek GSM', bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      case 'NEEDROM':
        return { name: 'Needrom Certified', bg: 'bg-purple-500/15 text-purple-300 border-purple-500/30' };
      case 'FIRMWAREFILE':
        return { name: 'FirmwareFile', bg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
      case 'HALABTECH':
        return { name: 'HalabTech', bg: 'bg-rose-500/15 text-rose-300 border-rose-500/30' };
      case 'EASYFIRMWARE':
        return { name: 'Easy-Firmware', bg: 'bg-teal-500/15 text-teal-300 border-teal-500/30' };
      case 'GITHUB':
        return { name: 'GitHub GSM Repo', bg: 'bg-slate-700/60 text-slate-200 border-slate-600' };
      case 'OFFICIAL_CDN':
        return { name: 'Serveur Constructeur', bg: 'bg-emerald-600/20 text-emerald-200 border-emerald-500/40' };
      default:
        return { name: 'Miroir Officiel', bg: 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  };

  const getCategoryBadge = (cat: SchematicCategory) => {
    switch (cat) {
      case 'EDL_TESTPOINT':
        return { label: 'TestPoint EDL / BROM', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'PCB_SCHEMATIC':
        return { label: 'Schéma Boardview', bg: 'bg-sky-500/10 text-sky-400 border-sky-500/30' };
      case 'ISP_PINOUT':
        return { label: 'Pinout ISP Direct', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
      case 'DRIVERS_DA':
        return { label: 'Pilote & DA Loader', bg: 'bg-teal-500/10 text-teal-400 border-teal-500/30' };
      case 'FIREHOSE':
        return { label: 'Loader Firehose .ELF', bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
      default:
        return { label: 'Documentation GSM', bg: 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  };

  const effectiveUser = propUser || userProfile;

  if (!effectiveUser || effectiveUser.role === 'client') {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4 max-w-2xl mx-auto my-12 shadow-2xl">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
          <Wrench className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-100">
          {!effectiveUser
            ? 'Connexion Technicien PRO Requise'
            : 'Ressource Réservée aux Techniciens et Ateliers Agréés'}
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Les schémas électroniques PCB, les diagrammes de cartes mères Boardview, les points de test EDL 9008 et les pinouts ISP eMMC/UFS sont réservés exclusivement aux professionnels connectés de la réparation GSM.
        </p>
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-amber-300 font-medium text-left space-y-2">
          <p className="font-bold flex items-center gap-1.5 text-amber-400">
            <ShieldCheck className="w-4 h-4" />
            Pourquoi cet accès est-il restreint ?
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-300 text-[11px]">
            <li>Manipulation de tensions micros-électroniques sur cartes mères.</li>
            <li>Prévention du risque de court-circuit irrémédiable.</li>
            <li>Ressources professionnelles soumises au quota et à la tarification atelier.</li>
          </ul>
        </div>
        <p className="text-xs text-slate-500">
          {!effectiveUser ? (
            <>Connectez-vous avec un compte <strong>Technicien PRO</strong> pour consulter la schémathèque et les TestPoints EDL.</>
          ) : (
            <>Vous êtes réparateur GSM ? Contactez l'administrateur pour passer votre compte au statut <strong>Technicien PRO</strong>.</>
          )}
        </p>
      </div>
    );
  }

  const freeQuota = settings?.free_edl_downloads_per_month ?? 1;
  const userDownloadsCount = userProfile?.monthly_edl_downloads_count ?? 0;
  const remainingFreeDownloads = Math.max(0, freeQuota - userDownloadsCount);
  const extraPriceXof = settings?.edl_download_price_xof ?? 150;

  return (
    <div className="space-y-6">
      {/* Download Alert Notice */}
      {downloadNotice && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
          downloadNotice.type === 'success' 
            ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300' 
            : 'bg-rose-950/40 border-rose-500/50 text-rose-300'
        }`}>
          <span>{downloadNotice.message}</span>
          <button onClick={() => setDownloadNotice(null)} className="font-bold underline text-xs">Fermer</button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Base Matérielle Officielle d'Atelier GSM</span>
              </div>
              
              {userProfile?.role !== 'admin' && (
                <div className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  remainingFreeDownloads > 0 
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  {remainingFreeDownloads > 0 
                    ? `🎁 Quota Mensuel: ${remainingFreeDownloads}/${freeQuota} Gratuit(s) disponible(s)`
                    : `⚡ Quota Gratuit Épuisé (${extraPriceXof} XOF/téléchargement)`}
                </div>
              )}
            </div>

            <h2 className="text-xl md:text-2xl font-black text-slate-100 tracking-tight">
              Centre Universel Schémas, TestPoints EDL & Pinouts ISP
            </h2>
            <p className="text-xs md:text-sm text-slate-400 mt-1 max-w-2xl">
              Diagrammes électroniques, points de court-circuit EDL 9008, brochages ISP eMMC/UFS et chargeurs DA certifiés pour toutes les marques de téléphones portables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Serveurs Miroirs & Stockage Cloudflare R2</span>
            </div>
            {canManageSchematics && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter Schéma (R2)</span>
              </button>
            )}
            <button
              onClick={() => loadSchematics()}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-all"
              title="Actualiser la bibliothèque"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Global Filter Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par modèle (ex: Camon 30 Pro, SM-S928B, Redmi Note 13, X6850...)"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-all"
            />
          </div>

          <select
            value={selectedChipset}
            onChange={(e) => setSelectedChipset(e.target.value)}
            className="px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 focus:border-emerald-500 rounded-xl text-xs text-slate-300 focus:outline-none"
          >
            {CHIPSETS.map(c => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5 shrink-0"
          >
            <Search className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Filtrer</span>
          </button>
        </form>

        {/* Brand Chips */}
        <ScrollableTabsRow accentColor="emerald" wrapperClassName="mt-4">
          {BRANDS.map(brand => (
            <button
              key={brand}
              onClick={() => setSelectedBrand(brand)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                selectedBrand === brand
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:border-slate-700'
              }`}
            >
              {brand === 'ALL' ? 'Toutes les marques' : brand}
            </button>
          ))}
        </ScrollableTabsRow>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {CATEGORIES.map(cat => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                isActive
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 shadow-sm'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 mb-2 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span className="text-xs font-bold leading-tight">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Schematics Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Chargement de la schémathèque GSM...</p>
        </div>
      ) : schematics.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/40 border border-slate-800 rounded-3xl p-8 space-y-3">
          <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-200">Aucun schéma ou TestPoint trouvé pour ces critères</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Essayez d'élargir la recherche ou demandez à l'assistance technique de fournir le protocole de connexion pour votre modèle.
          </p>
          {onOpenAiAssistant && (
            <button
              onClick={() => onOpenAiAssistant(`Besoin du schéma TestPoint EDL et protocole pour ${searchQuery || selectedBrand}`)}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
            >
              <Bot className="w-4 h-4" />
              <span>Contacter le Support Technique 24/7</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {schematics.map(item => {
            const badge = getCategoryBadge(item.category);
            const isDownloading = downloadingId === item.id;

            return (
              <div
                key={item.id}
                className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-all group shadow-md"
              >
                <div>
                  {/* Top tags */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg}`}>
                      {badge.label}
                    </span>
                    <span className="text-[11px] text-slate-400 font-['JetBrains_Mono']">
                      {item.file_size}
                    </span>
                  </div>

                  {/* Title & Brand */}
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        {item.brand} • {item.series}
                      </div>
                      <h3 className="text-sm font-bold text-slate-100 group-hover:text-emerald-300 transition-colors">
                        {item.model_name}
                      </h3>
                      {item.model_code && (
                        <span className="text-[10px] text-slate-500 font-['JetBrains_Mono']">
                          Code: {item.model_code}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Chipset & Description */}
                  <div className="mt-3 bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/60 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <Cpu className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span className="truncate">{item.chipset}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Hardware testpoints summary */}
                  {item.testpoints && item.testpoints.length > 0 && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{item.testpoints.length} points de test géoréférencés (Boardview HD)</span>
                    </div>
                  )}

                  {/* Official Mirrors Badge */}
                  {item.mirrors && item.mirrors.length > 0 && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-300 bg-slate-950/40 px-2 py-1 rounded-lg border border-slate-800/60">
                      <Globe className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span className="truncate">
                        <strong>{item.mirrors.length} serveurs miroirs officiels</strong> ({item.mirrors.map(m => getMirrorSourceBadge(m.source).name).slice(0, 2).join(', ')})
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setActiveModalItem(item)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                    >
                      <Eye className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Inspecter</span>
                    </button>
                    {canManageSchematics && (
                      <button
                        onClick={() => handleDeleteSchematic(item)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all"
                        title="Supprimer ce schéma"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => handleDownload(item)}
                    disabled={isDownloading}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all"
                  >
                    {isDownloading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                    )}
                    <span>Télécharger</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INTERACTIVE BOARDVIEW & HARDWARE INSPECTOR */}
      {/* ========================================================================= */}
      {activeModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 relative">
            {/* Close button */}
            <button
              onClick={() => setActiveModalItem(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center font-bold text-sm"
            >
              ✕
            </button>

            {/* Modal Header */}
            <div className="flex items-start gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                    {activeModalItem.brand} • {activeModalItem.series}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                    v{activeModalItem.version}
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-100">
                  {activeModalItem.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 font-['JetBrains_Mono']">
                  Modèle : {activeModalItem.model_name} ({activeModalItem.model_code}) | SOC : {activeModalItem.chipset}
                </p>
              </div>
            </div>

            {/* Interactive Boardview / TestPoint Canvas Viewer */}
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 group">
                <div className="aspect-[16/9] w-full relative">
                  <img
                    src={activeModalItem.preview_image_url || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80'}
                    alt="Schéma PCB Boardview"
                    className="w-full h-full object-cover filter contrast-125 brightness-90"
                  />
                  <div className="absolute inset-0 bg-slate-950/30" />

                  {/* TestPoints Pins on Image */}
                  {activeModalItem.testpoints?.map(tp => (
                    <div
                      key={tp.id}
                      style={{ left: `${tp.x}%`, top: `${tp.y}%` }}
                      onClick={() => setActivePinpoint(tp.id)}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all z-20 group/pin`}
                    >
                      <div className="relative flex items-center justify-center">
                        <span 
                          className="w-4 h-4 rounded-full border-2 border-white shadow-lg animate-ping absolute opacity-75"
                          style={{ backgroundColor: tp.color || '#10B981' }}
                        />
                        <span 
                          className="w-5 h-5 rounded-full border-2 border-white shadow-xl flex items-center justify-center text-[10px] font-black text-slate-950"
                          style={{ backgroundColor: tp.color || '#10B981' }}
                        >
                          ●
                        </span>
                        
                        {/* Pin tooltip */}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900/95 border border-slate-700 px-3 py-1.5 rounded-xl text-[11px] text-slate-100 shadow-xl whitespace-nowrap pointer-events-none z-30">
                          <strong>{tp.label}</strong> : {tp.description}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800 text-[11px] text-slate-300 flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Cliquez sur les points lumineux pour inspecter les lignes de tension et signaux</span>
                </div>
              </div>

              {/* Protocol instructions */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-emerald-400" />
                  <span>Procédure de Connexion Atelier (EDL / BROM Mode)</span>
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900 p-3 rounded-xl border border-slate-800/80 font-mono">
                  {activeModalItem.edl_instructions || 'Connectez le point de test à la masse avant d\'insérer le câble USB.'}
                </p>

                {/* TestPoints detail list */}
                {activeModalItem.testpoints && activeModalItem.testpoints.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400">Points de test identifiés :</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeModalItem.testpoints.map(tp => (
                        <div key={tp.id} className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-slate-200">{tp.label}</span>
                            <p className="text-[11px] text-slate-400">{tp.description}</p>
                          </div>
                          <button
                            onClick={() => handleCopy(tp.label)}
                            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200"
                            title="Copier le nom"
                          >
                            {copiedText === tp.label ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Official Download Mirrors (ROMs & Loaders) */}
              {activeModalItem.mirrors && activeModalItem.mirrors.length > 0 && (
                <div className="bg-slate-950/90 border border-slate-800/90 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-100 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-cyan-400" />
                      <span>Serveurs & Miroirs d'Origine Officiels (ROMs d'Usine & Loaders)</span>
                    </h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {activeModalItem.mirrors.length} miroirs certifiés
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Sources officielles directes reconnues pour le modèle {activeModalItem.model_name} (Serveurs FOTA Samsung, Xiaomi Fastboot, Needrom, Hovatek, HalabTech & GitHub).
                  </p>

                  <div className="space-y-2">
                    {activeModalItem.mirrors.map((mirror, index) => {
                      const badge = getMirrorSourceBadge(mirror.source);
                      return (
                        <div 
                          key={index} 
                          className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badge.bg}`}>
                                {badge.name}
                              </span>
                              <span className="text-xs font-bold text-slate-200">
                                {mirror.label}
                              </span>
                              {mirror.speed === 'HIGH_SPEED' && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                                  ⚡ Débit Max
                                </span>
                              )}
                              {mirror.speed === 'OFFICIAL' && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                                  🏛️ Serveur FOTA
                                </span>
                              )}
                            </div>
                            {mirror.description && (
                              <p className="text-[11px] text-slate-400">
                                {mirror.description}
                              </p>
                            )}
                          </div>

                          <button
                            onClick={() => handleMirrorClick(activeModalItem, mirror.url)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-slate-700 hover:border-emerald-400 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shrink-0 justify-center"
                          >
                            <span>Télécharger via {badge.name}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Modal footer actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>
                    {activeModalItem.downloads_count === 0
                      ? "Fiche technique certifiée atelier (0 téléchargement)"
                      : activeModalItem.downloads_count === 1
                      ? "1 téléchargement enregistré sur la plateforme"
                      : `${activeModalItem.downloads_count.toLocaleString('fr-FR')} téléchargements enregistrés sur la plateforme`}
                  </span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {onOpenAiAssistant && (
                    <button
                      onClick={() => {
                        const targetItem = activeModalItem;
                        setActiveModalItem(null);
                        onOpenAiAssistant(
                          `J'ai besoin de la procédure complète de déblocage / flash atelier pour le ${targetItem.brand} ${targetItem.model_name} (Code: ${targetItem.model_code || 'N/A'}, Processeur: ${targetItem.chipset}, Catégorie: ${targetItem.category}). Quels sont les points de test exacts, les précautions matérielles et les outils recommandés ?`
                        );
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-all"
                    >
                      <Bot className="w-4 h-4 text-emerald-400" />
                      <span>Demander la procédure au Support</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleDownload(activeModalItem)}
                    disabled={downloadingId === activeModalItem.id}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all w-full sm:w-auto justify-center"
                  >
                    {downloadingId === activeModalItem.id ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 stroke-[2.5]" />
                    )}
                    <span>Télécharger le Schéma & Fiche Technique</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* ADMIN MODAL: AJOUTER UN SCHÉMA AVEC COMPRESSION CLOUDFLARE R2            */}
      {/* ========================================================================= */}
      {showCreateModal && canManageSchematics && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5 relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Nouveau Schéma / TestPoint (Cloudflare R2)</h3>
                  <p className="text-[11px] text-slate-400">Compression automatique qualité HD sur Cloudflare R2 — zéro egress Supabase</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSchematic} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Marque *</label>
                  <input
                    type="text"
                    required
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                    placeholder="Ex: Tecno, Samsung, Apple..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Modèle *</label>
                  <input
                    type="text"
                    required
                    value={formModelName}
                    onChange={(e) => setFormModelName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                    placeholder="Ex: Camon 30 Pro 5G"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Code Modèle</label>
                  <input
                    type="text"
                    value={formModelCode}
                    onChange={(e) => setFormModelCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono"
                    placeholder="Ex: CL8 / SM-S928B"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Série</label>
                  <input
                    type="text"
                    value={formSeries}
                    onChange={(e) => setFormSeries(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Catégorie</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as SchematicCategory)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  >
                    <option value="EDL_TESTPOINT">TestPoint EDL 9008 / BROM</option>
                    <option value="PCB_SCHEMATIC">Schéma PCB & Boardview</option>
                    <option value="ISP_PINOUT">Pinout ISP (eMMC / UFS)</option>
                    <option value="DRIVERS_DA">Pilotes & DA Loaders</option>
                    <option value="FIREHOSE">Loader Firehose (.ELF)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Processeur (SoC)</label>
                  <select
                    value={formChipsetType}
                    onChange={(e) => setFormChipsetType(e.target.value as ChipsetType)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  >
                    <option value="QUALCOMM">Qualcomm Snapdragon</option>
                    <option value="MEDIATEK">MediaTek Dimensity / Helio</option>
                    <option value="EXYNOS">Samsung Exynos</option>
                    <option value="UNISOC">Unisoc / Spreadtrum</option>
                    <option value="APPLE_SILICON">Apple Silicon</option>
                    <option value="KIRIN">HiSilicon Kirin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Titre du Schéma</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  placeholder="Laisser vide pour génération automatique"
                />
              </div>

              {/* Upload Photo PCB & Fichier Technique vers Cloudflare R2 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Photo PCB / TestPoint (R2 WebP)</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPreview}
                    onChange={(e) => handleUploadSchematicMedia(e, 'preview')}
                    className="w-full text-[11px] text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-500/15 file:text-emerald-300 file:font-bold"
                  />
                  {uploadingPreview && <p className="text-[11px] text-amber-400">Compression WebP & envoi R2...</p>}
                  {previewInfo && <p className="text-[11px] text-emerald-400 font-medium">{previewInfo}</p>}
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Fichier Schéma (PDF/Word/TXT/Média R2)</span>
                  </label>
                  <input
                    type="file"
                    accept={ACCEPTED_MEDIA_EXTENSIONS}
                    disabled={uploadingDoc}
                    onChange={(e) => handleUploadSchematicMedia(e, 'doc')}
                    className="w-full text-[11px] text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-500/15 file:text-cyan-300 file:font-bold"
                  />
                  {uploadingDoc && <p className="text-[11px] text-amber-400">Compression max & envoi R2...</p>}
                  {docInfo && <p className="text-[11px] text-cyan-400 font-medium">{docInfo}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Description / Détails</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white"
                  placeholder="Points de test EDL 9008, pistes VCCQ / CMD / CLK..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Procédure de connexion Atelier</label>
                <textarea
                  rows={2}
                  value={formEdlInstructions}
                  onChange={(e) => setFormEdlInstructions(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono"
                  placeholder="Débrancher batterie, court-circuiter TP1 à GND..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingSchematic || uploadingPreview || uploadingDoc}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{creatingSchematic ? 'Publication...' : 'Enregistrer le Schéma'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
