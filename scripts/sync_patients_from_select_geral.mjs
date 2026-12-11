import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DEFAULT_INPUT_FILES = [
  'C:/Users/Usuario/.gemini/antigravity/brain/18423f58-7ae6-4c21-953e-a6e1fd3113cf/.user_uploaded/media_1797022105420_c3d3b6d1.xls',
  'C:/Users/Usuario/.gemini/antigravity/brain/18423f58-7ae6-4c21-953e-a6e1fd3113cf/.user_uploaded/media_1797022105420_83ad47b2.xls',
  'C:/Users/Usuario/.gemini/antigravity/brain/18423f58-7ae6-4c21-953e-a6e1fd3113cf/.user_uploaded/media_1797022105420_e354d44e.xls'
];

const ENRICHED_PATIENTS_PATH = path.join(ROOT_DIR, 'src', 'data', 'allEnrichedPatients.json');
const COMMISSIONS_SEED_PATH = path.join(ROOT_DIR, 'src', 'data', 'initialCommissionsData.json');

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;?/gi, ' ')
    .replace(/&ordm;?/gi, 'º')
    .replace(/&ordf;?/gi, 'ª')
    .replace(/&ccedil;?/gi, 'ç')
    .replace(/&Ccedil;?/gi, 'Ç')
    .replace(/&atilde;?/gi, 'ã')
    .replace(/&Atilde;?/gi, 'Ã')
    .replace(/&otilde;?/gi, 'õ')
    .replace(/&Otilde;?/gi, 'Õ')
    .replace(/&aacute;?/gi, 'á')
    .replace(/&Aacute;?/gi, 'Á')
    .replace(/&eacute;?/gi, 'é')
    .replace(/&Eacute;?/gi, 'É')
    .replace(/&iacute;?/gi, 'í')
    .replace(/&Iacute;?/gi, 'Í')
    .replace(/&oacute;?/gi, 'ó')
    .replace(/&Oacute;?/gi, 'Ó')
    .replace(/&uacute;?/gi, 'ú')
    .replace(/&Uacute;?/gi, 'Ú')
    .replace(/&acirc;?/gi, 'â')
    .replace(/&ecirc;?/gi, 'ê')
    .replace(/&ocirc;?/gi, 'ô')
    .replace(/&amp;?/gi, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function cleanCell(raw) {
  return decodeHtmlEntities(String(raw || '').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeNameKey(str) {
  return String(str || '')
    .replace(/\*.*$/, '')
    .replace(/\([^)]*\)/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function cleanCpf(val) {
  return String(val || '').replace(/\D/g, '');
}

function formatCpf(val) {
  const d = cleanCpf(val);
  if (d.length === 11) {
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
  }
  return String(val || '').trim();
}

function parseBrDate(val) {
  const m = String(val || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

function normalizeRoom(raw) {
  const s = String(raw || '').trim();
  if (/Sal[ãa]o\s*0?1\b/i.test(s)) return 'Salão 01';
  if (/Sal[ãa]o\s*0?2\b/i.test(s)) return 'Salão 02';
  if (/Sal[ãa]o\s*0?3\b/i.test(s)) return 'Salão 03';
  return s;
}

function mapPatientType(code) {
  const c = String(code || '').trim().toUpperCase();
  if (c === 'T') return 'Trânsito';
  if (c === 'A') return 'Agudo';
  return 'Crônico';
}

function parseSelectGeralFiles(files) {
  const rawRows = [];
  for (const filePath of files) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Arquivo não encontrado: ${filePath}`);
    }
    const buf = fs.readFileSync(filePath);
    const utf8 = buf.toString('utf8');
    const html = utf8.includes('\uFFFD') ? buf.toString('latin1') : utf8;
    const trs = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    let inTable = false;

    for (const tr of trs) {
      const cells = (tr.match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi) || []).map(cleanCell);
      if (cells.length >= 10 && cells[0].toLowerCase() === 'nome' && cells[1].toLowerCase() === 'cpf') {
        inTable = true;
        continue;
      }
      if (!inTable || cells.length < 12 || !cells[0] || cells[0].toLowerCase() === 'nome') continue;

      const parsedWeight = parseFloat(String(cells[8] || '').replace(',', '.'));
      rawRows.push({
        name: cells[0].toUpperCase(),
        cpf: formatCpf(cells[1]),
        cpfClean: cleanCpf(cells[1]),
        birthDate: parseBrDate(cells[2]),
        gender: /fem/i.test(cells[3]) ? 'Feminino' : 'Masculino',
        patientType: mapPatientType(cells[4]),
        city: cells[5],
        state: String(cells[6] || 'MG').toUpperCase(),
        treatmentType: String(cells[7] || 'HD').toUpperCase(),
        dryWeight: Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : null,
        dialysisFrequency: cells[9],
        shift: cells[10],
        room: normalizeRoom(cells[11])
      });
    }
  }

  // Deduplicate by CPF / normalized name (prefer HD as primary treatmentType when patient has dual modality)
  const dedupMap = new Map();
  const duplicateEvents = [];
  for (const row of rawRows) {
    const key = row.cpfClean.length === 11 ? row.cpfClean : normalizeNameKey(row.name);
    const existing = dedupMap.get(key);
    if (!existing) {
      dedupMap.set(key, { ...row });
    } else {
      duplicateEvents.push({
        name: row.name,
        cpf: row.cpf,
        existingModality: existing.treatmentType,
        newModality: row.treatmentType
      });
      const secondaryModality = existing.treatmentType === 'HD' ? row.treatmentType : existing.treatmentType;
      const primary = row.treatmentType === 'HD' ? row : existing;
      dedupMap.set(key, {
        ...existing,
        ...primary,
        dryWeight: primary.dryWeight ?? existing.dryWeight ?? null,
        secondaryTreatmentType: secondaryModality !== primary.treatmentType ? secondaryModality : undefined
      });
    }
  }

  return {
    rawRowCount: rawRows.length,
    uniquePatients: [...dedupMap.values()],
    duplicateEvents
  };
}

function syncLocalDatasets(parsed) {
  const nowIso = new Date().toISOString();
  const currentPatients = JSON.parse(fs.readFileSync(ENRICHED_PATIENTS_PATH, 'utf8'));

  const byCpf = new Map();
  const byName = new Map();
  for (const p of currentPatients) {
    const c = cleanCpf(p.cpf);
    const n = normalizeNameKey(p.name);
    if (c.length === 11 && !byCpf.has(c)) byCpf.set(c, p);
    if (n && !byName.has(n)) byName.set(n, p);
  }

  const matchedIds = new Set();
  const stats = {
    rawRows: parsed.rawRowCount,
    uniqueSpreadsheetPatients: parsed.uniquePatients.length,
    duplicatesMerged: parsed.duplicateEvents.length,
    matchedExisting: 0,
    createdNew: 0,
    inactivatedCount: 0,
    preservedHistoricalStatusCount: 0,
    byRoom: {},
    byShift: {},
    byTreatmentType: {},
    byPatientType: {}
  };

  let nextNumericId = currentPatients.reduce((max, p) => {
    const m = String(p.id || '').match(/^pat-(\d+)$/);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 2090) + 1;

  const updatedActiveMap = new Map();
  for (const src of parsed.uniquePatients) {
    const existing =
      (src.cpfClean.length === 11 ? byCpf.get(src.cpfClean) : null) ||
      byName.get(normalizeNameKey(src.name)) ||
      null;

    const merged = existing
      ? {
          ...existing,
          unitId: 'betim',
          unit: 'Betim',
          name: src.name,
          cpf: src.cpf || existing.cpf || '',
          birthDate: src.birthDate || existing.birthDate || '',
          gender: src.gender || existing.gender || 'Masculino',
          patientType: src.patientType,
          city: src.city || existing.city || 'Betim',
          state: src.state || existing.state || 'MG',
          treatmentType: src.treatmentType,
          ...(src.secondaryTreatmentType ? { secondaryTreatmentType: src.secondaryTreatmentType } : {}),
          dryWeight: src.dryWeight !== null ? src.dryWeight : (existing.dryWeight ?? null),
          dialysisFrequency: src.dialysisFrequency,
          shift: src.shift,
          room: src.room,
          treatmentStatus: 'Ativo',
          ativo: true,
          syncSource: 'SELECT_GERAL_2026_12',
          updatedAt: nowIso
        }
      : {
          id: `pat-${nextNumericId++}`,
          unitId: 'betim',
          unit: 'Betim',
          name: src.name,
          socialName: '',
          cpf: src.cpf,
          birthDate: src.birthDate,
          gender: src.gender,
          chartNumber: `PR-${String(nextNumericId).padStart(6, '0')}`,
          patientType: src.patientType,
          treatmentStatus: 'Ativo',
          ativo: true,
          city: src.city,
          state: src.state,
          treatmentType: src.treatmentType,
          ...(src.secondaryTreatmentType ? { secondaryTreatmentType: src.secondaryTreatmentType } : {}),
          dryWeight: src.dryWeight,
          dialysisFrequency: src.dialysisFrequency,
          shift: src.shift,
          room: src.room,
          accessType: '',
          syncSource: 'SELECT_GERAL_2026_12',
          createdAt: nowIso,
          updatedAt: nowIso
        };

    if (existing) {
      matchedIds.add(existing.id);
      stats.matchedExisting++;
    } else {
      stats.createdNew++;
    }

    updatedActiveMap.set(merged.id, merged);
    stats.byRoom[merged.room] = (stats.byRoom[merged.room] || 0) + 1;
    stats.byShift[merged.shift] = (stats.byShift[merged.shift] || 0) + 1;
    stats.byTreatmentType[merged.treatmentType] = (stats.byTreatmentType[merged.treatmentType] || 0) + 1;
    stats.byPatientType[merged.patientType] = (stats.byPatientType[merged.patientType] || 0) + 1;
  }

  const finalPatients = currentPatients.map(p => {
    if (updatedActiveMap.has(p.id)) {
      return updatedActiveMap.get(p.id);
    }
    const existingStatus = String(p.treatmentStatus || '').trim();
    const keepHistorical = ['Óbito', 'Transplantado', 'Transferido', 'Suspenso'].includes(existingStatus);
    if (keepHistorical) {
      stats.preservedHistoricalStatusCount++;
    } else {
      stats.inactivatedCount++;
    }
    return {
      ...p,
      treatmentStatus: keepHistorical ? existingStatus : 'Inativo',
      ativo: false,
      syncSource: 'SELECT_GERAL_2026_12_INACTIVE',
      updatedAt: nowIso
    };
  });

  for (const [id, pat] of updatedActiveMap.entries()) {
    if (!matchedIds.has(id)) {
      finalPatients.push(pat);
    }
  }

  fs.writeFileSync(ENRICHED_PATIENTS_PATH, JSON.stringify(finalPatients, null, 2), 'utf8');

  // Update initialCommissionsData.json patientId / room / shift links for active patients
  const commData = JSON.parse(fs.readFileSync(COMMISSIONS_SEED_PATH, 'utf8'));
  const activeByName = new Map();
  for (const pat of updatedActiveMap.values()) {
    activeByName.set(normalizeNameKey(pat.name), pat);
  }

  let commRecordsLinked = 0;
  commData.records = (commData.records || []).map(rec => {
    const matchedPat = activeByName.get(normalizeNameKey(rec.patientName));
    if (!matchedPat) return rec;
    commRecordsLinked++;
    return {
      ...rec,
      patientId: matchedPat.id,
      patientName: matchedPat.name,
      unitId: 'betim',
      unit: 'Betim',
      room: matchedPat.room || rec.room || '',
      shift: matchedPat.shift || rec.shift || ''
    };
  });

  commData.activePatientsSync = {
    syncedAt: nowIso,
    source: 'SELECT_GERAL_2026_12',
    activePatientsCount: updatedActiveMap.size,
    commRecordsLinked
  };

  fs.writeFileSync(COMMISSIONS_SEED_PATH, JSON.stringify(commData, null, 2), 'utf8');

  return {
    stats,
    commRecordsLinked,
    finalPatients,
    updatedActivePatients: [...updatedActiveMap.values()],
    commData
  };
}

async function syncToFirestore({ finalPatients, updatedActivePatients, commData }) {
  const admin = (await import('firebase-admin')).default;
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!admin.apps.length) {
    admin.initializeApp({ projectId: 'nexa-index' });
  }
  const db = getFirestore();

  const activeByCpf = new Map();
  const activeByName = new Map();
  for (const p of updatedActivePatients) {
    const c = cleanCpf(p.cpf);
    if (c.length === 11) activeByCpf.set(c, p);
    activeByName.set(normalizeNameKey(p.name), p);
  }

  const patSnap = await db.collection('patients').get();
  const ops = [];
  const matchedActiveIds = new Set();

  for (const docSnap of patSnap.docs) {
    const cur = docSnap.data() || {};
    const curUnit = String(cur.unitId || cur.unit || 'betim').toLowerCase().trim();
    if (curUnit && curUnit !== 'betim' && curUnit !== 'btm') continue;

    const c = cleanCpf(cur.cpf);
    const n = normalizeNameKey(cur.name);
    const act = (c.length === 11 ? activeByCpf.get(c) : null) || activeByName.get(n) || null;

    if (act) {
      matchedActiveIds.add(act.id);
      ops.push({
        ref: docSnap.ref,
        data: {
          unitId: 'betim',
          unit: 'Betim',
          name: act.name,
          cpf: act.cpf,
          birthDate: act.birthDate,
          gender: act.gender,
          patientType: act.patientType,
          city: act.city,
          state: act.state,
          treatmentType: act.treatmentType,
          ...(act.secondaryTreatmentType ? { secondaryTreatmentType: act.secondaryTreatmentType } : {}),
          ...(act.dryWeight !== null ? { dryWeight: act.dryWeight } : {}),
          dialysisFrequency: act.dialysisFrequency,
          shift: act.shift,
          room: act.room,
          treatmentStatus: 'Ativo',
          ativo: true,
          syncSource: 'SELECT_GERAL_2026_12',
          updatedAt: new Date().toISOString()
        }
      });
    } else {
      const existingStatus = String(cur.treatmentStatus || '').trim();
      const keepHistorical = ['Óbito', 'Transplantado', 'Transferido', 'Suspenso'].includes(existingStatus);
      ops.push({
        ref: docSnap.ref,
        data: {
          treatmentStatus: keepHistorical ? existingStatus : 'Inativo',
          ativo: false,
          syncSource: 'SELECT_GERAL_2026_12_INACTIVE',
          updatedAt: new Date().toISOString()
        }
      });
    }
  }

  for (const act of updatedActivePatients) {
    if (!matchedActiveIds.has(act.id)) {
      ops.push({
        ref: db.collection('patients').doc(act.id),
        data: act
      });
    }
  }

  const commSnap = await db.collection('nursing_commissions').get();
  for (const docSnap of commSnap.docs) {
    const rec = docSnap.data() || {};
    const act = activeByName.get(normalizeNameKey(rec.patientName));
    if (!act) continue;
    ops.push({
      ref: docSnap.ref,
      data: {
        patientId: act.id,
        patientName: act.name,
        unitId: 'betim',
        unit: 'Betim',
        room: act.room || rec.room || '',
        shift: act.shift || rec.shift || ''
      }
    });
  }

  for (let i = 0; i < ops.length; i += 400) {
    const chunk = ops.slice(i, i + 400);
    const batch = db.batch();
    chunk.forEach(op => batch.set(op.ref, op.data, { merge: true }));
    await batch.commit();
  }

  await db.collection('settings').doc('patients_active_sync_2026_12_v1').set({
    completed: true,
    activePatientsCount: updatedActivePatients.length,
    totalLocalPatients: finalPatients.length,
    opsApplied: ops.length,
    syncedAt: new Date().toISOString()
  }, { merge: true });

  return { firestoreOps: ops.length };
}

async function main() {
  const args = process.argv.slice(2);
  const pushFirestore = args.includes('--firestore');
  const fileArgs = args.filter(a => !a.startsWith('--'));
  const files = fileArgs.length > 0 ? fileArgs : DEFAULT_INPUT_FILES;

  const parsed = parseSelectGeralFiles(files);
  const localRes = syncLocalDatasets(parsed);

  console.log('=== RESUMO DA SINCRONIZAÇÃO LOCAL (SELECT_GERAL 12/2026) ===');
  console.log(JSON.stringify({
    ...localRes.stats,
    duplicateEvents: parsed.duplicateEvents,
    commRecordsLinked: localRes.commRecordsLinked,
    totalLocalPatientsAfterSync: localRes.finalPatients.length
  }, null, 2));

  if (pushFirestore) {
    const fbRes = await syncToFirestore(localRes);
    console.log('=== RESUMO FIRESTORE ===');
    console.log(JSON.stringify(fbRes, null, 2));
  }
}

main().catch(err => {
  console.error('Erro na sincronização:', err);
  process.exit(1);
});
