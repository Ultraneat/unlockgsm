import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Edit3,
  Trash2,
  AlertTriangle,
  CheckCircle,
  X,
  BookOpen,
  Settings,
  CloudUpload,
  FileText,
  Clock,
  HardDrive,
  ShieldCheck,
  RefreshCw,
  Image as ImageIcon,
  Music,
  Film,
} from 'lucide-react';
import { AcademyTutorial, AcademyPlan, AcademyCategory, AcademyDifficulty } from '../types';
import { api } from '../services/api';
import {
  uploadMediaToCloudflareR2,
  getCloudflareR2Status,
  testCloudflareR2Connection,
  formatMediaBytes,
  ACCEPTED_MEDIA_EXTENSIONS,
  CloudflareR2Status,
  MediaCategory,
} from '../services/cloudflareR2';

export const AdminAcademyManager: React.FC = () => {
  const [tutorials, setTutorials] = useState<AcademyTutorial[]>([]);
  const [_plans, setPlans] = useState<AcademyPlan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploadingMedia, setUploadingMedia] = useState<boolean>(false);
  const [uploadingThumb, setUploadingThumb] = useState<boolean>(false);

  // Form State
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingTutorial, setEditingTutorial] = useState<AcademyTutorial | null>(null);

  const [formTitle, setFormTitle] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formCategory, setFormCategory] = useState<AcademyCategory>('deblocage_nck');
  const [formDifficulty, setFormDifficulty] = useState<AcademyDifficulty>('intermediaire');
  const [formMediaUrl, setFormMediaUrl] = useState<string>('');
  const [formR2Key, setFormR2Key] = useState<string>('');
  const [formThumbUrl, setFormThumbUrl] = useState<string>('');
  const [formMediaType, setFormMediaType] = useState<MediaCategory>('pdf');
  const [formCompressionStats, setFormCompressionStats] = useState<{
    originalBytes: number;
    compressedBytes: number;
    savingsPercent: number;
    method: string;
  } | null>(null);
  const [formDuration, setFormDuration] = useState<number>(20);
  const [formFileSize, setFormFileSize] = useState<number>(1.0);

  // Cloudflare R2 Settings & Diagnostic Modal State
  const [showR2Modal, setShowR2Modal] = useState<boolean>(false);
  const [r2Status, setR2Status] = useState<CloudflareR2Status | null>(null);
  const [testingR2, setTestingR2] = useState<boolean>(false);
  const [r2TestMessage, setR2TestMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Duplicate Alert Modal State
  const [duplicateAlert, setDuplicateAlert] = useState<{
    show: boolean;
    existingTutorial?: AcademyTutorial;
    message?: string;
  }>({ show: false });

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadData();
    loadR2Status();
  }, []);

  const loadR2Status = async () => {
    try {
      const status = await getCloudflareR2Status();
      setR2Status(status);
    } catch {
      setR2Status(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [fetchedTutorials, fetchedPlans] = await Promise.all([
        api.getAcademyTutorials(),
        api.getAcademyPlans(),
      ]);
      setTutorials(fetchedTutorials || []);
      setPlans(fetchedPlans || []);
    } catch (err) {
      console.error('Erreur chargement Admin Academy:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestR2 = async () => {
    setTestingR2(true);
    setR2TestMessage(null);
    try {
      const res = await testCloudflareR2Connection();
      setR2TestMessage({ ok: true, text: res.message });
      await loadR2Status();
    } catch (err: any) {
      setR2TestMessage({
        ok: false,
        text: err.message || 'Connexion Cloudflare R2 non configurée ou refusée.',
      });
    } finally {
      setTestingR2(false);
    }
  };

  const handleMediaFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setFeedback(null);
    try {
      const res = await uploadMediaToCloudflareR2(file, 'academy_tutorials');
      setFormMediaUrl(res.url);
      setFormR2Key(res.key);
      setFormMediaType(res.category);
      setFormFileSize(Number(Math.max(0.01, res.compressedBytes / (1024 * 1024)).toFixed(2)));
      setFormCompressionStats({
        originalBytes: res.originalBytes,
        compressedBytes: res.compressedBytes,
        savingsPercent: res.savingsPercent,
        method: res.compressionMethod,
      });
      if (!formTitle) {
        setFormTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      setFeedback({
        type: 'success',
        text: `Fichier "${file.name}" compressé (-${res.savingsPercent}% : ${formatMediaBytes(res.originalBytes)} → ${formatMediaBytes(res.compressedBytes)}) et envoyé sur Cloudflare R2.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || "Échec de la compression et de l'envoi vers Cloudflare R2.",
      });
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    try {
      const res = await uploadMediaToCloudflareR2(file, 'academy_thumbnails');
      setFormThumbUrl(res.url);
      setFeedback({
        type: 'success',
        text: `Vignette compressée (-${res.savingsPercent}% : ${formatMediaBytes(res.originalBytes)} → ${formatMediaBytes(res.compressedBytes)}) sur Cloudflare R2.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || 'Échec du téléversement de la vignette sur Cloudflare R2.',
      });
    } finally {
      setUploadingThumb(false);
      e.target.value = '';
    }
  };

  const handleSubmitTutorial = async (overwriteExisting = false) => {
    if (!formTitle.trim()) {
      setFeedback({ type: 'error', text: 'Le titre du cours est obligatoire.' });
      return;
    }
    if (!formMediaUrl.trim()) {
      setFeedback({
        type: 'error',
        text: 'Veuillez importer un document/média vers Cloudflare R2 ou saisir une URL Cloudflare valide.',
      });
      return;
    }

    const payloadTutorial: Partial<AcademyTutorial> = {
      id: editingTutorial ? editingTutorial.id : undefined,
      title: formTitle,
      description: formDescription,
      category: formCategory,
      difficulty: formDifficulty,
      pdf_url: formMediaUrl,
      r2_object_key: formR2Key,
      media_type: formMediaType,
      compression_ratio: formCompressionStats?.savingsPercent || 0,
      thumbnail_url: formThumbUrl || undefined,
      duration_minutes: formDuration,
      file_size_mb: formFileSize,
      author_name: 'Genius Box Admin',
    };

    try {
      const res = await api.saveAcademyTutorial({
        tutorial: payloadTutorial,
        overwriteExisting,
      });

      if (res.isDuplicateAlert) {
        setDuplicateAlert({
          show: true,
          existingTutorial: res.existingTutorial,
          message: res.message,
        });
        return;
      }

      setFeedback({
        type: 'success',
        text: res.message || 'Cours enregistré avec succès !',
      });

      setShowAddModal(false);
      setEditingTutorial(null);
      setDuplicateAlert({ show: false });
      resetForm();
      loadData();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || "Erreur lors de l'enregistrement.",
      });
    }
  };

  const handleDeleteTutorial = async (id: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce cours et son média Cloudflare R2 ?')) return;
    try {
      await api.deleteAcademyTutorial(id);
      setFeedback({ type: 'success', text: 'Cours et média Cloudflare R2 supprimés avec succès.' });
      loadData();
    } catch {
      setFeedback({ type: 'error', text: 'Échec de la suppression.' });
    }
  };

  const openEditModal = (tut: AcademyTutorial) => {
    setEditingTutorial(tut);
    setFormTitle(tut.title);
    setFormDescription(tut.description);
    setFormCategory(tut.category);
    setFormDifficulty(tut.difficulty);
    setFormMediaUrl(tut.pdf_url);
    setFormR2Key(tut.r2_object_key || '');
    setFormThumbUrl(tut.thumbnail_url || '');
    setFormMediaType(tut.media_type || 'pdf');
    setFormCompressionStats(null);
    setFormDuration(tut.duration_minutes);
    setFormFileSize(tut.file_size_mb);
    setShowAddModal(true);
  };

  const resetForm = () => {
    setFormTitle('');
    setFormDescription('');
    setFormCategory('deblocage_nck');
    setFormDifficulty('intermediaire');
    setFormMediaUrl('');
    setFormR2Key('');
    setFormThumbUrl('');
    setFormMediaType('pdf');
    setFormCompressionStats(null);
    setFormDuration(20);
    setFormFileSize(1.0);
    setEditingTutorial(null);
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'deblocage_nck': return 'Déblocage NCK & Réseau';
      case 'frp_google': return 'Bypass FRP Google';
      case 'icloud_apple': return 'iCloud & iOS';
      case 'licences_atelier': return 'Licences Atelier';
      case 'microsoudure_edl': return 'EDL 9008 & Hardware';
      default: return cat;
    }
  };

  const isR2Active = Boolean(r2Status?.configured);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111318] border border-white/[0.08] p-4 sm:p-6 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-[#F4F5F7]">
                Gestion Academy &amp; Médias Cloudflare R2
              </h2>
              {isR2Active ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Cloudflare R2 Actif
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  R2 à configurer (.env)
                </span>
              )}
            </div>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Compression automatique haute qualité (Images, Audio, Vidéo, PDF, Word, TXT) → Cloudflare R2 (0 egress Supabase).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => {
              setR2TestMessage(null);
              setShowR2Modal(true);
            }}
            title="Statut & Configuration Cloudflare R2"
            className="p-2.5 sm:px-3 sm:py-2.5 bg-[#171A21] hover:bg-white/[0.08] text-[#D1D5DB] hover:text-white rounded-xl border border-white/[0.08] text-xs font-semibold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-emerald-400" />
            <span className="hidden md:inline">Cloudflare R2</span>
          </button>

          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Publier Cours / Média</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
              : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-[#9CA3AF] hover:text-white cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Tutorials Container */}
      <div className="bg-[#111318] border border-white/[0.08] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/[0.08] flex items-center justify-between bg-[#090A0D]">
          <h3 className="text-sm font-bold text-[#F4F5F7] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>Catalogue Officiel ({tutorials.length} contenus)</span>
          </h3>

          <span className="text-[11px] text-[#9CA3AF] font-medium">
            Médias sur Cloudflare R2 · Métadonnées RAM/Supabase
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-[#9CA3AF] text-xs">
            Chargement des cours et médias...
          </div>
        ) : tutorials.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="text-sm font-bold text-[#F4F5F7]">Aucun cours publié pour le moment</h4>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Publiez vos PDF, fichiers Word, TXT, photos, audio ou vidéos : ils seront automatiquement compressés puis hébergés sur Cloudflare R2.
              </p>
            </div>
            <button
              onClick={() => {
                resetForm();
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-bold text-xs rounded-xl transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publier le Premier Contenu</span>
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card Layout */}
            <div className="block md:hidden divide-y divide-white/[0.07] p-3 space-y-3">
              {tutorials.map((tut) => (
                <div
                  key={tut.id}
                  className="bg-[#090A0D] border border-white/[0.08] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <span className="inline-block text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
                        {getCategoryLabel(tut.category)}
                      </span>
                      <h4 className="font-bold text-sm text-[#F4F5F7] leading-snug">{tut.title}</h4>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#171A21] text-[#D1D5DB] uppercase">
                      {tut.difficulty}
                    </span>
                  </div>

                  {tut.description && (
                    <p className="text-xs text-[#9CA3AF] line-clamp-2 leading-relaxed">
                      {tut.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-[#9CA3AF] pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{tut.duration_minutes} min</span>
                      </span>
                      <span className="flex items-center gap-1 font-mono-tabular">
                        <HardDrive className="w-3.5 h-3.5" />
                        <span>{tut.file_size_mb} Mo</span>
                      </span>
                    </div>

                    <span className="text-[11px] font-semibold text-emerald-400">
                      Cloudflare R2
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => openEditModal(tut)}
                      className="py-2 px-3 text-xs font-semibold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      onClick={() => handleDeleteTutorial(tut.id)}
                      className="py-2 px-3 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-[#D1D5DB]">
                <thead className="bg-[#090A0D] text-[#9CA3AF] uppercase font-semibold text-[10px] tracking-wider border-b border-white/[0.08]">
                  <tr>
                    <th className="p-4">Titre &amp; Catégorie</th>
                    <th className="p-4">Niveau</th>
                    <th className="p-4">Taille / Durée</th>
                    <th className="p-4">Stockage</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {tutorials.map((tut) => (
                    <tr key={tut.id} className="hover:bg-white/[0.02] transition">
                      <td className="p-4">
                        <div className="font-semibold text-[#F4F5F7]">{tut.title}</div>
                        <div className="text-[11px] text-amber-400 mt-0.5">
                          {getCategoryLabel(tut.category)}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#171A21] uppercase">
                          {tut.difficulty}
                        </span>
                      </td>
                      <td className="p-4 text-[#9CA3AF] font-mono-tabular">
                        {tut.duration_minutes} min · {tut.file_size_mb} Mo
                      </td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                          <CloudUpload className="w-3.5 h-3.5" />
                          <span>Cloudflare R2</span>
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => openEditModal(tut)}
                          className="p-1.5 text-[#D1D5DB] hover:text-amber-400 bg-[#171A21] rounded-lg transition cursor-pointer"
                          title="Modifier"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTutorial(tut.id)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Cloudflare R2 Status & Compression Diagnostic Modal */}
      {showR2Modal && (
        <div className="fixed inset-0 z-50 bg-[#090A0D]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#111318] border border-white/[0.1] rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setShowR2Modal(false)}
              className="absolute top-5 right-5 p-2 text-[#9CA3AF] hover:text-white bg-[#171A21] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                <CloudUpload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F4F5F7]">
                  Stockage Cloudflare R2 &amp; Compression Automatique
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  Zéro frais d&apos;egress média · Clés stockées côté serveur uniquement.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#090A0D] border border-white/[0.08]">
                <span className="text-[#9CA3AF] block text-[11px]">Statut Bucket R2</span>
                <span className={`font-bold mt-1 block ${isR2Active ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {isR2Active ? `Connecté (${r2Status?.bucketName})` : 'Variables .env requises'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#090A0D] border border-white/[0.08]">
                <span className="text-[#9CA3AF] block text-[11px]">Domaine CDN Public</span>
                <span className="font-mono-tabular text-[#F4F5F7] mt-1 block truncate">
                  {r2Status?.hasPublicUrl ? r2Status.publicUrl : 'Proxy /api/media/r2'}
                </span>
              </div>
            </div>

            {r2Status?.compressionEngines && (
              <div className="p-4 rounded-xl bg-[#090A0D] border border-white/[0.08] space-y-2 text-xs">
                <p className="font-semibold text-[#F4F5F7] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Moteurs de compression active avant envoi R2 :</span>
                </p>
                <ul className="space-y-1 text-[11px] text-[#9CA3AF]">
                  <li>• <strong className="text-[#D1D5DB]">Images &amp; Photos :</strong> {r2Status.compressionEngines.images}</li>
                  <li>• <strong className="text-[#D1D5DB]">Documents PDF :</strong> {r2Status.compressionEngines.pdf}</li>
                  <li>• <strong className="text-[#D1D5DB]">Audio :</strong> {r2Status.compressionEngines.audio}</li>
                  <li>• <strong className="text-[#D1D5DB]">Vidéo :</strong> {r2Status.compressionEngines.video}</li>
                  <li>• <strong className="text-[#D1D5DB]">Word &amp; TXT :</strong> {r2Status.compressionEngines.wordAndText}</li>
                </ul>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-[#090A0D] border border-white/[0.08] space-y-1.5 text-[11px] text-[#9CA3AF]">
              <p className="font-semibold text-[#F4F5F7]">
                Variables d&apos;environnement serveur à renseigner (Settings → Secrets) :
              </p>
              <p className="font-mono-tabular text-emerald-400 break-all">
                R2_ACCOUNT_ID · R2_ACCESS_KEY_ID · R2_SECRET_ACCESS_KEY · R2_BUCKET_NAME · R2_PUBLIC_URL
              </p>
            </div>

            {r2TestMessage && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  r2TestMessage.ok
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                }`}
              >
                {r2TestMessage.text}
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => setShowR2Modal(false)}
                className="w-1/2 py-2.5 bg-[#171A21] hover:bg-white/[0.08] text-[#D1D5DB] font-semibold text-xs rounded-xl transition cursor-pointer"
              >
                Fermer
              </button>
              <button
                onClick={handleTestR2}
                disabled={testingR2}
                className="w-1/2 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#090A0D] font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingR2 ? 'animate-spin' : ''}`} />
                <span>{testingR2 ? 'Vérification...' : 'Tester Cloudflare R2'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Course & Media Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#090A0D]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#111318] border border-white/[0.1] rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowAddModal(false);
                resetForm();
              }}
              className="absolute top-5 right-5 p-2 text-[#9CA3AF] hover:text-white bg-[#171A21] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-[#F4F5F7] flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <span>{editingTutorial ? 'Modifier le Contenu' : 'Publier un Cours / Média sur Cloudflare R2'}</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#D1D5DB] mb-1">Titre</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Guide Officiel Déblocage iCloud iOS 18"
                  className="w-full bg-[#090A0D] border border-white/[0.1] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D1D5DB] mb-1">Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Explication détaillée du contenu..."
                  rows={3}
                  className="w-full bg-[#090A0D] border border-white/[0.1] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#D1D5DB] mb-1">Catégorie</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as AcademyCategory)}
                    className="w-full bg-[#090A0D] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="deblocage_nck">Déblocage NCK &amp; Réseau</option>
                    <option value="frp_google">FRP Google &amp; Samsung</option>
                    <option value="icloud_apple">iCloud &amp; Apple iOS</option>
                    <option value="licences_atelier">Licences &amp; Outils Atelier</option>
                    <option value="microsoudure_edl">Micro-Soudure &amp; EDL 9008</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#D1D5DB] mb-1">Niveau</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as AcademyDifficulty)}
                    className="w-full bg-[#090A0D] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="debutant">Débutant</option>
                    <option value="intermediaire">Intermédiaire</option>
                    <option value="expert">Expert / Avancé</option>
                  </select>
                </div>
              </div>

              {/* Universal Media Upload to Cloudflare R2 */}
              <div className="bg-[#090A0D] border border-dashed border-white/[0.15] hover:border-emerald-500/60 rounded-xl p-4 text-center space-y-2.5 transition-colors">
                <div className="flex items-center justify-center gap-3 text-emerald-400">
                  <FileText className="w-5 h-5" />
                  <ImageIcon className="w-5 h-5" />
                  <Music className="w-5 h-5" />
                  <Film className="w-5 h-5" />
                </div>
                <div className="text-xs text-[#F4F5F7] font-bold">
                  Importer Fichier (PDF, Word, TXT, Image, Audio, Vidéo)
                </div>
                <p className="text-[11px] text-[#9CA3AF]">
                  Compression maximale haute qualité automatique avant stockage sur Cloudflare R2.
                </p>
                <input
                  type="file"
                  accept={ACCEPTED_MEDIA_EXTENSIONS}
                  onChange={handleMediaFileUpload}
                  className="hidden"
                  id="r2-media-upload-input"
                />
                <label
                  htmlFor="r2-media-upload-input"
                  className="inline-block px-4 py-2 bg-[#171A21] hover:bg-white/[0.08] text-emerald-400 font-bold text-xs rounded-lg cursor-pointer transition border border-emerald-500/30"
                >
                  {uploadingMedia ? 'Compression & Envoi R2...' : 'Choisir un fichier...'}
                </label>

                {formCompressionStats && (
                  <p className="text-[11px] text-emerald-400 font-mono-tabular">
                    ✓ {formatMediaBytes(formCompressionStats.originalBytes)} →{' '}
                    {formatMediaBytes(formCompressionStats.compressedBytes)} (-
                    {formCompressionStats.savingsPercent}%) · {formCompressionStats.method}
                  </p>
                )}

                {formMediaUrl && (
                  <p className="text-[11px] text-[#9CA3AF] font-mono-tabular truncate max-w-md mx-auto">
                    URL Cloudflare R2 : {formMediaUrl}
                  </p>
                )}
              </div>

              {/* Optional Thumbnail Photo Upload to Cloudflare R2 */}
              <div className="bg-[#090A0D] border border-white/[0.08] rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#D1D5DB]">Vignette / Image de couverture (optionnel)</p>
                  <p className="text-[11px] text-[#9CA3AF] truncate">
                    {formThumbUrl ? formThumbUrl : 'Convertie automatiquement en WebP HD sur Cloudflare R2'}
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbUpload}
                  className="hidden"
                  id="r2-thumb-upload-input"
                />
                <label
                  htmlFor="r2-thumb-upload-input"
                  className="px-3 py-1.5 bg-[#171A21] hover:bg-white/[0.08] text-[#F4F5F7] font-semibold text-xs rounded-lg cursor-pointer border border-white/[0.1] shrink-0"
                >
                  {uploadingThumb ? 'Envoi...' : 'Image'}
                </label>
              </div>

              <button
                onClick={() => handleSubmitTutorial(false)}
                disabled={uploadingMedia || uploadingThumb}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#090A0D] font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Enregistrer &amp; Publier</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Warning Modal */}
      {duplicateAlert.show && (
        <div className="fixed inset-0 z-50 bg-[#090A0D]/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#111318] border border-amber-500/40 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl text-center">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-400 rounded-xl flex items-center justify-center mx-auto border border-amber-500/30">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Doublon Détecté</h3>
              <p className="text-xs text-[#D1D5DB] leading-relaxed">{duplicateAlert.message}</p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => setDuplicateAlert({ show: false })}
                className="w-1/2 py-2.5 bg-[#171A21] hover:bg-white/[0.08] text-[#D1D5DB] font-semibold text-xs rounded-xl transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={() => handleSubmitTutorial(true)}
                className="w-1/2 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#090A0D] font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Remplacer &amp; Écraser
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
