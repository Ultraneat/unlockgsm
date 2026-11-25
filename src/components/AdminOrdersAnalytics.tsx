import React, { useMemo } from 'react';
import { 
  ClipboardList, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  TrendingUp, 
  Zap, 
  Cpu, 
  Smartphone, 
  ShieldCheck, 
  Coins, 
  BarChart3, 
  PieChart as PieChartIcon,
  Activity,
  Layers
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  CartesianGrid,
  Legend
} from 'recharts';
import { Order } from '../types';

interface AdminOrdersAnalyticsProps {
  orders: Order[];
  currency: 'XOF' | 'USD';
}

export const AdminOrdersAnalytics: React.FC<AdminOrdersAnalyticsProps> = ({
  orders,
  currency,
}) => {
  // Statistics Calculations
  const stats = useMemo(() => {
    const totalCount = orders.length;
    const completedOrders = orders.filter(o => o.status === 'COMPLETED');
    const processingOrders = orders.filter(o => o.status === 'PROCESSING');
    const rejectedOrders = orders.filter(o => o.status === 'REJECTED');

    const totalRevenueXOF = orders.reduce((sum, o) => sum + (o.status !== 'REJECTED' ? o.price_xof : 0), 0);
    const totalRevenueUSD = Math.round((totalRevenueXOF / 615) * 100) / 100;

    const successRate = totalCount > 0 
      ? Math.round((completedOrders.length / (totalCount - processingOrders.length || 1)) * 1000) / 10 
      : 0;

    const automatedCount = orders.filter(o => (o as any).automated || o.result_data?.code || o.result_data?.license_key).length;
    const automationRate = totalCount > 0 ? Math.round((automatedCount / totalCount) * 100) : 0;

    return {
      totalCount,
      completedCount: completedOrders.length,
      processingCount: processingOrders.length,
      rejectedCount: rejectedOrders.length,
      totalRevenueXOF,
      totalRevenueUSD,
      successRate: Math.min(successRate, 100),
      automationRate
    };
  }, [orders]);

  // Timeline progression of orders
  const ordersTimelineData = useMemo(() => {
    const daysMap = new Map<string, { date: string; Succes: number; EnCours: number; Rejets: number; Total: number }>();

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
      daysMap.set(dateStr, { date: dateStr, Succes: 0, EnCours: 0, Rejets: 0, Total: 0 });
    }

    const sorted = [...orders].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    sorted.forEach(o => {
      const dateStr = new Date(o.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
      const existing = daysMap.get(dateStr) || { date: dateStr, Succes: 0, EnCours: 0, Rejets: 0, Total: 0 };
      
      if (o.status === 'COMPLETED') existing.Succes += 1;
      else if (o.status === 'PROCESSING') existing.EnCours += 1;
      else if (o.status === 'REJECTED') existing.Rejets += 1;

      existing.Total += 1;
      daysMap.set(dateStr, existing);
    });

    return Array.from(daysMap.values());
  }, [orders]);

  // Category Breakdown Data
  const categoryData = useMemo(() => {
    const catCounts: Record<string, { count: number; volume: number; color: string; label: string }> = {
      'CARRIER_UNLOCK': { count: 0, volume: 0, color: '#f59e0b', label: 'Déblocage Réseau NCK' },
      'FRP_RESET': { count: 0, volume: 0, color: '#38bdf8', label: 'FRP Reset Google/Mi' },
      'LICENSES': { count: 0, volume: 0, color: '#10b981', label: 'Licences & Outils Atelier' },
      'IMEI_CHECK': { count: 0, volume: 0, color: '#8b5cf6', label: 'Audits IMEI & GSX' },
      'HARDWARE_SCHEMATICS': { count: 0, volume: 0, color: '#ec4899', label: 'Schémas & Hardware' },
    };

    orders.forEach(o => {
      const name = (o.service_name || '').toLowerCase();
      let cat = 'CARRIER_UNLOCK';

      if (name.includes('frp') || name.includes('google') || name.includes('mi account')) cat = 'FRP_RESET';
      else if (name.includes('licence') || name.includes('unlocktool') || name.includes('chimera') || name.includes('dft') || name.includes('pandora')) cat = 'LICENSES';
      else if (name.includes('imei') || name.includes('check') || name.includes('gsx')) cat = 'IMEI_CHECK';
      else if (name.includes('schéma') || name.includes('hardware') || name.includes('edl')) cat = 'HARDWARE_SCHEMATICS';

      if (catCounts[cat]) {
        catCounts[cat].count += 1;
        catCounts[cat].volume += o.price_xof;
      }
    });

    return Object.entries(catCounts).map(([_, val]) => ({
      name: val.label,
      value: val.count,
      volume: val.volume,
      color: val.color
    })).filter(c => c.value > 0);
  }, [orders]);

  // Brand Popularity
  const brandPopularity = useMemo(() => {
    const brands: Record<string, number> = {
      'Samsung': 0,
      'Apple (iPhone)': 0,
      'Xiaomi / Redmi': 0,
      'Tecno & Infinix': 0,
      'UnlockTool / Chimera': 0,
    };

    orders.forEach(o => {
      const name = (o.service_name || '').toLowerCase();
      if (name.includes('samsung')) brands['Samsung'] += 1;
      else if (name.includes('iphone') || name.includes('apple') || name.includes('icloud')) brands['Apple (iPhone)'] += 1;
      else if (name.includes('xiaomi') || name.includes('redmi') || name.includes('mi')) brands['Xiaomi / Redmi'] += 1;
      else if (name.includes('tecno') || name.includes('infinix') || name.includes('itel')) brands['Tecno & Infinix'] += 1;
      else brands['UnlockTool / Chimera'] += 1;
    });

    return Object.entries(brands).map(([brand, count]) => ({
      brand,
      count
    })).filter(b => b.count > 0).sort((a, b) => b.count - a.count);
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Top Operational KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Orders */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total des Commandes</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.totalCount} <span className="text-sm font-semibold text-amber-400">Ordres</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span className="text-emerald-400 font-bold">{stats.completedCount} Livrées</span>
              <span className="text-sky-400 font-bold">{stats.processingCount} En Cours</span>
            </div>
          </div>
        </div>

        {/* Total Order Volume (CA) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chiffre d'Affaires Brut</span>
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.totalRevenueXOF.toLocaleString('fr-FR')} <span className="text-sm font-semibold text-emerald-400">XOF</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>≈ ${(stats.totalRevenueUSD).toLocaleString('en-US')} USD</span>
              <span className="text-emerald-400 font-bold">Marge ~32%</span>
            </div>
          </div>
        </div>

        {/* Success Rate */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Taux de Succès & Déblocage</span>
            <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.successRate}% <span className="text-sm font-semibold text-sky-400">Qualité</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>Garantie Re-crédit 60s</span>
              <span className="text-sky-400 font-bold">API FOTA Direct</span>
            </div>
          </div>
        </div>

        {/* Automation Rate */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Automatisation Passerelles</span>
            <div className="p-2.5 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.automationRate}% <span className="text-sm font-semibold text-purple-400">Zéro Intervention</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>Temps Moyen : ~45s</span>
              <span className="text-purple-400 font-bold">Passerelles Grossistes</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Graphical Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Evolution Chart (2 cols on large) */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">Progression Quotidienne des Commandes</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">7 Derniers Jours</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ordersTimelineData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="succesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="enCoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '16px',
                    fontSize: '12px',
                    color: '#f8fafc'
                  }}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Area type="monotone" dataKey="Succes" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#succesGrad)" name="Livrées (Succès)" />
                <Area type="monotone" dataKey="EnCours" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#enCoursGrad)" name="En Traitement" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Categories Distribution Donut */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">Mix Catégories de Services</h3>
            </div>
          </div>

          {categoryData.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center p-4 text-slate-500">
              <PieChartIcon className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-400">Aucune commande enregistrée</p>
              <p className="text-[11px] text-slate-500">Le mix par catégorie s'affichera dès les premières commandes clients.</p>
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '16px',
                        fontSize: '12px',
                      }}
                      formatter={(val: any) => [`${val} Commandes`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Mini Legend List */}
              <div className="space-y-1.5 overflow-y-auto max-h-28 custom-scrollbar pt-1">
                {categoryData.map((cat, idx) => (
                  <div key={idx} className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="text-slate-300 truncate">{cat.name}</span>
                    </div>
                    <span className="font-bold text-slate-100 ml-2">{cat.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
