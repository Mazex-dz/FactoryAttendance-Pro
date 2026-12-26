import type { Worker, PointageLog, Versement, CaisseTransaction } from '../types';

export const seedInitialData = () => {
  const workers: Worker[] = [
    { id: '1', fullName: 'أحمد محمود', role: 'عامل بناء', rates: { base: 2500, '0.5': 1250, '1': 2500, '2': 5000 }, isActive: true, createdAt: new Date().toISOString() },
    { id: '2', fullName: 'محمد حسن', role: 'لحام', rates: { base: 3000, '0.5': 1500, '1': 3000, '2': 6000 }, isActive: true, createdAt: new Date().toISOString() },
    { id: '3', fullName: 'علي مصطفى', role: 'عامل ورشة', rates: { base: 2000, '0.5': 1000, '1': 2000, '2': 4000 }, isActive: true, createdAt: new Date().toISOString() },
    { id: '4', fullName: 'ياسين كمال', role: 'عامل بناء', rates: { base: 2500, '0.5': 1250, '1': 2500, '2': 5000 }, isActive: true, createdAt: new Date().toISOString() },
    { id: '5', fullName: 'إبراهيم علي', role: 'كهربائي', rates: { base: 3500, '0.5': 1750, '1': 3500, '2': 7000 }, isActive: true, createdAt: new Date().toISOString() },
    { id: '6', fullName: 'عمر فاروق', role: 'عامل ورشة', rates: { base: 2000, '0.5': 1000, '1': 2000, '2': 4000 }, isActive: true, createdAt: new Date().toISOString() },
  ];

  const today = new Date();
  const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  
  const logs: PointageLog[] = [];
  workers.forEach(w => {
    for (let i = 1; i <= 20; i++) {
      logs.push({
        id: crypto.randomUUID(),
        workerId: w.id,
        workDate: `${monthStr}-${String(i).padStart(2, '0')}`,
        statusValue: Math.random() > 0.8 ? 2 : Math.random() > 0.2 ? 1 : 0.5
      });
    }
  });

  const versements: Versement[] = [
    { id: crypto.randomUUID(), workerId: '1', amount: 5000, date: `${monthStr}-10`, syncToCaisse: true, note: 'تسبيق' },
    { id: crypto.randomUUID(), workerId: '2', amount: 8000, date: `${monthStr}-15`, syncToCaisse: true, note: 'تسبيق' },
  ];

  const transactions: CaisseTransaction[] = [
    { id: crypto.randomUUID(), type: 'entree', category: 'owner_fund', amount: 500000, date: `${monthStr}-01`, description: 'تمويل أولي' },
    { id: crypto.randomUUID(), type: 'sortie', category: 'maintenance', amount: 15000, date: `${monthStr}-05`, description: 'شراء معدات' },
    // Linked versements
    { id: crypto.randomUUID(), type: 'sortie', category: 'versement', amount: 5000, date: `${monthStr}-10`, description: 'تسبيق للعامل: 1', linkedVersementId: versements[0].id },
    { id: crypto.randomUUID(), type: 'sortie', category: 'versement', amount: 8000, date: `${monthStr}-15`, description: 'تسبيق للعامل: 2', linkedVersementId: versements[1].id },
  ];

  return { workers, logs, versements, transactions };
};