import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Paperclip,
  Video,
  StopCircle,
  Play,
  X,
  AlertTriangle,
  Loader2,
  ExternalLink,
  Download
} from 'lucide-react';
import { compressImage } from '../../utils/imageCompressor';
import { uploadSesmtEvidence, dataUrlToBlob } from '../../services/firebase/storageService';

const MAX_PHOTOS = 5;
const MAX_VIDEO_SECONDS = 15;
const MAX_VIDEO_TOLERANCE_SECONDS = 16.2;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export function normalizeEvidencePhotos(entry) {
  if (!entry) return [];
  if (Array.isArray(entry.photos) && entry.photos.length > 0) {
    return entry.photos
      .map((p, idx) =>
        typeof p === 'string'
          ? { url: p, sizeBytes: Array.isArray(entry.photoSizes) ? (entry.photoSizes[idx] || 0) : 0 }
          : (p && p.url ? p : null)
      )
      .filter(Boolean)
      .slice(0, MAX_PHOTOS);
  }
  if (entry.photo) {
    return [{ url: entry.photo, sizeBytes: entry.photoSize || 0 }];
  }
  return [];
}

function getVideoDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const vid = document.createElement('video');
    let settled = false;
    const finish = (dur) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    const timer = setTimeout(() => finish(0), 4500);
    vid.preload = 'metadata';
    vid.onloadedmetadata = () => {
      const dur = Number.isFinite(vid.duration) ? vid.duration : 0;
      finish(dur);
    };
    vid.onerror = () => finish(0);
    vid.src = url;
  });
}

export default function NonConformityEvidenceBox({
  photos = [],
  photo = '',
  photoSize = 0,
  videoUrl = '',
  videoDuration = 0,
  videoSize = 0,
  inspectionType = 'sesmt',
  compact = false,
  onChange
}) {
  const normalizedPhotos = normalizeEvidencePhotos({ photos, photo, photoSize });
  const hasVideo = !!videoUrl;
  const hasAnyEvidence = normalizedPhotos.length > 0 || hasVideo;

  const [uploading, setUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Gravação direta de vídeo na câmera do tablet (até 15s)
  const [recordingOpen, setRecordingOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [countdown, setCountdown] = useState(MAX_VIDEO_SECONDS);

  const photoCameraRef = useRef(null);
  const photoGalleryRef = useRef(null);
  const videoCameraRef = useRef(null);
  const videoGalleryRef = useRef(null);

  const liveVideoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const recStartRef = useRef(0);

  useEffect(() => {
    return () => {
      cleanupStream();
    };
  }, []);

  useEffect(() => {
    if (recordingOpen && liveVideoRef.current && streamRef.current) {
      liveVideoRef.current.srcObject = streamRef.current;
      liveVideoRef.current.play?.().catch(() => {});
    }
  }, [recordingOpen]);

  const cleanupStream = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch (_) {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  const emitChange = (nextPhotos, nextVideo) => {
    const cleanPhotos = (nextPhotos || []).slice(0, MAX_PHOTOS);
    onChange({
      photos: cleanPhotos.map(p => p.url),
      photoSizes: cleanPhotos.map(p => p.sizeBytes || 0),
      photo: cleanPhotos[0]?.url || '',
      photoSize: cleanPhotos[0]?.sizeBytes || 0,
      videoUrl: nextVideo?.url || '',
      videoDuration: nextVideo?.duration || 0,
      videoSize: nextVideo?.sizeBytes || 0
    });
  };

  const handlePhotoFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS - normalizedPhotos.length;
    if (remaining <= 0) {
      setErrorMsg(`Limite máximo de ${MAX_PHOTOS} fotos já atingido.`);
      return;
    }

    const selected = files.slice(0, remaining);
    setErrorMsg('');
    setUploading(true);
    setUploadLabel(`Comprimindo e enviando ${selected.length} foto(s)...`);

    try {
      const added = [];
      for (const file of selected) {
        const compressed = await compressImage(file, 1280, 1280, 0.75);
        const blob = dataUrlToBlob(compressed.dataUrl);
        let url = compressed.dataUrl;
        let sizeBytes = compressed.sizeBytes;
        try {
          const uploaded = await uploadSesmtEvidence(blob, 'photo', inspectionType);
          if (uploaded?.url) {
            url = uploaded.url;
          }
        } catch (upErr) {
          console.warn('Fallback para imagem comprimida local:', upErr);
        }
        added.push({ url, sizeBytes });
      }
      emitChange([...normalizedPhotos, ...added], hasVideo ? { url: videoUrl, duration: videoDuration, sizeBytes: videoSize } : null);
    } catch (err) {
      console.error('Erro ao processar fotos:', err);
      setErrorMsg('Falha ao processar foto. Tente novamente.');
    } finally {
      setUploading(false);
      setUploadLabel('');
    }
  };

  const handleRemovePhoto = (index) => {
    const next = normalizedPhotos.filter((_, idx) => idx !== index);
    emitChange(next, hasVideo ? { url: videoUrl, duration: videoDuration, sizeBytes: videoSize } : null);
  };

  const uploadVideoBlob = async (blobOrFile, measuredDuration) => {
    setErrorMsg('');
    if (!blobOrFile || !blobOrFile.size) {
      setErrorMsg('O vídeo gravado/selecionado está vazio. Tente gravar novamente.');
      return;
    }
    if (blobOrFile.size > MAX_VIDEO_BYTES) {
      setErrorMsg(`Vídeo muito grande (${(blobOrFile.size / (1024 * 1024)).toFixed(1)} MB). O limite máximo é 100 MB (até ${MAX_VIDEO_SECONDS}s).`);
      return;
    }
    setUploading(true);
    setUploadLabel('Enviando vídeo para a nuvem...');
    try {
      const uploaded = await uploadSesmtEvidence(blobOrFile, 'video', inspectionType, (pct) => {
        setUploadLabel(`Enviando vídeo (${pct}%)...`);
      });
      if (!uploaded?.url) {
        throw new Error('Não foi possível obter o link do vídeo.');
      }
      emitChange(normalizedPhotos, {
        url: uploaded.url,
        sizeBytes: uploaded.sizeBytes || blobOrFile.size || 0,
        duration: Math.min(MAX_VIDEO_SECONDS, Math.max(1, Math.round(measuredDuration || 1)))
      });
    } catch (err) {
      console.error('Erro no envio de vídeo:', err);
      const detail = err?.message && !err.message.includes('STORAGE_UNAVAILABLE') ? ` (${err.message})` : '';
      setErrorMsg(`Não foi possível enviar o vídeo para a nuvem${detail}. Verifique a internet e tente novamente.`);
    } finally {
      setUploading(false);
      setUploadLabel('');
    }
  };

  const handleVideoFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    const dur = await getVideoDuration(file);
    if (dur > MAX_VIDEO_TOLERANCE_SECONDS) {
      setErrorMsg(`O vídeo selecionado tem ${Math.round(dur)}s. O limite máximo permitido é ${MAX_VIDEO_SECONDS} segundos.`);
      return;
    }
    await uploadVideoBlob(file, dur || 1);
  };

  const handleOpenRecorder = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      // Fallback para câmera nativa de vídeo do tablet/celular
      videoCameraRef.current?.click();
      return;
    }
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: true
        });
      } catch (_) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
      }
      streamRef.current = stream;
      setRecordingOpen(true);
      setIsRecording(false);
      setCountdown(MAX_VIDEO_SECONDS);
    } catch (err) {
      console.warn('Câmera direta indisponível, abrindo câmera nativa:', err);
      videoCameraRef.current?.click();
    }
  };

  const handleStartRecording = () => {
    if (!streamRef.current) return;
    setErrorMsg('');
    chunksRef.current = [];
    const preferredTypes = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const mimeType = preferredTypes.find(t => MediaRecorder.isTypeSupported?.(t)) || '';
    const options = mimeType
      ? { mimeType, videoBitsPerSecond: 420000, audioBitsPerSecond: 48000 }
      : { videoBitsPerSecond: 420000 };

    let recorder;
    try {
      recorder = new MediaRecorder(streamRef.current, options);
    } catch (_) {
      recorder = new MediaRecorder(streamRef.current);
    }
    recorderRef.current = recorder;
    recStartRef.current = Date.now();

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunksRef.current.push(ev.data);
      }
    };

    recorder.onerror = (ev) => {
      console.error('Erro na gravação MediaRecorder:', ev);
      cleanupStream();
      setIsRecording(false);
      setRecordingOpen(false);
      setErrorMsg('Falha na gravação pela câmera do navegador. Use o botão Vídeo para gravar ou anexar pelo aparelho.');
    };

    recorder.onstop = async () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const elapsedSec = Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000));
      const blobType = recorder.mimeType || mimeType || 'video/mp4';
      const blob = new Blob(chunksRef.current, { type: blobType });
      cleanupStream();
      setIsRecording(false);
      setRecordingOpen(false);
      if (blob.size > 0) {
        await uploadVideoBlob(blob, Math.min(MAX_VIDEO_SECONDS, elapsedSec));
      } else {
        setErrorMsg('Nenhum dado de vídeo capturado. Tente novamente ou anexe pelo botão Vídeo.');
      }
    };

    recorder.start(250);
    setIsRecording(true);
    setCountdown(MAX_VIDEO_SECONDS);

    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - recStartRef.current) / 1000);
      const rem = MAX_VIDEO_SECONDS - elapsed;
      setCountdown(Math.max(0, rem));
      if (rem <= 0) {
        if (recorderRef.current && recorderRef.current.state === 'recording') {
          recorderRef.current.stop();
        }
      }
    }, 250);
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleCloseRecorder = () => {
    cleanupStream();
    setIsRecording(false);
    setRecordingOpen(false);
  };

  const handleRemoveVideo = () => {
    emitChange(normalizedPhotos, null);
  };

  return (
    <div style={compact ? styles.boxCompact : styles.box} onClick={(e) => e.stopPropagation()}>
      <input
        ref={photoCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhotoFiles}
        style={{ display: 'none' }}
      />
      <input
        ref={photoGalleryRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handlePhotoFiles}
        style={{ display: 'none' }}
      />
      <input
        ref={videoCameraRef}
        type="file"
        accept="video/*"
        capture="environment"
        onChange={handleVideoFileSelect}
        style={{ display: 'none' }}
      />
      <input
        ref={videoGalleryRef}
        type="file"
        accept="video/*,.mp4,.mov,.webm,.m4v"
        onChange={handleVideoFileSelect}
        style={{ display: 'none' }}
      />

      <div style={styles.headerRow}>
        <span style={styles.titleText}>
          Evidências ({normalizedPhotos.length}/{MAX_PHOTOS} fotos{hasVideo ? ' + Vídeo' : ''})
        </span>

        <div style={styles.btnGroup}>
          <button
            type="button"
            disabled={uploading || normalizedPhotos.length >= MAX_PHOTOS}
            onClick={() => photoCameraRef.current?.click()}
            style={{
              ...styles.actionBtn,
              ...(normalizedPhotos.length >= MAX_PHOTOS ? styles.actionBtnDisabled : {})
            }}
            title="Tirar foto com câmera do tablet"
          >
            <Camera size={compact ? 15 : 17} color="#0891b2" />
            <span>Foto</span>
          </button>

          <button
            type="button"
            disabled={uploading || normalizedPhotos.length >= MAX_PHOTOS}
            onClick={() => photoGalleryRef.current?.click()}
            style={{
              ...styles.actionBtn,
              ...(normalizedPhotos.length >= MAX_PHOTOS ? styles.actionBtnDisabled : {})
            }}
            title="Anexar fotos da galeria (até 5)"
          >
            <Paperclip size={compact ? 15 : 17} color="#0284c7" />
            <span>Galeria</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={handleOpenRecorder}
            style={{
              ...styles.actionBtn,
              borderColor: '#a78bfa',
              backgroundColor: '#f5f3ff',
              color: '#6d28d9'
            }}
            title="Gravar vídeo de até 15 segundos"
          >
            <Video size={compact ? 15 : 17} color="#7c3aed" />
            <span>Gravar</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => videoGalleryRef.current?.click()}
            style={{
              ...styles.actionBtn,
              borderColor: '#cbd5e1',
              color: '#334155'
            }}
            title="Anexar vídeo já gravado (máx. 15s)"
          >
            <Paperclip size={compact ? 14 : 15} color="#475569" />
            <span>Vídeo</span>
          </button>
        </div>
      </div>

      {uploading && (
        <div style={styles.uploadingBanner}>
          <Loader2 size={15} className="animate-spin" color="#0891b2" />
          <span>{uploadLabel || 'Enviando evidência...'}</span>
        </div>
      )}

      {errorMsg && (
        <div style={styles.errorBanner}>
          <AlertTriangle size={15} color="#dc2626" />
          <span>{errorMsg}</span>
        </div>
      )}

      {recordingOpen && (
        <div style={styles.recorderCard}>
          <div style={styles.recorderHeader}>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a' }}>
              {isRecording ? `🔴 Gravando... ${countdown}s restantes` : `Câmera pronta (máx. ${MAX_VIDEO_SECONDS}s)`}
            </span>
            <button type="button" onClick={handleCloseRecorder} style={styles.closeMiniBtn} title="Fechar câmera">
              <X size={16} />
            </button>
          </div>
          <video
            ref={liveVideoRef}
            autoPlay
            muted
            playsInline
            style={styles.liveVideoPreview}
          />
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
            {!isRecording ? (
              <button type="button" onClick={handleStartRecording} style={styles.btnRecordStart}>
                <Play size={15} /> Iniciar
              </button>
            ) : (
              <button type="button" onClick={handleStopRecording} style={styles.btnRecordStop}>
                <StopCircle size={15} /> Parar ({countdown}s)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Lista de Fotos (até 5) */}
      {normalizedPhotos.length > 0 && (
        <div style={styles.photosGrid}>
          {normalizedPhotos.map((p, idx) => (
            <div key={idx} style={styles.photoCard}>
              <div style={styles.photoThumbWrap}>
                <img
                  src={p.url}
                  alt={`Foto ${idx + 1}`}
                  style={styles.photoThumb}
                  onClick={() => window.open(p.url, '_blank')}
                />
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(idx)}
                  style={styles.removeBadgeBtn}
                  title="Remover foto"
                >
                  <X size={12} color="#ffffff" />
                </button>
              </div>
              <div style={styles.thumbFooter}>
                <span style={{ fontSize: '0.68rem', color: '#64748b' }}>
                  {p.sizeBytes ? `${Math.round(p.sizeBytes / 1024)} KB` : `Foto ${idx + 1}`}
                </span>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" style={styles.miniLink} title="Visualizar">
                    <ExternalLink size={12} />
                  </a>
                  <a href={p.url} download={`evidencia_${idx + 1}.jpg`} target="_blank" rel="noopener noreferrer" style={styles.miniLink} title="Baixar">
                    <Download size={12} />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vídeo Anexado */}
      {hasVideo && (
        <div style={styles.videoCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#5b21b6' }}>
              🎬 Vídeo anexado {videoDuration ? `(${videoDuration}s)` : ''} {videoSize ? `• ${(videoSize / (1024 * 1024)).toFixed(2)} MB` : ''}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <a href={videoUrl} target="_blank" rel="noopener noreferrer" style={styles.videoLinkBtn}>
                <ExternalLink size={13} /> Ver
              </a>
              <a
                href={videoUrl.includes('sesmtVideo?id=') ? `${videoUrl}&download=1` : videoUrl}
                download={`evidencia_sesmt.mp4`}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.videoLinkBtn}
              >
                <Download size={13} /> Baixar
              </a>
              <button type="button" onClick={handleRemoveVideo} style={styles.removeVideoBtn} title="Remover vídeo">
                <X size={14} />
              </button>
            </div>
          </div>
          <video src={videoUrl} controls playsInline style={styles.videoPlayer} />
        </div>
      )}

      {!hasAnyEvidence && (
        <div style={styles.requiredAlert}>
          <AlertTriangle size={15} color="#dc2626" />
          <span>Evidência obrigatória: anexe ao menos <strong>1 foto</strong> (até 5) ou <strong>1 vídeo</strong> (até {MAX_VIDEO_SECONDS}s).</span>
        </div>
      )}
    </div>
  );
}

const styles = {
  box: {
    marginTop: '0.75rem',
    padding: '0.75rem',
    borderRadius: '10px',
    backgroundColor: '#ffffff',
    border: '1px solid #fecaca',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem'
  },
  boxCompact: {
    marginTop: '0.4rem',
    padding: '0.6rem',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    border: '1px solid #fecaca',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  titleText: {
    fontSize: '0.78rem',
    fontWeight: '700',
    color: '#0f172a'
  },
  btnGroup: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.4rem'
  },
  actionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    padding: '0.4rem 0.65rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    fontSize: '0.76rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  actionBtnDisabled: {
    opacity: 0.45,
    cursor: 'not-allowed'
  },
  uploadingBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.5rem 0.7rem',
    borderRadius: '6px',
    backgroundColor: '#ecfeff',
    color: '#0e7490',
    fontSize: '0.78rem',
    fontWeight: '600'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.5rem 0.7rem',
    borderRadius: '6px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fca5a5',
    color: '#b91c1c',
    fontSize: '0.78rem',
    fontWeight: '600'
  },
  recorderCard: {
    padding: '0.65rem',
    borderRadius: '8px',
    border: '1px solid #c4b5fd',
    backgroundColor: '#faf5ff'
  },
  recorderHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.4rem'
  },
  closeMiniBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#64748b'
  },
  liveVideoPreview: {
    width: '100%',
    maxHeight: '220px',
    borderRadius: '8px',
    backgroundColor: '#000000',
    objectFit: 'cover'
  },
  btnRecordStart: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.5rem 1.1rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#7c3aed',
    color: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  btnRecordStop: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.5rem 1.1rem',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#dc2626',
    color: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'pointer'
  },
  photosGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))',
    gap: '0.5rem'
  },
  photoCard: {
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.3rem',
    backgroundColor: '#f8fafc'
  },
  photoThumbWrap: {
    position: 'relative',
    width: '100%',
    height: '80px',
    borderRadius: '6px',
    overflow: 'hidden',
    backgroundColor: '#e2e8f0'
  },
  photoThumb: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    cursor: 'pointer',
    display: 'block'
  },
  removeBadgeBtn: {
    position: 'absolute',
    top: '3px',
    right: '3px',
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer'
  },
  thumbFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '0.25rem',
    padding: '0 0.15rem'
  },
  miniLink: {
    color: '#0284c7',
    display: 'inline-flex',
    alignItems: 'center'
  },
  videoCard: {
    padding: '0.6rem',
    borderRadius: '8px',
    border: '1px solid #ddd6fe',
    backgroundColor: '#f5f3ff'
  },
  videoPlayer: {
    width: '100%',
    maxHeight: '190px',
    borderRadius: '6px',
    backgroundColor: '#000000'
  },
  videoLinkBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.2rem',
    fontSize: '0.73rem',
    fontWeight: '700',
    color: '#6d28d9',
    textDecoration: 'none',
    padding: '0.2rem 0.45rem',
    borderRadius: '5px',
    backgroundColor: '#ede9fe'
  },
  removeVideoBtn: {
    background: 'none',
    border: 'none',
    color: '#dc2626',
    cursor: 'pointer',
    padding: '0.15rem'
  },
  requiredAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.45rem 0.65rem',
    borderRadius: '6px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    fontSize: '0.75rem'
  }
};
