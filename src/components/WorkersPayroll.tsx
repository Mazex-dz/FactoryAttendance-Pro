import React, { useState, useMemo } from 'react';
import { Plus, Edit, Archive, UserPlus, X, Check, Loader2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { calculateWorkerMonthlySummary } from '../utils/calculations';
import type { Worker, Versement, CaisseTransaction } from '../types';

export function WorkersPayroll({ monthYear }: { monthYear: string }) {
  const { workers, versements, transactions, addWorker, addVersement, addTransaction } = useStore();
  const [showAddWorker, setShowAddWorker] = useState(false);
  const [showAddVersement, setShowAddVersement] = useState<{ worker: Worker } | null>(null);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [formData, setFormData] = useState({ fullName: '', role: '', rates: { base: '', '0.5': '', '1': '', '2': '' } });
  const [versementForm, setVersementForm] = useState({ amount: '', date: '', note: '', syncToCaisse: true });

  const activeWorkers = useMemo(() => workers.filter((w: Worker) => w.isActive), [workers]);
  const archivedWorkers = useMemo(() => workers.filter((w: Worker) => !w.isActive), [workers]);

  const summaries = useMemo(() => 
    activeWorkers.map((w: Worker) => calculateWorkerMonthlySummary(w, monthYear, useStore.getState().logs, versements, transactions)),
    [activeWorkers, monthYear, versements, transactions]
  );

  const handleAddWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.role || !formData.rates.base) return;
    addWorker({
      id: crypto.randomUUID(),
      fullName: formData.fullName,
      role: formData.role,
      rates: {
        base: parseInt(formData.rates.base),
        '0.5': formData.rates['0.5'] ? parseInt(formData.rates['0.5']) : undefined,
        '1': formData.rates['1'] ? parseInt(formData.rates['1']) : undefined,
        '2': formData.rates['2'] ? parseInt(formData.rates['2']) : undefined,
      },
      isActive: true,
      createdAt: new Date().toISOString()
    });
    setFormData({ fullName: '', role: '', rates: { base: '', '0.5': '', '1': '', '2': '' } });
    setShowAddWorker(false);
  };

  const handleEditWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorker) return;
    const newWorkers = workers.map((w: Worker) => w.id === editingWorker.id ? { 
      ...w, 
      fullName: formData.fullName,
      role: formData.role,
      rates: {
        base: parseInt(formData.rates.base),
        '0.5': formData.rates['0.5'] ? parseInt(formData.rates['0.5']) : undefined,
        '1': formData.rates['1'] ? parseInt(formData.rates['1']) : undefined,
        '2': formData.rates['2'] ? parseInt(formData.rates['2']) : undefined,
      }
    } : w);
    useStore.getState().setData({ workers: newWorkers });
    setEditingWorker(null);
    setFormData({ fullName: '', role: '', rates: { base: '', '0.5': '', '1': '', '2': '' } });
  };

  const handleArchiveWorker = (id: string) => {
    const newWorkers = workers.map((w: Worker) => w.id === id ? { ...w, isActive: false } : w);
    useStore.getState().setData({ workers: newWorkers });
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

  const handlePayNet = (workerId: string, netAmount: number) => {
    if (netAmount <= 0) return;
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const t: CaisseTransaction = {
      id: crypto.randomUUID(),
      type: 'sortie',
      category: 'salary_payout',
      amount: netAmount,
      date: dateStr,
      description: `تسوية راتب العامل: ${workerId}`
    };
    addTransaction(t);
  };

  return (
    <div className="space-y-6">
      {/* Add Worker Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">العمال والرواتب</h2>
        <button 
          onClick={() => { setFormData({ fullName: '', role: '', rates: { base: '', '0.5': '', '1': '', '2': '' } }); setEditingWorker(null); setShowAddWorker(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
        >
          <Plus className="w-4 h-4" />
          إضافة عامل
        </button>
      </div>

      {/* Workers Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-max">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">العامل</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">تعريفة يوم (1)</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">نصف يوم (0.5)</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">يوم مضاعف (2)</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">إجمالي ج.</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">الراتب الإجمالي</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">التسبيقات</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">الصافي للدفع</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">الحالة</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.worker.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{s.worker.fullName}</div>
                    <div className="text-xs text-slate-500">{s.worker.role}</div>
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums">{s.worker.rates['1'] ?? s.worker.rates.base}</td>
                  <td className="px-4 py-3 text-center tabular-nums">{s.worker.rates['0.5'] ?? Math.round(s.worker.rates.base * 0.5)}</td>
                  <td className="px-4 py-3 text-center tabular-nums">{s.worker.rates['2'] ?? s.worker.rates.base * 2}</td>
                  <td className="px-4 py-3 text-center font-medium tabular-nums">{s.totalJournees.toFixed(1)}</td>
                  <td className="px-4 py-3 text-center tabular-nums">{s.grossSalary.toLocaleString()}</td>
                  <td className="px-4 py-3 text-center text-amber-700 font-medium tabular-nums">{s.totalVersements.toLocaleString()}</td>
                  <td className="px-4 py-3 text-center font-bold text-slate-900 tabular-nums">{s.netToPay.toLocaleString()}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                      s.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                      s.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      {s.status === 'paid' ? 'مدفوع' : s.status === 'partial' ? 'جزئي' : 'مستحق'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button 
                        onClick={() => handleOpenVersement(s.worker)}
                        className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                        title="إضافة تسبيق"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handlePayNet(s.worker.id, s.netToPay)}
                        disabled={s.netToPay <= 0 || s.status === 'paid'}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition disabled:opacity-50"
                        title="تسوية الراتب"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => { setFormData({ fullName: s.worker.fullName, role: s.worker.role, rates: { base: String(s.worker.rates.base), '0.5': s.worker.rates['0.5'] ? String(s.worker.rates['0.5']) : '', '1': s.worker.rates['1'] ? String(s.worker.rates['1']) : '', '2': s.worker.rates['2'] ? String(s.worker.rates['2']) : '' } }); setEditingWorker(s.worker); }}
                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                        title="تعديل"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleArchiveWorker(s.worker.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="أرشفة"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200 font-bold">
              <tr>
                <td className="px-4 py-3 text-right">الإجمالي</td>
                <td className="px-4 py-3 text-center">—</td>
                <td className="px-4 py-3 text-center">—</td>
                <td className="px-4 py-3 text-center">—</td>
                <td className="px-4 py-3 text-center tabular-nums">{summaries.reduce((a: number, s) => a + s.totalJournees, 0).toFixed(1)}</td>
                <td className="px-4 py-3 text-center tabular-nums">{summaries.reduce((a: number, s) => a + s.grossSalary, 0).toLocaleString()}</td>
                <td className="px-4 py-3 text-center text-amber-700 tabular-nums">{summaries.reduce((a: number, s) => a + s.totalVersements, 0).toLocaleString()}</td>
                <td className="px-4 py-3 text-center tabular-nums">{summaries.reduce((a: number, s) => a + s.netToPay, 0).toLocaleString()}</td>
                <td colSpan={2} className="px-4 py-3 text-center">—</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Archived Workers */}
        {archivedWorkers.length > 0 && (
          <details className="p-4 border-t border-slate-200">
            <summary className="font-medium text-slate-600 cursor-pointer flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              عمال مؤرشفون ({archivedWorkers.length})
            </summary>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {archivedWorkers.map((w: Worker) => (
                <div key={w.id} className="p-2 bg-slate-50 rounded-lg text-sm text-slate-600">{w.fullName} ({w.role})</div>
              ))}
            </div>
          </details>
        )}
      </div>

      {/* Add Worker Modal */}
      {showAddWorker && (
        <Modal onClose={() => setShowAddWorker(false)} title="إضافة عامل جديد">
          <form onSubmit={handleAddWorker} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الاسم الكامل</label>
              <input 
                value={formData.fullName}
                onChange={e => setFormData({...formData, fullName: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الدور</label>
              <input 
                value={formData.role}
                onChange={e => setFormData({...formData, role: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">التعريفة الأساسية (يومية) (د.ج)</label>
              <input 
                type="number"
                value={formData.rates.base}
                onChange={e => setFormData({...formData, rates: {...formData.rates, base: e.target.value}})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">نصف يوم (0.5) - اختياري</label>
                <input 
                  type="number"
                  value={formData.rates['0.5']}
                  onChange={e => setFormData({...formData, rates: {...formData.rates, '0.5': e.target.value}})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                  placeholder="تلقائي: الأساسية × 0.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">يوم عمل (1) - اختياري</label>
                <input 
                  type="number"
                  value={formData.rates['1']}
                  onChange={e => setFormData({...formData, rates: {...formData.rates, '1': e.target.value}})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                  placeholder="تلقائي: الأساسية × 1"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">يوم مضاعف (2) - اختياري</label>
              <input 
                type="number"
                value={formData.rates['2']}
                onChange={e => setFormData({...formData, rates: {...formData.rates, '2': e.target.value}})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                placeholder="تلقائي: الأساسية × 2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setShowAddWorker(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">حفظ</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Worker Modal */}
      {editingWorker && (
        <Modal onClose={() => setEditingWorker(null)} title="تعديل العامل">
          <form onSubmit={handleEditWorker} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الاسم الكامل</label>
              <input 
                defaultValue={editingWorker.fullName}
                onChange={e => setFormData({...formData, fullName: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الدور</label>
              <input 
                defaultValue={editingWorker.role}
                onChange={e => setFormData({...formData, role: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">التعريفة الأساسية (يومية) (د.ج)</label>
              <input 
                type="number"
                defaultValue={editingWorker.rates.base}
                onChange={e => setFormData({...formData, rates: {...formData.rates, base: e.target.value}})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">نصف يوم (0.5) - اختياري</label>
                <input 
                  type="number"
                  defaultValue={editingWorker.rates['0.5']}
                  onChange={e => setFormData({...formData, rates: {...formData.rates, '0.5': e.target.value}})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                  placeholder="تلقائي: الأساسية × 0.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">يوم عمل (1) - اختياري</label>
                <input 
                  type="number"
                  defaultValue={editingWorker.rates['1']}
                  onChange={e => setFormData({...formData, rates: {...formData.rates, '1': e.target.value}})}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                  placeholder="تلقائي: الأساسية × 1"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">يوم مضاعف (2) - اختياري</label>
              <input 
                type="number"
                defaultValue={editingWorker.rates['2']}
                onChange={e => setFormData({...formData, rates: {...formData.rates, '2': e.target.value}})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                placeholder="تلقائي: الأساسية × 2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setEditingWorker(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">حفظ التغييرات</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Versement Modal */}
      {showAddVersement && (
        <Modal onClose={() => setShowAddVersement(null)} title={`إضافة تسبيق لـ ${showAddVersement.worker.fullName}`}>
          <form onSubmit={handleAddVersement} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (د.ج)</label>
              <input 
                type="number" step="100"
                value={versementForm.amount}
                onChange={e => setVersementForm({...versementForm, amount: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                required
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
        </Modal>
      )}
    </div>
  );
}

function Modal({ onClose, title, children }: { onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 no-print" onClick={onClose}>
      <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">{title}</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
