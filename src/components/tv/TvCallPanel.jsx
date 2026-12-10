import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Volume2, VolumeX, Maximize, Minimize, Clock, Building2, 
  User, Stethoscope, Sparkles, Radio, CheckCircle2, ChevronLeft, ChevronRight,
  Apple, Activity, Droplets, Smile, Users, HelpCircle, ShieldCheck
} from 'lucide-react';
import { dbService } from '../../firebase';
import { TIP_CATEGORIES, DEFAULT_TIPS } from '../../services/firebase/tvTipsService';
import TvTipsManagerModal from './TvTipsManagerModal';

const CATEGORY_ICONS = {
  hemodialise: Activity,
  nutricao: Apple,
  liquidos: Droplets,
  mental: Smile,
  social: Users,
  mitos: HelpCircle,
  cuidados: ShieldCheck
};

export default function TvCallPanel({ unitId: initialUnitId, onExitPortal }) {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const paramUnit = urlParams.get('unidade') || urlParams.get('unit') || initialUnitId || 'all';

  const [selectedUnit, setSelectedUnit] = useState(paramUnit);
  const [calls, setCalls] = useState([]);
  const [currentCall, setCurrentCall] = useState(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [tenantSettings, setTenantSettings] = useState({ name: 'Nexa Clínica', logo: '', themeColor: '#0891b2' });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [ttsStatus, setTtsStatus] = useState('checking'); // 'checking' | 'ready' | 'unsupported'
  const [showTips, setShowTips] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);

  // Educational Tips Carousel States
  const [tips, setTips] = useState(DEFAULT_TIPS);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [tipProgress, setTipProgress] = useState(0);
  const [isTipsModalOpen, setIsTipsModalOpen] = useState(false);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);

  const lastProcessedCallIdRef = useRef(null);
  const isInitialSyncRef = useRef(true);
  const audioCtxRef = useRef(null);
  const wakeLockRef = useRef(null);
  const callTimerRef = useRef(null);
  const flashTimerRef = useRef(null);
  const speechTimerRef = useRef(null);
  const utteranceRef = useRef(null);
  const voicesRef = useRef([]);

  // Active tips list (filtered by active !== false)
  const activeTips = useMemo(() => {
    const list = tips.filter(t => t.active !== false);
    return list.length > 0 ? list : DEFAULT_TIPS;
  }, [tips]);

  const currentTip = useMemo(() => {
    if (!activeTips || activeTips.length === 0) return DEFAULT_TIPS[0];
    return activeTips[currentTipIndex % activeTips.length] || activeTips[0];
  }, [activeTips, currentTipIndex]);

  // Digital Clock updates every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Tenant Settings (Logo, Name, Theme)
  useEffect(() => {
    const loadSettings = async () => {
      try {
        if (dbService.getTenantSettings) {
          const settings = await dbService.getTenantSettings();
          if (settings) {
            setTenantSettings(prev => ({
              name: settings.name || prev.name,
              logo: settings.logo || prev.logo,
              themeColor: settings.themeColor || prev.themeColor
            }));
          }
        }
      } catch (err) {
        console.error('Erro ao obter dados institucionais para o painel:', err);
      }
    };
    loadSettings();
  }, []);

  // Subscribe to TV Panel Settings (Exibir/Ocultar Frases)
  useEffect(() => {
    const unsub = dbService.subscribeToTvPanelSettings
      ? dbService.subscribeToTvPanelSettings((cfg) => {
          setShowTips(cfg?.showTips === true);
        })
      : () => {};
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  // Load & Monitor SpeechSynthesis Voices (async in Chrome/Smart TVs)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) {
      setTtsStatus('unsupported');
      return;
    }

    const syncVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices ? (window.speechSynthesis.getVoices() || []) : [];
        voicesRef.current = list;
        if (list.length > 0) {
          setTtsStatus('ready');
        }
      } catch {
        // noop
      }
    };

    syncVoices();
    const fallbackCheck = setTimeout(() => {
      if (voicesRef.current.length === 0) {
        syncVoices();
        // Muitos navegadores só populam getVoices após 1ª fala ou não possuem TTS nativo
        if (voicesRef.current.length === 0 && typeof SpeechSynthesisUtterance === 'undefined') {
          setTtsStatus('unsupported');
        }
      }
    }, 1500);

    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    }
    return () => {
      clearTimeout(fallbackCheck);
      if (window.speechSynthesis && typeof window.speechSynthesis.removeEventListener === 'function') {
        window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      }
    };
  }, []);

  // Subscribe to Educational Tips
  useEffect(() => {
    if (!showTips) return;
    const unsub = dbService.subscribeToTvTips ? dbService.subscribeToTvTips((items) => {
      if (items && Array.isArray(items) && items.length > 0) {
        setTips(items);
      }
    }) : () => {};

    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [showTips]);

  // Carousel Progress & Slide Rotation Timer
  useEffect(() => {
    if (!showTips || isCallActive || isCarouselPaused) {
      return;
    }

    const durationSeconds = Number(currentTip?.duration) || 14;
    const intervalMs = 100;
    const step = (intervalMs / (durationSeconds * 1000)) * 100;

    const timer = setInterval(() => {
      setTipProgress(prev => {
        if (prev + step >= 100) {
          setCurrentTipIndex(old => (old + 1) % activeTips.length);
          return 0;
        }
        return prev + step;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [showTips, isCallActive, isCarouselPaused, currentTip, activeTips.length]);

  const handleNextTip = () => {
    setTipProgress(0);
    setCurrentTipIndex(prev => (prev + 1) % activeTips.length);
  };

  const handlePrevTip = () => {
    setTipProgress(0);
    setCurrentTipIndex(prev => (prev - 1 + activeTips.length) % activeTips.length);
  };

  // Screen WakeLock to prevent TV from sleeping
  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && !wakeLockRef.current) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
      } catch (err) {
        // Ignorar se não suportado
      }
    };
    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  // Web Audio API Dual-Tone Chime ("Ding-Dong")
  const playHospitalChime = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;

      if (!audioCtxRef.current || audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;

      // Tone 1: High harmonic (659.25 Hz - E5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.45, now + 0.05);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.9);

      // Tone 2: Low harmonic (523.25 Hz - C5) starting at 0.5s
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(523.25, now + 0.5);
      gain2.gain.setValueAtTime(0, now + 0.5);
      gain2.gain.linearRampToValueAtTime(0.5, now + 0.55);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.5);
      osc2.stop(now + 1.8);
    } catch (e) {
      console.warn('Erro ao tocar chime do painel:', e);
    }
  };

  // Text-to-Speech Voice Announcement
  const pickPortugueseVoice = () => {
    try {
      const list = (voicesRef.current && voicesRef.current.length > 0)
        ? voicesRef.current
        : (window.speechSynthesis?.getVoices ? (window.speechSynthesis.getVoices() || []) : []);
      voicesRef.current = list;
      return (
        list.find(v => v && (v.lang === 'pt-BR' || v.lang === 'pt_BR')) ||
        list.find(v => v && String(v.lang || '').toLowerCase().startsWith('pt')) ||
        null
      );
    } catch {
      return null;
    }
  };

  const speakPhraseImmediate = (phrase) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) {
        setTtsStatus('unsupported');
        return false;
      }
      if (typeof SpeechSynthesisUtterance === 'undefined') {
        setTtsStatus('unsupported');
        return false;
      }

      if (typeof window.speechSynthesis.cancel === 'function') {
        window.speechSynthesis.cancel();
      }
      if (typeof window.speechSynthesis.resume === 'function') {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(phrase);
      utterance.lang = 'pt-BR';
      utterance.rate = 0.92;
      utterance.pitch = 1.02;
      utterance.volume = 1;

      const brVoice = pickPortugueseVoice();
      if (brVoice) {
        utterance.voice = brVoice;
        setTtsStatus('ready');
      }

      // Mantém referência global contra Garbage Collector do Chromium em falas longas
      utteranceRef.current = utterance;
      utterance.onstart = () => setTtsStatus('ready');
      utterance.onend = () => {
        utteranceRef.current = null;
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
      };

      window.speechSynthesis.speak(utterance);
      return true;
    } catch (e) {
      console.warn('Erro na síntese de voz do painel:', e);
      return false;
    }
  };

  const speakAnnouncement = (patientName, roomName, immediate = false) => {
    const cleanRoom = roomName || 'Consultório 1';
    const phrase = `Atenção: Paciente ${patientName}. Favor dirigir-se ao ${cleanRoom}.`;
    if (speechTimerRef.current) {
      clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (immediate) {
      speakPhraseImmediate(phrase);
    } else {
      speechTimerRef.current = setTimeout(() => {
        speakPhraseImmediate(phrase);
      }, 1200);
    }
  };

  // Unlock audio & speech synchronously on user gesture (Click, Tap or TV Remote Key)
  const unlockAudio = (withFullTest = false) => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioContextClass();
        }
        if (audioCtxRef.current.state === 'suspended' && typeof audioCtxRef.current.resume === 'function') {
          audioCtxRef.current.resume();
        }
      }
      playHospitalChime();

      // Desbloqueio síncrono de SpeechSynthesis dentro do gesto do usuário
      if (withFullTest) {
        const sampleName = currentCall?.patientName || 'Paciente Teste';
        const sampleRoom = currentCall?.room || 'Consultório 1';
        speakPhraseImmediate(`Atenção: Paciente ${sampleName}. Favor dirigir-se ao ${sampleRoom}.`);
      } else {
        speakPhraseImmediate('Painel de chamadas ativado.');
      }

      setTimeout(() => {
        const list = window.speechSynthesis?.getVoices ? (window.speechSynthesis.getVoices() || []) : [];
        if (list.length > 0) {
          voicesRef.current = list;
          setTtsStatus('ready');
        } else if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
          setTtsStatus('unsupported');
        }
      }, 300);

      setAudioUnlocked(true);
    } catch (e) {
      console.error('Erro ao desbloquear áudio:', e);
      setAudioUnlocked(true);
    }
  };

  const handleToggleTips = async () => {
    const nextVal = !showTips;
    setShowTips(nextVal);
    try {
      if (dbService.saveTvPanelSettings) {
        await dbService.saveTvPanelSettings({ showTips: nextVal });
      }
    } catch (err) {
      console.warn('Erro ao salvar preferência de frases:', err);
    }
  };

  // Global Remote Control & Gesture listener for Smart TV
  useEffect(() => {
    const handleRemoteOrTouch = () => {
      unlockAudio(false);
    };

    window.addEventListener('keydown', handleRemoteOrTouch, { once: true });
    window.addEventListener('click', handleRemoteOrTouch, { once: true });
    window.addEventListener('touchstart', handleRemoteOrTouch, { once: true });

    return () => {
      window.removeEventListener('keydown', handleRemoteOrTouch);
      window.removeEventListener('click', handleRemoteOrTouch);
      window.removeEventListener('touchstart', handleRemoteOrTouch);
    };
  }, []);

  // Subscribe to Realtime Patient Calls
  useEffect(() => {
    if (!dbService || typeof dbService.subscribeToPatientCalls !== 'function') {
      console.warn('dbService.subscribeToPatientCalls não disponível.');
      return;
    }

    isInitialSyncRef.current = true;
    lastProcessedCallIdRef.current = null;

    const triggerActiveCallBanner = (callItem, playAudio = true) => {
      setCurrentCall(callItem);
      setIsCallActive(true);
      setIsFlashing(true);

      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (callTimerRef.current) clearTimeout(callTimerRef.current);

      flashTimerRef.current = setTimeout(() => setIsFlashing(false), 8000);
      callTimerRef.current = setTimeout(() => setIsCallActive(false), 25000);

      if (playAudio) {
        playHospitalChime();
        speakAnnouncement(callItem.patientName, callItem.room, false);
      }
    };

    const unsub = dbService.subscribeToPatientCalls(selectedUnit, (items) => {
      const list = items || [];
      setCalls(list);

      if (list.length === 0) return;
      const newest = list[0];

      if (isInitialSyncRef.current) {
        isInitialSyncRef.current = false;
        lastProcessedCallIdRef.current = newest.id;
        setCurrentCall(newest);

        // Se acabou de ser chamado (< 30s atrás), destaca e anuncia imediatamente
        const ageMs = newest.calledAt ? (Date.now() - new Date(newest.calledAt).getTime()) : Infinity;
        if (!isNaN(ageMs) && ageMs >= 0 && ageMs <= 30000) {
          triggerActiveCallBanner(newest, true);
        }
        return;
      }

      if (newest && newest.id !== lastProcessedCallIdRef.current) {
        lastProcessedCallIdRef.current = newest.id;
        triggerActiveCallBanner(newest, true);
      }
    });

    return () => {
      if (typeof unsub === 'function') unsub();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (callTimerRef.current) clearTimeout(callTimerRef.current);
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
    };
  }, [selectedUnit]);

  // Fullscreen Toggle (with webkit / moz / ms vendor prefixes for Smart TVs)
  const toggleFullscreen = () => {
    const doc = document;
    const docEl = document.documentElement;
    const isFs = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;

    if (!isFs) {
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
      if (req) {
        req.call(docEl).then(() => setIsFullscreen(true)).catch(() => setIsFullscreen(true));
      }
    } else {
      const exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
      if (exit) {
        exit.call(doc).then(() => setIsFullscreen(false)).catch(() => setIsFullscreen(false));
      }
    }
  };

  const formattedDate = useMemo(() => {
    return currentTime.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }, [currentTime]);

  const formattedHours = useMemo(() => {
    return currentTime.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }, [currentTime]);

  // Histórico de chamadas anteriores
  const historyCalls = useMemo(() => {
    if (!calls || calls.length === 0) return [];
    if (!currentCall || !isCallActive) return calls.slice(0, 5);
    return calls.filter(c => c.id !== currentCall.id).slice(0, 5);
  }, [calls, currentCall, isCallActive]);

  const categoryConfig = useMemo(() => {
    return TIP_CATEGORIES[currentTip?.category] || TIP_CATEGORIES.nutricao;
  }, [currentTip]);

  const CategoryIconComponent = useMemo(() => {
    return CATEGORY_ICONS[currentTip?.category] || Activity;
  }, [currentTip]);

  return (
    <div style={styles.tvContainer}>
      {/* Banner Superior Claro com Logo, Relógio e Controles */}
      <header style={styles.header}>
        <div style={styles.brandingBox}>
          {tenantSettings.logo ? (
            <img 
              src={tenantSettings.logo} 
              alt={tenantSettings.name} 
              style={styles.logoImg} 
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          ) : (
            <div style={styles.logoFallback}>
              <Building2 size={32} color="#ffffff" />
            </div>
          )}
          <div>
            <h1 style={styles.clinicTitle}>{tenantSettings.name}</h1>
            <div style={styles.unitBadgeRow}>
              <select
                value={selectedUnit}
                onChange={e => setSelectedUnit(e.target.value)}
                style={{
                  ...styles.unitBadge,
                  cursor: 'pointer',
                  outline: 'none'
                }}
                title="Unidade exibida nesta TV"
              >
                <option value="all">Geral</option>
                <option value="betim">Betim</option>
                <option value="taguatinga">Taguatinga</option>
              </select>
              <span style={styles.liveIndicator}>
                <span style={styles.liveDot}></span>
                Ao Vivo
              </span>
              {ttsStatus === 'unsupported' && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: '700',
                    color: '#b45309',
                    backgroundColor: '#fef3c7',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '6px'
                  }}
                  title="O navegador interno desta TV não possui sintetizador de voz pt-BR"
                >
                  Sem voz local
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Relógio Digital em Alta Resolução */}
        <div style={styles.clockBox}>
          <div style={styles.timeDisplay}>{formattedHours}</div>
          <div style={styles.dateDisplay}>{formattedDate}</div>
        </div>

        {/* Controles do Painel */}
        <div style={styles.controlsBox}>
          <button
            type="button"
            onClick={handleToggleTips}
            style={{
              ...styles.controlBtn,
              borderColor: showTips ? '#86efac' : '#cbd5e1',
              backgroundColor: showTips ? '#f0fdf4' : '#f8fafc'
            }}
            title={showTips ? 'Ocultar frases educativas rotativas' : 'Exibir frases educativas rotativas'}
          >
            <Sparkles size={18} color={showTips ? '#16a34a' : '#64748b'} />
            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: showTips ? '#166534' : '#64748b' }}>
              Frases
            </span>
          </button>

          {showTips && (
            <button
              type="button"
              onClick={() => setIsTipsModalOpen(true)}
              style={{
                ...styles.controlBtn,
                borderColor: '#bbf7d0',
                backgroundColor: '#f0fdf4'
              }}
              title="Gerenciar Dicas Educativas"
            >
              <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#166534' }}>Dicas</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => unlockAudio(true)}
            style={{
              ...styles.controlBtn,
              backgroundColor: '#e0f2fe',
              borderColor: '#7dd3fc'
            }}
            title="Testar sino e voz na TV agora"
          >
            <Volume2 size={20} color="#0284c7" />
            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#0369a1' }}>Testar</span>
          </button>

          <button 
            type="button"
            onClick={audioUnlocked ? () => setAudioUnlocked(false) : () => unlockAudio(false)} 
            style={{
              ...styles.controlBtn,
              backgroundColor: audioUnlocked ? '#ecfdf5' : '#fef2f2',
              borderColor: audioUnlocked ? '#a7f3d0' : '#fecaca'
            }}
            title={audioUnlocked ? 'Som Ativo' : 'Ativar Áudio'}
          >
            {audioUnlocked ? <Volume2 size={22} color="#059669" /> : <VolumeX size={22} color="#dc2626" />}
            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: audioUnlocked ? '#059669' : '#dc2626' }}>
              {audioUnlocked ? 'Áudio' : 'Ativar'}
            </span>
          </button>

          <button 
            onClick={toggleFullscreen} 
            style={styles.controlBtn} 
            title="Tela Cheia"
          >
            {isFullscreen ? <Minimize size={22} color="#475569" /> : <Maximize size={22} color="#475569" />}
            <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#475569' }}>Tela</span>
          </button>

          {onExitPortal && (
            <button onClick={onExitPortal} style={styles.controlBtn} title="Sair">
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#64748b' }}>Sair</span>
            </button>
          )}
        </div>
      </header>

      {/* Banner Informativo se o áudio estiver bloqueado */}
      {!audioUnlocked && (
        <div style={styles.audioAlertBanner} onClick={() => unlockAudio(true)}>
          <Volume2 size={26} color="#ffffff" />
          <span>Pressione qualquer botão no controle ou toque aqui para ativar e testar som e voz na TV</span>
        </div>
      )}

      {/* Área Principal (Corpo do Painel) */}
      <main style={styles.mainGrid}>
        {/* Lado Esquerdo: Chamada Ativa, Última Chamada ou Carrossel de Dicas */}
        {(isCallActive && currentCall) || (!showTips && currentCall) ? (
          <section style={{
            ...styles.activeCallCard,
            borderColor: isCallActive ? (isFlashing ? '#0284c7' : '#38bdf8') : '#bae6fd',
            boxShadow: isFlashing 
              ? '0 0 50px rgba(2, 132, 199, 0.35), 0 20px 40px rgba(0, 0, 0, 0.1)' 
              : '0 20px 40px rgba(0, 0, 0, 0.08)'
          }}>
            <div style={styles.activeCallContent}>
              <div style={styles.callingBadgeRow}>
                <span style={{
                  ...styles.callingBadge,
                  backgroundColor: isCallActive ? '#dc2626' : '#0284c7',
                  boxShadow: isCallActive ? '0 4px 15px rgba(220, 38, 38, 0.35)' : '0 4px 12px rgba(2, 132, 199, 0.25)'
                }}>
                  <Radio size={20} />
                  {isCallActive ? 'CHAMANDO AGORA' : 'ÚLTIMA CHAMADA'}
                </span>
                {currentCall.callCount > 1 && (
                  <span style={styles.repeatBadge}>
                    {currentCall.callCount}ª Chamada
                  </span>
                )}
              </div>

              <div style={styles.patientNameWrapper}>
                <span style={styles.patientLabel}>PACIENTE</span>
                <h2 style={styles.patientNameText}>{currentCall.patientName}</h2>
              </div>

              <div style={styles.roomBox}>
                <div style={styles.roomBadgeHeader}>
                  <Building2 size={28} color="#ffffff" />
                  <span>CONSULTÓRIO / SALA</span>
                </div>
                <div style={styles.roomNameText}>
                  {currentCall.room || 'Consultório 1'}
                </div>
              </div>

              {currentCall.doctorName && (
                <div style={styles.doctorInfoRow}>
                  <Stethoscope size={24} color="#0284c7" />
                  <span>{currentCall.doctorName}</span>
                </div>
              )}
            </div>
          </section>
        ) : !showTips ? (
          <section style={{
            ...styles.activeCallCard,
            borderColor: '#e2e8f0',
            textAlign: 'center',
            alignItems: 'center'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{
                width: '84px',
                height: '84px',
                borderRadius: '22px',
                backgroundColor: '#e0f2fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Radio size={42} color="#0284c7" />
              </div>
              <h2 style={{ margin: 0, fontSize: 'clamp(1.8rem, 3vw, 2.8rem)', fontWeight: '900', color: '#0f172a' }}>
                Aguardando Chamada
              </h2>
              <p style={{ margin: 0, fontSize: '1.2rem', color: '#64748b', maxWidth: '520px', lineHeight: 1.5 }}>
                Assim que a recepção ou o médico chamar o próximo paciente na agenda, o nome e a sala aparecerão aqui automaticamente.
              </p>
            </div>
          </section>
        ) : (
          /* Carrossel de Dicas de Saúde (quando Frases está ativado) */
          <section 
            style={{
              ...styles.tipsCard,
              borderColor: categoryConfig.borderColor,
              background: categoryConfig.gradient,
              boxShadow: `0 20px 50px rgba(0, 0, 0, 0.06), 0 4px 15px ${categoryConfig.color}15`
            }}
            onMouseEnter={() => setIsCarouselPaused(true)}
            onMouseLeave={() => setIsCarouselPaused(false)}
          >
            {currentCall && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                backgroundColor: '#ffffff',
                border: '2px solid #0284c7',
                borderRadius: '14px',
                padding: '0.75rem 1.25rem',
                marginBottom: '1rem',
                flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <Radio size={18} color="#0284c7" />
                  <span style={{ fontSize: '0.8rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>
                    Última Chamada:
                  </span>
                  <strong style={{ fontSize: '1.15rem', color: '#0f172a' }}>{currentCall.patientName}</strong>
                </div>
                <span style={styles.historyRoomBadge}>{currentCall.room || 'Consultório 1'}</span>
              </div>
            )}
            {/* Barra Superior do Card com Categoria e Controles */}
            <div style={styles.tipCardHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  ...styles.categoryIconCircle,
                  backgroundColor: '#ffffff',
                  border: `2px solid ${categoryConfig.color}`,
                  boxShadow: `0 4px 12px ${categoryConfig.color}25`
                }}>
                  <CategoryIconComponent size={26} color={categoryConfig.color} />
                </div>
                <div>
                  <span style={{
                    ...styles.categoryPill,
                    color: categoryConfig.color,
                    backgroundColor: '#ffffff',
                    border: `1.5px solid ${categoryConfig.borderColor}`,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                  }}>
                    {categoryConfig.label}
                  </span>
                  <div style={styles.tipSequenceText}>
                    Orientação { (currentTipIndex % activeTips.length) + 1 } de { activeTips.length }
                  </div>
                </div>
              </div>

              <div style={styles.carouselNavGroup}>
                <button 
                  type="button" 
                  onClick={handlePrevTip} 
                  style={styles.carouselNavBtn}
                  title="Anterior"
                >
                  <ChevronLeft size={22} color="#475569" />
                </button>
                <button 
                  type="button" 
                  onClick={handleNextTip} 
                  style={styles.carouselNavBtn}
                  title="Próxima"
                >
                  <ChevronRight size={22} color="#475569" />
                </button>
              </div>
            </div>

            {/* Conteúdo Central da Dica */}
            <div style={styles.tipBody}>
              <h2 style={{
                ...styles.tipTitle,
                color: '#0f172a'
              }}>
                {currentTip?.title}
              </h2>
              <p style={styles.tipText}>
                {currentTip?.text}
              </p>
            </div>

            {/* Rodapé da Dica com Barra de Progresso e Assinatura */}
            <div style={styles.tipFooter}>
              <div style={styles.tipFooterRow}>
                <div style={styles.hospitalSignature}>
                  <Sparkles size={18} color={categoryConfig.color} />
                  <span>Espaço Saúde & Cuidado Renal • Equipe Multidisciplinar</span>
                </div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: '700' }}>
                  Aguarde a sua chamada no painel
                </span>
              </div>

              {/* Barra de Progresso do Slide */}
              <div style={styles.progressBarTrack}>
                <div 
                  style={{
                    ...styles.progressBarFill,
                    width: `${tipProgress}%`,
                    backgroundColor: categoryConfig.color,
                    boxShadow: `0 0 10px ${categoryConfig.color}80`
                  }}
                />
              </div>
            </div>
          </section>
        )}

        {/* Lado Direito: Histórico das Últimas Chamadas Claro */}
        <aside style={styles.historyCard}>
          <div style={styles.historyHeader}>
            <Clock size={24} color="#0284c7" />
            <h3 style={styles.historyTitle}>Últimas Chamadas</h3>
          </div>

          <div style={styles.historyList}>
            {historyCalls.length === 0 ? (
              <div style={styles.emptyHistoryText}>
                Nenhuma chamada anterior registrada hoje.
              </div>
            ) : (
              historyCalls.map((item, idx) => (
                <div key={item.id || idx} style={styles.historyItem}>
                  <div style={styles.historyItemTop}>
                    <span style={styles.historyItemName}>{item.patientName}</span>
                    <span style={styles.historyItemTime}>
                      {item.calledAt ? new Date(item.calledAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <div style={styles.historyItemBottom}>
                    <span style={styles.historyRoomBadge}>{item.room || 'Consultório'}</span>
                    {item.doctorName && (
                      <span style={styles.historyDocName}>{item.doctorName}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Rodapé Informativo */}
          <div style={styles.historyFooter}>
            <Sparkles size={18} color="#0284c7" />
            <span>Nex-Ai CLINIC • TV Corporativa Inteligente</span>
          </div>
        </aside>
      </main>

      {/* Modal de Gerenciamento das Dicas */}
      <TvTipsManagerModal 
        isOpen={isTipsModalOpen} 
        onClose={() => setIsTipsModalOpen(false)} 
      />
    </div>
  );
}

const styles = {
  tvContainer: {
    width: '100vw',
    height: '100vh',
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    fontFamily: '"Outfit", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    userSelect: 'none'
  },
  header: {
    height: '110px',
    backgroundColor: '#ffffff',
    borderBottom: '2px solid #e2e8f0',
    padding: '0 2.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)'
  },
  brandingBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem'
  },
  logoImg: {
    height: '65px',
    maxWidth: '180px',
    objectFit: 'contain'
  },
  logoFallback: {
    width: '58px',
    height: '58px',
    borderRadius: '12px',
    backgroundColor: '#0284c7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  clinicTitle: {
    margin: 0,
    fontSize: '1.75rem',
    fontWeight: '800',
    letterSpacing: '-0.02em',
    color: '#0f172a'
  },
  unitBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginTop: '0.25rem'
  },
  unitBadge: {
    fontSize: '0.85rem',
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    padding: '0.2rem 0.65rem',
    borderRadius: '6px',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    border: '1px solid #bae6fd'
  },
  liveIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#16a34a',
    textTransform: 'uppercase'
  },
  liveDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#16a34a',
    boxShadow: '0 0 8px #16a34a'
  },
  clockBox: {
    textAlign: 'center'
  },
  timeDisplay: {
    fontSize: '2.5rem',
    fontWeight: '900',
    letterSpacing: '0.04em',
    color: '#0284c7',
    fontVariantNumeric: 'tabular-nums'
  },
  dateDisplay: {
    fontSize: '0.95rem',
    color: '#64748b',
    textTransform: 'capitalize',
    marginTop: '-0.2rem',
    fontWeight: '600'
  },
  controlsBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  controlBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1rem',
    borderRadius: '10px',
    backgroundColor: '#f8fafc',
    border: '1px solid #cbd5e1',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
  },
  audioAlertBanner: {
    backgroundColor: '#0284c7',
    color: '#ffffff',
    padding: '0.75rem 2rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
    fontSize: '1.1rem',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 15px rgba(2, 132, 199, 0.3)'
  },
  mainGrid: {
    flex: 1,
    display: 'grid',
    gridTemplateColumns: '1fr 420px',
    gap: '2rem',
    padding: '2rem 2.5rem',
    height: 'calc(100vh - 110px)'
  },
  activeCallCard: {
    backgroundColor: '#ffffff',
    borderRadius: '24px',
    border: '3.5px solid #0284c7',
    padding: '3rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    position: 'relative',
    transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.08)'
  },
  activeCallContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem'
  },
  callingBadgeRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  callingBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.6rem',
    backgroundColor: '#dc2626',
    color: '#ffffff',
    fontSize: '1.25rem',
    fontWeight: '900',
    letterSpacing: '0.1em',
    padding: '0.6rem 1.4rem',
    borderRadius: '100px',
    boxShadow: '0 4px 15px rgba(220, 38, 38, 0.35)'
  },
  repeatBadge: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    border: '1.5px solid #0284c7',
    fontSize: '1rem',
    fontWeight: '800',
    padding: '0.4rem 1rem',
    borderRadius: '100px'
  },
  patientNameWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  patientLabel: {
    fontSize: '1.2rem',
    fontWeight: '800',
    letterSpacing: '0.15em',
    color: '#64748b'
  },
  patientNameText: {
    margin: 0,
    fontSize: 'clamp(2.5rem, 5vw, 4.5rem)',
    fontWeight: '900',
    color: '#0f172a',
    lineHeight: 1.1,
    letterSpacing: '-0.02em'
  },
  roomBox: {
    backgroundColor: '#0284c7',
    borderRadius: '20px',
    padding: '1.75rem 2.5rem',
    boxShadow: '0 10px 25px rgba(2, 132, 199, 0.3)',
    border: '1px solid rgba(255, 255, 255, 0.3)'
  },
  roomBadgeHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.1rem',
    fontWeight: '800',
    letterSpacing: '0.1em',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: '0.5rem'
  },
  roomNameText: {
    fontSize: 'clamp(2.5rem, 4.5vw, 3.8rem)',
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: '0.02em',
    textTransform: 'uppercase'
  },
  doctorInfoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    fontSize: '1.5rem',
    fontWeight: '800',
    color: '#334155'
  },

  /* Tips Card Styles (Tons Claros) */
  tipsCard: {
    borderRadius: '24px',
    border: '2.5px solid',
    padding: '3rem',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative',
    transition: 'all 0.5s ease',
    overflow: 'hidden'
  },
  tipCardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  categoryIconCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  categoryPill: {
    display: 'inline-block',
    padding: '0.35rem 0.9rem',
    borderRadius: '100px',
    fontSize: '1rem',
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: '0.08em'
  },
  tipSequenceText: {
    fontSize: '0.85rem',
    color: '#64748b',
    fontWeight: '700',
    marginTop: '0.2rem'
  },
  carouselNavGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  carouselNavBtn: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: '#ffffff',
    border: '1.5px solid #cbd5e1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 2px 4px rgba(0,0,0,0.04)'
  },
  tipBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    margin: 'auto 0'
  },
  tipTitle: {
    margin: 0,
    fontSize: 'clamp(2.2rem, 3.8vw, 3.5rem)',
    fontWeight: '900',
    lineHeight: 1.15,
    letterSpacing: '-0.02em'
  },
  tipText: {
    margin: 0,
    fontSize: 'clamp(1.3rem, 2.2vw, 1.95rem)',
    color: '#334155',
    lineHeight: 1.55,
    fontWeight: '500',
    maxWidth: '94%'
  },
  tipFooter: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem'
  },
  tipFooterRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '0.75rem'
  },
  hospitalSignature: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    fontSize: '1rem',
    fontWeight: '800',
    color: '#475569'
  },
  progressBarTrack: {
    width: '100%',
    height: '7px',
    backgroundColor: '#e2e8f0',
    borderRadius: '100px',
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    borderRadius: '100px',
    transition: 'width 0.1s linear'
  },

  /* History Aside Styles (Tons Claros) */
  historyCard: {
    backgroundColor: '#ffffff',
    borderRadius: '24px',
    border: '2px solid #e2e8f0',
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.04)'
  },
  historyHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    paddingBottom: '1.25rem',
    borderBottom: '1.5px solid #f1f5f9',
    marginBottom: '1.25rem'
  },
  historyTitle: {
    margin: 0,
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#0f172a'
  },
  historyList: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.85rem',
    overflowY: 'auto'
  },
  emptyHistoryText: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: '1rem',
    marginTop: '2rem'
  },
  historyItem: {
    backgroundColor: '#f8fafc',
    borderRadius: '16px',
    padding: '1.1rem 1.25rem',
    border: '1.5px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    transition: 'transform 0.2s ease',
    boxShadow: '0 2px 5px rgba(0,0,0,0.02)'
  },
  historyItemTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  historyItemName: {
    fontSize: '1.2rem',
    fontWeight: '800',
    color: '#0f172a'
  },
  historyItemTime: {
    fontSize: '0.95rem',
    fontWeight: '800',
    color: '#0284c7',
    fontVariantNumeric: 'tabular-nums'
  },
  historyItemBottom: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap'
  },
  historyRoomBadge: {
    fontSize: '0.85rem',
    fontWeight: '800',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '0.2rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid #bae6fd'
  },
  historyDocName: {
    fontSize: '0.9rem',
    color: '#64748b',
    fontWeight: '600'
  },
  historyFooter: {
    marginTop: 'auto',
    paddingTop: '1.25rem',
    borderTop: '1.5px solid #f1f5f9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    color: '#64748b',
    fontWeight: '700'
  }
};
