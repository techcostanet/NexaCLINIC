import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';

const DOCS_DIR = 'C:/NexAi/NexAi.CLINIC/docs/COMISSAO';
const PATIENTS_PATH = 'C:/NexAi/NexAi.CLINIC/src/data/allEnrichedPatients.json';
const OUT_PATH = 'C:/NexAi/NexAi.CLINIC/src/data/initialCommissionsData.json';

const MONTH_MAP = [
  { key: 'JANEIRO', num: '01', label: 'Janeiro' },
  { key: 'FEVEREIRO', num: '02', label: 'Fevereiro' },
  { key: 'MARCO', num: '03', label: 'Março' },
  { key: 'ABRIL', num: '04', label: 'Abril' },
  { key: 'MAIO', num: '05', label: 'Maio' },
  { key: 'JUNHO', num: '06', label: 'Junho' },
  { key: 'JULHO', num: '07', label: 'Julho' },
  { key: 'AGOSTO', num: '08', label: 'Agosto' },
  { key: 'SETEMBRO', num: '09', label: 'Setembro' },
  { key: 'OUTUBRO', num: '10', label: 'Outubro' },
  { key: 'NOVEMBRO', num: '11', label: 'Novembro' },
  { key: 'DEZEMBRO', num: '12', label: 'Dezembro' }
];

function stripAccents(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeHeader(str) {
  return stripAccents(str).replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
}

function cleanPatientRawName(raw) {
  let s = String(raw || '').replace(/\r?\n/g, ' ').trim();
  // Remove fragmentos acidentais de referência de célula Excel (ex: D+A30:B31E -> DE)
  s = s.replace(/\+[A-Z]+\d+:[A-Z]+\d+/gi, '');
  let inlineNote = '';
  const markerMatch = s.match(/\s*(?:\*|\s-\s*|\s*-\s*(?=DP\b|RESISTENTE|DIFICIL|DIFICULDADE|ESTA\b|FALENCIA|PERDA))/i);
  if (markerMatch && markerMatch.index > 3) {
    inlineNote = s.slice(markerMatch.index).replace(/^[\s*\-]+/, '').trim();
    s = s.slice(0, markerMatch.index).trim();
  }
  s = s.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  return { cleanName: s.toUpperCase(), inlineNote };
}

function normalizeNameForMatch(str) {
  return stripAccents(cleanPatientRawName(str).cleanName)
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripConnectors(norm) {
  return norm.split(' ').filter(t => t && !['DE', 'DA', 'DO', 'DOS', 'DAS', 'E'].includes(t)).join(' ');
}

function isLegendOrInvalidName(raw) {
  const norm = normalizeNameForMatch(raw);
  if (!norm || norm.length < 4) return true;
  if (/^\d+$/.test(norm)) return true;
  if (/^(LEGENDA|HEMOCULTURA|INFECCAO NAO RELACIONADA|NAO HOUVE CRESCIMENTO|NAO CONTABILIZA|AGUARDANDO|COLETA ATRASADA|LIBERADO DA|PIROGENIA|PACIENTE|PACIENTES|NOME|TOTAL|QTD|NUMERO|OBS)/.test(norm)) {
    return true;
  }
  return false;
}

function formatCellValue(val) {
  if (val === null || val === undefined) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const adjusted = new Date(val.getTime() + 12 * 60 * 60 * 1000);
    return adjusted.toISOString().slice(0, 10);
  }
  if (typeof val === 'number') {
    return val;
  }
  return String(val).replace(/\r\n/g, '\n').trim();
}

function normalizeDateField(val) {
  const formatted = formatCellValue(val);
  if (formatted === '' || formatted === null || formatted === undefined) return '';
  if (typeof formatted === 'number') {
    if (formatted > 20000 && formatted < 65000) {
      const utc = new Date(Date.UTC(1899, 11, 30) + Math.round(formatted) * 86400000);
      return utc.toISOString().slice(0, 10);
    }
    return '';
  }
  const str = String(formatted).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const brMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (brMatch) {
    const day = brMatch[1].padStart(2, '0');
    const month = brMatch[2].padStart(2, '0');
    const year = brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3];
    return `${year}-${month}-${day}`;
  }
  return str;
}

function normalizeRoom(val) {
  const s = String(val || '').replace(/\r?\n/g, ' ').trim();
  if (!s) return '';
  if (/^dp$/i.test(s)) return 'DP';
  const m = s.match(/(\d+)/);
  if (m) return `Salão ${m[1].padStart(2, '0')}`;
  return s;
}

function normalizeShift(val) {
  return String(val || '').replace(/\r?\n/g, ' ').replace(/°/g, 'º').replace(/\s+/g, ' ').trim();
}

function parseRoomAndShiftCombined(combined) {
  const s = String(combined || '').replace(/\r?\n/g, ' ').trim();
  if (!s) return { room: '', shift: '' };
  let room = '';
  const roomMatch = s.match(/(?:sal[ãa]o\s*)?(\d+|dp)\s*[,;-]/i) || s.match(/^(\d+)\s+/);
  if (roomMatch) {
    room = normalizeRoom(roomMatch[1]);
  }
  const shiftMatch = s.match(/(\d+[º°]?\s*(?:s\/?q\/?s|t\/?q\/?s|sqs|tqs)|dp)/i);
  const shift = shiftMatch ? normalizeShift(shiftMatch[1]) : normalizeShift(s.replace(/sal[ãa]o\s*\d+\s*[,;-]?/i, ''));
  return { room, shift };
}

function parseMonthInfo(sheetName) {
  const norm = stripAccents(sheetName).toUpperCase();
  if (norm.includes('FOLHA')) return null;
  if (norm.includes('MICRORGANISMO')) {
    return { competence: '2026-00', monthNum: '00', monthLabel: 'Microrganismos', subType: 'microrganismo' };
  }
  if (norm.includes('RECORRENTE')) {
    return { competence: '2026-00', monthNum: '00', monthLabel: 'Recorrentes', subType: 'recorrente' };
  }
  for (const m of MONTH_MAP) {
    if (norm.includes(m.key)) {
      return { competence: `2026-${m.num}`, monthNum: m.num, monthLabel: m.label, subType: 'mensal' };
    }
  }
  return { competence: '2026-00', monthNum: '00', monthLabel: sheetName, subType: 'mensal' };
}

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function findHeaderRow(rows) {
  for (let i = 0; i < Math.min(8, rows.length); i++) {
    const r = rows[i].map(normalizeHeader);
    if (r.filter(Boolean).length >= 4 && r.some(c => /^(PACIENTE|NOME DO PACIENTE)$/.test(c))) {
      return { idx: i, headers: r };
    }
  }
  return null;
}

function colIndexByRegex(headers, regexList) {
  for (const re of regexList) {
    const idx = headers.findIndex(h => re.test(h));
    if (idx >= 0) return idx;
  }
  return -1;
}

function makeSlugId(prefix, parts) {
  const base = stripAccents(parts.join('-'))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
  return `${prefix}-${base}`;
}

function run() {
  const existingPatients = JSON.parse(fs.readFileSync(PATIENTS_PATH, 'utf8'));
  const betimFirst = [...existingPatients].sort((a, b) => (a.unitId === 'betim' ? -1 : 1) - (b.unitId === 'betim' ? -1 : 1));

  const exactMap = new Map();
  const compactMap = new Map();
  const normEntries = [];
  for (const p of betimFirst) {
    const n = normalizeNameForMatch(p.name);
    if (!n) continue;
    const compact = stripConnectors(n);
    if (!exactMap.has(n)) {
      exactMap.set(n, p);
      if (!compactMap.has(compact)) compactMap.set(compact, p);
      normEntries.push({ norm: n, compact, tokens: compact.split(' '), patient: p });
    }
  }

  const resolvedPatientCache = new Map();
  const missingPatientDrafts = new Map();
  let newPatientCounter = 1;

  function findFuzzyDraftKey(norm) {
    const compact = stripConnectors(norm);
    if (missingPatientDrafts.has(compact)) return compact;
    if (compact.length >= 12) {
      for (const existingKey of missingPatientDrafts.keys()) {
        if (levenshtein(compact, existingKey) <= 2) return existingKey;
      }
    }
    return compact;
  }

  function resolveOrQueuePatient(rawName, hints = {}) {
    const { cleanName, inlineNote } = cleanPatientRawName(rawName);
    const norm = normalizeNameForMatch(cleanName);
    const compact = stripConnectors(norm);
    if (!norm) return { patientId: '', patientName: cleanName, inlineNote };

    let matched = resolvedPatientCache.get(norm) || resolvedPatientCache.get(compact);
    if (!matched) {
      matched = exactMap.get(norm) || compactMap.get(compact);
      if (!matched) {
        const tokens = compact.split(' ').filter(Boolean);
        if (tokens.length >= 2) {
          const prefixCandidates = normEntries.filter(e => {
            if (e.tokens.length < tokens.length) return false;
            return tokens.every((t, idx) => e.tokens[idx] === t);
          });
          if (prefixCandidates.length === 1) {
            matched = prefixCandidates[0].patient;
          }
        }
      }
      if (!matched && compact.length >= 13) {
        let best = null;
        let bestDist = 3;
        for (const e of normEntries) {
          const d = levenshtein(compact, e.compact);
          if (d < bestDist) {
            bestDist = d;
            best = e.patient;
          }
        }
        if (best && bestDist <= 2) {
          matched = best;
        }
      }
      if (matched) {
        resolvedPatientCache.set(norm, matched);
        resolvedPatientCache.set(compact, matched);
      }
    }

    if (matched) {
      return {
        patientId: matched.id,
        patientName: matched.name,
        isExisting: true,
        inlineNote
      };
    }

    const draftKey = findFuzzyDraftKey(norm);
    let draft = missingPatientDrafts.get(draftKey);
    if (!draft) {
      const id = `pat-com-${String(newPatientCounter++).padStart(3, '0')}`;
      draft = {
        id,
        unitId: 'betim',
        unit: 'Betim',
        name: cleanName,
        socialName: '',
        cpf: '',
        birthDate: hints.birthDate || '',
        treatmentStartDate: hints.treatmentStartDate || '',
        patientType: hints.patientType || 'Crônico',
        treatmentStatus: hints.treatmentStatus || 'Ativo',
        treatmentType: hints.room === 'DP' ? 'DP' : 'HD',
        room: hints.room || '',
        shift: hints.shift || '',
        accessType: hints.accessType || '',
        attendingDoctor: hints.attendingDoctor || '',
        isolation: hints.isolation || null,
        deathDate: hints.deathDate || '',
        deathCause: hints.deathCause || '',
        source: 'COMISSAO_EXCEL'
      };
      missingPatientDrafts.set(draftKey, draft);
    } else {
      if (hints.birthDate && !draft.birthDate) draft.birthDate = hints.birthDate;
      if (hints.treatmentStartDate && !draft.treatmentStartDate) draft.treatmentStartDate = hints.treatmentStartDate;
      if (hints.room && !draft.room) draft.room = hints.room;
      if (hints.shift && !draft.shift) draft.shift = hints.shift;
      if (hints.accessType && !draft.accessType) draft.accessType = hints.accessType;
      if (hints.attendingDoctor && !draft.attendingDoctor) draft.attendingDoctor = hints.attendingDoctor;
      if (hints.isolation && !draft.isolation) draft.isolation = hints.isolation;
      if (hints.treatmentStatus === 'Óbito') draft.treatmentStatus = 'Óbito';
      if (hints.deathDate && !draft.deathDate) draft.deathDate = hints.deathDate;
      if (hints.deathCause && !draft.deathCause) draft.deathCause = hints.deathCause;
    }

    return {
      patientId: draft.id,
      patientName: draft.name,
      isExisting: false,
      inlineNote
    };
  }

  const records = [];
  const usedIds = new Set();
  function nextUniqueId(baseId) {
    let candidate = baseId;
    let n = 2;
    while (usedIds.has(candidate)) {
      candidate = `${baseId}-${n++}`;
    }
    usedIds.add(candidate);
    return candidate;
  }

  // 1. PLANILHA CDL.xlsx + PACIENTES COM PERMCATH.xlsx -> domain: 'acesso'
  for (const accessCfg of [
    { file: 'PLANILHA CDL.xlsx', category: 'CDL' },
    { file: 'PACIENTES COM PERMCATH.xlsx', category: 'PERMCATH' }
  ]) {
    const wb = XLSX.read(fs.readFileSync(path.join(DOCS_DIR, accessCfg.file)), { type: 'buffer', cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const mInfo = parseMonthInfo(sheetName);
      if (!mInfo) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
      const hdr = findHeaderRow(rows);
      if (!hdr) continue;

      const h = hdr.headers;
      const idxPat = colIndexByRegex(h, [/^PACIENTE$/]);
      const idxNum = colIndexByRegex(h, [/^(N[ºO]|QT|ACESSO)$/]);
      const idxRoom = colIndexByRegex(h, [/^(SALAO|SALA)$/]);
      const idxShift = colIndexByRegex(h, [/^TURNO$/]);
      const idxDoctor = colIndexByRegex(h, [/^MEDICO$/]);
      const idxAdmission = colIndexByRegex(h, [/^DATA(?: DA)? ADMISSAO$/, /^ADMISSAO$/]);
      const idxImplant = colIndexByRegex(h, [/IMPLANTE$/, /DT 1/, /DATA DO IMPLANTE/, /DATA 1/]);
      const idxImplantRemoval = colIndexByRegex(h, [/IMPLANTE\/RETIRADA/]);
      const idxReason = colIndexByRegex(h, [/MOTIVO/]);
      const idxHistory = colIndexByRegex(h, [/HISTORICO DE ACESSOS/, /MEDIDAS INDEF/, /OBSERVACAO/]);
      const idxStatus = colIndexByRegex(h, [/^STATUS$/, /POSSIBILIDADE DE FAV/]);

      // Algumas planilhas antigas de PERMCATH colocam MOTIVO e Possibilidade de FAV na linha 0
      const row0 = (rows[0] || []).map(normalizeHeader);
      const fallbackMotivoCol = idxReason < 0 ? row0.findIndex(c => /MOTIVO/.test(c)) : -1;
      const fallbackStatusCol = idxStatus < 0 ? row0.findIndex(c => /POSSIBILIDADE/.test(c)) : -1;

      for (let i = hdr.idx + 1; i < rows.length; i++) {
        const r = rows[i];
        const rawPat = r[idxPat];
        if (isLegendOrInvalidName(rawPat)) continue;

        const room = idxRoom >= 0 ? normalizeRoom(r[idxRoom]) : '';
        const shift = idxShift >= 0 ? normalizeShift(r[idxShift]) : '';
        const doctor = idxDoctor >= 0 ? formatCellValue(r[idxDoctor]) : '';
        const admissionDate = idxAdmission >= 0 ? normalizeDateField(r[idxAdmission]) : '';
        const implantDate = idxImplant >= 0 ? normalizeDateField(r[idxImplant]) : '';
        const removalInfo = idxImplantRemoval >= 0 ? normalizeDateField(r[idxImplantRemoval]) : '';
        const reason = idxReason >= 0 ? formatCellValue(r[idxReason]) : (fallbackMotivoCol >= 0 ? formatCellValue(r[fallbackMotivoCol]) : '');
        const history = idxHistory >= 0 ? formatCellValue(r[idxHistory]) : '';
        let statusText = idxStatus >= 0 ? formatCellValue(r[idxStatus]) : (fallbackStatusCol >= 0 ? formatCellValue(r[fallbackStatusCol]) : '');
        if (!statusText && fallbackStatusCol >= 0) {
          statusText = formatCellValue(r[fallbackStatusCol]);
        }

        const resolved = resolveOrQueuePatient(rawPat, {
          room,
          shift,
          treatmentStartDate: admissionDate,
          accessType: accessCfg.category === 'CDL' ? 'Cateter Duplo Lúmen (CDL)' : 'Permcath',
          attendingDoctor: doctor
        });

        records.push({
          id: nextUniqueId(makeSlugId('com-acc', [accessCfg.category, mInfo.competence, String(i), resolved.patientName])),
          domain: 'acesso',
          accessCategory: accessCfg.category,
          unitId: 'betim',
          unit: 'Betim',
          competence: mInfo.competence,
          monthLabel: mInfo.monthLabel,
          year: 2026,
          sequenceNumber: idxNum >= 0 ? formatCellValue(r[idxNum]) : '',
          patientId: resolved.patientId,
          patientName: resolved.patientName,
          patientRawNote: resolved.inlineNote,
          room,
          shift,
          doctor,
          admissionDate,
          implantDate,
          removalInfo,
          reason,
          history,
          status: statusText,
          sourceFile: accessCfg.file,
          sourceSheet: sheetName
        });
      }
    }
  }

  // 2. INFECÇÕES 2026.xlsx -> domain: 'infeccao'
  {
    const file = 'INFECÇÕES 2026.xlsx';
    const wb = XLSX.read(fs.readFileSync(path.join(DOCS_DIR, file)), { type: 'buffer', cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const mInfo = parseMonthInfo(sheetName);
      if (!mInfo) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
      const hdr = findHeaderRow(rows);
      if (!hdr) continue;

      const h = hdr.headers;
      const idxPat = colIndexByRegex(h, [/^PACIENTE$/]);
      const idxQtd = colIndexByRegex(h, [/^QTD$/]);
      const idxMotivo = colIndexByRegex(h, [/^MOTIVO$/]);
      const idxAcesso = colIndexByRegex(h, [/^ACESSO$/]);
      const idxCombinedRS = colIndexByRegex(h, [/^SALAO E TURNO$/]);
      const idxRoom = colIndexByRegex(h, [/^SALAO$/]);
      const idxShift = colIndexByRegex(h, [/^TURNO$/]);
      const idxDate = colIndexByRegex(h, [/^DATA$/]);
      const idxDoctor = colIndexByRegex(h, [/^MEDICO$/]);
      const idxBloodFlag = colIndexByRegex(h, [/^HEMOCULTURA\?$/]);
      const idxAtb = colIndexByRegex(h, [/^ATB/]);
      const idxVanco = colIndexByRegex(h, [/^VANCOMICINA$/]);
      const idxAtbPeriod = colIndexByRegex(h, [/^PERIODO DE ATB$/]);
      const idxCause = colIndexByRegex(h, [/^ANALISE DE CAUSA$/]);
      const idxCultureRes = colIndexByRegex(h, [/^HEMOCULTURA$/]);
      const idxObs = colIndexByRegex(h, [/^OBSERVACOES/]);
      const idxComp = colIndexByRegex(h, [/^CONFORMIDADE ATB$/]);
      const idxHospDeath = colIndexByRegex(h, [/^INTERNACAO \/ OBITO/]);

      for (let i = hdr.idx + 1; i < rows.length; i++) {
        const r = rows[i];
        const rawPat = r[idxPat];
        if (isLegendOrInvalidName(rawPat)) continue;

        let room = idxRoom >= 0 ? normalizeRoom(r[idxRoom]) : '';
        let shift = idxShift >= 0 ? normalizeShift(r[idxShift]) : '';
        if (idxCombinedRS >= 0 && (!room || !shift)) {
          const parsed = parseRoomAndShiftCombined(r[idxCombinedRS]);
          if (!room) room = parsed.room;
          if (!shift) shift = parsed.shift;
        }

        const accessType = idxAcesso >= 0 ? formatCellValue(r[idxAcesso]) : '';
        const doctor = idxDoctor >= 0 ? formatCellValue(r[idxDoctor]) : '';
        const eventDate = idxDate >= 0 ? normalizeDateField(r[idxDate]) : '';

        const resolved = resolveOrQueuePatient(rawPat, {
          room,
          shift,
          accessType,
          attendingDoctor: doctor
        });

        records.push({
          id: nextUniqueId(makeSlugId('com-inf', [mInfo.subType, mInfo.competence, String(i), resolved.patientName])),
          domain: 'infeccao',
          subType: mInfo.subType,
          unitId: 'betim',
          unit: 'Betim',
          competence: mInfo.competence,
          monthLabel: mInfo.monthLabel,
          year: 2026,
          sequenceNumber: idxQtd >= 0 ? formatCellValue(r[idxQtd]) : '',
          patientId: resolved.patientId,
          patientName: resolved.patientName,
          patientRawNote: resolved.inlineNote,
          room,
          shift,
          reason: idxMotivo >= 0 ? formatCellValue(r[idxMotivo]) : '',
          accessType,
          eventDate,
          doctor,
          bloodCultureCollected: idxBloodFlag >= 0 ? formatCellValue(r[idxBloodFlag]) : '',
          antibiotic: idxAtb >= 0 ? formatCellValue(r[idxAtb]) : '',
          vancomycin: idxVanco >= 0 ? formatCellValue(r[idxVanco]) : '',
          antibioticPeriod: idxAtbPeriod >= 0 ? formatCellValue(r[idxAtbPeriod]) : '',
          causeAnalysis: idxCause >= 0 ? formatCellValue(r[idxCause]) : '',
          cultureResult: idxCultureRes >= 0 ? formatCellValue(r[idxCultureRes]) : '',
          observations: idxObs >= 0 ? formatCellValue(r[idxObs]) : '',
          antibioticCompliance: idxComp >= 0 ? formatCellValue(r[idxComp]) : '',
          hospitalizationOrDeath: idxHospDeath >= 0 ? formatCellValue(r[idxHospDeath]) : '',
          sourceFile: file,
          sourceSheet: sheetName
        });
      }
    }
  }

  // 3. PACIENTES EM PRECAUÇÃO.xlsx -> domain: 'precaucao'
  {
    const file = 'PACIENTES EM PRECAUÇÃO.xlsx';
    const wb = XLSX.read(fs.readFileSync(path.join(DOCS_DIR, file)), { type: 'buffer', cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const mInfo = parseMonthInfo(sheetName);
      if (!mInfo) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
      const hdr = findHeaderRow(rows);
      if (!hdr) continue;

      const h = hdr.headers;
      const idxPat = colIndexByRegex(h, [/^PACIENTE$/]);
      const idxQtd = colIndexByRegex(h, [/^QTD$/]);
      const idxRoom = colIndexByRegex(h, [/^SALAO$/]);
      const idxShift = colIndexByRegex(h, [/^TURNO$/]);
      const idxIsolation = colIndexByRegex(h, [/^ISOLAMENTO$/]);
      const idxBaseDate = colIndexByRegex(h, [/^DATA(?: DA| PARA)? COLETA$/]);
      const idxCulture = colIndexByRegex(h, [/^CULTURA$/, /^MOTIVO DO ISOLAMENTO$/]);
      const idxNasal = colIndexByRegex(h, [/^SWAB NASAL$/]);
      const idxPerianal = colIndexByRegex(h, [/^SWAB PERIANAL$/]);
      const idxStatus = colIndexByRegex(h, [/^STATUS$/]);
      const idxCollectedFlag = colIndexByRegex(h, [/^COLETADO$/]);

      // Colunas repetidas após STATUS (ex: DATA DA COLETA / RESULTADO / CONDUTA ou OBSERVACOES)
      const tailCols = [];
      for (let c = (idxStatus >= 0 ? idxStatus + 1 : 10); c < h.length; c++) {
        if (h[c]) tailCols.push({ idx: c, label: h[c] });
      }

      for (let i = hdr.idx + 1; i < rows.length; i++) {
        const r = rows[i];
        const rawPat = r[idxPat];
        if (isLegendOrInvalidName(rawPat)) continue;

        const room = idxRoom >= 0 ? normalizeRoom(r[idxRoom]) : '';
        const shift = idxShift >= 0 ? normalizeShift(r[idxShift]) : '';
        const isolation = idxIsolation >= 0 ? formatCellValue(r[idxIsolation]) : '';
        const targetCollectionDate = idxBaseDate >= 0 ? normalizeDateField(r[idxBaseDate]) : '';
        const cultureOrReason = idxCulture >= 0 ? formatCellValue(r[idxCulture]) : '';
        const nasalSwab = idxNasal >= 0 ? formatCellValue(r[idxNasal]) : '';
        const perianalSwab = idxPerianal >= 0 ? formatCellValue(r[idxPerianal]) : '';
        const status = idxStatus >= 0 ? formatCellValue(r[idxStatus]) : '';
        const collectedFlag = idxCollectedFlag >= 0 ? formatCellValue(r[idxCollectedFlag]) : '';

        const recollections = [];
        for (const tc of tailCols) {
          const val = tc.label.includes('DATA') ? normalizeDateField(r[tc.idx]) : formatCellValue(r[tc.idx]);
          if (val !== '') {
            recollections.push({ label: tc.label, value: String(val) });
          }
        }

        const latestResult = [...recollections].reverse().find(x => x.label.includes('RESULTADO'))?.value || '';
        const latestConduct = [...recollections].reverse().find(x => x.label.includes('CONDUTA') || x.label.includes('OBSERVA'))?.value || '';

        const resolved = resolveOrQueuePatient(rawPat, {
          room,
          shift,
          isolation: isolation.toUpperCase() === 'SIM' ? (cultureOrReason || 'Precaução de Contato') : null
        });

        records.push({
          id: nextUniqueId(makeSlugId('com-prec', [mInfo.competence, String(i), resolved.patientName])),
          domain: 'precaucao',
          unitId: 'betim',
          unit: 'Betim',
          competence: mInfo.competence,
          monthLabel: mInfo.monthLabel,
          year: 2026,
          sequenceNumber: idxQtd >= 0 ? formatCellValue(r[idxQtd]) : '',
          patientId: resolved.patientId,
          patientName: resolved.patientName,
          patientRawNote: resolved.inlineNote,
          room,
          shift,
          isolation,
          collectionDate: targetCollectionDate,
          cultureOrReason,
          nasalSwab,
          perianalSwab,
          status,
          collectedFlag,
          latestResult,
          latestConduct,
          recollections,
          sourceFile: file,
          sourceSheet: sheetName
        });
      }
    }
  }

  // 4. HOSPITALIZAÇÃO 2026.xlsx -> domain: 'hospitalizacao'
  {
    const file = 'HOSPITALIZAÇÃO 2026.xlsx';
    const wb = XLSX.read(fs.readFileSync(path.join(DOCS_DIR, file)), { type: 'buffer', cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const mInfo = parseMonthInfo(sheetName);
      if (!mInfo) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
      const hdr = findHeaderRow(rows);
      if (!hdr) continue;

      const h = hdr.headers;
      const idxPat = colIndexByRegex(h, [/^NOME DO PACIENTE$/, /^PACIENTE$/]);
      const idxNum = colIndexByRegex(h, [/^NUMERO$/, /^N[ºO]$/]);
      const idxRoom = colIndexByRegex(h, [/^SALAO$/]);
      const idxShift = colIndexByRegex(h, [/^TURNO$/]);
      const idxAdm = colIndexByRegex(h, [/DATA DA INTERNACAO/]);
      const idxDisch = colIndexByRegex(h, [/DATA DA ALTA/]);
      const idxReason = colIndexByRegex(h, [/MOTIVO DA INTERNACAO/]);
      const idxPlace = colIndexByRegex(h, [/LOCAL D[AE] INTERNACAO/]);
      const idxTransport = colIndexByRegex(h, [/^CONDUCAO$/]);
      const idxRelated = colIndexByRegex(h, [/RELACIONADO COM A DIALISE/]);
      const idxDays = colIndexByRegex(h, [/QUANTIDADE DE DIAS/]);

      for (let i = hdr.idx + 1; i < rows.length; i++) {
        const r = rows[i];
        const rawPat = r[idxPat];
        if (isLegendOrInvalidName(rawPat)) continue;

        const room = idxRoom >= 0 ? normalizeRoom(r[idxRoom]) : '';
        const shift = idxShift >= 0 ? normalizeShift(r[idxShift]) : '';
        const admissionDate = idxAdm >= 0 ? normalizeDateField(r[idxAdm]) : '';
        const dischargeDate = idxDisch >= 0 ? normalizeDateField(r[idxDisch]) : '';
        const rawDays = idxDays >= 0 ? r[idxDays] : '';
        const parsedDays = typeof rawDays === 'number' && rawDays >= 0 && rawDays < 1000 ? rawDays : null;
        const outcomeExtra = (idxDays >= 0 && r[idxDays + 1]) ? formatCellValue(r[idxDays + 1]) : '';

        const resolved = resolveOrQueuePatient(rawPat, {
          room,
          shift,
          treatmentStatus: String(outcomeExtra).toUpperCase().includes('OBITO') || String(outcomeExtra).toUpperCase().includes('ÓBITO') ? 'Óbito' : undefined
        });

        records.push({
          id: nextUniqueId(makeSlugId('com-hosp', [mInfo.competence, String(i), resolved.patientName])),
          domain: 'hospitalizacao',
          unitId: 'betim',
          unit: 'Betim',
          competence: mInfo.competence,
          monthLabel: mInfo.monthLabel,
          year: 2026,
          sequenceNumber: idxNum >= 0 ? formatCellValue(r[idxNum]) : '',
          patientId: resolved.patientId,
          patientName: resolved.patientName,
          patientRawNote: resolved.inlineNote,
          room,
          shift,
          admissionDate,
          dischargeDate,
          reason: idxReason >= 0 ? formatCellValue(r[idxReason]) : '',
          hospital: idxPlace >= 0 ? formatCellValue(r[idxPlace]) : '',
          transport: idxTransport >= 0 ? formatCellValue(r[idxTransport]) : '',
          dialysisRelated: idxRelated >= 0 ? formatCellValue(r[idxRelated]) : '',
          daysCount: parsedDays,
          outcome: outcomeExtra || (dischargeDate ? 'ALTA' : 'INTERNADO'),
          sourceFile: file,
          sourceSheet: sheetName
        });
      }
    }
  }

  // 5. ÓBITOS -26.xlsx -> domain: 'obito'
  {
    const file = 'ÓBITOS -26.xlsx';
    const wb = XLSX.read(fs.readFileSync(path.join(DOCS_DIR, file)), { type: 'buffer', cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const mInfo = parseMonthInfo(sheetName);
      if (!mInfo) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
      const hdr = findHeaderRow(rows);
      if (!hdr) continue;

      const h = hdr.headers;
      const idxPat = colIndexByRegex(h, [/^PACIENTE$/]);
      const idxQtd = colIndexByRegex(h, [/^QTD$/]);
      const idxRoom = colIndexByRegex(h, [/^SALAO$/]);
      const idxShift = colIndexByRegex(h, [/^TURNO$/]);
      const idxBirth = colIndexByRegex(h, [/^DATA NASCIMENTO$/]);
      const idxStart = colIndexByRegex(h, [/^INICIO DO TRATAMENTO$/]);
      const idxDeath = colIndexByRegex(h, [/^DATA OBITO$/]);
      const idxPrevInc = colIndexByRegex(h, [/PREVALENTE/]);
      const idxClarified = colIndexByRegex(h, [/ESCLARECIDA/]);
      const idxPlace = colIndexByRegex(h, [/^LOCAL$/]);
      const idxCause = colIndexByRegex(h, [/^CAUSA$/]);
      const idxRelated = colIndexByRegex(h, [/RELACIONADO A DIALISE/]);
      const idxDo = colIndexByRegex(h, [/^D\.O$/]);
      const idxDoctorCrm = colIndexByRegex(h, [/MEDICO QUE ATESTOU/]);

      for (let i = hdr.idx + 1; i < rows.length; i++) {
        const r = rows[i];
        const rawPat = r[idxPat];
        if (isLegendOrInvalidName(rawPat)) continue;

        const room = idxRoom >= 0 ? normalizeRoom(r[idxRoom]) : '';
        const shift = idxShift >= 0 ? normalizeShift(r[idxShift]) : '';
        const birthDate = idxBirth >= 0 ? normalizeDateField(r[idxBirth]) : '';
        const treatmentStartDate = idxStart >= 0 ? normalizeDateField(r[idxStart]) : '';
        const deathDate = idxDeath >= 0 ? normalizeDateField(r[idxDeath]) : '';
        const cause = idxCause >= 0 ? formatCellValue(r[idxCause]) : '';
        const doctorCrm = idxDoctorCrm >= 0 ? formatCellValue(r[idxDoctorCrm]) : '';

        const resolved = resolveOrQueuePatient(rawPat, {
          room,
          shift,
          birthDate,
          treatmentStartDate,
          treatmentStatus: 'Óbito',
          deathDate,
          deathCause: cause,
          attendingDoctor: doctorCrm
        });

        records.push({
          id: nextUniqueId(makeSlugId('com-obt', [mInfo.competence, String(i), resolved.patientName])),
          domain: 'obito',
          unitId: 'betim',
          unit: 'Betim',
          competence: mInfo.competence,
          monthLabel: mInfo.monthLabel,
          year: 2026,
          sequenceNumber: idxQtd >= 0 ? formatCellValue(r[idxQtd]) : '',
          patientId: resolved.patientId,
          patientName: resolved.patientName,
          patientRawNote: resolved.inlineNote,
          room,
          shift,
          birthDate,
          treatmentStartDate,
          deathDate,
          prevalentOrIncident: idxPrevInc >= 0 ? formatCellValue(r[idxPrevInc]) : '',
          classification: idxClarified >= 0 ? formatCellValue(r[idxClarified]) : '',
          location: idxPlace >= 0 ? formatCellValue(r[idxPlace]) : '',
          cause,
          dialysisRelated: idxRelated >= 0 ? formatCellValue(r[idxRelated]) : '',
          deathCertificate: idxDo >= 0 ? formatCellValue(r[idxDo]) : '',
          doctorCrm,
          sourceFile: file,
          sourceSheet: sheetName
        });
      }
    }
  }

  const missingPatients = [...missingPatientDrafts.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const statsByDomain = records.reduce((acc, rec) => {
    acc[rec.domain] = (acc[rec.domain] || 0) + 1;
    return acc;
  }, {});

  const output = {
    version: '2026-comissao-seed-v1',
    generatedAt: new Date().toISOString(),
    stats: {
      totalRecords: records.length,
      byDomain: statsByDomain,
      missingPatientsToCreate: missingPatients.length,
      existingPatientsMatched: resolvedPatientCache.size
    },
    missingPatients,
    records
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log('Seed generated at:', OUT_PATH);
  console.log('Stats:', JSON.stringify(output.stats, null, 2));
}

run();
