import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Search, 
  Filter, 
  Lock, 
  CheckCircle, 
  Clock, 
  Eye, 
  Sparkles, 
  Crown, 
  ShieldCheck, 
  Zap, 
  BookOpen, 
  Wallet, 
  ArrowRight,
  AlertCircle,
  FileText,
  Smartphone,
  Cpu,
  Layers,
  Award
} from 'lucide-react';
import { 
  AcademyTutorial, 
  AcademyPlan, 
  AcademySubscription, 
  AcademyCategory, 
  UserProfile 
} from '../types';
import { api } from '../services/api';
import { AcademySecureViewer } from './AcademySecureViewer';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface AcademyViewProps {
  currentUser: UserProfile;
  onUpdateProfile: () => void;
  onOpenDepositModal?: () => void;
}

export const AcademyView: React.FC<AcademyViewProps> = ({
  currentUser,
  onUpdateProfile,
  onOpenDepositModal,
}) => {
  const [tutorials, setTutorials] = useState<AcademyTutorial[]>([]);
  const [plans, setPlans] = useState<AcademyPlan[]>([]);
  const [subscription, setSubscription] = useState<AcademySubscription | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');

  // Modals & Active Viewer
  const [selectedTutorialForReading, setSelectedTutorialForReading] = useState<AcademyTutorial | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState<boolean>(false);
  const [subscribingPlanId, setSubscribingPlanId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadAcademyData();
  }, [currentUser]);

  const loadAcademyData = async () => {
    setLoading(true);
    try {
      const [fetchedTutorials, fetchedPlans, userSub] = await Promise.all([
        api.getAcademyTutorials(),
        api.getAcademyPlans(),
        api.getUserAcademySubscription(currentUser.id),
      ]);
      setTutorials(fetchedTutorials);
      setPlans(fetchedPlans);
      setSubscription(userSub);
    } catch (err) {
      console.error('Erreur chargement Academy:', err);
    } finally {
      setLoading(false);
    }
  };

  const isSubscribed = Boolean(
    subscription && subscription.status === 'active'
  );

  const handleSubscribe = async (plan: AcademyPlan) => {
    if (currentUser.wallet_balance < plan.price_xof) {
      setFeedbackMessage({
        type: 'error',
        text: `Solde insuffisant (${currentUser.wallet_balance.toLocaleString('fr-FR')} XOF disponible). Veuillez recharger votre portefeuille.`,
      });
      return;
    }

    setSubscribingPlanId(plan.id);
    setFeedbackMessage(null);

    try {
      const res = await api.subscribeToAcademyPlan(plan.id);
      if (res.success) {
        setSubscription(res.subscription);
        setFeedbackMessage({
          type: 'success',
          text: res.message,
        });
        onUpdateProfile();
        setTimeout(() => {
          setShowSubscriptionModal(false);
          setFeedbackMessage(null);
        }, 2000);
      }
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: err.message || 'Échec de la souscription.',
      });
    } finally {
      setSubscribingPlanId(null);
    }
  };

  const handleOpenTutorial = (tutorial: AcademyTutorial) => {
    if (!isSubscribed) {
      setShowSubscriptionModal(true);
      return;
    }
    setSelectedTutorialForReading(tutorial);
  };

  // Filter tutorials
  const filteredTutorials = tutorials.filter(t => {
    const matchesCategory = selectedCategory === 'ALL' || t.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'ALL' || t.difficulty === selectedDifficulty;
    const matchesSearch = 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesDifficulty && matchesSearch;
  });

  const categoryLabels: Record<string, { label: string; icon: any }> = {
    deblocage_nck: { label: 'Déblocage NCK & Réseau', icon: Smartphone },
    frp_google: { label: 'FRP Google & Samsung', icon: ShieldCheck },
    icloud_apple: { label: 'iCloud & iOS Apple', icon: Lock },
    licences_atelier: { label: 'Licences & Outils Atelier', icon: Cpu },
    microsoudure_edl: { label: 'Micro-Soudure & EDL 9008', icon: Layers },
  };

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-amber-950/40 to-slate-900 border border-amber-500/20 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>TIC UNLOCK ACADEMY 2026</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Centre de Formation & Tutoriels Sécurisés
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Formations officielles, procédures de déblocage iCloud, contournement FRP Knox, et schémas de micro-soudure EDL 9008 avec protection DRM anti-capture.
            </p>
          </div>

          {/* Subscription Status Card */}
          <div className="w-full md:w-auto shrink-0 bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-xl flex flex-col gap-3 min-w-[260px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mon Statut Academy</span>
              {isSubscribed ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Actif
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Non Abonné
                </span>
              )}
            </div>

            {isSubscribed && subscription ? (
              <div className="space-y-1">
                <div className="text-sm font-black text-amber-400 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>{subscription.plan_title}</span>
                </div>
                <p className="text-xs text-slate-400">
                  {subscription.end_date === '2099-12-31T23:59:59.000Z'
                    ? 'Accès VIP Permanent à Vie'
                    : `Expire le : ${new Date(subscription.end_date).toLocaleDateString('fr-FR')}`}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-400">
                  Abonnez-vous via votre portefeuille pour débloquer l'accès à tous les cours.
                </p>
                <button
                  onClick={() => setShowSubscriptionModal(true)}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4" />
                  <span>S'abonner aux Cours</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un cours (ex: iCloud, FRP, EDL)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
            />
          </div>

          {/* Category Chips Scroll */}
          <ScrollableTabsRow accentColor="amber" wrapperClassName="w-full md:flex-1 md:min-w-0">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Tous les Cours ({tutorials.length})
            </button>

            {Object.entries(categoryLabels).map(([key, item]) => {
              const IconComp = item.icon;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedCategory(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    selectedCategory === key
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </ScrollableTabsRow>
        </div>
      </div>

      {/* Tutorials Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 space-y-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs">Chargement du catalogue TIC Unlock Academy...</p>
        </div>
      ) : filteredTutorials.length === 0 ? (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">Aucun cours trouvé</h3>
          <p className="text-xs max-w-md mx-auto">
            Aucune formation ne correspond à vos filtres actuels. Essayez une autre recherche.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTutorials.map((tutorial) => {
            const catInfo = categoryLabels[tutorial.category] || { label: tutorial.category, icon: FileText };
            const IconComp = catInfo.icon;

            return (
              <div
                key={tutorial.id}
                className="group bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/5 relative overflow-hidden"
              >
                {/* Top Badge */}
                <div className="space-y-3">
                  {tutorial.thumbnail_url && (tutorial.thumbnail_url.startsWith('/api/media/r2/') || tutorial.thumbnail_url.startsWith('http')) && (
                    <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 h-32">
                      <img
                        src={tutorial.thumbnail_url}
                        alt={tutorial.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1">
                      <IconComp className="w-3 h-3" />
                      {catInfo.label}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {tutorial.media_type && (
                        <span className="text-[9px] font-extrabold text-cyan-300 uppercase px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
                          {tutorial.media_type}
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-800">
                        {tutorial.difficulty}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-100 group-hover:text-amber-400 transition leading-snug line-clamp-2">
                    {tutorial.title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {tutorial.description}
                  </p>
                </div>

                {/* Footer Info & Action */}
                <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      {tutorial.duration_minutes} min
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      {tutorial.views_count} vues
                    </span>
                    <span className="text-slate-500 font-mono">
                      {tutorial.file_size_mb} MB
                    </span>
                  </div>

                  <button
                    onClick={() => handleOpenTutorial(tutorial)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 ${
                      isSubscribed
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                        : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {isSubscribed ? (
                      <>
                        <BookOpen className="w-4 h-4" />
                        <span>Lire le Cours Sécurisé</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 text-amber-400" />
                        <span>Débloquer avec l'Abonnement</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Subscription Plans Modal */}
      {showSubscriptionModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowSubscriptionModal(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white rounded-xl bg-slate-800 transition"
            >
              ✕
            </button>

            {/* Modal Header */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                <Crown className="w-4 h-4" />
                <span>FORMULES D'ABONNEMENT TIC UNLOCK ACADEMY</span>
              </div>
              <h2 className="text-2xl font-black text-white">
                Débloquez 100% des Cours & Tutoriels
              </h2>
              <p className="text-xs text-slate-400 max-w-lg mx-auto">
                Paiement direct et sécurisé depuis le solde de votre portefeuille.
              </p>
            </div>

            {/* Wallet Balance Display */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-400 font-semibold">Solde Portefeuille Disponible</div>
                  <div className="text-base font-extrabold text-white">
                    {currentUser.wallet_balance.toLocaleString('fr-FR')} XOF
                  </div>
                </div>
              </div>

              {onOpenDepositModal && (
                <button
                  onClick={() => {
                    setShowSubscriptionModal(false);
                    onOpenDepositModal();
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition flex items-center gap-1.5"
                >
                  <span>Recharger Wallet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Feedback Alert */}
            {feedbackMessage && (
              <div className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 ${
                feedbackMessage.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                {feedbackMessage.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{feedbackMessage.text}</span>
              </div>
            )}

            {/* Plans List Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map((plan) => {
                const canAfford = currentUser.wallet_balance >= plan.price_xof;
                const isSubscribing = subscribingPlanId === plan.id;

                return (
                  <div
                    key={plan.id}
                    className={`relative rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                      plan.is_popular
                        ? 'bg-gradient-to-b from-amber-950/30 to-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-950/60 border-slate-800'
                    }`}
                  >
                    {plan.is_popular && (
                      <span className="absolute -top-3 right-4 px-3 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 uppercase tracking-wider">
                        Le Plus Populaire
                      </span>
                    )}

                    <div className="space-y-3">
                      <div>
                        <h3 className="text-base font-extrabold text-white">{plan.title}</h3>
                        <p className="text-xs text-slate-400 mt-1">{plan.description}</p>
                      </div>

                      <div className="text-2xl font-black text-amber-400 font-mono">
                        {plan.price_xof.toLocaleString('fr-FR')} <span className="text-xs text-slate-400">XOF</span>
                      </div>

                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <CheckCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 pt-3">
                      <button
                        disabled={isSubscribing}
                        onClick={() => handleSubscribe(plan)}
                        className={`w-full py-2.5 px-4 rounded-xl font-extrabold text-xs transition flex items-center justify-center gap-2 ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {isSubscribing ? (
                          <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        ) : canAfford ? (
                          <>
                            <Zap className="w-4 h-4" />
                            <span>Souscrire avec le Wallet</span>
                          </>
                        ) : (
                          <span>Solde Insuffisant ({plan.price_xof.toLocaleString('fr-FR')} XOF)</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Secure DRM Viewer Component */}
      {selectedTutorialForReading && (
        <AcademySecureViewer
          tutorial={selectedTutorialForReading}
          currentUser={currentUser}
          onClose={() => setSelectedTutorialForReading(null)}
        />
      )}
    </div>
  );
};
