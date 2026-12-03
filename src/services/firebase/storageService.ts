import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { app } from './config';
import { USE_MOCK } from './mockDb';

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
  allowBase64Fallback: boolean = true
): Promise<string> => {
  if (USE_MOCK) {
    return URL.createObjectURL(file);
  }

  try {
    const storage = getStorage(app);
    const fileRef = ref(storage, storagePath);
    const contentType = file instanceof File && file.type ? file.type : (file.type || 'application/octet-stream');
    
    // Timeout de 30s para suportar envio de fotos comprimidas e vídeos curtos em tablets/4G
    const uploadPromise = (async () => {
      const snapshot = await uploadBytes(fileRef, file, { contentType });
      return await getDownloadURL(snapshot.ref);
    })();

    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Timeout Firebase Storage (bucket indisponível ou conexão lenta)')), 30000)
    );

    return await Promise.race([uploadPromise, timeoutPromise]);
  } catch (error) {
    if (!allowBase64Fallback) {
      throw error;
    }
    console.warn('Aviso: Falha ou timeout no upload para o Cloud Storage. Utilizando fallback local/base64...', error);
    // Fallback gracioso para imagens pequenas: converte para Base64 para garantir que o registro do usuário não seja perdido
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve((reader.result as string) || '');
      };
      reader.onerror = () => {
        resolve('');
      };
      reader.readAsDataURL(file);
    });
  }
};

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
  inspectionType: string = 'geral'
): Promise<{ url: string; sizeBytes: number; name: string }> => {
  const cleanType = (inspectionType || 'geral').replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 7);
  const rawName = fileOrBlob instanceof File ? fileOrBlob.name : `${kind}.webm`;
  const ext = rawName.includes('.')
    ? rawName.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || (kind === 'video' ? 'mp4' : 'jpg')
    : (kind === 'video' ? 'mp4' : 'jpg');
  const path = `sesmt_evidence/${cleanType}/${kind}_${timestamp}_${rand}.${ext}`;

  // Vídeos nunca caem em Base64 no Firestore (limite de 1 MB por documento)
  const url = await uploadFileToStorage(fileOrBlob, path, kind === 'photo');
  return {
    url,
    sizeBytes: fileOrBlob.size || 0,
    name: `${kind}_${timestamp}.${ext}`
  };
};

/**
 * Upload especializado de comprovante/laudo de Exame Ocupacional (ASO)
 * @param file Arquivo selecionado (PDF, PNG, JPG, etc)
 * @param employeeId Identificador do colaborador
 * @param examType Tipo do exame (Admissional, Periódico, etc)
 * @returns URL pública de download segura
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
 * @param fileUrlOrPath URL completa do download ou caminho relativo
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
 * @param file Arquivo selecionado (Imagem ou PDF)
 * @param postId Identificador do comunicado
 * @returns Metadados do anexo com URL pública segura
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
