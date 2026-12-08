import React, { useState, useEffect, useMemo } from 'react';
import { 
  KeyRound, 
  Search, 
  ShieldCheck, 
  Laptop, 
  Sparkles, 
  Copy, 
  Check, 
  Terminal, 
  Download, 
  ExternalLink, 
  PhoneCall, 
  RefreshCw, 
  Layers, 
  Cpu, 
  FileText, 
  Zap,
  Info,
  CheckCircle2,
  AlertTriangle,
  Wallet
} from 'lucide-react';
import { 
  SoftwareProduct, 
  SoftwareCategory, 
  UserProfile, 
  Currency, 
  SoftwareOrderResult 
} from '../types';
import { api } from '../services/api';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface SoftwareLicensesViewProps {
  currentUser: UserProfile | null;
  currency: Currency;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenWalletModal: () => void;
  onNavigateTab?: (tab: string) => void;
}

const CATEGORIES: { key: SoftwareCategory; label: string; icon: React.ElementType }[] = [
  { key: 'ALL', label: 'Toutes les Licences', icon: Layers },
  { key: 'OS_SYSTEM', label: 'Systèmes & Windows', icon: Laptop },
  { key: 'OFFICE_PRODUCTIVITY', label: 'Office & Productivité', icon: FileText },
  { key: 'ANTIVIRUS_SECURITY', label: 'Sécurité & Antivirus', icon: ShieldCheck },
  { key: 'GSM_WORKSHOP', label: 'Outils GSM & Ateliers', icon: Cpu },
  { key: 'DESIGN_CREATIVE', label: 'Design & Multimédia', icon: Sparkles },
  { key: 'UTILITIES_VPN', label: 'Utilitaires & VPN', icon: Zap },
  { key: 'AI_DEVELOPMENT', label: 'IA & Développeurs', icon: Terminal },
];

export const SoftwareLicensesView: React.FC<SoftwareLicensesViewProps> = ({
  currentUser,
  currency,
  onOpenAuth,
  onOpenWalletModal,
  onNavigateTab,
}) => {
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<SoftwareCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Ordering Modal
  const [selectedProduct, setSelectedProduct] = useState<SoftwareProduct | null>(null);
  const [userEmailInput, setUserEmailInput] = useState(currentUser?.email || '');
  const [targetUsernameInput, setTargetUsernameInput] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  // Success Result Modal
  const [orderResult, setOrderResult] = useState<SoftwareOrderResult | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Phone CID Decoder Assistant Modal
  const [isCidModalOpen, setIsCidModalOpen] = useState(false);
  const [cidInput, setCidInput] = useState('');
  const [cidResult, setCidResult] = useState<string | null>(null);
  const [cidLoading, setCidLoading] = useState(false);
  const [cidError, setCidError] = useState<string | null>(null);
  const [copiedCid, setCopiedCid] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await api.getSoftwareLicenses();
      setProducts(data);
    } catch (err) {
      console.error('Erreur chargement licences:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const formatPrice = (priceXOF: number, priceUSD: number) => {
    if (currency === 'USD') {
      return `$${priceUSD.toFixed(2)}`;
    }
    return `${priceXOF.toLocaleString('fr-FR')} XOF`;
  };

  const handleOpenOrder = (prod: SoftwareProduct) => {
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    setSelectedProduct(prod);
    setUserEmailInput(currentUser.email || '');
    setTargetUsernameInput('');
    setOrderNotes('');
    setOrderError(null);
  };

  const handleConfirmOrder = async () => {
    if (!selectedProduct || !currentUser) return;

    // Check balance
    let finalPriceXOF = selectedProduct.priceXOF;
    if (currentUser.role === 'technician' && selectedProduct.wholesaleCostXOF > 0) {
      finalPriceXOF = Math.round(selectedProduct.wholesaleCostXOF * 1.15);
    }

    if (currentUser.wallet_balance < finalPriceXOF) {
      setOrderError(
        `Solde insuffisant (${currentUser.wallet_balance.toLocaleString('fr-FR')} XOF). Il vous manque ${(finalPriceXOF - currentUser.wallet_balance).toLocaleString('fr-FR')} XOF. Veuillez recharger votre portefeuille.`
      );
      return;
    }

    // Validation for account-based licenses
    if (selectedProduct.activationType === 'MANUAL_ACCOUNT' && !userEmailInput.trim()) {
      setOrderError('Veuillez renseigner votre adresse email pour la liaison du compte.');
      return;
    }
    if (selectedProduct.activationType === 'INSTANT_AUTO_API' && !targetUsernameInput.trim()) {
      setOrderError('Veuillez renseigner votre nom d\'utilisateur (Username) officiel.');
      return;
    }

    try {
      setOrdering(true);
      setOrderError(null);
      const res = await api.orderSoftwareLicense(selectedProduct.id, {
        userEmail: userEmailInput.trim(),
        targetUsername: targetUsernameInput.trim(),
        notes: orderNotes.trim(),
      });

      if (res.success) {
        setOrderResult(res);
        setSelectedProduct(null);
        // Refresh products stock
        loadProducts();
      }
    } catch (err: any) {
      setOrderError(err.message || 'Échec lors de la commande de la licence.');
    } finally {
      setOrdering(false);
    }
  };

  const handleCopy = (text: string, isScript = false) => {
    navigator.clipboard.writeText(text);
    if (isScript) {
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } else {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const handleDecodeCid = async () => {
    if (!currentUser) {
      setIsCidModalOpen(false);
      onOpenAuth('login');
      return;
    }
    if (!cidInput.trim()) {
      setCidError('Veuillez renseigner votre Installation ID (IID).');
      return;
    }
    try {
      setCidLoading(true);
      setCidError(null);
      const res = await api.decodePhoneCid(cidInput.trim());
      if (res.success) {
        setCidResult(res.cid);
      }
    } catch (err: any) {
      setCidError(err.message || 'Impossible de générer le CID.');
    } finally {
      setCidLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-slate-800/80 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-bold tracking-wide">
              <KeyRound className="w-3.5 h-3.5" />
              <span>HUB MONDIAL DE LICENCES NUMÉRIQUES & OEM D'USINE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
              Activation Immédiate de Logiciels & Programmes
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Licences authentiques directes de fabricants et grossistes : Windows 11/10 Pro, Office 2024, Kaspersky, UnlockTool, Adobe, IDM et VPN. Clés certifiées avec activation en 1-clic ou assistant téléphonique automatisé.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                if (!currentUser) {
                  onOpenAuth('login');
                  return;
                }
                setCidInput('');
                setCidResult(null);
                setCidError(null);
                setIsCidModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-slate-800/90 hover:bg-slate-800 text-amber-300 border border-amber-500/30 font-bold text-xs flex items-center gap-2 transition-all shadow-lg hover:border-amber-400/60"
            >
              <PhoneCall className="w-4 h-4 text-amber-400" />
              <span>Générateur CID Téléphone</span>
            </button>

            {currentUser && (
              <div className="px-4 py-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center gap-2.5">
                <Wallet className="w-4 h-4 text-emerald-400" />
                <div className="text-left">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Votre Solde</div>
                  <div className="text-xs font-black text-emerald-300">
                    {currentUser.wallet_balance.toLocaleString('fr-FR')} XOF
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search & Categories */}
        <div className="mt-8 space-y-4">
          <div className="relative max-w-xl">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un logiciel (ex: Windows 11, Office, UnlockTool, Kaspersky, Adobe)..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all"
            />
          </div>

          {/* Category Chips */}
          <ScrollableTabsRow accentColor="amber" className="snap-x">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 snap-start ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25'
                      : 'bg-slate-900/80 text-slate-300 hover:text-slate-100 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </ScrollableTabsRow>
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
          <p className="text-xs text-slate-400 font-medium">Chargement des licences disponibles auprès des grossistes...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/60 border border-slate-800 rounded-3xl p-8 space-y-3">
          <KeyRound className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">Aucun logiciel ne correspond à votre recherche</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Essayez de modifier vos termes de recherche ou sélectionnez une autre catégorie pour explorer le catalogue.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProducts.map((prod) => {
            const isTechnician = currentUser?.role === 'technician';
            const techPriceXOF = prod.wholesaleCostXOF > 0 ? Math.round(prod.wholesaleCostXOF * 1.15) : prod.priceXOF;
            const techPriceUSD = prod.wholesaleCostUSD > 0 ? Number((prod.wholesaleCostUSD * 1.15).toFixed(1)) : prod.priceUSD;

            return (
              <div
                key={prod.id}
                className="group relative flex flex-col justify-between bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-3xl p-5 sm:p-6 transition-all shadow-lg hover:shadow-2xl space-y-4"
              >
                {prod.isPopular && (
                  <div className="absolute top-4 right-4 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                    Plébiscité
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                        {prod.brand} • {prod.categoryLabel}
                      </span>
                      <h3 className="text-sm sm:text-base font-black text-slate-100 group-hover:text-amber-300 transition-colors leading-snug">
                        {prod.name}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {prod.description}
                  </p>

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700/60 text-[10px] font-semibold text-slate-300">
                      {prod.validityDuration}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700/60 text-[10px] font-semibold text-slate-300">
                      {prod.deviceCount}
                    </span>
                    {prod.activationType === 'INSTANT_AUTO_KEY' ? (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        Clé Immédiate
                      </span>
                    ) : prod.activationType === 'INSTANT_AUTO_API' ? (
                      <span className="px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-bold text-cyan-400 flex items-center gap-1">
                        <RefreshCw className="w-3 h-3" />
                        API Fabricant Direct
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg bg-purple-500/10 border border-purple-500/30 text-[10px] font-bold text-purple-400 flex items-center gap-1">
                        <Info className="w-3 h-3" />
                        Liaison Compte
                      </span>
                    )}
                    {prod.oneClickScriptSupported && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10px] font-bold text-amber-300">
                        1-Clic PowerShell
                      </span>
                    )}
                  </div>
                </div>

                {/* Pricing & Order action */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">Tarif Officiel</div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base sm:text-lg font-black text-amber-400">
                        {isTechnician ? formatPrice(techPriceXOF, techPriceUSD) : formatPrice(prod.priceXOF, prod.priceUSD)}
                      </span>
                      {isTechnician && prod.priceXOF !== techPriceXOF && (
                        <span className="text-[10px] text-slate-500 line-through">
                          {formatPrice(prod.priceXOF, prod.priceUSD)}
                        </span>
                      )}
                    </div>
                    {isTechnician && (
                      <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">
                        Tarif Revendeur Atelier
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleOpenOrder(prod)}
                    className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all flex items-center gap-1.5 shrink-0"
                  >
                    <span>Activer</span>
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: Order & Activate */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl relative">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                  Commande & Délivrance de Licence
                </span>
                <h3 className="text-lg font-black text-slate-100">{selectedProduct.name}</h3>
                <p className="text-xs text-slate-400">{selectedProduct.description}</p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {orderError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{orderError}</span>
              </div>
            )}

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Type de délivrance :</span>
                <span className="font-bold text-slate-200">
                  {selectedProduct.activationType === 'INSTANT_AUTO_KEY'
                    ? '⚡ Clé Numérique Immédiate'
                    : selectedProduct.activationType === 'INSTANT_AUTO_API'
                    ? '🤖 Activation Automatique Serveur'
                    : '📧 Liaison par Invitation Officielle'}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Validité :</span>
                <span className="font-bold text-slate-200">{selectedProduct.validityDuration}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Délai d'obtention :</span>
                <span className="font-bold text-emerald-400">{selectedProduct.deliveryTime}</span>
              </div>
              <div className="flex justify-between text-slate-200 pt-2 border-t border-slate-800/80 font-bold">
                <span>Montant à débiter :</span>
                <span className="text-amber-400 text-sm font-black">
                  {currentUser?.role === 'technician' && selectedProduct.wholesaleCostXOF > 0
                    ? formatPrice(Math.round(selectedProduct.wholesaleCostXOF * 1.15), selectedProduct.wholesaleCostUSD * 1.15)
                    : formatPrice(selectedProduct.priceXOF, selectedProduct.priceUSD)}
                </span>
              </div>
            </div>

            {/* Inputs depending on activation type */}
            {selectedProduct.activationType === 'MANUAL_ACCOUNT' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">
                  Adresse Email pour invitation officielle (ex: compte Microsoft, Adobe, Canva) :
                </label>
                <input
                  type="email"
                  value={userEmailInput}
                  onChange={(e) => setUserEmailInput(e.target.value)}
                  placeholder="votre.email@exemple.com"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            {selectedProduct.activationType === 'INSTANT_AUTO_API' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">
                  Nom d'utilisateur enregistré (Username officiel, ex: UnlockTool, Chimera) :
                </label>
                <input
                  type="text"
                  value={targetUsernameInput}
                  onChange={(e) => setTargetUsernameInput(e.target.value)}
                  placeholder="Votre nom d'utilisateur (Username)"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">
                Notes ou instructions spécifiques (Optionnel) :
              </label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Ex: PC de secours atelier, version 64 bits..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedProduct(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-bold transition-all"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmOrder}
                disabled={ordering}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {ordering ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Délivrance en cours...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Payer & Récupérer ma Clé</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Success Delivery Result */}
      {orderResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl relative">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40 shrink-0">
                <Check className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">
                  Activation Réussie
                </span>
                <h3 className="text-lg font-black text-slate-100">Votre Clé Officielle est Prête !</h3>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {orderResult.message}
            </p>

            {/* License Key Box */}
            {orderResult.licenseKey && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span>Clé de produit officielle (Licence) :</span>
                  <span className="text-[10px] text-emerald-400 font-semibold">Garantie Authentique</span>
                </label>
                <div className="flex items-center gap-2 p-3 bg-slate-950 border border-slate-800 rounded-2xl">
                  <code className="text-xs font-mono font-bold text-amber-400 flex-1 truncate select-all">
                    {orderResult.licenseKey}
                  </code>
                  <button
                    onClick={() => handleCopy(orderResult.licenseKey || '')}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs flex items-center gap-1.5 transition-all shrink-0"
                  >
                    {copiedKey ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copié !</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* PowerShell 1-Click Script */}
            {orderResult.powershellScript && (
              <div className="space-y-2 bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-amber-400" />
                    Activation Windows en 1-Clic (PowerShell)
                  </span>
                  <button
                    onClick={() => handleCopy(orderResult.powershellScript || '', true)}
                    className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1"
                  >
                    {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedScript ? 'Commande copiée !' : 'Copier la commande'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Ouvrez PowerShell en administrateur sur votre PC et collez cette commande pour activer Windows immédiatement :
                </p>
                <code className="block p-2 bg-slate-900 rounded-lg text-[11px] font-mono text-emerald-300 break-all select-all">
                  {orderResult.powershellScript}
                </code>
              </div>
            )}

            {/* Official Download Link */}
            {orderResult.officialDownloadUrl && (
              <div className="flex items-center justify-between p-3 bg-slate-950/60 border border-slate-800 rounded-2xl text-xs">
                <span className="text-slate-400">Installateur officiel du fabricant :</span>
                <a
                  href={orderResult.officialDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Télécharger</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </div>
            )}

            {/* Instructions */}
            {orderResult.activationInstructions && (
              <div className="space-y-1 text-xs text-slate-400 bg-slate-950/40 p-3 rounded-2xl border border-slate-800/60">
                <div className="font-bold text-slate-200 mb-1">Instructions d'activation :</div>
                <p className="whitespace-pre-line leading-relaxed">{orderResult.activationInstructions}</p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setOrderResult(null);
                  if (onNavigateTab) onNavigateTab('client_orders');
                }}
                className="text-xs text-slate-400 hover:text-slate-200 underline font-semibold"
              >
                Voir dans Mes Commandes
              </button>

              <button
                onClick={() => setOrderResult(null)}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 transition-all"
              >
                Terminer & Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Microsoft Phone Confirmation ID (CID) Decoder Assistant */}
      {isCidModalOpen && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl relative">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                  Assistant Décodeur Téléphonique Officiel
                </span>
                <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
                  <PhoneCall className="w-5 h-5 text-amber-400" />
                  Générateur Confirmation ID (CID)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Activez votre Windows ou Office même sans connexion internet ou si l'activation par téléphone vous est demandée par Microsoft.
                </p>
              </div>
              <button
                onClick={() => setIsCidModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            {cidError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{cidError}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300">
                Saisissez votre Installation ID (IID - 9 blocs de chiffres affichés sur votre écran) :
              </label>
              <textarea
                value={cidInput}
                onChange={(e) => setCidInput(e.target.value)}
                placeholder="Exemple : 1234567-2345678-3456789-4567890-5678901-6789012-7890123-8901234-9012345"
                rows={3}
                className="w-full p-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-100 font-mono placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
              <p className="text-[11px] text-slate-500">
                Astuce : Tapez la commande <code className="text-amber-400 font-mono">slui 4</code> sous Windows pour afficher votre écran d'Installation ID.
              </p>
            </div>

            {cidResult && (
              <div className="p-4 bg-slate-950 border border-emerald-500/40 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Confirmation ID (CID) Décodé avec Succès :
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(cidResult);
                      setCopiedCid(true);
                      setTimeout(() => setCopiedCid(false), 2000);
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1"
                  >
                    {copiedCid ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCid ? 'Copié !' : 'Copier CID'}</span>
                  </button>
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl font-mono text-xs font-black text-amber-300 text-center tracking-wider select-all">
                  {cidResult}
                </div>
                <p className="text-[11px] text-slate-400 text-center">
                  Saisissez les 8 blocs (A à H) dans l'assistant Microsoft pour finaliser l'activation.
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsCidModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-bold transition-all"
              >
                Fermer
              </button>
              <button
                onClick={handleDecodeCid}
                disabled={cidLoading}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {cidLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Décodage en cours...</span>
                  </>
                ) : (
                  <>
                    <PhoneCall className="w-4 h-4" />
                    <span>Générer mon CID Instantanément</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
