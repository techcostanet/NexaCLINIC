import { app } from './config';
import { USE_MOCK } from './mockDb';
import { computeNextPreventiveDate } from '../../data/maintenanceChecklistTemplates';

const LOCAL_STORAGE_EQUIPMENTS_KEY = 'nexa_maintenance_equipments';
const LOCAL_STORAGE_ORDERS_KEY = 'nexa_maintenance_service_orders';

// Initial Seed Data for Clinic & Hospital Equipments (Biomedical, Predial)
const INITIAL_EQUIPMENTS = [
  {
    "id": "EQP-BIO-001",
    "code": "PAT-00101",
    "name": "Máquina de Hemodiálise Fresenius 4008S",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Fresenius Medical Care",
    "model": "4008S Classic",
    "serialNumber": "SN-4008S-9921",
    "sector": "Salão A de Hemodiálise",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-01-15",
    "acquisitionValue": 125000,
    "warrantyUntil": "2026-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-11-20",
    "notes": "Equipamento principal de diálise. Calibração de condutividade e fluxo em dia."
  },
  {
    "id": "EQP-BIO-002",
    "code": "PAT-00102",
    "name": "Sistema de Osmose Reversa Duplo Passo 1500L/h",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "PermeaTech",
    "model": "OSMO-DUO-1500",
    "serialNumber": "SN-OSM-2022-88",
    "sector": "Central de Tratamento de Água (CTA)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2022-06-10",
    "acquisitionValue": 280000,
    "warrantyUntil": "2025-06-10",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-05",
    "nextPreventiveDate": "2026-08-05",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-01",
    "notes": "Controle contínuo de condutividade e teste bacteriológico semanal."
  },
  {
    "id": "EQP-PRED-001",
    "code": "PAT-PRD-001",
    "name": "Grupo Gerador Stemac 250kVA CUMMINS",
    "category": "Infraestrutura",
    "subcategory": "Energia",
    "brand": "Stemac / Cummins",
    "model": "ST-250KVA-SILENT",
    "serialNumber": "GEN-250-8891",
    "sector": "Área Técnica Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2021-11-20",
    "acquisitionValue": 195000,
    "warrantyUntil": "2024-11-20",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-15",
    "nextPreventiveDate": "2026-08-15",
    "requiresCalibration": true,
    "calibrationValidUntil": "2027-01-10",
    "notes": "Teste de transferência automática de carga semanal realizado às terças-feiras."
  },
  {
    "id": "EQP-HD-001",
    "code": "PAT-HD-001",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#1)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34980P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #1 Cronograma Dialisato. Coleta 2025: ago/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-002",
    "code": "PAT-HD-002",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#2)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34981P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #2 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-003",
    "code": "PAT-HD-003",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#3)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34982P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #3 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-004",
    "code": "PAT-HD-004",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#4)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34983P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #4 Cronograma Dialisato. Coleta 2025: dez/25 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-005",
    "code": "PAT-HD-005",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#5)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34984P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #5 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-006",
    "code": "PAT-HD-006",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#6)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34985P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #6 Cronograma Dialisato. Coleta 2025: jun/25 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-007",
    "code": "PAT-HD-007",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#7)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34986P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #7 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-008",
    "code": "PAT-HD-008",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#8)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34987P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #8 Cronograma Dialisato. Coleta 2025: mai/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-009",
    "code": "PAT-HD-009",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#9)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34988P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #9 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-010",
    "code": "PAT-HD-010",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#10)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34989P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #10 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-011",
    "code": "PAT-HD-011",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#11)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34990P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #11 Cronograma Dialisato. Coleta 2025: set/25 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-012",
    "code": "PAT-HD-012",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#12)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34991P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #12 Cronograma Dialisato. Coleta 2025: jun/25 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-013",
    "code": "PAT-HD-013",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#13)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34992P",
    "sector": "Salão 1ª - Ponto 21",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #13 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: mar/26 | Recoleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-014",
    "code": "PAT-HD-014",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#14)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34993P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #14 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-015",
    "code": "PAT-HD-015",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#15)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34994P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #15 Cronograma Dialisato. Coleta 2025: ago/25 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-016",
    "code": "PAT-HD-016",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#16)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34995P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #16 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26 | Recoleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-017",
    "code": "PAT-HD-017",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#17)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34996P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #17 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-018",
    "code": "PAT-HD-018",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#18)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34997P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #18 Cronograma Dialisato. Coleta 2025: jul/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-019",
    "code": "PAT-HD-019",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#19)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J34998P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #19 Cronograma Dialisato. Coleta 2025: mai/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-020",
    "code": "PAT-HD-020",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#20)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35256P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #20 Cronograma Dialisato. Coleta 2025: mai/25"
  },
  {
    "id": "EQP-HD-021",
    "code": "PAT-HD-021",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#21)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35257P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #21 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-022",
    "code": "PAT-HD-022",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#22)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35258P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #22 Cronograma Dialisato. Coleta 2025: nov/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-023",
    "code": "PAT-HD-023",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#23)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35259P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #23 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-024",
    "code": "PAT-HD-024",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#24)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35260P",
    "sector": "Salão 2ª - Ponto 27",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #24 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-025",
    "code": "PAT-HD-025",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#25)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35261P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #25 Cronograma Dialisato. Coleta 2025: jun/25 | Recoleta 2025: ago/25 | Coleta 2026: jan/26 | abr/26"
  },
  {
    "id": "EQP-HD-026",
    "code": "PAT-HD-026",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#26)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35262P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #26 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-027",
    "code": "PAT-HD-027",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#27)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35263P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #27 Cronograma Dialisato. Coleta 2025: set/25 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-028",
    "code": "PAT-HD-028",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#28)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35264P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #28 Cronograma Dialisato. Coleta 2025: set/25 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-029",
    "code": "PAT-HD-029",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#29)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35265P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #29 Cronograma Dialisato. Coleta 2025: fev/26 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-030",
    "code": "PAT-HD-030",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#30)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35266P",
    "sector": "Salão 3º - Ponto BOX 1",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #30 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-031",
    "code": "PAT-HD-031",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#31)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35267P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #31 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: mai/26"
  },
  {
    "id": "EQP-HD-032",
    "code": "PAT-HD-032",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#32)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35268P",
    "sector": "Salão 3º - Ponto 5",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #32 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-033",
    "code": "PAT-HD-033",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#33)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35269P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #33 Cronograma Dialisato. Coleta 2025: fev/26 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-034",
    "code": "PAT-HD-034",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#34)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35270P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #34 Cronograma Dialisato. Coleta 2025: nov/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-035",
    "code": "PAT-HD-035",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#35)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35271P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #35 Cronograma Dialisato. Coleta 2025: 2026"
  },
  {
    "id": "EQP-HD-036",
    "code": "PAT-HD-036",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#36)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35272P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #36 Cronograma Dialisato. Coleta 2025: mai/25"
  },
  {
    "id": "EQP-HD-037",
    "code": "PAT-HD-037",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#37)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35273P",
    "sector": "Salão 1º - Ponto 23",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #37 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-038",
    "code": "PAT-HD-038",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#38)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35274P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #38 Cronograma Dialisato. Coleta 2025: jan/26 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-039",
    "code": "PAT-HD-039",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#39)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35275P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #39 Cronograma Dialisato. Coleta 2025: mai/26 | Coleta 2026: mai/26"
  },
  {
    "id": "EQP-HD-040",
    "code": "PAT-HD-040",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#40)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35276P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #40 Cronograma Dialisato. Coleta 2025: mai/25"
  },
  {
    "id": "EQP-HD-041",
    "code": "PAT-HD-041",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#41)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35277P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #41 Cronograma Dialisato. Coleta 2025: fev/26 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-042",
    "code": "PAT-HD-042",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#42)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35278P",
    "sector": "Salão 3º - Ponto 6",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #42 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-043",
    "code": "PAT-HD-043",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#43)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35279P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #43 Cronograma Dialisato. Coleta 2025: dez/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-044",
    "code": "PAT-HD-044",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#44)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35280P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #44 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-045",
    "code": "PAT-HD-045",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#45)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35281P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #45 Cronograma Dialisato. Coleta 2025: nov/25"
  },
  {
    "id": "EQP-HD-046",
    "code": "PAT-HD-046",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#46)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35282P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #46 Cronograma Dialisato. Coleta 2025: jan/26 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-047",
    "code": "PAT-HD-047",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#47)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35283P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #47 Cronograma Dialisato. Coleta 2025: nov/25"
  },
  {
    "id": "EQP-HD-048",
    "code": "PAT-HD-048",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#48)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35284P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #48 Cronograma Dialisato. Coleta 2025: jan/26 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-049",
    "code": "PAT-HD-049",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#49)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35285P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #49 Cronograma Dialisato. Coleta 2025: out/25"
  },
  {
    "id": "EQP-HD-050",
    "code": "PAT-HD-050",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#50)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35286P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #50 Cronograma Dialisato. Coleta 2025: dez/25"
  },
  {
    "id": "EQP-HD-051",
    "code": "PAT-HD-051",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#51)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35287P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #51 Cronograma Dialisato. Coleta 2025: dez/25"
  },
  {
    "id": "EQP-HD-052",
    "code": "PAT-HD-052",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#52)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35288P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #52 Cronograma Dialisato. Coleta 2025: nov/25"
  },
  {
    "id": "EQP-HD-053",
    "code": "PAT-HD-053",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#53)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35289P",
    "sector": "Salão 1º - Ponto ???",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #53 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-054",
    "code": "PAT-HD-054",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#54)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35290P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #54 Cronograma Dialisato. Coleta 2025: set/25"
  },
  {
    "id": "EQP-HD-055",
    "code": "PAT-HD-055",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#55)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35291P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #55 Cronograma Dialisato. Coleta 2025: 2026"
  },
  {
    "id": "EQP-HD-056",
    "code": "PAT-HD-056",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#56)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35292P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #56 Cronograma Dialisato. Coleta 2025: jun/25"
  },
  {
    "id": "EQP-HD-057",
    "code": "PAT-HD-057",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#57)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35293P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #57 Cronograma Dialisato. Coleta 2025: mai/25"
  },
  {
    "id": "EQP-HD-058",
    "code": "PAT-HD-058",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#58)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35294P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #58 Cronograma Dialisato. Coleta 2025: jul/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-059",
    "code": "PAT-HD-059",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#59)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35295P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #59 Cronograma Dialisato. Coleta 2025: jul/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-060",
    "code": "PAT-HD-060",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#60)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35296P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #60 Cronograma Dialisato. Coleta 2025: jun/25"
  },
  {
    "id": "EQP-HD-061",
    "code": "PAT-HD-061",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#61)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35297P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #61 Cronograma Dialisato. Coleta 2025: jun/25"
  },
  {
    "id": "EQP-HD-062",
    "code": "PAT-HD-062",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#62)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35298P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #62 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: mai/26"
  },
  {
    "id": "EQP-HD-063",
    "code": "PAT-HD-063",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#63)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35556P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #63 Cronograma Dialisato. Coleta 2025: mai/26 | Coleta 2026: mai/26"
  },
  {
    "id": "EQP-HD-064",
    "code": "PAT-HD-064",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#64)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35557P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #64 Cronograma Dialisato. Coleta 2025: jul/25 | Recoleta 2025: out/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-065",
    "code": "PAT-HD-065",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#65)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35558P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #65 Cronograma Dialisato. Coleta 2025: out/25"
  },
  {
    "id": "EQP-HD-066",
    "code": "PAT-HD-066",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#66)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35559P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #66 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-067",
    "code": "PAT-HD-067",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#67)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35560P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #67 Cronograma Dialisato. Coleta 2025: dez/25"
  },
  {
    "id": "EQP-HD-068",
    "code": "PAT-HD-068",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#68)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35561P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #68 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-069",
    "code": "PAT-HD-069",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#69)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35562P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #69 Cronograma Dialisato. Coleta 2025: set/25"
  },
  {
    "id": "EQP-HD-070",
    "code": "PAT-HD-070",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#70)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35563P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #70 Cronograma Dialisato. Coleta 2025: mai/26 | Recoleta 2025: jan/00 | Coleta 2026: abr/26, mai/26 | Recoleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-071",
    "code": "PAT-HD-071",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#71)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35564P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #71 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-072",
    "code": "PAT-HD-072",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#72)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35565P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #72 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-073",
    "code": "PAT-HD-073",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#73)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35566P",
    "sector": "Regional Externa",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #73 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-074",
    "code": "PAT-HD-074",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#74)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35567P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #74 Cronograma Dialisato. Coleta 2025: mai/26 | Coleta 2026: mai/26"
  },
  {
    "id": "EQP-HD-075",
    "code": "PAT-HD-075",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#75)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35568P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #75 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: fev/26"
  },
  {
    "id": "EQP-HD-076",
    "code": "PAT-HD-076",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#76)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35569P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #76 Cronograma Dialisato. Coleta 2025: ago/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-077",
    "code": "PAT-HD-077",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#77)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35570P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #77 Cronograma Dialisato. Coleta 2025: dez/25"
  },
  {
    "id": "EQP-HD-078",
    "code": "PAT-HD-078",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#78)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35571P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #78 Cronograma Dialisato. Coleta 2025: set/25"
  },
  {
    "id": "EQP-HD-079",
    "code": "PAT-HD-079",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#79)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35572P",
    "sector": "Salão 1º - Ponto 7",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #79 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-080",
    "code": "PAT-HD-080",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#80)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35573P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #80 Cronograma Dialisato. Coleta 2025: dez/25"
  },
  {
    "id": "EQP-HD-081",
    "code": "PAT-HD-081",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#81)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35574P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #81 Cronograma Dialisato. Coleta 2025: ago/25"
  },
  {
    "id": "EQP-HD-082",
    "code": "PAT-HD-082",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#82)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35575P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #82 Cronograma Dialisato. Coleta 2025: set/25 | Recoleta 2025: out/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-083",
    "code": "PAT-HD-083",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#83)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35576P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #83 Cronograma Dialisato. Coleta 2025: jun/25 | Recoleta 2025: jul/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-084",
    "code": "PAT-HD-084",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#84)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35577P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #84 Cronograma Dialisato. Coleta 2025: mai/25 | Recoleta 2025: out/25"
  },
  {
    "id": "EQP-HD-085",
    "code": "PAT-HD-085",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#85)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35578P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #85 Cronograma Dialisato. Coleta 2025: jun/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-086",
    "code": "PAT-HD-086",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#86)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35579P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #86 Cronograma Dialisato. Coleta 2025: 2026"
  },
  {
    "id": "EQP-HD-087",
    "code": "PAT-HD-087",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#87)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35580P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #87 Cronograma Dialisato. Coleta 2025: ago/25 | Recoleta 2025: out/25"
  },
  {
    "id": "EQP-HD-088",
    "code": "PAT-HD-088",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#88)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35581P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #88 Cronograma Dialisato. Coleta 2025: mai/25 | Coleta 2026: jun/26"
  },
  {
    "id": "EQP-HD-089",
    "code": "PAT-HD-089",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#89)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35582P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #89 Cronograma Dialisato. Coleta 2025: ago/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-090",
    "code": "PAT-HD-090",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#90)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35583P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #90 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-091",
    "code": "PAT-HD-091",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#91)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35584P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #91 Cronograma Dialisato. Coleta 2025: nov/25"
  },
  {
    "id": "EQP-HD-092",
    "code": "PAT-HD-092",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#92)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35585P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #92 Cronograma Dialisato. Coleta 2025: 2026"
  },
  {
    "id": "EQP-HD-093",
    "code": "PAT-HD-093",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#93)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35586P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #93 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-094",
    "code": "PAT-HD-094",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#94)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35587P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #94 Cronograma Dialisato. Coleta 2025: dez/25"
  },
  {
    "id": "EQP-HD-095",
    "code": "PAT-HD-095",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#95)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35588P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #95 Cronograma Dialisato. Coleta 2025: jul/25 | Recoleta 2025: out/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-096",
    "code": "PAT-HD-096",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#96)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35589P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #96 Cronograma Dialisato. Coleta 2025: out/25"
  },
  {
    "id": "EQP-HD-097",
    "code": "PAT-HD-097",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#97)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35590P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #97 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: jan/26"
  },
  {
    "id": "EQP-HD-098",
    "code": "PAT-HD-098",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#98)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35591P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #98 Cronograma Dialisato. Coleta 2025: 2026"
  },
  {
    "id": "EQP-HD-099",
    "code": "PAT-HD-099",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#99)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35592P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #99 Cronograma Dialisato. Coleta 2025: 2026 | Coleta 2026: abr/26"
  },
  {
    "id": "EQP-HD-100",
    "code": "PAT-HD-100",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#100)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35593P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #100 Cronograma Dialisato. Coleta 2025: out/25"
  },
  {
    "id": "EQP-HD-101",
    "code": "PAT-HD-101",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#101)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35594P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #101 Cronograma Dialisato. Coleta 2025: ago/25 | Coleta 2026: jul/26"
  },
  {
    "id": "EQP-HD-102",
    "code": "PAT-HD-102",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#102)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35595P",
    "sector": "Salão 2º - Ponto 23",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #102 Cronograma Dialisato. Coleta 2025: mar/26 | Coleta 2026: mar/26"
  },
  {
    "id": "EQP-HD-103",
    "code": "PAT-HD-103",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#103)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35596P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #103 Cronograma Dialisato. Coleta 2025: jun/25 | Recoleta 2025: jul/25"
  },
  {
    "id": "EQP-HD-104",
    "code": "PAT-HD-104",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#104)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35598P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #104 Cronograma Dialisato. Coleta 2025: mai/25"
  },
  {
    "id": "EQP-HD-105",
    "code": "PAT-HD-105",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#105)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35597P",
    "sector": "Salão de Hemodiálise (Geral)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Item #105 Cronograma Dialisato. Coleta 2025: mai/25"
  },
  {
    "id": "EQP-HD-106",
    "code": "PAT-HD-106",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#106)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J39997P",
    "sector": "Salão 01 - Box 02",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Equipamento Salão 01 Ponto 06. Escala oficial de hemodiálise."
  },
  {
    "id": "EQP-HD-107",
    "code": "PAT-HD-107",
    "name": "Máquina de Hemodiálise Nipro Diamax 220F (#107)",
    "category": "Biomédico",
    "subcategory": "Hemodiálise",
    "brand": "Nipro",
    "model": "DIAMAX 220F",
    "serialNumber": "24J35669P",
    "sector": "Salão 01 - Box 03",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2024-01-15",
    "acquisitionValue": 120000,
    "warrantyUntil": "2027-01-15",
    "preventiveIntervalDays": 90,
    "lastPreventiveDate": "2026-05-10",
    "nextPreventiveDate": "2026-08-10",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Equipamento Salão 01 Ponto 10. Escala oficial de hemodiálise."
  },
  {
    "id": "EQP-OSM-001",
    "code": "PAT-OSM-001",
    "name": "Osmose Portátil DELTAMED (ORP150.0367)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "DELTAMED",
    "model": "ORP150.0367",
    "serialNumber": "ORP150.0367",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: jun/26"
  },
  {
    "id": "EQP-OSM-002",
    "code": "PAT-OSM-002",
    "name": "Osmose Portátil DELTAMED (ORP150.0579)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "DELTAMED",
    "model": "ORP150.0579",
    "serialNumber": "ORP150.0579",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: 05/06/2026 - referente a Coleta 20/05"
  },
  {
    "id": "EQP-OSM-003",
    "code": "PAT-OSM-003",
    "name": "Osmose Portátil DELTAMED (ORP150.0584)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "DELTAMED",
    "model": "ORP150.0584",
    "serialNumber": "ORP150.0584",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: 05/06/2026 - referente a Coleta 20/05"
  },
  {
    "id": "EQP-OSM-004",
    "code": "PAT-OSM-004",
    "name": "Osmose Portátil DELTAMED (ORP150.0585)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "DELTAMED",
    "model": "ORP150.0585",
    "serialNumber": "ORP150.0585",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: jun/26"
  },
  {
    "id": "EQP-OSM-005",
    "code": "PAT-OSM-005",
    "name": "Osmose Portátil DELTAMED (ORP150.0369)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "DELTAMED",
    "model": "ORP150.0369",
    "serialNumber": "ORP150.0369",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: 05/06/2026 - referente a Coleta 20/05"
  },
  {
    "id": "EQP-OSM-006",
    "code": "PAT-OSM-006",
    "name": "Osmose Portátil IPABRAS (911.567)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "IPABRAS",
    "model": "911.567",
    "serialNumber": "911.567",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: jun/26"
  },
  {
    "id": "EQP-OSM-007",
    "code": "PAT-OSM-007",
    "name": "Osmose Portátil VEXER (181217-06.01.01.01)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "VEXER",
    "model": "181217-06.01.01.01",
    "serialNumber": "181217-06.01.01.01",
    "sector": "Regional Externa (Diálise Externa)",
    "criticality": "Alta",
    "status": "Em Operação",
    "acquisitionDate": "2023-06-01",
    "acquisitionValue": 45000,
    "warrantyUntil": "2026-06-01",
    "preventiveIntervalDays": 30,
    "lastPreventiveDate": "2026-07-01",
    "nextPreventiveDate": "2026-08-01",
    "requiresCalibration": true,
    "calibrationValidUntil": "2026-12-31",
    "notes": "Osmose Portátil - Diálise Externa. Coleta: Todo mês é realizado - a partir de 04/26 | Recoleta 2026: jul/26"
  },
  {
    "id": "EQP-OSMF-001",
    "code": "PAT-OSMF-001",
    "name": "OSMOSE 1 (Fixa STDAH)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "ATTENDACE SOLUÇÕES EM TRATAMENTO DE ÁGUA",
    "model": "Osmose Reversa Duplo Passo",
    "serialNumber": "180020250901",
    "sector": "Tratamento de Água (ETA)",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 30,
    "checklistTemplateId": "osmose_fixa",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Osmose Reversa Fixa #1 da clínica DIALIZE Betim (preventiva mensal obrigatória com foto)."
  },
  {
    "id": "EQP-OSMF-002",
    "code": "PAT-OSMF-002",
    "name": "OSMOSE 2 (Fixa STDAH)",
    "category": "Biomédico",
    "subcategory": "Tratamento de Água",
    "brand": "ATTENDACE SOLUÇÕES EM TRATAMENTO DE ÁGUA",
    "model": "Osmose Reversa Duplo Passo",
    "serialNumber": "PENDENTE-OSM2",
    "sector": "Tratamento de Água (ETA)",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 30,
    "checklistTemplateId": "osmose_fixa",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Osmose Reversa Fixa #2 da clínica DIALIZE Betim (preventiva mensal obrigatória com foto)."
  },
  {
    "id": "EQP-REP-001",
    "code": "PAT-REP-001",
    "name": "Reprocessadora de Capilar SAUBERN (#1)",
    "category": "Biomédico",
    "subcategory": "Reúso",
    "brand": "SAUBERN",
    "model": "QUALITY1",
    "serialNumber": "PENDENTE-REP1",
    "sector": "Reúso",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 180,
    "checklistTemplateId": "reprocessadora_saubern",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Reprocessadora de dialisadores #1 — preventiva semestral."
  },
  {
    "id": "EQP-REP-002",
    "code": "PAT-REP-002",
    "name": "Reprocessadora de Capilar SAUBERN (#2)",
    "category": "Biomédico",
    "subcategory": "Reúso",
    "brand": "SAUBERN",
    "model": "QUALITY1",
    "serialNumber": "PENDENTE-REP2",
    "sector": "Reúso",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 180,
    "checklistTemplateId": "reprocessadora_saubern",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Reprocessadora de dialisadores #2 — preventiva semestral."
  },
  {
    "id": "EQP-REP-003",
    "code": "PAT-REP-003",
    "name": "Reprocessadora de Capilar SAUBERN (#3)",
    "category": "Biomédico",
    "subcategory": "Reúso",
    "brand": "SAUBERN",
    "model": "QUALITY1",
    "serialNumber": "PENDENTE-REP3",
    "sector": "Reúso",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 180,
    "checklistTemplateId": "reprocessadora_saubern",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Reprocessadora de dialisadores #3 — preventiva semestral."
  },
  {
    "id": "EQP-REP-004",
    "code": "PAT-REP-004",
    "name": "Reprocessadora de Capilar SAUBERN (#4)",
    "category": "Biomédico",
    "subcategory": "Reúso",
    "brand": "SAUBERN",
    "model": "QUALITY1",
    "serialNumber": "PENDENTE-REP4",
    "sector": "Reúso",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 180,
    "checklistTemplateId": "reprocessadora_saubern",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Reprocessadora de dialisadores #4 — preventiva semestral."
  },
  {
    "id": "EQP-REP-005",
    "code": "PAT-REP-005",
    "name": "Reprocessadora de Capilar SAUBERN (#5)",
    "category": "Biomédico",
    "subcategory": "Reúso",
    "brand": "SAUBERN",
    "model": "QUALITY1",
    "serialNumber": "PENDENTE-REP5",
    "sector": "Reúso",
    "criticality": "Alta",
    "status": "Em Operação",
    "preventiveIntervalDays": 180,
    "checklistTemplateId": "reprocessadora_saubern",
    "nextPreventiveDate": "2027-01-01",
    "requiresCalibration": true,
    "notes": "Reprocessadora de dialisadores #5 — preventiva semestral."
  }
];


const INITIAL_SERVICE_ORDERS = [
  {
    id: 'OS-2026-0001',
    code: 'OS-2026-0001',
    equipmentId: 'EQP-BIO-001',
    equipmentName: 'Máquina de Hemodiálise Fresenius 4008S',
    equipmentCategory: 'Biomédico',
    sector: 'Salão A de Hemodiálise',
    type: 'Corretiva',
    priority: 'Alta',
    status: 'Concluída',
    requesterName: 'Dra. Márcia Oliveira',
    requesterSector: 'Enfermagem / Salão A',
    assignedTechnician: 'Eng. Roberto Lima (Engenharia Clínica)',
    description: 'Alarme sonoro intermitente de baixa pressão de fluxo de diassat durante a sessão.',
    diagnostic: 'Substituído filtro da válvula de entrada e limpo o sensor de pressão. Testes de estanqueidade e fluxo aprovados.',
    openDate: '2026-07-28T08:30:00.000Z',
    completionDate: '2026-07-28T11:45:00.000Z',
    partsUsed: [
      { itemId: 'PROD-VLV-01', name: 'Filtro da Válvula de Entrada 4008S', quantity: 1, unitCost: 180.00 }
    ],
    laborCost: 250.00,
    totalCost: 430.00
  }
];


export const sanitizeTIEquipments = (list) => {
  if (!Array.isArray(list)) return [];
  return list.filter(e => {
    if (!e) return false;
    const cat = String(e.category || '').toLowerCase();
    const subcat = String(e.subcategory || '').toLowerCase();
    const id = String(e.id || '').toLowerCase();
    const name = String(e.name || '').toLowerCase();
    const code = String(e.code || '').toLowerCase();
    const sector = String(e.sector || '').toLowerCase();

    if (cat.includes('ti') || cat.includes('software') || cat.includes('hardware')) return false;
    if (subcat.includes('servidor') || subcat.includes('impressora') || subcat.includes('erp')) return false;
    if (id.includes('ti-') || id.includes('sw-') || id.includes('eqp-ti') || id.includes('eqp-sw')) return false;
    if (code.includes('ti-') || code.includes('sw-') || code.includes('pat-ti') || code.includes('pat-sw')) return false;
    if (name.includes('servidor') || name.includes('poweredge') || name.includes('zebra') || name.includes('licença nexa')) return false;
    if (sector.includes('ti data center')) return false;

    return true;
  });
};

export const sanitizeTIOrders = (list) => {
  if (!Array.isArray(list)) return [];
  return list.filter(o => {
    if (!o) return false;
    const cat = String(o.equipmentCategory || o.category || '').toLowerCase();
    const eqId = String(o.equipmentId || '').toLowerCase();
    const type = String(o.type || '').toLowerCase();
    const desc = String(o.description || '').toLowerCase();
    const name = String(o.equipmentName || '').toLowerCase();
    const tech = String(o.assignedTechnician || '').toLowerCase();
    const req = String(o.requesterName || '').toLowerCase();

    if (cat.includes('ti') || cat.includes('software') || cat.includes('hardware')) return false;
    if (eqId.includes('ti') || eqId.includes('sw')) return false;
    if (type.includes('ti')) return false;
    if (desc.includes('servidor') || desc.includes('poweredge') || desc.includes('zebra')) return false;
    if (name.includes('servidor') || name.includes('poweredge') || name.includes('zebra')) return false;
    if (tech.includes('ti') || req.includes('ti')) return false;

    return true;
  });
};

const getStoredEquipments = () => {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_EQUIPMENTS_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length >= INITIAL_EQUIPMENTS.length) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Erro ao ler equipments do localStorage:', e);
  }
  localStorage.setItem(LOCAL_STORAGE_EQUIPMENTS_KEY, JSON.stringify(INITIAL_EQUIPMENTS));
  return INITIAL_EQUIPMENTS;
};

const saveStoredEquipments = (equipments) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_EQUIPMENTS_KEY, JSON.stringify(equipments));
  } catch (e) {
    console.warn('Erro ao salvar equipments no localStorage:', e);
  }
};

const getStoredOrders = () => {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.warn('Erro ao ler service orders do localStorage:', e);
  }
  localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(INITIAL_SERVICE_ORDERS));
  return INITIAL_SERVICE_ORDERS;
};

const saveStoredOrders = (orders) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(orders));
  } catch (e) {
    console.warn('Erro ao salvar service orders no localStorage:', e);
  }
};

// ----------------------------------------------------------------------
// EQUIPMENT / ATIVOS APIS
// ----------------------------------------------------------------------

export const getEquipments = async () => {
  if (USE_MOCK) return getStoredEquipments();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'equipments'));
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (items.length === 0) {
      const { doc, writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const colRef = collection(db, 'equipments');
      for (const eq of INITIAL_EQUIPMENTS) {
        const newRef = doc(colRef, eq.id);
        batch.set(newRef, { ...eq, createdAt: new Date().toISOString() });
      }
      await batch.commit();
      const newSnap = await getDocs(collection(db, 'equipments'));
      return sanitizeTIEquipments(newSnap.docs.map(d => ({ ...d.data(), id: d.id })));
    }
    return sanitizeTIEquipments(items);
  } catch (err) {
    console.error('Erro ao carregar equipments do Firestore:', err);
    return getStoredEquipments();
  }
};

export const getEquipmentById = async (idOrCode) => {
  if (!idOrCode) return null;
  const search = String(idOrCode).trim().toLowerCase();

  // Busca no Firestore caso online
  if (!USE_MOCK) {
    try {
      const { getFirestore, doc, getDoc, collection, query, where, getDocs } = await import('firebase/firestore');
      const db = getFirestore(app);

      // 1. Tenta buscar diretamente pelo ID do documento
      const directDoc = await getDoc(doc(db, 'equipments', idOrCode));
      if (directDoc.exists()) {
        return { ...directDoc.data(), id: directDoc.id };
      }

      // 2. Tenta buscar pelo campo 'code' (ex: PAT-HD-001)
      const qCode = query(collection(db, 'equipments'), where('code', '==', idOrCode));
      const snapCode = await getDocs(qCode);
      if (!snapCode.empty) {
        const d = snapCode.docs[0];
        return { ...d.data(), id: d.id };
      }
    } catch (e) {
      console.warn('Erro na busca direta do equipamento no Firestore:', e);
    }
  }

  // Fallback: busca na lista completa sanitizada
  const list = await getEquipments();
  return list.find(e => 
    String(e.id || '').toLowerCase() === search || 
    String(e.code || '').toLowerCase() === search
  ) || null;
};

export const saveEquipment = async (equipmentData) => {
  if (USE_MOCK) {
    const list = getStoredEquipments();
    if (equipmentData.id) {
      const idx = list.findIndex(e => e.id === equipmentData.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...equipmentData, updatedAt: new Date().toISOString() };
      else list.push({ ...equipmentData, createdAt: new Date().toISOString() });
    } else {
      const newId = `EQP-${Date.now().toString(36).toUpperCase()}`;
      equipmentData = { id: newId, ...equipmentData, createdAt: new Date().toISOString() };
      list.push(equipmentData);
    }
    saveStoredEquipments(list);
    return equipmentData;
  }

  try {
    const { getFirestore, collection, doc, setDoc, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    if (equipmentData.id) {
      await setDoc(doc(db, 'equipments', equipmentData.id), {
        ...equipmentData,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      return equipmentData;
    } else {
      const docRef = await addDoc(collection(db, 'equipments'), {
        ...equipmentData,
        createdAt: new Date().toISOString()
      });
      return { id: docRef.id, ...equipmentData };
    }
  } catch (err) {
    console.error('Erro ao salvar equipamento no Firestore:', err);
    return saveEquipment({ ...equipmentData });
  }
};

export const deleteEquipment = async (id) => {
  if (USE_MOCK) {
    const list = getStoredEquipments().filter(e => e.id !== id);
    saveStoredEquipments(list);
    return { success: true, id };
  }
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'equipments', id));
    return { success: true, id };
  } catch (err) {
    console.error('Erro ao deletar equipamento no Firestore:', err);
    const list = getStoredEquipments().filter(e => e.id !== id);
    saveStoredEquipments(list);
    return { success: true, id };
  }
};

// ----------------------------------------------------------------------
// SERVICE ORDERS (ORDENS DE SERVIÇO) APIS
// ----------------------------------------------------------------------

export const getServiceOrders = async () => {
  if (USE_MOCK) return getStoredOrders();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'service_orders'));
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (items.length === 0) {
      const { doc, writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);
      const colRef = collection(db, 'service_orders');
      for (const os of INITIAL_SERVICE_ORDERS) {
        const newRef = doc(colRef, os.id);
        batch.set(newRef, { ...os, createdAt: new Date().toISOString() });
      }
      await batch.commit();
      const newSnap = await getDocs(collection(db, 'service_orders'));
      return sanitizeTIOrders(newSnap.docs.map(d => ({ ...d.data(), id: d.id })));
    }
    return items;
  } catch (err) {
    console.error('Erro ao carregar service_orders do Firestore:', err);
    return getStoredOrders();
  }
};

export const saveServiceOrder = async (orderData, updateNote = '', notifyEmail = true) => {
  const isNew = !orderData.id;
  const now = new Date().toISOString();

  orderData.managerEmail = String(orderData.managerEmail || '').trim().toLowerCase() || '';

  if (isNew) {
    const dateStr = new Date().getFullYear();
    const count = getStoredOrders().length + 1;
    const seqStr = String(count).padStart(4, '0');
    orderData.code = orderData.code || `OS-${dateStr}-${seqStr}`;
    orderData.openDate = orderData.openDate || now;
    orderData.status = orderData.status || 'Aberta';
    orderData.priority = orderData.priority || 'Média';
    orderData.type = orderData.type || 'Corretiva';
    orderData.partsUsed = orderData.partsUsed || [];
    orderData.laborCost = Number(orderData.laborCost || 0);
    orderData.totalCost = Number(orderData.totalCost || 0);
    orderData.timelineLogs = [
      {
        id: `log-${Date.now()}`,
        date: now,
        author: orderData.requesterName || 'Solicitante',
        status: orderData.status,
        note: 'Chamado aberto no sistema.'
      }
    ];
  } else {
    orderData.timelineLogs = orderData.timelineLogs || [];
    if (updateNote || orderData.status) {
      orderData.timelineLogs.unshift({
        id: `log-${Date.now()}`,
        date: now,
        author: orderData.lastUpdatedBy || 'Técnico Manutenção',
        status: orderData.status,
        note: updateNote || `Status alterado para: ${orderData.status}`
      });
    }
  }

  // Handle Automatic Email Notification
  if (notifyEmail && orderData.requesterEmail) {
    const notification = {
      date: now,
      recipientEmail: orderData.requesterEmail,
      subject: `[NexaSERVICE] Atualização na Ordem de Serviço ${orderData.code}`,
      status: orderData.status,
      equipment: orderData.equipmentName,
      note: updateNote || (isNew ? 'Sua solicitação foi recebida e está aguardando triagem técnica.' : `A Ordem de Serviço mudou para o status: ${orderData.status}`),
      sent: true
    };

    orderData.emailNotifications = orderData.emailNotifications || [];
    orderData.emailNotifications.unshift(notification);
    
    console.log(`📧 [Notificação E-mail Enviada para ${orderData.requesterEmail}]:`, notification.subject, notification.note);
  }

  if (USE_MOCK) {
    const list = getStoredOrders();
    if (!isNew) {
      const idx = list.findIndex(o => o.id === orderData.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...orderData, updatedAt: now };
      else list.push({ ...orderData, createdAt: now });
    } else {
      const newId = `OS-${Date.now().toString(36).toUpperCase()}`;
      orderData = { id: newId, ...orderData, createdAt: now };
      list.push(orderData);
    }
    saveStoredOrders(list);
    return orderData;
  }

  try {
    const { getFirestore, collection, doc, setDoc, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    if (!isNew) {
      await setDoc(doc(db, 'service_orders', orderData.id), {
        ...orderData,
        updatedAt: now
      }, { merge: true });
      return orderData;
    } else {
      const docRef = await addDoc(collection(db, 'service_orders'), {
        ...orderData,
        createdAt: now
      });
      return { id: docRef.id, ...orderData };
    }
  } catch (err) {
    console.error('Erro ao salvar service order no Firestore, utilizando salvamento resiliente:', err);
    const list = getStoredOrders();
    if (!isNew) {
      const idx = list.findIndex(o => o.id === orderData.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...orderData, updatedAt: now };
      else list.push({ ...orderData, createdAt: now });
    } else {
      const newId = `OS-${Date.now().toString(36).toUpperCase()}`;
      orderData = { id: newId, ...orderData, createdAt: now };
      list.unshift(orderData);
    }
    saveStoredOrders(list);
    return orderData;
  }
};

export const deleteServiceOrder = async (id) => {
  if (USE_MOCK) {
    const list = getStoredOrders().filter(o => o.id !== id);
    saveStoredOrders(list);
    return { success: true, id };
  }
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'service_orders', id));
    return { success: true, id };
  } catch (err) {
    console.error('Erro ao deletar service order no Firestore:', err);
    const list = getStoredOrders().filter(o => o.id !== id);
    saveStoredOrders(list);
    return { success: true, id };
  }
};

export const createPublicMaintenanceTicket = async (ticketData) => {
  const now = new Date().toISOString();
  const dateStr = new Date().getFullYear();
  let count = 1;
  try {
    const existing = await getServiceOrders();
    count = (existing?.length || 0) + 1;
  } catch (e) {
    count = Math.floor(1000 + Math.random() * 9000);
  }
  const seqStr = String(count).padStart(4, '0');
  const code = `OS-${dateStr}-${seqStr}`;

  const payload = {
    ...ticketData,
    code,
    type: ticketData.type || 'Corretiva',
    priority: ticketData.priority || 'Média',
    status: 'Aberta',
    openDate: now,
    source: 'QR Code Patrimônio',
    partsUsed: [],
    laborCost: 0,
    totalCost: 0,
    timelineLogs: [
      {
        id: `log-${Date.now()}`,
        date: now,
        author: ticketData.requesterName || 'Chamado QR Code',
        status: 'Aberta',
        note: `Chamado aberto via QR Code por ${ticketData.requesterName || 'Colaborador'}.`
      }
    ]
  };

  // Se o chamado for grave/urgente, atualiza o status operacional do equipamento
  if (ticketData.equipmentId && ['Alta', 'Crítico', 'Urgente'].includes(ticketData.priority)) {
    try {
      const eq = await getEquipmentById(ticketData.equipmentId);
      if (eq) {
        await saveEquipment({ ...eq, status: 'Em Manutenção' });
      }
    } catch (err) {
      console.warn('Erro ao atualizar status do equipamento para Em Manutenção:', err);
    }
  }

  return saveServiceOrder(payload, 'Abertura via QR Code no salão', Boolean(ticketData.requesterEmail));
};

// ----------------------------------------------------------------------
// REAL-TIME FIRESTORE CLOUD LISTENERS (SINCRONIZAÇÃO EM TEMPO REAL)
// ----------------------------------------------------------------------

export const subscribeToServiceOrders = (callback) => {
  if (USE_MOCK) {
    callback(getStoredOrders());
    return () => {};
  }
  let unsubscribe = () => {};
  import('firebase/firestore').then(({ getFirestore, collection, onSnapshot }) => {
    const db = getFirestore(app);
    unsubscribe = onSnapshot(collection(db, 'service_orders'), (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (items.length > 0) {
        items.sort((a, b) => new Date(b.createdAt || b.openDate || 0) - new Date(a.createdAt || a.openDate || 0));
        callback(items);
      } else {
        getServiceOrders().then(callback);
      }
    }, (err) => {
      console.error("Erro no listener real-time de service_orders:", err);
      callback(getStoredOrders());
    });
  }).catch(err => {
    console.error("Erro ao carregar Firestore no listener de service_orders:", err);
  });

  return () => unsubscribe();
};

export const subscribeToEquipments = (callback) => {
  if (USE_MOCK) {
    callback(getStoredEquipments());
    return () => {};
  }
  let unsubscribe = () => {};
  import('firebase/firestore').then(({ getFirestore, collection, onSnapshot }) => {
    const db = getFirestore(app);
    unsubscribe = onSnapshot(collection(db, 'equipments'), (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (items.length > 0) {
        callback(items);
      } else {
        getEquipments().then(callback);
      }
    }, (err) => {
      console.error("Erro no listener real-time de equipments:", err);
      callback(getStoredEquipments());
    });
  }).catch(err => {
    console.error("Erro ao carregar Firestore no listener de equipments:", err);
  });

  return () => unsubscribe();
};

// ----------------------------------------------------------------------
// IT SERVICE ORDERS (ORDENS DE SERVIÇO & SUPORTE DE T.I.) APIS
// ----------------------------------------------------------------------

const LOCAL_STORAGE_IT_ORDERS_KEY = 'nexa_it_service_orders';

export const SLA_HOURS_MAP = {
  'Crítico': 2,
  'Alta': 8,
  'Média': 24,
  'Baixa': 48
};

export const calculateSlaDeadline = (priority, startDateStr = null) => {
  const hours = SLA_HOURS_MAP[priority] || 24;
  const start = startDateStr ? new Date(startDateStr) : new Date();
  const deadline = new Date(start.getTime() + hours * 60 * 60 * 1000);
  return deadline.toISOString();
};

export const INITIAL_IT_SERVICE_ORDERS = [];

const getStoredITOrders = () => {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_IT_ORDERS_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Erro ao ler IT service orders do localStorage:', e);
  }
  return [];
};

const saveStoredITOrders = (orders) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_IT_ORDERS_KEY, JSON.stringify(orders));
  } catch (e) {
    console.warn('Erro ao salvar IT service orders no localStorage:', e);
  }
};

export const getITServiceOrders = async () => {
  if (USE_MOCK) return getStoredITOrders();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'it_service_orders'));
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    items.sort((a, b) => new Date(b.createdAt || b.openDate || 0) - new Date(a.createdAt || a.openDate || 0));
    saveStoredITOrders(items);
    return items;
  } catch (err) {
    console.error('Erro ao carregar it_service_orders do Firestore:', err);
    return getStoredITOrders();
  }
};

// ==========================================
// T.I. REAL EMAIL DELIVERY (SMTP via 'mail' queue)
// ==========================================
const IT_PORTAL_BASE_URL = 'https://nexa-index.web.app';

const escapeHtmlIT = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const enqueueITEmailNotification = async ({
  to,
  subject,
  html,
  text = '',
  ticketCode = '',
  eventType = 'update'
}) => {
  const recipients = Array.isArray(to)
    ? Array.from(new Set(to.map(e => String(e || '').trim().toLowerCase()).filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))))
    : String(to || '').split(/[;,]/).map(e => e.trim().toLowerCase()).filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));

  if (recipients.length === 0) return { queued: false, reason: 'no_valid_recipient' };
  if (USE_MOCK) {
    console.log('📧 [MOCK Mail T.I.]:', { to: recipients, subject });
    return { queued: true, mock: true };
  }
  try {
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await addDoc(collection(db, 'mail'), {
      to: recipients.length === 1 ? recipients[0] : recipients,
      message: {
        subject,
        text: text || subject,
        html
      },
      metadata: {
        module: 'it_service',
        ticketCode,
        eventType,
        createdAt: new Date().toISOString()
      }
    });
    return { queued: true, recipients };
  } catch (err) {
    console.warn('Erro ao enfileirar e-mail de T.I. na coleção mail:', err);
    return { queued: false, error: err?.message || String(err) };
  }
};

export const buildITTicketEmailHtml = (orderData, { isNew = false, updateNote = '', isResolved = false, isManagerCopy = false, attachmentDataUrl = '' } = {}) => {
  const code = orderData.code || 'TI';
  const trackUrl = `${IT_PORTAL_BASE_URL}/ti?protocolo=${encodeURIComponent(code)}`;
  const evalUrl = `${IT_PORTAL_BASE_URL}/ti?avaliar=${encodeURIComponent(code)}`;

  const statusColors = {
    'Aberta': { bg: '#e0f2fe', text: '#0369a1' },
    'Em Triagem': { bg: '#ede9fe', text: '#6d28d9' },
    'Em Atendimento': { bg: '#e0e7ff', text: '#4338ca' },
    'Aguardando Usuário': { bg: '#fef3c7', text: '#b45309' },
    'Aguardando Peça': { bg: '#ffedd5', text: '#c2410c' },
    'Resolvida': { bg: '#dcfce7', text: '#15803d' },
    'Concluída': { bg: '#dcfce7', text: '#15803d' },
    'Cancelada': { bg: '#fee2e2', text: '#991b1b' }
  };
  const sc = statusColors[orderData.status] || { bg: '#f1f5f9', text: '#334155' };
  const heading = isNew
    ? 'Chamado Registrado com Sucesso'
    : isResolved
      ? 'Seu Chamado foi Resolvido'
      : 'Atualização do seu Chamado';

  const noteText = updateNote || (isNew
    ? 'Recebemos sua solicitação e nossa equipe de T.I. já foi notificada.'
    : `O status do seu chamado foi atualizado para ${orderData.status}.`);

  const csatBlock = !isManagerCopy && isResolved && !orderData.csatRating ? `
    <div style="margin-top:18px;padding:16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;text-align:center;">
      <div style="font-size:14px;font-weight:700;color:#166534;margin-bottom:4px;">Como foi nosso atendimento?</div>
      <div style="font-size:12px;color:#15803d;margin-bottom:12px;">Leva apenas 5 segundos para avaliar com 1 a 5 estrelas.</div>
      <a href="${evalUrl}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:700;font-size:13px;">⭐ Avaliar Atendimento</a>
    </div>
  ` : '';

  const managerBanner = isManagerCopy ? `
    <div style="margin-bottom:14px;padding:10px 12px;background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px;font-size:12px;color:#312e81;">
      <strong>Cópia para ciência do gestor</strong> — Solicitante: <strong>${escapeHtmlIT(orderData.requesterName || 'Colaborador')}</strong> (${escapeHtmlIT(orderData.sector || 'Geral')}).
    </div>
  ` : '';

  const managerRow = orderData.managerEmail
    ? `<tr><td style="padding:5px 10px;color:#64748b;font-size:12px;">Gestor</td><td style="padding:5px 10px;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.managerEmail)}</td></tr>`
    : '';

  const greetingLine = isManagerCopy
    ? `Olá, Gestor. ${escapeHtmlIT(noteText)}`
    : `Olá, <strong>${escapeHtmlIT(orderData.requesterName || 'Colaborador')}</strong>. ${escapeHtmlIT(noteText)}`;

  const assetRow = orderData.assetCode
    ? `<tr><td style="padding:5px 0;color:#64748b;font-size:12px;">Ativo</td><td style="padding:5px 0;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.assetCode)} ${orderData.assetName ? '— ' + escapeHtmlIT(orderData.assetName) : ''}</td></tr>`
    : '';

  const solutionBlock = (orderData.diagnostic || orderData.solutionApplied) ? `
    <div style="margin-top:14px;padding:12px 14px;background:#f8fafc;border-left:4px solid #4f46e5;border-radius:6px;font-size:12px;color:#334155;">
      ${orderData.diagnostic ? `<div style="margin-bottom:4px;"><strong>Diagnóstico:</strong> ${escapeHtmlIT(orderData.diagnostic)}</div>` : ''}
      ${orderData.solutionApplied ? `<div><strong>Solução:</strong> ${escapeHtmlIT(orderData.solutionApplied)}</div>` : ''}
    </div>
  ` : '';

  const effectiveImg = (attachmentDataUrl && String(attachmentDataUrl).startsWith('data:image/'))
    ? attachmentDataUrl
    : (isNew && orderData.attachmentDataUrl && String(orderData.attachmentDataUrl).startsWith('data:image/') ? orderData.attachmentDataUrl : '');
  const attachmentBlock = effectiveImg ? `
    <div style="margin-top:14px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;text-align:center;">
      <div style="font-size:11px;font-weight:700;color:#64748b;margin-bottom:6px;text-transform:uppercase;">Print / Anexo</div>
      <img src="${effectiveImg}" alt="Anexo do chamado" style="max-width:100%;max-height:360px;border-radius:6px;border:1px solid #cbd5e1;" />
    </div>
  ` : '';

  return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#312e81,#4f46e5);padding:18px 22px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:0.8px;text-transform:uppercase;opacity:0.85;">Nex-Ai CLINIC • Suporte T.I.</div>
        <h2 style="margin:4px 0 0;font-size:18px;font-weight:700;">${heading}</h2>
      </div>
      <div style="padding:20px 22px;color:#334155;">
        ${managerBanner}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <span style="font-size:15px;font-weight:800;color:#1e293b;">${escapeHtmlIT(code)}</span>
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;background:${sc.bg};color:${sc.text};">${escapeHtmlIT(orderData.status)}</span>
        </div>
        <p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#334155;">${greetingLine}</p>
        <table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;">
          <tbody>
            <tr><td style="padding:5px 10px;color:#64748b;font-size:12px;">Assunto</td><td style="padding:5px 10px;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.title)}</td></tr>
            <tr><td style="padding:5px 10px;color:#64748b;font-size:12px;">Setor</td><td style="padding:5px 10px;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.sector)}</td></tr>
            <tr><td style="padding:5px 10px;color:#64748b;font-size:12px;">Categoria</td><td style="padding:5px 10px;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.category)}</td></tr>
            <tr><td style="padding:5px 10px;color:#64748b;font-size:12px;">Prioridade</td><td style="padding:5px 10px;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.priority)} (${orderData.slaHours || 24}h)</td></tr>
            <tr><td style="padding:5px 10px;color:#64748b;font-size:12px;">Técnico</td><td style="padding:5px 10px;color:#0f172a;font-size:12px;font-weight:600;text-align:right;">${escapeHtmlIT(orderData.assignedTechnician || 'Em atribuição')}</td></tr>
            ${managerRow}
            ${assetRow}
          </tbody>
        </table>
        ${solutionBlock}
        ${attachmentBlock}
        ${csatBlock}
        <div style="margin-top:18px;text-align:center;">
          <a href="${trackUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:600;font-size:13px;">Acompanhar Chamado</a>
        </div>
        <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;text-align:center;">Mensagem automática — não responda este e-mail.</p>
      </div>
    </div>
  `;
};

const getITTeamAlertRecipients = async () => {
  if (USE_MOCK) return [];
  try {
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'settings', 'email'));
    if (!snap.exists()) return [];
    const cfg = snap.data() || {};
    const list = [cfg.itEmail, cfg.adminEmail, cfg.replyToEmail, cfg.senderEmail, cfg.smtpUser]
      .filter(Boolean)
      .flatMap(v => String(v).split(/[;,]/))
      .map(e => e.trim().toLowerCase())
      .filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    // Prefer dedicated itEmail/adminEmail first if present
    const preferred = [cfg.itEmail, cfg.adminEmail]
      .filter(Boolean)
      .flatMap(v => String(v).split(/[;,]/))
      .map(e => e.trim().toLowerCase())
      .filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    return Array.from(new Set(preferred.length > 0 ? preferred : list));
  } catch (err) {
    console.warn('Erro ao ler settings/email para alerta T.I.:', err);
    return [];
  }
};

const resolveRequesterNotificationEmail = async (orderData) => {
  const isValid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const directEmail = String(orderData?.requesterEmail || '').trim().toLowerCase();

  if (directEmail && isValid(directEmail) && !directEmail.endsWith('@nexa.com')) {
    return directEmail;
  }

  if (!USE_MOCK && orderData?.requesterId) {
    try {
      const { getFirestore, doc, getDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      const uSnap = await getDoc(doc(db, 'users', orderData.requesterId));
      if (uSnap.exists()) {
        const uData = uSnap.data() || {};
        const notif = String(uData.notificationEmail || '').trim().toLowerCase();
        if (notif && isValid(notif)) return notif;
        const loginEmail = String(uData.email || '').trim().toLowerCase();
        if (loginEmail && isValid(loginEmail)) return loginEmail;
      }
    } catch (_) {}
  }

  return (directEmail && isValid(directEmail)) ? directEmail : '';
};

export const saveITServiceOrder = async (orderData, updateNote = '', notifyEmail = true, options = {}) => {
  const isNew = !orderData.id;
  const now = new Date().toISOString();
  const { isRequesterReply = false, notifyTeam = false, attachmentDataUrl = '' } = options || {};

  orderData.managerEmail = String(orderData.managerEmail || '').trim().toLowerCase() || '';

  if (isNew) {
    const dateStr = new Date().getFullYear();
    let count = 1;
    try {
      const stored = getStoredITOrders();
      count = (stored?.length || 0) + 1;
      if (!USE_MOCK) {
        const { getFirestore, collection, getDocs } = await import('firebase/firestore');
        const db = getFirestore(app);
        const snap = await getDocs(collection(db, 'it_service_orders'));
        if (!snap.empty) {
          count = Math.max(count, snap.size + 1);
          snap.docs.forEach(docSnap => {
            const c = docSnap.data().code;
            if (c && c.startsWith(`TI-${dateStr}-`)) {
              const num = parseInt(c.replace(`TI-${dateStr}-`, ''), 10);
              if (!isNaN(num) && num >= count) count = num + 1;
            }
          });
        }
      }
    } catch (e) {
      console.warn('Erro ao calcular sequência do chamado de T.I.:', e);
    }

    const seqStr = String(count).padStart(4, '0');
    orderData.code = orderData.code || `TI-${dateStr}-${seqStr}`;
    orderData.openDate = orderData.openDate || now;
    orderData.status = orderData.status || 'Aberta';
    orderData.priority = orderData.priority || 'Média';
    orderData.category = orderData.category || 'Hardware';
    orderData.subcategory = orderData.subcategory || 'Geral';
    orderData.sector = orderData.sector || 'Geral';
    orderData.origin = orderData.origin || 'user'; // 'user' | 'public' | 'internal'
    orderData.taskType = orderData.taskType || (orderData.origin === 'internal' ? 'Preventiva' : null);
    if (orderData.origin === 'internal') {
      orderData.requesterName = orderData.requesterName || 'Equipe T.I.';
      orderData.requesterSector = orderData.requesterSector || 'T.I.';
    }
    orderData.assetId = orderData.assetId || null;
    orderData.assetCode = orderData.assetCode || null;
    orderData.assetName = orderData.assetName || null;
    orderData.attachmentDataUrl = orderData.attachmentDataUrl || null;
    orderData.attachmentName = orderData.attachmentName || null;
    orderData.roundId = orderData.roundId || null;
    orderData.csatRating = orderData.csatRating || null;
    orderData.csatComment = orderData.csatComment || null;
    orderData.csatRatedAt = orderData.csatRatedAt || null;
    orderData.slaHours = SLA_HOURS_MAP[orderData.priority] || 24;
    orderData.slaDeadline = orderData.slaDeadline || calculateSlaDeadline(orderData.priority, orderData.openDate);
    orderData.partsUsed = orderData.partsUsed || [];
    orderData.laborCost = Number(orderData.laborCost || 0);
    orderData.totalCost = Number(orderData.totalCost || 0);
    const initialNote = updateNote || (orderData.origin === 'internal'
      ? 'Tarefa interna proativa cadastrada pela equipe de T.I.'
      : orderData.origin === 'public'
        ? 'Chamado aberto pelo portal público /ti.'
        : 'Chamado de T.I. aberto no sistema.');
    orderData.timelineLogs = [
      {
        id: `log-${Date.now()}`,
        date: now,
        author: orderData.requesterName || (orderData.origin === 'internal' ? 'Equipe T.I.' : 'Solicitante'),
        status: orderData.status,
        note: initialNote
      }
    ];
  } else {
    orderData.timelineLogs = orderData.timelineLogs || [];
    if (updateNote || orderData.status) {
      orderData.timelineLogs.unshift({
        id: `log-${Date.now()}`,
        date: now,
        author: orderData.lastUpdatedBy || 'Técnico T.I.',
        status: orderData.status,
        note: updateNote || `Status alterado para: ${orderData.status}`
      });
    }
    if (orderData.priority && !orderData.slaDeadline) {
      orderData.slaDeadline = calculateSlaDeadline(orderData.priority, orderData.openDate || now);
    }
    if (['Resolvida', 'Cancelada', 'Concluída'].includes(orderData.status) && !orderData.completionDate) {
      orderData.completionDate = now;
    }
  }

  // Handle Automatic Real Email Notification (via Firestore 'mail' -> processMailQueue SMTP)
  const isResolved = ['Resolvida', 'Concluída'].includes(orderData.status);
  const reqEmailNorm = await resolveRequesterNotificationEmail(orderData);
  const mgrEmailNorm = String(orderData.managerEmail || '').trim().toLowerCase();
  const isValidEmailIT = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  if (notifyEmail && orderData.origin !== 'internal') {
    const noteForEmail = updateNote || (isNew
      ? 'Seu chamado de T.I. foi aberto e está na fila de atendimento.'
      : `Status atualizado para: ${orderData.status}`);

    // Requester replied / added info / followed up -> notify T.I. team + Manager (not echo back to requester)
    if (!isNew && isRequesterReply) {
      getITTeamAlertRecipients().then((teamEmails) => {
        const targets = teamEmails.filter(e => e !== reqEmailNorm);
        if (targets.length === 0) return;
        const subject = `[Nex-Ai T.I.] 💬 Nova interação no chamado ${orderData.code} — ${orderData.title}`;
        const html = buildITTicketEmailHtml(orderData, {
          isNew: false,
          updateNote: noteForEmail,
          isResolved: false,
          attachmentDataUrl
        });
        enqueueITEmailNotification({
          to: targets,
          subject,
          html,
          text: `${subject}\n${noteForEmail}\nAcompanhe no módulo Manutenção > T.I.`,
          ticketCode: orderData.code,
          eventType: 'requester_reply'
        }).catch(() => {});
      }).catch(() => {});

      orderData.emailNotifications = orderData.emailNotifications || [];
      orderData.emailNotifications.unshift({
        date: now,
        recipientEmail: 'Equipe T.I.',
        subject: `[Nex-Ai T.I.] Nova interação no chamado ${orderData.code}`,
        status: orderData.status,
        title: orderData.title,
        note: noteForEmail,
        role: 'team',
        sent: true
      });
    } else if (reqEmailNorm && isValidEmailIT(reqEmailNorm)) {
      const subject = isResolved
        ? `[Nex-Ai T.I.] Chamado ${orderData.code} Resolvido — Avalie o Atendimento`
        : isNew
          ? `[Nex-Ai T.I.] Chamado ${orderData.code} Aberto — ${orderData.title}`
          : `[Nex-Ai T.I.] Chamado ${orderData.code} — ${orderData.status}`;
      const notification = {
        date: now,
        recipientEmail: reqEmailNorm,
        subject,
        status: orderData.status,
        title: orderData.title,
        note: noteForEmail,
        sent: true
      };
      orderData.emailNotifications = orderData.emailNotifications || [];
      orderData.emailNotifications.unshift(notification);

      const html = buildITTicketEmailHtml(orderData, { isNew, updateNote: noteForEmail, isResolved, attachmentDataUrl });
      enqueueITEmailNotification({
        to: reqEmailNorm,
        subject,
        html,
        text: `${subject}\n${noteForEmail}\nAcompanhe em: ${IT_PORTAL_BASE_URL}/ti?protocolo=${encodeURIComponent(orderData.code)}`,
        ticketCode: orderData.code,
        eventType: isNew ? 'created' : isResolved ? 'resolved' : 'updated'
      }).catch(() => {});
    }

    // Optional explicit T.I. team notification on non-new updates
    if (!isNew && !isRequesterReply && notifyTeam) {
      getITTeamAlertRecipients().then((teamEmails) => {
        const targets = teamEmails.filter(e => e !== reqEmailNorm);
        if (targets.length === 0) return;
        const subject = `[Nex-Ai T.I.] Atualização no chamado ${orderData.code} — ${orderData.status}`;
        const html = buildITTicketEmailHtml(orderData, { isNew: false, updateNote: noteForEmail, isResolved, attachmentDataUrl });
        enqueueITEmailNotification({
          to: targets,
          subject,
          html,
          text: `${subject}\n${noteForEmail}`,
          ticketCode: orderData.code,
          eventType: 'team_update'
        }).catch(() => {});
      }).catch(() => {});
    }

    // Send dedicated CC notification to Manager email when provided and different from requester
    if (mgrEmailNorm && isValidEmailIT(mgrEmailNorm) && mgrEmailNorm !== reqEmailNorm) {
      const mgrSubject = `[Nex-Ai T.I.] [Gestor] Chamado ${orderData.code} — ${isNew ? 'Aberto' : orderData.status}`;
      const mgrNote = updateNote || (isNew
        ? `Chamado aberto por ${orderData.requesterName || 'Colaborador'} (${orderData.sector || 'Geral'}) e incluído para sua ciência.`
        : `Status atualizado para: ${orderData.status}.`);
      const mgrNotification = {
        date: now,
        recipientEmail: mgrEmailNorm,
        subject: mgrSubject,
        status: orderData.status,
        title: orderData.title,
        note: mgrNote,
        role: 'manager',
        sent: true
      };
      orderData.emailNotifications = orderData.emailNotifications || [];
      orderData.emailNotifications.unshift(mgrNotification);

      const mgrHtml = buildITTicketEmailHtml(orderData, {
        isNew,
        updateNote: mgrNote,
        isResolved,
        isManagerCopy: true,
        attachmentDataUrl
      });
      enqueueITEmailNotification({
        to: mgrEmailNorm,
        subject: mgrSubject,
        html: mgrHtml,
        text: `${mgrSubject}\n${mgrNote}\nAcompanhe em: ${IT_PORTAL_BASE_URL}/ti?protocolo=${encodeURIComponent(orderData.code)}`,
        ticketCode: orderData.code,
        eventType: isNew ? 'manager_created' : isResolved ? 'manager_resolved' : 'manager_updated'
      }).catch(() => {});
    }
  }

  // Always notify T.I. team email on EVERY new non-internal ticket (system or /ti portal)
  if (isNew && orderData.origin !== 'internal') {
    getITTeamAlertRecipients().then((teamEmails) => {
      const targets = teamEmails.filter(e => e !== reqEmailNorm);
      if (targets.length === 0) return;
      const prefix = orderData.priority === 'Crítico' ? '🚨 CRÍTICO' : '📩 Novo';
      const originLabel = orderData.origin === 'public' ? 'Portal /ti' : 'Sistema';
      const subject = `[Nex-Ai T.I.] ${prefix}: ${orderData.code} — ${orderData.title}`;
      const html = buildITTicketEmailHtml(orderData, {
        isNew: true,
        updateNote: `Novo chamado (${originLabel}) aberto por ${orderData.requesterName || 'Colaborador'} (${orderData.sector || 'Geral'}).`,
        isResolved: false
      });
      enqueueITEmailNotification({
        to: targets,
        subject,
        html,
        text: `${subject}\nOrigem: ${originLabel}\nSetor: ${orderData.sector}\nPrioridade: ${orderData.priority}`,
        ticketCode: orderData.code,
        eventType: 'team_alert'
      }).catch(() => {});
    }).catch(() => {});
  }

  if (USE_MOCK) {
    const list = getStoredITOrders();
    if (!isNew) {
      const idx = list.findIndex(o => o.id === orderData.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...orderData, updatedAt: now };
      else list.push({ ...orderData, createdAt: now });
    } else {
      const newId = `OS-TI-${Date.now().toString(36).toUpperCase()}`;
      orderData = { id: newId, ...orderData, createdAt: now };
      list.unshift(orderData);
    }
    saveStoredITOrders(list);
    return orderData;
  }

  try {
    const { getFirestore, collection, doc, setDoc, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    let resultDoc;
    if (!isNew) {
      await setDoc(doc(db, 'it_service_orders', orderData.id), {
        ...orderData,
        updatedAt: now
      }, { merge: true });
      resultDoc = { ...orderData, updatedAt: now };
    } else {
      const docRef = await addDoc(collection(db, 'it_service_orders'), {
        ...orderData,
        createdAt: now
      });
      resultDoc = { id: docRef.id, ...orderData, createdAt: now };
    }

    const list = getStoredITOrders();
    const idx = list.findIndex(o => o.id === resultDoc.id || (resultDoc.code && o.code === resultDoc.code));
    if (idx >= 0) list[idx] = { ...list[idx], ...resultDoc };
    else list.unshift(resultDoc);
    saveStoredITOrders(list);
    return resultDoc;
  } catch (err) {
    console.error('Erro ao salvar it_service_orders no Firestore, utilizando salvamento resiliente:', err);
    const list = getStoredITOrders();
    if (!isNew) {
      const idx = list.findIndex(o => o.id === orderData.id);
      if (idx >= 0) list[idx] = { ...list[idx], ...orderData, updatedAt: now };
      else list.push({ ...orderData, createdAt: now });
    } else {
      const newId = `OS-TI-${Date.now().toString(36).toUpperCase()}`;
      orderData = { id: newId, ...orderData, createdAt: now };
      list.unshift(orderData);
    }
    saveStoredITOrders(list);
    return orderData;
  }
};

export const deleteITServiceOrder = async (id) => {
  if (USE_MOCK) {
    const list = getStoredITOrders().filter(o => o.id !== id);
    saveStoredITOrders(list);
    return { success: true, id };
  }
  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'it_service_orders', id));
    return { success: true, id };
  } catch (err) {
    console.error('Erro ao deletar IT service order no Firestore:', err);
    const list = getStoredITOrders().filter(o => o.id !== id);
    saveStoredITOrders(list);
    return { success: true, id };
  }
};

export const subscribeToITServiceOrders = (callback) => {
  if (USE_MOCK) {
    callback(getStoredITOrders());
    return () => {};
  }
  let unsubscribe = () => {};
  import('firebase/firestore').then(({ getFirestore, collection, onSnapshot }) => {
    const db = getFirestore(app);
    unsubscribe = onSnapshot(collection(db, 'it_service_orders'), (snap) => {
      let items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      items.sort((a, b) => new Date(b.createdAt || b.openDate || 0) - new Date(a.createdAt || a.openDate || 0));
      saveStoredITOrders(items);
      callback(items);
    }, (err) => {
      console.error("Erro no listener real-time de it_service_orders:", err);
      callback(getStoredITOrders());
    });
  }).catch(err => {
    console.error("Erro ao carregar Firestore no listener de it_service_orders:", err);
  });

  return () => unsubscribe();
};

// ==========================================
// T.I. DAILY ROUNDS (RONDA DIÁRIA DE T.I.)
// ==========================================
const LOCAL_STORAGE_IT_ROUNDS_KEY = 'nexa_it_daily_rounds';

const INITIAL_IT_DAILY_ROUNDS = [
  {
    id: 'round-sample-1',
    date: '2026-09-24T07:40:00.000Z',
    technician: 'Lucas T.I.',
    unitId: 'betim',
    unit: 'Betim',
    status: 'Conforme',
    summary: 'Ronda matinal 100% aprovada. Links redundantes ok, servidores 19°C e Zebras operacionais.',
    items: {
      internetPrimary: 'conforme',
      internetSecondary: 'conforme',
      serverRoomTemp: 'conforme',
      nightlyBackup: 'conforme',
      nobreaks: 'conforme',
      zebraPrinters: 'conforme',
      barcodeScanners: 'conforme',
      receptionTerminals: 'conforme'
    },
    notes: 'Realizada antes da abertura do 1º turno de hemodiálise. Sem pendências.'
  }
];

export const getITDailyRounds = async () => {
  if (USE_MOCK) {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_IT_ROUNDS_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.warn('Erro ao ler rondas de T.I. do localStorage:', e);
    }
    return INITIAL_IT_DAILY_ROUNDS;
  }
  try {
    const { getFirestore, collection, getDocs, query, orderBy } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'it_daily_rounds'), orderBy('date', 'desc'));
    const snap = await getDocs(q);
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (items.length === 0) {
      return INITIAL_IT_DAILY_ROUNDS;
    }
    return items;
  } catch (err) {
    console.error('Erro ao buscar rondas de T.I. no Firestore:', err);
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_IT_ROUNDS_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {}
    return INITIAL_IT_DAILY_ROUNDS;
  }
};

export const saveITDailyRound = async (roundData) => {
  const now = new Date().toISOString();
  const id = roundData.id || `round-${Date.now()}`;
  const record = { ...roundData, id, date: roundData.date || now, createdAt: now };

  try {
    const existing = await getITDailyRounds();
    const updated = [record, ...existing.filter(r => r.id !== id)];
    localStorage.setItem(LOCAL_STORAGE_IT_ROUNDS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Erro ao salvar ronda no localStorage:', e);
  }

  if (USE_MOCK) return record;

  try {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'it_daily_rounds', id), record, { merge: true });
    return record;
  } catch (err) {
    console.error('Erro ao salvar ronda no Firestore (salvo localmente):', err);
    return record;
  }
};

// ==========================================
// T.I. ASSETS INVENTORY (INVENTÁRIO DE ATIVOS T.I.)
// ==========================================
const LOCAL_STORAGE_IT_ASSETS_KEY = 'nexa_it_assets';

const INITIAL_IT_ASSETS = [
  {
    id: 'TI-AST-001',
    code: 'TI-PAT-001',
    name: 'Impressora Térmica Zebra ZD220',
    type: 'Impressora',
    sector: 'Recepção',
    location: 'Guichê 1',
    unitId: 'betim',
    unit: 'Betim',
    brand: 'Zebra',
    model: 'ZD220T 203DPI',
    serialNumber: 'ZBR2024-98211',
    ipAddress: '192.168.10.45',
    macAddress: '00:07:4D:A2:1F:B4',
    status: 'Operacional',
    acquisitionDate: '2024-03-15',
    notes: 'Impressora de etiquetas de tubos e exames laboratoriais.'
  },
  {
    id: 'TI-AST-002',
    code: 'TI-PAT-002',
    name: 'Desktop Dell OptiPlex 7090',
    type: 'Desktop',
    sector: 'Posto de Enfermagem',
    location: 'Bancada Central Salão A',
    unitId: 'betim',
    unit: 'Betim',
    brand: 'Dell',
    model: 'OptiPlex 7090 i5 16GB SSD 512GB',
    serialNumber: '8FJ2912',
    ipAddress: '192.168.10.60',
    macAddress: 'F4:02:70:9A:88:21',
    status: 'Operacional',
    acquisitionDate: '2024-01-20',
    notes: 'Estação clínica para evolução e prescrição médica.'
  },
  {
    id: 'TI-AST-003',
    code: 'TI-PAT-003',
    name: 'Switch Gerenciável 24P PoE+',
    type: 'Rede',
    sector: 'Sala de Servidores',
    location: 'Rack Principal - U08',
    unitId: 'betim',
    unit: 'Betim',
    brand: 'Ubiquiti',
    model: 'UniFi Switch Pro 24 PoE',
    serialNumber: 'UBQ2023-4410',
    ipAddress: '192.168.10.2',
    macAddress: '70:A7:41:2B:65:01',
    status: 'Operacional',
    acquisitionDate: '2023-11-10',
    notes: 'Distribuição de rede e alimentação PoE para Access Points.'
  },
  {
    id: 'TI-AST-004',
    code: 'TI-PAT-004',
    name: 'Nobreak Senoidal 3000VA',
    type: 'Energia',
    sector: 'Sala de Servidores',
    location: 'Piso Rack CPD',
    unitId: 'betim',
    unit: 'Betim',
    brand: 'SMS',
    model: 'Mirassol Sinus Triad 3kVA',
    serialNumber: 'SMS-3000-8812',
    ipAddress: '192.168.10.15',
    status: 'Operacional',
    acquisitionDate: '2023-08-15',
    notes: 'Alimentação ininterrupta do servidor Nexa e switches centrais.'
  },
  {
    id: 'TI-AST-005',
    code: 'TI-PAT-005',
    name: 'Leitor Código de Barras 2D',
    type: 'Periférico',
    sector: 'Farmácia Clínica',
    location: 'Bancada Fracionamento',
    unitId: 'betim',
    unit: 'Betim',
    brand: 'Honeywell',
    model: 'Voyager 1400g 2D USB',
    serialNumber: 'HNW-2024-5519',
    status: 'Operacional',
    acquisitionDate: '2024-05-10',
    notes: 'Leitura de lote e validade de medicamentos e kits.'
  }
];

export const getITAssets = async () => {
  if (USE_MOCK) {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_IT_ASSETS_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.warn('Erro ao ler ativos T.I. do localStorage:', e);
    }
    return INITIAL_IT_ASSETS;
  }
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'it_assets'));
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (items.length === 0) {
      return INITIAL_IT_ASSETS;
    }
    return items;
  } catch (err) {
    console.error('Erro ao buscar ativos T.I. no Firestore:', err);
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_IT_ASSETS_KEY);
      if (data) return JSON.parse(data);
    } catch (e) {}
    return INITIAL_IT_ASSETS;
  }
};

export const saveITAsset = async (assetData) => {
  const isNew = !assetData.id;
  const now = new Date().toISOString();
  const id = assetData.id || `TI-AST-${Date.now().toString(36).toUpperCase()}`;
  const record = { ...assetData, id, updatedAt: now };
  if (isNew) record.createdAt = now;

  try {
    const existing = await getITAssets();
    const list = isNew ? [record, ...existing] : existing.map(a => a.id === id ? record : a);
    localStorage.setItem(LOCAL_STORAGE_IT_ASSETS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Erro ao salvar ativo T.I. no localStorage:', e);
  }

  if (USE_MOCK) return record;

  try {
    const { getFirestore, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await setDoc(doc(db, 'it_assets', id), record, { merge: true });
    return record;
  } catch (err) {
    console.error('Erro ao salvar ativo T.I. no Firestore:', err);
    return record;
  }
};

export const deleteITAsset = async (id) => {
  try {
    const existing = await getITAssets();
    const list = existing.filter(a => a.id !== id);
    localStorage.setItem(LOCAL_STORAGE_IT_ASSETS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Erro ao deletar ativo no localStorage:', e);
  }

  if (USE_MOCK) return { success: true, id };

  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'it_assets', id));
    return { success: true, id };
  } catch (err) {
    console.error('Erro ao deletar ativo no Firestore:', err);
    return { success: true, id };
  }
};

// ==========================================
// T.I. KNOWLEDGE BASE (WIKI & PROCEDIMENTOS RÁPIDOS)
// ==========================================
export const INITIAL_IT_WIKI_ARTICLES = [
  {
    id: 'wiki-1',
    title: 'Calibração e Troca de Ribbon na Impressora Zebra ZD220',
    category: 'Impressoras',
    summary: 'Procedimento para resolver luz vermelha piscante e desalinhamento de etiquetas.',
    steps: [
      'Abra a tampa superior pressionando as duas travas amarelas laterais.',
      'Verifique se o rolo de etiquetas está encaixado no suporte com os roletes centralizadores bem ajustados.',
      'Passe as etiquetas sob as duas guias transparentes ajustáveis até a saída frontal.',
      'Feche a tampa firmemente até ouvir os dois cliques laterais.',
      'Com a impressora ligada, segure o botão de avanço (Feed) até o LED piscar 2 vezes e solte imediatamente.',
      'A impressora puxará 2 a 3 etiquetas e calibrará automaticamente a altura do sensor de gap.'
    ]
  },
  {
    id: 'wiki-2',
    title: 'Falha de Internet e Ativação do Link Redundante 4G',
    category: 'Rede',
    summary: 'Procedimento para restabelecimento de conexão em contingência durante hemodiálise.',
    steps: [
      'Acesse a Sala de Servidores (CPD) e localize o roteador concentrador na U12.',
      'Verifique o LED da porta WAN 1 (Fibra Principal): se apagado ou laranja piscante, a operadora teve indisponibilidade.',
      'O sistema comuta automaticamente para o modem 4G/5G corporativo da porta WAN 2.',
      'Nos postos clínicos, aguarde 30 segundos ou desconecte e reconecte o cabo de rede para renovar o lease DHCP.',
      'Abra o navegador no Nex-Ai CLINIC e confirme o banner verde de conexão ativa.'
    ]
  },
  {
    id: 'wiki-3',
    title: 'Reset e Configuração de Leitor de Código de Barras USB',
    category: 'Periféricos',
    summary: 'Como restabelecer leitura rápida quando o scanner não envia os dados ao sistema.',
    steps: [
      'Desconecte o cabo USB do computador e aguarde 5 segundos.',
      'Reconecte em uma porta USB traseira da CPU (alimentação mais estável que as frontais).',
      'Aguarde o duplo bipe agudo indicando inicialização correta da porta serial virtual.',
      'Abra o Bloco de Notas (Notepad) no Windows e leia um código de barras de teste.',
      'Se o código for digitado e o cursor saltar de linha (Enter automático), o leitor está homologado.'
    ]
  },
  {
    id: 'wiki-4',
    title: 'Instalação do Certificado Digital A1 no Windows',
    category: 'Sistemas',
    summary: 'Passos para importar arquivo .pfx de médico para prescrições e laudos eletrônicos.',
    steps: [
      'Copie o arquivo do certificado (.pfx ou .p12) para a pasta Downloads da estação.',
      'Dê duplo clique no arquivo e selecione "Usuário Atual" no assistente do Windows.',
      'Clique em Avançar, digite a senha fornecida pela Autoridade Certificadora.',
      'Marque a opção "Marcar chave como exportável" e clique em Avançar.',
      'Selecione "Selecionar automaticamente o repositório de certificados conforme o tipo".',
      'Clique em Concluir. Abra o módulo .MED do Nex-Ai para assinar prescrições.'
    ]
  }
];

export const getITWikiArticles = () => {
  return INITIAL_IT_WIKI_ARTICLES;
};

// ==========================================
// T.I. PORTAL PÚBLICO (/ti), CSAT, ATIVOS POR CÓDIGO & RONDA ALERTA
// ==========================================
export const getITAssetByCode = async (assetCode) => {
  const normalized = String(assetCode || '').trim().toLowerCase();
  if (!normalized) return null;
  const assets = await getITAssets();
  return (assets || []).find(a => String(a.code || '').trim().toLowerCase() === normalized) || null;
};

export const lookupPublicITTickets = async ({ protocol = '', email = '' } = {}) => {
  const cleanProtocol = String(protocol || '').trim().toLowerCase();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanProtocol && !cleanEmail) return [];

  const all = await getITServiceOrders();
  return (all || []).filter(o => {
    if (o.origin === 'internal') return false;
    const oCode = String(o.code || '').trim().toLowerCase();
    const oEmail = String(o.requesterEmail || '').trim().toLowerCase();
    const oMgrEmail = String(o.managerEmail || '').trim().toLowerCase();
    if (cleanProtocol && (oCode === cleanProtocol || oCode.endsWith(cleanProtocol))) return true;
    if (cleanEmail && (oEmail === cleanEmail || oMgrEmail === cleanEmail)) return true;
    return false;
  });
};

export const submitITTicketCsat = async (orderId, { rating, comment = '' }) => {
  const cleanRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 0)));
  const cleanComment = String(comment || '').trim();
  const now = new Date().toISOString();

  const existingList = getStoredITOrders();
  const existing = existingList.find(o => o.id === orderId) || {};
  const newLog = {
    id: `csat-${Date.now()}`,
    date: now,
    author: existing.requesterName || 'Solicitante',
    status: existing.status || 'Resolvida',
    type: 'csat',
    note: `⭐ Avaliação do atendimento: ${cleanRating}/5${cleanComment ? ` — "${cleanComment}"` : ''}`
  };

  if (USE_MOCK) {
    const updated = existingList.map(o => o.id === orderId
      ? {
          ...o,
          csatRating: cleanRating,
          csatComment: cleanComment,
          csatRatedAt: now,
          updatedAt: now,
          timelineLogs: [newLog, ...(o.timelineLogs || [])]
        }
      : o
    );
    saveStoredITOrders(updated);
    return updated.find(o => o.id === orderId);
  }

  const { getFirestore, doc, getDoc, setDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  const ref = doc(db, 'it_service_orders', orderId);
  const snap = await getDoc(ref);
  const currentData = snap.exists() ? (snap.data() || {}) : existing;
  const updatedLogs = [newLog, ...(currentData.timelineLogs || [])];
  const patch = {
    csatRating: cleanRating,
    csatComment: cleanComment,
    csatRatedAt: now,
    updatedAt: now,
    timelineLogs: updatedLogs
  };
  await setDoc(ref, patch, { merge: true });
  return { id: orderId, ...currentData, ...patch };
};

export const canReopenITTicket = (ticket) => {
  if (!ticket || !['Resolvida', 'Concluída'].includes(ticket.status)) {
    return { canReopen: false, hoursRemaining: 0 };
  }
  const refStr = ticket.completionDate || ticket.updatedAt || '';
  const refMs = Date.parse(refStr);
  if (!Number.isFinite(refMs)) {
    return { canReopen: false, hoursRemaining: 0 };
  }
  const elapsedHours = (Date.now() - refMs) / (1000 * 60 * 60);
  if (elapsedHours <= 48 && elapsedHours >= -1) {
    return {
      canReopen: true,
      hoursRemaining: Math.max(1, Math.ceil(48 - Math.max(0, elapsedHours)))
    };
  }
  return { canReopen: false, hoursRemaining: 0 };
};

export const reopenITTicket = async (ticketId, { authorName = '', authorEmail = '', reason = '' } = {}) => {
  if (!ticketId) throw new Error('Chamado inválido.');
  const cleanReason = String(reason || '').trim();

  let currentData = null;
  if (USE_MOCK) {
    currentData = getStoredITOrders().find(o => o.id === ticketId) || null;
  } else {
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'it_service_orders', ticketId));
    if (snap.exists()) {
      currentData = { id: snap.id, ...snap.data() };
    }
  }
  if (!currentData) throw new Error('Chamado não encontrado.');

  const check = canReopenITTicket(currentData);
  if (!check.canReopen) {
    throw new Error('O prazo de 48h para reabertura deste chamado já expirou.');
  }

  const now = new Date().toISOString();
  const displayAuthor = String(authorName || currentData.requesterName || authorEmail || 'Solicitante').trim();
  const reopenCount = (Number(currentData.reopenCount) || 0) + 1;
  const noteText = cleanReason
    ? `🔄 Chamado reaberto (${reopenCount}ª vez) por ${displayAuthor}: ${cleanReason}`
    : `🔄 Chamado reaberto (${reopenCount}ª vez) por ${displayAuthor}.`;

  const reopenLog = {
    id: `reopen-${Date.now()}`,
    date: now,
    author: displayAuthor,
    senderRole: 'requester',
    type: 'reopen',
    status: 'Em Atendimento',
    note: noteText
  };

  const updatedOrder = {
    ...currentData,
    id: ticketId,
    status: 'Em Atendimento',
    completionDate: null,
    slaDeadline: calculateSlaDeadline(currentData.priority, now),
    slaWarning75SentAt: null,
    slaOverdueSentAt: null,
    reopenCount,
    reopenedAt: now,
    reopenedBy: displayAuthor,
    lastUpdatedBy: displayAuthor,
    timelineLogs: [reopenLog, ...(currentData.timelineLogs || [])]
  };

  return saveITServiceOrder(updatedOrder, noteText, true, {
    isRequesterReply: true,
    notifyTeam: true
  });
};

export const addPublicITTicketReply = async (ticketId, { authorName = '', authorEmail = '', message = '', attachmentDataUrl = '', attachmentName = '' } = {}) => {
  const cleanMsg = String(message || '').trim();
  const cleanAtt = String(attachmentDataUrl || '');
  if (!ticketId || (!cleanMsg && !cleanAtt)) {
    throw new Error('Informe uma mensagem ou anexe uma imagem para enviar.');
  }

  const now = new Date().toISOString();
  let currentData = null;

  if (USE_MOCK) {
    const list = getStoredITOrders();
    currentData = list.find(o => o.id === ticketId) || null;
  } else {
    const { getFirestore, doc, getDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDoc(doc(db, 'it_service_orders', ticketId));
    if (snap.exists()) {
      currentData = { id: snap.id, ...snap.data() };
    }
  }

  if (!currentData) {
    throw new Error('Chamado não encontrado.');
  }

  const displayAuthor = String(authorName || currentData.requesterName || authorEmail || 'Solicitante').trim();
  const nextStatus = currentData.status === 'Aguardando Usuário' ? 'Em Atendimento' : currentData.status;
  const replyLog = {
    id: `reply-req-${Date.now()}`,
    date: now,
    author: displayAuthor,
    senderRole: 'requester',
    status: nextStatus,
    note: cleanMsg || 'Imagem/print anexado.',
    ...(cleanAtt ? { attachmentDataUrl: cleanAtt, attachmentName: attachmentName || 'anexo.jpg' } : {})
  };

  const updatedOrder = {
    ...currentData,
    id: ticketId,
    status: nextStatus,
    lastUpdatedBy: displayAuthor,
    timelineLogs: [replyLog, ...(currentData.timelineLogs || [])]
  };

  const statusTransitionNote = currentData.status === 'Aguardando Usuário'
    ? ' (status retornado para Em Atendimento)'
    : '';
  const updateNote = `Resposta do solicitante (${displayAuthor})${statusTransitionNote}: ${cleanMsg || 'Imagem/print anexado.'}`;

  return saveITServiceOrder(updatedOrder, updateNote, true, {
    isRequesterReply: true,
    notifyTeam: true,
    attachmentDataUrl: cleanAtt
  });
};

export const sendITDailyRoundFailureAlert = async ({ roundData, openedTickets = [] }) => {
  const targets = await getITTeamAlertRecipients();
  if (targets.length === 0) return { queued: false, reason: 'no_recipients' };

  const ticketRows = openedTickets.map(t => `
    <tr>
      <td style="padding:7px 10px;border-bottom:1px solid #fecaca;font-weight:700;color:#b91c1c;">${escapeHtmlIT(t.code)}</td>
      <td style="padding:7px 10px;border-bottom:1px solid #fecaca;color:#0f172a;">${escapeHtmlIT(t.title)}</td>
      <td style="padding:7px 10px;border-bottom:1px solid #fecaca;color:#b91c1c;font-weight:600;">Crítico (2h)</td>
    </tr>
  `).join('');

  const subject = `[ALERTA CRÍTICO T.I.] ${openedTickets.length} falha(s) na Ronda Diária`;
  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #fecaca;border-radius:10px;overflow:hidden;">
      <div style="background:#dc2626;padding:18px 22px;color:#ffffff;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;opacity:0.9;">Nex-Ai CLINIC • Ronda Diária de T.I.</div>
        <h2 style="margin:4px 0 0;font-size:18px;">Falha Crítica Detectada</h2>
      </div>
      <div style="padding:18px 22px;color:#334155;font-size:13px;">
        <p style="margin:0 0 12px;">A ronda realizada por <strong>${escapeHtmlIT(roundData.technician || 'Equipe T.I.')}</strong> registrou <strong>${openedTickets.length}</strong> falha(s) e abriu automaticamente chamados críticos (SLA 2h):</p>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#fef2f2;color:#991b1b;text-align:left;">
              <th style="padding:6px 10px;border-bottom:1px solid #fca5a5;">Protocolo</th>
              <th style="padding:6px 10px;border-bottom:1px solid #fca5a5;">Item</th>
              <th style="padding:6px 10px;border-bottom:1px solid #fca5a5;">SLA</th>
            </tr>
          </thead>
          <tbody>${ticketRows}</tbody>
        </table>
        ${roundData.notes ? `<p style="margin:12px 0 0;font-size:12px;color:#475569;"><strong>Observações:</strong> ${escapeHtmlIT(roundData.notes)}</p>` : ''}
      </div>
    </div>
  `;

  return enqueueITEmailNotification({
    to: targets,
    subject,
    html,
    text: `${subject} — ${openedTickets.map(t => `${t.code}: ${t.title}`).join('; ')}`,
    eventType: 'round_failure'
  });
};

// ==========================================
// T.I. WIKI EM NUVEM (FIRESTORE) & DEFLEXÕES
// ==========================================
const LOCAL_STORAGE_IT_WIKI_KEY = 'nexa_it_wiki_articles';

const getStoredITWiki = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_IT_WIKI_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return INITIAL_IT_WIKI_ARTICLES;
};

const saveStoredITWiki = (items) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_IT_WIKI_KEY, JSON.stringify(items));
  } catch {}
};

export const getITWikiArticlesAsync = async () => {
  if (USE_MOCK) return getStoredITWiki();
  try {
    const { getFirestore, collection, getDocs, doc, setDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'it_wiki_articles'));
    if (snap.empty) {
      const now = new Date().toISOString();
      for (const art of INITIAL_IT_WIKI_ARTICLES) {
        await setDoc(doc(db, 'it_wiki_articles', art.id), { ...art, createdAt: now, updatedAt: now }, { merge: true });
      }
      saveStoredITWiki(INITIAL_IT_WIKI_ARTICLES);
      return INITIAL_IT_WIKI_ARTICLES;
    }
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR'));
    saveStoredITWiki(items);
    return items;
  } catch (err) {
    console.warn('Erro ao carregar it_wiki_articles do Firestore:', err);
    return getStoredITWiki();
  }
};

export const saveITWikiArticle = async (articleData) => {
  const now = new Date().toISOString();
  const isNew = !articleData.id;
  const payload = {
    title: String(articleData.title || '').trim(),
    category: String(articleData.category || 'Sistemas').trim(),
    summary: String(articleData.summary || '').trim(),
    steps: Array.isArray(articleData.steps) ? articleData.steps.map(s => String(s || '').trim()).filter(Boolean) : [],
    updatedAt: now,
    ...(isNew ? { createdAt: now } : {})
  };

  if (USE_MOCK) {
    const list = getStoredITWiki();
    const saved = { id: articleData.id || `wiki-${Date.now()}`, ...payload };
    const next = isNew ? [saved, ...list] : list.map(a => a.id === saved.id ? { ...a, ...saved } : a);
    saveStoredITWiki(next);
    return saved;
  }

  const { getFirestore, collection, doc, setDoc, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);

  if (isNew) {
    const ref = await addDoc(collection(db, 'it_wiki_articles'), payload);
    return { id: ref.id, ...payload };
  }
  await setDoc(doc(db, 'it_wiki_articles', articleData.id), payload, { merge: true });
  return { id: articleData.id, ...payload };
};

export const deleteITWikiArticle = async (id) => {
  if (!id) return { success: false };
  if (USE_MOCK) {
    saveStoredITWiki(getStoredITWiki().filter(a => a.id !== id));
    return { success: true, id };
  }
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'it_wiki_articles', id));
  return { success: true, id };
};

export const recordITWikiDeflection = async ({ articleId, articleTitle, category, sector = '', requesterEmail = '' }) => {
  const payload = {
    articleId: articleId || '',
    articleTitle: articleTitle || '',
    category: category || '',
    sector: sector || '',
    requesterEmail: requesterEmail || '',
    createdAt: new Date().toISOString()
  };
  if (USE_MOCK) return { id: `def-${Date.now()}`, ...payload };
  try {
    const { getFirestore, collection, addDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    const ref = await addDoc(collection(db, 'it_wiki_deflections'), payload);
    return { id: ref.id, ...payload };
  } catch (err) {
    console.warn('Erro ao registrar deflexão Wiki:', err);
    return null;
  }
};

export const getITWikiDeflections = async () => {
  if (USE_MOCK) return [];
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'it_wiki_deflections'));
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return items;
  } catch (err) {
    console.warn('Erro ao buscar deflexões Wiki:', err);
    return [];
  }
};

// ==========================================
// T.I. CONTROLE DE VENCIMENTOS (CERTIFICADOS, LICENÇAS, DOMÍNIOS E GARANTIAS)
// ==========================================
const LOCAL_STORAGE_IT_LICENSES_KEY = 'nexa_it_licenses';

const getStoredITLicenses = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_IT_LICENSES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStoredITLicenses = (items) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_IT_LICENSES_KEY, JSON.stringify(items));
  } catch {}
};

export const getITLicenses = async () => {
  if (USE_MOCK) return getStoredITLicenses();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'it_licenses'));
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => String(a.expiryDate || '9999-12-31').localeCompare(String(b.expiryDate || '9999-12-31')));
    saveStoredITLicenses(items);
    return items;
  } catch (err) {
    console.warn('Erro ao carregar it_licenses:', err);
    return getStoredITLicenses();
  }
};

export const saveITLicense = async (licenseData) => {
  const now = new Date().toISOString();
  const isNew = !licenseData.id;
  const payload = {
    name: String(licenseData.name || '').trim(),
    type: String(licenseData.type || 'Licença').trim(),
    vendor: String(licenseData.vendor || '').trim(),
    identifier: String(licenseData.identifier || '').trim(),
    expiryDate: String(licenseData.expiryDate || '').slice(0, 10),
    cost: Number(licenseData.cost || 0),
    responsible: String(licenseData.responsible || '').trim(),
    notifyEmail: String(licenseData.notifyEmail || '').trim(),
    status: String(licenseData.status || 'Ativo').trim(),
    notes: String(licenseData.notes || '').trim(),
    updatedAt: now,
    ...(isNew ? { createdAt: now } : {})
  };

  // Reset notification flags if expiry date changed
  if (!isNew && licenseData.previousExpiryDate && licenseData.previousExpiryDate !== payload.expiryDate) {
    payload.notified30ForExpiry = null;
    payload.notified7ForExpiry = null;
    payload.notifiedExpiredAt = null;
  }

  if (USE_MOCK) {
    const list = getStoredITLicenses();
    const saved = { id: licenseData.id || `lic-${Date.now()}`, ...payload };
    const next = isNew ? [saved, ...list] : list.map(i => i.id === saved.id ? { ...i, ...saved } : i);
    saveStoredITLicenses(next);
    return saved;
  }

  const { getFirestore, collection, doc, setDoc, addDoc } = await import('firebase/firestore');
  const db = getFirestore(app);

  if (isNew) {
    const ref = await addDoc(collection(db, 'it_licenses'), payload);
    return { id: ref.id, ...payload };
  }
  await setDoc(doc(db, 'it_licenses', licenseData.id), payload, { merge: true });
  return { id: licenseData.id, ...payload };
};

export const deleteITLicense = async (id) => {
  if (!id) return { success: false };
  if (USE_MOCK) {
    saveStoredITLicenses(getStoredITLicenses().filter(i => i.id !== id));
    return { success: true, id };
  }
  const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
  const db = getFirestore(app);
  await deleteDoc(doc(db, 'it_licenses', id));
  return { success: true, id };
};

export const triggerItLicenseAlertsNow = async (payload = {}) => {
  const { getFunctions, httpsCallable } = await import('firebase/functions');
  const fn = httpsCallable(getFunctions(app), 'sendItLicenseAlertsNow');
  const result = await fn(payload);
  return result?.data;
};

export const getFailedITEmailSummary = async () => {
  if (USE_MOCK) return { count: 0, tickets: [], lastError: '', lastAt: '' };
  try {
    const { getFirestore, collection, query, where, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const q = query(collection(db, 'mail'), where('metadata.module', '==', 'it_service'));
    const snap = await getDocs(q);
    const failed = snap.docs
      .map(d => ({ id: d.id, ...(d.data() || {}) }))
      .filter(m => m.delivery && m.delivery.state === 'ERROR')
      .sort((a, b) => String(b.metadata?.createdAt || '').localeCompare(String(a.metadata?.createdAt || '')));
    const tickets = Array.from(new Set(failed.map(m => m.metadata?.ticketCode).filter(Boolean)));
    return {
      count: failed.length,
      tickets,
      lastError: failed[0]?.delivery?.error || '',
      lastAt: failed[0]?.metadata?.createdAt || ''
    };
  } catch (err) {
    console.warn('Erro ao verificar fila de e-mails de T.I.:', err);
    return { count: 0, tickets: [], lastError: '', lastAt: '' };
  }
};

export const retryFailedItEmailsNow = async (payload = {}) => {
  const { getFunctions, httpsCallable } = await import('firebase/functions');
  const fn = httpsCallable(getFunctions(app), 'retryFailedItEmails');
  const result = await fn(payload);
  return result?.data;
};

// ==========================================
// CHECKLISTS PREVENTIVOS DE MANUTENÇÃO (.SERVICE)
// ==========================================
const LOCAL_STORAGE_MAINT_CHECKLISTS_KEY = 'nexa_maintenance_checklists';

const getStoredChecklists = () => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_MAINT_CHECKLISTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStoredChecklists = (list) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_MAINT_CHECKLISTS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
};

export const getMaintenanceChecklists = async () => {
  if (USE_MOCK) return getStoredChecklists();
  try {
    const { getFirestore, collection, getDocs } = await import('firebase/firestore');
    const db = getFirestore(app);
    const snap = await getDocs(collection(db, 'maintenance_checklists'));
    const list = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    saveStoredChecklists(list);
    return list;
  } catch (err) {
    console.warn('Fallback local para maintenance_checklists:', err);
    return getStoredChecklists();
  }
};

export const saveMaintenanceChecklist = async (checklistData) => {
  const now = new Date().toISOString();
  const isNew = !checklistData.id;
  const docId = checklistData.id || `CHK-${Date.now().toString(36).toUpperCase()}`;

  const payload = {
    ...checklistData,
    id: docId,
    updatedAt: now,
    createdAt: checklistData.createdAt || now
  };

  if (!USE_MOCK) {
    try {
      const { getFirestore, doc, setDoc, getDoc } = await import('firebase/firestore');
      const db = getFirestore(app);
      await setDoc(doc(db, 'maintenance_checklists', docId), payload, { merge: true });

      const finalResult = String(payload.finalResult || '');
      const isNotReleased = finalResult.toLowerCase().includes('não liberado');

      // 1. Atualiza Ordem de Serviço vinculada
      if (payload.serviceOrderId) {
        try {
          const osRef = doc(db, 'service_orders', payload.serviceOrderId);
          const osSnap = await getDoc(osRef);
          const osData = osSnap.exists() ? osSnap.data() : {};
          const prevLogs = Array.isArray(osData.timelineLogs) ? osData.timelineLogs : [];
          const targetOsStatus = isNotReleased
            ? 'Em Execução'
            : (payload.concludeOrder ? 'Concluída' : (osData.status || 'Em Execução'));

          const logNote = isNotReleased
            ? `Checklist preventivo ${payload.templateTitle || ''} salvo com resultado "${finalResult}" — equipamento bloqueado em manutenção.`
            : `Checklist preventivo ${payload.templateTitle || ''} concluído (${finalResult})${payload.photos?.length ? ` com ${payload.photos.length} foto(s)` : ''}.`;

          await setDoc(osRef, {
            checklistId: docId,
            checklistTemplateId: payload.templateId,
            checklistResult: finalResult,
            checklistCompletedAt: now,
            checklistPhotosCount: Array.isArray(payload.photos) ? payload.photos.length : 0,
            status: targetOsStatus,
            assignedTechnician: osData.assignedTechnician || payload.technicianName || '',
            completionDate: targetOsStatus === 'Concluída' ? now : (osData.completionDate || null),
            updatedAt: now,
            timelineLogs: [
              {
                id: `log-chk-${Date.now()}`,
                date: now,
                author: payload.technicianName || 'Técnico',
                status: targetOsStatus,
                note: logNote
              },
              ...prevLogs
            ]
          }, { merge: true });
        } catch (osErr) {
          console.warn('Erro ao sincronizar OS vinculada ao checklist:', osErr);
        }
      }

      // 2. Atualiza Equipamento (Bloqueio se Não liberado OU avanço do ciclo se Liberado)
      if (payload.equipmentId) {
        try {
          const eqRef = doc(db, 'equipments', payload.equipmentId);
          const eqSnap = await getDoc(eqRef);
          const eqData = eqSnap.exists() ? eqSnap.data() : {};
          const intervalDays = Number(eqData.preventiveIntervalDays || payload.intervalDays || 30);
          const dateOnly = String(payload.inspectionDate || now.split('T')[0]).slice(0, 10);

          if (isNotReleased) {
            await setDoc(eqRef, {
              status: 'Em Manutenção',
              lastChecklistId: docId,
              lastChecklistResult: finalResult,
              lastChecklistDate: dateOnly,
              updatedAt: now
            }, { merge: true });

            // Notificação por e-mail para Enfermagem, SESMT e Manutenção/T.I.
            try {
              const { sendSystemEmail } = await import('./systemService');
              const ncItems = (payload.answers || []).filter(a => a.status === 'NC');
              const ncHtml = ncItems.length > 0
                ? `<ul>${ncItems.map(a => `<li><strong>${a.label}</strong>${a.obs ? ` — Obs: ${a.obs}` : ''}</li>`).join('')}</ul>`
                : '<p>Sem itens marcados como NC individuais (bloqueio registrado no resultado final).</p>';

              await sendSystemEmail(
                ['coordenfermagembetim@dialize.com.br', 'sesmtbetim@dialize.com.br', 'ti@dialize.com.br'],
                `🚨 Equipamento Bloqueado (${finalResult}): ${payload.equipmentName || eqData.name}`,
                `
                  <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 10px; overflow: hidden;">
                    <div style="background: #dc2626; color: #ffffff; padding: 16px 20px;">
                      <h2 style="margin: 0; font-size: 17px;">Equipamento Bloqueado na Preventiva</h2>
                      <p style="margin: 4px 0 0 0; font-size: 13px;">Status alterado automaticamente para <strong>Em Manutenção</strong></p>
                    </div>
                    <div style="padding: 18px 20px; font-size: 14px; line-height: 1.55;">
                      <p><strong>Equipamento:</strong> ${payload.equipmentName || eqData.name} (${payload.equipmentCode || eqData.code || ''})</p>
                      <p><strong>Setor:</strong> ${payload.sector || eqData.sector || '-'} | <strong>OS:</strong> ${payload.serviceOrderCode || 'Avulsa'}</p>
                      <p><strong>Resultado Final:</strong> <span style="color: #dc2626; font-weight: bold;">${finalResult}</span></p>
                      <p><strong>Técnico Executor:</strong> ${payload.technicianName || '-'} | <strong>Responsável:</strong> ${payload.responsibleName || '-'}</p>
                      <p><strong>Conclusões / Providências:</strong><br/>${payload.conclusions || 'Não informado.'}</p>
                      <p><strong>Itens Não Conformes (NC):</strong></p>
                      ${ncHtml}
                    </div>
                  </div>
                `,
                'Manutenção (.SERVICE)'
              );
            } catch (mailErr) {
              console.warn('Falha ao enviar alerta de bloqueio de equipamento:', mailErr);
            }
          } else {
            const nextDate = payload.nextPreventiveDate || computeNextPreventiveDate(dateOnly, intervalDays);
            await setDoc(eqRef, {
              status: 'Em Operação',
              lastPreventiveDate: dateOnly,
              nextPreventiveDate: nextDate,
              lastChecklistId: docId,
              lastChecklistResult: finalResult,
              lastChecklistDate: dateOnly,
              updatedAt: now
            }, { merge: true });
          }
        } catch (eqErr) {
          console.warn('Erro ao atualizar equipamento após checklist:', eqErr);
        }
      }
    } catch (err) {
      console.error('Erro ao salvar maintenance_checklist:', err);
      throw err;
    }
  }

  const stored = getStoredChecklists();
  const next = isNew
    ? [payload, ...stored.filter(c => c.id !== docId)]
    : stored.map(c => (c.id === docId ? payload : c));
  saveStoredChecklists(next);
  return payload;
};

export const deleteMaintenanceChecklist = async (id) => {
  if (!id) return { success: false };
  const stored = getStoredChecklists().filter(c => c.id !== id);
  saveStoredChecklists(stored);
  if (USE_MOCK) return { success: true, id };

  try {
    const { getFirestore, doc, deleteDoc } = await import('firebase/firestore');
    const db = getFirestore(app);
    await deleteDoc(doc(db, 'maintenance_checklists', id));
    return { success: true, id };
  } catch (err) {
    console.warn('Erro ao excluir checklist no Firestore:', err);
    return { success: false, id };
  }
};

export const triggerGenerateMonthlyPreventives = async ({ monthKey = '', force = false } = {}) => {
  const res = await fetch('https://us-central1-nexa-index.cloudfunctions.net/generateMonthlyMaintenancePreventivesNow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: { monthKey, force } })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json?.result || { success: true };
};

export const triggerSyncPreventiveEquipmentCatalog = async () => {
  const res = await fetch('https://us-central1-nexa-index.cloudfunctions.net/syncPreventiveEquipmentCatalog', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: {} })
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `HTTP ${res.status}`);
  }
  return json?.result || { success: true };
};



