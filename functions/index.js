const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');
const { syncTitanEmailsToFirestore } = require('./assistSync');
const {
  DEFAULT_FINANCE_WEEKLY_BACKUP,
  parseRecipientEmails,
  computeFinanceWeeklySummary,
  buildFinanceExcelBuffers,
  buildFinanceBackupEmail
} = require('./financeBackup');

if (admin.apps.length === 0) {
  admin.initializeApp();
}
const db = admin.firestore();

/**
 * Obtém transportador Nodemailer com base nas configurações em settings/email
 * Possui fallback corporativo padrão (Titan Email) para resiliência máxima.
 */
async function getTransporter(senderNameOverride = null) {
  let s = {};
  try {
    const settingsSnap = await db.doc('settings/email').get();
    if (settingsSnap.exists) {
      s = settingsSnap.data() || {};
    }
  } catch (err) {
    console.warn('Não foi possível ler settings/email, utilizando credenciais padrão:', err.message);
  }

  const smtpHost = String(s.smtpHost || 'smtp.titan.email').trim();
  const smtpPort = Number(s.smtpPort) || 465;
  const smtpUser = String(s.smtpUser || s.senderEmail || 'integracao@dialize.com.br').trim();
  const smtpPassword = String(s.smtpPassword || 'Dialize@#3344').trim();
  const secure = smtpPort === 465 || s.encryption === 'SSL';

  return {
    transporter: nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: secure,
      auth: {
        user: smtpUser,
        pass: smtpPassword
      }
    }),
    settings: {
      ...s,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPassword,
      senderEmail: String(s.senderEmail || smtpUser).trim(),
      senderName: senderNameOverride || s.senderName || 'Nex-Ai CLINIC — SESMT'
    }
  };
}

/**
 * Gatilho automático ao adicionar documento na coleção 'mail'
 */
exports.processMailQueue = functions.firestore
  .document('mail/{mailId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    if (data.delivery && data.delivery.state === 'SUCCESS') {
      return null;
    }

    try {
      const { transporter, settings } = await getTransporter();
      const recipients = Array.isArray(data.to) ? data.to.join(', ') : data.to;
      const msg = data.message || {};

      const senderAddress = settings.senderEmail || settings.smtpUser;
      const senderName = settings.senderName || 'Nex-Ai CLINIC';

      let htmlBody = msg.html || data.html || '';
      const attachments = Array.isArray(msg.attachments) ? [...msg.attachments] : [];

      // Converte imagens inline Base64 (data:image/...;base64,...) em anexos CID
      // para garantir exibição em Gmail, Outlook, Titan Webmail e dispositivos móveis
      if (htmlBody && htmlBody.includes('data:image/')) {
        let imgIndex = 0;
        htmlBody = htmlBody.replace(/src=["'](data:image\/(jpeg|jpg|png|webp|gif);base64,([^"']+))["']/gi, (_match, _fullUri, ext, b64) => {
          const cid = `evidencia_${imgIndex++}@nexai.clinic`;
          const safeExt = ext.toLowerCase() === 'jpeg' ? 'jpg' : ext.toLowerCase();
          attachments.push({
            filename: `evidencia_${imgIndex}.${safeExt}`,
            content: Buffer.from(b64, 'base64'),
            contentType: `image/${ext.toLowerCase()}`,
            cid
          });
          return `src="cid:${cid}"`;
        });
      }

      const mailOptions = {
        from: `"${senderName}" <${senderAddress}>`,
        to: recipients,
        subject: msg.subject || data.subject || 'Notificação Nex-Ai CLINIC',
        text: msg.text || data.text || '',
        html: htmlBody,
        ...(attachments.length > 0 ? { attachments } : {})
      };

      if (settings.replyToEmail) {
        mailOptions.replyTo = settings.replyToEmail;
      }
      if (settings.bccAudit) {
        mailOptions.bcc = settings.bccAudit;
      }

      const info = await transporter.sendMail(mailOptions);
      console.log(`E-mail enviado com sucesso para ${recipients}. MessageId: ${info.messageId}`);

      return snap.ref.set({
        delivery: {
          state: 'SUCCESS',
          attempts: 1,
          endTime: admin.firestore.FieldValue.serverTimestamp(),
          info: { messageId: info.messageId, response: info.response }
        }
      }, { merge: true });
    } catch (err) {
      console.error('Erro no processMailQueue:', err);
      return snap.ref.set({
        delivery: {
          state: 'ERROR',
          error: err.message,
          endTime: admin.firestore.FieldValue.serverTimestamp()
        }
      }, { merge: true });
    }
  });

/**
 * Gatilho reativo no Firestore para novos comunicados criados no Mural (.ASSIST)
 * Dispara e-mail de notificação na nuvem para os destinatários cadastrados em settings/email
 */
exports.onAssistPostCreated = functions.firestore
  .document('assist_posts/{postId}')
  .onCreate(async (snap, context) => {
    const post = snap.data();
    if (!post) return null;

    // Ignora e-mails importados para evitar loop de reenvio
    if (post.source === 'email') {
      return null;
    }

    try {
      const settingsSnap = await db.doc('settings/email').get();
      if (!settingsSnap.exists) return null;
      const settings = settingsSnap.data();

      // Verifica se o encaminhamento do mural está habilitado
      if (!settings.muralForwardingEnabled || !settings.muralRecipientEmail) {
        console.log('[onAssistPostCreated] Encaminhamento desativado ou destinatário em branco.');
        return null;
      }

      const recipients = String(settings.muralRecipientEmail)
        .split(/[,;]+/)
        .map(e => e.trim())
        .filter(e => e.length > 0 && e.includes('@'));

      if (recipients.length === 0) {
        return null;
      }

      const isUrgent = post.urgency === 'Urgente';
      const urgencyBadge = isUrgent ? '🚨 [URGENTE] ' : '';
      const patientInfo = post.patientName ? ` — Paciente: ${post.patientName}` : '';
      const subject = `[Mural .ASSIST] ${urgencyBadge}${post.category || 'Comunicado'}${patientInfo}`;

      const textBody = `COMUNICADO DO MURAL (.ASSIST) - Nex-Ai CLINIC
----------------------------------------------------------------------
Título: ${post.title || post.category || 'Comunicado da Enfermagem'}
Categoria: ${post.category || 'Geral'}
Urgência: ${post.urgency || 'Normal'}
Paciente: ${post.patientName || 'Não vinculado'}
Salão: ${post.room || 'Geral'}
Turno: ${post.shift || 'Geral'}
Unidade: ${post.unit || 'Clínica'}

Autor: ${post.author || 'Equipe Assistencial'} (${post.authorRole || 'Enfermagem'})
Data/Hora: ${new Date(post.createdAt || Date.now()).toLocaleString('pt-BR')}

MENSAGEM:
${post.message || ''}
${post.attachmentUrl ? `\nANEXO: ${post.attachmentName || 'Arquivo'} (${post.attachmentUrl})` : ''}

----------------------------------------------------------------------
Notificação automática emitida pelo módulo NexaASSIST (.ASSIST).
Para gerenciar o encaminhamento, acesse NexaCONFIG > E-mail.`;

      const htmlBody = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background-color: #ffffff; color: #1e293b;">
          <div style="background: linear-gradient(135deg, #ec4899 0%, #be185d 100%); padding: 18px 22px; border-radius: 10px; color: #ffffff;">
            <h2 style="margin: 0; font-size: 1.25rem; font-weight: 700;">📌 Mural Assistencial (.ASSIST)</h2>
            <p style="margin: 4px 0 0 0; font-size: 0.85rem; opacity: 0.92;">Novo comunicado registrado pela equipe</p>
          </div>

          <div style="padding: 20px 0; border-bottom: 1px solid #f1f5f9;">
            <h3 style="margin: 0 0 14px 0; font-size: 1.15rem; color: #0f172a; line-height: 1.35;">
              ${isUrgent ? '<span style="background: #fee2e2; color: #991b1b; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; margin-right: 8px; font-weight: 800; display: inline-block;">URGENTE</span>' : ''}
              ${post.title || post.category || 'Comunicado'}
            </h3>

            <table style="width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-bottom: 16px;">
              <tr>
                <td style="padding: 6px 0; font-weight: 600; width: 110px; color: #64748b;">Categoria:</td>
                <td style="padding: 6px 0;"><span style="background: #fdf2f8; color: #be185d; padding: 2px 8px; border-radius: 4px; font-weight: 700; border: 1px solid #fbcfe8;">${post.category || 'Geral'}</span></td>
              </tr>
              ${post.patientName ? `
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Paciente:</td>
                <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">${post.patientName}</td>
              </tr>` : ''}
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Local / Turno:</td>
                <td style="padding: 6px 0;">${post.room || 'Geral'} &bull; ${post.shift || 'Geral'}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Unidade:</td>
                <td style="padding: 6px 0;">${post.unit || 'Clínica'}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Publicado por:</td>
                <td style="padding: 6px 0;"><strong>${post.author || 'Profissional'}</strong> (${post.authorRole || 'Enfermagem'})</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: 600; color: #64748b;">Data:</td>
                <td style="padding: 6px 0;">${new Date(post.createdAt || Date.now()).toLocaleString('pt-BR')}</td>
              </tr>
            </table>

            <div style="background: #f8fafc; border-left: 4px solid #ec4899; padding: 16px 20px; border-radius: 0 10px 10px 0; margin-top: 12px; border: 1px solid #f1f5f9;">
              <div style="font-weight: 700; font-size: 0.78rem; color: #64748b; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em;">Mensagem:</div>
              <div style="color: #0f172a; font-size: 0.95rem; white-space: pre-wrap; line-height: 1.55;">${post.message || ''}</div>
            </div>

            ${post.attachmentUrl ? `
            <div style="margin-top: 14px; padding: 12px 16px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; font-size: 0.85rem; color: #166534; display: flex; align-items: center; gap: 8px;">
              <span>📎</span>
              <span><strong>Anexo:</strong> <a href="${post.attachmentUrl}" target="_blank" rel="noopener noreferrer" style="color: #15803d; font-weight: 700; text-decoration: underline;">${post.attachmentName || 'Visualizar documento'}</a></span>
            </div>` : ''}
          </div>

          <div style="padding-top: 16px; font-size: 0.75rem; color: #94a3b8; text-align: center; line-height: 1.45;">
            Nex-Ai CLINIC &bull; Ecossistema Inteligente de Gestão em Saúde<br />
            Esta mensagem foi encaminhada conforme parametrização do NexaCONFIG.
          </div>
        </div>
      `;

      // Enfileira disparo na coleção 'mail' e registra log
      for (const recipient of recipients) {
        await db.collection('mail').add({
          to: [recipient],
          message: {
            subject,
            text: textBody,
            html: htmlBody
          },
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });

        await db.collection('email_logs').add({
          to: recipient,
          subject,
          moduleSource: 'Mural Assistencial (.ASSIST)',
          sentAt: new Date().toISOString(),
          status: 'Enviado',
          preview: post.message ? post.message.substring(0, 120) : 'Post do Mural encaminhado'
        });
      }

      console.log(`[onAssistPostCreated] Encaminhado post ${context.params.postId} com sucesso para ${recipients.join(', ')}`);
      return { success: true, count: recipients.length };
    } catch (err) {
      console.error('[onAssistPostCreated] Erro ao encaminhar post do mural por e-mail:', err);
      return null;
    }
  });

/**
 * Função Agendada no Cloud Scheduler (Google Cloud)
 * Executa a cada 5 minutos na nuvem e importa os novos e-mails da caixa integracao@dialize.com.br
 */
exports.syncAssistEmailsScheduled = functions.pubsub
  .schedule('every 5 minutes')
  .timeZone('America/Sao_Paulo')
  .onRun(async (context) => {
    console.log('[syncAssistEmailsScheduled] Iniciando varredura IMAP na nuvem...');
    try {
      const result = await syncTitanEmailsToFirestore(db);
      console.log('[syncAssistEmailsScheduled] Varredura concluída:', result);
      return result;
    } catch (err) {
      console.error('[syncAssistEmailsScheduled] Erro na execução agendada:', err);
      return null;
    }
  });

/**
 * Endpoint Callable para teste direto de conexão SMTP
 */
exports.testSmtpConnection = functions.https.onCall(async (data, context) => {
  const targetEmail = data.targetEmail;
  if (!targetEmail) {
    throw new functions.https.HttpsError('invalid-argument', 'targetEmail é obrigatório');
  }

  try {
    const { transporter, settings } = await getTransporter();
    await transporter.verify();

    const senderAddress = settings.senderEmail || settings.smtpUser;
    const senderName = settings.senderName || 'Nex-Ai CLINIC';

    const info = await transporter.sendMail({
      from: `"${senderName}" <${senderAddress}>`,
      to: targetEmail,
      subject: '[Nex-Ai CLINIC] Teste de Conexão SMTP',
      text: `Validação de conectividade SMTP com ${settings.smtpHost}:${settings.smtpPort}. Enviado com sucesso em ${new Date().toLocaleString('pt-BR')}.`,
      html: `<h3>Nex-Ai CLINIC</h3><p>Validação de conectividade SMTP com <b>${settings.smtpHost}:${settings.smtpPort}</b>.</p><p>Enviado com sucesso em <b>${new Date().toLocaleString('pt-BR')}</b>.</p>`
    });

    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('Erro ao testar SMTP:', err);
    throw new functions.https.HttpsError('internal', err.message);
  }
});

/**
 * Streaming HTTP para vídeos de evidência do SESMT armazenados em chunks no Firestore
 * Garante reprodução nativa (Range/206 em Safari/iOS/Android/Chrome) e download mesmo sem bucket Storage ativo.
 */
exports.sesmtVideo = functions
  .runWith({ memory: '512MB', timeoutSeconds: 60 })
  .https.onRequest(async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Range, Content-Type');
    if (req.method === 'OPTIONS') {
      return res.status(204).send('');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.status(405).send('Method Not Allowed');
    }

    const videoId = String(req.query.id || req.path.replace(/^\/+/, '') || '').trim();
    if (!videoId || videoId.includes('/')) {
      return res.status(400).json({ error: 'Parâmetro id do vídeo é obrigatório.' });
    }

    try {
      const metaRef = db.collection('sesmt_evidence_videos').doc(videoId);
      const metaSnap = await metaRef.get();
      if (!metaSnap.exists) {
        return res.status(404).json({ error: 'Vídeo não encontrado.' });
      }
      const meta = metaSnap.data() || {};
      const contentType = meta.contentType || 'video/mp4';
      const fileName = String(meta.fileName || `evidencia_${videoId}.mp4`).replace(/[^a-zA-Z0-9._-]/g, '_');

      const chunksSnap = await metaRef.collection('chunks').orderBy('index', 'asc').get();
      if (chunksSnap.empty) {
        return res.status(404).json({ error: 'Conteúdo do vídeo indisponível.' });
      }

      const buffers = chunksSnap.docs.map(d => Buffer.from(String(d.data()?.data || ''), 'base64'));
      const fullBuffer = Buffer.concat(buffers);
      const totalLength = fullBuffer.length;

      res.set('Content-Type', contentType);
      res.set('Accept-Ranges', 'bytes');
      res.set('Cache-Control', 'public, max-age=86400');
      if (req.query.download === '1') {
        res.set('Content-Disposition', `attachment; filename="${fileName}"`);
      } else {
        res.set('Content-Disposition', `inline; filename="${fileName}"`);
      }

      if (req.method === 'HEAD') {
        res.set('Content-Length', String(totalLength));
        return res.status(200).end();
      }

      const rangeHeader = req.headers.range;
      if (rangeHeader) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
        if (match) {
          const start = match[1] ? parseInt(match[1], 10) : 0;
          const end = match[2] ? Math.min(parseInt(match[2], 10), totalLength - 1) : totalLength - 1;
          if (isNaN(start) || isNaN(end) || start > end || start >= totalLength) {
            res.set('Content-Range', `bytes */${totalLength}`);
            return res.status(416).end();
          }
          const slice = fullBuffer.subarray(start, end + 1);
          res.set('Content-Range', `bytes ${start}-${end}/${totalLength}`);
          res.set('Content-Length', String(slice.length));
          return res.status(206).send(slice);
        }
      }

      res.set('Content-Length', String(totalLength));
      return res.status(200).send(fullBuffer);
    } catch (err) {
      console.error('[sesmtVideo] Erro ao reproduzir vídeo:', err);
      return res.status(500).json({ error: 'Erro interno ao carregar vídeo.' });
    }
  });

function resolveUserNotificationEmail(u) {
  if (!u) return '';
  const notif = String(u.notificationEmail || '').trim().toLowerCase();
  if (notif && notif.includes('@')) return notif;
  const loginEmail = String(u.email || '').trim().toLowerCase();
  if (loginEmail && loginEmail.includes('@') && !loginEmail.endsWith('@nexa.com')) {
    return loginEmail;
  }
  return '';
}

async function resolvePurchasingAlertRecipients(alertCfg = {}) {
  const recipientUserIds = Array.isArray(alertCfg.recipientUserIds) ? alertCfg.recipientUserIds : [];
  const recipientMap = new Map();

  if (recipientUserIds.length > 0) {
    const usersSnap = await db.collection('users').get();
    const idSet = new Set(recipientUserIds.map(String));
    usersSnap.docs.forEach(docSnap => {
      const u = docSnap.data() || {};
      const docId = docSnap.id;
      const uid = u.uid || docId;
      if (!idSet.has(docId) && !idSet.has(uid)) return;
      if (u.status === 'inactive') return;
      const email = resolveUserNotificationEmail(u);
      if (email && !recipientMap.has(email)) {
        recipientMap.set(email, { email, name: u.name || 'Colaborador', uid });
      }
    });
  }

  const rawExtras = String(alertCfg.extraEmails || '')
    .split(/[,;\n]+/)
    .map(e => e.trim().toLowerCase())
    .filter(e => e && e.includes('@'));

  rawExtras.forEach(email => {
    if (!recipientMap.has(email)) {
      recipientMap.set(email, { email, name: 'Destinatário', uid: '' });
    }
  });

  return Array.from(recipientMap.values());
}

function buildPurchasingDeadlineEmail({ noticeType, firstDay, lastDay, recipientName, isTest }) {
  const isLast = noticeType === 'last';
  const testPrefix = isTest ? '[TESTE] ' : '';
  const subject = isLast
    ? `${testPrefix}[Nex-Ai.PROCURE] ÚLTIMO AVISO: Encerramento do Prazo de Pedidos (Dia ${lastDay})`
    : `${testPrefix}[Nex-Ai.PROCURE] 1º Aviso: Prazo para Pedidos de Compra até Dia ${lastDay}`;

  const greetingName = recipientName && recipientName !== 'Destinatário' ? recipientName : 'Equipe';
  const badgeText = isLast ? `ÚLTIMO AVISO — DIA ${lastDay}` : `1º AVISO — DIA ${firstDay}`;
  const headerGradient = isLast
    ? 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'
    : 'linear-gradient(135deg, #0891b2 0%, #0369a1 100%)';
  const accentColor = isLast ? '#dc2626' : '#0891b2';
  const headline = isLast
    ? `Hoje (dia ${lastDay}) é o último dia para enviar seus pedidos de compra.`
    : `A janela mensal de pedidos de compra está aberta (1º aviso — dia ${firstDay}).`;
  const detailParagraph = isLast
    ? `Este é o último lembrete automático antes do encerramento do prazo mensal no dia ${lastDay}. Caso ainda não tenha registrado sua contagem e enviado seu pedido, acesse o sistema hoje mesmo.`
    : `Lembre-se de realizar a contagem física do estoque na aba Contagem antes de registrar seu Pedido de Compra. O prazo final encerra no dia ${lastDay}.`;

  const textBody = `${headline}

Olá, ${greetingName}!

${detailParagraph}

Cronograma mensal configurado:
- 1º Aviso: dia ${firstDay} de cada mês
- Último Aviso: dia ${lastDay} de cada mês

Acesse o Nex-Ai CLINIC > Compras & Cotações (.PROCURE):
1. Entre na aba "Contagem" e registre a conferência física dos insumos;
2. Gere o Pedido diretamente pela contagem ou pela aba "Pedidos" clicando em "+ Novo Pedido".

E-mail enviado automaticamente pelo canal de integração do Nex-Ai CLINIC.`;

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background-color: #ffffff; color: #1e293b;">
      <div style="background: ${headerGradient}; padding: 20px 24px; border-radius: 10px; color: #ffffff;">
        <div style="font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.9;">
          ${isTest ? 'SIMULAÇÃO / TESTE • ' : ''}${badgeText}
        </div>
        <h2 style="margin: 6px 0 0 0; font-size: 1.25rem; font-weight: 800;">
          Prazo de Pedidos de Compra — Nex-Ai.PROCURE
        </h2>
      </div>

      <div style="padding: 20px 0;">
        <p style="margin: 0 0 12px 0; font-size: 0.96rem;">Olá, <strong>${greetingName}</strong>,</p>
        <p style="margin: 0 0 14px 0; font-size: 0.96rem; font-weight: 700; color: ${accentColor};">
          ${headline}
        </p>
        <p style="margin: 0 0 18px 0; font-size: 0.9rem; line-height: 1.55; color: #475569;">
          ${detailParagraph}
        </p>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${accentColor}; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px;">
          <div style="font-size: 0.78rem; font-weight: 800; color: #334155; text-transform: uppercase; margin-bottom: 8px;">
            Passo a passo recomendado
          </div>
          <ol style="margin: 0; padding-left: 18px; font-size: 0.86rem; color: #334155; line-height: 1.6;">
            <li>Acesse o módulo <strong>Compras &amp; Cotações</strong> no sistema;</li>
            <li>Na aba <strong>Contagem</strong>, confira o saldo físico encontrado antes de pedir;</li>
            <li>Clique em <strong>Salvar e Gerar Pedido</strong> ou use <strong>+ Novo Pedido</strong> na aba Pedidos.</li>
          </ol>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 0.84rem; background: #f1f5f9; border-radius: 8px;">
          <tr>
            <td style="padding: 10px 14px; color: #475569;"><strong>1º Aviso:</strong> Dia ${firstDay}</td>
            <td style="padding: 10px 14px; color: #475569; text-align: right;"><strong>Último Aviso:</strong> Dia ${lastDay}</td>
          </tr>
        </table>
      </div>

      <div style="padding-top: 14px; border-top: 1px solid #f1f5f9; font-size: 0.74rem; color: #94a3b8; text-align: center; line-height: 1.5;">
        Nex-Ai CLINIC &bull; Compras &amp; Suprimentos<br />
        Disparo automático configurado em Nex-Ai.CONFIG &gt; Compras.
      </div>
    </div>
  `;

  return { subject, textBody, htmlBody };
}

async function dispatchPurchasingDeadlineAlerts({ noticeType = 'first', testRecipientEmail = '', isTest = false, configOverride = null } = {}) {
  const tenantSnap = await db.doc('tenant_settings/main').get();
  const tenantData = tenantSnap.exists ? (tenantSnap.data() || {}) : {};
  const alertCfg = configOverride || tenantData.purchasingDeadlineAlerts || {};

  const firstDay = Number(alertCfg.firstNoticeDay) || 16;
  const lastDay = Number(alertCfg.lastNoticeDay) || 18;

  const recipients = testRecipientEmail
    ? [{ email: String(testRecipientEmail).trim().toLowerCase(), name: 'Teste', uid: '' }]
    : await resolvePurchasingAlertRecipients(alertCfg);

  if (recipients.length === 0) {
    return { sentCount: 0, recipients: [], skippedReason: 'no_recipients' };
  }

  const { transporter, settings } = await getTransporter('Nex-Ai CLINIC — Compras');
  const senderAddress = settings.senderEmail || settings.smtpUser || 'integracao@dialize.com.br';
  const senderName = 'Nex-Ai CLINIC — Compras';

  const results = [];
  for (const recipient of recipients) {
    const { subject, textBody, htmlBody } = buildPurchasingDeadlineEmail({
      noticeType,
      firstDay,
      lastDay,
      recipientName: recipient.name,
      isTest
    });

    try {
      const info = await transporter.sendMail({
        from: `"${senderName}" <${senderAddress}>`,
        to: recipient.email,
        replyTo: settings.replyToEmail || senderAddress,
        subject,
        text: textBody,
        html: htmlBody
      });

      await db.collection('email_logs').add({
        to: recipient.email,
        subject,
        moduleSource: 'Compras (.PURCHASING)',
        sentAt: new Date().toISOString(),
        status: isTest ? 'Teste Enviado' : 'Enviado',
        preview: noticeType === 'last' ? `Último aviso dia ${lastDay}` : `1º aviso dia ${firstDay}`
      });

      results.push({ email: recipient.email, ok: true, messageId: info.messageId });
    } catch (sendErr) {
      console.error(`[PurchasingAlerts] Falha ao enviar para ${recipient.email}:`, sendErr);
      await db.collection('email_logs').add({
        to: recipient.email,
        subject,
        moduleSource: 'Compras (.PURCHASING)',
        sentAt: new Date().toISOString(),
        status: `Erro: ${sendErr.message}`,
        preview: noticeType === 'last' ? `Último aviso dia ${lastDay}` : `1º aviso dia ${firstDay}`
      }).catch(() => {});

      results.push({ email: recipient.email, ok: false, error: sendErr.message });
    }
  }

  return {
    sentCount: results.filter(r => r.ok).length,
    failedCount: results.filter(r => !r.ok).length,
    senderEmail: senderAddress,
    noticeType,
    firstDay,
    lastDay,
    results
  };
}

/**
 * Agendador horário em Brasília (America/Sao_Paulo) para alertas automáticos de prazo de compra
 * Verifica se hoje é o dia do 1º Aviso (padrão dia 16) ou Último Aviso (padrão dia 18) e envia uma única vez no dia.
 */
exports.scheduledPurchasingDeadlineAlerts = functions.pubsub
  .schedule('0 * * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    try {
      const partsFormatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hour12: false
      });
      const parts = Object.fromEntries(partsFormatter.formatToParts(new Date()).map(p => [p.type, p.value]));
      const year = parts.year;
      const month = parts.month;
      const dayStr = parts.day;
      const currentDay = parseInt(dayStr, 10);
      const currentHour = parseInt(parts.hour, 10) % 24;

      const tenantSnap = await db.doc('tenant_settings/main').get();
      const tenantData = tenantSnap.exists ? (tenantSnap.data() || {}) : {};
      const cfg = tenantData.purchasingDeadlineAlerts;
      if (!cfg || cfg.enabled === false) {
        return null;
      }

      const firstDay = Number(cfg.firstNoticeDay) || 16;
      const lastDay = Number(cfg.lastNoticeDay) || 18;
      const sendHour = cfg.sendHour !== undefined ? Number(cfg.sendHour) : 8;

      let noticeType = null;
      if (currentDay === firstDay) noticeType = 'first';
      else if (currentDay === lastDay) noticeType = 'last';

      if (!noticeType || currentHour < sendHour) {
        return null;
      }

      const runKey = `${year}-${month}-${dayStr}-${noticeType}`;
      const runRef = db.collection('purchasing_alert_runs').doc(runKey);
      const runSnap = await runRef.get();
      if (runSnap.exists) {
        return null;
      }

      const summary = await dispatchPurchasingDeadlineAlerts({ noticeType, isTest: false });
      await runRef.set({
        runKey,
        noticeType,
        executedAt: new Date().toISOString(),
        ...summary
      });

      console.log(`[scheduledPurchasingDeadlineAlerts] Execução ${runKey} concluída:`, summary);
      return summary;
    } catch (err) {
      console.error('[scheduledPurchasingDeadlineAlerts] Erro:', err);
      return null;
    }
  });

/**
 * Disparo manual/teste dos alertas de prazo de pedidos via canal integracao@dialize.com.br
 */
exports.sendPurchasingDeadlineAlertsNow = functions.https.onCall(async (data) => {
  try {
    const noticeType = data?.noticeType === 'last' ? 'last' : 'first';
    const testRecipientEmail = (data?.testRecipientEmail || '').trim();
    const isTest = Boolean(data?.isTest || testRecipientEmail);
    const configOverride = data?.configOverride || null;

    const summary = await dispatchPurchasingDeadlineAlerts({
      noticeType,
      testRecipientEmail,
      isTest,
      configOverride
    });
    return { success: true, ...summary };
  } catch (err) {
    console.error('[sendPurchasingDeadlineAlertsNow] Erro:', err);
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao disparar avisos de compra.');
  }
});

/**
 * Envia lembrete de cotação por e-mail para fornecedores pendentes (1 clique ou em lote).
 */
exports.sendQuotationSupplierReminders = functions.https.onCall(async (data) => {
  try {
    const quotationId = (data?.quotationId || '').trim();
    const supplierTokens = Array.isArray(data?.supplierTokens) ? data.supplierTokens.filter(Boolean) : [];
    if (!quotationId) {
      throw new functions.https.HttpsError('invalid-argument', 'ID da cotação obrigatório.');
    }

    const quoteRef = db.collection('web_quotations').doc(quotationId);
    const quoteSnap = await quoteRef.get();
    if (!quoteSnap.exists) {
      throw new functions.https.HttpsError('not-found', 'Cotação não encontrada.');
    }

    const q = quoteSnap.data() || {};
    const suppliersList = Array.isArray(q.suppliers) ? q.suppliers : [];
    const targetSuppliers = suppliersList.filter((s) => {
      if (s.status === 'Respondida') return false;
      if (supplierTokens.length > 0 && !supplierTokens.includes(s.token)) return false;
      return Boolean(s.email && String(s.email).includes('@'));
    });

    if (targetSuppliers.length === 0) {
      return { success: true, sentCount: 0, message: 'Nenhum fornecedor pendente com e-mail válido encontrado.' };
    }

    const { transporter, settings: emailConfig } = await getTransporter('Nex-Ai CLINIC — Cotações');
    const fromEmail = emailConfig.senderEmail || 'integracao@dialize.com.br';
    const deadlineFormatted = q.deadline
      ? new Date(q.deadline).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
      : 'A definir';
    const itemsList = Array.isArray(q.items) ? q.items : [];
    const itemsPreviewHtml = itemsList
      .slice(0, 12)
      .map((it) => `<li><strong>${it.quantity} ${it.unit || 'un'}</strong> — ${it.productName}</li>`)
      .join('');

    const nowIso = new Date().toISOString();
    let sentCount = 0;
    const remindedTokens = new Set();

    for (const sup of targetSuppliers) {
      const toEmail = String(sup.email).trim();
      const portalUrl = `https://nexa-index.web.app/?token=${encodeURIComponent(sup.token)}`;
      const subject = `Cotação #${q.code || ''} — ${q.title || 'Solicitação de Orçamento'} (Prazo: ${deadlineFormatted})`;
      const html = `
        <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: #0284c7; color: #ffffff; padding: 18px 22px;">
            <h2 style="margin: 0; font-size: 18px;">Lembrete de Cotação — ${q.code || ''}</h2>
            <p style="margin: 4px 0 0 0; font-size: 13px; opacity: 0.92;">Clínica Dialize • Nex-Ai.PROCURE</p>
          </div>
          <div style="padding: 20px 22px; line-height: 1.55; font-size: 14px;">
            <p>Olá, <strong>${sup.contactPerson || sup.name}</strong>,</p>
            <p>Convidamos sua empresa (<strong>${sup.name}</strong>) para registrar sua proposta comercial na cotação <strong>${q.title || q.code}</strong>.</p>
            <p style="background: #f8fafc; border-left: 4px solid #0284c7; padding: 10px 14px; border-radius: 6px;">
              <strong>Prazo Limite:</strong> ${deadlineFormatted}<br/>
              <strong>Comprador:</strong> ${q.buyerName || 'Setor de Compras'}
            </p>
            ${itemsPreviewHtml ? `<p style="margin-bottom: 6px;"><strong>Resumo dos Itens (${itemsList.length}):</strong></p><ul style="margin-top: 0;">${itemsPreviewHtml}</ul>` : ''}
            ${itemsList.length > 12 ? `<p style="font-size: 12px; color: #64748b;">...e mais ${itemsList.length - 12} item(ns) no portal.</p>` : ''}
            <p style="margin: 22px 0; text-align: center;">
              <a href="${portalUrl}" style="background: #0284c7; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                Responder Cotação no Portal B2B
              </a>
            </p>
            <p style="font-size: 12px; color: #64748b;">Ou acesse diretamente pelo link exclusivo:<br/>${portalUrl}</p>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"Nex-Ai CLINIC — Cotações" <${fromEmail}>`,
        to: toEmail,
        subject,
        html
      });

      await db.collection('email_logs').add({
        recipientEmail: toEmail,
        subject,
        senderEmail: fromEmail,
        moduleSource: 'Compras (.PURCHASING)',
        quotationId,
        quotationCode: q.code || '',
        status: 'sent',
        sentAt: nowIso
      });

      remindedTokens.add(sup.token);
      sentCount += 1;
    }

    if (remindedTokens.size > 0) {
      const updatedSuppliers = suppliersList.map((s) =>
        remindedTokens.has(s.token) ? { ...s, remindedAt: nowIso } : s
      );
      await quoteRef.update({ suppliers: updatedSuppliers });
    }

    return {
      success: true,
      sentCount,
      message: `Lembrete enviado por e-mail para ${sentCount} fornecedor(es).`
    };
  } catch (err) {
    console.error('[sendQuotationSupplierReminders] Erro:', err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao cobrar fornecedores.');
  }
});

/**
 * Monitor horário de Cotações Abertas próximas do vencimento (<= 4h): alerta o comprador por e-mail.
 */
exports.scheduledQuotationReminders = functions.pubsub
  .schedule('0 * * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    try {
      const snap = await db.collection('web_quotations')
        .where('status', 'in', ['Aberta', 'Em Análise'])
        .get();

      if (snap.empty) return null;

      const nowMs = Date.now();
      const fourHoursMs = 4 * 60 * 60 * 1000;
      const usersSnap = await db.collection('users').get();
      const allUsers = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      const { transporter, settings: emailConfig } = await getTransporter('Nex-Ai CLINIC — Cotações');
      const fromEmail = emailConfig.senderEmail || 'integracao@dialize.com.br';
      let alerted = 0;

      for (const docSnap of snap.docs) {
        const q = docSnap.data() || {};
        if (q.deadlineAlertSentAt || !q.deadline) continue;
        const deadlineMs = new Date(q.deadline).getTime();
        if (Number.isNaN(deadlineMs)) continue;

        const diffMs = deadlineMs - nowMs;
        if (diffMs <= 0 || diffMs > fourHoursMs) continue;

        const suppliersList = Array.isArray(q.suppliers) ? q.suppliers : [];
        const pendingSuppliers = suppliersList.filter(s => s.status !== 'Respondida');
        if (pendingSuppliers.length === 0) continue;

        const matchedUser = allUsers.find(u =>
          (q.buyerEmail && String(u.email || '').toLowerCase() === String(q.buyerEmail).toLowerCase()) ||
          (q.buyerName && String(u.name || '').toLowerCase() === String(q.buyerName).toLowerCase())
        );
        const targetEmail = resolveUserNotificationEmail(matchedUser)
          || (q.buyerEmail && !String(q.buyerEmail).endsWith('@nexa.com') ? q.buyerEmail : '');

        if (!targetEmail) continue;

        const deadlineStr = new Date(q.deadline).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
        const pendingHtml = pendingSuppliers.map(s => `<li>${s.name} (${s.email || s.phone || 'Sem contato'})</li>`).join('');
        const subject = `⚠️ Cotação #${q.code || ''} perto do prazo (${pendingSuppliers.length} pendente(s))`;
        const html = `
          <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; border: 1px solid #fed7aa; border-radius: 12px; overflow: hidden;">
            <div style="background: #d97706; color: #ffffff; padding: 16px 20px;">
              <h2 style="margin: 0; font-size: 17px;">Cotação #${q.code || ''} vence em breve</h2>
            </div>
            <div style="padding: 18px 20px; font-size: 14px; line-height: 1.5;">
              <p>Olá, <strong>${q.buyerName || 'Comprador'}</strong>,</p>
              <p>A cotação <strong>${q.title || q.code}</strong> encerra às <strong>${deadlineStr}</strong> e ainda possui <strong>${pendingSuppliers.length} fornecedor(es) pendente(s)</strong> de resposta:</p>
              <ul>${pendingHtml}</ul>
              <p>Acesse o módulo <strong>.PURCHASING &gt; Cotações &gt; Links</strong> para cobrar via E-mail ou WhatsApp em 1 clique.</p>
            </div>
          </div>
        `;

        await transporter.sendMail({
          from: `"Nex-Ai CLINIC — Cotações" <${fromEmail}>`,
          to: targetEmail,
          subject,
          html
        });

        const nowIso = new Date().toISOString();
        await docSnap.ref.update({ deadlineAlertSentAt: nowIso });
        await db.collection('email_logs').add({
          recipientEmail: targetEmail,
          subject,
          senderEmail: fromEmail,
          moduleSource: 'Compras (.PURCHASING)',
          quotationId: docSnap.id,
          quotationCode: q.code || '',
          status: 'sent',
          sentAt: nowIso
        });
        alerted += 1;
      }

      console.log(`[scheduledQuotationReminders] Cotações alertadas ao comprador: ${alerted}`);
      return { alerted };
    } catch (err) {
      console.error('[scheduledQuotationReminders] Erro:', err);
      return null;
    }
  });

// ==========================================
// MANUTENÇÃO PREVENTIVA AUTOMATIZADA (.SERVICE)
// ==========================================

function normMaintStr(val) {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function resolveEquipmentChecklistType(eq) {
  if (!eq) return null;
  if (eq.checklistTemplateId) return eq.checklistTemplateId;
  const hay = normMaintStr([eq.name, eq.subcategory, eq.brand, eq.model, eq.sector, eq.id].join(' '));
  if (/reprocess|capilar|saubern|dialisador|eqp-rep/.test(hay)) {
    return 'reprocessadora_saubern';
  }
  if (/osmose|stdah|tratamento de agua|eqp-osm/.test(hay)) {
    if (/portatil|deltamed|ipabras|vexer|orp/.test(hay) && !/eqp-osmf|osmose\s*[12]\b|osmose fixa|attendace|duplo passo/.test(hay)) {
      return 'osmose_portatil';
    }
    return 'osmose_fixa';
  }
  if (/hemodialise|nipro|diamax|fresenius|eqp-hd/.test(hay)) {
    return 'hd_nipro';
  }
  return null;
}

function getSaoPauloNowParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const map = {};
  parts.forEach((p) => { map[p.type] = p.value; });
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    monthKey: `${map.year}-${map.month}`
  };
}

function addMonthsMonthStart(year, month1Based, offsetMonths) {
  const d = new Date(Date.UTC(year, month1Based - 1 + offsetMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

function getMonthEndDateStr(monthKey) {
  const [yStr, mStr] = String(monthKey).split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = new Date(Date.UTC(y, m, 0));
  return `${yStr}-${mStr}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Sincroniza catálogo preventivo oficial no Firestore (idempotente):
 * - Ajusta máquinas de HD Nipro para 365 dias com escalonamento anual (~8-9/mês)
 * - Ajusta Osmoses Portáteis para 30 dias + template osmose_portatil
 * - Garante 2 Osmoses Fixas (OSMOSE 1 e OSMOSE 2) + 5 Reprocessadoras SAUBERN (180 dias)
 */
exports.syncPreventiveEquipmentCatalog = functions.https.onCall(async () => {
  try {
    const eqSnap = await db.collection('equipments').get();
    const existing = eqSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const { year, month } = getSaoPauloNowParts();
    const currentMonthStart = addMonthsMonthStart(year, month, 0);
    const nowIso = new Date().toISOString();

    const batch = db.batch();
    let updatedNipro = 0;
    let updatedPortableOsmosis = 0;
    let ensuredFixedOsmosis = 0;
    let ensuredReprocessors = 0;

    // 1. Filtra máquinas de HD Nipro (exclui exemplo EQP-BIO-001 Fresenius da fila Nipro)
    const niproList = existing
      .filter((eq) => {
        const hay = normMaintStr(`${eq.id} ${eq.name} ${eq.brand}`);
        return eq.id !== 'EQP-BIO-001' && (/nipro/.test(hay) || String(eq.id).startsWith('EQP-HD-'));
      })
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));

    const monthlyQuota = Math.max(1, Math.ceil(niproList.length / 12));
    niproList.forEach((eq, idx) => {
      const monthOffset = Math.min(11, Math.floor(idx / monthlyQuota));
      const scheduledDate = addMonthsMonthStart(year, month, monthOffset);
      batch.set(db.collection('equipments').doc(eq.id), {
        preventiveIntervalDays: 365,
        checklistTemplateId: 'hd_nipro',
        nextPreventiveDate: scheduledDate,
        updatedAt: nowIso
      }, { merge: true });
      updatedNipro += 1;
    });

    // Marca itens demo iniciais para não interferir na contagem automática (mantendo registro intacto)
    for (const demoId of ['EQP-BIO-001', 'EQP-BIO-002']) {
      if (existing.some(e => e.id === demoId)) {
        batch.set(db.collection('equipments').doc(demoId), {
          excludeAutoPreventive: true,
          updatedAt: nowIso
        }, { merge: true });
      }
    }

    // 2. Osmoses Portáteis existentes -> 30 dias + osmose_portatil
    const portableList = existing.filter((eq) => {
      const tpl = resolveEquipmentChecklistType(eq);
      return tpl === 'osmose_portatil';
    });
    for (const eq of portableList) {
      batch.set(db.collection('equipments').doc(eq.id), {
        preventiveIntervalDays: 30,
        checklistTemplateId: 'osmose_portatil',
        nextPreventiveDate: eq.nextPreventiveDate || currentMonthStart,
        updatedAt: nowIso
      }, { merge: true });
      updatedPortableOsmosis += 1;
    }

    // 3. Garante as 2 Osmoses Fixas (Attendace, Mensal = 30 dias, Foto obrigatória)
    const fixedOsmosesSpec = [
      {
        id: 'EQP-OSMF-001',
        code: 'PAT-OSMF-001',
        name: 'OSMOSE 1 (Fixa STDAH)',
        serialNumber: '180020250901'
      },
      {
        id: 'EQP-OSMF-002',
        code: 'PAT-OSMF-002',
        name: 'OSMOSE 2 (Fixa STDAH)',
        serialNumber: 'PENDENTE-OSM2'
      }
    ];
    for (const spec of fixedOsmosesSpec) {
      const prev = existing.find(e => e.id === spec.id);
      batch.set(db.collection('equipments').doc(spec.id), {
        id: spec.id,
        code: prev?.code || spec.code,
        name: prev?.name || spec.name,
        category: 'Biomédico',
        subcategory: 'Tratamento de Água',
        brand: prev?.brand || 'ATTENDACE SOLUÇÕES EM TRATAMENTO DE ÁGUA',
        model: prev?.model || 'Osmose Reversa Duplo Passo',
        serialNumber: prev?.serialNumber || spec.serialNumber,
        sector: prev?.sector || 'Tratamento de Água (ETA)',
        criticality: 'Alta',
        status: prev?.status || 'Em Operação',
        preventiveIntervalDays: 30,
        checklistTemplateId: 'osmose_fixa',
        nextPreventiveDate: prev?.nextPreventiveDate || currentMonthStart,
        requiresCalibration: true,
        unitId: prev?.unitId || 'betim',
        unit: prev?.unit || 'Betim',
        notes: prev?.notes || 'Sistema fixo de tratamento de água STDAH — preventiva mensal obrigatória com foto.',
        updatedAt: nowIso
      }, { merge: true });
      ensuredFixedOsmosis += 1;
    }

    // 4. Garante as 5 Reprocessadoras de Capilar SAUBERN (Semestral = 180 dias)
    for (let i = 1; i <= 5; i++) {
      const docId = `EQP-REP-00${i}`;
      const prev = existing.find(e => e.id === docId);
      batch.set(db.collection('equipments').doc(docId), {
        id: docId,
        code: prev?.code || `PAT-REP-00${i}`,
        name: prev?.name || `Reprocessadora de Capilar SAUBERN (#${i})`,
        category: 'Biomédico',
        subcategory: 'Reúso',
        brand: 'SAUBERN',
        model: prev?.model || 'QUALITY1',
        serialNumber: prev?.serialNumber || `PENDENTE-REP${i}`,
        sector: prev?.sector || 'Reuso',
        criticality: 'Alta',
        status: prev?.status || 'Em Operação',
        preventiveIntervalDays: 180,
        checklistTemplateId: 'reprocessadora_saubern',
        nextPreventiveDate: prev?.nextPreventiveDate || currentMonthStart,
        requiresCalibration: true,
        unitId: prev?.unitId || 'betim',
        unit: prev?.unit || 'Betim',
        notes: prev?.notes || `Reprocessadora de capilar #${i} — preventiva semestral (180 dias).`,
        updatedAt: nowIso
      }, { merge: true });
      ensuredReprocessors += 1;
    }

    await batch.commit();

    return {
      success: true,
      updatedNipro,
      updatedPortableOsmosis,
      ensuredFixedOsmosis,
      ensuredReprocessors
    };
  } catch (err) {
    console.error('[syncPreventiveEquipmentCatalog] Erro:', err);
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao sincronizar equipamentos.');
  }
});

/**
 * Núcleo de abertura automática das Ordens de Serviço Preventivas mensais:
 * - Osmoses Fixas (mensal) e Osmoses Portáteis (mensal)
 * - Reprocessadoras SAUBERN (semestral quando vencendo no mês ou sem data)
 * - Máquinas de HD Nipro (escala mensal anualizado ~8-9/mês)
 */
async function runMonthlyMaintenancePreventives({ targetMonthKey = '', force = false, triggeredBy = 'Agendador Automático' } = {}) {
  const spNow = getSaoPauloNowParts();
  const monthKey = /^\d{4}-\d{2}$/.test(String(targetMonthKey || '')) ? targetMonthKey : spNow.monthKey;
  const runRef = db.collection('maintenance_preventive_runs').doc(monthKey);
  const runSnap = await runRef.get();
  if (runSnap.exists && !force) {
    return {
      alreadyExecuted: true,
      monthKey,
      ...(runSnap.data() || {})
    };
  }

  const [eqSnap, osSnap] = await Promise.all([
    db.collection('equipments').get(),
    db.collection('service_orders').get()
  ]);

  const equipments = eqSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const orders = osSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Descobre maior sequencial de código OS-YYYY-NNNN para gerar códigos únicos
  const currentYear = Number(monthKey.split('-')[0]) || spNow.year;
  let maxSeq = 0;
  for (const os of orders) {
    const m = String(os.code || '').match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxSeq && n < 900000) maxSeq = n;
    }
  }

  const openPreventiveEqIds = new Set();
  const monthPreventiveEqIds = new Set();
  for (const os of orders) {
    if (String(os.type || '').toLowerCase() !== 'preventiva') continue;
    const eqId = os.equipmentId;
    if (!eqId) continue;
    const st = String(os.status || '');
    if (st !== 'Concluída' && st !== 'Encerrada' && st !== 'Cancelada') {
      openPreventiveEqIds.add(eqId);
    }
    if (String(os.preventiveMonthKey || os.openDate || '').startsWith(monthKey)) {
      monthPreventiveEqIds.add(eqId);
    }
  }

  const monthEndStr = getMonthEndDateStr(monthKey);
  const activeEquipments = equipments.filter((eq) =>
    !eq.excludeAutoPreventive &&
    eq.status !== 'Desativado' &&
    eq.status !== 'Inoperante'
  );

  const selectedList = [];
  const countByTemplate = {
    osmose_fixa: 0,
    osmose_portatil: 0,
    reprocessadora_saubern: 0,
    hd_nipro: 0
  };

  // Osmoses Fixas (mensal) e Portáteis (mensal) + Reprocessadoras (semestral)
  const niproCandidates = [];
  for (const eq of activeEquipments) {
    const tplId = resolveEquipmentChecklistType(eq);
    if (!tplId) continue;
    const alreadyCovered = openPreventiveEqIds.has(eq.id) || monthPreventiveEqIds.has(eq.id);
    if (alreadyCovered) continue;

    if (tplId === 'osmose_fixa' || tplId === 'osmose_portatil') {
      selectedList.push({ eq, tplId });
      countByTemplate[tplId] += 1;
    } else if (tplId === 'reprocessadora_saubern') {
      if (!eq.nextPreventiveDate || String(eq.nextPreventiveDate) <= monthEndStr) {
        selectedList.push({ eq, tplId });
        countByTemplate[tplId] += 1;
      }
    } else if (tplId === 'hd_nipro') {
      niproCandidates.push(eq);
    }
  }

  // HD Nipro: abre as do mês (nextPreventiveDate <= fim do mês) e garante cota mensal (~8-9 OS/mês)
  const allActiveNiproCount = activeEquipments.filter(e => resolveEquipmentChecklistType(e) === 'hd_nipro').length;
  const targetNiproQuota = Math.max(1, Math.round(allActiveNiproCount / 12));
  const dueNipro = niproCandidates
    .filter(e => !e.nextPreventiveDate || String(e.nextPreventiveDate) <= monthEndStr)
    .sort((a, b) => String(a.nextPreventiveDate || '0000').localeCompare(String(b.nextPreventiveDate || '0000')));

  const extraNipro = niproCandidates
    .filter(e => !dueNipro.includes(e))
    .sort((a, b) => String(a.nextPreventiveDate || '9999').localeCompare(String(b.nextPreventiveDate || '9999')));

  const chosenNipro = dueNipro.length >= targetNiproQuota
    ? dueNipro
    : [...dueNipro, ...extraNipro.slice(0, Math.max(0, targetNiproQuota - dueNipro.length))];

  for (const eq of chosenNipro) {
    selectedList.push({ eq, tplId: 'hd_nipro' });
    countByTemplate.hd_nipro += 1;
  }

  const nowIso = new Date().toISOString();
  const createdCodes = [];
  const labelMap = {
    hd_nipro: 'Checklist Preventivo Anual — Máquina de Hemodiálise Nipro (sem paciente)',
    reprocessadora_saubern: 'Checklist Preventivo Semestral — Reprocessadora de Capilar SAUBERN',
    osmose_fixa: 'Checklist Preventivo Mensal — Osmose Reversa Fixa (FOTO OBRIGATÓRIA)',
    osmose_portatil: 'Checklist Preventivo Mensal — Osmose Reversa Portátil (FOTO OBRIGATÓRIA)'
  };

  for (let i = 0; i < selectedList.length; i += 400) {
    const chunk = selectedList.slice(i, i + 400);
    const batch = db.batch();
    for (const { eq, tplId } of chunk) {
      maxSeq += 1;
      const code = `OS-${currentYear}-${String(maxSeq).padStart(4, '0')}`;
      const docRef = db.collection('service_orders').doc();
      const photoRequired = tplId === 'osmose_fixa' || tplId === 'osmose_portatil';
      batch.set(docRef, {
        code,
        equipmentId: eq.id,
        equipmentName: eq.name || 'Equipamento',
        equipmentCategory: eq.category || 'Biomédico',
        sector: eq.sector || 'Clínica',
        type: 'Preventiva',
        priority: photoRequired ? 'Alta' : 'Média',
        status: 'Aberta',
        requesterName: triggeredBy,
        requesterEmail: 'ti@dialize.com.br',
        requesterSector: eq.sector || 'Manutenção',
        assignedTechnician: '',
        description: `[Preventiva Automática ${monthKey}] ${labelMap[tplId] || 'Executar checklist preventivo oficial.'}`,
        diagnostic: '',
        checklistTemplateId: tplId,
        photoRequired,
        preventiveMonthKey: monthKey,
        autoGenerated: true,
        openDate: nowIso,
        createdAt: nowIso,
        laborCost: 0,
        totalCost: 0,
        partsUsed: [],
        unitId: eq.unitId || 'betim',
        unit: eq.unit || 'Betim',
        timelineLogs: [
          {
            id: `log-auto-${Date.now()}-${maxSeq}`,
            date: nowIso,
            author: triggeredBy,
            status: 'Aberta',
            note: `OS Preventiva (${monthKey}) gerada automaticamente para checklist ${tplId}.`
          }
        ]
      });
      createdCodes.push(code);
    }
    await batch.commit();
  }

  const runSummary = {
    monthKey,
    executedAt: nowIso,
    triggeredBy,
    createdCount: selectedList.length,
    breakdown: countByTemplate,
    sampleCodes: createdCodes.slice(0, 15)
  };
  await runRef.set(runSummary, { merge: true });

  if (selectedList.length > 0) {
    try {
      const usersSnap = await db.collection('users').get();
      const recipientsSet = new Set(['ti@dialize.com.br']);
      usersSnap.docs.forEach((d) => {
        const u = d.data() || {};
        const role = String(u.role || '').toLowerCase();
        const allowed = Array.isArray(u.allowedSectors) ? u.allowedSectors.map(s => String(s).toLowerCase()) : [];
        if (role === 'technician' || role === 'eng' || allowed.includes('manutencao') || allowed.includes('engenharia')) {
          const email = resolveUserNotificationEmail(u);
          if (email) recipientsSet.add(email);
        }
      });

      const { transporter, settings } = await getTransporter('Nex-Ai CLINIC — Manutenção');
      const fromEmail = settings.senderEmail || 'integracao@dialize.com.br';
      const toList = Array.from(recipientsSet);
      await transporter.sendMail({
        from: `"Nex-Ai CLINIC — Manutenção" <${fromEmail}>`,
        to: toList.join(', '),
        subject: `🛠️ Preventivas ${monthKey}: ${selectedList.length} OS abertas automaticamente`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden;">
            <div style="background: #0891b2; color: #ffffff; padding: 16px 20px;">
              <h2 style="margin: 0; font-size: 17px;">Cronograma Preventivo Mensal (${monthKey})</h2>
              <p style="margin: 4px 0 0 0; font-size: 13px;">Abertura automática de Ordens de Serviço (.SERVICE)</p>
            </div>
            <div style="padding: 18px 20px; font-size: 14px; line-height: 1.55;">
              <p>Foram geradas <strong>${selectedList.length} Ordem(ns) de Serviço Preventiva(s)</strong> para execução neste ciclo:</p>
              <ul>
                <li><strong>Osmose Reversa Fixa (Mensal • Foto Obrigatória):</strong> ${countByTemplate.osmose_fixa}</li>
                <li><strong>Osmose Reversa Portátil (Mensal • Foto Obrigatória):</strong> ${countByTemplate.osmose_portatil}</li>
                <li><strong>Reprocessadora de Capilar SAUBERN (Semestral):</strong> ${countByTemplate.reprocessadora_saubern}</li>
                <li><strong>Máquinas de HD Nipro (Anual Escalonado):</strong> ${countByTemplate.hd_nipro}</li>
              </ul>
              <p>Acesse o módulo <strong>Manutenção (.SERVICE) &gt; Ordens / Checklists</strong> para preencher os checklists digitais, anexar as fotos obrigatórias nas osmoses e assinar em tela.</p>
            </div>
          </div>
        `
      });
    } catch (mailErr) {
      console.warn('[runMonthlyMaintenancePreventives] Erro ao enviar resumo por e-mail:', mailErr.message);
    }
  }

  return { success: true, alreadyExecuted: false, ...runSummary };
}

/**
 * Agendador automático: todo dia 1º de cada mês às 07:00 BRT.
 */
exports.scheduledMaintenancePreventives = functions.pubsub
  .schedule('0 7 1 * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    try {
      const res = await runMonthlyMaintenancePreventives({ triggeredBy: 'Agendador Mensal (.SERVICE)' });
      console.log('[scheduledMaintenancePreventives] Resultado:', res);
      return res;
    } catch (err) {
      console.error('[scheduledMaintenancePreventives] Erro:', err);
      return null;
    }
  });

/**
 * Acionamento manual pelo botão "Gerar Lote" na aba Cronograma do módulo Manutenção.
 */
exports.generateMonthlyMaintenancePreventivesNow = functions.https.onCall(async (data) => {
  try {
    const monthKey = (data?.monthKey || '').trim();
    const force = Boolean(data?.force);
    const res = await runMonthlyMaintenancePreventives({
      targetMonthKey: monthKey,
      force,
      triggeredBy: 'Geração Manual em Lote'
    });
    return { success: true, ...res };
  } catch (err) {
    console.error('[generateMonthlyMaintenancePreventivesNow] Erro:', err);
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao gerar lote preventivo.');
  }
});

/**
 * Helper compartilhado: busca pública e segura de paciente exclusivamente pelo CPF (11 dígitos)
 * para pré-preenchimento e vínculo nos formulários públicos do .MULTI (/social e /nutricao).
 * Não expõe a lista completa de pacientes.
 */
async function lookupPatientByCpfInCollection(data, collectionName) {
  try {
    const rawCpf = String(data?.cpf || '');
    const digits = rawCpf.replace(/\D/g, '').slice(0, 11);
    if (digits.length !== 11) {
      throw new functions.https.HttpsError('invalid-argument', 'Informe um CPF válido com 11 dígitos.');
    }

    const formatted = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;

    // 1. Tenta busca exata por CPF formatado ou apenas dígitos
    let matchedDoc = null;
    const [snapFormatted, snapDigits] = await Promise.all([
      db.collection('patients').where('cpf', '==', formatted).limit(1).get(),
      db.collection('patients').where('cpf', '==', digits).limit(1).get()
    ]);

    if (!snapFormatted.empty) matchedDoc = snapFormatted.docs[0];
    else if (!snapDigits.empty) matchedDoc = snapDigits.docs[0];

    // 2. Fallback: caso algum CPF esteja gravado com máscara diferente
    if (!matchedDoc) {
      const allSnap = await db.collection('patients').select(
        'name', 'nome', 'cpf', 'chartNumber', 'unitId', 'birthDate', 'dataNascimento', 'data_nascimento',
        'gender', 'sexo', 'admissionDate', 'dialysisStartDate', 'dataInicioDialise', 'dialysisFrequency', 'frequenciaDialise',
        'phone', 'telefone', 'telefonePrincipal', 'phoneSecondary', 'telefoneSecundario',
        'address', 'endereco', 'neighborhood', 'bairro', 'city', 'cidade',
        'ubs', 'ubsReferencia', 'room', 'sala', 'shift', 'turno',
        'dryWeight', 'pesoSeco', 'treatmentType', 'tipoTratamento', 'treatmentStatus'
      ).get();
      matchedDoc = allSnap.docs.find((d) => {
        const pCpf = String(d.data()?.cpf || '').replace(/\D/g, '');
        return pCpf === digits;
      }) || null;
    }

    if (!matchedDoc) {
      return { found: false, patient: null, existingAnamnese: null, latestLab: null };
    }

    const p = matchedDoc.data() || {};
    const patientPayload = {
      id: matchedDoc.id,
      name: p.name || p.nome || '',
      cpf: formatted,
      chartNumber: p.chartNumber || '',
      unitId: p.unitId || 'betim',
      birthDate: p.birthDate || p.dataNascimento || p.data_nascimento || '',
      gender: p.gender || p.sexo || '',
      admissionDate: p.admissionDate || p.dialysisStartDate || p.dataInicioDialise || '',
      dialysisFrequency: p.dialysisFrequency || p.frequenciaDialise || '',
      phone: p.phone || p.telefone || p.telefonePrincipal || '',
      phoneSecondary: p.phoneSecondary || p.telefoneSecundario || '',
      address: p.address || p.endereco || '',
      neighborhood: p.neighborhood || p.bairro || '',
      city: p.city || p.cidade || '',
      ubs: p.ubs || p.ubsReferencia || '',
      room: p.room || p.sala || '',
      shift: p.shift || p.turno || '',
      dryWeight: p.dryWeight || p.pesoSeco || '',
      treatmentType: p.treatmentType || p.tipoTratamento || ''
    };

    // Verifica se já existe anamnese preenchida para este paciente/CPF na coleção alvo
    let existingAnamnese = null;
    const [exByPat, exByCpf] = await Promise.all([
      db.collection(collectionName).where('patientId', '==', matchedDoc.id).limit(1).get(),
      db.collection(collectionName).where('cpfDigits', '==', digits).limit(1).get()
    ]);

    const existingDoc = !exByPat.empty ? exByPat.docs[0] : (!exByCpf.empty ? exByCpf.docs[0] : null);
    if (existingDoc) {
      existingAnamnese = { id: existingDoc.id, ...existingDoc.data() };
    }

    // Para Nutrição (/nutricao e /trs), busca automaticamente Albumina e TIBC/CTLF mais recentes no LIS
    let latestLab = null;
    if (collectionName === 'multi_nutrition_anamnesis' || collectionName === 'multi_nutrition_trs') {
      try {
        let labSnap = await db.collection('patient_lab_exams').where('patientId', '==', matchedDoc.id).get();
        if (labSnap.empty) {
          labSnap = await db.collection('patient_lab_exams').where('cpfDigits', '==', digits).get();
        }
        if (!labSnap.empty) {
          const exams = labSnap.docs
            .map(d => d.data())
            .sort((a, b) => String(b?.date || '').localeCompare(String(a?.date || '')));
          let albumin = null;
          let albuminDate = '';
          let ironBindingCapacity = null;
          let tibcDate = '';
          for (const ex of exams) {
            if (albumin === null && ex?.albumin !== null && ex?.albumin !== undefined && ex?.albumin !== '') {
              const n = parseFloat(String(ex.albumin).replace(',', '.'));
              if (Number.isFinite(n) && n > 0) {
                albumin = n;
                albuminDate = ex.date || '';
              }
            }
            if (ironBindingCapacity === null && ex?.ironBindingCapacity !== null && ex?.ironBindingCapacity !== undefined && ex?.ironBindingCapacity !== '') {
              const n = parseFloat(String(ex.ironBindingCapacity).replace(',', '.'));
              if (Number.isFinite(n) && n > 0) {
                ironBindingCapacity = n;
                tibcDate = ex.date || '';
              }
            }
            if (albumin !== null && ironBindingCapacity !== null) break;
          }
          if (albumin !== null || ironBindingCapacity !== null) {
            latestLab = { albumin, albuminDate, ironBindingCapacity, tibcDate };
          }
        }
      } catch (labErr) {
        console.warn('[lookupPatientByCpf:multi_nutrition_anamnesis] Aviso ao buscar exames LIS:', labErr?.message);
      }
    }

    return {
      found: true,
      patient: patientPayload,
      existingAnamnese,
      latestLab
    };
  } catch (err) {
    console.error(`[lookupPatientByCpf:${collectionName}] Erro:`, err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao localizar paciente por CPF.');
  }
}

exports.lookupPatientByCpfForSocial = functions.https.onCall(async (data) => {
  return lookupPatientByCpfInCollection(data, 'multi_social_anamnesis');
});

exports.lookupPatientByCpfForNutrition = functions.https.onCall(async (data) => {
  return lookupPatientByCpfInCollection(data, 'multi_nutrition_anamnesis');
});

exports.lookupPatientByCpfForNutritionTrs = functions.https.onCall(async (data) => {
  return lookupPatientByCpfInCollection(data, 'multi_nutrition_trs');
});

exports.lookupPatientByCpfForPsychology = functions.https.onCall(async (data) => {
  return lookupPatientByCpfInCollection(data, 'multi_psychology_anamnesis');
});

// ============================================================
// Backup Semanal Automático do Módulo Financeiro (.FINANCE)
// Toda segunda-feira às 08:00 (America/Sao_Paulo) via SMTP existente
// ============================================================

function getSaoPauloDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map(p => [p.type, p.value]));
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const dateIso = `${parts.year}-${parts.month}-${parts.day}`;
  const dateBr = `${parts.day}/${parts.month}/${parts.year}`;
  const hour = parseInt(parts.hour, 10) % 24;
  const dayOfWeek = weekdayMap[parts.weekday] ?? date.getUTCDay();
  return { dateIso, dateBr, hour, dayOfWeek };
}

async function executeFinanceWeeklyBackup({
  isTest = false,
  testRecipientEmail = '',
  configOverride = null,
  triggerSource = 'scheduled'
} = {}) {
  const tenantSnap = await db.doc('tenant_settings/main').get();
  const tenantData = tenantSnap.exists ? (tenantSnap.data() || {}) : {};
  const savedCfg = tenantData.financeWeeklyBackup || {};
  const cfg = {
    ...DEFAULT_FINANCE_WEEKLY_BACKUP,
    ...savedCfg,
    ...(configOverride && typeof configOverride === 'object' ? configOverride : {})
  };

  if (cfg.includePayable === false && cfg.includeReceivable === false && cfg.includeAgreements === false) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Selecione ao menos uma planilha (Pagar, Receber ou Acordos) para enviar.'
    );
  }

  const recipients = (isTest && testRecipientEmail)
    ? parseRecipientEmails(testRecipientEmail)
    : parseRecipientEmails(cfg.recipients);

  if (recipients.length === 0) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Informe ao menos um e-mail destinatário válido.'
    );
  }

  const { dateIso, dateBr } = getSaoPauloDateParts(new Date());

  const [payablesSnap, receivablesSnap, agreementsSnap, costCentersSnap] = await Promise.all([
    db.collection('accounts_payable').get(),
    db.collection('accounts_receivable').get(),
    db.collection('agreements').get(),
    db.collection('cost_centers').get().catch(() => ({ docs: [] }))
  ]);

  const payables = payablesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const receivables = receivablesSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const agreements = agreementsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const costCentersMap = {};
  (costCentersSnap.docs || []).forEach((d) => {
    const data = d.data() || {};
    costCentersMap[d.id] = data.name || data.label || d.id;
  });

  const summary = computeFinanceWeeklySummary({
    payables,
    receivables,
    agreements,
    referenceDateStr: dateIso
  });

  const { attachments, meta } = buildFinanceExcelBuffers({
    payables,
    receivables,
    agreements,
    costCentersMap,
    config: cfg,
    dateIso
  });

  const { subject, textBody, htmlBody, scopeLabel } = buildFinanceBackupEmail({
    summary,
    meta,
    config: cfg,
    dateBr,
    isTest
  });

  const { transporter, settings } = await getTransporter('Nex-Ai CLINIC — Financeiro');
  const senderAddress = settings.senderEmail || settings.smtpUser;
  const senderName = settings.senderName || 'Nex-Ai CLINIC — Financeiro';
  const sentAt = new Date().toISOString();
  const countsSummary = meta.map(m => `${m.label}: ${m.rows}`).join(' | ');
  const countsObj = meta.reduce((acc, m) => ({ ...acc, [m.key]: m.rows }), {});

  try {
    const info = await transporter.sendMail({
      from: `"${senderName}" <${senderAddress}>`,
      to: recipients.join(', '),
      replyTo: settings.replyToEmail || senderAddress,
      subject,
      text: textBody,
      html: htmlBody,
      attachments
    });

    await db.collection('email_logs').add({
      to: recipients.join(', '),
      subject,
      moduleSource: 'Financeiro (.FINANCE)',
      sentAt,
      status: isTest ? 'Teste Enviado' : 'Enviado',
      preview: `${countsSummary} • Escopo: ${scopeLabel}`,
      attachments: meta.map(m => ({ filename: m.filename, rows: m.rows })),
      counts: countsObj,
      scope: cfg.scope,
      triggerSource
    });

    await db.doc('tenant_settings/main').set({
      financeWeeklyBackupLastRun: {
        sentAt,
        status: isTest ? 'Teste Enviado' : 'Enviado',
        recipients: recipients.join(', '),
        senderEmail: senderAddress,
        counts: countsObj,
        files: meta.map(m => ({ filename: m.filename, rows: m.rows })),
        scope: cfg.scope,
        triggerSource,
        isTest
      }
    }, { merge: true }).catch(() => {});

    return {
      success: true,
      sentAt,
      senderEmail: senderAddress,
      recipients,
      counts: countsObj,
      files: meta.map(m => ({ filename: m.filename, rows: m.rows })),
      summary,
      messageId: info.messageId
    };
  } catch (sendErr) {
    console.error('[FinanceWeeklyBackup] Erro no envio SMTP:', sendErr);
    await db.collection('email_logs').add({
      to: recipients.join(', '),
      subject,
      moduleSource: 'Financeiro (.FINANCE)',
      sentAt,
      status: `Erro: ${sendErr.message}`,
      preview: `${countsSummary} • Escopo: ${scopeLabel}`,
      triggerSource
    }).catch(() => {});

    await db.doc('tenant_settings/main').set({
      financeWeeklyBackupLastRun: {
        sentAt,
        status: `Erro: ${sendErr.message}`,
        recipients: recipients.join(', '),
        senderEmail: senderAddress,
        counts: countsObj,
        scope: cfg.scope,
        triggerSource,
        isTest
      }
    }, { merge: true }).catch(() => {});

    throw new functions.https.HttpsError('internal', `Falha no envio SMTP: ${sendErr.message}`);
  }
}

exports.scheduledFinanceWeeklyBackup = functions.pubsub
  .schedule('0 * * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    try {
      const { dateIso, hour, dayOfWeek } = getSaoPauloDateParts(new Date());
      const tenantSnap = await db.doc('tenant_settings/main').get();
      const tenantData = tenantSnap.exists ? (tenantSnap.data() || {}) : {};
      const cfg = {
        ...DEFAULT_FINANCE_WEEKLY_BACKUP,
        ...(tenantData.financeWeeklyBackup || {})
      };

      if (cfg.enabled === false) return null;

      const targetDay = Number.isFinite(Number(cfg.dayOfWeek)) ? Number(cfg.dayOfWeek) : 1;
      const targetHour = Number.isFinite(Number(cfg.sendHour)) ? Number(cfg.sendHour) : 8;

      if (dayOfWeek !== targetDay || hour !== targetHour) {
        return null;
      }

      const dispatchRef = db.doc('settings/finance_backup_dispatch');
      const dispatchSnap = await dispatchRef.get();
      if (dispatchSnap.exists && dispatchSnap.data()?.lastSentDate === dateIso) {
        return null;
      }

      await dispatchRef.set({
        lastSentDate: dateIso,
        startedAt: new Date().toISOString()
      }, { merge: true });

      const result = await executeFinanceWeeklyBackup({
        isTest: false,
        triggerSource: 'scheduled'
      });

      await dispatchRef.set({
        lastSentDate: dateIso,
        completedAt: new Date().toISOString(),
        recipients: result.recipients.join(', '),
        counts: result.counts
      }, { merge: true });

      console.log(`[FinanceWeeklyBackup] Agendamento concluído para ${result.recipients.join(', ')}`, result.counts);
      return result;
    } catch (err) {
      console.error('[scheduledFinanceWeeklyBackup] Erro:', err);
      return null;
    }
  });

exports.sendFinanceWeeklyBackupNow = functions.https.onCall(async (data) => {
  try {
    const isTest = Boolean(data?.isTest || data?.testRecipientEmail);
    const testRecipientEmail = String(data?.testRecipientEmail || '').trim();
    const configOverride = data?.configOverride && typeof data.configOverride === 'object'
      ? data.configOverride
      : null;

    if (isTest && !testRecipientEmail) {
      throw new functions.https.HttpsError('invalid-argument', 'Informe um e-mail de destino para o teste.');
    }

    return await executeFinanceWeeklyBackup({
      isTest,
      testRecipientEmail,
      configOverride,
      triggerSource: isTest ? 'manual_test' : 'manual'
    });
  } catch (err) {
    console.error('[sendFinanceWeeklyBackupNow] Erro:', err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao enviar backup semanal financeiro.');
  }
});

// =========================================================================
// T.I. (.SERVICE) — ALERTAS AUTOMÁTICOS DE VENCIMENTO (CERTIFICADOS/LICENÇAS)
// =========================================================================

function calcDaysUntilIso(expiryDateStr, todayIso) {
  if (!expiryDateStr || !/^\d{4}-\d{2}-\d{2}/.test(String(expiryDateStr))) return null;
  const clean = String(expiryDateStr).slice(0, 10);
  const expMs = Date.parse(`${clean}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(expMs) || Number.isNaN(todayMs)) return null;
  return Math.round((expMs - todayMs) / 86400000);
}

function escapeHtmlBasic(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatIsoToBr(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(String(dateStr))) return dateStr || '-';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

async function executeItLicenseExpiryAlerts({
  isTest = false,
  testRecipientEmail = '',
  forceResend = false,
  triggerSource = 'scheduled'
} = {}) {
  const { dateIso: todayIso } = getSaoPauloDateParts(new Date());
  const nowIso = new Date().toISOString();

  const snap = await db.collection('it_licenses').get();
  const expired = [];
  const critical7 = [];
  const warning30 = [];

  snap.docs.forEach((docSnap) => {
    const item = { id: docSnap.id, ...docSnap.data() };
    if (item.status === 'Cancelado' || !item.expiryDate) return;

    const daysRemaining = calcDaysUntilIso(item.expiryDate, todayIso);
    if (daysRemaining === null || daysRemaining > 30) return;

    const enriched = { ...item, daysRemaining };

    if (daysRemaining < 0) {
      const lastNotifiedMs = item.notifiedExpiredAt ? Date.parse(item.notifiedExpiredAt) : 0;
      const daysSinceLast = lastNotifiedMs ? (Date.now() - lastNotifiedMs) / 86400000 : 999;
      if (isTest || forceResend || daysSinceLast >= 7) {
        expired.push(enriched);
      }
    } else if (daysRemaining <= 7) {
      if (isTest || forceResend || item.notified7ForExpiry !== item.expiryDate) {
        critical7.push(enriched);
      }
    } else {
      if (isTest || forceResend || item.notified30ForExpiry !== item.expiryDate) {
        warning30.push(enriched);
      }
    }
  });

  const counts = {
    expired: expired.length,
    critical7: critical7.length,
    warning30: warning30.length,
    total: expired.length + critical7.length + warning30.length
  };

  if (counts.total === 0) {
    return { sent: false, reason: 'no_items', counts, itemsCount: 0, recipients: [] };
  }

  const emailSnap = await db.doc('settings/email').get();
  const emailCfg = emailSnap.exists ? (emailSnap.data() || {}) : {};

  const recipientSet = new Set();
  if (isTest && testRecipientEmail) {
    recipientSet.add(testRecipientEmail.trim().toLowerCase());
  } else {
    [...expired, ...critical7, ...warning30].forEach((it) => {
      if (it.notifyEmail) {
        String(it.notifyEmail).split(/[;,]/).map((e) => e.trim().toLowerCase()).filter(Boolean).forEach((e) => recipientSet.add(e));
      }
      if (it.responsibleEmail) {
        String(it.responsibleEmail).split(/[;,]/).map((e) => e.trim().toLowerCase()).filter(Boolean).forEach((e) => recipientSet.add(e));
      }
    });
    if (emailCfg.itEmail) recipientSet.add(String(emailCfg.itEmail).trim().toLowerCase());
    if (emailCfg.adminEmail) recipientSet.add(String(emailCfg.adminEmail).trim().toLowerCase());
    if (recipientSet.size === 0) {
      const fallback = emailCfg.replyToEmail || emailCfg.senderEmail || emailCfg.smtpUser;
      if (fallback) recipientSet.add(String(fallback).trim().toLowerCase());
    }
  }

  const recipients = Array.from(recipientSet).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  if (recipients.length === 0) {
    return { sent: false, reason: 'no_recipients', counts, itemsCount: counts.total, recipients: [] };
  }

  const renderSection = (title, badgeColor, bgTint, list) => {
    if (!list.length) return '';
    const rows = list
      .sort((a, b) => a.daysRemaining - b.daysRemaining)
      .map((it) => {
        const prazo = it.daysRemaining < 0
          ? `Vencido há ${Math.abs(it.daysRemaining)}d`
          : it.daysRemaining === 0
            ? 'Vence HOJE'
            : `${it.daysRemaining} dia(s)`;
        return `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtmlBasic(it.name)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtmlBasic(it.type || 'Licença')}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtmlBasic(it.vendor || '-')}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;white-space:nowrap;">${formatIsoToBr(it.expiryDate)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:${badgeColor};font-weight:700;white-space:nowrap;">${prazo}</td>
          </tr>
        `;
      }).join('');

    return `
      <div style="margin-top:18px;">
        <div style="background:${bgTint};border-left:4px solid ${badgeColor};padding:8px 12px;font-weight:700;color:${badgeColor};font-size:13px;border-radius:4px;">
          ${title} (${list.length})
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:6px;">
          <thead>
            <tr style="background:#f8fafc;color:#64748b;text-align:left;">
              <th style="padding:6px 10px;border-bottom:1px solid #cbd5e1;">Item</th>
              <th style="padding:6px 10px;border-bottom:1px solid #cbd5e1;">Tipo</th>
              <th style="padding:6px 10px;border-bottom:1px solid #cbd5e1;">Fornecedor</th>
              <th style="padding:6px 10px;border-bottom:1px solid #cbd5e1;">Vencimento</th>
              <th style="padding:6px 10px;border-bottom:1px solid #cbd5e1;">Prazo</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  };

  const subjectPrefix = isTest ? '[TESTE] ' : '';
  const subject = `${subjectPrefix}[Nex-Ai T.I.] Alerta de Vencimentos — ${counts.total} item(ns) (${counts.expired} vencido(s), ${counts.critical7} ≤7d, ${counts.warning30} ≤30d)`;

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#0f172a,#1e3a8a);padding:20px 24px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:0.85;">Nex-Ai CLINIC • Tecnologia da Informação</div>
        <h2 style="margin:6px 0 0;font-size:18px;">Alerta de Vencimentos de Licenças e Certificados</h2>
      </div>
      <div style="padding:20px 24px;color:#334155;font-size:13px;line-height:1.5;">
        <p style="margin:0 0 10px;">Foram identificados <strong>${counts.total}</strong> item(ns) vencido(s) ou próximos do vencimento em <strong>${formatIsoToBr(todayIso)}</strong>:</p>
        ${renderSection('Vencidos', '#b91c1c', '#fef2f2', expired)}
        ${renderSection('Crítico (até 7 dias)', '#c2410c', '#fff7ed', critical7)}
        ${renderSection('Atenção (8 a 30 dias)', '#b45309', '#fffbeb', warning30)}
        <div style="margin-top:22px;text-align:center;">
          <a href="https://nexa-index.web.app" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:600;font-size:13px;">Acessar Nex-Ai CLINIC</a>
        </div>
        <p style="margin:18px 0 0;font-size:11px;color:#94a3b8;text-align:center;">Envio automático do módulo .SERVICE &gt; T.I. (${triggerSource}).</p>
      </div>
    </div>
  `;

  const { transporter, settings } = await getTransporter('Nex-Ai CLINIC — T.I.');
  const senderAddress = settings.senderEmail || settings.smtpUser;

  await transporter.sendMail({
    from: `"${settings.senderName || 'Nex-Ai CLINIC — T.I.'}" <${senderAddress}>`,
    to: recipients.join(', '),
    subject,
    html,
    ...(settings.replyToEmail ? { replyTo: settings.replyToEmail } : {})
  });

  if (!isTest) {
    const batch = db.batch();
    expired.forEach((it) => {
      batch.set(db.doc(`it_licenses/${it.id}`), { notifiedExpiredAt: nowIso }, { merge: true });
    });
    critical7.forEach((it) => {
      batch.set(db.doc(`it_licenses/${it.id}`), { notified7ForExpiry: it.expiryDate }, { merge: true });
    });
    warning30.forEach((it) => {
      batch.set(db.doc(`it_licenses/${it.id}`), { notified30ForExpiry: it.expiryDate }, { merge: true });
    });
    await batch.commit();
  }

  await db.collection('email_logs').add({
    module: 'it_licenses',
    subject,
    recipients: recipients.join(', '),
    status: 'SUCCESS',
    triggerSource,
    isTest,
    counts,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }).catch(() => {});

  return { sent: true, recipients, counts, itemsCount: counts.total };
}

exports.scheduledItLicenseExpiryAlerts = functions.pubsub
  .schedule('0 8 * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    try {
      const res = await executeItLicenseExpiryAlerts({ isTest: false, forceResend: false, triggerSource: 'scheduled' });
      console.log('[scheduledItLicenseExpiryAlerts] Resultado:', res);
      return res;
    } catch (err) {
      console.error('[scheduledItLicenseExpiryAlerts] Erro:', err);
      return null;
    }
  });

exports.sendItLicenseAlertsNow = functions.https.onCall(async (data) => {
  try {
    return await executeItLicenseExpiryAlerts({
      isTest: Boolean(data?.isTest),
      testRecipientEmail: String(data?.testRecipientEmail || '').trim(),
      forceResend: Boolean(data?.forceResend),
      triggerSource: data?.isTest ? 'manual_test' : 'manual'
    });
  } catch (err) {
    console.error('[sendItLicenseAlertsNow] Erro:', err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao enviar alertas de vencimento de T.I.');
  }
});

// ============================================================
// ALERTAS AUTOMÁTICOS DE SLA DOS CHAMADOS DE T.I. (75% / VENCIDO)
// ============================================================
const IT_SLA_HOURS_MAP = {
  'Crítico': 2,
  'Alta': 8,
  'Média': 24,
  'Baixa': 48
};

async function executeItSlaAlerts({ isTest = false, triggerSource = 'scheduled' } = {}) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const closedStatuses = new Set(['Resolvida', 'Concluída', 'Cancelada', 'Aguardando Usuário']);

  const [ordersSnap, emailSnap] = await Promise.all([
    db.collection('it_service_orders').get(),
    db.doc('settings/email').get()
  ]);

  const overdueList = [];
  const warning75List = [];

  for (const docSnap of ordersSnap.docs) {
    const t = { id: docSnap.id, ...docSnap.data() };
    if (t.origin === 'internal') continue;
    if (closedStatuses.has(String(t.status || ''))) continue;

    const openMs = Date.parse(t.openDate || t.createdAt || '');
    const slaHours = Number(t.slaHours) || IT_SLA_HOURS_MAP[t.priority] || 24;
    let deadlineMs = Date.parse(t.slaDeadline || '');
    if (!Number.isFinite(deadlineMs) && Number.isFinite(openMs)) {
      deadlineMs = openMs + slaHours * 3600 * 1000;
    }
    if (!Number.isFinite(deadlineMs)) continue;

    if (nowMs > deadlineMs) {
      if (isTest || !t.slaOverdueSentAt) {
        const overHours = Math.max(0.1, (nowMs - deadlineMs) / (3600 * 1000));
        overdueList.push({ ...t, overHours: overHours.toFixed(1), deadlineMs });
      }
    } else if (Number.isFinite(openMs) && deadlineMs > openMs) {
      const ratio = (nowMs - openMs) / (deadlineMs - openMs);
      if (ratio >= 0.75 && (isTest || !t.slaWarning75SentAt)) {
        const leftHours = Math.max(0.1, (deadlineMs - nowMs) / (3600 * 1000));
        warning75List.push({ ...t, leftHours: leftHours.toFixed(1), pct: Math.min(99, Math.round(ratio * 100)), deadlineMs });
      }
    }
  }

  if (overdueList.length === 0 && warning75List.length === 0) {
    return { sent: false, reason: 'none_due', overdueCount: 0, warningCount: 0 };
  }

  const emailCfg = emailSnap.exists ? (emailSnap.data() || {}) : {};
  const isValid = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const rawTeam = [emailCfg.itEmail, emailCfg.adminEmail]
    .filter(Boolean)
    .flatMap((v) => String(v).split(/[;,]/))
    .map((e) => e.trim().toLowerCase())
    .filter(isValid);
  const fallbackTeam = [emailCfg.replyToEmail, emailCfg.senderEmail, emailCfg.smtpUser]
    .filter(Boolean)
    .flatMap((v) => String(v).split(/[;,]/))
    .map((e) => e.trim().toLowerCase())
    .filter(isValid);
  const teamRecipients = Array.from(new Set(rawTeam.length > 0 ? rawTeam : fallbackTeam));

  if (teamRecipients.length === 0) {
    return { sent: false, reason: 'no_recipients', overdueCount: overdueList.length, warningCount: warning75List.length };
  }

  const renderRows = (items, isOverdue) => items.map((t) => {
    const prazoTxt = isOverdue ? `Vencido há ${t.overHours}h` : `${t.pct}% • restam ${t.leftHours}h`;
    const color = isOverdue ? '#b91c1c' : '#b45309';
    return `
      <tr>
        <td style="padding:7px 9px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtmlBasic(t.code || t.id)}</td>
        <td style="padding:7px 9px;border-bottom:1px solid #e2e8f0;color:#334155;">${escapeHtmlBasic(t.title || '-')}</td>
        <td style="padding:7px 9px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtmlBasic(t.sector || '-')}</td>
        <td style="padding:7px 9px;border-bottom:1px solid #e2e8f0;color:#475569;">${escapeHtmlBasic(t.priority || '-')}</td>
        <td style="padding:7px 9px;border-bottom:1px solid #e2e8f0;font-weight:700;color:${color};white-space:nowrap;">${prazoTxt}</td>
      </tr>
    `;
  }).join('');

  const buildSection = (label, color, bg, items, isOverdue) => {
    if (!items.length) return '';
    return `
      <div style="margin-top:16px;">
        <div style="background:${bg};border-left:4px solid ${color};padding:8px 12px;font-weight:700;color:${color};font-size:13px;border-radius:4px;">
          ${label} (${items.length})
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:6px;">
          <thead>
            <tr style="background:#f8fafc;color:#64748b;text-align:left;">
              <th style="padding:6px 9px;border-bottom:1px solid #cbd5e1;">Protocolo</th>
              <th style="padding:6px 9px;border-bottom:1px solid #cbd5e1;">Assunto</th>
              <th style="padding:6px 9px;border-bottom:1px solid #cbd5e1;">Setor</th>
              <th style="padding:6px 9px;border-bottom:1px solid #cbd5e1;">Prioridade</th>
              <th style="padding:6px 9px;border-bottom:1px solid #cbd5e1;">SLA</th>
            </tr>
          </thead>
          <tbody>${renderRows(items, isOverdue)}</tbody>
        </table>
      </div>
    `;
  };

  const subjectPrefix = isTest ? '[TESTE] ' : '';
  const subject = `${subjectPrefix}[Nex-Ai T.I.] Alerta de SLA — ${overdueList.length} vencido(s), ${warning75List.length} em 75%+`;
  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#991b1b,#dc2626);padding:18px 22px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">Nex-Ai CLINIC • Suporte T.I.</div>
        <h2 style="margin:5px 0 0;font-size:18px;">Monitoramento Automático de SLA</h2>
      </div>
      <div style="padding:18px 22px;color:#334155;font-size:13px;line-height:1.5;">
        <p style="margin:0;">Os chamados abaixo atingiram <strong>75% do prazo SLA</strong> ou estão <strong>vencidos</strong>:</p>
        ${buildSection('SLA Vencido', '#b91c1c', '#fef2f2', overdueList, true)}
        ${buildSection('Atenção — 75% ou mais do SLA', '#b45309', '#fffbeb', warning75List, false)}
        <div style="margin-top:20px;text-align:center;">
          <a href="https://nexa-index.web.app" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:600;font-size:13px;">Abrir Módulo .SERVICE &gt; T.I.</a>
        </div>
        <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;text-align:center;">Alerta automático via SMTP (${triggerSource}).</p>
      </div>
    </div>
  `;

  const { transporter, settings } = await getTransporter('Nex-Ai CLINIC — T.I.');
  const senderAddress = settings.senderEmail || settings.smtpUser;

  await transporter.sendMail({
    from: `"${settings.senderName || 'Nex-Ai CLINIC — T.I.'}" <${senderAddress}>`,
    to: teamRecipients.join(', '),
    subject,
    html,
    ...(settings.replyToEmail ? { replyTo: settings.replyToEmail } : {})
  });

  // Notify managers in CC per flagged ticket when distinct from T.I. team
  const teamSet = new Set(teamRecipients);
  const managerBuckets = new Map();
  for (const t of [...overdueList.map(x => ({ ...x, _isOver: true })), ...warning75List.map(x => ({ ...x, _isOver: false }))]) {
    const mgr = String(t.managerEmail || '').trim().toLowerCase();
    if (!mgr || !isValid(mgr) || teamSet.has(mgr)) continue;
    if (!managerBuckets.has(mgr)) managerBuckets.set(mgr, { overdue: [], warning: [] });
    if (t._isOver) managerBuckets.get(mgr).overdue.push(t);
    else managerBuckets.get(mgr).warning.push(t);
  }
  for (const [mgrEmail, bucket] of managerBuckets.entries()) {
    const mgrHtml = `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
        <div style="background:#312e81;padding:16px 20px;color:#ffffff;">
          <div style="font-size:11px;text-transform:uppercase;opacity:0.85;">Nex-Ai CLINIC • Ciência do Gestor</div>
          <h2 style="margin:4px 0 0;font-size:16px;">Alerta de Prazo SLA (T.I.)</h2>
        </div>
        <div style="padding:16px 20px;font-size:13px;color:#334155;">
          ${buildSection('SLA Vencido', '#b91c1c', '#fef2f2', bucket.overdue, true)}
          ${buildSection('Atenção — 75% ou mais do SLA', '#b45309', '#fffbeb', bucket.warning, false)}
        </div>
      </div>
    `;
    await transporter.sendMail({
      from: `"${settings.senderName || 'Nex-Ai CLINIC — T.I.'}" <${senderAddress}>`,
      to: mgrEmail,
      subject: `${subjectPrefix}[Nex-Ai T.I.] [Gestor] Alerta de SLA`,
      html: mgrHtml
    }).catch(() => {});
  }

  if (!isTest) {
    const batch = db.batch();
    overdueList.forEach((t) => {
      batch.set(db.doc(`it_service_orders/${t.id}`), { slaOverdueSentAt: nowIso }, { merge: true });
    });
    warning75List.forEach((t) => {
      batch.set(db.doc(`it_service_orders/${t.id}`), { slaWarning75SentAt: nowIso }, { merge: true });
    });
    await batch.commit();
  }

  await db.collection('email_logs').add({
    module: 'it_sla_alerts',
    subject,
    recipients: teamRecipients.join(', '),
    status: 'SUCCESS',
    triggerSource,
    isTest,
    overdueCount: overdueList.length,
    warningCount: warning75List.length,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  }).catch(() => {});

  return {
    sent: true,
    recipients: teamRecipients,
    overdueCount: overdueList.length,
    warningCount: warning75List.length
  };
}

exports.scheduledItSlaAlerts = functions.pubsub
  .schedule('*/30 * * * *')
  .timeZone('America/Sao_Paulo')
  .onRun(async () => {
    try {
      const res = await executeItSlaAlerts({ isTest: false, triggerSource: 'scheduled' });
      console.log('[scheduledItSlaAlerts] Resultado:', res);
      return res;
    } catch (err) {
      console.error('[scheduledItSlaAlerts] Erro:', err);
      return null;
    }
  });

exports.sendItSlaAlertsNow = functions.https.onCall(async (data) => {
  try {
    return await executeItSlaAlerts({
      isTest: Boolean(data?.isTest),
      triggerSource: data?.isTest ? 'manual_test' : 'manual'
    });
  } catch (err) {
    console.error('[sendItSlaAlertsNow] Erro:', err);
    if (err instanceof functions.https.HttpsError) throw err;
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao enviar alertas de SLA de T.I.');
  }
});

/**
 * Reenvia e-mails de T.I. com erro de entrega na coleção 'mail' (agrupando pelo mais recente por chamado+destinatário).
 */
exports.retryFailedItEmails = functions.https.onCall(async () => {
  try {
    const snap = await db.collection('mail')
      .where('metadata.module', '==', 'it_service')
      .get();

    const failedDocs = snap.docs
      .map((d) => ({ ref: d.ref, id: d.id, data: d.data() || {} }))
      .filter((item) => item.data.delivery && item.data.delivery.state === 'ERROR');

    if (failedDocs.length === 0) {
      return { ok: true, sent: 0, superseded: 0, failed: 0, pendingCount: 0 };
    }

    const { transporter, settings } = await getTransporter('Nex-Ai CLINIC — T.I.');

    try {
      await transporter.verify();
    } catch (verifyErr) {
      console.error('[retryFailedItEmails] Falha na verificação SMTP:', verifyErr.message);
      return {
        ok: false,
        authFailed: true,
        error: verifyErr.message || 'Falha de autenticação SMTP.',
        sent: 0,
        superseded: 0,
        failed: failedDocs.length,
        pendingCount: failedDocs.length
      };
    }

    failedDocs.sort((a, b) => {
      const aTime = String(a.data.metadata?.createdAt || a.data.createdAt || '');
      const bTime = String(b.data.metadata?.createdAt || b.data.createdAt || '');
      return bTime.localeCompare(aTime);
    });

    const latestKeys = new Set();
    const senderAddress = settings.senderEmail || settings.smtpUser;
    const senderName = settings.senderName || 'Nex-Ai CLINIC — T.I.';

    let sent = 0;
    let superseded = 0;
    let failed = 0;
    let lastError = '';

    for (const item of failedDocs) {
      const data = item.data;
      const toArr = Array.isArray(data.to) ? data.to : [data.to].filter(Boolean);
      const recipientsNorm = toArr.map((e) => String(e || '').trim().toLowerCase()).sort().join(',');
      const ticketCode = String(data.metadata?.ticketCode || item.id);
      const groupKey = `${ticketCode}::${recipientsNorm}`;

      if (latestKeys.has(groupKey)) {
        await item.ref.set({
          delivery: {
            state: 'SUPERSEDED',
            endTime: admin.firestore.FieldValue.serverTimestamp(),
            note: 'Substituído por atualização mais recente do chamado.'
          }
        }, { merge: true });
        superseded += 1;
        continue;
      }

      latestKeys.add(groupKey);
      const msg = data.message || {};
      let htmlBody = msg.html || data.html || '';
      const attachments = Array.isArray(msg.attachments) ? [...msg.attachments] : [];

      if (htmlBody && htmlBody.includes('data:image/')) {
        let imgIndex = 0;
        htmlBody = htmlBody.replace(/src=["'](data:image\/(jpeg|jpg|png|webp|gif);base64,([^"']+))["']/gi, (_match, _fullUri, ext, b64) => {
          const cid = `evidencia_${imgIndex++}@nexai.clinic`;
          const safeExt = ext.toLowerCase() === 'jpeg' ? 'jpg' : ext.toLowerCase();
          attachments.push({
            filename: `evidencia_${imgIndex}.${safeExt}`,
            content: Buffer.from(b64, 'base64'),
            cid
          });
          return `src="cid:${cid}"`;
        });
      }

      const mailOptions = {
        from: `"${senderName}" <${senderAddress}>`,
        to: toArr.join(', '),
        subject: msg.subject || data.subject || 'Notificação Nex-Ai CLINIC — T.I.',
        text: msg.text || data.text || '',
        html: htmlBody,
        ...(attachments.length > 0 ? { attachments } : {})
      };
      if (settings.replyToEmail) mailOptions.replyTo = settings.replyToEmail;
      if (settings.bccAudit) mailOptions.bcc = settings.bccAudit;

      try {
        const info = await transporter.sendMail(mailOptions);
        await item.ref.set({
          delivery: {
            state: 'SUCCESS',
            attempts: Number(data.delivery?.attempts || 1) + 1,
            endTime: admin.firestore.FieldValue.serverTimestamp(),
            info: { messageId: info.messageId || '' },
            error: admin.firestore.FieldValue.delete()
          }
        }, { merge: true });
        sent += 1;
      } catch (sendErr) {
        failed += 1;
        lastError = sendErr.message || String(sendErr);
        await item.ref.set({
          delivery: {
            state: 'ERROR',
            attempts: Number(data.delivery?.attempts || 1) + 1,
            endTime: admin.firestore.FieldValue.serverTimestamp(),
            error: lastError
          }
        }, { merge: true });
      }
    }

    return { ok: failed === 0, sent, superseded, failed, lastError };
  } catch (err) {
    console.error('[retryFailedItEmails] Erro:', err);
    throw new functions.https.HttpsError('internal', err.message || 'Erro ao reenviar e-mails de T.I.');
  }
});



