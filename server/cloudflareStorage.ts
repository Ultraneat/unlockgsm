import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import zlib from 'zlib';
import sharp from 'sharp';
import JSZip from 'jszip';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
} from '@aws-sdk/client-s3';

const execFileAsync = promisify(execFile);

export type MediaCategory = 'image' | 'audio' | 'video' | 'pdf' | 'word' | 'text' | 'other';

export interface CloudflareR2ConfigStatus {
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

export interface CompressedMediaResult {
  buffer: Buffer;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  mimeType: string;
  extension: string;
  category: MediaCategory;
  contentEncoding?: 'gzip';
  compressionMethod: string;
}

export interface R2UploadResponse {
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

const ALLOWED_FOLDERS = new Set([
  'academy_tutorials',
  'academy_media',
  'academy_thumbnails',
  'schematics',
  'knowledge_docs',
  'user_avatars',
  'general_media',
]);

function getR2Env() {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucketName = (process.env.R2_BUCKET_NAME || '').trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  const endpoint =
    (process.env.R2_ENDPOINT || '').trim() ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
    endpoint,
    configured: Boolean(accountId && accessKeyId && secretAccessKey && bucketName && endpoint),
  };
}

let cachedS3Client: { key: string; client: S3Client } | null = null;

function getS3Client(): { client: S3Client; env: ReturnType<typeof getR2Env> } {
  const env = getR2Env();
  if (!env.configured) {
    throw new Error(
      'R2_NOT_CONFIGURED: Veuillez configurer R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY et R2_BUCKET_NAME dans les secrets serveur.'
    );
  }
  const cacheKey = `${env.endpoint}|${env.accessKeyId}|${env.secretAccessKey}`;
  if (!cachedS3Client || cachedS3Client.key !== cacheKey) {
    cachedS3Client = {
      key: cacheKey,
      client: new S3Client({
        region: 'auto',
        endpoint: env.endpoint,
        credentials: {
          accessKeyId: env.accessKeyId,
          secretAccessKey: env.secretAccessKey,
        },
      }),
    };
  }
  return { client: cachedS3Client.client, env };
}

export function getCloudflareR2Status(): CloudflareR2ConfigStatus {
  const env = getR2Env();
  const maskedId = env.accountId
    ? `${env.accountId.slice(0, 4)}••••${env.accountId.slice(-4)}`
    : '';

  return {
    configured: env.configured,
    bucketName: env.bucketName || 'non configuré',
    accountIdMasked: maskedId,
    hasPublicUrl: Boolean(env.publicUrl),
    publicUrl: env.publicUrl || '',
    endpoint: env.endpoint || '',
    supportedFormats: [
      'Images/Photos (JPG, PNG, WebP, AVIF, GIF)',
      'Audio (MP3, WAV, M4A, AAC, OGG, FLAC)',
      'Vidéo (MP4, MOV, WebM, MKV, AVI)',
      'Documents PDF (.pdf)',
      'Word & Office (.docx, .doc, .xlsx)',
      'Texte & Données (.txt, .md, .csv, .json)',
    ],
    compressionEngines: {
      images: 'Sharp WebP adaptatif (qualité 82, redimensionnement max 1920px)',
      pdf: 'Ghostscript /ebook (150 DPI + compression flux & polices)',
      audio: 'FFmpeg AAC 128 kbps + faststart',
      video: 'FFmpeg H.264 CRF 24 + AAC + faststart (max 720p)',
      wordAndText: 'JSZip DEFLATE niveau 9 (.docx) & Gzip niveau 9 (.doc/.txt)',
    },
  };
}

export async function testCloudflareR2Connection(): Promise<{
  ok: boolean;
  message: string;
  bucket?: string;
}> {
  const { client, env } = getS3Client();
  await client.send(new HeadBucketCommand({ Bucket: env.bucketName }));
  return {
    ok: true,
    bucket: env.bucketName,
    message: `Connexion Cloudflare R2 vérifiée sur le bucket "${env.bucketName}".`,
  };
}

export function classifyMediaFile(filename: string, mimeType: string): MediaCategory {
  const ext = path.extname(filename || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  if (mime.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.bmp', '.tiff'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('audio/') || ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.opus'].includes(ext)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || ['.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v'].includes(ext)) {
    return 'video';
  }
  if (mime === 'application/pdf' || ext === '.pdf') {
    return 'pdf';
  }
  if (
    ext === '.docx' ||
    ext === '.doc' ||
    ext === '.xlsx' ||
    mime.includes('wordprocessingml') ||
    mime === 'application/msword' ||
    mime.includes('spreadsheetml')
  ) {
    return 'word';
  }
  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    ['.txt', '.md', '.csv', '.json', '.log'].includes(ext)
  ) {
    return 'text';
  }
  return 'other';
}

function makeTempPath(suffix: string): string {
  const cleanSuffix = suffix.replace(/[^a-zA-Z0-9._-]/g, '');
  const tmpRoot = path.resolve(os.tmpdir());
  const filePath = path.resolve(tmpRoot, `ng_r2_${crypto.randomUUID()}${cleanSuffix}`);
  if (!filePath.startsWith(tmpRoot + path.sep)) {
    throw new Error('Chemin temporaire invalide');
  }
  return filePath;
}

async function compressImageBuffer(input: Buffer, ext: string, mimeType: string): Promise<CompressedMediaResult> {
  const originalBytes = input.length;
  // Keep SVG untouched (already vector text; can gzip if useful)
  if (ext === '.svg' || mimeType.includes('svg')) {
    const gz = zlib.gzipSync(input, { level: 9 });
    const useGz = gz.length < input.length;
    return {
      buffer: useGz ? gz : input,
      originalBytes,
      compressedBytes: useGz ? gz.length : originalBytes,
      savingsPercent: useGz ? Math.round(((originalBytes - gz.length) / originalBytes) * 100) : 0,
      mimeType: 'image/svg+xml',
      extension: 'svg',
      category: 'image',
      contentEncoding: useGz ? 'gzip' : undefined,
      compressionMethod: useGz ? 'SVG Gzip niveau 9' : 'SVG vectoriel original',
    };
  }

  try {
    const meta = await sharp(input, { animated: true }).metadata();
    const isAnimated = Boolean(meta.pages && meta.pages > 1);
    const pipeline = sharp(input, { animated: isAnimated })
      .rotate()
      .resize({
        width: 1920,
        height: 1920,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({
        quality: isAnimated ? 78 : 82,
        effort: 6,
        smartSubsample: true,
      });

    const out = await pipeline.toBuffer();
    if (out.length < originalBytes) {
      return {
        buffer: out,
        originalBytes,
        compressedBytes: out.length,
        savingsPercent: Math.max(0, Math.round(((originalBytes - out.length) / originalBytes) * 100)),
        mimeType: 'image/webp',
        extension: 'webp',
        category: 'image',
        compressionMethod: isAnimated ? 'Sharp WebP animé (Q78)' : 'Sharp WebP HD (Q82, max 1920px)',
      };
    }
  } catch (err) {
    console.warn('[Compression Image] Repli original:', (err as Error)?.message);
  }

  return {
    buffer: input,
    originalBytes,
    compressedBytes: originalBytes,
    savingsPercent: 0,
    mimeType: mimeType || 'image/jpeg',
    extension: ext.replace(/^\./, '') || 'jpg',
    category: 'image',
    compressionMethod: 'Original déjà optimal',
  };
}

async function compressPdfBuffer(input: Buffer): Promise<CompressedMediaResult> {
  const originalBytes = input.length;
  const inPath = makeTempPath('.pdf');
  const outPath = makeTempPath('_opt.pdf');

  try {
    await fs.promises.writeFile(inPath, input);
    await execFileAsync(
      '/usr/bin/gs',
      [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.5',
        '-dPDFSETTINGS=/ebook',
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        '-dDetectDuplicateImages=true',
        '-dCompressFonts=true',
        '-dSubsetFonts=true',
        `-sOutputFile=${outPath}`,
        inPath,
      ],
      { timeout: 45000 }
    );

    const out = await fs.promises.readFile(outPath);
    if (out.length > 100 && out.length < originalBytes) {
      return {
        buffer: out,
        originalBytes,
        compressedBytes: out.length,
        savingsPercent: Math.max(0, Math.round(((originalBytes - out.length) / originalBytes) * 100)),
        mimeType: 'application/pdf',
        extension: 'pdf',
        category: 'pdf',
        compressionMethod: 'Ghostscript PDF /ebook (150 DPI haute netteté)',
      };
    }
  } catch (err) {
    console.warn('[Compression PDF] Repli original:', (err as Error)?.message);
  } finally {
    fs.promises.unlink(inPath).catch(() => {});
    fs.promises.unlink(outPath).catch(() => {});
  }

  return {
    buffer: input,
    originalBytes,
    compressedBytes: originalBytes,
    savingsPercent: 0,
    mimeType: 'application/pdf',
    extension: 'pdf',
    category: 'pdf',
    compressionMethod: 'PDF déjà optimisé',
  };
}

async function compressAudioBuffer(input: Buffer, ext: string, mimeType: string): Promise<CompressedMediaResult> {
  const originalBytes = input.length;
  const safeExt = ext && /^\.[a-z0-9]{2,5}$/i.test(ext) ? ext : '.mp3';
  const inPath = makeTempPath(safeExt);
  const outPath = makeTempPath('.m4a');

  try {
    await fs.promises.writeFile(inPath, input);
    await execFileAsync(
      '/usr/bin/ffmpeg',
      [
        '-y',
        '-i',
        inPath,
        '-vn',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        outPath,
      ],
      { timeout: 60000 }
    );

    const out = await fs.promises.readFile(outPath);
    if (out.length > 100 && out.length < originalBytes) {
      return {
        buffer: out,
        originalBytes,
        compressedBytes: out.length,
        savingsPercent: Math.max(0, Math.round(((originalBytes - out.length) / originalBytes) * 100)),
        mimeType: 'audio/mp4',
        extension: 'm4a',
        category: 'audio',
        compressionMethod: 'FFmpeg AAC 128 kbps HD',
      };
    }
  } catch (err) {
    console.warn('[Compression Audio] Repli original:', (err as Error)?.message);
  } finally {
    fs.promises.unlink(inPath).catch(() => {});
    fs.promises.unlink(outPath).catch(() => {});
  }

  return {
    buffer: input,
    originalBytes,
    compressedBytes: originalBytes,
    savingsPercent: 0,
    mimeType: mimeType || 'audio/mpeg',
    extension: safeExt.replace(/^\./, ''),
    category: 'audio',
    compressionMethod: 'Audio original déjà optimal',
  };
}

async function compressVideoBuffer(input: Buffer, ext: string, mimeType: string): Promise<CompressedMediaResult> {
  const originalBytes = input.length;
  const safeExt = ext && /^\.[a-z0-9]{2,5}$/i.test(ext) ? ext : '.mp4';
  const inPath = makeTempPath(safeExt);
  const outPath = makeTempPath('.mp4');

  try {
    await fs.promises.writeFile(inPath, input);
    await execFileAsync(
      '/usr/bin/ffmpeg',
      [
        '-y',
        '-i',
        inPath,
        '-vf',
        "scale='min(1280,iw)':-2",
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '24',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        outPath,
      ],
      { timeout: 120000 }
    );

    const out = await fs.promises.readFile(outPath);
    if (out.length > 500 && out.length < originalBytes) {
      return {
        buffer: out,
        originalBytes,
        compressedBytes: out.length,
        savingsPercent: Math.max(0, Math.round(((originalBytes - out.length) / originalBytes) * 100)),
        mimeType: 'video/mp4',
        extension: 'mp4',
        category: 'video',
        compressionMethod: 'FFmpeg H.264 CRF 24 + AAC (HD 720p max)',
      };
    }
  } catch (err) {
    console.warn('[Compression Vidéo] Repli original:', (err as Error)?.message);
  } finally {
    fs.promises.unlink(inPath).catch(() => {});
    fs.promises.unlink(outPath).catch(() => {});
  }

  return {
    buffer: input,
    originalBytes,
    compressedBytes: originalBytes,
    savingsPercent: 0,
    mimeType: mimeType || 'video/mp4',
    extension: safeExt.replace(/^\./, ''),
    category: 'video',
    compressionMethod: 'Vidéo originale conservée',
  };
}

async function compressWordBuffer(input: Buffer, ext: string, mimeType: string): Promise<CompressedMediaResult> {
  const originalBytes = input.length;
  const cleanExt = ext.toLowerCase();

  // .docx / .xlsx are ZIP containers -> lossless max DEFLATE level 9 re-pack
  if (cleanExt === '.docx' || cleanExt === '.xlsx') {
    try {
      const zip = await JSZip.loadAsync(input);
      const out = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 },
      });
      if (out.length > 100 && out.length < originalBytes) {
        return {
          buffer: out,
          originalBytes,
          compressedBytes: out.length,
          savingsPercent: Math.max(0, Math.round(((originalBytes - out.length) / originalBytes) * 100)),
          mimeType:
            mimeType ||
            (cleanExt === '.docx'
              ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
              : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
          extension: cleanExt.replace(/^\./, ''),
          category: 'word',
          compressionMethod: 'Recompression sans perte DEFLATE niveau 9',
        };
      }
    } catch (err) {
      console.warn('[Compression Word] Repli original:', (err as Error)?.message);
    }
  } else {
    // Legacy .doc -> gzip niveau 9 with transparent Content-Encoding
    const gz = zlib.gzipSync(input, { level: 9 });
    if (gz.length < originalBytes) {
      return {
        buffer: gz,
        originalBytes,
        compressedBytes: gz.length,
        savingsPercent: Math.max(0, Math.round(((originalBytes - gz.length) / originalBytes) * 100)),
        mimeType: mimeType || 'application/msword',
        extension: cleanExt.replace(/^\./, '') || 'doc',
        category: 'word',
        contentEncoding: 'gzip',
        compressionMethod: 'Gzip niveau 9 sans perte',
      };
    }
  }

  return {
    buffer: input,
    originalBytes,
    compressedBytes: originalBytes,
    savingsPercent: 0,
    mimeType: mimeType || 'application/octet-stream',
    extension: cleanExt.replace(/^\./, '') || 'docx',
    category: 'word',
    compressionMethod: 'Document Word déjà optimal',
  };
}

function compressTextBuffer(input: Buffer, ext: string, mimeType: string): CompressedMediaResult {
  const originalBytes = input.length;
  const cleanExt = ext.replace(/^\./, '') || 'txt';
  const gz = zlib.gzipSync(input, { level: 9 });

  if (gz.length < originalBytes) {
    return {
      buffer: gz,
      originalBytes,
      compressedBytes: gz.length,
      savingsPercent: Math.max(0, Math.round(((originalBytes - gz.length) / originalBytes) * 100)),
      mimeType: mimeType || 'text/plain; charset=utf-8',
      extension: cleanExt,
      category: 'text',
      contentEncoding: 'gzip',
      compressionMethod: 'Texte Gzip niveau 9 sans perte',
    };
  }

  return {
    buffer: input,
    originalBytes,
    compressedBytes: originalBytes,
    savingsPercent: 0,
    mimeType: mimeType || 'text/plain; charset=utf-8',
    extension: cleanExt,
    category: 'text',
    compressionMethod: 'Texte brut (petite taille)',
  };
}

export async function compressMediaForCloudflare(
  input: Buffer,
  originalFilename: string,
  mimeType: string
): Promise<CompressedMediaResult> {
  const ext = path.extname(originalFilename || '').toLowerCase();
  const category = classifyMediaFile(originalFilename, mimeType);

  switch (category) {
    case 'image':
      return compressImageBuffer(input, ext, mimeType);
    case 'pdf':
      return compressPdfBuffer(input);
    case 'audio':
      return compressAudioBuffer(input, ext, mimeType);
    case 'video':
      return compressVideoBuffer(input, ext, mimeType);
    case 'word':
      return compressWordBuffer(input, ext, mimeType);
    case 'text':
      return compressTextBuffer(input, ext, mimeType);
    default: {
      const gz = zlib.gzipSync(input, { level: 9 });
      const useGz = gz.length < input.length;
      return {
        buffer: useGz ? gz : input,
        originalBytes: input.length,
        compressedBytes: useGz ? gz.length : input.length,
        savingsPercent: useGz ? Math.round(((input.length - gz.length) / input.length) * 100) : 0,
        mimeType: mimeType || 'application/octet-stream',
        extension: ext.replace(/^\./, '') || 'bin',
        category: 'other',
        contentEncoding: useGz ? 'gzip' : undefined,
        compressionMethod: useGz ? 'Gzip niveau 9' : 'Original conservé',
      };
    }
  }
}

export async function uploadCompressedMediaToR2(params: {
  buffer: Buffer;
  originalFilename: string;
  mimeType: string;
  folder?: string;
}): Promise<R2UploadResponse> {
  const { client, env } = getS3Client();
  const folder = ALLOWED_FOLDERS.has(params.folder || '') ? (params.folder as string) : 'general_media';

  const compressed = await compressMediaForCloudflare(
    params.buffer,
    params.originalFilename,
    params.mimeType
  );

  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const rawBase = path.basename(params.originalFilename, path.extname(params.originalFilename));
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 48) || 'media';

  const objectKey = `${folder}/${year}/${month}/${crypto.randomUUID()}_${safeBase}.${compressed.extension}`;

  await client.send(
    new PutObjectCommand({
      Bucket: env.bucketName,
      Key: objectKey,
      Body: compressed.buffer,
      ContentType: compressed.mimeType,
      ContentLength: compressed.compressedBytes,
      ...(compressed.contentEncoding ? { ContentEncoding: compressed.contentEncoding } : {}),
      CacheControl: 'public, max-age=31536000, immutable',
      Metadata: {
        'original-name': safeBase,
        'original-bytes': String(compressed.originalBytes),
        'compressed-bytes': String(compressed.compressedBytes),
        category: compressed.category,
      },
    })
  );

  const publicUrl = env.publicUrl
    ? `${env.publicUrl}/${objectKey}`
    : `/api/media/r2/${encodeURIComponent(objectKey)}`;

  return {
    url: publicUrl,
    key: objectKey,
    bucket: env.bucketName,
    originalBytes: compressed.originalBytes,
    compressedBytes: compressed.compressedBytes,
    savingsPercent: compressed.savingsPercent,
    mimeType: compressed.mimeType,
    category: compressed.category,
    compressionMethod: compressed.compressionMethod,
    storedOnCloudflareR2: true,
  };
}

export async function streamR2Object(objectKey: string): Promise<{
  body: any;
  contentType?: string;
  contentEncoding?: string;
  contentLength?: number;
  cacheControl?: string;
}> {
  const { client, env } = getS3Client();
  const cleanKey = objectKey.replace(/^\/+/, '');
  if (!cleanKey || cleanKey.includes('..')) {
    throw new Error('Clé objet R2 invalide');
  }
  const res = await client.send(
    new GetObjectCommand({
      Bucket: env.bucketName,
      Key: cleanKey,
    })
  );
  return {
    body: res.Body,
    contentType: res.ContentType,
    contentEncoding: res.ContentEncoding,
    contentLength: res.ContentLength,
    cacheControl: res.CacheControl,
  };
}

export async function deleteR2Object(objectKey: string): Promise<void> {
  if (!objectKey || objectKey.startsWith('local_') || objectKey.includes('..')) return;
  const env = getR2Env();
  if (!env.configured) return;
  const { client } = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: env.bucketName,
      Key: objectKey.replace(/^\/+/, ''),
    })
  );
}

/**
 * Clean readable UTF-8 text extraction for RAG indexing (PDF, DOCX, TXT/MD/CSV)
 * so Supabase knowledge_articles only receives lightweight clean text — never binary or base64!
 */
export async function extractReadableTextFromDocument(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const ext = path.extname(filename || '').toLowerCase();
  const mime = (mimeType || '').toLowerCase();

  // 1. Plain text / CSV / MD / JSON
  if (
    mime.startsWith('text/') ||
    ['.txt', '.md', '.csv', '.json', '.log'].includes(ext)
  ) {
    return buffer.toString('utf8').replace(/\s+/g, ' ').trim();
  }

  // 2. DOCX XML clean extraction via JSZip
  if (ext === '.docx' || mime.includes('wordprocessingml')) {
    try {
      const zip = await JSZip.loadAsync(buffer);
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (docXml) {
        const clean = docXml
          .replace(/<w:p[^>]*>/g, '\n')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/\s+/g, ' ')
          .trim();
        if (clean.length >= 10) return clean;
      }
    } catch (err) {
      console.warn('[DOCX Text Extract]', (err as Error)?.message);
    }
  }

  // 3. PDF clean text extraction via Ghostscript txtwrite
  if (ext === '.pdf' || mime === 'application/pdf') {
    const inPath = makeTempPath('.pdf');
    try {
      await fs.promises.writeFile(inPath, buffer);
      const { stdout } = await execFileAsync(
        '/usr/bin/gs',
        [
          '-sDEVICE=txtwrite',
          '-dQUIET',
          '-dNOPAUSE',
          '-dBATCH',
          '-sOutputFile=-',
          inPath,
        ],
        { timeout: 30000, maxBuffer: 10 * 1024 * 1024 }
      );
      const clean = (stdout || '')
        .replace(/^\*{4}.*$/gm, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (clean.length >= 10) return clean;
    } catch (err) {
      console.warn('[PDF Text Extract]', (err as Error)?.message);
    } finally {
      fs.promises.unlink(inPath).catch(() => {});
    }
  }

  // 4. Fallback UTF-8 printable filter (for .doc legacy binary, etc.)
  return buffer
    .toString('utf8')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
