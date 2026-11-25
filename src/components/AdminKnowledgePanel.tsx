import React, { useState, useEffect, useRef } from 'react';
import { 
  Database, 
  BrainCircuit, 
  PlusCircle, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  BookOpen, 
  Send,
  Check,
  Search,
  Zap,
  DollarSign,
  Upload,
  Globe,
  FileText,
  FileSpreadsheet,
  Trash2,
  Tag,
  TrendingUp,
  Cpu,
  Layers,
  ArrowUpRight,
  RefreshCw,
  ExternalLink,
  MessageSquareHeart,
  BookMarked,
  Edit3,
  Save,
  X,
  Power,
  Wrench,
  Smartphone
} from 'lucide-react';
import { KnowledgeArticle, TokenSavingsStats, UserProfile, ChatExpressionRule, ChatExpressionCategory } from '../types';
import { RawTutorialGuide } from '../data/tutorialsCatalog';
import { api } from '../services/api';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AdminKnowledgePanelProps {
  onArticleAdded?: () => void;
  currentUser?: UserProfile;
}

export const AdminKnowledgePanel: React.FC<AdminKnowledgePanelProps> = ({ onArticleAdded, currentUser }) => {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [reviews, setReviews] = useState<Array<{ id: string; userQuestion: string; timestamp: string; answered: boolean; adminAnswer?: string }>>([]);
  const [tokenStats, setTokenStats] = useState<TokenSavingsStats | null>(null);
  const [selectedReview, setSelectedReview] = useState<string | null>(null);

  // Permission Checks
  const isAdmin = !currentUser || currentUser.role === 'admin';
  const perms = currentUser?.permissions;
  const canCreateArticles = isAdmin || perms?.canCreateKnowledgeArticles !== false;
  const canDeleteArticles = isAdmin || perms?.canDeleteKnowledgeArticles !== false;
  const canManageDirectAnswers = isAdmin || perms?.canManageDirectAnswers !== false;
  const canTrainAi = isAdmin || perms?.canTrainAiRag !== false;
  
  // Ingestion Mode Tab: 'manual' | 'file' | 'url'
  const [activeTab, setActiveTab] = useState<'manual' | 'file' | 'url'>('file');

  // Manual Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Procédures Déblocage Spécialisées');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [synonyms, setSynonyms] = useState('');

  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [fileCategory, setFileCategory] = useState('Documentation Atelier & Fichiers');
  const [fileTags, setFileTags] = useState('manuel_technique, gsm_doc');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // URL Ingest State
  const [webUrl, setWebUrl] = useState('');
  const [urlCategory, setUrlCategory] = useState('Source Web & Référence');
  const [urlTags, setUrlTags] = useState('web_doc, site_externe');

  // UI state
  const [loading, setLoading] = useState(false);
  const [syncingSite, setSyncingSite] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'FILE_UPLOAD' | 'URL_SCRAPED' | 'AI_LEARNED' | 'MANUAL'>('ALL');

  // Sub-section Switcher: 'knowledge' | 'expressions' | 'guides'
  const [sectionView, setSectionView] = useState<'knowledge' | 'expressions' | 'guides'>('knowledge');

  // Chat Expressions Dictionary State
  const [expressionsList, setExpressionsList] = useState<ChatExpressionRule[]>([]);
  const [exprSearch, setExprSearch] = useState('');
  const [exprCatFilter, setExprCatFilter] = useState<ChatExpressionCategory | 'ALL'>('ALL');
  const [editingExprId, setEditingExprId] = useState<string | null>(null);
  const [newExprCategory, setNewExprCategory] = useState<ChatExpressionCategory>('CUSTOM');
  const [newExprLabel, setNewExprLabel] = useState('');
  const [newExprWords, setNewExprWords] = useState('');
  const [newExprContext, setNewExprContext] = useState('');
  const [newExprResponse, setNewExprResponse] = useState('');
  const [newExprChips, setNewExprChips] = useState('');
  const [newExprPriority, setNewExprPriority] = useState<number>(95);
  const [exprBusy, setExprBusy] = useState(false);

  // Interactive User & Technician Guides State
  const [adminGuides, setAdminGuides] = useState<Array<RawTutorialGuide & { sort_order?: number; is_active?: boolean }>>([]);
  const [guideAudienceFilter, setGuideAudienceFilter] = useState<'ALL' | 'client' | 'technician'>('ALL');
  const [guideSearch, setGuideSearch] = useState('');
  const [editingGuideId, setEditingGuideId] = useState<string | null>(null);
  const [guideDraft, setGuideDraft] = useState<{
    title: string;
    summary: string;
    duration: string;
    level: string;
    illustrativeCaption: string;
  }>({ title: '', summary: '', duration: '', level: '', illustrativeCaption: '' });
  const [guidesBusy, setGuidesBusy] = useState(false);

  const loadData = async () => {
    try {
      const [arts, revs, stats, exprs, guides] = await Promise.all([
        api.getKnowledgeBase(),
        api.getAdminReviews(),
        api.getTokenSavingsStats(),
        api.getChatExpressions().catch(() => [] as ChatExpressionRule[]),
        api.getAdminTutorials().catch(() => []),
      ]);
      setArticles(arts);
      setReviews(revs);
      setTokenStats(stats);
      setExpressionsList(exprs);
      setAdminGuides(guides);
    } catch (e) {
      console.error('Error loading knowledge data:', e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetExprForm = () => {
    setEditingExprId(null);
    setNewExprCategory('CUSTOM');
    setNewExprLabel('');
    setNewExprWords('');
    setNewExprContext('');
    setNewExprResponse('');
    setNewExprChips('');
    setNewExprPriority(95);
  };

  const handleEditExpr = (rule: ChatExpressionRule) => {
    setEditingExprId(rule.id);
    setNewExprCategory(rule.category);
    setNewExprLabel(rule.category_label);
    setNewExprWords((rule.expressions || []).join(', '));
    setNewExprContext(rule.context_explanation);
    setNewExprResponse(rule.response_template);
    setNewExprChips((rule.suggested_chips || []).join(', '));
    setNewExprPriority(rule.priority ?? 90);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveExpression = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExprWords.trim() || !newExprContext.trim() || !newExprResponse.trim()) {
      setErrorMsg('Renseignez les mots/abréviations, l’explication du contexte et la réponse attendue.');
      return;
    }
    setExprBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const chipsArr = newExprChips
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (editingExprId) {
        await api.updateChatExpression(editingExprId, {
          category: newExprCategory,
          category_label: newExprLabel.trim() || 'Expression Personnalisée',
          expressions: newExprWords.split(',').map((s) => s.trim()).filter(Boolean),
          context_explanation: newExprContext.trim(),
          response_template: newExprResponse.trim(),
          suggested_chips: chipsArr,
          priority: Number(newExprPriority) || 90,
        });
        setSuccessMsg('Règle d’expression mise à jour et synchronisée avec Supabase.');
      } else {
        const res = await api.createChatExpression({
          category: newExprCategory,
          category_label: newExprLabel.trim() || undefined,
          expressions: newExprWords.split(',').map((s) => s.trim()).filter(Boolean),
          context_explanation: newExprContext.trim(),
          response_template: newExprResponse.trim(),
          suggested_chips: chipsArr,
          priority: Number(newExprPriority) || 95,
          is_active: true,
        });
        setSuccessMsg(res.message);
      }
      resetExprForm();
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la sauvegarde de l’expression');
    } finally {
      setExprBusy(false);
    }
  };

  const handleToggleExprActive = async (rule: ChatExpressionRule) => {
    try {
      await api.updateChatExpression(rule.id, { is_active: !rule.is_active });
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Impossible de modifier le statut');
    }
  };

  const handleDeleteExpr = async (rule: ChatExpressionRule) => {
    if (!confirm(`Supprimer le groupe d'expressions « ${rule.category_label} » de la base de données ?`)) {
      return;
    }
    try {
      await api.deleteChatExpression(rule.id);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la suppression');
    }
  };

  const handleSeedExpressions = async () => {
    setExprBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.seedChatExpressions();
      setSuccessMsg(res.message);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur synchronisation du dictionnaire');
    } finally {
      setExprBusy(false);
    }
  };

  const handleSeedGuides = async () => {
    setGuidesBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.seedAdminTutorials();
      setSuccessMsg(res.message);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur synchronisation des guides');
    } finally {
      setGuidesBusy(false);
    }
  };

  const handleToggleGuideActive = async (guide: RawTutorialGuide & { is_active?: boolean }) => {
    try {
      await api.updateAdminTutorial(guide.id, { is_active: guide.is_active === false });
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur mise à jour guide');
    }
  };

  const handleSaveGuideEdit = async (id: string) => {
    setGuidesBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.updateAdminTutorial(id, guideDraft);
      setEditingGuideId(null);
      setSuccessMsg('Guide interactif mis à jour dans Supabase (user_guides).');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Impossible de modifier le guide');
    } finally {
      setGuidesBusy(false);
    }
  };

  const handleSelectReview = (rev: { id: string; userQuestion: string }) => {
    setSelectedReview(rev.id);
    setActiveTab('manual');
    setTitle(`Solution : ${rev.userQuestion.slice(0, 50)}...`);
    setContent(`Procédure officielle validée par le Superviseur NextGenUnlockGSM pour la question : "${rev.userQuestion}"\n\n1. `);
    setTags('support, superviseur, procedure');
    setSynonyms(rev.userQuestion);
  };

  // Manual Submit
  const handleSubmitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
      const synList = synonyms.split(',').map(s => s.trim()).filter(Boolean);
      const res = await api.learnKnowledge({
        questionId: selectedReview || undefined,
        title: title.trim(),
        category: category.trim(),
        content: content.trim(),
        tags: tagList,
        synonyms: synList,
      });

      setSuccessMsg(res.message);
      setTitle('');
      setContent('');
      setTags('');
      setSynonyms('');
      setSelectedReview(null);
      await loadData();
      if (onArticleAdded) onArticleAdded();
    } catch (e: any) {
      setErrorMsg(e.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  // Handle File Change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setErrorMsg(null);

    const reader = new FileReader();
    if (file.type.includes('text') || file.name.endsWith('.txt') || file.name.endsWith('.csv') || file.name.endsWith('.md')) {
      reader.onload = (event) => {
        setFileContent(event.target?.result as string || '');
      };
      reader.readAsText(file);
    } else {
      // For PDF, Word, Excel, read as base64 DataURL
      reader.onload = (event) => {
        setFileContent(event.target?.result as string || '');
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit File Ingestion
  const handleSubmitFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !fileContent) {
      setErrorMsg('Veuillez sélectionner un fichier valide.');
      return;
    }

    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const tagList = fileTags.split(',').map(t => t.trim()).filter(Boolean);
      const res = await api.ingestFile({
        fileName: selectedFile.name,
        fileType: selectedFile.type || 'application/octet-stream',
        content: fileContent,
        category: fileCategory,
        tags: tagList,
      });

      setSuccessMsg(res.message);
      setSelectedFile(null);
      setFileContent('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadData();
      if (onArticleAdded) onArticleAdded();
    } catch (e: any) {
      setErrorMsg(e.message || 'Erreur lors de l\'ingestion du fichier');
    } finally {
      setLoading(false);
    }
  };

  // Submit URL Ingestion
  const handleSubmitUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webUrl || !webUrl.startsWith('http')) {
      setErrorMsg('Veuillez entrer une adresse URL valide débutant par http:// ou https://');
      return;
    }

    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const tagList = urlTags.split(',').map(t => t.trim()).filter(Boolean);
      const res = await api.ingestWebUrl({
        url: webUrl.trim(),
        category: urlCategory,
        tags: tagList,
      });

      setSuccessMsg(res.message);
      setWebUrl('');
      await loadData();
      if (onArticleAdded) onArticleAdded();
    } catch (e: any) {
      setErrorMsg(e.message || 'Erreur lors de l\'ingestion du lien web');
    } finally {
      setLoading(false);
    }
  };

  // Delete Article
  const handleDeleteArticle = async (id: string, title: string) => {
    if (!confirm(`Confirmez-vous la suppression de la connaissance "${title}" ? Elle sera retirée du cache sémantique et de Supabase.`)) {
      return;
    }
    try {
      await api.deleteKnowledgeArticle(id);
      await loadData();
    } catch (e) {
      console.error('Failed to delete article:', e);
    }
  };

  // Sync live platform configuration & catalog into knowledge base
  const handleSyncSiteKnowledge = async () => {
    setSyncingSite(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      const res = await api.syncSiteKnowledge();
      setSuccessMsg(res.message);
      await loadData();
      if (onArticleAdded) onArticleAdded();
    } catch (e: any) {
      setErrorMsg(e.message || 'Erreur lors de la synchronisation du site');
    } finally {
      setSyncingSite(false);
    }
  };

  const filteredArticles = articles.filter(a => {
    if (a.category === 'SYSTEM_CONFIG') return false;
    const matchesQuery = !searchQuery || 
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      a.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.synonyms && a.synonyms.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())));

    const matchesFilter = selectedFilter === 'ALL' || 
      (selectedFilter === 'FILE_UPLOAD' && a.source_type === 'FILE_UPLOAD') ||
      (selectedFilter === 'URL_SCRAPED' && a.source_type === 'URL_SCRAPED') ||
      (selectedFilter === 'AI_LEARNED' && (a.source_type === 'AI_LEARNED' || a.category === 'AI_LEARNED')) ||
      (selectedFilter === 'MANUAL' && (a.source_type === 'MANUAL' || (!a.source_type && a.category !== 'AI_LEARNED')));

    return matchesQuery && matchesFilter;
  });

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <BrainCircuit className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
              Base de Connaissances & Moteur Chatbot Autonome
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Nourrissez votre conseiller interne (0 API externe requise) : synchronisez les données du site de A à Z, importez des fichiers (PDF, Word, Excel), scrapez des URLs ou ajoutez des réponses directes pour tous vos utilisateurs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(canCreateArticles || canTrainAi) && (
            <button
              onClick={handleSyncSiteKnowledge}
              disabled={syncingSite}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 transition-colors disabled:opacity-50"
              title="Synchroniser tarifs, licences, Crypto USDT, schémas & Academy dans la base interne"
            >
              <Sparkles className={`w-3.5 h-3.5 ${syncingSite ? 'animate-spin' : ''}`} />
              <span>{syncingSite ? 'Synchronisation...' : 'Synchroniser Site A–Z'}</span>
            </button>
          )}

          {canManageDirectAnswers && (
            <button
              onClick={async () => {
                if (confirm('Voulez-vous remettre à zéro tous les compteurs de réponses instantanées pour mesurer uniquement vos tests réels ?')) {
                  const freshStats = await api.resetTokenSavings();
                  setTokenStats(freshStats);
                }
              }}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-slate-900 hover:bg-red-500/15 border border-slate-800 hover:border-red-500/30 text-slate-400 hover:text-red-300 transition-colors"
              title="Remettre les compteurs à 0 pour démarrer sur des valeurs réelles"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Réinitialiser à 0</span>
            </button>
          )}

          <button
            onClick={loadData}
            className="flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation bar: Knowledge Base | Chat Expressions & Politeness | Interactive Guides */}
      <div className="bg-slate-900/70 p-2 rounded-2xl border border-slate-800">
        <ScrollableTabsRow accentColor="emerald">
          <button
            onClick={() => setSectionView('knowledge')}
            className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
              sectionView === 'knowledge'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-950/60 text-slate-300 hover:bg-slate-800 border border-slate-800/80'
            }`}
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Base Connaissances & Fichiers</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${sectionView === 'knowledge' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-emerald-400'}`}>
              {articles.length}
            </span>
          </button>

          <button
            onClick={() => setSectionView('expressions')}
            className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
              sectionView === 'expressions'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-950/60 text-slate-300 hover:bg-slate-800 border border-slate-800/80'
            }`}
          >
            <span className="flex items-center gap-2">
              <MessageSquareHeart className="w-4 h-4 shrink-0" />
              <span>Expressions, Politesse & Contextes</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${sectionView === 'expressions' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-cyan-400'}`}>
              {expressionsList.length}
            </span>
          </button>

          <button
            onClick={() => setSectionView('guides')}
            className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
              sectionView === 'guides'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-950/60 text-slate-300 hover:bg-slate-800 border border-slate-800/80'
            }`}
          >
            <span className="flex items-center gap-2">
              <BookMarked className="w-4 h-4 shrink-0" />
              <span>Guides & Tutoriels (Supabase)</span>
            </span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${sectionView === 'guides' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-900 text-amber-400'}`}>
              {adminGuides.length}
            </span>
          </button>
        </ScrollableTabsRow>
      </div>

      {/* Global feedback banner visible across all sub-views */}
      {sectionView !== 'knowledge' && successMsg && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-center gap-2.5 text-emerald-300 text-xs">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}
      {sectionView !== 'knowledge' && errorMsg && (
        <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl flex items-center gap-2.5 text-red-300 text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {sectionView === 'knowledge' && (
        <>

      {/* Live Token Savings Stats Bar */}
      {tokenStats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Réponses Directes</span>
              <Zap className="w-4 h-4 text-emerald-400 fill-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-white mt-1 font-['JetBrains_Mono']">
              {tokenStats.cacheHitsTotal.toLocaleString('fr-FR')}
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Requêtes servies immédiatement
            </span>
          </div>

          <div className="bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Taux de Réponse Directe</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-extrabold text-white mt-1 font-['JetBrains_Mono']">
              {tokenStats.cacheHitRatePercent}%
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              {tokenStats.cacheHitsTotal} directes / {tokenStats.cacheHitsTotal + tokenStats.cacheMissesTotal} requêtes
            </span>
          </div>

          <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Économie Estimée</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-extrabold text-amber-400 mt-1 font-['JetBrains_Mono']">
              {tokenStats.moneySavedXof.toLocaleString('fr-FR')} XOF
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Économies de serveurs générées
            </span>
          </div>

          <div className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-4 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Base Synchronisée</span>
              <Database className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-2xl font-extrabold text-purple-300 mt-1 font-['JetBrains_Mono']">
              {articles.length} Chunks
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Persistés en direct dans Supabase
            </span>
          </div>
        </div>
      )}

      {/* Main Ingestion & Handover Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Pending Reviews (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center justify-between gap-2 mb-3">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Demandes Non Résolues ({reviews.filter(r => !r.answered).length})
              </span>
              <span className="text-[10px] text-slate-500 uppercase font-mono">Handover</span>
            </h3>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {reviews.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-400">
                  Aucune demande en attente. Toutes les questions des clients ont déjà une réponse enregistrée.
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`p-3 rounded-xl border text-xs transition-all ${
                      selectedReview === rev.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-200 shadow-sm'
                        : rev.answered
                          ? 'bg-slate-950/60 border-slate-800 text-slate-400 opacity-60'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-slate-100 leading-snug">
                        "{rev.userQuestion}"
                      </p>
                      {rev.answered ? (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-md font-bold whitespace-nowrap">
                          Appris
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelectReview(rev)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] whitespace-nowrap transition-colors"
                        >
                          Former
                        </button>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1.5 block">
                      {new Date(rev.timestamp).toLocaleString('fr-FR')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
            💡 <em>L'apprentissage est immédiat. Dès validation, le conseiller en ligne exploite la solution pour répondre directement à tous les clients.</em>
          </div>
        </div>

        {/* Right Column: Universal Ingestion Hub with Tabs (8 cols) */}
        <div className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5">
          {/* Tabs */}
          <div className="border-b border-slate-800 pb-3 mb-4">
            <ScrollableTabsRow accentColor="emerald">
              <button
                onClick={() => setActiveTab('file')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all text-center ${
                  activeTab === 'file'
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>1. Fichier (PDF, Word, Excel)</span>
              </button>

              <button
                onClick={() => setActiveTab('url')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all text-center ${
                  activeTab === 'url'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>2. Scraper un Lien Web</span>
              </button>

              <button
                onClick={() => setActiveTab('manual')}
                className={`flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all text-center ${
                  activeTab === 'manual'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>3. Saisie Manuelle</span>
              </button>
            </ScrollableTabsRow>
          </div>

          {/* Feedback Messages */}
          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-center gap-2.5 text-emerald-300 text-xs">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="mb-4 p-3 bg-red-950/40 border border-red-500/40 rounded-xl flex items-center gap-2.5 text-red-300 text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: FILE INGESTION */}
          {activeTab === 'file' && (
            <form onSubmit={handleSubmitFile} className="space-y-4">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-emerald-500 bg-slate-950/60 rounded-2xl p-6 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-2.5"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-200">
                    {selectedFile ? `Fichier sélectionné : ${selectedFile.name}` : 'Cliquez ou glissez-déposez un fichier technique ici'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Formats acceptés : PDF, Word (.docx), Excel (.xlsx, .csv), Bloc-notes TXT, Markdown (.md)
                  </p>
                </div>
                {selectedFile && (
                  <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono mt-1 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">
                    <Check className="w-3.5 h-3.5" />
                    <span>{(selectedFile.size / 1024).toFixed(1)} Ko prêt pour le découpage automatique</span>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Catégorie Thématique
                  </label>
                  <input
                    type="text"
                    value={fileCategory}
                    onChange={(e) => setFileCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                    placeholder="Documentation Atelier & Fichiers"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tags Indexation (séparés par virgules)
                  </label>
                  <input
                    type="text"
                    value={fileTags}
                    onChange={(e) => setFileTags(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                    placeholder="manuel_technique, gsm_doc, procedure"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !selectedFile}
                className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/20"
              >
                <Cpu className="w-4 h-4" />
                <span>{loading ? 'Découpage et Indexation Supabase en cours...' : 'Ingérer & Synchroniser le Fichier dans Supabase'}</span>
              </button>
            </form>
          )}

          {/* TAB 2: WEB URL SCRAPING */}
          {activeTab === 'url' && (
            <form onSubmit={handleSubmitUrl} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  URL de la Page Web / Documentation GSM
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={webUrl}
                    onChange={(e) => setWebUrl(e.target.value)}
                    placeholder="https://example.com/gsm-procedures/samsung-frp"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                    required
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Le système extrait automatiquement le contenu textuel nettoyé, découpe la page en chunks sémantiques et les synchronise dans Supabase.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Catégorie Thématique
                  </label>
                  <input
                    type="text"
                    value={urlCategory}
                    onChange={(e) => setUrlCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                    placeholder="Source Web & Référence"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tags Indexation
                  </label>
                  <input
                    type="text"
                    value={urlTags}
                    onChange={(e) => setUrlTags(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                    placeholder="web_doc, site_externe"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !webUrl}
                className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-cyan-500/20"
              >
                <Globe className="w-4 h-4" />
                <span>{loading ? 'Scraping et Découpage en cours...' : 'Scraper et Synchroniser dans Supabase'}</span>
              </button>
            </form>
          )}

          {/* TAB 3: MANUAL INJECTION */}
          {activeTab === 'manual' && (
            <form onSubmit={handleSubmitManual} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Titre de la Procédure / Question Clé
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ex: Bypass iCloud iOS 18.2 avec activation signal"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Catégorie Technique
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Procédures Samsung">Procédures Samsung (Odin, FRP)</option>
                    <option value="Procédures Xiaomi">Procédures Xiaomi (EDL, Mi Account)</option>
                    <option value="Procédures Apple">Procédures Apple (iCloud, Ramdisk)</option>
                    <option value="Licences & Outils">Licences & Outils (UnlockTool, Chimera)</option>
                    <option value="Déblocage Réseau">Déblocage Réseau (AT&T, T-Mobile, Orange)</option>
                    <option value="Politiques & Remboursements">Politiques & Remboursements</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Synonymes & Phrases Similaires (séparés par virgules)
                  </label>
                  <input
                    type="text"
                    value={synonyms}
                    onChange={(e) => setSynonyms(e.target.value)}
                    placeholder="comment bypass icloud, deblocage icloud 18, debloquer apple"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Détail de la Solution Technique (Enregistrée dans la Base de Connaissances)
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                  placeholder="Rédigez les étapes pas-à-pas, prérequis et consignes exactes que le conseiller doit fournir..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 font-['JetBrains_Mono'] leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Tags (séparés par virgules)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="icloud, bypass, signal, manuel"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-amber-500/20"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Indexation en cours...' : 'Enregistrer dans le Cache Sémantique & Supabase'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Knowledge Base Articles Browser */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-bold text-slate-100">
              Explorer la Base de Connaissances ({filteredArticles.length} Chunks Actifs)
            </h3>
          </div>

          {/* Search bar & source filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une question ou mot..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Filter pills */}
            <ScrollableTabsRow accentColor="emerald" wrapperClassName="w-full sm:flex-1 sm:min-w-0">
              {(['ALL', 'FILE_UPLOAD', 'URL_SCRAPED', 'AI_LEARNED', 'MANUAL'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors shrink-0 ${
                    selectedFilter === filter
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {filter === 'ALL' ? 'Tous' : filter === 'FILE_UPLOAD' ? '📁 Fichiers' : filter === 'URL_SCRAPED' ? '🌐 Web' : filter === 'AI_LEARNED' ? '⚡ Auto-appris' : '✍️ Manuel'}
                </button>
              ))}
            </ScrollableTabsRow>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredArticles.map((art) => (
            <div key={art.id} className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl p-3.5 flex flex-col justify-between transition-colors group">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider truncate">
                    {art.category}
                  </span>
                  
                  {/* Source Tag */}
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                    art.source_type === 'FILE_UPLOAD' 
                      ? 'bg-purple-500/10 text-purple-300 border-purple-500/30' 
                      : art.source_type === 'URL_SCRAPED'
                        ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                        : art.source_type === 'AI_LEARNED' || art.category === 'AI_LEARNED'
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}>
                    {art.source_type === 'FILE_UPLOAD' ? '📁 Fichier' : art.source_type === 'URL_SCRAPED' ? '🌐 Web' : (art.source_type === 'AI_LEARNED' || art.category === 'AI_LEARNED') ? '⚡ Auto-appris' : '✍️ Manuel'}
                  </span>
                </div>

                <h4 className="text-xs font-bold text-slate-100 mb-1.5 line-clamp-2">{art.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed font-mono">{art.content}</p>

                {art.synonyms && art.synonyms.length > 0 && (
                  <div className="mt-2 text-[10px] text-cyan-400/90 font-medium">
                    <span className="text-slate-500 font-normal">Synonymes : </span>
                    {art.synonyms.slice(0, 3).join(', ')}
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
                <div className="flex items-center gap-1.5 text-emerald-400 font-mono">
                  <Zap className="w-3 h-3 fill-emerald-400" />
                  <span>{art.hit_count || 0} hits (0 token)</span>
                </div>

                {canDeleteArticles && (
                  <button
                    onClick={() => handleDeleteArticle(art.id, art.title)}
                    className="p-1 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Supprimer cette connaissance"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2 : DICTIONNAIRE DYNAMIQUE DES EXPRESSIONS & CONTEXTES CHAT      */}
      {/* ===================================================================== */}
      {sectionView === 'expressions' && (
        <div className="space-y-5">
          <div className="bg-slate-900/80 border border-cyan-500/25 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm sm:text-base font-bold text-slate-100">
                  Dictionnaire Intelligent : Mots, Abréviations & Contextes (table <code className="text-cyan-300 font-mono">chat_expressions</code>)
                </h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Apprenez au chatbot comment interpréter les salutations complètes ou abrégées (<code className="text-slate-200">bjr</code>, <code className="text-slate-200">bsr</code>, <code className="text-slate-200">slt</code>, <code className="text-slate-200">cc</code>), les remerciements (<code className="text-slate-200">je te remercie = remerciement</code>) ou vos propres expressions locales. Chaque règle contient son explication de contexte et sa réponse dynamique.
              </p>
            </div>

            <button
              onClick={handleSeedExpressions}
              disabled={exprBusy}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-50"
            >
              <Database className={`w-4 h-4 ${exprBusy ? 'animate-spin' : ''}`} />
              <span>Synchroniser Expressions par Défaut</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Form: Add / Edit Expression & Context Explanation */}
            <form
              onSubmit={handleSaveExpression}
              className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3.5 h-fit"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  {editingExprId ? <Edit3 className="w-4 h-4 text-amber-400" /> : <PlusCircle className="w-4 h-4 text-cyan-400" />}
                  <span>{editingExprId ? 'Modifier cette Expression' : 'Ajouter un Mot / Expression & Contexte'}</span>
                </h4>
                {editingExprId && (
                  <button
                    type="button"
                    onClick={resetExprForm}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Annuler</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Catégorie / Intention</label>
                  <select
                    value={newExprCategory}
                    onChange={(e) => setNewExprCategory(e.target.value as ChatExpressionCategory)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="CUSTOM">Expression Personnalisée (CUSTOM)</option>
                    <option value="GREETING">Salutation Matin / Journée (GREETING)</option>
                    <option value="EVENING_GREETING">Salutation Soir (EVENING_GREETING)</option>
                    <option value="HOW_ARE_YOU">Prise de nouvelles (HOW_ARE_YOU)</option>
                    <option value="THANKS">Remerciement (THANKS)</option>
                    <option value="FAREWELL">Au revoir / Clôture (FAREWELL)</option>
                    <option value="ACKNOWLEDGMENT">Accord / Compris (ACKNOWLEDGMENT)</option>
                    <option value="COMPLIMENT">Compliment / Satisfaction (COMPLIMENT)</option>
                    <option value="POLITE_WAIT">Excuse / SVP / Patience (POLITE_WAIT)</option>
                    <option value="HELP_INTENT">Demande d’aide (HELP_INTENT)</option>
                    <option value="IDENTITY_HOURS">Identité & Horaires (IDENTITY_HOURS)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Priorité (0–120)</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={newExprPriority}
                    onChange={(e) => setNewExprPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Libellé du groupe</label>
                <input
                  type="text"
                  value={newExprLabel}
                  onChange={(e) => setNewExprLabel(e.target.value)}
                  placeholder="ex: Salutations familières & locales ou Remerciements clients"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Mots, Phrases & Abréviations reconnus (séparés par virgules) *
                </label>
                <textarea
                  rows={2}
                  value={newExprWords}
                  onChange={(e) => setNewExprWords(e.target.value)}
                  placeholder="ex: je te remercie, bjr, mrc beaucoup, on dit quoi, bsr chef"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-cyan-300 mb-1">
                  Explication du Contexte au Chatbot * (dans quel cas l’utiliser)
                </label>
                <textarea
                  rows={3}
                  value={newExprContext}
                  onChange={(e) => setNewExprContext(e.target.value)}
                  placeholder="ex: L'utilisateur exprime sa gratitude ('je te remercie' = remerciement). Le chat doit répondre chaleureusement avec humilité et rappeler qu'il reste disponible 24/7."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Modèle de Réponse Automatique *
                </label>
                <textarea
                  rows={4}
                  value={newExprResponse}
                  onChange={(e) => setNewExprResponse(e.target.value)}
                  placeholder="Variables disponibles : {userName}, {platformName}, {cryptoBonus}, {techDiscount}, {supportPhone}"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed"
                  required
                />
                <p className="text-[10px] text-slate-500 mt-1 font-mono">
                  Variables dynamiques : {'{userName}'}, {'{platformName}'}, {'{cryptoBonus}'}, {'{techDiscount}'}, {'{supportPhone}'}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Boutons de suggestion rapides (séparés par virgules, optionnel)
                </label>
                <input
                  type="text"
                  value={newExprChips}
                  onChange={(e) => setNewExprChips(e.target.value)}
                  placeholder="ex: 🔍 Vérifier un IMEI, 🔓 Voir le catalogue"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={exprBusy}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-md shadow-cyan-500/20"
              >
                <Save className="w-4 h-4" />
                <span>{exprBusy ? 'Enregistrement...' : editingExprId ? 'Mettre à jour dans Supabase' : 'Enregistrer l’Expression & Contexte'}</span>
              </button>
            </form>

            {/* List of Database Expressions */}
            <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={exprSearch}
                    onChange={(e) => setExprSearch(e.target.value)}
                    placeholder="Tester / rechercher un mot (ex: bjr, bsr, je te remercie, mrc)..."
                    className="w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <select
                  value={exprCatFilter}
                  onChange={(e) => setExprCatFilter(e.target.value as ChatExpressionCategory | 'ALL')}
                  className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="ALL">Toutes catégories ({expressionsList.length})</option>
                  <option value="GREETING">Salutations Matin/Journée</option>
                  <option value="EVENING_GREETING">Salutations Soir</option>
                  <option value="HOW_ARE_YOU">Prise de nouvelles</option>
                  <option value="THANKS">Remerciements</option>
                  <option value="FAREWELL">Au revoir</option>
                  <option value="ACKNOWLEDGMENT">Accords / OK</option>
                  <option value="COMPLIMENT">Compliments</option>
                  <option value="POLITE_WAIT">Excuses / SVP</option>
                  <option value="HELP_INTENT">Demandes d’aide</option>
                  <option value="IDENTITY_HOURS">Identité & Horaires</option>
                  <option value="CUSTOM">Personnalisées</option>
                </select>
              </div>

              <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
                {expressionsList
                  .filter((rule) => {
                    if (exprCatFilter !== 'ALL' && rule.category !== exprCatFilter) return false;
                    if (!exprSearch.trim()) return true;
                    const q = exprSearch.toLowerCase();
                    return (
                      rule.category_label.toLowerCase().includes(q) ||
                      rule.context_explanation.toLowerCase().includes(q) ||
                      (rule.expressions || []).some((w) => w.toLowerCase().includes(q))
                    );
                  })
                  .map((rule) => (
                    <div
                      key={rule.id}
                      className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                        rule.is_active
                          ? 'bg-slate-950/90 border-slate-800 hover:border-cyan-500/40'
                          : 'bg-slate-950/40 border-slate-800/60 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-100">{rule.category_label}</span>
                            <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-mono text-cyan-300">
                              {rule.category}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400">
                              Priorité {rule.priority ?? 80} · {rule.usage_count ?? 0} déclenchements
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleExprActive(rule)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-colors ${
                              rule.is_active
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                            title={rule.is_active ? 'Désactiver temporairement' : 'Réactiver'}
                          >
                            <Power className="w-3 h-3" />
                            <span>{rule.is_active ? 'Actif' : 'Inactif'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditExpr(rule)}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-amber-300 transition-colors"
                            title="Modifier mots, contexte ou réponse"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpr(rule)}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-red-500/15 border border-slate-800 text-slate-400 hover:text-red-300 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-300 bg-slate-900/70 border border-slate-800/80 rounded-lg p-2.5">
                        <span className="font-bold text-cyan-400">Contexte compris par le Chat : </span>
                        {rule.context_explanation}
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          {(rule.expressions || []).length} mots & abréviations reconnus :
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(rule.expressions || []).map((word, idx) => (
                            <span
                              key={`${rule.id}-w-${idx}`}
                              className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/80 text-[11px] font-mono text-slate-200"
                            >
                              {word}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3 : GUIDES & TUTORIELS STOCKÉS EN BASE SUPABASE (user_guides)    */}
      {/* ===================================================================== */}
      {sectionView === 'guides' && (
        <div className="space-y-5">
          <div className="bg-slate-900/80 border border-amber-500/25 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm sm:text-base font-bold text-slate-100">
                  Guides & Tutoriels Interactifs en Base de Données (table <code className="text-amber-300 font-mono">user_guides</code>)
                </h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tous les guides Particuliers et Techniciens PRO sont chargés dynamiquement depuis PostgreSQL / Supabase. Activez, masquez ou modifiez leurs titres, résumés et durées sans toucher au code.
              </p>
            </div>

            <button
              onClick={handleSeedGuides}
              disabled={guidesBusy}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap transition-colors disabled:opacity-50"
            >
              <Database className={`w-4 h-4 ${guidesBusy ? 'animate-spin' : ''}`} />
              <span>Synchroniser les 18 Guides vers Supabase</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['ALL', 'client', 'technician'] as const).map((aud) => (
                <button
                  key={aud}
                  onClick={() => setGuideAudienceFilter(aud)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    guideAudienceFilter === aud
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {aud === 'client' && <Smartphone className="w-3.5 h-3.5" />}
                  {aud === 'technician' && <Wrench className="w-3.5 h-3.5" />}
                  <span>
                    {aud === 'ALL'
                      ? `Tous (${adminGuides.length})`
                      : aud === 'client'
                      ? `Particuliers (${adminGuides.filter((g) => g.audience === 'client').length})`
                      : `Techniciens PRO (${adminGuides.filter((g) => g.audience === 'technician').length})`}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder="Rechercher un guide..."
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {adminGuides
              .filter((g) => {
                if (guideAudienceFilter !== 'ALL' && g.audience !== guideAudienceFilter) return false;
                if (!guideSearch.trim()) return true;
                const q = guideSearch.toLowerCase();
                return g.title.toLowerCase().includes(q) || g.summary.toLowerCase().includes(q);
              })
              .map((guide) => {
                const isEditing = editingGuideId === guide.id;
                return (
                  <div
                    key={guide.id}
                    className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                      guide.is_active !== false
                        ? 'bg-slate-900/80 border-slate-800'
                        : 'bg-slate-950/50 border-slate-800/60 opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            guide.audience === 'technician'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {guide.audience === 'technician' ? 'Technicien PRO' : 'Particulier'}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {guide.categoryLabel} · {guide.steps?.length || 0} étapes · {guide.duration}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleGuideActive(guide)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                            guide.is_active !== false
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              : 'bg-slate-950 border-slate-700 text-slate-400'
                          }`}
                        >
                          {guide.is_active !== false ? 'Visible' : 'Masqué'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingGuideId(null);
                            } else {
                              setEditingGuideId(guide.id);
                              setGuideDraft({
                                title: guide.title,
                                summary: guide.summary,
                                duration: guide.duration,
                                level: guide.level,
                                illustrativeCaption: guide.illustrativeCaption,
                              });
                            }
                          }}
                          className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-amber-300"
                          title="Modifier ce guide"
                        >
                          {isEditing ? <X className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2.5 pt-1">
                        <input
                          type="text"
                          value={guideDraft.title}
                          onChange={(e) => setGuideDraft({ ...guideDraft, title: e.target.value })}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
                          placeholder="Titre du guide"
                        />
                        <textarea
                          rows={2}
                          value={guideDraft.summary}
                          onChange={(e) => setGuideDraft({ ...guideDraft, summary: e.target.value })}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
                          placeholder="Résumé"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={guideDraft.duration}
                            onChange={(e) => setGuideDraft({ ...guideDraft, duration: e.target.value })}
                            className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
                            placeholder="Durée (ex: 2 min)"
                          />
                          <input
                            type="text"
                            value={guideDraft.level}
                            onChange={(e) => setGuideDraft({ ...guideDraft, level: e.target.value })}
                            className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
                            placeholder="Niveau"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSaveGuideEdit(guide.id)}
                          disabled={guidesBusy}
                          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Enregistrer dans Supabase</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-100">{guide.title}</h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{guide.summary}</p>
                        <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/80 flex items-center justify-between">
                          <span>ID : {guide.id}</span>
                          <span>Cible : {guide.targetTab}</span>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
