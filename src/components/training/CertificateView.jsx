import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import jsPDF from 'jspdf';
import { Award, Download, Printer, CheckCircle2, ShieldCheck, Calendar, Clock, X, ExternalLink } from 'lucide-react';

export const ADMIN_MANAGER_SIGNER = {
  name: 'Janaína Soares',
  role: 'Gerente Administrativa — Unidade Betim'
};

/**
 * Gera Data URL PNG transparente de alta resolução com a assinatura manuscrita de Janaína Soares
 * para incorporação direta no documento PDF (jsPDF).
 */
export function createJanainaSignatureDataUrl() {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(2, 2); // 360x110 lógico em 2x DPI
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Traço principal caneta-tinteiro ("Janaína Soares")
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  // J estilizado + subida
  ctx.moveTo(42, 28);
  ctx.bezierCurveTo(58, 20, 82, 18, 86, 24);
  ctx.bezierCurveTo(72, 26, 66, 56, 56, 80);
  ctx.bezierCurveTo(48, 98, 28, 96, 30, 82);
  ctx.bezierCurveTo(32, 70, 56, 62, 78, 58);
  // "anaína" cursivo fluido
  ctx.bezierCurveTo(84, 48, 96, 48, 95, 58);
  ctx.bezierCurveTo(94, 64, 84, 66, 82, 59);
  ctx.bezierCurveTo(88, 58, 95, 52, 99, 60);
  ctx.bezierCurveTo(102, 52, 110, 50, 112, 60);
  ctx.bezierCurveTo(115, 51, 124, 51, 126, 60);
  ctx.bezierCurveTo(132, 50, 142, 50, 140, 60);
  ctx.bezierCurveTo(138, 66, 130, 65, 132, 58);
  ctx.bezierCurveTo(138, 59, 147, 46, 150, 58);
  ctx.bezierCurveTo(152, 63, 156, 59, 160, 52);
  ctx.bezierCurveTo(163, 62, 168, 50, 174, 58);
  ctx.bezierCurveTo(179, 49, 189, 50, 188, 60);
  ctx.bezierCurveTo(186, 65, 179, 64, 182, 57);
  ctx.bezierCurveTo(186, 60, 193, 61, 200, 57);
  ctx.stroke();

  // S + "oares"
  ctx.beginPath();
  ctx.moveTo(230, 32);
  ctx.bezierCurveTo(220, 20, 204, 26, 208, 38);
  ctx.bezierCurveTo(212, 48, 232, 52, 226, 64);
  ctx.bezierCurveTo(220, 73, 202, 70, 204, 60);
  ctx.moveTo(224, 59);
  ctx.bezierCurveTo(231, 50, 242, 51, 240, 60);
  ctx.bezierCurveTo(238, 65, 231, 64, 234, 57);
  ctx.bezierCurveTo(241, 51, 252, 51, 250, 60);
  ctx.bezierCurveTo(248, 65, 242, 64, 246, 57);
  ctx.bezierCurveTo(251, 58, 257, 50, 263, 59);
  ctx.bezierCurveTo(268, 50, 278, 52, 276, 60);
  ctx.bezierCurveTo(274, 64, 270, 61, 278, 54);
  ctx.bezierCurveTo(284, 49, 293, 52, 289, 60);
  ctx.bezierCurveTo(285, 66, 294, 65, 304, 59);
  ctx.stroke();

  // Acento agudo no "í" e rubrica final
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(148, 40);
  ctx.bezierCurveTo(151, 36, 155, 34, 159, 31);
  ctx.moveTo(54, 85);
  ctx.bezierCurveTo(118, 76, 218, 72, 314, 76);
  ctx.bezierCurveTo(286, 81, 232, 85, 186, 89);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

function JanainaSignatureSvg() {
  return (
    <svg
      viewBox="0 0 360 110"
      aria-label="Assinatura digital de Janaína Soares"
      style={{
        width: '175px',
        height: '52px',
        marginBottom: '-10px',
        display: 'block',
        pointerEvents: 'none'
      }}
    >
      <path
        d="M 42 28 C 58 20, 82 18, 86 24 C 72 26, 66 56, 56 80 C 48 98, 28 96, 30 82 C 32 70, 56 62, 78 58 C 84 48, 96 48, 95 58 C 94 64, 84 66, 82 59 C 88 58, 95 52, 99 60 C 102 52, 110 50, 112 60 C 115 51, 124 51, 126 60 C 132 50, 142 50, 140 60 C 138 66, 130 65, 132 58 C 138 59, 147 46, 150 58 C 152 63, 156 59, 160 52 C 163 62, 168 50, 174 58 C 179 49, 189 50, 188 60 C 186 65, 179 64, 182 57 C 186 60, 193 61, 200 57"
        fill="none"
        stroke="#1e3a8a"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 230 32 C 220 20, 204 26, 208 38 C 212 48, 232 52, 226 64 C 220 73, 202 70, 204 60 M 224 59 C 231 50, 242 51, 240 60 C 238 65, 231 64, 234 57 C 241 51, 252 51, 250 60 C 248 65, 242 64, 246 57 C 251 58, 257 50, 263 59 C 268 50, 278 52, 276 60 C 274 64, 270 61, 278 54 C 284 49, 293 52, 289 60 C 285 66, 294 65, 304 59"
        fill="none"
        stroke="#1e3a8a"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 148 40 C 151 36, 155 34, 159 31 M 54 85 C 118 76, 218 72, 314 76 C 286 81, 232 85, 186 89"
        fill="none"
        stroke="#1e3a8a"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function CertificateView({ submission, training, onClose }) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [downloading, setDownloading] = useState(false);
  const certRef = useRef(null);

  const verificationUrl = `${window.location.origin}?certificado=${submission.certificateId || submission.id}`;

  useEffect(() => {
    QRCode.toDataURL(verificationUrl, {
      width: 160,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then(url => setQrCodeDataUrl(url))
      .catch(err => console.error('Erro ao gerar QR Code do certificado:', err));
  }, [verificationUrl, submission]);

  const formatDate = (isoDate) => {
    if (!isoDate) return '-';
    try {
      const d = new Date(isoDate);
      return d.toLocaleDateString('pt-BR');
    } catch {
      return isoDate;
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = 297;
      const pageHeight = 210;

      // Fundo elegante
      doc.setFillColor(252, 253, 255);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');

      // Borda Externa Dupla (Ouro / Azul Marinho)
      doc.setDrawColor(203, 213, 225); // Slate 300
      doc.setLineWidth(1.5);
      doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

      doc.setDrawColor(79, 70, 229); // Indigo 600
      doc.setLineWidth(0.8);
      doc.rect(11, 11, pageWidth - 22, pageHeight - 22);

      // Cantoneiras decorativas
      doc.setFillColor(79, 70, 229);
      doc.circle(11, 11, 2, 'F');
      doc.circle(pageWidth - 11, 11, 2, 'F');
      doc.circle(11, pageHeight - 11, 2, 'F');
      doc.circle(pageWidth - 11, pageHeight - 11, 2, 'F');

      // Inserir Logomarca no PDF se disponível
      try {
        const logoImg = new Image();
        logoImg.crossOrigin = 'Anonymous';
        logoImg.src = '/logo.png';
        await new Promise((resolve) => {
          logoImg.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              canvas.width = logoImg.naturalWidth || 180;
              canvas.height = logoImg.naturalHeight || 50;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(logoImg, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
              doc.addImage(dataUrl, 'PNG', (pageWidth - 32) / 2, 14, 32, 10);
            } catch (_) {}
            resolve(true);
          };
          logoImg.onerror = () => resolve(false);
          setTimeout(() => resolve(false), 800);
        });
      } catch (_) {}

      // Topo Institucional
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(30, 41, 59); // Slate 800
      doc.text('NEXA CLÍNICA DE NEFROLOGIA & ASSISTÊNCIA INTEGRADA', pageWidth / 2, 28, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('PROGRAMA DE EDUCAÇÃO CONTINUADA & CONFORMIDADE SANITÁRIA (ANVISA RDC 11/2014 & NR-32)', pageWidth / 2, 33.5, { align: 'center' });

      // Faixa Título "CERTIFICADO DE CAPACITAÇÃO"
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(26);
      doc.setTextColor(79, 70, 229);
      doc.text('CERTIFICADO DE CAPACITAÇÃO', pageWidth / 2, 52, { align: 'center' });

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(70, 56, pageWidth - 70, 56);

      // Texto de Atestado
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(71, 85, 105);
      doc.text('Certificamos para os devidos fins de registro e comprovação sanitária que', pageWidth / 2, 70, { align: 'center' });

      // Nome do Colaborador
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(15, 23, 42);
      doc.text((submission.employeeName || 'Colaborador').toUpperCase(), pageWidth / 2, 84, { align: 'center' });

      // CPF e Função
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(71, 85, 105);
      const roleText = submission.role ? ` — ${submission.role}` : '';
      const sectorText = submission.sector ? ` (${submission.sector})` : '';
      doc.text(`Inscrito(a) sob o CPF nº ${submission.cpf || '***.***.***-**'}${roleText}${sectorText}`, pageWidth / 2, 92, { align: 'center' });

      // Descrição do Treinamento
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11.5);
      doc.setTextColor(51, 65, 85);
      const courseDesc = `concluiu com êxito o treinamento institucional e prático de:`;
      doc.text(courseDesc, pageWidth / 2, 105, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(30, 41, 59);
      doc.text(submission.trainingTitle || training?.title || 'Treinamento Institucional', pageWidth / 2, 116, { align: 'center' });

      // Detalhes: Carga Horária, Aproveitamento e Eficácia
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(71, 85, 105);
      const hours = training?.workloadHours || 2;
      const score = submission.postScore || 100;
      const gain = submission.gainEfficacy !== undefined ? submission.gainEfficacy : 0;
      const metricsText = `com carga horária de ${hours} hora(s), atingindo nota final de ${score}% no pós-teste (evolução de eficácia: +${gain}%).`;
      doc.text(metricsText, pageWidth / 2, 126, { align: 'center' });

      // Linhas de Assinatura
      const lineY = 162;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.4);

      const instName = training?.instructorName || 'Supervisão de Enfermagem / Qualidade';
      const instRole = training?.instructorRole || 'Responsável Técnico / CCIH';
      const isInstructorJanaina = instName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes('janaina soares');

      let janainaPng = '';
      try {
        janainaPng = createJanainaSignatureDataUrl();
      } catch (_) {}

      if (isInstructorJanaina) {
        // Assinatura 1: Janaína Soares (Gerente Administrativa — Unidade Betim)
        if (janainaPng) {
          doc.addImage(janainaPng, 'PNG', 49, lineY - 17, 52, 16);
        }
        doc.line(35, lineY, 115, lineY);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(ADMIN_MANAGER_SIGNER.name, 75, lineY + 5, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(ADMIN_MANAGER_SIGNER.role, 75, lineY + 9, { align: 'center' });

        // Assinatura 2: Colaborador
        doc.line(135, lineY, 215, lineY);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(submission.employeeName || 'Assinatura do Colaborador', 175, lineY + 5, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`Data de Emissão: ${formatDate(submission.completedAt)}`, 175, lineY + 9, { align: 'center' });
      } else {
        // Assinatura 1: Instrutor / RT
        doc.line(20, lineY, 82, lineY);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(30, 41, 59);
        doc.text(instName, 51, lineY + 5, { align: 'center', maxWidth: 62 });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(100, 116, 139);
        doc.text(instRole, 51, lineY + 10, { align: 'center', maxWidth: 62 });

        // Assinatura 2: Janaína Soares (Gerente Administrativa — Unidade Betim)
        if (janainaPng) {
          doc.addImage(janainaPng, 'PNG', 97, lineY - 17, 52, 16);
        }
        doc.line(90, lineY, 156, lineY);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text(ADMIN_MANAGER_SIGNER.name, 123, lineY + 5, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(100, 116, 139);
        doc.text(ADMIN_MANAGER_SIGNER.role, 123, lineY + 10, { align: 'center', maxWidth: 66 });

        // Assinatura 3: Colaborador
        doc.line(164, lineY, 228, lineY);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text(submission.employeeName || 'Assinatura do Colaborador', 196, lineY + 5, { align: 'center', maxWidth: 64 });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(100, 116, 139);
        doc.text(`Data de Emissão: ${formatDate(submission.completedAt)}`, 196, lineY + 10, { align: 'center' });
      }

      // QR Code no canto inferior direito
      if (qrCodeDataUrl) {
        doc.addImage(qrCodeDataUrl, 'PNG', 242, 140, 28, 28);
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text('Valide a autenticidade', 256, 171, { align: 'center' });
        doc.text(`Cód: ${submission.certificateId || submission.id}`, 256, 174, { align: 'center' });
      }

      // Rodapé Técnico
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      doc.text(`Registro Digital: ${submission.certificateId || submission.id} | Emitido pelo NexaCLINIC — Sistema Integrado de Gestão em Saúde`, pageWidth / 2, 198, { align: 'center' });

      const safeName = (submission.employeeName || 'Certificado').replace(/[^a-zA-Z0-9]/g, '_');
      doc.save(`Certificado_${safeName}.pdf`);
    } catch (err) {
      console.error('Erro ao gerar PDF do certificado:', err);
      alert('Houve um problema ao gerar o PDF. Tente imprimir pela tela.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.container}>
        {/* Barra Superior de Ações */}
        <div style={styles.actionBar} className="no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={20} color="#4f46e5" />
            <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '1rem' }}>
              Certificado Digital de Capacitação
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button 
              onClick={handleDownloadPDF} 
              disabled={downloading}
              style={styles.primaryBtn}
            >
              <Download size={15} />
              <span>{downloading ? 'Gerando...' : 'Baixar PDF'}</span>
            </button>
            <button 
              onClick={handlePrint} 
              style={styles.secondaryBtn}
            >
              <Printer size={15} />
              <span>Imprimir</span>
            </button>
            {onClose && (
              <button onClick={onClose} style={styles.closeBtn}>
                <X size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Certificado Visual (Pronto para Visualização e Impressão) */}
        <div ref={certRef} style={styles.certCard} className="printable-certificate">
          <div style={styles.certInnerBorder}>
            {/* Cabeçalho */}
            <div style={styles.certHeader}>
              <img 
                src="/logo.png" 
                alt="Logo Nexa" 
                style={{ height: '52px', maxWidth: '170px', objectFit: 'contain', marginBottom: '0.4rem' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
              <h2 style={styles.clinicName}>NEXA CLÍNICA DE NEFROLOGIA</h2>
              <p style={styles.clinicSub}>PROGRAMA DE EDUCAÇÃO CONTINUADA & CONFORMIDADE SANITÁRIA</p>
            </div>

            {/* Título */}
            <div style={styles.titleSection}>
              <h1 style={styles.certTitle}>CERTIFICADO DE CAPACITAÇÃO</h1>
              <div style={styles.titleDivider}></div>
            </div>

            {/* Corpo de Texto */}
            <div style={styles.certBody}>
              <p style={styles.certText}>
                Certificamos para os devidos fins de comprovação sanitária e curricular que
              </p>
              <h3 style={styles.empName}>
                {submission.employeeName || 'Colaborador'}
              </h3>
              <p style={styles.empSub}>
                Inscrito(a) no CPF nº <strong>{submission.cpf || '***.***.***-**'}</strong>
                {submission.role ? ` — Cargo: ${submission.role}` : ''}
                {submission.sector ? ` (Setor: ${submission.sector})` : ''}
              </p>
              <p style={styles.certText}>
                concluiu com aproveitamento satisfatório o treinamento institucional:
              </p>
              <h4 style={styles.trainingTitle}>
                {submission.trainingTitle || training?.title || 'Treinamento'}
              </h4>
              <p style={styles.metricsSummary}>
                Carga horária: <strong>{training?.workloadHours || 2} hora(s)</strong> • Aproveitamento final: <strong>{submission.postScore || 100}%</strong>
                {submission.gainEfficacy !== undefined && ` • Ganho de eficácia: +${submission.gainEfficacy}%`}
              </p>
            </div>

            {/* Rodapé e Assinaturas */}
            <div style={styles.certFooter}>
              {!(training?.instructorName || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .includes('janaina soares') && (
                <div style={styles.signBox}>
                  <div style={styles.signLine}></div>
                  <span style={styles.signName}>{training?.instructorName || 'Supervisão de Enfermagem / RT'}</span>
                  <span style={styles.signRole}>{training?.instructorRole || 'Responsável Técnico / CCIH'}</span>
                </div>
              )}

              <div style={styles.signBox}>
                <JanainaSignatureSvg />
                <div style={styles.signLine}></div>
                <span style={styles.signName}>{ADMIN_MANAGER_SIGNER.name}</span>
                <span style={styles.signRole}>{ADMIN_MANAGER_SIGNER.role}</span>
              </div>

              <div style={styles.signBox}>
                <div style={styles.signLine}></div>
                <span style={styles.signName}>{submission.employeeName}</span>
                <span style={styles.signRole}>Concluído em {formatDate(submission.completedAt)}</span>
              </div>

              <div style={styles.qrSection}>
                {qrCodeDataUrl ? (
                  <img src={qrCodeDataUrl} alt="QR Code" style={styles.qrImg} />
                ) : (
                  <div style={styles.qrPlaceholder}>QR Code</div>
                )}
                <span style={styles.qrLabel}>Autenticidade</span>
                <span style={styles.certCode}>{submission.certificateId || submission.id}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .printable-certificate, .printable-certificate * {
            visibility: visible;
          }
          .printable-certificate {
            position: absolute;
            left: 0;
            top: 0;
            width: 100vw;
            height: 100vh;
            border: none !important;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    zIndex: 9999,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '1rem',
    overflowY: 'auto'
  },
  container: {
    maxWidth: '960px',
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  },
  actionBar: {
    padding: '0.85rem 1.25rem',
    backgroundColor: '#f8fafc',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.75rem'
  },
  primaryBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '0.5rem 0.9rem',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  secondaryBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    backgroundColor: '#ffffff',
    color: '#334155',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0.5rem 0.9rem',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    padding: '0.35rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  certCard: {
    padding: '1.5rem',
    backgroundColor: '#fcfdff'
  },
  certInnerBorder: {
    border: '2px solid #4f46e5',
    outline: '4px solid #e2e8f0',
    outlineOffset: '4px',
    borderRadius: '8px',
    padding: '2.5rem 2rem',
    textAlign: 'center',
    position: 'relative',
    backgroundColor: '#ffffff'
  },
  certHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  sealBadge: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    backgroundColor: '#eef2ff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '0.5rem'
  },
  clinicName: {
    fontSize: '1.15rem',
    fontWeight: 800,
    color: '#1e293b',
    letterSpacing: '0.05em',
    margin: 0
  },
  clinicSub: {
    fontSize: '0.72rem',
    color: '#64748b',
    letterSpacing: '0.08em',
    fontWeight: 600,
    margin: '0.2rem 0 0 0'
  },
  titleSection: {
    margin: '1.2rem 0'
  },
  certTitle: {
    fontSize: '1.8rem',
    fontWeight: 900,
    color: '#4f46e5',
    letterSpacing: '-0.02em',
    margin: 0
  },
  titleDivider: {
    width: '120px',
    height: '3px',
    backgroundColor: '#4f46e5',
    margin: '0.5rem auto 0 auto',
    borderRadius: '2px'
  },
  certBody: {
    margin: '1.5rem 0'
  },
  certText: {
    fontSize: '0.95rem',
    color: '#64748b',
    margin: '0.4rem 0'
  },
  empName: {
    fontSize: '1.7rem',
    fontWeight: 800,
    color: '#0f172a',
    margin: '0.4rem 0'
  },
  empSub: {
    fontSize: '0.88rem',
    color: '#475569',
    margin: '0 0 0.8rem 0'
  },
  trainingTitle: {
    fontSize: '1.35rem',
    fontWeight: 800,
    color: '#1e293b',
    margin: '0.4rem 0'
  },
  metricsSummary: {
    fontSize: '0.85rem',
    color: '#475569',
    margin: '0.5rem 0'
  },
  certFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: '2.5rem',
    paddingTop: '1rem',
    borderTop: '1px solid #f1f5f9',
    flexWrap: 'wrap',
    gap: '1.5rem'
  },
  signBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
    minWidth: '165px'
  },
  signLine: {
    width: '100%',
    maxWidth: '220px',
    height: '1px',
    backgroundColor: '#94a3b8',
    marginBottom: '0.4rem'
  },
  signName: {
    fontSize: '0.85rem',
    fontWeight: 700,
    color: '#1e293b'
  },
  signRole: {
    fontSize: '0.72rem',
    color: '#64748b'
  },
  qrSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    minWidth: '100px'
  },
  qrImg: {
    width: '76px',
    height: '76px',
    borderRadius: '4px',
    border: '1px solid #cbd5e1'
  },
  qrPlaceholder: {
    width: '76px',
    height: '76px',
    backgroundColor: '#f1f5f9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.65rem',
    color: '#94a3b8'
  },
  qrLabel: {
    fontSize: '0.65rem',
    fontWeight: 700,
    color: '#475569',
    marginTop: '0.2rem'
  },
  certCode: {
    fontSize: '0.6rem',
    color: '#94a3b8',
    fontFamily: 'monospace'
  }
};
