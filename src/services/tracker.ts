import { ProactiveGuidance, TrackingEventType } from '../types';

const SESSION_STORAGE_KEY = 'nextgen_visitor_session_id';

const PAGE_LABELS: Record<string, string> = {
  home: 'Accueil & Catalogue',
  client_home: 'Mon Espace Client',
  client_imei: 'Diagnostiqueur IMEI',
  client_services: 'Catalogue Services & Déblocage',
  client_orders: 'Mes Commandes & Codes',
  client_wallet: 'Portefeuille & Recharges',
  client_schematics: 'Schémathèque EDL & Pilotes',
  client_support: 'Conseiller Technique 24/7',
  tech_overview: 'Atelier PRO — Vue d’ensemble',
  tech_imei: 'Atelier PRO — Diagnostiqueur TAC/IMEI',
  tech_services: 'Atelier PRO — Services (-15%)',
  tech_software_licenses: 'Atelier PRO — Licences & Coffre-Fort',
  tech_orders: 'Atelier PRO — Commandes & Clés NCK',
  tech_wallet: 'Atelier PRO — Portefeuille & Factures',
  tech_downloads: 'Atelier PRO — Schémas EDL & Drivers',
  tech_assistant: 'Atelier PRO — Conseiller 24/7',
  software_licenses: 'Boutique Licences & Décodeur CID',
  client_software_licenses: 'Boutique Licences & Décodeur CID',
  rentals: 'Location Express de Licences (10m–7j)',
  client_rentals: 'Espace Client — Location de Licences',
  tech_rentals: 'Atelier PRO — Location de Licences',
  manager_rentals: 'Staff — Location de Licences',
  academy: 'TIC Unlock Academy (Cours PDF)',
  tutorials: 'Guide & Tutoriels Pas à Pas',
  profile: 'Profil & Coordonnées',
};

export function getReadablePageLabel(tab: string): string {
  return PAGE_LABELS[tab] || tab;
}

export function getVisitorSessionId(): string {
  try {
    let existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!existing || existing.length < 6) {
      existing = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(SESSION_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return `vis_mem_${Date.now().toString(36)}`;
  }
}

export function resetVisitorSessionOnLogout(): string {
  try {
    const fresh = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(SESSION_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return `vis_mem_${Date.now().toString(36)}`;
  }
}

function buildTrackingHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const isLoggedOut = localStorage.getItem('nextgen_logged_out') === 'true';
    const userId = localStorage.getItem('nextgen_user_id');
    if (userId && !isLoggedOut) {
      headers['x-user-id'] = userId;
    }
  } catch {
    // ignore storage errors
  }
  return headers;
}

export async function trackUserEvent(
  eventType: TrackingEventType,
  details?: {
    page?: string;
    pageLabel?: string;
    actionLabel?: string;
    metadata?: Record<string, any>;
  }
): Promise<ProactiveGuidance | null> {
  try {
    const sessionId = getVisitorSessionId();
    const res = await fetch('/api/tracking/event', {
      method: 'POST',
      headers: buildTrackingHeaders(),
      body: JSON.stringify({
        sessionId,
        eventType,
        page: details?.page || 'home',
        pageLabel: details?.pageLabel || getReadablePageLabel(details?.page || 'home'),
        actionLabel: details?.actionLabel || eventType,
        metadata: details?.metadata || {},
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.guidance || null;
  } catch {
    return null;
  }
}
