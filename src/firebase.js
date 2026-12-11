export { app, firebaseConfig } from './services/firebase/config';

import * as authFunctions from './services/firebase/authService';
import * as patientFunctions from './services/firebase/patientService';
import * as stockFunctions from './services/firebase/stockService';
import * as financialFunctions from './services/firebase/financialService';
import * as hrFunctions from './services/firebase/hrService';
import * as clinicalFunctions from './services/firebase/clinicalService';
import * as systemFunctions from './services/firebase/systemService';
import * as maintenanceFunctions from './services/firebase/maintenanceService';
import * as sesmtFunctions from './services/firebase/sesmtService';
import * as assistFunctions from './services/firebase/assistService';
import * as medicalFunctions from './services/firebase/medicalService';
import * as dialysisScheduleFunctions from './services/firebase/dialysisScheduleService';
import * as storageFunctions from './services/firebase/storageService';
import * as purchasingFunctions from './services/firebase/purchasingService';
import * as patientCallFunctions from './services/firebase/patientCallService';
import * as tvTipsFunctions from './services/firebase/tvTipsService';
import * as commissionsFunctions from './services/firebase/commissionsService';
import * as surgeriesFunctions from './services/firebase/surgeriesService';
import * as procedureFunctions from './services/firebase/procedureService';
import * as reuseFunctions from './services/firebase/reuseService';
import * as multiFunctions from './services/firebase/multiService';

// Standard exports for the rest of the application
export const authService = {
  ...authFunctions
};

export const storageService = {
  ...storageFunctions
};

export const multiService = {
  ...multiFunctions
};

export const financialService = {
  ...financialFunctions
};

export const dbService = {
  ...authFunctions,
  ...patientFunctions,
  ...stockFunctions,
  ...financialFunctions,
  ...hrFunctions,
  ...clinicalFunctions,
  ...systemFunctions,
  ...maintenanceFunctions,
  ...sesmtFunctions,
  // Desambiguação explícita de nomes de funções entre Manutenção e SESMT
  saveEquipment: maintenanceFunctions.saveEquipment,
  deleteEquipment: maintenanceFunctions.deleteEquipment,
  getEquipments: maintenanceFunctions.getEquipments,
  getEquipmentById: maintenanceFunctions.getEquipmentById,
  getSesmtEquipment: sesmtFunctions.getSesmtEquipment,
  saveSesmtEquipment: sesmtFunctions.saveSesmtEquipment,
  deleteSesmtEquipment: sesmtFunctions.deleteSesmtEquipment,
  getEquipment: sesmtFunctions.getSesmtEquipment,
  ...assistFunctions,
  ...surgeriesFunctions,
  ...procedureFunctions,
  ...reuseFunctions,
  ...multiFunctions,
  ...medicalFunctions,
  ...dialysisScheduleFunctions,
  ...storageFunctions,
  ...purchasingFunctions,
  ...patientCallFunctions,
  ...tvTipsFunctions,
  ...commissionsFunctions,
};


