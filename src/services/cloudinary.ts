// Cloudinary Media Storage & CDN Integration Service

export interface CloudinaryUploadResult {
  url: string;
  public_id: string;
  bytes: number;
  format: string;
  resource_type: string;
  secure_url: string;
  isCloudinaryDirect?: boolean;
}

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  isConfigured: boolean;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = 
    localStorage.getItem('CLOUDINARY_CLOUD_NAME')?.trim() || 
    (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || 
    '';
  const uploadPreset = 
    localStorage.getItem('CLOUDINARY_UPLOAD_PRESET')?.trim() || 
    (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || 
    '';

  return {
    cloudName,
    uploadPreset,
    isConfigured: Boolean(cloudName && uploadPreset),
  };
}

export function saveCloudinaryConfig(cloudName: string, uploadPreset: string): void {
  localStorage.setItem('CLOUDINARY_CLOUD_NAME', cloudName.trim());
  localStorage.setItem('CLOUDINARY_UPLOAD_PRESET', uploadPreset.trim());
}

/**
 * Uploads a file (PDF or Image) to Cloudinary.
 * If Cloudinary is configured, uploads directly to Cloudinary API.
 * If not configured or if network error occurs, falls back cleanly to a local high-res Data URL.
 */
export async function uploadFileToCloudinary(
  file: File,
  folder = 'academy_tutorials'
): Promise<CloudinaryUploadResult> {
  const config = getCloudinaryConfig();

  if (config.isConfigured) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', config.uploadPreset);
      formData.append('folder', folder);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${config.cloudName}/auto/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (response.ok) {
        const data = await response.json();
        return {
          url: data.url || data.secure_url,
          secure_url: data.secure_url,
          public_id: data.public_id,
          bytes: data.bytes || file.size,
          format: data.format || file.name.split('.').pop() || 'pdf',
          resource_type: data.resource_type || 'raw',
          isCloudinaryDirect: true,
        };
      } else {
        const errData = await response.json().catch(() => ({}));
        console.warn('Cloudinary upload error response:', errData);
      }
    } catch (err) {
      console.warn('Cloudinary API upload attempt failed, switching to local buffer:', err);
    }
  }

  // Fallback: Store locally as Data URL so the admin and users can view immediately without blocking
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const resultUrl = reader.result as string;
      const cleanPublicId = `local_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9]/g, '_')}`;
      resolve({
        url: resultUrl,
        secure_url: resultUrl,
        public_id: cleanPublicId,
        bytes: file.size,
        format: file.name.split('.').pop() || 'pdf',
        resource_type: 'raw',
        isCloudinaryDirect: false,
      });
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

/**
 * Returns a secure document viewing URL
 */
export function getSecureCloudinaryViewerUrl(
  publicIdOrUrl: string,
  _userWatermarkText?: string
): string {
  if (!publicIdOrUrl) return '';

  // If it's already a Data URI or external URL, return as-is
  if (
    publicIdOrUrl.startsWith('data:') ||
    publicIdOrUrl.startsWith('blob:') ||
    !publicIdOrUrl.includes('cloudinary.com')
  ) {
    return publicIdOrUrl;
  }

  return publicIdOrUrl;
}
