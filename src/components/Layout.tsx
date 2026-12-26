import React from 'react';
import { Calendar, Plus, Minus, FileText, Lock, Unlock, Download, Upload, Printer, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import type { MonthlyClosure } from '../types';

export type View = 'pointage' | 'dashboard' | 'workers' | 'caisse' | 'reports';

export function TopBar({ monthYear, onMonthChange }: { monthYear: string; onMonthChange: (m: string) => void }) {
  const { closures } = useStore();

  const isLocked = closures.some((c: MonthlyClosure) => c.monthYear === monthYear && c.isLocked);

  const handleExport = () => {
    const state = useStore.getState();
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${monthYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        useStore.getState().setData(data);
      } catch (err) {
        alert('ملف غير صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearData = () => {
    if (!confirm('هل تريد مسح جميع البيانات؟ لا يمكن التراجع.')) return;
    useStore.getState().setData({
      workers: [], logs: [], versements: [], transactions: [], closures: []
    });
  };

  const prevMonth = () => {
    const [y, m] = monthYear.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const nextMonth = () => {
    const [y, m] = monthYear.split('-').map(Number);
    const d = new Date(y, m, 1);
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 px-4 py-3 no-print">
      <div className="max-w-full mx-auto flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        {/* Month Selector */}
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg transition" aria-label="الشهر السابق"><ChevronRight className="w-5 h-5" /></button>
          <select 
            value={monthYear} 
            onChange={(e) => onMonthChange(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium tabular-nums"
          >
            {Array.from({length: 24}, (_, i) => {
              const d = new Date();
              d.setMonth(d.getMonth() - i);
              const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
              return <option key={val} value={val}>{val}</option>;
            })}
          </select>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg transition" aria-label="الشهر التالي"><ChevronLeft className="w-5 h-5" /></button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Lock Month Toggle */}
          <button 
            onClick={() => useStore.getState().toggleMonthLock(monthYear)}
            className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition ${isLocked 
              ? 'bg-red-50 text-red-700 border border-red-200' 
              : 'bg-green-50 text-green-700 border border-green-200'}`}
          >
            {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            {isLocked ? 'مغلق' : 'إغلاق الشهر'}
          </button>

          {/* Export/Import */}
          <button onClick={handleExport} className="flex items-center gap-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-200 transition">
            <Download className="w-4 h-4" />
            نسخ احتياطي
          </button>
          <label htmlFor="import-file" className="flex items-center gap-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-200 transition cursor-pointer">
            <Upload className="w-4 h-4" />
            استيراد
          </label>
          <input type="file" accept=".json" onChange={handleImport} className="hidden" id="import-file" />

          {/* Print */}
          <button onClick={() => window.print()} className="flex items-center gap-1 px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">
            <Printer className="w-4 h-4" />
            طباعة
          </button>

          {/* Clear Data */}
          <button onClick={handleClearData} className="flex items-center gap-1 px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition">
            <Trash2 className="w-4 h-4" />
            مسح البيانات
          </button>

          {/* Sync Status */}
          <span className="flex items-center gap-1 px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-600">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            حفظ محلي
          </span>
        </div>
      </div>
    </header>
  );
}

export function Navigation({ activeView, onChange }: { activeView: View; onChange: (v: View) => void }) {
  const navItems: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: 'pointage', label: 'الحضور (Pointage)', icon: <Calendar className="w-5 h-5" /> },
    { id: 'dashboard', label: 'لوحة التحكم', icon: <FileText className="w-5 h-5" /> },
    { id: 'workers', label: 'العمال والرواتب', icon: <Plus className="w-5 h-5" /> },
    { id: 'caisse', label: 'الصندوق والمصاريف', icon: <Minus className="w-5 h-5" /> },
    { id: 'reports', label: 'الطباعة والتقارير', icon: <Printer className="w-5 h-5" /> },
  ];

  return (
    <nav className="bg-white border-b border-slate-200 no-print" role="tablist">
      <div className="max-w-full mx-auto overflow-x-auto">
        <div className="flex min-w-max">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              role="tab"
              aria-selected={activeView === item.id}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                activeView === item.id 
                  ? 'border-slate-900 text-slate-900' 
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
