import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2, Sparkles, FileText, Layers } from 'lucide-react';

export default function VisualSlideDeck({ slides = [], textContent = '', onAllViewedChange }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [visitedSlides, setVisitedSlides] = useState(() => new Set([0]));
  const [showTextSummary, setShowTextSummary] = useState(false);

  const allVisited = slides.length > 0 && visitedSlides.size >= slides.length;

  useEffect(() => {
    if (onAllViewedChange) {
      onAllViewedChange(allVisited);
    }
  }, [allVisited, onAllViewedChange]);

  if (!slides || slides.length === 0) return null;

  const activeSlide = slides[currentIdx] || slides[0];
  const progressPct = Math.round(((currentIdx + 1) / slides.length) * 100);

  const goToSlide = (idx) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    setCurrentIdx(clamped);
    setVisitedSlides(prev => {
      const next = new Set(prev);
      next.add(clamped);
      return next;
    });
  };

  return (
    <div style={styles.wrapper}>
      {/* Barra Superior do Carrossel */}
      <div style={styles.topBar}>
        <div style={styles.deckLabel}>
          <Layers size={16} color="#0891b2" />
          <span>Apresentação Visual</span>
        </div>
        <div style={styles.counterGroup}>
          {allVisited ? (
            <span style={styles.completedPill}>
              <CheckCircle2 size={13} />
              <span>Todos os slides vistos</span>
            </span>
          ) : (
            <span style={styles.pendingPill}>
              {visitedSlides.size}/{slides.length} vistos
            </span>
          )}
          <span style={styles.slideCounter}>
            Slide {currentIdx + 1} de {slides.length}
          </span>
        </div>
      </div>

      {/* Barra de Progresso */}
      <div style={styles.progressTrack}>
        <div style={{ ...styles.progressFill, width: `${progressPct}%` }} />
      </div>

      {/* Cartão Principal do Slide */}
      <div style={styles.slideCard}>
        {activeSlide.imageUrl && (
          <div style={styles.imageFrame}>
            <img
              src={activeSlide.imageUrl}
              alt={activeSlide.title}
              style={styles.slideImage}
            />
          </div>
        )}

        <div style={styles.slideBody}>
          {activeSlide.badge && (
            <span style={styles.slideBadge}>{activeSlide.badge}</span>
          )}
          <h3 style={styles.slideTitle}>{activeSlide.title}</h3>
          {activeSlide.subtitle && (
            <p style={styles.slideSubtitle}>{activeSlide.subtitle}</p>
          )}

          {activeSlide.points && activeSlide.points.length > 0 && (
            <div style={styles.pointsGrid}>
              {activeSlide.points.map((pt, idx) => (
                <div key={idx} style={styles.pointCard}>
                  <div style={styles.pointIcon}>
                    <CheckCircle2 size={17} color="#0891b2" />
                  </div>
                  <div>
                    <span style={styles.pointLabel}>{pt.label}</span>
                    <p style={styles.pointText}>{pt.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeSlide.highlight && (
            <div style={styles.highlightBox}>
              <Sparkles size={16} color="#0891b2" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{activeSlide.highlight}</span>
            </div>
          )}
        </div>
      </div>

      {/* Navegação Inferior */}
      <div style={styles.navFooter}>
        <button
          type="button"
          onClick={() => goToSlide(currentIdx - 1)}
          disabled={currentIdx === 0}
          style={{
            ...styles.navBtn,
            ...(currentIdx === 0 ? styles.navBtnDisabled : {})
          }}
        >
          <ChevronLeft size={18} />
          <span>Anterior</span>
        </button>

        <div style={styles.dotsRow}>
          {slides.map((s, idx) => {
            const isCurrent = idx === currentIdx;
            const isSeen = visitedSlides.has(idx);
            return (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => goToSlide(idx)}
                title={`Ir para Slide ${idx + 1}`}
                style={{
                  ...styles.dot,
                  ...(isCurrent ? styles.dotActive : isSeen ? styles.dotSeen : {})
                }}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => goToSlide(currentIdx + 1)}
          disabled={currentIdx === slides.length - 1}
          style={{
            ...styles.navBtnPrimary,
            ...(currentIdx === slides.length - 1 ? styles.navBtnDisabled : {})
          }}
        >
          <span>Próximo</span>
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Resumo em texto recolhível */}
      {textContent && (
        <div style={styles.summaryToggleWrap}>
          <button
            type="button"
            onClick={() => setShowTextSummary(prev => !prev)}
            style={styles.summaryToggleBtn}
          >
            <FileText size={14} />
            <span>{showTextSummary ? 'Ocultar resumo' : 'Ver resumo'}</span>
          </button>

          {showTextSummary && (
            <div style={styles.summaryBox}>
              {textContent.split('\n').map((line, idx) => {
                if (line.startsWith('### ')) {
                  return <h4 key={idx} style={styles.sumH4}>{line.replace('### ', '')}</h4>;
                }
                if (line.startsWith('- ')) {
                  return <li key={idx} style={styles.sumLi}>{line.replace('- ', '')}</li>;
                }
                if (!line.trim()) return <br key={idx} />;
                return <p key={idx} style={styles.sumP}>{line}</p>;
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    marginBottom: '1.25rem'
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  deckLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: '#0f172a'
  },
  counterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  completedPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: '#dcfce7',
    color: '#15803d',
    fontSize: '0.72rem',
    fontWeight: 700,
    padding: '0.2rem 0.55rem',
    borderRadius: '999px'
  },
  pendingPill: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    color: '#b45309',
    fontSize: '0.72rem',
    fontWeight: 700,
    padding: '0.2rem 0.55rem',
    borderRadius: '999px'
  },
  slideCounter: {
    fontSize: '0.78rem',
    fontWeight: 700,
    color: '#0891b2',
    backgroundColor: '#ecfeff',
    border: '1px solid #bae6fd',
    padding: '0.2rem 0.6rem',
    borderRadius: '999px'
  },
  progressTrack: {
    width: '100%',
    height: '6px',
    backgroundColor: '#e2e8f0',
    borderRadius: '999px',
    overflow: 'hidden',
    marginBottom: '0.9rem'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #0891b2, #10b981)',
    transition: 'width 0.25s ease'
  },
  slideCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '14px',
    overflow: 'hidden',
    boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)'
  },
  imageFrame: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0',
    overflow: 'hidden'
  },
  slideImage: {
    width: '100%',
    height: 'auto',
    maxHeight: '360px',
    objectFit: 'cover',
    display: 'block'
  },
  slideBody: {
    padding: '1.25rem'
  },
  slideBadge: {
    display: 'inline-block',
    fontSize: '0.7rem',
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: '#0891b2',
    marginBottom: '0.35rem'
  },
  slideTitle: {
    margin: '0 0 0.35rem 0',
    fontSize: '1.18rem',
    fontWeight: 800,
    color: '#0f172a',
    lineHeight: 1.25
  },
  slideSubtitle: {
    margin: '0 0 1rem 0',
    fontSize: '0.86rem',
    color: '#64748b',
    lineHeight: 1.4
  },
  pointsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    marginBottom: '1rem'
  },
  pointCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '0.7rem 0.85rem'
  },
  pointIcon: {
    marginTop: '2px',
    flexShrink: 0
  },
  pointLabel: {
    display: 'block',
    fontSize: '0.85rem',
    fontWeight: 800,
    color: '#0f172a',
    marginBottom: '0.15rem'
  },
  pointText: {
    margin: 0,
    fontSize: '0.83rem',
    color: '#475569',
    lineHeight: 1.45
  },
  highlightBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.6rem',
    backgroundColor: '#f0fdfa',
    border: '1px solid #99f6e4',
    borderRadius: '10px',
    padding: '0.8rem 0.95rem',
    fontSize: '0.85rem',
    fontWeight: 700,
    color: '#0f172a',
    lineHeight: 1.45
  },
  navFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '0.9rem',
    gap: '0.5rem'
  },
  navBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    color: '#334155',
    borderRadius: '8px',
    padding: '0.5rem 0.9rem',
    fontSize: '0.82rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  navBtnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.3rem',
    backgroundColor: '#0891b2',
    border: 'none',
    color: '#ffffff',
    borderRadius: '8px',
    padding: '0.52rem 0.95rem',
    fontSize: '0.82rem',
    fontWeight: 700,
    cursor: 'pointer'
  },
  navBtnDisabled: {
    opacity: 0.45,
    cursor: 'not-allowed'
  },
  dotsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    flexWrap: 'wrap',
    justifyContent: 'center'
  },
  dot: {
    width: '9px',
    height: '9px',
    borderRadius: '50%',
    border: 'none',
    padding: 0,
    backgroundColor: '#cbd5e1',
    cursor: 'pointer'
  },
  dotSeen: {
    backgroundColor: '#99f6e4'
  },
  dotActive: {
    width: '22px',
    borderRadius: '999px',
    backgroundColor: '#0891b2'
  },
  summaryToggleWrap: {
    marginTop: '0.85rem',
    textAlign: 'center'
  },
  summaryToggleBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    backgroundColor: 'transparent',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.35rem 0.75rem',
    fontSize: '0.78rem',
    fontWeight: 600,
    color: '#475569',
    cursor: 'pointer'
  },
  summaryBox: {
    marginTop: '0.75rem',
    textAlign: 'left',
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '1rem',
    fontSize: '0.86rem',
    color: '#334155',
    lineHeight: 1.55
  },
  sumH4: {
    margin: '0.8rem 0 0.35rem 0',
    fontSize: '0.94rem',
    fontWeight: 800,
    color: '#0f172a'
  },
  sumLi: {
    marginLeft: '1.1rem',
    marginBottom: '0.25rem'
  },
  sumP: {
    margin: '0.35rem 0'
  }
};
