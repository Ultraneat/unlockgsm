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
  ExternalLink,
  ShieldCheck,
  Check
} from 'lucide-react';
import { AcademyTutorial, AcademyPlan, AcademyCategory, AcademyDifficulty } from '../types';
import { api } from '../services/api';
import { 
  uploadFileToCloudinary, 
  getCloudinaryConfig, 
  saveCloudinaryConfig 
} from '../services/cloudinary';

export const AdminAcademyManager: React.FC = () => {
  const [tutorials, setTutorials] = useState<AcademyTutorial[]>([]);
  const [_plans, setPlans] = useState<AcademyPlan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploadingPdf, setUploadingPdf] = useState<boolean>(false);

  // Form State
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingTutorial, setEditingTutorial] = useState<AcademyTutorial | null>(null);

  const [formTitle, setFormTitle] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formCategory, setFormCategory] = useState<AcademyCategory>('deblocage_nck');
  const [formDifficulty, setFormDifficulty] = useState<AcademyDifficulty>('intermediaire');
  const [formPdfUrl, setFormPdfUrl] = useState<string>('');
  const [formCloudinaryId, setFormCloudinaryId] = useState<string>('');
  const [formDuration, setFormDuration] = useState<number>(20);
  const [formFileSize, setFormFileSize] = useState<number>(5.0);

  // Cloudinary Settings Modal State
  const [showCloudinarySettings, setShowCloudinarySettings] = useState<boolean>(false);
  const [cloudNameInput, setCloudNameInput] = useState<string>('');
  const [uploadPresetInput, setUploadPresetInput] = useState<string>('');
  const [isCloudinaryActive, setIsCloudinaryActive] = useState<boolean>(false);

  // Duplicate Alert Modal State
  const [duplicateAlert, setDuplicateAlert] = useState<{
    show: boolean;
    existingTutorial?: AcademyTutorial;
    message?: string;
  }>({ show: false });

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadData();
    const config = getCloudinaryConfig();
    setCloudNameInput(config.cloudName);
    setUploadPresetInput(config.uploadPreset);
    setIsCloudinaryActive(config.isConfigured);
  }, []);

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

  const handleSaveCloudinarySettings = () => {
    saveCloudinaryConfig(cloudNameInput, uploadPresetInput);
    const config = getCloudinaryConfig();
    setIsCloudinaryActive(config.isConfigured);
    setShowCloudinarySettings(false);
    setFeedback({
      type: 'success',
      text: config.isConfigured 
        ? 'Identifiants Cloudinary enregistrés avec succès ! Les fichiers envoyés iront directement sur votre CDN.' 
        : 'Configuration enregistrée (mode stockage local actif).',
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPdf(true);
    try {
      const res = await uploadFileToCloudinary(file, 'academy_tutorials');
      setFormPdfUrl(res.secure_url || res.url);
      setFormCloudinaryId(res.public_id);
      setFormFileSize(Number((res.bytes / (1024 * 1024)).toFixed(1)));
      if (!formTitle) {
        setFormTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      setFeedback({
        type: 'success',
        text: res.isCloudinaryDirect
          ? `Fichier PDF "${file.name}" stocké avec succès sur Cloudinary CDN (${(res.bytes / 1024 / 1024).toFixed(1)} MB).`
          : `Fichier PDF "${file.name}" importé en mémoire sécurisée (${(res.bytes / 1024 / 1024).toFixed(1)} MB).`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: 'Échec de l\'envoi du fichier PDF.',
      });
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSubmitTutorial = async (overwriteExisting = false) => {
    if (!formTitle.trim()) {
      setFeedback({ type: 'error', text: 'Le titre du cours est obligatoire.' });
      return;
    }

    const payloadTutorial: Partial<AcademyTutorial> = {
      id: editingTutorial ? editingTutorial.id : undefined,
      title: formTitle,
      description: formDescription,
      category: formCategory,
      difficulty: formDifficulty,
      pdf_url: formPdfUrl || 'https://res.cloudinary.com/geniusbox-gsm/image/upload/v1/academy_tutorials/guide_sample.pdf',
      cloudinary_public_id: formCloudinaryId,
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
        text: err.message || 'Erreur lors de l\'enregistrement.',
      });
    }
  };

  const handleDeleteTutorial = async (id: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce cours ?')) return;
    try {
      await api.deleteAcademyTutorial(id);
      setFeedback({ type: 'success', text: 'Cours supprimé avec succès.' });
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Échec de la suppression.' });
    }
  };

  const openEditModal = (tut: AcademyTutorial) => {
    setEditingTutorial(tut);
    setFormTitle(tut.title);
    setFormDescription(tut.description);
    setFormCategory(tut.category);
    setFormDifficulty(tut.difficulty);
    setFormPdfUrl(tut.pdf_url);
    setFormCloudinaryId(tut.cloudinary_public_id || '');
    setFormDuration(tut.duration_minutes);
    setFormFileSize(tut.file_size_mb);
    setShowAddModal(true);
  };

  const resetForm = () => {
    setFormTitle('');
    setFormDescription('');
    setFormCategory('deblocage_nck');
    setFormDifficulty('intermediaire');
    setFormPdfUrl('');
    setFormCloudinaryId('');
    setFormDuration(20);
    setFormFileSize(5.0);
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

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">Gestion de l'Academy & Cours</h2>
              {isCloudinaryActive ? (
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Cloudinary Actif
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Stockage Local
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Publiez vos cours réels en PDF et gérez la synchronisation Cloud & Supabase.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setShowCloudinarySettings(true)}
            title="Configurer Cloudinary CDN"
            className="p-2.5 sm:px-3 sm:py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl border border-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0"
          >
            <Settings className="w-4 h-4 text-sky-400" />
            <span className="hidden md:inline">Configuration Cloudinary</span>
          </button>

          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau Cours PDF</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between animate-in fade-in duration-200 ${
          feedback.type === 'success'
            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
            : 'bg-red-500/10 text-red-400 border border-red-500/20'
        }`}>
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Tutorials Container */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <h3 className="text-sm font-extrabold text-slate-200 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>Catalogue Officiel ({tutorials.length} cours)</span>
          </h3>

          <span className="text-[11px] text-slate-400 font-medium">
            Persistance PostgreSQL / Supabase
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Chargement des cours réels...
          </div>
        ) : tutorials.length === 0 ? (
          /* Empty state */
          <div className="p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="text-sm font-bold text-slate-200">Aucun cours publié pour le moment</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Les cours de démonstration ont été retirés. Vous pouvez dès maintenant publier vos tutoriels et cours réels au format PDF.
              </p>
            </div>
            <button
              onClick={() => {
                resetForm();
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Publier le Premier Cours</span>
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Native Card Layout (block on mobile, hidden on md+) */}
            <div className="block md:hidden divide-y divide-slate-800/80 p-3 space-y-3">
              {tutorials.map((tut) => (
                <div 
                  key={tut.id}
                  className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {getCategoryLabel(tut.category)}
                      </span>
                      <h4 className="font-bold text-sm text-slate-100 leading-snug">
                        {tut.title}
                      </h4>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-300 uppercase">
                      {tut.difficulty}
                    </span>
                  </div>

                  {tut.description && (
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {tut.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-850">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{tut.duration_minutes} min</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                        <span>{tut.file_size_mb} MB</span>
                      </span>
                    </div>

                    <span className="text-[10px] font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-md border border-sky-500/20">
                      Cloud Sécurisé
                    </span>
                  </div>

                  {/* Actions Row */}
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      onClick={() => openEditModal(tut)}
                      className="py-2 px-3 text-xs font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      onClick={() => handleDeleteTutorial(tut.id)}
                      className="py-2 px-3 text-xs font-bold text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (hidden on mobile, block on md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-4">Titre & Catégorie</th>
                    <th className="p-4">Niveau</th>
                    <th className="p-4">Taille / Durée</th>
                    <th className="p-4">Stockage</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {tutorials.map((tut) => (
                    <tr key={tut.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-4">
                        <div className="font-bold text-slate-100">{tut.title}</div>
                        <div className="text-[10px] text-amber-400 mt-0.5">{getCategoryLabel(tut.category)}</div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 uppercase">
                          {tut.difficulty}
                        </span>
                      </td>
                      <td className="p-4 text-slate-400">
                        {tut.duration_minutes} min • {tut.file_size_mb} MB
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center gap-1 w-fit">
                          <CloudUpload className="w-3 h-3" />
                          <span>Serveur Cloud HD</span>
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => openEditModal(tut)}
                          className="p-1.5 text-slate-300 hover:text-amber-400 bg-slate-800 hover:bg-slate-750 rounded-lg transition"
                          title="Modifier"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTutorial(tut.id)}
                          className="p-1.5 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition"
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

      {/* Cloudinary Settings Modal */}
      {showCloudinarySettings && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setShowCloudinarySettings(false)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 bg-sky-500/10 text-sky-400 rounded-2xl border border-sky-500/20">
                <CloudUpload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">Configuration Cloudinary CDN</h3>
                <p className="text-xs text-slate-400">
                  Téléversement direct et sécurisé pour héberger vos PDF sans saturer la bande passante.
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Cloud Name Cloudinary
                </label>
                <input
                  type="text"
                  value={cloudNameInput}
                  onChange={(e) => setCloudNameInput(e.target.value)}
                  placeholder="Ex: geniusbox-gsm ou votre-cloud-name"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Upload Preset (Non signé / Unsigned)
                </label>
                <input
                  type="text"
                  value={uploadPresetInput}
                  onChange={(e) => setUploadPresetInput(e.target.value)}
                  placeholder="Ex: nextgen_academy_pdf ou unsigned_preset"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-[11px] text-slate-400 leading-relaxed">
                <div className="font-bold text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Comment configurer en 2 minutes :</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-slate-400">
                  <li>Créez un compte gratuit sur <a href="https://cloudinary.com" target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">cloudinary.com</a>.</li>
                  <li>Allez dans <strong>Settings → Upload → Upload Presets</strong>.</li>
                  <li>Créez un preset en mode <strong>Unsigned</strong> et collez le nom ici.</li>
                </ol>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setShowCloudinarySettings(false)}
                  className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSaveCloudinarySettings}
                  className="w-1/2 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-sky-500/20 transition flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Enregistrer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Course Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowAddModal(false);
                resetForm();
              }}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <span>{editingTutorial ? 'Modifier le Cours' : 'Publier un Nouveau Cours PDF'}</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Titre du Cours</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Guide Officiel Déblocage iCloud iOS 18"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Explication détaillée du contenu du cours..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Catégorie</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as AcademyCategory)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="deblocage_nck">Déblocage NCK & Réseau</option>
                    <option value="frp_google">FRP Google & Samsung</option>
                    <option value="icloud_apple">iCloud & Apple iOS</option>
                    <option value="licences_atelier">Licences & Outils Atelier</option>
                    <option value="microsoudure_edl">Micro-Soudure & EDL 9008</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Niveau</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as AcademyDifficulty)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="debutant">Débutant</option>
                    <option value="intermediaire">Intermédiaire</option>
                    <option value="expert">Expert / Avancé</option>
                  </select>
                </div>
              </div>

              {/* File Upload to Cloudinary */}
              <div className="bg-slate-950 border border-dashed border-slate-800 hover:border-amber-500/50 rounded-2xl p-4 text-center space-y-2">
                <CloudUpload className="w-8 h-8 text-amber-400 mx-auto" />
                <div className="text-xs text-slate-300 font-bold">Importer Fichier PDF</div>
                <p className="text-[11px] text-slate-500">
                  {isCloudinaryActive 
                    ? 'Téléversement automatique sur Cloudinary CDN' 
                    : 'Stockage mémoire sécurisé (configurez Cloudinary pour le CDN)'}
                </p>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="pdf-upload-input"
                />
                <label
                  htmlFor="pdf-upload-input"
                  className="inline-block px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl cursor-pointer transition border border-amber-500/20"
                >
                  {uploadingPdf ? 'Téléversement en cours...' : 'Parcourir un PDF...'}
                </label>
                {formPdfUrl && (
                  <p className="text-[10px] text-emerald-400 font-mono truncate max-w-xs mx-auto">
                    ✓ Document prêt ({formFileSize} MB)
                  </p>
                )}
              </div>

              <button
                onClick={() => handleSubmitTutorial(false)}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Enregistrer & Publier le Cours</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Warning Modal */}
      {duplicateAlert.show && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl text-center">
            <div className="w-14 h-14 bg-amber-500/10 text-amber-400 rounded-full flex items-center justify-center mx-auto border border-amber-500/30">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">Doublon Détecté !</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {duplicateAlert.message}
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => setDuplicateAlert({ show: false })}
                className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
              >
                Annuler
              </button>
              <button
                onClick={() => handleSubmitTutorial(true)}
                className="w-1/2 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition"
              >
                Remplacer & Écraser
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
