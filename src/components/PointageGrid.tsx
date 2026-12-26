import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Undo2, MessageSquare, Plus } from 'lucide-react';
import { useStore } from '../store/useStore';
import { calculateWorkerMonthlySummary } from '../utils/calculations';
import type { PointageLog, PointageStatus, Worker, Versement } from '../types';

const STATUS_CYCLE: PointageStatus[] = [0, 1, 2, 0.5];
const STATUS_LABELS: Record<PointageStatus, string> = { 0: 'غياب', 0.5: 'نصف يوم', 1: 'يوم عمل', 2: 'يوم مضاعف' };
const STATUS_COLORS: Record<PointageStatus, { bg: string; text: string; border: string }> = {
  0: { bg: '#FFE4E6', text: '#9F1239', border: '#FECACA' },
  0.5: { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A' },
  1: { bg: '#DCFCE7', text: '#166534', border: '#86EFAC' },
  2: { bg: '#DBEAFE', text: '#1E40AF', border: '#93C5FD' },
};

export function PointageGrid({ monthYear, isLocked }: { monthYear: string; isLocked: boolean }) {
  const { workers, logs, versements, transactions, updateLog } = useStore();
  const [history, setHistory] = useState<PointageLog[]>([]);
  const [editingCell, setEditingCell] = useState<{ workerId: string; date: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);

  const daysInMonth = useMemo(() => {
    const [y, m] = monthYear.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }, [monthYear]);

  const activeWorkers = useMemo(() => workers.filter((w: Worker) => w.isActive), [workers]);

  const [showAddVersement, setShowAddVersement] = useState<{ worker: Worker } | null>(null);
  const [versementForm, setVersementForm] = useState({ amount: '', date: '', note: '', syncToCaisse: true });

  const getLog = (workerId: string, day: number): PointageLog | undefined => {
    const date = `${monthYear}-${String(day).padStart(2, '0')}`;
    return logs.find((l: PointageLog) => l.workerId === workerId && l.workDate === date);
  };

  const handleCellClick = (workerId: string, day: number) => {
    if (isLocked) return;
    const date = `${monthYear}-${String(day).padStart(2, '0')}`;
    const existing = getLog(workerId, day);
    const currentVal = existing?.statusValue ?? 0;
    const currentIdx = STATUS_CYCLE.indexOf(currentVal);
    const nextIdx = (currentIdx + 1) % STATUS_CYCLE.length;
    const nextVal = STATUS_CYCLE[nextIdx];

    const newLog: PointageLog = {
      id: existing?.id ?? crypto.randomUUID(),
      workerId,
      workDate: date,
      statusValue: nextVal,
      note: existing?.note
    };

    setHistory(prev => [...prev, ...(existing ? [existing] : [])].slice(-50));
    updateLog(newLog);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    if (last) {
      updateLog(last);
    }
    setHistory(prev => prev.slice(0, -1));
  };

  const handleRightClick = (e: React.MouseEvent, workerId: string, day: number) => {
    e.preventDefault();
    const date = `${monthYear}-${String(day).padStart(2, '0')}`;
    const existing = getLog(workerId, day);
    setEditingCell({ workerId, date });
    setNoteText(existing?.note || '');
  };

  const handleOpenVersement = (worker: Worker) => {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setVersementForm({ amount: '', date: dateStr, note: '', syncToCaisse: true });
    setShowAddVersement({ worker });
  };

  const handleAddVersement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showAddVersement || !versementForm.amount) return;
    const { addVersement } = useStore.getState();
    const v: Versement = {
      id: crypto.randomUUID(),
      workerId: showAddVersement.worker.id,
      amount: parseFloat(versementForm.amount),
      date: versementForm.date,
      note: versementForm.note,
      syncToCaisse: versementForm.syncToCaisse
    };
    addVersement(v);
    setShowAddVersement(null);
    setVersementForm({ amount: '', date: '', note: '', syncToCaisse: true });
  };

  // Close note editor on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (editingCell && gridRef.current && !gridRef.current.contains(e.target as Node)) {
        setEditingCell(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [editingCell]);

  const saveNote = (workerId: string, date: string) => {
    const existing = logs.find((l: PointageLog) => l.workerId === workerId && l.workDate === date);
    updateLog({
      id: existing?.id ?? crypto.randomUUID(),
      workerId,
      workDate: date,
      statusValue: existing?.statusValue ?? 0,
      note: noteText
    });
    setEditingCell(null);
    setNoteText('');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Legend Bar */}
      <div className="flex flex-wrap items-center gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200 no-print">
        <span className="text-sm font-medium text-slate-600">المفاتيح:</span>
        {([0, 0.5, 1, 2] as PointageStatus[]).map(s => (
          <div 
            key={s} 
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium tabular-nums"
            style={{ backgroundColor: STATUS_COLORS[s].bg, color: STATUS_COLORS[s].text }}
          >
            {s === 0 ? '0' : s === 0.5 ? '0.5' : s === 1 ? '1' : '2'}
          </div>
        ))}
        <button 
          onClick={handleUndo}
          disabled={history.length === 0 || isLocked}
          className="ml-auto flex items-center gap-1 px-3 py-1 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          <Undo2 className="w-4 h-4" />
          تراجع (Ctrl+Z)
        </button>
      </div>

      {/* Grid Container */}
      <div ref={gridRef} className="overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-max border-collapse" role="grid">
          <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
            <tr>
              {/* Right sticky: Worker Name + Role */}
              <th className="sticky right-0 z-20 px-3 py-2 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider bg-white border-l border-slate-200 w-48 min-w-48">
                الاسم / الدور
              </th>
              {/* Day Columns */}
              {Array.from({length: daysInMonth}, (_, i) => i + 1).map(day => (
                <th key={day} className="w-[40px] min-w-[40px] max-w-[40px] px-1 py-2 text-center text-xs font-semibold text-slate-600 uppercase tabular-nums">
                  {day}
                </th>
              ))}
              {/* Left sticky: Totals */}
              <th className="sticky left-0 z-20 w-24 min-w-24 px-2 py-2 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider bg-white border-r border-slate-200">إجمالي ج.</th>
              <th className="sticky left-24 z-20 w-24 min-w-24 px-2 py-2 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider bg-white border-r border-slate-200">التسبيقات</th>
              <th className="sticky left-48 z-20 w-28 min-w-28 px-2 py-2 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider bg-white border-r border-slate-200">الصافي</th>
            </tr>
          </thead>
          <tbody>
            {activeWorkers.map((worker: Worker) => {
              const summary = calculateWorkerMonthlySummary(worker, monthYear, logs, versements, transactions);
              return (
                <tr key={worker.id} className="border-b border-slate-100 hover:bg-slate-50">
                  {/* Worker Name (Right Sticky) */}
                  <td className="sticky right-0 z-10 px-3 py-2 bg-white border-l border-slate-200 w-48 min-w-48">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-slate-900">{worker.fullName}</div>
                        <div className="text-xs text-slate-500">{worker.role} • يوم: {worker.rates['1'] ?? worker.rates.base} • نصف: {worker.rates['0.5'] ?? Math.round(worker.rates.base * 0.5)} • مضاعف: {worker.rates['2'] ?? worker.rates.base * 2} د.ج</div>
                      </div>
                      {!isLocked && (
                        <button 
                          onClick={() => handleOpenVersement(worker)}
                          className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition text-xs"
                          title="إضافة تسبيق"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  
                  {/* Day Cells */}
                  {Array.from({length: daysInMonth}, (_, i) => {
                    const day = i + 1;
                    const log = getLog(worker.id, day);
                    const val = log?.statusValue ?? 0;
                    const colors = STATUS_COLORS[val];
                    const isEmpty = !log;
                    
                    return (
                      <td 
                        key={day}
                        className="relative w-[40px] min-w-[40px] max-w-[40px] px-1 py-1"
                        onClick={() => handleCellClick(worker.id, day)}
                        onContextMenu={(e) => handleRightClick(e, worker.id, day)}
                        style={{ 
                          backgroundColor: isEmpty ? '#F1F5F9' : colors.bg,
                          border: `1px solid ${isEmpty ? '#E2E8F0' : colors.border}`
                        }}
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCellClick(worker.id, day); }}}
                        role="gridcell"
                        aria-label={`${worker.fullName} - يوم ${day} - ${STATUS_LABELS[val]}`}
                      >
                        <div 
                          className="w-full h-full flex items-center justify-center text-xs font-bold tabular-nums transition-colors cursor-pointer select-none"
                          style={{ color: isEmpty ? '#94A3B8' : colors.text }}
                        >
                          {isEmpty ? '—' : val === 0 ? '0' : val === 0.5 ? '0.5' : String(val)}
                        </div>
                        {log?.note && (
                          <span className="absolute bottom-0 left-0 right-0 h-1 bg-amber-400 rounded-t" title={log.note} />
                        )}
                      </td>
                    );
                  })}
                  
                  {/* Totals (Left Sticky) */}
                  <td className="sticky left-0 z-10 w-24 min-w-24 px-2 py-2 text-center font-bold text-slate-900 bg-white border-r border-slate-200 tabular-nums">
                    {summary.totalJournees.toFixed(1)}
                  </td>
                  <td className="sticky left-24 z-10 w-24 min-w-24 px-2 py-2 text-center font-bold text-amber-700 bg-white border-r border-slate-200 tabular-nums">
                    {summary.totalVersements.toLocaleString()}
                  </td>
                  <td className="sticky left-48 z-10 w-28 min-w-28 px-2 py-2 text-center font-bold text-slate-900 bg-white border-r border-slate-200 tabular-nums" style={{ fontSize: '14px' }}>
                    {summary.netToPay.toLocaleString()}
                  </td>
                </tr>
              );
            })}
            
            {/* Totals Row */}
            <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold">
              <td className="sticky right-0 z-10 px-3 py-2 bg-slate-50 border-l border-slate-200 text-right text-sm">الإجمالي</td>
              {Array.from({length: daysInMonth}, (_, i) => (
                <td key={i} className="w-[40px] min-w-[40px] max-w-[40px] px-1 py-2 text-center text-xs text-slate-500 border-t border-slate-200">
                  {activeWorkers.reduce((acc: number, w: Worker) => {
                    const l = getLog(w.id, i + 1);
                    return acc + (l?.statusValue ?? 0);
                  }, 0).toFixed(1)}
                </td>
              ))}
              <td className="sticky left-0 z-10 w-24 min-w-24 px-2 py-2 text-center bg-slate-50 border-r border-slate-200 tabular-nums">
                {activeWorkers.reduce((acc: number, w: Worker) => acc + calculateWorkerMonthlySummary(w, monthYear, logs, versements, transactions).totalJournees, 0).toFixed(1)}
              </td>
              <td className="sticky left-24 z-10 w-24 min-w-24 px-2 py-2 text-center bg-slate-50 border-r border-slate-200 tabular-nums">
                {activeWorkers.reduce((acc: number, w: Worker) => acc + calculateWorkerMonthlySummary(w, monthYear, logs, versements, transactions).totalVersements, 0).toLocaleString()}
              </td>
              <td className="sticky left-48 z-10 w-28 min-w-28 px-2 py-2 text-center bg-slate-50 border-r border-slate-200 tabular-nums">
                {activeWorkers.reduce((acc: number, w: Worker) => acc + calculateWorkerMonthlySummary(w, monthYear, logs, versements, transactions).netToPay, 0).toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Note Editor Modal */}
      {editingCell && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 no-print" onClick={() => setEditingCell(null)}>
          <div className="bg-white rounded-xl p-4 w-full max-w-sm mx-4" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold mb-3">ملاحظة للخلية</h3>
            <textarea 
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg text-sm mb-3 min-h-[80px]"
              placeholder="ملاحظة اختيارية (مثال: وردية 16 ساعة)..."
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingCell(null)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">إلغاء</button>
              <button onClick={() => saveNote(editingCell.workerId, editingCell.date)} className="px-4 py-2 bg-slate-900 text-white text-sm rounded-lg hover:bg-slate-800">حفظ</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Versement Modal */}
      {showAddVersement && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 no-print" onClick={() => setShowAddVersement(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">إضافة تسبيق لـ {showAddVersement.worker.fullName}</h3>
              <button onClick={() => setShowAddVersement(null)} className="p-1 text-slate-400 hover:text-slate-600"><MessageSquare className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddVersement} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (د.ج)</label>
                <input 
                  type="number" step="100"
                  value={versementForm.amount}
                  onChange={e => setVersementForm({...versementForm, amount: e.target.value})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">التاريخ</label>
                <input 
                  type="date"
                  value={versementForm.date}
                  onChange={e => setVersementForm({...versementForm, date: e.target.value})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">ملاحظة</label>
                <input 
                  value={versementForm.note}
                  onChange={e => setVersementForm({...versementForm, note: e.target.value})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={versementForm.syncToCaisse}
                  onChange={e => setVersementForm({...versementForm, syncToCaisse: e.target.checked})}
                  className="w-4 h-4 text-slate-600 border-slate-300 rounded focus:ring-slate-500"
                />
                <span className="text-sm text-slate-700">خصم تلقائي من الصندوق (Caisse)</span>
              </label>
              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setShowAddVersement(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">إلغاء</button>
                <button type="submit" className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700">إضافة التسبيق</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
