import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Smartphone, 
  ShieldCheck, 
  ShieldAlert, 
  Lock, 
  Unlock, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  Radio, 
  AlertCircle,
  Zap,
  Cpu,
  Layers,
  FileCheck,
  Check,
  FileText,
  Copy,
  ExternalLink
} from 'lucide-react';
import { ImeiCheckResult, ServiceItem, PlatformSettings } from '../types';
import { api } from '../services/api';
import { trackUserEvent } from '../services/tracker';

interface ImeiCheckerProps {
  onSelectService: (service: ServiceItem, imei: string) => void;
  currency: 'XOF' | 'USD';
}

export const ImeiChecker: React.FC<ImeiCheckerProps> = ({ onSelectService, currency }) => {
  const [imei, setImei] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImeiCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);

  // Advanced Check States
  const [advancedLoading, setAdvancedLoading] = useState<string | null>(null);
  const [advancedReportModal, setAdvancedReportModal] = useState<{ title: string; report: string } | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  useEffect(() => {
    api.getPlatformSettings().then(setSettings).catch(() => null);
  }, []);

  const handleCheck = async (imeiToCheck?: string) => {
    const targetImei = imeiToCheck || imei;
    if (!targetImei.trim()) {
      setError('Veuillez renseigner un numéro IMEI ou numéro de série.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await api.checkImei(targetImei);
      setResult(data);
      trackUserEvent('IMEI_CHECKED', {
        page: 'client_imei',
        pageLabel: 'Diagnostiqueur IMEI',
        actionLabel: `Vérification IMEI ${data.brand || ''} ${data.model || ''}`.trim(),
        metadata: {
          brand: data.brand,
          model: data.model,
          simLock: data.sim_lock,
        },
      });
    } catch (err: any) {
      setError(err.message || 'Échec de l\'analyse');
    } finally {
      setLoading(false);
    }
  };

  const handleAdvancedCheck = async (type: 'gsx' | 'icloud' | 'carrier') => {
    if (!result?.imei) return;
    setAdvancedLoading(type);
    setError(null);
    try {
      const res = await api.checkAdvancedImei({
        imei: result.imei,
        report_type: type
      });
      const title = type === 'gsx' ? 'Rapport Apple GSX Officiel' : type === 'icloud' ? 'Audit Statut iCloud Deep Check' : 'Audit Opérateur & Simlock Origine';
      setAdvancedReportModal({
        title,
        report: res.report
      });
    } catch (err: any) {
      setError(err.message || 'Échec du rapport avancé API');
    } finally {
      setAdvancedLoading(null);
    }
  };

  const setSample = (sampleImei: string) => {
    setImei(sampleImei);
    handleCheck(sampleImei);
  };

  return (
    <div className="w-full bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
      {/* Decorative Glow */}
      <div className="absolute -top-24 -right-24 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Zap className="w-4 h-4" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100">
              Vérificateur d'IMEI & Diagnostic Direct Universel
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Moteur d'identification TAC mondial : Détecte tout modèle (Apple, Samsung, Xiaomi, Tecno, Infinix, Huawei, etc.), statut opérateur, iCloud, FRP & MDM.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-slate-800">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Base GSMA & TAC Engine 2026 Connectée</span>
        </div>
      </div>

      {/* Quick Test Samples */}
      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
        <span className="text-slate-400 font-medium">Bancs d'essais multi-marques :</span>
        <button
          type="button"
          onClick={() => setSample('352984102938491')}
          className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors"
        >
          🍎 iPhone 15 Pro (AT&T Lock)
        </button>
        <button
          type="button"
          onClick={() => setSample('354190104829104')}
          className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors"
        >
          📱 Samsung S24 Ultra (FRP)
        </button>
        <button
          type="button"
          onClick={() => setSample('869201049281029')}
          className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors"
        >
          ⚡ Redmi Note 13 Pro (Xiaomi)
        </button>
        <button
          type="button"
          onClick={() => setSample('356123450987654')}
          className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors"
        >
          🔥 Tecno Camon 30 Pro (Dimensity)
        </button>
        <button
          type="button"
          onClick={() => setSample('353987654321098')}
          className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors"
        >
          🎯 Google Pixel 8 Pro (Tensor G3)
        </button>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCheck();
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={imei}
            onChange={(e) => setImei(e.target.value.replace(/[^0-9a-zA-Z]/g, ''))}
            placeholder="Entrez le numéro IMEI à 15 chiffres ou numéro de série constructeur"
            maxLength={18}
            className="w-full pl-11 pr-24 py-3 bg-slate-950/80 border border-slate-700/80 focus:border-emerald-500 rounded-xl text-slate-100 placeholder-slate-500 text-sm font-['JetBrains_Mono'] focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-xs font-['JetBrains_Mono'] text-slate-500">
            {imei.length} car.
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || imei.length < 8}
          className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold px-6 py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-98"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
              <span>Vérification Constructeur en cours...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4 stroke-[2.5]" />
              <span>Diagnostiquer l'IMEI</span>
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-3 p-3 bg-rose-950/30 border border-rose-800/50 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Result Display */}
      {result && (
        <div className="mt-5 pt-5 border-t border-slate-800/80 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4">
            {/* Device Identity Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-center text-emerald-400">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider">
                      {result.brand}
                    </span>
                    <span className="text-xs text-slate-400 font-['JetBrains_Mono']">
                      IMEI: {result.imei}
                    </span>
                    {result.tac && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-['JetBrains_Mono'] text-slate-300">
                        TAC: {result.tac}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-100">
                    {result.model}
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {result.chipset && (
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-emerald-400 border border-slate-800 flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5" />
                    {result.chipset}
                  </span>
                )}
                <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-900 text-slate-300 border border-slate-800">
                  Origine : {result.country}
                </span>
              </div>
            </div>

            {/* Diagnostic Matrix Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
              {/* Blacklist status */}
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-1">Statut GSMA Blacklist</span>
                <div className="flex items-center gap-1.5">
                  {result.clean_status === 'CLEAN' ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-400">CLEAN (Propre)</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      <span className="text-xs font-bold text-rose-400">BLACKLISTÉ</span>
                    </>
                  )}
                </div>
              </div>

              {/* iCloud status */}
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-1">iCloud FMI Status</span>
                <div className="flex items-center gap-1.5">
                  {result.icloud_status?.includes('ON') ? (
                    <>
                      <Lock className="w-4 h-4 text-amber-400" />
                      <span className="text-xs font-bold text-amber-400">{result.icloud_status}</span>
                    </>
                  ) : result.icloud_status === 'OFF' ? (
                    <>
                      <Unlock className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-400">OFF (Désactivé)</span>
                    </>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">N/A (Android)</span>
                  )}
                </div>
              </div>

              {/* SIM Network Lock */}
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-1">Verrou Réseau (SIM)</span>
                <div className="flex items-center gap-1.5">
                  {result.sim_lock === 'LOCKED' ? (
                    <>
                      <Lock className="w-4 h-4 text-rose-400" />
                      <span className="text-xs font-bold text-rose-400">VERROUILLÉ</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-400">DÉVERROUILLÉ</span>
                    </>
                  )}
                </div>
              </div>

              {/* Carrier */}
              <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 block mb-1">Opérateur Réseau</span>
                <span className="text-xs font-bold text-slate-200 truncate block">
                  {result.carrier}
                </span>
              </div>
            </div>

            {/* Additional Security & Diagnostic Matrix Row */}
            {(result.frp_status || result.mdm_payjoy_status || result.os) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4 p-2.5 rounded-xl bg-slate-900/50 border border-slate-800/60 text-xs">
                {result.frp_status && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Sécurité FRP :</span>
                    <span className={`font-semibold ${result.frp_status.includes('ON') ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {result.frp_status}
                    </span>
                  </div>
                )}
                {result.mdm_payjoy_status && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Crédit/MDM :</span>
                    <span className={`font-semibold ${result.mdm_payjoy_status.includes('LOCKED') ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {result.mdm_payjoy_status}
                    </span>
                  </div>
                )}
                {result.os && (
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Système OS :</span>
                    <span className="text-slate-200 font-semibold">{result.os}</span>
                  </div>
                )}
              </div>
            )}

            {/* Advanced Paid API Reports Section (SickW / UnlockBase Direct) */}
            <div className="mt-6 pt-5 border-t border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Audits & Rapports API Avancés (Passerelles Grossistes SickW / UnlockBase)
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Rapports certifiés en direct des serveurs officiels Apple et opérateurs réseaux (Déduction directe du portefeuille).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* GSX Card */}
                <div className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-3.5 rounded-2xl flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-bold text-amber-400">Apple Server Direct</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[10px] font-mono">API Instant</span>
                    </div>
                    <h5 className="text-xs font-bold text-slate-100">Rapport GSX Apple Officiel</h5>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Garantie AppleCare, Date & Magasin d'achat, profil MDM et statut FMI.
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-black text-amber-400 font-mono">
                      {(settings?.advanced_check_gsx_price_xof || 500).toLocaleString('fr-FR')} XOF
                    </span>
                    <button
                      onClick={() => handleAdvancedCheck('gsx')}
                      disabled={!!advancedLoading}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 transition-all"
                    >
                      {advancedLoading === 'gsx' ? (
                        <span className="animate-spin text-xs">🌀</span>
                      ) : (
                        <>
                          <span>Commander</span>
                          <ArrowRight className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* iCloud Deep Check Card */}
                <div className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-3.5 rounded-2xl flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-bold text-sky-400">SickW API Deep</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-300 text-[10px] font-mono">Clean/Lost</span>
                    </div>
                    <h5 className="text-xs font-bold text-slate-100">iCloud Deep Check (Clean/Lost)</h5>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Audit profond statut FMIP, historique vol/perte et éligibilité déblocage.
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-black text-sky-400 font-mono">
                      {(settings?.advanced_check_icloud_price_xof || 300).toLocaleString('fr-FR')} XOF
                    </span>
                    <button
                      onClick={() => handleAdvancedCheck('icloud')}
                      disabled={!!advancedLoading}
                      className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 transition-all"
                    >
                      {advancedLoading === 'icloud' ? (
                        <span className="animate-spin text-xs">🌀</span>
                      ) : (
                        <>
                          <span>Commander</span>
                          <ArrowRight className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Carrier Simlock Card */}
                <div className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 p-3.5 rounded-2xl flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-bold text-emerald-400">UnlockBase API</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-mono">Audit Réseau</span>
                    </div>
                    <h5 className="text-xs font-bold text-slate-100">Opérateur & Simlock Origine</h5>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Détection précise de l'opérateur d'origine (AT&T, T-Mobile...) et éligibilité NCK.
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-400 font-mono">
                      {(settings?.advanced_check_carrier_price_xof || 200).toLocaleString('fr-FR')} XOF
                    </span>
                    <button
                      onClick={() => handleAdvancedCheck('carrier')}
                      disabled={!!advancedLoading}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 transition-all"
                    >
                      {advancedLoading === 'carrier' ? (
                        <span className="animate-spin text-xs">🌀</span>
                      ) : (
                        <>
                          <span>Commander</span>
                          <ArrowRight className="w-3 h-3" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Result for Advanced API Check */}
      {advancedReportModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-sm text-slate-100">{advancedReportModal.title}</h3>
              </div>
              <button
                onClick={() => setAdvancedReportModal(null)}
                className="text-slate-400 hover:text-slate-200 text-xs font-bold px-2 py-1 rounded-lg bg-slate-800"
              >
                ✕ Fermer
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {advancedReportModal.report}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(advancedReportModal.report);
                    setCopiedReport(true);
                    setTimeout(() => setCopiedReport(false), 2000);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition-all"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copiedReport ? 'Rapport Copié !' : 'Copier le Rapport Certifié'}</span>
                </button>

                <button
                  onClick={() => setAdvancedReportModal(null)}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  Terminé
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
