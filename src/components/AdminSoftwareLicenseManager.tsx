import React, { useState, useEffect, useMemo } from 'react';
import { 
  KeyRound, 
  Plus, 
  Edit3, 
  Trash2, 
  RefreshCw, 
  Search, 
  ShieldCheck, 
  Laptop, 
  Sparkles, 
  Cpu, 
  FileText, 
  Zap, 
  Terminal, 
  Check, 
  AlertTriangle, 
  Building2, 
  Lock, 
  Sliders, 
  DollarSign, 
  TrendingUp, 
  Server, 
  CheckCircle2, 
  ExternalLink 
} from 'lucide-react';
import { 
  SoftwareProduct, 
  SoftwareCategory, 
  ActivationMode, 
  WholesaleProvider, 
  UserProfile, 
  Currency,
  PlatformSettings
} from '../types';
import { api } from '../services/api';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AdminSoftwareLicenseManagerProps {
  currentUser: UserProfile;
  currency: Currency;
  platformSettings: PlatformSettings;
  onRefreshSettings: () => Promise<void>;
}

export const AdminSoftwareLicenseManager: React.FC<AdminSoftwareLicenseManagerProps> = ({
  currency,
  platformSettings,
  onRefreshSettings,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'vault' | 'providers'>('catalog');
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SoftwareCategory>('ALL');

  // Product Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<SoftwareProduct> | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Bulk Keys Vault Modal
  const [isVaultModalOpen, setIsVaultModalOpen] = useState(false);
  const [targetProductForVault, setTargetProductForVault] = useState<SoftwareProduct | null>(null);
  const [bulkKeysText, setBulkKeysText] = useState('');
  const [savingVaultKeys, setSavingVaultKeys] = useState(false);
  const [vaultSuccessMsg, setVaultSuccessMsg] = useState<string | null>(null);

  // Provider Edit Modal
  const [editingProvider, setEditingProvider] = useState<WholesaleProvider | null>(null);
  const [testingProvider, setTestingProvider] = useState(false);
  const [providerTestResult, setProviderTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [savingProvider, setSavingProvider] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await api.getSoftwareLicenses();
      setProducts(data);
    } catch (err) {
      console.error('Erreur chargement licences logicielles admin:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  // Software Wholesale Providers
  const softwareProviders = useMemo(() => {
    return (platformSettings.wholesaleProviders || []).filter(
      (p) =>
        p.categorySpecialty === 'SOFTWARE_LICENSES' ||
        p.id.includes('soft') ||
        p.id.includes('codes') ||
        p.id.includes('kinguin') ||
        p.id.includes('kaspersky') ||
        p.id.includes('halab') ||
        p.id.includes('gsmserver')
    );
  }, [platformSettings.wholesaleProviders]);

  const totalVaultKeysCount = useMemo(() => {
    return products.reduce((acc, p) => acc + (Array.isArray(p.keysVault) ? p.keysVault.length : 0), 0);
  }, [products]);

  // Handle Save / Create Product
  const handleSaveProduct = async () => {
    if (!editingProduct?.name || !editingProduct?.category || !editingProduct?.priceXOF) {
      setEditError('Le nom, la catégorie et le prix de vente XOF sont obligatoires.');
      return;
    }

    try {
      setSavingProduct(true);
      setEditError(null);

      if (editingProduct.id) {
        // Update
        const res = await api.updateSoftwareLicense(editingProduct.id, editingProduct);
        if (res) {
          setIsEditModalOpen(false);
          setEditingProduct(null);
          await loadProducts();
        }
      } else {
        // Create
        const res = await api.createSoftwareLicense(editingProduct);
        if (res) {
          setIsEditModalOpen(false);
          setEditingProduct(null);
          await loadProducts();
        }
      }
    } catch (err: any) {
      setEditError(err.message || 'Erreur lors de l\'enregistrement du logiciel.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Confirmez-vous la suppression définitive du logiciel "${name}" ?`)) return;
    try {
      await api.deleteSoftwareLicense(id);
      await loadProducts();
    } catch (err: any) {
      alert(`Erreur: ${err.message || 'Échec de suppression'}`);
    }
  };

  // Bulk keys import
  const handleImportVaultKeys = async () => {
    if (!targetProductForVault) return;
    const lines = bulkKeysText
      .split(/[\n,;]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 5);

    if (lines.length === 0) {
      alert('Veuillez coller au moins une clé de licence valide.');
      return;
    }

    try {
      setSavingVaultKeys(true);
      const res = await api.addLicenseKeysToVault(targetProductForVault.id, lines);
      if (res.success) {
        setVaultSuccessMsg(`${lines.length} clé(s) ajoutée(s) avec succès ! Nouveau stock : ${res.newStock}`);
        setBulkKeysText('');
        await loadProducts();
        setTimeout(() => {
          setVaultSuccessMsg(null);
          setIsVaultModalOpen(false);
          setTargetProductForVault(null);
        }, 1500);
      }
    } catch (err: any) {
      alert(`Erreur d'importation : ${err.message}`);
    } finally {
      setSavingVaultKeys(false);
    }
  };

  // Provider Save & Test
  const handleSaveProvider = async () => {
    if (!editingProvider) return;
    try {
      setSavingProvider(true);
      const updatedList = (platformSettings.wholesaleProviders || []).map((p) =>
        p.id === editingProvider.id ? editingProvider : p
      );

      // If new provider not in list, append it
      if (!updatedList.some((p) => p.id === editingProvider.id)) {
        updatedList.push(editingProvider);
      }

      await api.updateSettings({ wholesaleProviders: updatedList });
      await onRefreshSettings();
      setEditingProvider(null);
      setProviderTestResult(null);
    } catch (err: any) {
      alert(`Erreur sauvegarde fournisseur : ${err.message}`);
    } finally {
      setSavingProvider(false);
    }
  };

  const handleTestProvider = async () => {
    if (!editingProvider) return;
    try {
      setTestingProvider(true);
      setProviderTestResult(null);
      const res = await api.testWholesaleProviderConnection(editingProvider.id);
      setProviderTestResult({
        success: res.success,
        message: res.message || (res.success ? 'Connexion API Grossiste établie avec succès.' : 'Échec de connexion.'),
      });
    } catch (err: any) {
      setProviderTestResult({
        success: false,
        message: err.message || 'Erreur lors du test de l\'API grossiste.',
      });
    } finally {
      setTestingProvider(false);
    }
  };

  const handleQuickAddProviderBalance = async (provId: string, amount: number) => {
    try {
      const updatedList = (platformSettings.wholesaleProviders || []).map((p) => {
        if (p.id === provId) {
          const currentBal = typeof p.balanceUsd === 'number' ? p.balanceUsd : 0;
          return {
            ...p,
            balanceUsd: Number((currentBal + amount).toFixed(2)),
            status: 'CONNECTED' as const
          };
        }
        return p;
      });
      await api.updateSettings({ wholesaleProviders: updatedList });
      await onRefreshSettings();
    } catch (err: any) {
      alert(`Erreur : ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-bold">
              <KeyRound className="w-3.5 h-3.5" />
              <span>GESTION ADMINISTRATIVE D'USINE</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-100">
              Licences Logicielles & Fabricants Directs
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Gérez les logiciels (Windows, Antivirus, Ateliers, Design), configurez les marges en temps réel, stockez les clés dans le coffre-fort et connectez vos grossistes API d'usine.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                setEditingProduct({
                  name: '',
                  brand: 'Microsoft',
                  category: 'OS_SYSTEM',
                  categoryLabel: 'Systèmes & OS',
                  activationType: 'INSTANT_AUTO_KEY',
                  priceXOF: 15000,
                  priceUSD: 25,
                  wholesaleCostXOF: 3000,
                  wholesaleCostUSD: 5,
                  validityDuration: 'À Vie',
                  deviceCount: '1 Appareil',
                  availableStock: 10,
                  deliveryTime: 'Instantané (3 sec)',
                  instructions: 'Accédez aux Paramètres Windows > Activation et saisissez votre clé.',
                  oneClickScriptSupported: true,
                  powershellTemplate: 'slmgr /ipk {KEY} && slmgr /ato',
                  officialDownloadUrl: 'https://www.microsoft.com/software-download',
                  status: 'ACTIVE',
                  isPopular: false,
                });
                setEditError(null);
                setIsEditModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Logiciel</span>
            </button>

            <button
              onClick={loadProducts}
              className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
              title="Actualiser la liste"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick Stats Bento */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2">
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
              <Laptop className="w-3.5 h-3.5 text-amber-400" />
              <span>Programmes en Vente</span>
            </div>
            <div className="text-xl font-black text-slate-100">{products.length}</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Clés dans Coffre-Fort</span>
            </div>
            <div className="text-xl font-black text-emerald-400">{totalVaultKeysCount}</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Fabricants & Grossistes</span>
            </div>
            <div className="text-xl font-black text-cyan-300">
              {softwareProviders.length || 6}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
              <span>Marge Moyenne Estimée</span>
            </div>
            <div className="text-xl font-black text-purple-300">+350%</div>
          </div>
        </div>

        {/* Sub-tabs switch */}
        <div className="pt-2 border-t border-slate-800">
          <ScrollableTabsRow accentColor="amber">
            <button
              onClick={() => setActiveSubTab('catalog')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-2 ${
                activeSubTab === 'catalog'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              <span>Catalogue des Logiciels ({products.length})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('vault')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-2 ${
                activeSubTab === 'vault'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Coffre-Fort des Clés ({totalVaultKeysCount})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('providers')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-2 ${
                activeSubTab === 'providers'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Fabricants & Grossistes API ({softwareProviders.length || 6})</span>
            </button>
          </ScrollableTabsRow>
        </div>
      </div>

      {/* VIEW 1: CATALOGUE DES LOGICIELS */}
      {activeSubTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrer un logiciel..."
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <ScrollableTabsRow accentColor="amber" wrapperClassName="w-full sm:flex-1 sm:min-w-0">
              {(['ALL', 'OS_SYSTEM', 'OFFICE_PRODUCTIVITY', 'ANTIVIRUS_SECURITY', 'GSM_WORKSHOP', 'DESIGN_CREATIVE'] as SoftwareCategory[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-all ${
                    selectedCategory === cat
                      ? 'bg-slate-700 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {cat === 'ALL'
                    ? 'Tous'
                    : cat === 'OS_SYSTEM'
                    ? 'Windows'
                    : cat === 'OFFICE_PRODUCTIVITY'
                    ? 'Office'
                    : cat === 'ANTIVIRUS_SECURITY'
                    ? 'Antivirus'
                    : cat === 'GSM_WORKSHOP'
                    ? 'GSM'
                    : 'Design'}
                </button>
              ))}
            </ScrollableTabsRow>
          </div>

          {/* Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-[10px] text-slate-400 uppercase font-black tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3.5 px-4">Logiciel & Marque</th>
                    <th className="py-3.5 px-3">Type & Validité</th>
                    <th className="py-3.5 px-3">Coût d'Usine</th>
                    <th className="py-3.5 px-3">Prix de Vente</th>
                    <th className="py-3.5 px-3">Marge Nette</th>
                    <th className="py-3.5 px-3">Stock & Provision API</th>
                    <th className="py-3.5 px-3">Statut</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {filteredProducts.map((p) => {
                    const marginXOF = p.priceXOF - (p.wholesaleCostXOF || 0);
                    const marginPercent = p.wholesaleCostXOF > 0 ? Math.round((marginXOF / p.wholesaleCostXOF) * 100) : 100;
                    const vaultStock = p.keysVault?.length || 0;
                    
                    // Trouver le grossiste associé pour les produits API
                    const assignedProv = softwareProviders.find(
                      sp => sp.id === p.assignedProviderId || sp.slug === p.brand.toLowerCase()
                    );
                    const apiCapacity = assignedProv && (p.wholesaleCostUSD || 1) > 0 
                      ? Math.floor(assignedProv.balanceUsd / (p.wholesaleCostUSD || 1)) 
                      : 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                              <KeyRound className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-100">{p.name}</div>
                              <div className="text-[10px] text-slate-500">{p.brand} • {p.categoryLabel}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="space-y-0.5">
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 font-semibold text-slate-300">
                              {p.validityDuration}
                            </span>
                            <div className="text-[10px] text-slate-400">
                              {p.activationType === 'INSTANT_AUTO_KEY'
                                ? 'Clé OEM Coffre'
                                : p.activationType === 'INSTANT_AUTO_API'
                                ? 'API Serveur Usine'
                                : 'Compte Manuel'}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 font-mono text-slate-400">
                          <div>{p.wholesaleCostXOF ? `${p.wholesaleCostXOF.toLocaleString('fr-FR')} XOF` : '0 XOF'}</div>
                          {p.wholesaleCostUSD > 0 && (
                            <div className="text-[10px] text-slate-500">${p.wholesaleCostUSD}</div>
                          )}
                        </td>

                        <td className="py-3.5 px-3 font-mono font-bold text-amber-400">
                          {p.priceXOF.toLocaleString('fr-FR')} XOF
                        </td>

                        <td className="py-3.5 px-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                            +{marginPercent}%
                          </span>
                        </td>

                        <td className="py-3.5 px-3">
                          {p.activationType === 'INSTANT_AUTO_KEY' ? (
                            <button
                              onClick={() => {
                                setTargetProductForVault(p);
                                setBulkKeysText('');
                                setIsVaultModalOpen(true);
                              }}
                              className={`px-2.5 py-1 rounded-xl text-[10px] font-black border transition-all flex items-center gap-1 ${
                                vaultStock > 0
                                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
                              }`}
                              title="Alimenter le stock de clés dans le coffre"
                            >
                              <Lock className="w-3 h-3" />
                              <span>{vaultStock} clés dans coffre +</span>
                            </button>
                          ) : p.activationType === 'INSTANT_AUTO_API' ? (
                            assignedProv ? (
                              <div className="space-y-1">
                                {assignedProv.balanceUsd >= (p.wholesaleCostUSD || 1) ? (
                                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold">
                                    <Zap className="w-3 h-3 text-cyan-400" />
                                    <span>API Active ({apiCapacity} dispo)</span>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                                    <AlertTriangle className="w-3 h-3 text-amber-400" />
                                    <span>Solde API $0.00 requis</span>
                                  </div>
                                )}
                                <div className="text-[9px] text-slate-500 font-mono">
                                  {assignedProv.name.split(' ')[0]} : ${assignedProv.balanceUsd?.toFixed(2)}
                                </div>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">API non liée</span>
                            )
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/20 font-semibold">
                              Liaison Compte
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              p.status === 'ACTIVE'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setEditingProduct({ ...p });
                                setEditError(null);
                                setIsEditModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all"
                              title="Modifier les prix et caractéristiques"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all"
                              title="Supprimer ce logiciel"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: COFFRE-FORT NUMERIQUE (VAULT) */}
      {activeSubTab === 'vault' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-400" />
                  Coffre-Fort & Stock de Clés Numériques
                </h3>
                <p className="text-xs text-slate-400">
                  Toutes les clés enregistrées sont délivrées instantanément au client dès paiement. Vous pouvez alimenter le coffre en collant des listes de clés en masse.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {products.map((prod) => {
                const vaultCount = prod.keysVault?.length || 0;
                return (
                  <div
                    key={prod.id}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-500 font-bold uppercase">{prod.brand}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                            vaultCount > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {vaultCount} en réserve
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-100 mt-1">{prod.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{prod.validityDuration} • {prod.deviceCount}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-amber-400">
                        {prod.priceXOF.toLocaleString('fr-FR')} XOF
                      </span>
                      <button
                        onClick={() => {
                          setTargetProductForVault(prod);
                          setBulkKeysText('');
                          setIsVaultModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Alimenter Stock</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: FABRICANTS & GROSSISTES D'USINE */}
      {activeSubTab === 'providers' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-100 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-cyan-400" />
                Fabricants d'Usine & Grossistes Partenaires API
              </h3>
              <p className="text-xs text-slate-400">
                Fournisseurs officiels intégrés pour l'achat de licences au prix de gros d'usine (Windows, Office, Kaspersky, Outils Ateliers GSM, VPN). Modifiez vos clés d'API et testez la liaison à tout moment.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {softwareProviders.map((prov) => (
                <div
                  key={prov.id}
                  className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-black text-xs">
                          API
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-100">{prov.name}</h4>
                          <div className="text-[10px] text-slate-500">ID: {prov.id}</div>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          prov.status === 'CONNECTED'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {prov.status}
                      </span>
                    </div>

                    <div className="p-3 bg-slate-900 rounded-xl space-y-1.5 text-xs text-slate-400 font-mono">
                      <div className="truncate">
                        <span className="text-slate-500">Endpoint :</span> {prov.apiUrl || 'https://api.grossiste.com/v1'}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Solde Réel Déposé :</span>
                        <span className="text-emerald-400 font-bold">${prov.balanceUsd?.toFixed(2) || '0.00'}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 italic pt-1 border-t border-slate-800">
                        {prov.balanceUsd > 0
                          ? '✅ Compte provisionné : délivrance automatique activée.'
                          : '⚠️ Solde $0.00 : réapprovisionnez votre compte grossiste pour activer les commandes API.'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500 font-bold uppercase mr-1">Créditer :</span>
                      <button
                        onClick={() => handleQuickAddProviderBalance(prov.id, 50)}
                        className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black transition-all"
                        title="Ajouter 50$ de solde grossiste"
                      >
                        +$50
                      </button>
                      <button
                        onClick={() => handleQuickAddProviderBalance(prov.id, 200)}
                        className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black transition-all"
                        title="Ajouter 200$ de solde grossiste"
                      >
                        +$200
                      </button>
                      <button
                        onClick={() => handleQuickAddProviderBalance(prov.id, 500)}
                        className="px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-black transition-all"
                        title="Ajouter 500$ de solde grossiste"
                      >
                        +$500
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setEditingProvider({ ...prov });
                        setProviderTestResult(null);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Sliders className="w-3.5 h-3.5 text-amber-400" />
                      <span>Paramètres & Clés</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit / Create Software Product */}
      {isEditModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full space-y-5 shadow-2xl relative my-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                  Éditeur de Logiciel & Licence
                </span>
                <h3 className="text-lg font-black text-slate-100">
                  {editingProduct.id ? `Modifier : ${editingProduct.name}` : 'Nouveau Logiciel au Catalogue'}
                </h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-300">Nom du Logiciel / Programme :</label>
                <input
                  type="text"
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="Ex: Windows 11 Professionnel OEM"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Marque / Éditeur :</label>
                <input
                  type="text"
                  value={editingProduct.brand || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                  placeholder="Ex: Microsoft, Kaspersky, UnlockTool..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Catégorie :</label>
                <select
                  value={editingProduct.category || 'OS_SYSTEM'}
                  onChange={(e) => {
                    const cat = e.target.value as SoftwareCategory;
                    const label =
                      cat === 'OS_SYSTEM'
                        ? 'Systèmes & OS'
                        : cat === 'OFFICE_PRODUCTIVITY'
                        ? 'Office & Bureautique'
                        : cat === 'ANTIVIRUS_SECURITY'
                        ? 'Sécurité & Antivirus'
                        : cat === 'GSM_WORKSHOP'
                        ? 'Outils GSM Atelier'
                        : cat === 'DESIGN_CREATIVE'
                        ? 'Design & Créatif'
                        : cat === 'UTILITIES_VPN'
                        ? 'Utilitaires & VPN'
                        : 'IA & Développeurs';
                    setEditingProduct({ ...editingProduct, category: cat, categoryLabel: label });
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  <option value="OS_SYSTEM">Systèmes & OS (Windows)</option>
                  <option value="OFFICE_PRODUCTIVITY">Office & Bureautique</option>
                  <option value="ANTIVIRUS_SECURITY">Sécurité & Antivirus</option>
                  <option value="GSM_WORKSHOP">Outils GSM & Ateliers</option>
                  <option value="DESIGN_CREATIVE">Design & Multimédia</option>
                  <option value="UTILITIES_VPN">Utilitaires & VPN</option>
                  <option value="AI_DEVELOPMENT">IA & Développeurs</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Mode d'Activation :</label>
                <select
                  value={editingProduct.activationType || 'INSTANT_AUTO_KEY'}
                  onChange={(e) => setEditingProduct({ ...editingProduct, activationType: e.target.value as ActivationMode })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  <option value="INSTANT_AUTO_KEY">⚡ Clé Numérique Immédiate (Stock Coffre)</option>
                  <option value="INSTANT_AUTO_API">🤖 API Fabricant / Grossiste Direct</option>
                  <option value="MANUAL_ACCOUNT">📧 Invitation / Liaison Compte Officiel</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Prix de Vente Client (XOF) :</label>
                <input
                  type="number"
                  value={editingProduct.priceXOF || ''}
                  onChange={(e) => {
                    const xof = Number(e.target.value);
                    setEditingProduct({ ...editingProduct, priceXOF: xof, priceUSD: Number((xof / 600).toFixed(1)) });
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-amber-400 font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Coût d'Achat Grossiste Usine (XOF) :</label>
                <input
                  type="number"
                  value={editingProduct.wholesaleCostXOF || ''}
                  onChange={(e) => {
                    const wXof = Number(e.target.value);
                    setEditingProduct({ ...editingProduct, wholesaleCostXOF: wXof, wholesaleCostUSD: Number((wXof / 600).toFixed(1)) });
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-300 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Durée de Validité :</label>
                <input
                  type="text"
                  value={editingProduct.validityDuration || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, validityDuration: e.target.value })}
                  placeholder="Ex: À Vie, 1 An, 3 Mois..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Appareils Autorisés :</label>
                <input
                  type="text"
                  value={editingProduct.deviceCount || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, deviceCount: e.target.value })}
                  placeholder="Ex: 1 PC, 3 Appareils..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <label className="font-bold text-slate-300">Description courte :</label>
              <textarea
                value={editingProduct.description || ''}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                rows={2}
                placeholder="Description concise pour les acheteurs..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1 text-xs">
              <label className="font-bold text-slate-300">Lien Officiel de Téléchargement :</label>
              <input
                type="text"
                value={editingProduct.officialDownloadUrl || ''}
                onChange={(e) => setEditingProduct({ ...editingProduct, officialDownloadUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-4 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={editingProduct.oneClickScriptSupported || false}
                  onChange={(e) => setEditingProduct({ ...editingProduct, oneClickScriptSupported: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500"
                />
                <span>Supporte le script PowerShell d'activation 1-clic</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={editingProduct.isPopular || false}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isPopular: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500"
                />
                <span>Mettre en avant (Badge Plébiscité)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveProduct}
                disabled={savingProduct}
                className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2"
              >
                {savingProduct ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>Enregistrer & Synchroniser</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Import Vault Keys */}
      {isVaultModalOpen && targetProductForVault && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl relative">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">
                  Alimentation du Coffre-Fort
                </span>
                <h3 className="text-base font-black text-slate-100">
                  Ajout de Clés : {targetProductForVault.name}
                </h3>
              </div>
              <button
                onClick={() => setIsVaultModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {vaultSuccessMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{vaultSuccessMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                Collez vos clés de licences authentiques (1 par ligne) :
              </label>
              <textarea
                value={bulkKeysText}
                onChange={(e) => setBulkKeysText(e.target.value)}
                placeholder={'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX\nYYYYY-YYYYY-YYYYY-YYYYY-YYYYY'}
                rows={6}
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-100 font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
              <p className="text-[11px] text-slate-500">
                Stock actuel : <span className="text-emerald-400 font-bold">{targetProductForVault.keysVault?.length || 0}</span> clés prêtes.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsVaultModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Fermer
              </button>
              <button
                onClick={handleImportVaultKeys}
                disabled={savingVaultKeys}
                className="px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                {savingVaultKeys ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Sécuriser dans le Coffre</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit Wholesale Provider Credentials */}
      {editingProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl relative">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wide">
                  Configuration API Grossiste Partenaire
                </span>
                <h3 className="text-base font-black text-slate-100">{editingProvider.name}</h3>
              </div>
              <button
                onClick={() => setEditingProvider(null)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {providerTestResult && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
                  providerTestResult.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {providerTestResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{providerTestResult.message}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-300">Endpoint API URL :</label>
                <input
                  type="text"
                  value={editingProvider.apiUrl || ''}
                  onChange={(e) => setEditingProvider({ ...editingProvider, apiUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">API Key / Client ID :</label>
                <input
                  type="text"
                  value={editingProvider.apiKey || ''}
                  onChange={(e) => setEditingProvider({ ...editingProvider, apiKey: e.target.value })}
                  placeholder="Ex: cw_live_xxxxxxxxxx"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">API Secret / Token :</label>
                <input
                  type="password"
                  value={editingProvider.apiSecret || ''}
                  onChange={(e) => setEditingProvider({ ...editingProvider, apiSecret: e.target.value })}
                  placeholder="••••••••••••••••••••"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Solde Dépositaire Grossiste ($ USD) :</label>
                <input
                  type="number"
                  value={editingProvider.balanceUsd ?? 0}
                  onChange={(e) => setEditingProvider({ ...editingProvider, balanceUsd: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={handleTestProvider}
                disabled={testingProvider}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingProvider ? 'animate-spin text-amber-400' : ''}`} />
                <span>Tester la Connexion</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditingProvider(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSaveProvider}
                  disabled={savingProvider}
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs shadow-lg shadow-cyan-500/20 flex items-center gap-1.5"
                >
                  {savingProvider ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Enregistrer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
