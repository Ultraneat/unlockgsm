import React, { useState, useMemo } from 'react';
import { 
  X, 
  ShieldCheck, 
  Check, 
  Sliders, 
  KeyRound, 
  Cpu, 
  Search, 
  FolderDown, 
  Bot, 
  CreditCard, 
  Users, 
  AlertCircle, 
  BadgePercent, 
  Wallet, 
  Coins, 
  Sparkles,
  BookOpen,
  FileEdit,
  Trash2,
  BrainCircuit,
  MessageSquare,
  CheckCircle2,
  XCircle,
  FileCode2,
  RefreshCw,
  Lock,
  Layers,
  PhoneCall,
  Flame,
  CheckSquare,
  Square,
  Package,
  FileSpreadsheet
} from 'lucide-react';
import { UserProfile, UserPermissions, UserRole } from '../types';
import { DEFAULT_ROLE_PERMISSIONS } from '../data/mockData';

interface UserPermissionsModalProps {
  user: UserProfile;
  onClose: () => void;
  onSaveRoleAndPermissions: (userId: string, role: UserRole, permissions: UserPermissions) => Promise<void>;
}

interface PermissionDefinition {
  key: keyof UserPermissions;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface PermissionCategory {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeColor: string;
  permissions: PermissionDefinition[];
}

export const UserPermissionsModal: React.FC<UserPermissionsModalProps> = ({
  user,
  onClose,
  onSaveRoleAndPermissions,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(user.role);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Initialize permissions safely with fallback to default role permissions
  const [permissions, setPermissions] = useState<UserPermissions>(() => {
    const defaults = DEFAULT_ROLE_PERMISSIONS[user.role] || DEFAULT_ROLE_PERMISSIONS.client;
    return {
      ...defaults,
      ...(user.permissions || {}),
    };
  });

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // 6 Comprehensive Categories
  const categories: PermissionCategory[] = useMemo(() => [
    {
      id: 'knowledge_base_ai',
      title: 'Base de Connaissances & Réponses Directes (IA RAG)',
      shortLabel: 'Base de Connaissances & IA',
      description: 'Consultation, rédaction d\'articles, fiches testpoints, approbations des réponses automatiques du bot et entraînement IA.',
      icon: BrainCircuit,
      badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
      permissions: [
        {
          key: 'canViewKnowledgeBase',
          title: 'Consultation Base & FAQ Technique',
          desc: 'Recherche et lecture des procédures d\'atelier, documentations et fiches de dépannage.',
          icon: BookOpen,
        },
        {
          key: 'canCreateKnowledgeArticles',
          title: 'Création d\'Articles & Solutions',
          desc: 'Rédiger et publier de nouveaux guides de déblocage, astuces et procédures d\'atelier.',
          icon: FileEdit,
        },
        {
          key: 'canEditKnowledgeArticles',
          title: 'Édition & Mise à Jour des Fiches',
          desc: 'Modifier les articles existants, actualiser les firmwares recommandés et corriger les étapes.',
          icon: Sliders,
        },
        {
          key: 'canDeleteKnowledgeArticles',
          title: 'Suppression d\'Articles & Fiches',
          desc: 'Archiver ou supprimer définitivement des guides obsolètes de la base de connaissances.',
          icon: Trash2,
        },
        {
          key: 'canManageDirectAnswers',
          title: 'Approbation des Réponses Directes du Bot',
          desc: 'Valider ou éditer les réponses automatiques instantanées fournies aux techniciens et clients.',
          icon: MessageSquare,
        },
        {
          key: 'canTrainAiRag',
          title: 'Entraînement IA & Injection de Documents',
          desc: 'Importer des manuels PDF, scraper des URLs spécialisées et purger le cache sémantique.',
          icon: Bot,
        },
      ],
    },
    {
      id: 'orders_gsm_unlock',
      title: 'Gestion des Commandes & Déblocages GSM',
      shortLabel: 'Commandes & Déblocages',
      description: 'Traitement, validation manuelle, routage automatique vers les serveurs et vérifications IMEI / GSMA.',
      icon: Cpu,
      badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      permissions: [
        {
          key: 'canValidateOrders',
          title: 'Validation & Livraison Manuelle',
          desc: 'Approuver les commandes en attente, délivrer manuellement les codes NCK ou liens de déblocage.',
          icon: CheckCircle2,
        },
        {
          key: 'canRejectOrders',
          title: 'Rejet de Commandes & Remboursement',
          desc: 'Rejeter les commandes non conformes et recréditer automatiquement le portefeuille du client.',
          icon: XCircle,
        },
        {
          key: 'canRegenerateCodes',
          title: 'Régénération de Codes & Certificats',
          desc: 'Relancer le calcul d\'un code de déblocage ou réémettre un certificat réseau sans refacturer.',
          icon: RefreshCw,
        },
        {
          key: 'canAccessDirectUnlockApi',
          title: 'Exécution Automatisée Serveur 24/7',
          desc: 'Routage direct des commandes vers les passerelles d\'usines partenaires sans attente manuelle.',
          icon: Cpu,
        },
        {
          key: 'canCheckImeiUnlimited',
          title: 'Vérificateur IMEI & GSMA Illimité',
          desc: 'Diagnostic TAC, rapport GSMA Blacklist Clean/Lost/Stolen, FMI iCloud et opérateur sans quota.',
          icon: Search,
        },
      ],
    },
    {
      id: 'schematics_workshop',
      title: 'Atelier Technique, ROMs & Schémathèque',
      shortLabel: 'Atelier & Schémathèque',
      description: 'Accès aux firmwares officiels, schémas électroniques PCB, brochages ISP et testpoints EDL 9008.',
      icon: FolderDown,
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      permissions: [
        {
          key: 'canDownloadFirmware',
          title: 'Téléchargement Firmwares & ROMs',
          desc: 'Accès illimité aux ROMs officielles Samsung, Scatter MTK, PAC Unisoc, Firehose Qualcomm et Drivers.',
          icon: FolderDown,
        },
        {
          key: 'canAccessPcbSchematics',
          title: 'Schémas PCB & Brochages ISP Direct',
          desc: 'Consultation des plans de cartes mères électroniques, micro-soudure et schémas matériels.',
          icon: FileCode2,
        },
        {
          key: 'canAccessEdlTestpoints',
          title: 'Repères Visuels Testpoints EDL 9008',
          desc: 'Visualisation interactive des points de test matériels pour forcer le mode de réparation EDL.',
          icon: Flame,
        },
        {
          key: 'canUploadSchematics',
          title: 'Publication & Partage de Schémas',
          desc: 'Uploader de nouveaux schémas PDF et brochages d\'atelier dans la bibliothèque collective.',
          icon: FileSpreadsheet,
        },
      ],
    },
    {
      id: 'software_licenses_vault',
      title: 'Licences Logicielles & Coffre-Fort',
      shortLabel: 'Licences & Coffre-Fort',
      description: 'Accès aux tarifs grossistes, alimentation du coffre-fort de clés OEM et assistant CID Microsoft.',
      icon: KeyRound,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      permissions: [
        {
          key: 'canAccessWholesalePrices',
          title: 'Tarifs Grossiste & Remises PRO (-15%)',
          desc: 'Tarifs d\'achat négociés sur les licences ateliers (UnlockTool, Chimera) et clés logicielles.',
          icon: BadgePercent,
        },
        {
          key: 'canManageLicenseVault',
          title: 'Alimentation & Stock du Coffre-Fort',
          desc: 'Ajouter en masse des clés OEM/Retail dans le coffre-fort pour délivrance instantanée.',
          icon: Lock,
        },
        {
          key: 'canUseCidDecoder',
          title: 'Assistant Décodeur Téléphonique CID',
          desc: 'Générateur et convertisseur Confirmation ID (IID vers CID) pour activations Office/Windows.',
          icon: PhoneCall,
        },
        {
          key: 'canManageSoftwareCatalog',
          title: 'Gestion Catalogue Logiciels & Marges',
          desc: 'Ajouter des logiciels, fixer les prix de vente XOF/USD et configurer les scripts PowerShell.',
          icon: Package,
        },
      ],
    },
    {
      id: 'finance_billing',
      title: 'Finances, Facturation & Portefeuille',
      shortLabel: 'Finances & Portefeuille',
      description: 'Supervision des flux Feexpay, passerelle Cryptos USDT, ajustements manuels et codes promos.',
      icon: Coins,
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      permissions: [
        {
          key: 'canViewFinancials',
          title: 'Consultation Financière (Feexpay & Crypto)',
          desc: 'Accès aux chiffres d\'affaires, volumes Mobile Money/Cartes, dépôts crypto et marges réelles.',
          icon: Coins,
        },
        {
          key: 'canAdjustBalances',
          title: 'Ajustement Manuel Soldes Portefeuille',
          desc: 'Capacité de créditer ou débiter manuellement des portefeuilles utilisateurs avec journal d\'audit.',
          icon: Wallet,
        },
        {
          key: 'hasOverdraftCredit',
          title: 'Paiement Différé & Découvert Autorisé',
          desc: 'Autorisation de lancer un déblocage urgent même en cas de solde temporairement insuffisant.',
          icon: CreditCard,
        },
        {
          key: 'canManagePromoCodes',
          title: 'Gestion des Codes Promos & Coffres Mystères',
          desc: 'Créer des bons de réduction, vouchers de rechargement et commissions d\'ambassadeurs.',
          icon: Sparkles,
        },
      ],
    },
    {
      id: 'admin_users_system',
      title: 'Administration & Gestion des Utilisateurs',
      shortLabel: 'Administration & Utilisateurs',
      description: 'Création de comptes, suspension, attribution des rôles et configuration des clés API d\'usine.',
      icon: Users,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      permissions: [
        {
          key: 'canManageUsers',
          title: 'Création & Modération Utilisateurs',
          desc: 'Créer de nouveaux comptes, réinitialiser des accès, activer ou suspendre des utilisateurs.',
          icon: Users,
        },
        {
          key: 'canAssignPermissions',
          title: 'Attribution des Permissions & Rôles',
          desc: 'Personnaliser et accorder les fonctionnalités granulaires aux autres membres de l\'équipe.',
          icon: ShieldCheck,
        },
        {
          key: 'canManageServices',
          title: 'Gestion des Tarifs & Services GSM',
          desc: 'Ajouter des prestations, modifier les prix grand public et délais de livraison affichés.',
          icon: Sliders,
        },
        {
          key: 'canManageWholesaleApis',
          title: 'Configuration Clés API Grossistes',
          desc: 'Saisir les API Keys & Secrets des 12 grossistes et serveurs d\'usine (CodesWholesale, UnlockTool, DHRU).',
          icon: Layers,
        },
      ],
    },
  ], []);

  // Filter categories and permissions based on search
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.toLowerCase();
    return categories
      .map(cat => ({
        ...cat,
        permissions: cat.permissions.filter(
          p => p.title.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)
        ),
      }))
      .filter(cat => cat.permissions.length > 0);
  }, [categories, searchQuery]);

  const togglePermission = (key: keyof UserPermissions) => {
    setPermissions(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Toggle all permissions within a specific category
  const toggleAllInCategory = (category: PermissionCategory, grantAll: boolean) => {
    setPermissions(prev => {
      const updated = { ...prev };
      category.permissions.forEach(p => {
        updated[p.key] = grantAll;
      });
      // Synchronize overall RAG flag if knowledge base permissions are modified
      if (category.id === 'knowledge_base_ai') {
        updated.canManageRag = grantAll;
      }
      return updated;
    });
  };

  const handleRoleChange = (newRole: UserRole) => {
    setSelectedRole(newRole);
    const roleDefaults = DEFAULT_ROLE_PERMISSIONS[newRole];
    if (roleDefaults) {
      setPermissions({ ...roleDefaults });
    }
  };

  // Quick Preset buttons for Admin Responsable delegation
  const applyManagerPreset = (preset: 'all' | 'operations' | 'support' | 'tech' | 'finance') => {
    if (preset === 'all') {
      const allTrue: Partial<UserPermissions> = {};
      categories.forEach(c => c.permissions.forEach(p => { allTrue[p.key] = true; }));
      allTrue.canManageRag = true;
      setPermissions(prev => ({ ...prev, ...allTrue }));
    } else if (preset === 'operations') {
      setPermissions(prev => ({
        ...prev,
        canValidateOrders: true,
        canRejectOrders: true,
        canRegenerateCodes: true,
        canAccessDirectUnlockApi: true,
        canCheckImeiUnlimited: true,
        canManageServices: true,
        canManageUsers: true,
        canViewFinancials: true,
      }));
    } else if (preset === 'support') {
      setPermissions(prev => ({
        ...prev,
        canViewKnowledgeBase: true,
        canCreateKnowledgeArticles: true,
        canEditKnowledgeArticles: true,
        canDeleteKnowledgeArticles: false,
        canManageDirectAnswers: true,
        canTrainAiRag: true,
        canManageRag: true,
        canValidateOrders: true,
        canCheckImeiUnlimited: true,
      }));
    } else if (preset === 'tech') {
      setPermissions(prev => ({
        ...prev,
        canDownloadFirmware: true,
        canAccessPcbSchematics: true,
        canAccessEdlTestpoints: true,
        canUploadSchematics: true,
        canUseCidDecoder: true,
        canAccessDirectUnlockApi: true,
        canCheckImeiUnlimited: true,
        canViewKnowledgeBase: true,
        canCreateKnowledgeArticles: true,
      }));
    } else if (preset === 'finance') {
      setPermissions(prev => ({
        ...prev,
        canViewFinancials: true,
        canAdjustBalances: true,
        canManagePromoCodes: true,
        canManageServices: true,
        canAccessWholesalePrices: true,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      // Ensure canManageRag is synced with knowledge base permissions
      const finalPermissions: UserPermissions = {
        ...permissions,
        canManageRag: !!(
          permissions.canCreateKnowledgeArticles ||
          permissions.canEditKnowledgeArticles ||
          permissions.canManageDirectAnswers ||
          permissions.canTrainAiRag ||
          permissions.canManageRag
        ),
      };
      await onSaveRoleAndPermissions(user.id, selectedRole, finalPermissions);
      setSuccessMsg('Attributions granulaires enregistrées et synchronisées avec succès !');
      setTimeout(() => {
        onClose();
      }, 800);
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la sauvegarde des attributions');
    } finally {
      setSaving(false);
    }
  };

  const totalGranted = useMemo(() => {
    let count = 0;
    categories.forEach(c => {
      c.permissions.forEach(p => {
        if (permissions[p.key]) count++;
      });
    });
    return count;
  }, [categories, permissions]);

  const totalPossible = useMemo(() => {
    return categories.reduce((acc, c) => acc + c.permissions.length, 0);
  }, [categories]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100">
                  Attributions & Droits d'Accès Granulaires
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Supervision Admin
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Compte : <strong className="text-slate-200">{user?.name || 'Utilisateur'}</strong> ({user?.email || ''})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Statistics Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-950/50 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une attribution (ex: articles, réponses directes, soldes, schémas)..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Attributions actives :</span>
            <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20">
              {totalGranted} / {totalPossible} accordées
            </span>
          </div>
        </div>

        {/* Content form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {successMsg && (
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. Role selector (4 ROLES) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block">
                1. Rôle Principal & Profil Type
              </label>
              <span className="text-[11px] text-slate-400">
                L'application d'un rôle charge automatiquement son modèle d'attributions
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Client */}
              <button
                type="button"
                onClick={() => handleRoleChange('client')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedRole === 'client'
                    ? 'bg-sky-500/15 border-sky-500 text-sky-300 shadow-md shadow-sky-500/10'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold">Client Particulier</span>
                  {selectedRole === 'client' && <Check className="w-3.5 h-3.5 text-sky-400" />}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">Commandes directes de déblocages grand public.</p>
              </button>

              {/* Technician */}
              <button
                type="button"
                onClick={() => handleRoleChange('technician')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedRole === 'technician'
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold">Technicien PRO</span>
                  {selectedRole === 'technician' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">Atelier GSM, tarifs de gros (-15%), schémas & licences.</p>
              </button>

              {/* Admin Responsable */}
              <button
                type="button"
                onClick={() => handleRoleChange('manager')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedRole === 'manager'
                    ? 'bg-purple-500/20 border-purple-500 text-purple-300 shadow-lg shadow-purple-500/20 ring-1 ring-purple-500/40'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-black text-purple-300 flex items-center gap-1">
                    <span>👑 Admin Responsable</span>
                  </span>
                  {selectedRole === 'manager' && <Check className="w-3.5 h-3.5 text-purple-400" />}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">Délégation de gestion, validation commandes & base de connaissances.</p>
              </button>

              {/* Super Admin */}
              <button
                type="button"
                onClick={() => handleRoleChange('admin')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedRole === 'admin'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-md shadow-amber-500/10'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold">Super Admin</span>
                  {selectedRole === 'admin' && <Check className="w-3.5 h-3.5 text-amber-400" />}
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">Contrôle absolu, configuration globale & clés API d'usines.</p>
              </button>
            </div>
          </div>

          {/* Quick delegation presets if Manager is chosen */}
          {selectedRole === 'manager' && (
            <div className="bg-purple-950/20 border border-purple-500/30 p-3.5 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Packs de Délégation Rapide pour l'Admin Responsable :</span>
                </span>
                <span className="text-[10px] text-purple-400 font-medium">Cliquez pour appliquer un profil métier</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyManagerPreset('operations')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-900/40 hover:bg-purple-900/70 text-purple-200 border border-purple-500/40 transition-colors"
                >
                  📦 Pack Opérations & Commandes
                </button>
                <button
                  type="button"
                  onClick={() => applyManagerPreset('support')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-900/40 hover:bg-purple-900/70 text-purple-200 border border-purple-500/40 transition-colors"
                >
                  🧠 Pack Base de Connaissances & Support
                </button>
                <button
                  type="button"
                  onClick={() => applyManagerPreset('tech')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-900/40 hover:bg-purple-900/70 text-purple-200 border border-purple-500/40 transition-colors"
                >
                  🛠️ Pack Pôle Technique & Schémas
                </button>
                <button
                  type="button"
                  onClick={() => applyManagerPreset('finance')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-900/40 hover:bg-purple-900/70 text-purple-200 border border-purple-500/40 transition-colors"
                >
                  💳 Pack Finance & Facturation
                </button>
                <button
                  type="button"
                  onClick={() => applyManagerPreset('all')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-500 text-slate-950 hover:bg-purple-400 transition-colors font-bold"
                >
                  ⭐ Délégation Complète
                </button>
              </div>
            </div>
          )}

          {/* 2. Categorized Granular Permissions */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <label className="text-xs font-bold text-slate-200 uppercase tracking-wider block">
                  2. Attributions Détaillées par Catégorie
                </label>
                <p className="text-[11px] text-slate-400">
                  Accordez l'intégralité d'une catégorie ou cochez précisément les fonctionnalités souhaitées.
                </p>
              </div>
            </div>

            {filteredCategories.map((category) => {
              const CategoryIcon = category.icon;
              const grantedInCat = category.permissions.filter(p => permissions[p.key]).length;
              const totalInCat = category.permissions.length;
              const isAllGranted = grantedInCat === totalInCat;
              const isNoneGranted = grantedInCat === 0;

              return (
                <div 
                  key={category.id} 
                  className="bg-slate-950/40 border border-slate-800 rounded-2xl p-4 space-y-3.5 hover:border-slate-700/80 transition-all"
                >
                  {/* Category Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400">
                        <CategoryIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-100">{category.title}</h4>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                            isAllGranted 
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                              : grantedInCat > 0 
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}>
                            {grantedInCat} / {totalInCat}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{category.description}</p>
                      </div>
                    </div>

                    {/* Category Mass Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleAllInCategory(category, true)}
                        disabled={isAllGranted}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
                      >
                        <CheckSquare className="w-3 h-3" />
                        <span>Tout accorder</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleAllInCategory(category, false)}
                        disabled={isNoneGranted}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
                      >
                        <Square className="w-3 h-3" />
                        <span>Tout retirer</span>
                      </button>
                    </div>
                  </div>

                  {/* Individual Permission Items Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {category.permissions.map((item) => {
                      const isEnabled = !!permissions[item.key];
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.key}
                          onClick={() => togglePermission(item.key)}
                          className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-3 select-none ${
                            isEnabled 
                              ? 'bg-slate-900 border-emerald-500/40 text-slate-100 shadow-sm' 
                              : 'bg-slate-950/40 border-slate-850 text-slate-400 opacity-65 hover:opacity-100 hover:border-slate-800'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                              isEnabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <h5 className="text-xs font-bold leading-tight truncate">{item.title}</h5>
                              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                                {item.desc}
                              </p>
                            </div>
                          </div>

                          {/* Switcher Toggle */}
                          <div className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 mt-0.5 ${
                            isEnabled ? 'bg-emerald-500' : 'bg-slate-800'
                          }`}>
                            <div className={`w-4 h-4 rounded-full bg-slate-950 transition-transform ${
                              isEnabled ? 'translate-x-4' : 'translate-x-0'
                            }`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              Les fonctionnalités accordées sont immédiatement prises en compte et actives dès la prochaine action de l'utilisateur sur la plateforme.
            </span>
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3 sticky bottom-0 bg-slate-900/95 py-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50 active:scale-95"
            >
              {saving ? (
                <span>Enregistrement...</span>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>Enregistrer les Attributions</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
