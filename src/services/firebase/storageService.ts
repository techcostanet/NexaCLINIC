import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { app, firebaseConfig } from './config';
import { USE_MOCK } from './mockDb';

// Evita aguardar timeout repetido caso o bucket Storage ainda não esteja provisionado no projeto
let storageKnownUnavailable = false;

const MAX_FIRESTORE_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const CHUNK_RAW_BYTES = 380 * 1024; // ~507 KB em Base64 (< 1 MB limite do Firestore)

function resolveExtension(fileOrBlob: File | Blob, kind: 'photo' | 'video'): string {
  const mime = String(fileOrBlob?.type || '').toLowerCase();
  if (kind === 'video') {
    if (mime.includes('mp4')) return 'mp4';
    if (mime.includes('quicktime') || mime.includes('mov')) return 'mov';
    if (mime.includes('webm')) return 'webm';
    if (mime.includes('x-matroska') || mime.includes('mkv')) return 'mkv';
    if (mime.includes('3gpp')) return '3gp';
  } else {
    if (mime.includes('png')) return 'png';
    if (mime.includes('webp')) return 'webp';
    if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  }
  const rawName = fileOrBlob instanceof File ? fileOrBlob.name : '';
  if (rawName.includes('.')) {
    const ext = rawName.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '');
    if (ext) return ext.toLowerCase();
  }
  return kind === 'video' ? 'mp4' : 'jpg';
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, i + step);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Fallback resiliente em nuvem (Firestore em blocos + endpoint Cloud Function Range/HTTPS)
 * quando o Firebase Storage padrão do projeto não estiver provisionado ou acessível no dispositivo.
 */
async function uploadVideoToFirestoreChunks(
  fileOrBlob: File | Blob,
  inspectionType: string,
  ext: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  const totalBytes = fileOrBlob.size || 0;
  if (totalBytes <= 0) {
    throw new Error('O arquivo de vídeo está vazio.');
  }
  if (totalBytes > MAX_FIRESTORE_VIDEO_BYTES) {
    throw new Error(`Vídeo muito grande (${(totalBytes / (1024 * 1024)).toFixed(1)} MB). Limite máximo: 25 MB.`);
  }

  const { getFirestore, doc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const videoId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const cleanType = (inspectionType || 'geral').replace(/[^a-zA-Z0-9_-]/g, '_');
  const contentType = fileOrBlob.type || (ext === 'webm' ? 'video/webm' : 'video/mp4');
  const fileName = `sesmt_${cleanType}_${videoId}.${ext}`;

  const buffer = await fileOrBlob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const totalChunks = Math.max(1, Math.ceil(bytes.length / CHUNK_RAW_BYTES));

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_RAW_BYTES;
    const end = Math.min(start + CHUNK_RAW_BYTES, bytes.length);
    const b64Chunk = uint8ToBase64(bytes.subarray(start, end));
    await setDoc(doc(db, 'sesmt_evidence_videos', videoId, 'chunks', String(i).padStart(4, '0')), {
      index: i,
      data: b64Chunk
    });
    if (onProgress) {
      onProgress(Math.min(95, Math.round(((i + 1) / totalChunks) * 90)));
    }
  }

  await setDoc(doc(db, 'sesmt_evidence_videos', videoId), {
    id: videoId,
    inspectionType: cleanType,
    contentType,
    fileName,
    sizeBytes: bytes.length,
    totalChunks,
    createdAt: new Date().toISOString()
  });

  if (onProgress) onProgress(100);

  const projectId = firebaseConfig?.projectId || 'nexa-index';
  return `https://us-central1-${projectId}.cloudfunctions.net/sesmtVideo?id=${encodeURIComponent(videoId)}`;
}

/**
 * Obtém a instância ativa do Firebase Storage
 */
export const getStorageInstance = () => {
  return getStorage(app);
};

/**
 * Upload genérico de arquivo para o Firebase Storage
 * @param file Arquivo do tipo File ou Blob
 * @param storagePath Caminho no bucket (ex: 'occupational_exams/emp-1/file.pdf')
 * @returns URL pública de download segura (HTTPS)
 */
export const uploadFileToStorage = async (
  file: File | Blob,
  storagePath: string,
  allowBase64Fallback: boolean = true,
  onProgress?: (pct: number) => void
): Promise<string> => {
  if (USE_MOCK) {
    return URL.createObjectURL(file);
  }

  if (storageKnownUnavailable) {
    if (!allowBase64Fallback) {
      throw new Error('STORAGE_UNAVAILABLE');
    }
    return await blobToDataUrl(file);
  }

  try {
    const storage = getStorage(app);
    const fileRef = ref(storage, storagePath);
    const contentType = file instanceof File && file.type ? file.type : (file.type || 'application/octet-stream');

    const uploadTask = uploadBytesResumable(fileRef, file, { contentType });

    const downloadUrl = await new Promise<string>((resolve, reject) => {
      let lastBytes = -1;
      const resetStallTimer = () => setTimeout(() => {
        try { uploadTask.cancel(); } catch (_) {}
        reject(new Error('Timeout Firebase Storage (conexão interrompida ou bucket indisponível)'));
      }, 35000);
      let timeoutId = resetStallTimer();

      uploadTask.on(
        'state_changed',
        (snap) => {
          if (snap.bytesTransferred > lastBytes) {
            lastBytes = snap.bytesTransferred;
            clearTimeout(timeoutId);
            timeoutId = resetStallTimer();
          }
          if (onProgress && snap.totalBytes > 0) {
            onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        (err) => {
          clearTimeout(timeoutId);
          reject(err);
        },
        async () => {
          clearTimeout(timeoutId);
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(url);
          } catch (e) {
            reject(e);
          }
        }
      );
    });

    return downloadUrl;
  } catch (error: any) {
    const code = String(error?.code || '');
    const msg = String(error?.message || '');
    if (
      code.includes('bucket-not-found') ||
      code.includes('object-not-found') ||
      code.includes('unauthorized') ||
      code.includes('unauthenticated') ||
      code.includes('unknown') ||
      msg.includes('404') ||
      msg.includes('Not Found')
    ) {
      storageKnownUnavailable = true;
    }

    if (!allowBase64Fallback) {
      throw error;
    }
    console.warn('Aviso: Falha ou timeout no upload para o Cloud Storage. Utilizando fallback local/base64...', error);
    return await blobToDataUrl(file);
  }
};

function blobToDataUrl(file: File | Blob): Promise<string> {
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string) || '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

/**
 * Converte dataURL base64 em Blob para envio otimizado ao Firebase Storage
 */
export const dataUrlToBlob = (dataUrl: string): Blob => {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1] || '');
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
};

/**
 * Upload de evidência de Não Conformidade do SESMT (Foto comprimida ou Vídeo até 15s)
 */
export const uploadSesmtEvidence = async (
  fileOrBlob: File | Blob,
  kind: 'photo' | 'video',
  inspectionType: string = 'geral',
  onProgress?: (pct: number) => void
): Promise<{ url: string; sizeBytes: number; name: string }> => {
  const cleanType = (inspectionType || 'geral').replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 7);
  const ext = resolveExtension(fileOrBlob, kind);
  const path = `sesmt_evidence/${cleanType}/${kind}_${timestamp}_${rand}.${ext}`;

  if (kind === 'photo') {
    const url = await uploadFileToStorage(fileOrBlob, path, true, onProgress);
    return {
      url,
      sizeBytes: fileOrBlob.size || 0,
      name: `${kind}_${timestamp}.${ext}`
    };
  }

  // Vídeo: tenta Firebase Storage; se bucket não estiver provisionado/acessível, envia em chunks via Firestore + Cloud Function HTTPS
  if (USE_MOCK) {
    const url = URL.createObjectURL(fileOrBlob);
    return {
      url,
      sizeBytes: fileOrBlob.size || 0,
      name: `${kind}_${timestamp}.${ext}`
    };
  }

  try {
    const url = await uploadFileToStorage(fileOrBlob, path, false, onProgress);
    if (url) {
      return {
        url,
        sizeBytes: fileOrBlob.size || 0,
        name: `${kind}_${timestamp}.${ext}`
      };
    }
  } catch (storageErr) {
    console.warn('Storage indisponível para vídeo SESMT, utilizando transporte em blocos via Firestore/Functions:', storageErr);
  }

  const relayUrl = await uploadVideoToFirestoreChunks(fileOrBlob, cleanType, ext, onProgress);
  return {
    url: relayUrl,
    sizeBytes: fileOrBlob.size || 0,
    name: `${kind}_${timestamp}.${ext}`
  };
};

/**
 * Upload especializado de comprovante/laudo de Exame Ocupacional (ASO)
 */
export const uploadOccupationalExamDoc = async (
  file: File,
  employeeId: string,
  examType: string = 'ASO'
): Promise<string> => {
  const cleanEmpId = (employeeId || 'geral').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanType = (examType || 'ASO').replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `occupational_exams/${cleanEmpId}/${cleanType}_${timestamp}_${cleanFileName}`;

  return uploadFileToStorage(file, path);
};

/**
 * Exclusão de arquivo do Firebase Storage
 */
export const deleteFileFromStorage = async (fileUrlOrPath: string): Promise<void> => {
  if (USE_MOCK || !fileUrlOrPath) return;

  try {
    const storage = getStorage(app);
    const fileRef = ref(storage, fileUrlOrPath);
    await deleteObject(fileRef);
  } catch (error) {
    console.warn('Aviso ao excluir arquivo do Cloud Storage (pode já ter sido removido):', error);
  }
};

/**
 * Upload especializado de anexos do Mural Assistencial (Fotos de lesões, laudos, PDFs)
 */
export const uploadAssistPostAttachment = async (
  file: File,
  postId: string = 'new'
): Promise<{ url: string; type: 'image' | 'pdf'; name: string }> => {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const type: 'image' | 'pdf' = isPdf ? 'pdf' : 'image';
  const cleanPostId = (postId || 'post').replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `assist_attachments/${cleanPostId}/${timestamp}_${cleanFileName}`;

  const url = await uploadFileToStorage(file, path);
  return { url, type, name: file.name };
};

/**
 * Comprime foto (máx 1600px, JPEG 0.82) e realiza upload para o Firebase Storage
 * para evidência fotográfica dos Checklists de Manutenção Preventiva (.SERVICE).
 */
export const uploadMaintenanceChecklistPhoto = async (
  fileOrBlob: File | Blob,
  templateId: string = 'geral',
  onProgress?: (pct: number) => void
): Promise<{ url: string; name: string; uploadedAt: string }> => {
  const cleanType = (templateId || 'geral').replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 7);
  let uploadBlob: File | Blob = fileOrBlob;

  // Compressão leve client-side em imagens raster
  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    try {
      const dataUrl = await blobToDataUrl(fileOrBlob);
      if (dataUrl && dataUrl.startsWith('data:image/')) {
        uploadBlob = await new Promise<Blob>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 1600;
            let w = img.naturalWidth || img.width || 1200;
            let h = img.naturalHeight || img.height || 900;
            if (w > maxDim || h > maxDim) {
              if (w >= h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(fileOrBlob);
              return;
            }
            ctx.drawImage(img, 0, 0, w, h);
            canvas.toBlob(
              (b) => resolve(b || fileOrBlob),
              'image/jpeg',
              0.82
            );
          };
          img.onerror = () => resolve(fileOrBlob);
          img.src = dataUrl;
        });
      }
    } catch {
      uploadBlob = fileOrBlob;
    }
  }

  const ext = resolveExtension(uploadBlob, 'photo');
  const path = `maintenance_checklists/${cleanType}/foto_${timestamp}_${rand}.${ext}`;
  const url = await uploadFileToStorage(uploadBlob, path, true, onProgress);
  const rawName = fileOrBlob instanceof File && fileOrBlob.name ? fileOrBlob.name : `foto_${timestamp}.${ext}`;
  return {
    url,
    name: rawName,
    uploadedAt: new Date().toISOString()
  };
};
