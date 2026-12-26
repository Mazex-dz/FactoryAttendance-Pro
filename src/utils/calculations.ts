import type { 
  Worker, 
  PointageLog, 
  Versement, 
  CaisseTransaction, 
  WorkerMonthlySummary,
  CaisseSummary,
  PointageStatus
} from '../types';

const STATUS_VALUES: PointageStatus[] = [0, 0.5, 1, 2];

function getRateForStatus(worker: Worker, status: PointageStatus): number {
  const rates = worker.rates;
  const key = String(status);
  // If explicit rate is set, use it; otherwise calculate from base
  if (key in rates && rates[key as keyof typeof rates] !== undefined) {
    return rates[key as keyof typeof rates]!;
  }
  // Fallback: base * status value (linear scaling)
  return rates.base * status;
}

export const calculateWorkerMonthlySummary = (
  worker: Worker, 
  monthYear: string, 
  logs: PointageLog[], 
  versements: Versement[],
  payouts: CaisseTransaction[]
): WorkerMonthlySummary => {
  const workerLogs = logs.filter(l => 
    l.workerId === worker.id && 
    l.workDate.startsWith(monthYear)
  );
  
  const workerVersements = versements.filter(v => 
    v.workerId === worker.id && 
    v.date.startsWith(monthYear)
  );

  // Count by status
  const journeesByStatus = STATUS_VALUES.reduce((acc, s) => {
    acc[s] = workerLogs.filter(l => l.statusValue === s).length;
    return acc;
  }, {} as Record<PointageStatus, number>);

  // Calculate salary by status
  const salaryByStatus = STATUS_VALUES.reduce((acc, s) => {
    const count = journeesByStatus[s];
    const rate = getRateForStatus(worker, s);
    acc[s] = count * rate;
    return acc;
  }, {} as Record<PointageStatus, number>);

  const totalJournees = workerLogs.reduce((acc, curr) => acc + curr.statusValue, 0);
  const grossSalary = Object.values(salaryByStatus).reduce((a, b) => a + b, 0);
  const totalVersements = workerVersements.reduce((acc, curr) => acc + curr.amount, 0);
  const netToPay = grossSalary - totalVersements;
  
  const totalSalaryPaid = payouts
    .filter(p => p.linkedVersementId === undefined && p.description.includes(worker.id) && p.category === 'salary_payout')
    .reduce((acc, curr) => acc + curr.amount, 0);

  let status: 'paid' | 'partial' | 'unpaid' = 'unpaid';
  if (totalSalaryPaid >= netToPay && netToPay > 0) status = 'paid';
  else if (totalSalaryPaid > 0) status = 'partial';

  return { 
    worker, 
    totalJournees, 
    grossSalary, 
    totalVersements, 
    netToPay, 
    status, 
    totalSalaryPaid,
    journeesByStatus,
    salaryByStatus
  };
};

export const calculateCaisseSummary = (transactions: CaisseTransaction[]): CaisseSummary => {
  const totalEntrees = transactions.filter(t => t.type === 'entree').reduce((a, c) => a + c.amount, 0);
  const totalSorties = transactions.filter(t => t.type === 'sortie').reduce((a, c) => a + c.amount, 0);
  
  const byCategory = transactions.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + (t.type === 'entree' ? t.amount : -t.amount);
    return acc;
  }, {} as Record<string, number>);

  return {
    totalEntrees,
    totalSorties,
    remainingBalance: totalEntrees - totalSorties,
    byCategory: byCategory as any
  };
};

export { getRateForStatus };