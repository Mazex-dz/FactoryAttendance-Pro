import React, { useState, useEffect } from 'react';
import { TopBar, Navigation, type View } from './components/Layout';
import { PointageGrid } from './components/PointageGrid';
import { Dashboard } from './components/Dashboard';
import { WorkersPayroll } from './components/WorkersPayroll';
import { CaisseExpenses } from './components/CaisseExpenses';
import { Reports } from './components/Reports';
import { useStore } from './store/useStore';
import type { MonthlyClosure } from './types';

export default function App() {
  const { closures, setData } = useStore();
  const [activeView, setActiveView] = useState<View>('pointage');
  const [monthYear, setMonthYear] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Ensure the store exists but NEVER seed fake data - app starts empty (مصفرة)
  useEffect(() => {
    const s = useStore.getState();
    if (!s.workers || !s.logs || !s.versements || !s.transactions || !s.closures) {
      setData({
        workers: s.workers || [],
        logs: s.logs || [],
        versements: s.versements || [],
        transactions: s.transactions || [],
        closures: s.closures || [],
      });
    }
  }, [setData]);

  const isLocked = closures.some((c: MonthlyClosure) => c.monthYear === monthYear && c.isLocked);

  const renderView = () => {
    switch (activeView) {
      case 'pointage':
        return <PointageGrid monthYear={monthYear} isLocked={isLocked} />;
      case 'dashboard':
        return <Dashboard monthYear={monthYear} />;
      case 'workers':
        return <WorkersPayroll monthYear={monthYear} />;
      case 'caisse':
        return <CaisseExpenses monthYear={monthYear} />;
      case 'reports':
        return <Reports monthYear={monthYear} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans">
      <TopBar monthYear={monthYear} onMonthChange={setMonthYear} />
      <Navigation activeView={activeView} onChange={setActiveView} />
      
      <main className="max-w-full mx-auto px-4 py-6" dir="rtl">
        <div id="app-content">
          {renderView()}
        </div>
      </main>
    </div>
  );
}
