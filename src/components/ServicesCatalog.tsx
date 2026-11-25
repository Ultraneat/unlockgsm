import React, { useState } from 'react';
import { 
  Wrench, 
  KeyRound, 
  Smartphone, 
  Lock, 
  Radio, 
  Search, 
  Clock, 
  CheckCircle, 
  Zap, 
  ArrowRight,
  Filter,
  Info,
  X
} from 'lucide-react';
import { ServiceItem, ServiceCategory } from '../types';
import { ScrollableTabsRow } from './ScrollableTabsRow';

interface ServicesCatalogProps {
  services: ServiceItem[];
  onSelectService: (service: ServiceItem) => void;
  currency: 'XOF' | 'USD';
}

export const ServicesCatalog: React.FC<ServicesCatalogProps> = ({
  services,
  onSelectService,
  currency,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedModelsService, setSelectedModelsService] = useState<ServiceItem | null>(null);

  const categories: { id: string; label: string; icon: any }[] = [
    { id: 'ALL', label: 'Tous les Services', icon: Wrench },
    { id: 'LICENSES', label: 'Licences d\'Outils', icon: KeyRound },
    { id: 'FRP_RESET', label: 'Réinitialisation FRP', icon: Smartphone },
    { id: 'ICLOUD', label: 'iCloud Bypass', icon: Lock },
    { id: 'CARRIER_UNLOCK', label: 'Déblocage Réseau', icon: Radio },
    { id: 'IMEI_CHECKS', label: 'Vérifications IMEI', icon: Search },
  ];

  const brands = ['ALL', 'UnlockTool', 'Chimera', 'Samsung', 'Apple', 'Xiaomi', 'Tecno/Infinix'];

  const filteredServices = services.filter((srv) => {
    const matchesCategory = activeCategory === 'ALL' || srv.category === activeCategory;
    const matchesBrand = selectedBrand === 'ALL' || srv.brand.toLowerCase().includes(selectedBrand.toLowerCase());
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      !query ||
      srv.name.toLowerCase().includes(query) ||
      srv.description.toLowerCase().includes(query) ||
      srv.brand.toLowerCase().includes(query);

    return matchesCategory && matchesBrand && matchesSearch;
  });

  return (
    <div className="w-full space-y-5">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Catalogue des Services & Licences Logiciels</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
              {filteredServices.length} disponibles
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Activation instantanée 24h/24 connectée aux passerelles de serveurs mondiaux.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un service, outil ou modèle..."
            className="w-full pl-10 pr-4 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
          />
        </div>
      </div>

      {/* Category Pills (Horizontal scrollable with scrollbar + L/R buttons) */}
      <ScrollableTabsRow accentColor="emerald">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800/80 hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-emerald-400'}`} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </ScrollableTabsRow>

      {/* Brand Quick Tags */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs">
        <span className="text-slate-500 text-[11px] font-medium flex items-center gap-1 mr-1">
          <Filter className="w-3 h-3" />
          Marque :
        </span>
        {brands.map((b) => (
          <button
            key={b}
            onClick={() => setSelectedBrand(b)}
            className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
              selectedBrand === b
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {b === 'ALL' ? 'Toutes' : b}
          </button>
        ))}
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800/60">
          <Wrench className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-sm text-slate-300 font-medium">Aucun service ne correspond à votre recherche</p>
          <p className="text-xs text-slate-500 mt-1">Essayez un autre mot-clé ou réinitialisez les filtres.</p>
          <button
            onClick={() => { setActiveCategory('ALL'); setSelectedBrand('ALL'); setSearchQuery(''); }}
            className="mt-3 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredServices.map((service) => {
            const priceDisplay = currency === 'XOF'
              ? `${service.priceXOF.toLocaleString('fr-FR')} XOF`
              : `$${service.priceUSD} USD`;

            return (
              <div
                key={service.id}
                className="group bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-4 transition-all duration-200 flex flex-col justify-between shadow-lg shadow-black/20 relative overflow-hidden"
              >
                {/* Popular tag badge */}
                {service.isPopular && (
                  <div className="absolute top-0 right-0 bg-gradient-to-l from-emerald-500 to-teal-600 text-slate-950 font-black text-[9px] uppercase tracking-wider px-2.5 py-0.5 rounded-bl-xl shadow-md">
                    Populaire
                  </div>
                )}

                <div>
                  {/* Category & Delivery Time */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                    <span className="font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 text-[11px]">
                      {service.categoryLabel}
                    </span>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{service.estimatedTime}</span>
                    </div>
                  </div>

                  {/* Title & Brand */}
                  <h3 className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-emerald-300 transition-colors leading-snug">
                    {service.name}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                    {service.description}
                  </p>

                  {/* Supported models chips */}
                  {service.supportedModels && service.supportedModels.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1">
                      {service.supportedModels.slice(0, 3).map((mod, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-slate-950/80 text-slate-400 border border-slate-800 px-1.5 py-0.5 rounded-md"
                        >
                          {mod}
                        </span>
                      ))}
                      {service.supportedModels.length > 3 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedModelsService(service);
                          }}
                          className="text-[10px] text-amber-300 hover:text-amber-200 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 px-2 py-0.5 rounded-md font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                          title="Cliquez pour afficher toutes les marques et modèles pris en charge"
                        >
                          <span>+{service.supportedModels.length - 3}</span>
                          <Info className="w-3 h-3 text-amber-400 shrink-0 stroke-[2.5]" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer: Success Rate, Price & Buy CTA */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                      <CheckCircle className="w-3 h-3 text-emerald-400" />
                      <span>Succès {service.successRate}%</span>
                    </div>
                    <div className="text-sm sm:text-base font-extrabold text-emerald-400 font-['JetBrains_Mono']">
                      {priceDisplay}
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectService(service)}
                    className="bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold px-3 sm:px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20"
                  >
                    <span>Commander</span>
                    <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal / Popover: Full Supported Models & Brands */}
      {selectedModelsService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                  <Info className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">Marques & Modèles Compatibles</h3>
                  <p className="text-xs text-slate-400 line-clamp-1">{selectedModelsService.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedModelsService(null)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-400">Catégorie :</span>
                <span className="font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {selectedModelsService.categoryLabel}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">
                  Liste complète des modèles & marques supportés ({selectedModelsService.supportedModels.length}) :
                </label>
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                  {selectedModelsService.supportedModels.map((mod, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 text-xs text-slate-200 hover:border-slate-700 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="font-medium">{mod}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedModelsService(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  const srv = selectedModelsService;
                  setSelectedModelsService(null);
                  onSelectService(srv);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
              >
                <span>Commander ce service</span>
                <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
