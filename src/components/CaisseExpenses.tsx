import React, { useState, useMemo } from 'react';
import { Plus, Filter, ChevronDown, Trash2, Edit } from 'lucide-react';
import { useStore } from '../store/useStore';
import { calculateCaisseSummary } from '../utils/calculations';
import type { CaisseTransaction, CaisseType, CaisseCategory } from '../types';

const CATEGORY_LABELS: Record<CaisseCategory, string> = {
  owner_fund: 'تمويل المالك',
  versement: 'التسبيقات',
  salary_payout: 'دفع الرواتب',
  transport: 'النقل',
  food: 'الطعام',
  maintenance: 'الصيانة',
  other: 'أخرى'
};

const CATEGORY_OPTIONS: { value: CaisseCategory; label: string }[] = [
  { value: 'owner_fund', label: 'تمويل المالك' },
  { value: 'versement', label: 'التسبيقات' },
  { value: 'salary_payout', label: 'دفع الرواتب' },
  { value: 'transport', label: 'النقل' },
  { value: 'food', label: 'الطعام' },
  { value: 'maintenance', label: 'الصيانة' },
  { value: 'other', label: 'أخرى' }
];

const CATEGORY_COLORS: Record<CaisseCategory, string> = {
  owner_fund: '#15803D',
  versement: '#BE123C',
  salary_payout: '#7C3AED',
  transport: '#0891B2',
  food: '#CA8A04',
  maintenance: '#64748B',
  other: '#94A3B8'
};

export function CaisseExpenses({ monthYear }: { monthYear: string }) {
  const { transactions, addTransaction } = useStore();
  const [filterType, setFilterType] = useState<CaisseType | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<CaisseCategory | 'all'>('all');
  const [showAddEntrée, setShowAddEntrée] = useState(false);
  const [showAddSortie, setShowAddSortie] = useState(false);
  const [formData, setFormData] = useState({ amount: '', date: '', description: '', category: 'owner_fund' as CaisseCategory });

  const filteredTransactions = useMemo(() => 
    transactions
      .filter((t: CaisseTransaction) => filterType === 'all' || t.type === filterType)
      .filter((t: CaisseTransaction) => filterCategory === 'all' || t.category === filterCategory)
      .sort((a: CaisseTransaction, b: CaisseTransaction) => b.date.localeCompare(a.date)),
    [transactions, filterType, filterCategory]
  );

  const summary = useMemo(() => calculateCaisseSummary(transactions), [transactions]);

  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const handleAddTransaction = (type: CaisseType, e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || !formData.description) return;
    const t: CaisseTransaction = {
      id: crypto.randomUUID(),
      type,
      category: formData.category,
      amount: parseFloat(formData.amount),
      date: formData.date,
      description: formData.description
    };
    addTransaction(t);
    setFormData({ amount: '', date: dateStr, description: '', category: type === 'entree' ? 'owner_fund' : 'transport' });
    setShowAddEntrée(false);
    setShowAddSortie(false);
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 bg-emerald-50 border-emerald-200">
          <p className="text-sm font-medium text-emerald-700">المداخيل (Entrées)</p>
          <p className="text-2xl font-bold text-emerald-800 tabular-nums mt-1">{summary.totalEntrees.toLocaleString()} د.ج</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 bg-rose-50 border-rose-200">
          <p className="text-sm font-medium text-rose-700">المصاريف (Sorties)</p>
          <p className="text-2xl font-bold text-rose-800 tabular-nums mt-1">{summary.totalSorties.toLocaleString()} د.ج</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4" style={{ backgroundColor: summary.remainingBalance >= 0 ? '#ECFDF5' : '#FFF1F2', borderColor: summary.remainingBalance >= 0 ? '#A7F3D0' : '#FDAAA7' }}>
          <p className="text-sm font-medium" style={{ color: summary.remainingBalance >= 0 ? '#065F46' : '#9F1239' }}>الرصيد المتبقي (Solde Caisse)</p>
          <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: summary.remainingBalance >= 0 ? '#065F46' : '#9F1239' }}>
            {summary.remainingBalance.toLocaleString()} د.ج
          </p>
        </div>
      </div>

      {/* Quick Add Buttons */}
      <div className="flex gap-3 no-print">
        <button 
          onClick={() => { setFormData({ amount: '', date: dateStr, description: '', category: 'owner_fund' }); setShowAddEntrée(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
        >
          <Plus className="w-4 h-4" />
          دفعة من صاحب المشروع (Entrée)
        </button>
        <button 
          onClick={() => { setFormData({ amount: '', date: dateStr, description: '', category: 'transport' }); setShowAddSortie(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition"
        >
          <Plus className="w-4 h-4" />
          مصروف جديد (Sortie)
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">النوع:</span>
          <select 
            value={filterType} 
            onChange={e => setFilterType(e.target.value as CaisseType | 'all')}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
          >
            <option value="all">الكل</option>
            <option value="entree">مداخيل (Entrées)</option>
            <option value="sortie">مصاريف (Sorties)</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">الفئة:</span>
          <select 
            value={filterCategory} 
            onChange={e => setFilterCategory(e.target.value as CaisseCategory | 'all')}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
          >
            <option value="all">الكل</option>
            {CATEGORY_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-max">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">التاريخ</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">النوع</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الفئة</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الوصف</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600 tabular-nums">المبلغ</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">لا توجد حركات مطابقة للفلترة</td>
                </tr>
              ) : (
                filteredTransactions.map((t: CaisseTransaction) => (
                  <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm tabular-nums">{t.date}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        t.type === 'entree' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {t.type === 'entree' ? 'مدخل' : 'مخرج'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs" style={{ backgroundColor: `${CATEGORY_COLORS[t.category]}20`, color: CATEGORY_COLORS[t.category] }}>
                        <span className="w-2 h-2 rounded" style={{ backgroundColor: CATEGORY_COLORS[t.category] }} />
                        {CATEGORY_LABELS[t.category]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">{t.description}</td>
                    <td className="px-4 py-3 text-center font-medium tabular-nums" style={{ color: t.type === 'entree' ? '#15803D' : '#BE123C' }}>
                      {t.type === 'entree' ? '+' : '-'}{t.amount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {t.linkedVersementId && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-amber-50 text-amber-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          مرتبط بـ Versement
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Entrée Modal */}
      {showAddEntrée && (
        <Modal onClose={() => setShowAddEntrée(false)} title="إضافة مدخل جديد (Entrée)">
          <form onSubmit={e => handleAddTransaction('entree', e)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (د.ج)</label>
              <input 
                type="number" step="100"
                value={formData.amount}
                onChange={e => setFormData({...formData, amount: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">التاريخ</label>
              <input 
                type="date"
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الوصف</label>
              <input 
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الفئة</label>
              <select 
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value as CaisseCategory})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="owner_fund">تمويل المالك</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setShowAddEntrée(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">إضافة</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Sortie Modal */}
      {showAddSortie && (
        <Modal onClose={() => setShowAddSortie(false)} title="إضافة مخرج جديد (Sortie)">
          <form onSubmit={e => handleAddTransaction('sortie', e)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">المبلغ (د.ج)</label>
              <input 
                type="number" step="100"
                value={formData.amount}
                onChange={e => setFormData({...formData, amount: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">التاريخ</label>
              <input 
                type="date"
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الوصف</label>
              <input 
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">الفئة</label>
              <select 
                value={formData.category}
                onChange={e => setFormData({...formData, category: e.target.value as CaisseCategory})}
                className="w-full p-2 border border-slate-200 rounded-lg text-sm"
              >
                <option value="transport">النقل</option>
                <option value="food">الطعام</option>
                <option value="maintenance">الصيانة</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setShowAddSortie(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700">إضافة</button>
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
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
