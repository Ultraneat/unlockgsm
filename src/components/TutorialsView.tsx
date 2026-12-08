import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Search,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { UserProfile } from '../types';
import { api } from '../services/api';
import {
  resolveTutorialImage,
  TUTORIAL_CATEGORIES,
  TUTORIAL_GUIDES,
  TUTORIAL_HERO_IMAGES,
  TutorialAudience,
  TutorialCategory,
  TutorialGuide,
} from '../data/tutorialsData';
import { TutorialVisualFrame } from './TutorialVisualFrame';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface TutorialsViewProps {
  currentUser: UserProfile | null;
  onNavigateTab: (tab: string) => void;
  onOpenWalletModal: () => void;
  onOpenAuth: (mode?: 'login' | 'register' | 'admin') => void;
}

const STORAGE_KEY = 'nextgen_tutorials_completed_v1';

export const TutorialsView: React.FC<TutorialsViewProps> = ({
  currentUser,
  onNavigateTab,
  onOpenWalletModal,
  onOpenAuth,
}) => {
  const defaultAudience: TutorialAudience =
    currentUser?.role === 'technician' ? 'technician' : 'client';

  const [audience, setAudience] = useState<TutorialAudience>(defaultAudience);
  const [selectedCategory, setSelectedCategory] = useState<TutorialCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGuideId, setSelectedGuideId] = useState<string>('');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [isAutoPlay, setIsAutoPlay] = useState<boolean>(false);
  const [mobileViewMode, setMobileViewMode] = useState<'list' | 'detail'>('list');
  const [heroImageError, setHeroImageError] = useState<Record<string, boolean>>({});
  const [guideImageError, setGuideImageError] = useState<Record<string, boolean>>({});
  const [cryptoBonusPercent, setCryptoBonusPercent] = useState<number>(3);
  const [guidesCatalog, setGuidesCatalog] = useState<TutorialGuide[]>(TUTORIAL_GUIDES);
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync default audience when user role changes
  useEffect(() => {
    if (currentUser?.role === 'technician') {
      setAudience('technician');
    } else if (currentUser?.role === 'client') {
      setAudience('client');
    }
  }, [currentUser?.role]);

  useEffect(() => {
    api
      .getPlatformSettings()
      .then((s) => {
        if (typeof s.cryptoBonusPercent === 'number') {
          setCryptoBonusPercent(s.cryptoBonusPercent);
        }
      })
      .catch(() => {});

    api
      .getTutorials()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setGuidesCatalog(
            list.map((g) => ({
              ...g,
              illustrativeImage: resolveTutorialImage(g.illustrativeImage),
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const audienceGuides = useMemo(
    () => guidesCatalog.filter((g) => g.audience === audience),
    [guidesCatalog, audience]
  );

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return audienceGuides.filter((guide) => {
      const matchesCat =
        selectedCategory === 'ALL' || guide.category === selectedCategory;
      const matchesQuery =
        !q ||
        guide.title.toLowerCase().includes(q) ||
        guide.summary.toLowerCase().includes(q) ||
        guide.categoryLabel.toLowerCase().includes(q) ||
        guide.steps.some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.actionInstruction.toLowerCase().includes(q)
        );
      return matchesCat && matchesQuery;
    });
  }, [audienceGuides, selectedCategory, searchQuery]);

  // Keep selectedGuide valid whenever filters/audience change
  const activeGuide: TutorialGuide | undefined = useMemo(() => {
    const found = filteredGuides.find((g) => g.id === selectedGuideId);
    return found || filteredGuides[0] || audienceGuides[0];
  }, [filteredGuides, selectedGuideId, audienceGuides]);

  useEffect(() => {
    if (activeGuide && activeGuide.id !== selectedGuideId) {
      setSelectedGuideId(activeGuide.id);
      setActiveStep(1);
      setIsAutoPlay(false);
    }
  }, [activeGuide, selectedGuideId]);

  // Auto-play step progression
  useEffect(() => {
    if (!isAutoPlay || !activeGuide) return;
    const totalSteps = activeGuide.steps.length;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev >= totalSteps ? 1 : prev + 1));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isAutoPlay, activeGuide]);

  const handleSelectGuide = (guideId: string) => {
    setSelectedGuideId(guideId);
    setActiveStep(1);
    setIsAutoPlay(false);
    setMobileViewMode('detail');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToMobileList = () => {
    setIsAutoPlay(false);
    setMobileViewMode('list');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwitchAudience = (next: TutorialAudience) => {
    setAudience(next);
    setSelectedCategory('ALL');
    setSearchQuery('');
    setActiveStep(1);
    setIsAutoPlay(false);
    setMobileViewMode('list');
  };

  const toggleCompleted = (guideId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(guideId)
        ? prev.filter((id) => id !== guideId)
        : [...prev, guideId];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleExecuteTargetAction = (guide: TutorialGuide) => {
    if (guide.triggersWalletModal) {
      if (!currentUser) {
        onOpenAuth('login');
        return;
      }
      onOpenWalletModal();
      return;
    }

    if (guide.targetTab === 'profile' && !currentUser) {
      onOpenAuth('register');
      return;
    }

    if (guide.targetTab === 'home') {
      onNavigateTab('home');
      return;
    }

    const role = currentUser?.role;
    if (!role || role === 'client') {
      const clientMap: Record<string, string> = {
        tech_overview: role === 'client' ? 'client_home' : 'home',
        tech_imei: 'client_imei',
        tech_services: 'client_services',
        tech_orders: role === 'client' ? 'client_orders' : 'client_services',
        tech_software_licenses: role === 'client' ? 'client_software_licenses' : 'software_licenses',
        client_software_licenses: role === 'client' ? 'client_software_licenses' : 'software_licenses',
        tech_rentals: role === 'client' ? 'client_rentals' : 'rentals',
        rentals: role === 'client' ? 'client_rentals' : 'rentals',
        tech_wallet: role === 'client' ? 'client_wallet' : 'home',
        tech_downloads: 'client_schematics',
        tech_assistant: 'client_support',
      };
      const protectedForGuest = new Set([
        'client_home',
        'client_orders',
        'client_imei',
        'client_schematics',
        'client_wallet',
        'client_rewards',
        'tech_overview',
        'tech_imei',
        'tech_orders',
        'tech_downloads',
        'tech_wallet',
      ]);
      const resolvedTab = clientMap[guide.targetTab] || guide.targetTab;
      if (!role && (protectedForGuest.has(guide.targetTab) || protectedForGuest.has(resolvedTab))) {
        onOpenAuth('login');
        return;
      }
      onNavigateTab(resolvedTab);
      return;
    }

    if (role === 'technician') {
      const techMap: Record<string, string> = {
        client_wallet: 'tech_wallet',
        client_imei: 'tech_imei',
        client_services: 'tech_services',
        client_software_licenses: 'tech_software_licenses',
        rentals: 'tech_rentals',
        client_orders: 'tech_orders',
        client_schematics: 'tech_downloads',
        client_support: 'tech_assistant',
      };
      onNavigateTab(techMap[guide.targetTab] || guide.targetTab);
      return;
    }

    if (role === 'admin') {
      const adminMap: Record<string, string> = {
        client_wallet: 'admin_transactions',
        client_imei: 'admin_overview',
        client_services: 'admin_services',
        client_software_licenses: 'admin_software_licenses',
        rentals: 'rentals',
        client_orders: 'admin_orders',
        client_schematics: 'admin_schematics',
        client_support: 'admin_rag',
        tech_overview: 'admin_overview',
        tech_imei: 'admin_overview',
        tech_services: 'admin_services',
        tech_orders: 'admin_orders',
        tech_software_licenses: 'admin_software_licenses',
        tech_rentals: 'rentals',
        tech_wallet: 'admin_transactions',
        tech_downloads: 'admin_schematics',
        tech_assistant: 'admin_rag',
      };
      onNavigateTab(adminMap[guide.targetTab] || guide.targetTab);
      return;
    }

    if (role === 'manager') {
      const managerMap: Record<string, string> = {
        client_wallet: 'manager_overview',
        client_imei: 'manager_overview',
        client_services: 'manager_overview',
        client_software_licenses: 'manager_software_licenses',
        rentals: 'manager_rentals',
        client_orders: 'manager_orders',
        client_schematics: 'manager_schematics',
        client_support: 'manager_rag',
        tech_overview: 'manager_overview',
        tech_imei: 'manager_overview',
        tech_services: 'manager_overview',
        tech_orders: 'manager_orders',
        tech_software_licenses: 'manager_software_licenses',
        tech_rentals: 'manager_rentals',
        tech_wallet: 'manager_overview',
        tech_downloads: 'manager_schematics',
        tech_assistant: 'manager_rag',
      };
      onNavigateTab(managerMap[guide.targetTab] || guide.targetTab);
      return;
    }

    onNavigateTab(guide.targetTab);
  };

  const completedInAudience = audienceGuides.filter((g) =>
    completedIds.includes(g.id)
  ).length;
  const progressPercent =
    audienceGuides.length > 0
      ? Math.round((completedInAudience / audienceGuides.length) * 100)
      : 0;

  const currentStepObj =
    activeGuide?.steps.find((s) => s.stepNumber === activeStep) ||
    activeGuide?.steps[0];

  const isTech = audience === 'technician';
  const activeGuideIndex = activeGuide
    ? filteredGuides.findIndex((g) => g.id === activeGuide.id)
    : -1;
  const hasPrevGuide = activeGuideIndex > 0;
  const hasNextGuide =
    activeGuideIndex >= 0 && activeGuideIndex < filteredGuides.length - 1;

  return (
    <div className="space-y-4 lg:space-y-6 animate-in fade-in duration-200">
      {/* 1. Editorial Hero Header with Role Switcher & Real Photographic Backdrop (Hidden in mobile detail view for native feel) */}
      <section
        className={`relative rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden ${
          mobileViewMode === 'detail' ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Content */}
          <div className="lg:col-span-7 p-4 sm:p-6 lg:p-8 flex flex-col justify-between gap-4 sm:gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  <Compass
                    className={`w-4 h-4 ${
                      isTech ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  />
                  Centre de Prise en Main
                </span>
                <span aria-hidden="true">·</span>
                <span>Captures interactives étape par étape</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight text-balance">
                {isTech
                  ? 'Guide Complet Technicien & Atelier PRO'
                  : 'Guide Complet Client Particulier'}
              </h1>

              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {isTech
                  ? 'Maîtrisez l’Espace Atelier PRO, le diagnostic TAC GSMA Live, la location de licences (10m–7j, Pre-Flight & Check-Out Bonus), les commandes -15%, les clés NCK et les schémas EDL.'
                  : 'Apprenez en quelques minutes à vérifier votre téléphone avec l’IMEI, recharger votre portefeuille, louer une licence logicielle (10m–7j), commander un déblocage et récupérer votre code.'}
              </p>
            </div>

            {/* Audience Switcher & Progress */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
              <div
                className="inline-flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800 self-start"
                role="tablist"
                aria-label="Choisir le parcours tutoriel"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={audience === 'client'}
                  onClick={() => handleSwitchAudience('client')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    audience === 'client'
                      ? 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Parcours Particulier</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={audience === 'technician'}
                  onClick={() => handleSwitchAudience('technician')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    audience === 'technician'
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Parcours Technicien PRO</span>
                </button>
              </div>

              {/* Completion Progress */}
              <div className="flex items-center gap-3 min-w-[190px]">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Progression</span>
                    <span className="font-bold font-['JetBrains_Mono'] tabular-nums text-slate-200">
                      {completedInAudience}/{audienceGuides.length} ({progressPercent}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isTech ? 'bg-emerald-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Photographic Showcase (Always visible on mobile and desktop) */}
          <div className="block lg:col-span-5 relative h-44 sm:h-52 lg:h-auto lg:min-h-full bg-slate-950 border-t lg:border-t-0 lg:border-l border-slate-800">
            {!heroImageError[audience] ? (
              <img
                src={TUTORIAL_HERO_IMAGES[audience]}
                alt={
                  isTech
                    ? 'Atelier de réparation GSM et diagnostic professionnel NextGenUnlockGSM'
                    : 'Utilisateur vérifiant son smartphone pour un déblocage sur NextGenUnlockGSM'
                }
                referrerPolicy="no-referrer"
                onError={() =>
                  setHeroImageError((prev) => ({ ...prev, [audience]: true }))
                }
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-slate-900 to-slate-950 text-center">
                {isTech ? (
                  <Wrench className="w-10 h-10 text-emerald-400 mb-2" />
                ) : (
                  <Smartphone className="w-10 h-10 text-sky-400 mb-2" />
                )}
                <span className="text-xs font-semibold text-slate-300">
                  {isTech ? 'Guide Atelier PRO' : 'Guide Client Particulier'}
                </span>
              </div>
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent pointer-events-none"
              aria-hidden="true"
            />
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-slate-100">
                  {isTech ? 'Mode Atelier & Grossiste' : 'Mode Simplifié Particulier'}
                </div>
                <div className="text-[11px] text-slate-300">
                  {audienceGuides.length} fiches pratiques de A à Z avec images & captures
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Search & Category Filter Toolbar (Hidden in mobile detail view) */}
      <div
        className={`flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 rounded-2xl p-3 ${
          mobileViewMode === 'detail' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une action (IMEI, location, recharge, NCK, EDL...)"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>

        <ScrollableTabsRow
          accentColor={isTech ? 'emerald' : 'sky'}
          wrapperClassName="w-full md:flex-1 md:min-w-0"
        >
          {TUTORIAL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? isTech
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-sky-500 text-slate-950'
                    : 'bg-slate-950 text-slate-300 hover:text-slate-100 border border-slate-800'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </ScrollableTabsRow>
      </div>

      {/* 3. Main Interactive Two-Column Stage: Guide List + Visual Walkthrough */}
      {filteredGuides.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center space-y-3">
          <BookOpen className="w-8 h-8 text-slate-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-200">
            Aucun tutoriel ne correspond à « {searchQuery} »
          </h3>
          <p className="text-xs text-slate-400">
            Essayez un autre mot-clé ou réinitialisez les filtres pour afficher tous les guides.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 transition-colors cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Guide Index (On mobile, shown only in 'list' mode) */}
          <aside
            className={`lg:col-span-4 space-y-2.5 ${
              mobileViewMode === 'detail' ? 'hidden lg:block' : 'block'
            }`}
          >
            {filteredGuides.map((guide, index) => {
              const isSelected = activeGuide?.id === guide.id;
              const isDone = completedIds.includes(guide.id);
              const numLabel = String(index + 1).padStart(2, '0');

              return (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => handleSelectGuide(guide.id)}
                  className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer min-h-[60px] active:scale-[0.99] ${
                    isSelected
                      ? isTech
                        ? 'bg-emerald-500/10 border-emerald-500/60 lg:shadow-md lg:shadow-emerald-500/10'
                        : 'bg-sky-500/10 border-sky-500/60 lg:shadow-md lg:shadow-sky-500/10'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`text-xs font-black font-['JetBrains_Mono'] tabular-nums mt-0.5 shrink-0 ${
                          isSelected
                            ? isTech
                              ? 'text-emerald-400'
                              : 'text-sky-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {numLabel}.
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-100 leading-snug">
                          {guide.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400 mt-1">
                          <span className="whitespace-nowrap">{guide.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">{guide.duration}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums whitespace-nowrap">{guide.steps.length} étapes</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isDone && (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            isTech ? 'text-emerald-400' : 'text-sky-400'
                          }`}
                          aria-label="Guide maîtrisé"
                        />
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-500 lg:hidden" />
                    </div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Column: Interactive Visual Capture & Step Walkthrough (On mobile, shown immediately at top in 'detail' mode) */}
          {activeGuide && currentStepObj && (
            <div
              className={`lg:col-span-8 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6 space-y-4 sm:space-y-5 ${
                mobileViewMode === 'list' ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* Mobile Native App Top Back & Switcher Bar */}
              <div className="flex lg:hidden items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <button
                  type="button"
                  onClick={handleBackToMobileList}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Tous les guides</span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-bold font-['JetBrains_Mono'] tabular-nums text-slate-400 mr-1">
                    {activeGuideIndex + 1}/{filteredGuides.length}
                  </span>
                  <button
                    type="button"
                    disabled={!hasPrevGuide}
                    onClick={() =>
                      hasPrevGuide &&
                      handleSelectGuide(filteredGuides[activeGuideIndex - 1].id)
                    }
                    aria-label="Guide précédent"
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-950 border border-slate-800 disabled:opacity-35 flex items-center justify-center text-slate-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!hasNextGuide}
                    onClick={() =>
                      hasNextGuide &&
                      handleSelectGuide(filteredGuides[activeGuideIndex + 1].id)
                    }
                    aria-label="Guide suivant"
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-950 border border-slate-800 disabled:opacity-35 flex items-center justify-center text-slate-200 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Guide Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                    <span
                      className={`font-bold whitespace-nowrap ${
                        isTech ? 'text-emerald-400' : 'text-sky-400'
                      }`}
                    >
                      {isTech ? 'Guide Technicien PRO' : 'Guide Particulier'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">{activeGuide.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">Niveau {activeGuide.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">{activeGuide.duration}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-100 text-balance">
                    {activeGuide.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {activeGuide.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleCompleted(activeGuide.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    completedIds.includes(activeGuide.id)
                      ? isTech
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-slate-100'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {completedIds.includes(activeGuide.id)
                      ? 'Guide compris'
                      : 'Marquer compris'}
                  </span>
                </button>
              </div>

              {/* Step Navigation Bar + Autoplay */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ScrollableTabsRow
                  accentColor={isTech ? 'emerald' : 'sky'}
                  wrapperClassName="flex-1 min-w-0"
                >
                  {activeGuide.steps.map((step) => {
                    const isCurrent = step.stepNumber === activeStep;
                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onClick={() => {
                          setIsAutoPlay(false);
                          setActiveStep(step.stepNumber);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer font-['JetBrains_Mono'] tabular-nums ${
                          isCurrent
                            ? isTech
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-sky-500 text-slate-950'
                            : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        Étape {step.stepNumber}
                      </button>
                    );
                  })}
                </ScrollableTabsRow>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsAutoPlay((p) => !p)}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isAutoPlay ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-amber-400" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Lecture auto</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlay(false);
                      setActiveStep(1);
                    }}
                    title="Revenir à l’étape 1"
                    className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Per-Guide Real Illustrative Photo Card (Always visible on mobile & desktop) */}
              <div className="relative rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden">
                <div className="relative h-40 sm:h-52 w-full">
                  {!guideImageError[activeGuide.id] ? (
                    <img
                      src={activeGuide.illustrativeImage}
                      alt={activeGuide.illustrativeCaption}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setGuideImageError((prev) => ({ ...prev, [activeGuide.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 p-4 text-center">
                      {isTech ? (
                        <Wrench className="w-8 h-8 text-emerald-400 mb-1.5" />
                      ) : (
                        <Smartphone className="w-8 h-8 text-sky-400 mb-1.5" />
                      )}
                      <span className="text-xs font-semibold text-slate-300">
                        {activeGuide.illustrativeCaption}
                      </span>
                    </div>
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100 leading-snug">
                      {activeGuide.illustrativeCaption}
                    </span>
                  </div>
                </div>
              </div>

              {/* Interactive Annotated Capture Stage */}
              <TutorialVisualFrame
                scene={activeGuide.visualScene}
                audience={audience}
                activeStep={activeStep}
                onSelectStep={(n) => {
                  setIsAutoPlay(false);
                  setActiveStep(n);
                }}
                calloutLabel={currentStepObj.calloutTargetLabel}
                cryptoBonusPercent={cryptoBonusPercent}
              />

              {/* Active Step Detailed Instruction Card */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-black font-['JetBrains_Mono'] tabular-nums ${
                      isTech ? 'text-emerald-400' : 'text-sky-400'
                    }`}
                  >
                    ÉTAPE {currentStepObj.stepNumber} SUR {activeGuide.steps.length}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-100">
                  {currentStepObj.title}
                </h3>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-slate-100 font-semibold">
                  Action : {currentStepObj.actionInstruction}
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {currentStepObj.explanation}
                </p>

                <div className="pt-2 border-t border-slate-800/80 flex items-start gap-2 text-xs text-amber-300">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    <strong className="text-amber-200">Conseil pratique :</strong>{' '}
                    {currentStepObj.tip}
                  </span>
                </div>
              </div>

              {/* Bottom Step Controls & Direct Action CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeStep <= 1}
                    onClick={() => {
                      setIsAutoPlay(false);
                      setActiveStep((s) => Math.max(1, s - 1));
                    }}
                    className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-200 flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Précédent</span>
                  </button>

                  <button
                    type="button"
                    disabled={activeStep >= activeGuide.steps.length}
                    onClick={() => {
                      setIsAutoPlay(false);
                      setActiveStep((s) =>
                        Math.min(activeGuide.steps.length, s + 1)
                      );
                    }}
                    className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-slate-100 flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Étape suivante</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleExecuteTargetAction(activeGuide)}
                  className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg ${
                    isTech
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-sky-500/20'
                  }`}
                >
                  <span>{activeGuide.actionButtonLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
