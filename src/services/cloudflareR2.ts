// Cloudflare R2 Storage & Client-Side Pre-Compression Service

export type MediaCategory = 'image' | 'audio' | 'video' | 'pdf' | 'word' | 'text' | 'other';

export interface CloudflareR2Status {
  configured: boolean;
  bucketName: string;
  accountIdMasked: string;
  hasPublicUrl: boolean;
  publicUrl: string;
  endpoint: string;
  supportedFormats: string[];
  compressionEngines: {
    images: string;
    pdf: string;
    audio: string;
    video: string;
    wordAndText: string;
  };
}

export interface R2UploadResult {
  url: string;
  key: string;
  bucket: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  mimeType: string;
  category: MediaCategory;
  compressionMethod: string;
  storedOnCloudflareR2: boolean;
}

function getAuthHeadersOnly(): Record<string, string> {
  const isLoggedOut = localStorage.getItem('nextgen_logged_out') === 'true';
  const storedUserId = localStorage.getItem('nextgen_user_id');
  const headers: Record<string, string> = {};
  if (!isLoggedOut && storedUserId) {
    headers['x-user-id'] = storedUserId;
  }
  return headers;
}

/**
 * Pre-compresses large raster photos client-side via Canvas WebP before sending over the wire,
 * preserving visual quality while dramatically reducing upload time & bandwidth.
 * Server-side Sharp / Ghostscript / FFmpeg / JSZip also runs adaptive max compression.
 */
async function preCompressImageClientSide(file: File): Promise<File> {
  const compressibleTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/bmp'];
  if (!compressibleTypes.includes(file.type.toLowerCase()) || file.size < 80 * 1024) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1920;
    let width = bitmap.width;
    let height = bitmap.height;

    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.84)
    );

    if (blob && blob.size < file.size) {
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
    }
  } catch {
    // Fallback cleanly to server-side Sharp compression
  }
  return file;
}

export async function getCloudflareR2Status(): Promise<CloudflareR2Status> {
  const res = await fetch('/api/storage/status', {
    headers: getAuthHeadersOnly(),
  });
  if (!res.ok) {
    throw new Error('Impossible de vérifier le statut Cloudflare R2');
  }
  return res.json();
}

export async function testCloudflareR2Connection(): Promise<{
  ok: boolean;
  message: string;
  bucket?: string;
}> {
  const res = await fetch('/api/admin/storage/test', {
    method: 'POST',
    headers: getAuthHeadersOnly(),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Échec du test Cloudflare R2');
  }
  return data;
}

/**
 * Compresses & uploads ANY supported file (Images, Photos, Audio, Video, PDF, Word, TXT)
 * directly to Cloudflare R2 through the authenticated server compression pipeline.
 * Never converts media to Base64 in Supabase.
 */
export async function uploadMediaToCloudflareR2(
  file: File,
  folder:
    | 'academy_tutorials'
    | 'academy_media'
    | 'academy_thumbnails'
    | 'schematics'
    | 'knowledge_docs'
    | 'user_avatars'
    | 'general_media' = 'general_media'
): Promise<R2UploadResult> {
  const preparedFile = file.type.startsWith('image/')
    ? await preCompressImageClientSide(file)
    : file;

  const formData = new FormData();
  formData.append('file', preparedFile);
  formData.append('originalBytes', String(file.size));
  formData.append('folder', folder);

  const res = await fetch('/api/media/upload', {
    method: 'POST',
    headers: getAuthHeadersOnly(),
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data.error ||
        'Échec de la compression et du téléversement vers Cloudflare R2.'
    );
  }
  return data as R2UploadResult;
}

export function formatMediaBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 o';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export const ACCEPTED_MEDIA_EXTENSIONS =
  '.pdf,.doc,.docx,.xlsx,.txt,.md,.csv,.json,image/*,audio/*,video/*';
