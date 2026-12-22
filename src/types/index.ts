export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'doctor' | 'nurse' | 'nursing' | 'nurse_tech' | 'receptionist' | 'hr' | 'finance' | string;
  createdAt?: string | Date;
}

export interface Patient {
  id: string;
  name: string;
  email?: string;
  phone: string;
  cpf: string;
  birthDate?: string | Date;
  address?: Address;
  medicalRecord?: MedicalRecord;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface Address {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  bloodType?: string;
  allergies?: string[];
  notes?: string;
}

export interface Employee {
  id: string;
  name: string;
  email?: string;
  cpf: string;
  role: string;
  departmentId?: string;
  department?: string;
  sector?: string;
  sectorId?: string;
  company?: string;
  phone?: string;
  registration?: string;
  status: 'active' | 'inactive' | 'on_leave' | 'Ativo' | 'Inativo' | 'Afastado' | 'Aguardando Ativação' | string;
  admissionDate: string;
  docType?: string;
  rg?: string;
  rgIssuer?: string;
  rgUf?: string;
  rgIssueDate?: string;
  addressType?: string;
  streetType?: string;
  address?: string;
  rawAddress?: string;
  addressNumber?: string;
  addressComplement?: string;
  neighborhood?: string;
  cep?: string;
  city?: string;
  state?: string;
  bankAccountType?: 'Corrente' | 'Poupança' | string;
  bankName?: string;
  bankAgency?: string;
  bankAccount?: string;
  pixKey?: string;
  bankUpdatedAt?: string;
  salaryAccountConfirmed?: boolean;
  salaryAccountUpdatedAt?: string;
}

export interface StockItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  minStock: number;
  unit: string;
  price: number;
  defaultSectorId?: string;
}
