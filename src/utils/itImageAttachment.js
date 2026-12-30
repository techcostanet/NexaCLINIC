/**
 * Utilitário compartilhado para colar prints (Ctrl+V) e anexar imagens
 * em chamados e respostas de T.I. (compactado em JPEG para Firestore & SMTP CID).
 */
export function extractPastedImageFile(event) {
  const items = event?.clipboardData?.items;
  if (!items || !items.length) return null;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item && typeof item.type === 'string' && item.type.startsWith('image/')) {
      return item.getAsFile();
    }
  }
  return null;
}

export function compressImageFileToDataUrl(file, { maxDim = 1280, quality = 0.78 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (PNG, JPG ou WebP).'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('A imagem excede o limite de 12 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível processar a imagem.'));
      img.onload = () => {
        try {
          let { width, height } = img;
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
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const baseName = file.name && file.name !== 'image.png'
            ? file.name
            : `print-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.jpg`;
          resolve({ dataUrl, name: baseName });
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

