import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { 
  Worker, 
  PointageLog, 
  Versement, 
  CaisseTransaction, 
  MonthlyClosure 
} from '../types';

interface AppState {
  workers: Worker[];
  logs: PointageLog[];
  versements: Versement[];
  transactions: CaisseTransaction[];
  closures: MonthlyClosure[];
  
  // Actions
  addWorker: (w: Worker) => void;
  updateLog: (log: PointageLog) => void;
  addVersement: (v: Versement) => void;
  addTransaction: (t: CaisseTransaction) => void;
  toggleMonthLock: (monthYear: string) => void;
  
  // Setters/Import
  setData: (data: Partial<AppState>) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      workers: [] as Worker[],
      logs: [] as PointageLog[],
      versements: [] as Versement[],
      transactions: [] as CaisseTransaction[],
      closures: [] as MonthlyClosure[],

      addWorker: (w: Worker) => set((state: AppState) => ({ workers: [...state.workers, w] })),
      
      updateLog: (log: PointageLog) => set((state: AppState) => ({
        logs: [...state.logs.filter((l: PointageLog) => l.workerId !== log.workerId || l.workDate !== log.workDate), log]
      })),
      
      addVersement: (v: Versement) => set((state: AppState) => {
        const newVersements = [...state.versements, v];
        let newTransactions = [...state.transactions];
        
        if (v.syncToCaisse) {
          newTransactions.push({
            id: crypto.randomUUID(),
            type: 'sortie',
            category: 'versement',
            amount: v.amount,
            date: v.date,
            description: `تسبيق للعامل: ${v.workerId} - ${v.note || ''}`,
            linkedVersementId: v.id
          });
        }
        
        return { versements: newVersements, transactions: newTransactions };
      }),
      
      addTransaction: (t: CaisseTransaction) => set((state: AppState) => ({ transactions: [...state.transactions, t] })),
      
      toggleMonthLock: (monthYear: string) => set((state: AppState) => {
        const exists = state.closures.find((c: MonthlyClosure) => c.monthYear === monthYear);
        if (exists) {
          return { closures: state.closures.map((c: MonthlyClosure) => c.monthYear === monthYear ? { ...c, isLocked: !c.isLocked } : c) };
        }
        return { closures: [...state.closures, { id: crypto.randomUUID(), monthYear, isLocked: true, closedAt: new Date().toISOString() }] };
      }),

      setData: (data: Partial<AppState>) => set((state: AppState) => ({ ...state, ...data }))
    }),
    {
      name: 'usine-store-v2',
      version: 2,
    }
  )
);
