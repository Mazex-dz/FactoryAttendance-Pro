import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle, TrendingUp, TrendingDown, Wallet, Coins, ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '../store/useStore';
import { calculateWorkerMonthlySummary, calculateCaisseSummary } from '../utils/calculations';
import type { CaisseCategory } from '../types';

const CATEGORY_LABELS: Record<CaisseCategory, string> = {
  owner_fund: 'تمويل المالك',
  versement: 'التسبيقات',
  salary_payout: 'دفع الرواتب',
  transport: 'النقل',
  food: 'الطعام',
  maintenance: 'الصيانة',
  other: 'أخرى'
};

const CATEGORY_COLORS: Record<CaisseCategory, string> = {
  owner_fund: '#15803D',
  versement: '#BE123C',
  salary_payout: '#7C3AED',
  transport: '#0891B2',
  food: '#CA8A04',
  maintenance: '#64748B',
  other: '#94A3B8'
};

export function Dashboard({ monthYear }: { monthYear: string }) {
  const { workers, transactions, versements } = useStore();
  const activeWorkers = useMemo(() => workers.filter((w: Worker) => w.isActive), [workers]);

  const summaries = useMemo(() => 
    activeWorkers.map((w: Worker) => calculateWorkerMonthlySummary(w, monthYear, useStore.getState().logs, versements, transactions)),
    [activeWorkers, monthYear, versements, transactions]
  );

  const caisseSummary = useMemo(() => calculateCaisseSummary(transactions), [transactions]);
  const totalNetToPay = summaries.reduce((a: number, s) => a + s.netToPay, 0);
  const soldeCaisse = caisseSummary.remainingBalance;
  const coverageRatio = totalNetToPay > 0 ? soldeCaisse / totalNetToPay : 1;
  const isCovered = soldeCaisse >= totalNetToPay;

  const recentTransactions = useMemo(() => 
    [...transactions].sort((a: CaisseTransaction, b: CaisseTransaction) => b.date.localeCompare(a.date)).slice(0, 5),
    [transactions]
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard 
          title="المستلم من صاحب المشروع (Entrées)"
          value={caisseSummary.totalEntrees}
          icon={<ArrowUpRight className="w-6 h-6 text-emerald-600" />}
          color="bg-emerald-50 border-emerald-200 text-emerald-800"
        />
        <KPICard 
          title="المصاريف (Sorties)"
          value={caisseSummary.totalSorties}
          icon={<ArrowDownLeft className="w-6 h-6 text-rose-600" />}
          color="bg-rose-50 border-rose-200 text-rose-800"
        />
        <KPICard 
          title="التسبيقات (Versements)"
          value={summaries.reduce((a: number, s) => a + s.totalVersements, 0)}
          icon={<Coins className="w-6 h-6 text-amber-600" />}
          color="bg-amber-50 border-amber-200 text-amber-800"
        />
        <KPICard 
          title="الرصيد المتبقي (Solde Caisse)"
          value={soldeCaisse}
          icon={<Wallet className="w-6 h-6" />}
          color={soldeCaisse >= 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}
        />
      </div>

      {/* Payroll Coverage Alert */}
      <div className={`bg-white border rounded-xl p-4 ${isCovered ? 'border-emerald-200 bg-emerald-50' : coverageRatio > 0.5 ? 'border-amber-200 bg-amber-50' : 'border-rose-200 bg-rose-50'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isCovered ? 'bg-emerald-100' : coverageRatio > 0.5 ? 'bg-amber-100' : 'bg-rose-100'}`}>
              {isCovered ? <CheckCircle className="w-6 h-6 text-emerald-600" /> : <AlertTriangle className="w-6 h-6 text-rose-600" />}
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">تنبيه تغطية الرواتب</h3>
              <p className="text-sm text-slate-600">
                {isCovered 
                  ? `الرصيد كافٍ لتغطية الرواتب (${Math.round(coverageRatio * 100)}%)`
                  : `تحذير: العجز ${(totalNetToPay - soldeCaisse).toLocaleString()} د.ج — الرصيد يغطي ${Math.round(coverageRatio * 100)}% فقط`
                }
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold tabular-nums">{soldeCaisse.toLocaleString()} د.ج</div>
            <div className="text-xs text-slate-500">مقابل {totalNetToPay.toLocaleString()} د.ج صافي</div>
          </div>
        </div>
        {/* Progress Bar */}
        <div className="mt-3 h-2 bg-slate-200 rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all ${isCovered ? 'bg-emerald-500' : coverageRatio > 0.5 ? 'bg-amber-500' : 'bg-rose-500'}`}
            style={{ width: `${Math.min(coverageRatio * 100, 100)}%` }}
          />
        </div>
      </div>

      {/* Expense Breakdown + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="تفصيل المصاريف حسب الفئة">
          <div className="space-y-3">
            {Object.entries(caisseSummary.byCategory).map(([cat, val]) => (
              <div key={cat} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded" style={{ backgroundColor: CATEGORY_COLORS[cat as CaisseCategory] }} />
                  <span className="text-sm text-slate-700">{CATEGORY_LABELS[cat as CaisseCategory]}</span>
                </div>
                <span className="font-medium tabular-nums" style={{ color: (val as number) >= 0 ? '#15803D' : '#BE123C' }}>
                  {(val as number) >= 0 ? '+' : ''}{(val as number).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="آخر 5 حركات في الصندوق">
          <div className="space-y-2">
            {recentTransactions.length === 0 ? (
              <p className="text-slate-500 text-center py-4">لا توجد حركات</p>
            ) : (
              recentTransactions.map((t: CaisseTransaction) => (
                <div key={t.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={`w-2 h-2 rounded-full ${t.type === 'entree' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <div>
                      <div className="text-sm font-medium">{t.description}</div>
                      <div className="text-xs text-slate-500">{CATEGORY_LABELS[t.category]} • {t.date}</div>
                    </div>
                  </div>
                  <span className={`font-medium tabular-nums ${t.type === 'entree' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.type === 'entree' ? '+' : '-'}{t.amount.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function KPICard({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className={`bg-white border rounded-xl p-4 ${color}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-80">{title}</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{value.toLocaleString()} د.ج</p>
        </div>
        <div className="p-2 bg-white/50 rounded-lg">{icon}</div>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <h3 className="font-semibold text-slate-900 mb-4">{title}</h3>
      {children}
    </div>
  );
}

// Import types for the component
import type { Worker, CaisseTransaction } from '../types';
