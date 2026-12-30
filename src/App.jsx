import React, { useState, useEffect } from 'react';
import { authService } from './firebase';
import Login from './components/Login';
import Navbar from './components/Navbar';
import QualityPanel from './components/QualityPanel';
import ModuleSelector from './components/ModuleSelector';
import ReceptionPanel from './components/ReceptionPanel';
import ClinicalPanel from './components/ClinicalPanel';
import StockPanel from './components/StockPanel';
import HRPanel from './components/HRPanel';
import FinancePanel from './components/FinancePanel';
import ConfigPanel from './components/ConfigPanel';
import PurchasingPanel from './components/PurchasingPanel';
import CalendarPanel from './components/CalendarPanel';
import CarePanel from './components/CarePanel';
import TechnicianPanel from './components/TechnicianPanel';
import ApacBillingPanel from './components/ApacBillingPanel';
import MaintenancePanel from './components/MaintenancePanel';
import SesmtDashboard from './components/sesmt/SesmtDashboard';
import AssistPanel from './components/AssistPanel';
import MedicalPanel from './components/MedicalPanel';
import ReusePanel from './components/reuse/ReusePanel';
import MultiPanel from './components/multi/MultiPanel';
import CommissionsPanel from './components/commissions/CommissionsPanel';
import SocialAnamnesePublicPortal from './components/multi/SocialAnamnesePublicPortal';
import NutritionAnamnesePublicPortal from './components/multi/NutritionAnamnesePublicPortal';
import NutritionTrsPublicPortal from './components/multi/NutritionTrsPublicPortal';
import PsychologyAnamnesePublicPortal from './components/multi/PsychologyAnamnesePublicPortal';
import SupplierQuotePortal from './components/purchasing/SupplierQuotePortal';
import MachineTicketPortal from './components/maintenance/MachineTicketPortal';
import ITPublicTicketPortal from './components/maintenance/ITPublicTicketPortal';
import TvCallPanel from './components/tv/TvCallPanel';
import EmployeeTrainingPortal from './components/training/EmployeeTrainingPortal';
import CertificateVerifyPortal from './components/training/CertificateVerifyPortal';
import EmployeeMealPortal from './components/multi/food/EmployeeMealPortal';
import { initTheme } from './utils/themeManager';
import ErrorBoundary from './components/ErrorBoundary';
import ModuleGuideModal from './components/common/ModuleGuideModal';
import { UnitProvider } from './contexts/UnitContext';
import { clearPersistedNavigation } from './hooks/usePersistedTab';
import { hasUserModuleAccess } from './utils/moduleAccess';
import { DEFAULT_USER_PROFILES } from './services/firebase/authService';

const VALID_MODULES = new Set([
  'selector', 'assist', 'medical', 'reception', 'clinical', 'stock',
  'maintenance', 'quality', 'hr', 'finance', 'apac', 'calendar',
  'purchasing', 'requisitions', 'care', 'config', 'sesmt', 'reuse',
  'multi', 'commissions'
]);

const getInitialModule = () => {
  try {
    const saved = window.sessionStorage?.getItem('nexa_active_module');
    if (saved && VALID_MODULES.has(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'selector';
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentModule, setCurrentModule] = useState(getInitialModule); // 'selector' | 'quality' | 'reception' | ...
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const handleSelectModule = React.useCallback((modId) => {
    const safeMod = modId && VALID_MODULES.has(modId) ? modId : 'selector';
    setCurrentModule(safeMod);
    try {
      if (window.sessionStorage) {
        window.sessionStorage.setItem('nexa_active_module', safeMod);
        if (user) {
          const userKey = String(user.uid || user.email || '').toLowerCase();
          if (userKey) window.sessionStorage.setItem('nexa_active_module_user', userKey);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  // Verificação de Acesso Público de Fornecedor via Token, QR Code de Manutenção ou Painel TV
  const urlParams = new URLSearchParams(window.location.search);
  const pathname = (window.location.pathname || '').toLowerCase();
  const hash = (window.location.hash || '').toLowerCase();

  const quoteToken = urlParams.get('token') || urlParams.get('cotacao');
  const qrMachineId = urlParams.get('chamado_equipamento') || urlParams.get('eq') || urlParams.get('chamado');
  const isITPortalPath =
    pathname === '/ti' || pathname.startsWith('/ti/') ||
    pathname === '/suporte' || pathname.startsWith('/suporte/') ||
    pathname === '/chamado-ti' || pathname.startsWith('/chamado-ti') ||
    hash === '#ti' || hash.startsWith('#ti') || hash.includes('suporte-ti');
  const itPortalAsset = isITPortalPath
    ? (urlParams.get('ativo') || urlParams.get('ti_ativo') || '')
    : (urlParams.get('ti_ativo') || '');
  const itPortalProtocol = urlParams.get('protocolo') || '';
  const itPortalEval = urlParams.get('avaliar') || '';
  const isITPublicPortal = isITPortalPath || urlParams.has('chamado_ti') || urlParams.has('ti_ativo') || Boolean(itPortalEval);
  const trainingId = urlParams.get('treinamento') || urlParams.get('training') || 
    (pathname.startsWith('/treinamento/') ? pathname.split('/')[2] : null);
  const certificateId = urlParams.get('certificado') || urlParams.get('cert') || 
    (pathname.startsWith('/certificado/') ? pathname.split('/')[2] : null);
  const isNutritionTrsPath = pathname === '/trs' || pathname.startsWith('/trs/') ||
    pathname === '/nutricao-trs' || pathname.startsWith('/nutricao-trs') ||
    pathname === '/anamnese-trs' || pathname.startsWith('/anamnese-trs') ||
    hash.includes('trs');
  const nutritionTrsParam = urlParams.get('anamnese_trs') || urlParams.get('trs_form') ||
    (urlParams.has('trs') ? 'novo' : null) ||
    (isNutritionTrsPath ? 'novo' : null);
  const isNutritionPath = !isNutritionTrsPath && (
    pathname === '/nutricao' || pathname.startsWith('/nutricao/') ||
    pathname === '/nutri' || pathname.startsWith('/nutri/') ||
    pathname === '/anamnese-nutricao' || pathname.startsWith('/anamnese-nutricao') ||
    hash.includes('nutricao')
  );
  const nutritionAnamneseParam = !nutritionTrsParam ? (
    urlParams.get('anamnese_nutricao') || urlParams.get('nutricao_form') ||
    (urlParams.has('nutricao') ? 'novo' : null) ||
    (isNutritionPath ? 'novo' : null)
  ) : null;
  const isPsychologyPath = !isNutritionTrsPath && !isNutritionPath && (
    pathname === '/psicologia' || pathname.startsWith('/psicologia/') ||
    pathname === '/psico' || pathname.startsWith('/psico/') ||
    pathname === '/anamnese-psicologia' || pathname.startsWith('/anamnese-psicologia') ||
    hash.includes('psicologia')
  );
  const psychologyAnamneseParam = (!nutritionTrsParam && !nutritionAnamneseParam) ? (
    urlParams.get('anamnese_psicologia') || urlParams.get('psicologia_form') ||
    (urlParams.has('psicologia') ? 'novo' : null) ||
    (isPsychologyPath ? 'novo' : null)
  ) : null;
  const isSocialPath = !isNutritionTrsPath && !isNutritionPath && !isPsychologyPath && (
    pathname === '/social' || pathname.startsWith('/social/') ||
    pathname === '/anamnese' || pathname.startsWith('/anamnese') ||
    hash.includes('social') || hash.includes('anamnese')
  );
  const socialAnamneseParam = (!nutritionTrsParam && !nutritionAnamneseParam && !psychologyAnamneseParam) ? (
    urlParams.get('anamnese_social') || urlParams.get('social_form') ||
    (urlParams.has('social') ? 'novo' : null) ||
    (isSocialPath ? 'novo' : null)
  ) : null;
  const isMealPortal = pathname === '/portal' || pathname.startsWith('/portal/') ||
    pathname === '/marmita' || pathname === '/marmitas' || pathname.startsWith('/marmita') || 
    hash.includes('portal') || hash.includes('marmita') || hash.includes('refeicao') ||
    urlParams.has('portal') || urlParams.has('marmita') || urlParams.has('refeicao');

  // Detecção flexível e universal do Painel da TV (suporta /tv, /tv/betim, hash #tv ou query ?painel_tv=1)
  const isTvPath = pathname === '/tv' || pathname.startsWith('/tv/') || pathname.includes('painel_tv') || pathname.includes('painel-tv') || pathname.includes('chamada_tv');
  const isTvHash = hash.includes('tv') || hash.includes('painel');
  const isTvQuery = urlParams.has('painel_tv') || urlParams.has('tv') || urlParams.get('painel') === 'tv' || urlParams.has('chamada_tv');
  const isTvPanel = isTvPath || isTvHash || isTvQuery;

  // Identificação automática da filial da TV (/tv/betim, /tv/taguatinga, ?unidade=betim)
  let tvUnit = urlParams.get('unidade') || urlParams.get('unit');
  if (!tvUnit && urlParams.get('tv') && urlParams.get('tv') !== '1' && urlParams.get('tv') !== 'true') {
    tvUnit = urlParams.get('tv');
  }
  if (!tvUnit) {
    if (pathname.includes('taguatinga') || hash.includes('taguatinga') || pathname.includes('/tag') || hash.includes('/tag')) {
      tvUnit = 'taguatinga';
    } else if (pathname.includes('betim') || hash.includes('betim') || pathname.includes('/btm') || hash.includes('/btm')) {
      tvUnit = 'betim';
    } else if (pathname.includes('geral') || pathname.includes('all') || hash.includes('all')) {
      tvUnit = 'all';
    }
  }

  useEffect(() => {
    let isMounted = true;
    initTheme();
    
    // Safety fallback: Release loading screen after 3.5s if Auth is delayed/offline
    const authTimer = setTimeout(() => {
      if (isMounted) {
        setLoading(prev => {
          if (prev) {
            console.warn('Auth loading timeout reached - unlocking UI screen.');
            return false;
          }
          return prev;
        });
      }
    }, 3500);

    // Listen to Auth changes (Mock or Firebase real)
    const unsubscribe = authService.onAuthChange((currentUser) => {
      if (isMounted) {
        clearTimeout(authTimer);
        setUser(currentUser);
        setLoading(false);
        
        if (!currentUser) {
          setCurrentPage('dashboard');
          return;
        }

        try {
          const currentUserKey = String(currentUser.uid || currentUser.email || '').toLowerCase();
          const savedUserKey = window.sessionStorage?.getItem('nexa_active_module_user');
          const savedMod = window.sessionStorage?.getItem('nexa_active_module');
          if (savedUserKey && currentUserKey && savedUserKey !== currentUserKey) {
            clearPersistedNavigation();
            setCurrentModule('selector');
          } else if (savedMod && savedMod !== 'selector' && currentUserKey) {
            window.sessionStorage?.setItem('nexa_active_module_user', currentUserKey);
          }
        } catch {
          // ignore storage errors
        }
      }
    });

    const loadBranding = async () => {
      try {
        const { dbService } = await import('./firebase');
        const settings = await dbService.getTenantSettings();
        if (settings && settings.themeColor) {
          document.documentElement.style.setProperty('--primary-color', settings.themeColor);
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadBranding();

    window.addEventListener('tenant-branding-changed', loadBranding);

    const handleUserProfileUpdated = (event) => {
      const updated = event?.detail;
      if (!updated) return;
      setUser(prev => {
        if (!prev) return prev;
        const sameUid = updated.uid && prev.uid && updated.uid === prev.uid;
        const sameEmail = updated.email && prev.email && updated.email.toLowerCase() === prev.email.toLowerCase();
        if (!sameUid && !sameEmail) return prev;
        const merged = { ...prev, ...updated };
        try {
          localStorage.setItem('nexa_custom_session', JSON.stringify(merged));
        } catch (_) {}
        return merged;
      });
    };
    window.addEventListener('user-profile-updated', handleUserProfileUpdated);

    return () => {
      isMounted = false;
      clearTimeout(authTimer);
      unsubscribe();
      window.removeEventListener('tenant-branding-changed', loadBranding);
      window.removeEventListener('user-profile-updated', handleUserProfileUpdated);
    };
  }, []);

  useEffect(() => {
    if (!user || currentModule === 'selector') return;
    let isMounted = true;
    const verifyAccess = async () => {
      try {
        const { dbService } = await import('./firebase');
        const list = dbService.getUserProfiles ? await dbService.getUserProfiles() : [];
        const profiles = list && list.length > 0 ? list : DEFAULT_USER_PROFILES;
        const freshUser = (dbService.getUserByUid && (user.uid || user.email))
          ? await dbService.getUserByUid(user.uid, user.email).catch(() => null)
          : null;
        const effectiveUser = freshUser ? { ...user, ...freshUser } : user;
        if (isMounted && !hasUserModuleAccess(effectiveUser, profiles, currentModule)) {
          handleSelectModule('selector');
        }
      } catch {
        if (isMounted && !hasUserModuleAccess(user, DEFAULT_USER_PROFILES, currentModule)) {
          handleSelectModule('selector');
        }
      }
    };
    verifyAccess();
    return () => { isMounted = false; };
  }, [user?.uid, user?.email, user?.role, currentModule, handleSelectModule]);

  // Se o link acessado for do portal do fornecedor, renderiza direto
  if (quoteToken) {
    return (
      <SupplierQuotePortal 
        token={quoteToken} 
        onExitPortal={() => {
          window.location.href = window.location.origin;
        }} 
      />
    );
  }

  // Se o link acessado for de abertura de chamado de manutenção via QR Code da máquina
  if (qrMachineId) {
    return (
      <MachineTicketPortal
        equipmentId={qrMachineId}
        onExitPortal={() => {
          window.location.href = window.location.origin;
        }}
      />
    );
  }

  // Se o link acessado for do portal público de chamados de T.I. (/ti, /suporte, ?avaliar=...)
  if (isITPublicPortal) {
    return (
      <ErrorBoundary>
        <ITPublicTicketPortal
          initialAssetCode={itPortalAsset}
          initialProtocol={itPortalProtocol}
          initialEvalCode={itPortalEval}
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }}
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for do Painel TV da sala de espera (Smart TV)
  if (isTvPanel) {
    return (
      <ErrorBoundary>
        <TvCallPanel 
          unitId={tvUnit || urlParams.get('unidade') || urlParams.get('unit')}
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for do portal de treinamento do colaborador (link/QR Code público)
  if (trainingId) {
    return (
      <ErrorBoundary>
        <EmployeeTrainingPortal 
          trainingId={trainingId} 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for de validação pública de certificado (QR Code do certificado)
  if (certificateId) {
    return (
      <ErrorBoundary>
        <CertificateVerifyPortal 
          certificateId={certificateId} 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for da Ficha de Anamnese Nutricional – TRS (/trs)
  if (nutritionTrsParam) {
    return (
      <ErrorBoundary>
        <NutritionTrsPublicPortal 
          patientId={nutritionTrsParam} 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for do formulário de Avaliação Nutricional (/nutricao)
  if (nutritionAnamneseParam) {
    return (
      <ErrorBoundary>
        <NutritionAnamnesePublicPortal 
          patientId={nutritionAnamneseParam} 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for do formulário de Avaliação Psicológica (/psicologia)
  if (psychologyAnamneseParam) {
    return (
      <ErrorBoundary>
        <PsychologyAnamnesePublicPortal 
          patientId={psychologyAnamneseParam} 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for do formulário de Anamnese Social enviado ao paciente
  if (socialAnamneseParam) {
    return (
      <ErrorBoundary>
        <SocialAnamnesePublicPortal 
          patientId={socialAnamneseParam} 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  // Se o link acessado for do portal de marmitas / refeições do colaborador
  if (isMealPortal) {
    return (
      <ErrorBoundary>
        <EmployeeMealPortal 
          onExitPortal={() => {
            window.location.href = window.location.origin;
          }} 
        />
      </ErrorBoundary>
    );
  }

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={{ marginTop: '1rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
          Carregando Nex-Ai CLINIC...
        </p>
      </div>
    );
  }

  // Auth Guard Guard
  if (!user) {
    return <Login onLoginSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  // If authenticated but no module selected, show selector
  if (currentModule === 'selector') {
    return (
      <UnitProvider currentUser={user}>
        <ModuleSelector user={user} onSelectModule={handleSelectModule} />
      </UnitProvider>
    );
  }

  // Simple Router based on state
  const renderContent = () => {
    switch (currentModule) {
      case 'assist':
        return <ErrorBoundary><AssistPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'reception':
        return <ErrorBoundary><ReceptionPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'clinical':
        return <ErrorBoundary><ClinicalPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'stock':
        return <ErrorBoundary><StockPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'maintenance':
        return <ErrorBoundary><MaintenancePanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'hr':
        return <ErrorBoundary><HRPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'finance':
        return <ErrorBoundary><FinancePanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'purchasing':
        return <ErrorBoundary><PurchasingPanel currentUser={user} /></ErrorBoundary>;
      case 'calendar':
        return <ErrorBoundary><CalendarPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'config':
        return <ErrorBoundary><ConfigPanel currentUser={user} /></ErrorBoundary>;
      case 'requisitions':
      case 'care':
        return <ErrorBoundary><CarePanel currentUser={user} /></ErrorBoundary>;
      case 'apac':
        return <ErrorBoundary><ApacBillingPanel currentUser={user} /></ErrorBoundary>;
      case 'sesmt':
        return <ErrorBoundary><SesmtDashboard currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'medical':
        return <ErrorBoundary><MedicalPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} onBack={() => handleSelectModule('selector')} /></ErrorBoundary>;
      case 'reuse':
        return <ErrorBoundary><ReusePanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'multi':
        return <ErrorBoundary><MultiPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'commissions':
        return <ErrorBoundary><CommissionsPanel currentUser={user} isReportsOpen={isReportsOpen} setIsReportsOpen={setIsReportsOpen} /></ErrorBoundary>;
      case 'quality':
      default:
        return (
          <ErrorBoundary>
            <QualityPanel 
              currentUser={user} 
              isReportsOpen={isReportsOpen} 
              setIsReportsOpen={setIsReportsOpen} 
            />
          </ErrorBoundary>
        );
    }
  };

  return (
    <UnitProvider currentUser={user}>
      <div className="app-container">
        {/* Navigation bar */}
        <Navbar 
          user={user} 
          currentPage={currentPage} 
          setCurrentPage={setCurrentPage} 
          currentModule={currentModule}
          setCurrentModule={handleSelectModule}
          setIsReportsOpen={setIsReportsOpen}
          setIsGuideOpen={setIsGuideOpen}
        />

        {/* Main body content area */}
        <main className="main-content">
          {renderContent()}
        </main>

        {/* Module Guide Modal */}
        {isGuideOpen && (
          <ModuleGuideModal 
            moduleId={currentModule} 
            onClose={() => setIsGuideOpen(false)} 
          />
        )}

        {/* Footer copyright */}
        <footer style={styles.footer}>
          <div style={styles.footerContainer}>
            <span>© {new Date().getFullYear()} NexaCLINIC & NexaINDEX. Plataforma Integrada de Gestão Hospitalar.</span>
            <span style={styles.footerVersion}>v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0'}</span>
          </div>
        </footer>
      </div>
    </UnitProvider>
  );
}

const styles = {
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: 'var(--bg-color)',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid var(--border-color)',
    borderTopColor: 'var(--primary-color)',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  footer: {
    backgroundColor: 'var(--card-bg, #ffffff)',
    borderTop: '1px solid var(--border-color)',
    padding: '1.25rem 0',
    marginTop: 'auto',
  },
  footerContainer: {
    maxWidth: 'var(--max-width)',
    margin: '0 auto',
    padding: '0 1.5rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
  footerVersion: {
    fontStyle: 'italic',
    fontWeight: '500',
  }
};

// Add raw keyframe animations
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.type = 'text/css';
  style.innerHTML = `
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}
