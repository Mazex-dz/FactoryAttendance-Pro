import React, { useMemo, useState } from 'react';
import { Printer, Download, FileText, User, Calendar, DollarSign, Signature } from 'lucide-react';
import { useStore } from '../store/useStore';
import { calculateWorkerMonthlySummary, calculateCaisseSummary } from '../utils/calculations';
import type { Worker, PointageLog, Versement, CaisseTransaction } from '../types';

export function Reports({ monthYear }: { monthYear: string }) {
  const { workers, logs, versements, transactions } = useStore();
  const activeWorkers = useMemo(() => workers.filter((w: Worker) => w.isActive), [workers]);

  const summaries = useMemo(() => 
    activeWorkers.map((w: Worker) => calculateWorkerMonthlySummary(w, monthYear, logs, versements, transactions)),
    [activeWorkers, monthYear, logs, versements, transactions]
  );

  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);

  const monthLabel = new Date(monthYear + '-01').toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long' });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">الطباعة والتقارير</h2>
          <p className="text-slate-500">الشهر: {monthLabel}</p>
        </div>
        <button 
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition no-print"
        >
          <Printer className="w-4 h-4" />
          طباعة التقرير المحدد
        </button>
      </div>

      {/* Report Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 no-print">
        <h3 className="font-semibold mb-4">اختر التقرير للطباعة</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ReportCard
            title="ملخص الحضور الشهري (Pointage)"
            description="جدول شامل لجميع العمال مع أيام العمل والإجمالي لكل يوم"
            icon={<Calendar className="w-6 h-6 text-blue-600" />}
            onClick={() => setSelectedWorker(null)}
            selected={!selectedWorker}
          />
          <ReportCard
            title="كشوف رواتب العمال (Fiche de paie)"
            description="كشف راتب فردي لكل عامل مع تفاصيل الأيام والتسبيقات والصافي"
            icon={<FileText className="w-6 h-6 text-emerald-600" />}
            onClick={() => setSelectedWorker(activeWorkers[0] || null)}
            selected={!!selectedWorker}
          />
        </div>
        {selectedWorker && (
          <div className="mt-4 flex items-center gap-2">
            <label className="text-sm font-medium text-slate-700">اختر العامل:</label>
            <select 
              value={selectedWorker.id}
              onChange={e => setSelectedWorker(activeWorkers.find((w: Worker) => w.id === e.target.value) || null)}
              className="flex-1 max-w-xs px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              {activeWorkers.map((w: Worker) => <option key={w.id} value={w.id}>{w.fullName} ({w.role})</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Print Views */}
      <div className="print-only">
        {!selectedWorker ? (
          <MonthlyPointageReport monthYear={monthYear} monthLabel={monthLabel} summaries={summaries} workers={activeWorkers} logs={logs} />
        ) : (
          <WorkerPayslipReport monthYear={monthYear} monthLabel={monthLabel} worker={selectedWorker} logs={logs} versements={versements} transactions={transactions} />
        )}
      </div>

      {/* Screen Preview */}
      <div className="no-print">
        {!selectedWorker ? (
          <MonthlyPointagePreview monthYear={monthYear} summaries={summaries} workers={activeWorkers} logs={logs} />
        ) : (
          <WorkerPayslipPreview worker={selectedWorker} monthYear={monthYear} logs={logs} versements={versements} transactions={transactions} />
        )}
      </div>
    </div>
  );
}

function ReportCard({ title, description, icon, onClick, selected }: { title: string; description: string; icon: React.ReactNode; onClick: () => void; selected: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`p-4 border-2 rounded-xl transition text-right ${selected 
        ? 'border-slate-900 bg-slate-50' 
        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
    >
      <div className="flex items-start gap-3">
        <div className="p-2 bg-slate-100 rounded-lg">{icon}</div>
        <div>
          <h4 className="font-semibold text-slate-900">{title}</h4>
          <p className="text-sm text-slate-500 mt-1">{description}</p>
        </div>
      </div>
    </button>
  );
}

/* Monthly Pointage Report - Print & Preview */
function MonthlyPointageReport({ monthYear, monthLabel, summaries, workers, logs }: { 
  monthYear: string; 
  monthLabel: string; 
  summaries: ReturnType<typeof calculateWorkerMonthlySummary>[];
  workers: Worker[];
  logs: PointageLog[];
}) {
  const daysInMonth = new Date(parseInt(monthYear.split('-')[0]), parseInt(monthYear.split('-')[1]), 0).getDate();

  return (
    <div className="print-break-inside-avoid">
      <div className="text-center mb-6 print-page-break">
        <h1 className="text-2xl font-bold mb-2">ملخص الحضور الشهري - Pointage Mensuel</h1>
        <p className="text-lg text-slate-600">{monthLabel}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-xs" style={{ fontSize: '10px' }}>
          <thead>
            <tr className="bg-slate-100 border-b-2 border-slate-300">
              <th className="border p-1 text-center font-bold w-32">الاسم</th>
              <th className="border p-1 text-center font-bold w-20">الدور</th>
              {Array.from({length: daysInMonth}, (_, i) => (
                <th key={i} className="border p-1 text-center font-bold w-8">{i + 1}</th>
              ))}
              <th className="border p-1 text-center font-bold w-16">إجمالي ج.</th>
              <th className="border p-1 text-center font-bold w-20">التسبيقات</th>
              <th className="border p-1 text-center font-bold w-24">الصافي</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((s) => {
              const workerLogs = logs.filter((l: PointageLog) => l.workerId === s.worker.id && l.workDate.startsWith(monthYear));
              return (
                <tr key={s.worker.id} className="border-b border-slate-200">
                  <td className="border p-1 font-medium">{s.worker.fullName}</td>
                  <td className="border p-1 text-center text-slate-600">{s.worker.role}</td>
                  {Array.from({length: daysInMonth}, (_, i) => {
                    const day = i + 1;
                    const log = workerLogs.find((l: PointageLog) => l.workDate === `${monthYear}-${String(day).padStart(2, '0')}`);
                    const val = log?.statusValue ?? 0;
                    return (
                      <td key={day} className="border p-1 text-center font-medium tabular-nums" 
                        style={{ 
                          backgroundColor: val === 1 ? '#DCFCE7' : val === 2 ? '#DBEAFE' : val === 0.5 ? '#FEF3C7' : val === 0 ? '#FFE4E6' : '#F1F5F9',
                          color: val === 1 ? '#166534' : val === 2 ? '#1E40AF' : val === 0.5 ? '#92400E' : val === 0 ? '#9F1239' : '#94A3B8'
                        }}>
                        {val === 0 ? '0' : val === 0.5 ? '0.5' : String(val)}
                      </td>
                    );
                  })}
                  <td className="border p-1 text-center font-bold tabular-nums">{s.totalJournees.toFixed(1)}</td>
                  <td className="border p-1 text-center font-bold text-amber-700 tabular-nums">{s.totalVersements.toLocaleString()}</td>
                  <td className="border p-1 text-center font-bold tabular-nums">{s.netToPay.toLocaleString()}</td>
                </tr>
              );
            })}
            <tr className="bg-slate-100 font-bold border-t-2 border-slate-300">
              <td className="border p-1 text-right">الإجمالي</td>
              <td className="border p-1">—</td>
              {Array.from({length: daysInMonth}, (_, i) => {
                const dayTotal = workers.reduce((acc: number, w: Worker) => {
                  const l = logs.find((l: PointageLog) => l.workerId === w.id && l.workDate === `${monthYear}-${String(i + 1).padStart(2, '0')}`);
                  return acc + (l?.statusValue ?? 0);
                }, 0);
                return <td key={i} className="border p-1 text-center tabular-nums">{dayTotal.toFixed(1)}</td>;
              })}
              <td className="border p-1 text-center tabular-nums">{summaries.reduce((a: number, s) => a + s.totalJournees, 0).toFixed(1)}</td>
              <td className="border p-1 text-center text-amber-700 tabular-nums">{summaries.reduce((a: number, s) => a + s.totalVersements, 0).toLocaleString()}</td>
              <td className="border p-1 text-center tabular-nums">{summaries.reduce((a: number, s) => a + s.netToPay, 0).toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-8 flex justify-between">
        <div className="border-t border-slate-400 w-48 pt-1 text-center text-sm">توقيع المحاسب</div>
        <div className="border-t border-slate-400 w-48 pt-1 text-center text-sm">توقيع المسؤول</div>
      </div>
    </div>
  );
}

function MonthlyPointagePreview({ monthYear, summaries, workers, logs }: { 
  monthYear: string; 
  summaries: ReturnType<typeof calculateWorkerMonthlySummary>[];
  workers: Worker[];
  logs: PointageLog[];
}) {
  const daysInMonth = new Date(parseInt(monthYear.split('-')[0]), parseInt(monthYear.split('-')[1]), 0).getDate();

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <h3 className="font-semibold text-lg">معاينة: ملخص الحضور الشهري - {monthYear}</h3>
      </div>
      <div className="overflow-x-auto custom-scrollbar p-4" style={{ maxHeight: '600px' }}>
        <table className="w-full min-w-max border-collapse text-sm">
          <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="border p-2 text-center font-semibold w-32 sticky right-0 z-10 bg-white">الاسم</th>
              <th className="border p-2 text-center font-semibold w-20 sticky right-32 z-10 bg-white">الدور</th>
              {Array.from({length: daysInMonth}, (_, i) => (
                <th key={i} className="border p-2 text-center font-semibold w-10">{i + 1}</th>
              ))}
              <th className="border p-2 text-center font-semibold w-16 sticky left-0 z-10 bg-white">إجمالي ج.</th>
              <th className="border p-2 text-center font-semibold w-20 sticky left-16 z-10 bg-white">التسبيقات</th>
              <th className="border p-2 text-center font-semibold w-24 sticky left-36 z-10 bg-white">الصافي</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((s) => {
              const workerLogs = logs.filter((l: PointageLog) => l.workerId === s.worker.id && l.workDate.startsWith(monthYear));
              return (
                <tr key={s.worker.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="border p-2 font-medium sticky right-0 z-10 bg-white">{s.worker.fullName}</td>
                  <td className="border p-2 text-center text-slate-600 sticky right-32 z-10 bg-white">{s.worker.role}</td>
                  {Array.from({length: daysInMonth}, (_, i) => {
                    const day = i + 1;
                    const log = workerLogs.find((l: PointageLog) => l.workDate === `${monthYear}-${String(day).padStart(2, '0')}`);
                    const val = log?.statusValue ?? 0;
                    const bg = val === 1 ? '#DCFCE7' : val === 2 ? '#DBEAFE' : val === 0.5 ? '#FEF3C7' : val === 0 ? '#FFE4E6' : '#F1F5F9';
                    const color = val === 1 ? '#166534' : val === 2 ? '#1E40AF' : val === 0.5 ? '#92400E' : val === 0 ? '#9F1239' : '#94A3B8';
                    return (
                      <td key={day} className="border p-2 text-center font-medium tabular-nums" style={{ backgroundColor: bg, color }}>
                        {val === 0 ? '0' : val === 0.5 ? '0.5' : String(val)}
                      </td>
                    );
                  })}
                  <td className="border p-2 text-center font-bold tabular-nums sticky left-0 z-10 bg-white">{s.totalJournees.toFixed(1)}</td>
                  <td className="border p-2 text-center font-bold text-amber-700 tabular-nums sticky left-16 z-10 bg-white">{s.totalVersements.toLocaleString()}</td>
                  <td className="border p-2 text-center font-bold tabular-nums sticky left-36 z-10 bg-white">{s.netToPay.toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* Worker Payslip - Print */
function WorkerPayslipReport({ monthYear, monthLabel, worker, logs, versements, transactions }: { 
  monthYear: string; 
  monthLabel: string; 
  worker: Worker;
  logs: PointageLog[];
  versements: Versement[];
  transactions: CaisseTransaction[];
}) {
  const summary = calculateWorkerMonthlySummary(worker, monthYear, logs, versements, transactions);
  const workerLogs = logs.filter((l: PointageLog) => l.workerId === worker.id && l.workDate.startsWith(monthYear));
  const workerVersements = versements.filter((v: Versement) => v.workerId === worker.id && v.date.startsWith(monthYear));
  const workerPayouts = transactions.filter((t: CaisseTransaction) => t.category === 'salary_payout' && t.description.includes(worker.id));

  return (
    <div className="print-break-inside-avoid p-8" style={{ maxWidth: '210mm', margin: '0 auto' }}>
      {/* Header */}
      <div className="text-center mb-8 border-b-2 border-slate-900 pb-4">
        <h1 className="text-3xl font-bold mb-1">كشف راتب مبسط - Fiche de Paie</h1>
        <p className="text-lg text-slate-600">{monthLabel}</p>
      </div>

      {/* Worker Info */}
      <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
        <div><span className="font-semibold">الاسم:</span> {worker.fullName}</div>
        <div><span className="font-semibold">الدور:</span> {worker.role}</div>
        <div><span className="font-semibold">التعريفة (يوم 1):</span> {worker.rates['1'] ?? worker.rates.base} د.ج</div>
        <div><span className="font-semibold">التعريفة (نصف يوم 0.5):</span> {worker.rates['0.5'] ?? Math.round(worker.rates.base * 0.5)} د.ج</div>
        <div><span className="font-semibold">التعريفة (مضاعف 2):</span> {worker.rates['2'] ?? worker.rates.base * 2} د.ج</div>
        <div><span className="font-semibold">إجمالي أيام العمل:</span> {summary.totalJournees.toFixed(1)}</div>
      </div>

      {/* Worked Days Breakdown */}
      <div className="mb-6">
        <h3 className="font-semibold mb-2 border-b border-slate-300 pb-1">تفصيل أيام العمل</h3>
        <div className="grid grid-cols-4 gap-2 text-sm">
          <div className="p-2 bg-green-50 border border-green-200 rounded text-center">
            <div className="text-2xl font-bold text-green-700">{workerLogs.filter((l: PointageLog) => l.statusValue === 1).length}</div>
            <div className="text-xs text-green-600">يوم عمل (1)</div>
          </div>
          <div className="p-2 bg-blue-50 border border-blue-200 rounded text-center">
            <div className="text-2xl font-bold text-blue-700">{workerLogs.filter((l: PointageLog) => l.statusValue === 2).length}</div>
            <div className="text-xs text-blue-600">يوم مضاعف (2)</div>
          </div>
          <div className="p-2 bg-amber-50 border border-amber-200 rounded text-center">
            <div className="text-2xl font-bold text-amber-700">{workerLogs.filter((l: PointageLog) => l.statusValue === 0.5).length}</div>
            <div className="text-xs text-amber-600">نصف يوم (0.5)</div>
          </div>
          <div className="p-2 bg-rose-50 border border-rose-200 rounded text-center">
            <div className="text-2xl font-bold text-rose-700">{workerLogs.filter((l: PointageLog) => l.statusValue === 0).length}</div>
            <div className="text-xs text-rose-600">غياب (0)</div>
          </div>
        </div>
      </div>

      {/* Versements List */}
      <div className="mb-6">
        <h3 className="font-semibold mb-2 border-b border-slate-300 pb-1">التسبيقات المسحوبة (Versements)</h3>
        {workerVersements.length === 0 ? (
          <p className="text-slate-500 text-sm">لا توجد تسبيقات هذا الشهر</p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300">
                <th className="border p-2 text-right">التاريخ</th>
                <th className="border p-2 text-right">المبلغ</th>
                <th className="border p-2 text-right">ملاحظة</th>
              </tr>
            </thead>
            <tbody>
              {workerVersements.map((v) => (
                <tr key={v.id} className="border-b border-slate-200">
                  <td className="border p-2 tabular-nums">{v.date}</td>
                  <td className="border p-2 tabular-nums text-amber-700 font-medium">{v.amount.toLocaleString()}</td>
                  <td className="border p-2">{v.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Calculation Summary */}
      <div className="mb-8 bg-slate-50 p-4 rounded-lg border border-slate-200">
        <div className="grid grid-cols-2 gap-2 text-sm mb-3">
          <div className="col-span-2 font-semibold text-center">تفصيل الراتب حسب نوع اليوم</div>
          <div>يوم عمل (1): {summary.journeesByStatus[1]} × {worker.rates['1'] ?? worker.rates.base} د.ج</div>
          <div className="text-left font-medium tabular-nums">{summary.salaryByStatus[1].toLocaleString()} د.ج</div>
          <div>نصف يوم (0.5): {summary.journeesByStatus[0.5]} × {worker.rates['0.5'] ?? Math.round(worker.rates.base * 0.5)} د.ج</div>
          <div className="text-left font-medium tabular-nums">{summary.salaryByStatus[0.5].toLocaleString()} د.ج</div>
          <div>يوم مضاعف (2): {summary.journeesByStatus[2]} × {worker.rates['2'] ?? worker.rates.base * 2} د.ج</div>
          <div className="text-left font-medium tabular-nums">{summary.salaryByStatus[2].toLocaleString()} د.ج</div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="border-t border-slate-300 pt-2"><span className="font-semibold">= الراتب الإجمالي:</span></div>
          <div className="border-t border-slate-300 pt-2 text-left font-bold text-lg tabular-nums">{summary.grossSalary.toLocaleString()} د.ج</div>
          <div><span className="font-semibold">- إجمالي التسبيقات:</span></div>
          <div className="text-left font-medium text-amber-700 tabular-nums">{summary.totalVersements.toLocaleString()} د.ج</div>
          <div className="border-t-2 border-slate-900 pt-2"><span className="font-semibold">= الصافي للدفع (Net à payer):</span></div>
          <div className="border-t-2 border-slate-900 pt-2 text-left font-bold text-xl text-emerald-700 tabular-nums">{summary.netToPay.toLocaleString()} د.ج</div>
        </div>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-8 mt-12">
        <div className="text-center">
          <div className="border-t border-slate-400 h-16 flex items-end justify-center pb-2">
            <span className="text-sm">توقيع العامل</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">{worker.fullName}</p>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-400 h-16 flex items-end justify-center pb-2">
            <span className="text-sm">توقيع المحاسب</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Agent de Saisie</p>
        </div>
      </div>
    </div>
  );
}

/* Worker Payslip - Preview */
function WorkerPayslipPreview({ worker, monthYear, logs, versements, transactions }: { 
  worker: Worker;
  monthYear: string;
  logs: PointageLog[];
  versements: Versement[];
  transactions: CaisseTransaction[];
}) {
  const summary = calculateWorkerMonthlySummary(worker, monthYear, logs, versements, transactions);
  const workerLogs = logs.filter((l: PointageLog) => l.workerId === worker.id && l.workDate.startsWith(monthYear));
  const workerVersements = versements.filter((v: Versement) => v.workerId === worker.id && v.date.startsWith(monthYear));

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-w-2xl mx-auto">
      <div className="p-6 border-b border-slate-200 bg-slate-50 text-center">
        <h1 className="text-2xl font-bold mb-1">كشف راتب مبسط - Fiche de Paie</h1>
        <p className="text-slate-600">{new Date(monthYear + '-01').toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long' })}</p>
        <p className="text-lg font-semibold mt-2">{worker.fullName} - {worker.role}</p>
      </div>
      
      <div className="p-6 space-y-6">
        {/* Rates Info */}
        <div className="bg-slate-50 p-3 rounded-lg text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><span className="font-semibold">يوم (1):</span> {worker.rates['1'] ?? worker.rates.base} د.ج</div>
            <div><span className="font-semibold">نصف (0.5):</span> {worker.rates['0.5'] ?? Math.round(worker.rates.base * 0.5)} د.ج</div>
            <div><span className="font-semibold">مضاعف (2):</span> {worker.rates['2'] ?? worker.rates.base * 2} د.ج</div>
          </div>
        </div>
        {/* Worked Days */}
        <div>
          <h3 className="font-semibold mb-3 border-b border-slate-200 pb-1">تفصيل أيام العمل</h3>
          <div className="grid grid-cols-4 gap-3">
            <StatBox label="يوم عمل (1)" value={workerLogs.filter((l: PointageLog) => l.statusValue === 1).length} color="green" />
            <StatBox label="يوم مضاعف (2)" value={workerLogs.filter((l: PointageLog) => l.statusValue === 2).length} color="blue" />
            <StatBox label="نصف يوم (0.5)" value={workerLogs.filter((l: PointageLog) => l.statusValue === 0.5).length} color="amber" />
            <StatBox label="غياب (0)" value={workerLogs.filter((l: PointageLog) => l.statusValue === 0).length} color="rose" />
          </div>
        </div>

        {/* Versements */}
        <div>
          <h3 className="font-semibold mb-3 border-b border-slate-200 pb-1">التسبيقات ({workerVersements.length})</h3>
          {workerVersements.length === 0 ? (
            <p className="text-slate-500 py-4 text-center">لا توجد تسبيقات</p>
          ) : (
            <div className="space-y-2">
              {workerVersements.map((v) => (
                <div key={v.id} className="flex justify-between p-3 bg-slate-50 rounded-lg">
                  <div>
                    <div className="font-medium">{v.date}</div>
                    <div className="text-sm text-slate-500">{v.note || '—'}</div>
                  </div>
                  <div className="text-right font-bold text-amber-700 tabular-nums">{v.amount.toLocaleString()} د.ج</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Calculation */}
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2">
          <div className="grid grid-cols-2 gap-2 text-sm mb-2">
            <div className="col-span-2 font-semibold text-center">تفصيل الراتب حسب نوع اليوم</div>
            <div>يوم عمل (1): {summary.journeesByStatus[1]} × {worker.rates['1'] ?? worker.rates.base} د.ج</div>
            <div className="text-left font-medium tabular-nums">{summary.salaryByStatus[1].toLocaleString()} د.ج</div>
            <div>نصف يوم (0.5): {summary.journeesByStatus[0.5]} × {worker.rates['0.5'] ?? Math.round(worker.rates.base * 0.5)} د.ج</div>
            <div className="text-left font-medium tabular-nums">{summary.salaryByStatus[0.5].toLocaleString()} د.ج</div>
            <div>يوم مضاعف (2): {summary.journeesByStatus[2]} × {worker.rates['2'] ?? worker.rates.base * 2} د.ج</div>
            <div className="text-left font-medium tabular-nums">{summary.salaryByStatus[2].toLocaleString()} د.ج</div>
          </div>
          <div className="flex justify-between"><span>× التعريفة اليومية</span><span className="font-bold tabular-nums">{worker.rates.base.toLocaleString()} د.ج (قاعدة)</span></div>
          <div className="border-t border-slate-300 pt-2 flex justify-between"><span className="font-semibold">= الراتب الإجمالي</span><span className="font-bold text-lg tabular-nums">{summary.grossSalary.toLocaleString()} د.ج</span></div>
          <div className="flex justify-between text-amber-700"><span className="font-semibold">- التسبيقات</span><span className="font-bold tabular-nums">{summary.totalVersements.toLocaleString()} د.ج</span></div>
          <div className="border-t-2 border-slate-900 pt-2 flex justify-between text-emerald-700"><span className="font-bold text-lg">= الصافي للدفع</span><span className="font-bold text-xl tabular-nums">{summary.netToPay.toLocaleString()} د.ج</span></div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-200">
          <SignatureBox name={worker.fullName} title="العامل" />
          <SignatureBox name="Agent de Saisie" title="المحاسب" />
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, { bg: string; border: string; text: string }> = {
    green: { bg: '#DCFCE7', border: '#86EFAC', text: '#166534' },
    blue: { bg: '#DBEAFE', border: '#93C5FD', text: '#1E40AF' },
    amber: { bg: '#FEF3C7', border: '#FDE68A', text: '#92400E' },
    rose: { bg: '#FFE4E6', border: '#FECACA', text: '#9F1239' }
  };
  const c = colors[color];
  return (
    <div className="text-center p-3 rounded-lg border" style={{ backgroundColor: c.bg, borderColor: c.border }}>
      <div className="text-3xl font-bold" style={{ color: c.text }}>{value}</div>
      <div className="text-xs font-medium mt-1" style={{ color: c.text }}>{label}</div>
    </div>
  );
}

function SignatureBox({ name, title }: { name: string; title: string }) {
  return (
    <div className="text-center">
      <div className="border-t border-slate-400 h-12 flex items-end justify-center pb-2">
        <span className="text-sm">{title}</span>
      </div>
      <p className="text-xs text-slate-500 mt-1">{name}</p>
    </div>
  );
}
