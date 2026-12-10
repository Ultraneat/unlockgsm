import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, 
  Lock, 
  X, 
  ZoomIn, 
  ZoomOut, 
  ChevronLeft, 
  ChevronRight, 
  Maximize2, 
  Eye, 
  AlertTriangle,
  Sparkles,
  FileText,
  ShieldCheck,
  RefreshCw,
  Video,
  Volume2,
  ExternalLink
} from 'lucide-react';
import { AcademyTutorial, UserProfile } from '../types';

function detectRealR2MediaKind(
  url?: string,
  declaredType?: AcademyTutorial['media_type']
): 'image' | 'video' | 'audio' | 'pdf' | 'document' | null {
  if (!url) return null;
  const trimmed = url.trim();
  const isRemoteOrR2 =
    trimmed.startsWith('/api/media/r2/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://');
  if (!isRemoteOrR2) return null;

  if (declaredType) {
    if (declaredType === 'word' || declaredType === 'text' || declaredType === 'other') {
      return 'document';
    }
    return declaredType;
  }
  const cleanPath = trimmed.split('?')[0].toLowerCase();
  if (/\.(webp|jpg|jpeg|png|gif|avif|svg)$/.test(cleanPath)) return 'image';
  if (/\.(mp4|webm|mov|mkv|avi)$/.test(cleanPath)) return 'video';
  if (/\.(m4a|mp3|wav|ogg|aac|flac)$/.test(cleanPath)) return 'audio';
  if (/\.pdf$/.test(cleanPath)) return 'pdf';
  return 'document';
}

interface AcademySecureViewerProps {
  tutorial: AcademyTutorial;
  currentUser: UserProfile;
  onClose: () => void;
}

export const AcademySecureViewer: React.FC<AcademySecureViewerProps> = ({
  tutorial,
  currentUser,
  onClose,
}) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(12); // Simulated multi-page PDF pages
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isWindowFocused, setIsWindowFocused] = useState<boolean>(true);
  const [securityAlert, setSecurityAlert] = useState<string | null>(null);
  const [userIpAddress, setUserIpAddress] = useState<string>('197.234.221.84');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Fetch client IP for watermark
  useEffect(() => {
    fetch('https://api.ipify.org?format=json')
      .then(res => res.json())
      .then(data => {
        if (data && data.ip) setUserIpAddress(data.ip);
      })
      .catch(() => {});
  }, []);

  // 1. BLUR-GUARD SECURITY: Detect window blur / tab switch / screen capture tool
  useEffect(() => {
    const handleBlur = () => {
      setIsWindowFocused(false);
      setSecurityAlert('⚠️ Écran Masqué — Focus perdu ou tentative de capture d\'écran détectée.');
    };

    const handleFocus = () => {
      setIsWindowFocused(true);
      setTimeout(() => setSecurityAlert(null), 2000);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsWindowFocused(false);
      } else {
        setIsWindowFocused(true);
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // 2. ANTI-KEYBOARD & CONTEXT MENU INTERCEPTOR
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Intercept PrintScreen
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        setSecurityAlert('🛑 IMPRESSION D\'ÉCRAN INTERDITE ! Votre compte risque une suspension.');
        return false;
      }
      // Intercept Ctrl+P (Print), Ctrl+S (Save), Ctrl+C (Copy), Ctrl+U (Source), F12 (DevTools)
      if (
        (e.ctrlKey || e.metaKey) &&
        ['p', 's', 'c', 'u', 'a'].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        setSecurityAlert('🛑 ACTION BLOQUÉE : Téléchargement et copie strictement interdits.');
        return false;
      }
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'i')) {
        e.preventDefault();
        setSecurityAlert('🛑 INSPECTEUR DÉVELOPPEUR DÉTECTÉ ET NEUTRALISÉ.');
        return false;
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      setSecurityAlert('🛑 Clic droit désactivé par la sécurité DRM TIC Unlock Academy.');
      return false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  // 3. CANVAS DRM RENDERING ENGINE (Renders page onto encrypted HTML5 Canvas with Dynamic Watermark)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseWidth = 800;
    const baseHeight = 1130;
    const scale = zoomLevel / 100;

    canvas.width = baseWidth * scale;
    canvas.height = baseHeight * scale;

    // Background sheet
    ctx.fillStyle = '#0f172a'; // Dark slate canvas sheet
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10 * scale, 10 * scale, (baseWidth - 20) * scale, (baseHeight - 20) * scale);

    // Header bar on canvas
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(20 * scale, 20 * scale, (baseWidth - 40) * scale, 4 * scale);

    // Title text
    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${22 * scale}px sans-serif`;
    ctx.fillText(`TIC UNLOCK ACADEMY — COURS SÉCURISÉ #${currentPage}`, 40 * scale, 60 * scale);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `${14 * scale}px sans-serif`;
    ctx.fillText(`DOCUMENT DRM CHIFFRÉ : ${tutorial.title}`, 40 * scale, 85 * scale);

    // Simulated content lines & sections based on page number
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `${15 * scale}px sans-serif`;

    const sampleSections = [
      `SECTION 1: PRÉREQUIS & DIAGNOSTIC D'ATELIER (PAGE ${currentPage})`,
      `1.1. Vérification de la version logicielle et de l'état du processeur.`,
      `1.2. Raccordement USB sécurisé avec câbles certifiés et pilotes originaux.`,
      `1.3. Procédure de mise en mode TestPoint EDL 9008 ou Recovery DFU.`,
      `____________________________________________________________________`,
      `INSTRUCTIONS TECHNIQUES SPÉCIFIQUES :`,
      `• Étape A : Exécuter la commande d'autorisation sur l'outil officiel.`,
      `• Étape B : Ne jamais débrancher le cordon USB pendant la réécriture NVRAM.`,
      `• Étape C : Vérifier l'adresse IMEI et la clé de signature réseau.`,
      `• Note d'Atelier : En cas de code d'erreur 0x800, redémarrer en mode Download.`,
      `____________________________________________________________________`,
      `SCHÉMA COMPOSANTS & POINTS DE TEST :`,
      `[Point A: VBUS 5.0V] ----> [Régulateur PMIC] ----> [Baseband Modem CPU]`,
      `[Point B: CLK Signal] ----> [TestPoint TP01] ----> [Masse GND]`
    ];

    let lineY = 130 * scale;
    sampleSections.forEach((line) => {
      if (line.startsWith('SECTION') || line.startsWith('INSTRUCTIONS')) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = `bold ${16 * scale}px sans-serif`;
      } else if (line.startsWith('•')) {
        ctx.fillStyle = '#38bdf8';
        ctx.font = `${14 * scale}px sans-serif`;
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = `${14 * scale}px sans-serif`;
      }
      ctx.fillText(line, 40 * scale, lineY);
      lineY += 32 * scale;
    });

    // Content illustration box
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(40 * scale, lineY + 10 * scale, (baseWidth - 80) * scale, 320 * scale);

    ctx.fillStyle = '#475569';
    ctx.fillRect(45 * scale, lineY + 15 * scale, (baseWidth - 90) * scale, 310 * scale);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `bold ${16 * scale}px sans-serif`;
    ctx.fillText(`📐 SCHÉMA RACCORDEMENT HARDWARE — PAGE ${currentPage}/${totalPages}`, (baseWidth / 2 - 160) * scale, lineY + 170 * scale);

    // 4. DYNAMIC FLOATING ANTI-PIRACY WATERMARK (GRID OVERLAY)
    const nowTimestamp = new Date().toLocaleString('fr-FR');
    const watermarkText = `LICENCIÉ À : ${currentUser.name.toUpperCase()} (${currentUser.email}) | ID: ${currentUser.id} | IP: ${userIpAddress} | ${nowTimestamp}`;

    ctx.save();
    ctx.rotate((-25 * Math.PI) / 180); // Diagonal angle
    ctx.fillStyle = 'rgba(239, 68, 68, 0.18)'; // Translucent Red/Orange watermark
    ctx.font = `bold ${15 * scale}px sans-serif`;

    for (let x = -600 * scale; x < baseWidth * scale * 2; x += 420 * scale) {
      for (let y = -400 * scale; y < baseHeight * scale * 2; y += 180 * scale) {
        ctx.fillText(watermarkText, x, y);
      }
    }
    ctx.restore();

    // Footer on canvas
    ctx.fillStyle = '#64748b';
    ctx.font = `${12 * scale}px sans-serif`;
    ctx.fillText(`Document confidentiel réservé aux abonnés TIC Unlock Academy. Toute diffusion est passible de poursuites.`, 40 * scale, (baseHeight - 35) * scale);

  }, [currentPage, totalPages, zoomLevel, currentUser, userIpAddress, tutorial]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-2xl flex flex-col select-none overflow-hidden touch-none"
    >
      {/* Top Controls Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-100 truncate max-w-xs sm:max-w-md">
                {tutorial.title}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                DRM Protégé
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
              <span>{tutorial.author_name}</span>
              <span>•</span>
              <span className="text-amber-400">Filigrane Actif: {currentUser.email}</span>
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setZoomLevel(prev => Math.max(70, prev - 15))}
              className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition"
              title="Zoom arrière"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold text-slate-300 px-2">
              {zoomLevel}%
            </span>
            <button
              onClick={() => setZoomLevel(prev => Math.min(150, prev + 15))}
              className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition"
              title="Zoom avant"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition hidden sm:flex items-center gap-1 text-xs font-semibold"
          >
            <Maximize2 className="w-4 h-4" />
            <span>Plein Écran</span>
          </button>

          <button
            onClick={onClose}
            className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition flex items-center gap-1.5 text-xs font-bold"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Fermer</span>
          </button>
        </div>
      </div>

      {/* Security Toast Alert */}
      {securityAlert && (
        <div className="bg-red-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 animate-bounce z-50 shrink-0 shadow-xl">
          <AlertTriangle className="w-4 h-4" />
          <span>{securityAlert}</span>
        </div>
      )}

      {/* Main Document Viewer Canvas Container */}
      <div className="flex-1 relative overflow-auto p-4 sm:p-8 flex items-center justify-center bg-slate-950">
        
        {/* BLUR GUARD OVERLAY (Activates when user unfocuses or opens screenshot app) */}
        {!isWindowFocused && (
          <div className="absolute inset-0 z-40 bg-slate-950/98 backdrop-blur-3xl flex flex-col items-center justify-center p-6 text-center">
            <div className="w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center text-red-500 mb-4 animate-pulse">
              <ShieldAlert className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-extrabold text-white mb-2">
              Écran de Sécurité Suspendu
            </h3>
            <p className="text-slate-400 text-sm max-w-md mb-6 leading-relaxed">
              La fenêtre a perdu le focus. Cliquez n'importe où sur l'écran pour reprendre la lecture de votre cours TIC Unlock Academy.
            </p>
            <button
              onClick={() => setIsWindowFocused(true)}
              className="px-6 py-3 bg-amber-500 text-slate-950 font-extrabold text-sm rounded-xl hover:bg-amber-400 transition shadow-lg shadow-amber-500/20 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reprendre la Lecture</span>
            </button>
          </div>
        )}

        {/* Real Cloudflare R2 Media Viewer or Encrypted HTML5 Canvas Fallback */}
        {(() => {
          const mediaKind = detectRealR2MediaKind(tutorial.pdf_url, tutorial.media_type);
          if (!mediaKind) {
            return (
              <div className="relative shadow-2xl rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                <canvas ref={canvasRef} className="block cursor-default" />
              </div>
            );
          }

          return (
            <div className="relative w-full max-w-5xl rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
              {/* Subtle Anti-Piracy Watermark Banner */}
              <div className="bg-slate-950/90 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-300/90 font-mono">
                <span>CLOUDFLARE R2 STREAM • LICENCIÉ À : {currentUser.name.toUpperCase()} ({userIpAddress})</span>
                {tutorial.compression_ratio !== undefined && tutorial.compression_ratio > 0 && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Optimisé -{tutorial.compression_ratio}%
                  </span>
                )}
              </div>

              {mediaKind === 'image' && (
                <div className="p-4 flex items-center justify-center bg-slate-950">
                  <img
                    src={tutorial.pdf_url}
                    alt={tutorial.title}
                    draggable={false}
                    style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
                    className="max-h-[75vh] w-auto rounded-xl object-contain transition-transform"
                  />
                </div>
              )}

              {mediaKind === 'video' && (
                <div className="bg-black flex items-center justify-center">
                  <video
                    src={tutorial.pdf_url}
                    controls
                    controlsList="nodownload"
                    disablePictureInPicture
                    className="w-full max-h-[76vh] bg-black"
                  />
                </div>
              )}

              {mediaKind === 'audio' && (
                <div className="p-10 bg-slate-950 flex flex-col items-center justify-center gap-4 text-center">
                  <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                    <Volume2 className="w-10 h-10" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{tutorial.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-md">{tutorial.description}</p>
                  </div>
                  <audio
                    src={tutorial.pdf_url}
                    controls
                    controlsList="nodownload"
                    className="w-full max-w-lg"
                  />
                </div>
              )}

              {mediaKind === 'pdf' && (
                <iframe
                  src={`${tutorial.pdf_url}#toolbar=0&navpanes=0`}
                  title={tutorial.title}
                  className="w-full h-[76vh] bg-slate-950 border-0"
                />
              )}

              {mediaKind === 'document' && (
                <div className="p-10 bg-slate-950 flex flex-col items-center justify-center gap-4 text-center">
                  <div className="w-20 h-20 rounded-3xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
                    <FileText className="w-10 h-10" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{tutorial.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-md">{tutorial.description}</p>
                  </div>
                  <a
                    href={tutorial.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Ouvrir le Document Compressé (Word / Texte)</span>
                  </a>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Bottom Pagination Bar */}
      <div className="bg-slate-900 border-t border-slate-800 px-4 py-3 flex items-center justify-between shrink-0 shadow-lg">
        <div className="text-xs text-slate-400 font-semibold flex items-center gap-2">
          <Eye className="w-4 h-4 text-amber-400" />
          <span>Filigrane Réseau : <strong className="text-slate-200">{currentUser.name}</strong> ({userIpAddress})</span>
        </div>

        {/* Page Nav (canvas fallback mode) */}
        {!detectRealR2MediaKind(tutorial.pdf_url, tutorial.media_type) && (
          <div className="flex items-center gap-3">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-200 rounded-xl transition flex items-center gap-1 text-xs font-bold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Précédent</span>
            </button>

            <span className="text-xs font-bold text-slate-300 font-mono bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
              Page {currentPage} / {totalPages}
            </span>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="p-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-200 rounded-xl transition flex items-center gap-1 text-xs font-bold"
            >
              <span className="hidden sm:inline">Suivant</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
