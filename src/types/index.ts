export type PointageStatus = 0 | 0.5 | 1 | 2;

export interface WorkerRates {
  // Base rate (used as fallback for 1.0)
  base: number;
  // Override rates for specific status values (optional)
  // If not set, calculated as: base * statusValue
  '0.5'?: number;  // Demi-journée
  '1'?: number;    // Journée
  '2'?: number;    // Double Journée
}

export interface Worker {
  id: string;
  fullName: string;
  role: string;
  rates: WorkerRates;
  isActive: boolean;
  createdAt: string; // ISO string
}

export interface PointageLog {
  id: string;
  workerId: string;
  workDate: string; // "YYYY-MM-DD"
  statusValue: PointageStatus;
  note?: string;
}

export interface Versement {
  id: string;
  workerId: string;
  amount: number;
  date: string; // "YYYY-MM-DD"
  note?: string;
  syncToCaisse: boolean;
}

export type CaisseType = 'entree' | 'sortie';

export type CaisseCategory = 
  | 'owner_fund' 
  | 'versement' 
  | 'salary_payout' 
  | 'transport' 
  | 'food' 
  | 'maintenance' 
  | 'other';

export interface CaisseTransaction {
  id: string;
  type: CaisseType;
  category: CaisseCategory;
  amount: number;
  date: string; // "YYYY-MM-DD"
  description: string;
  linkedVersementId?: string;
}

export interface MonthlyClosure {
  id: string;
  monthYear: string; // "YYYY-MM"
  isLocked: boolean;
  closedAt?: string;
}

// Summary interfaces for calculations
export interface WorkerMonthlySummary {
  worker: Worker;
  totalJournees: number;
  grossSalary: number;
  totalVersements: number;
  netToPay: number;
  status: 'paid' | 'partial' | 'unpaid';
  totalSalaryPaid: number; // payouts done via caisse
  // Breakdown by status
  journeesByStatus: Record<PointageStatus, number>;
  salaryByStatus: Record<PointageStatus, number>;
}

export interface CaisseSummary {
  totalEntrees: number;
  totalSorties: number;
  remainingBalance: number; // Solde Caisse
  byCategory: Record<CaisseCategory, number>;
}

export interface PayrollCoverageSummary {
  totalNetToPay: number;
  soldeCaisse: number;
  coverageRatio: number; // e.g., soldeCaisse / totalNetToPay
  isCovered: boolean;
  difference: number;
}
