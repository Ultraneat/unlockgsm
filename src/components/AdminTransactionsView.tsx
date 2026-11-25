import React, { useState, useMemo } from 'react';
import { 
  DollarSign, 
  Coins, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Search, 
  Filter, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Copy, 
  Check, 
  Printer, 
  ShieldCheck, 
  CreditCard, 
  Smartphone, 
  Layers, 
  Activity, 
  Calendar,
  X,
  FileSpreadsheet,
  Zap,
  Eye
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
import { Transaction, PaymentProvider, TransactionStatus } from '../types';

interface AdminTransactionsViewProps {
  transactions: Transaction[];
  currency: 'XOF' | 'USD';
  onRefresh?: () => void;
}

export const AdminTransactionsView: React.FC<AdminTransactionsViewProps> = ({
  transactions,
  currency,
  onRefresh,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<'ALL' | 'FEEXPAY' | 'CRYPTO' | 'WALLET' | 'SUCCESS' | 'FAILED'>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | '7DAYS' | '30DAYS'>('ALL');
  const [chartMetric, setChartMetric] = useState<'VOLUME' | 'CHANNELS' | 'ACTIVITY'>('VOLUME');
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Copy hash / ref to clipboard
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(text);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    const now = new Date().getTime();

    return transactions.filter(t => {
      // Date filter
      const txTime = new Date(t.created_at).getTime();
      if (dateFilter === 'TODAY') {
        const isToday = new Date(t.created_at).toDateString() === new Date().toDateString();
        if (!isToday) return false;
      } else if (dateFilter === '7DAYS') {
        if (now - txTime > 7 * 24 * 3600 * 1000) return false;
      } else if (dateFilter === '30DAYS') {
        if (now - txTime > 30 * 24 * 3600 * 1000) return false;
      }

      // Provider/Status Filter
      if (providerFilter === 'FEEXPAY') {
        if (t.provider !== 'FEEXPAY_MOBILE_MONEY' && t.provider !== 'FEEXPAY_CARD') return false;
      } else if (providerFilter === 'CRYPTO') {
        if (t.provider !== 'TRUSTWALLET_CRYPTO' && t.provider !== 'WEB3_CRYPTO') return false;
      } else if (providerFilter === 'WALLET') {
        if (t.provider !== 'WALLET') return false;
      } else if (providerFilter === 'SUCCESS') {
        if (t.status !== 'SUCCESSFUL') return false;
      } else if (providerFilter === 'FAILED') {
        if (t.status !== 'FAILED') return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = t.id.toLowerCase().includes(q);
        const matchRef = t.provider_reference?.toLowerCase().includes(q) || false;
        const matchTxHash = t.crypto_tx_hash?.toLowerCase().includes(q) || false;
        const matchDesc = t.description?.toLowerCase().includes(q) || false;
        const matchUser = t.user_name?.toLowerCase().includes(q) || t.user_email?.toLowerCase().includes(q) || false;
        const matchPhone = t.phone_number?.toLowerCase().includes(q) || false;
        const matchMethod = t.payment_method?.toLowerCase().includes(q) || false;

        return matchId || matchRef || matchTxHash || matchDesc || matchUser || matchPhone || matchMethod;
      }

      return true;
    });
  }, [transactions, providerFilter, dateFilter, searchQuery]);

  // KPIs Calculations
  const stats = useMemo(() => {
    const successfulTxns = transactions.filter(t => t.status === 'SUCCESSFUL');
    const deposits = successfulTxns.filter(t => t.type === 'DEPOSIT');
    
    const totalVolumeXOF = deposits.reduce((sum, t) => sum + t.amount_xof, 0);
    const totalVolumeUSD = Math.round((totalVolumeXOF / 615) * 100) / 100;

    const feexpayTxns = deposits.filter(t => t.provider === 'FEEXPAY_MOBILE_MONEY' || t.provider === 'FEEXPAY_CARD');
    const feexpayVolumeXOF = feexpayTxns.reduce((sum, t) => sum + t.amount_xof, 0);

    const cryptoTxns = deposits.filter(t => t.provider === 'TRUSTWALLET_CRYPTO' || t.provider === 'WEB3_CRYPTO');
    const cryptoVolumeXOF = cryptoTxns.reduce((sum, t) => sum + t.amount_xof, 0);
    const cryptoVolumeUSD = Math.round((cryptoVolumeXOF / 615) * 100) / 100;

    const cryptoBonusTotalXOF = cryptoTxns.reduce((sum, t) => sum + (t.crypto_bonus_xof || 0), 0);

    const successRate = transactions.length > 0 
      ? Math.round((successfulTxns.length / transactions.length) * 1000) / 10 
      : 0;

    const avgTicketXOF = deposits.length > 0 ? Math.round(totalVolumeXOF / deposits.length) : 0;

    return {
      totalVolumeXOF,
      totalVolumeUSD,
      feexpayVolumeXOF,
      cryptoVolumeXOF,
      cryptoVolumeUSD,
      cryptoBonusTotalXOF,
      successRate,
      depositsCount: deposits.length,
      totalTxnCount: transactions.length,
      avgTicketXOF
    };
  }, [transactions]);

  // Chart Data: Evolution over time (grouped by day)
  const timelineChartData = useMemo(() => {
    const daysMap = new Map<string, { date: string; Feexpay: number; Crypto: number; Portefeuille: number; Total: number }>();
    
    // Sort transactions chronological
    const sorted = [...transactions].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    // Generate last 7 days baseline
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
      daysMap.set(dateStr, { date: dateStr, Feexpay: 0, Crypto: 0, Portefeuille: 0, Total: 0 });
    }

    sorted.forEach(t => {
      if (t.status === 'SUCCESSFUL' && t.type === 'DEPOSIT') {
        const dateStr = new Date(t.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
        const existing = daysMap.get(dateStr) || { date: dateStr, Feexpay: 0, Crypto: 0, Portefeuille: 0, Total: 0 };
        
        if (t.provider === 'TRUSTWALLET_CRYPTO' || t.provider === 'WEB3_CRYPTO') {
          existing.Crypto += t.amount_xof;
        } else if (t.provider === 'FEEXPAY_MOBILE_MONEY' || t.provider === 'FEEXPAY_CARD') {
          existing.Feexpay += t.amount_xof;
        } else {
          existing.Portefeuille += t.amount_xof;
        }
        existing.Total += t.amount_xof;
        daysMap.set(dateStr, existing);
      }
    });

    return Array.from(daysMap.values());
  }, [transactions]);

  // Chart Data: Channel Breakdown (Donut)
  const channelDistributionData = useMemo(() => {
    let mtn = 0;
    let moov = 0;
    let orange = 0;
    let wave = 0;
    let card = 0;
    let cryptoBep20 = 0;
    let cryptoTrc20 = 0;
    let cryptoPolygon = 0;
    let other = 0;

    transactions.filter(t => t.status === 'SUCCESSFUL' && t.type === 'DEPOSIT').forEach(t => {
      const m = (t.payment_method || '').toUpperCase();
      const p = t.provider;

      if (p === 'TRUSTWALLET_CRYPTO' || p === 'WEB3_CRYPTO') {
        if (m.includes('TRC') || m.includes('TRON')) cryptoTrc20 += t.amount_xof;
        else if (m.includes('POLYGON') || m.includes('MATIC')) cryptoPolygon += t.amount_xof;
        else cryptoBep20 += t.amount_xof;
      } else if (m.includes('MTN')) mtn += t.amount_xof;
      else if (m.includes('MOOV')) moov += t.amount_xof;
      else if (m.includes('ORANGE')) orange += t.amount_xof;
      else if (m.includes('WAVE')) wave += t.amount_xof;
      else if (m.includes('CARD') || p === 'FEEXPAY_CARD') card += t.amount_xof;
      else other += t.amount_xof;
    });

    return [
      { name: 'USDT BEP-20 (Trust Wallet)', value: cryptoBep20, color: '#f59e0b' },
      { name: 'USDT TRC-20 (Tron)', value: cryptoTrc20, color: '#ef4444' },
      { name: 'USDT Polygon (MATIC)', value: cryptoPolygon, color: '#8b5cf6' },
      { name: 'MTN Mobile Money (Feexpay)', value: mtn, color: '#eab308' },
      { name: 'Moov Money (Feexpay)', value: moov, color: '#3b82f6' },
      { name: 'Orange Money (Feexpay)', value: orange, color: '#f97316' },
      { name: 'Wave Bénin/CI/Sénégal', value: wave, color: '#06b6d4' },
      { name: 'Cartes Visa/Mastercard', value: card, color: '#10b981' },
    ].filter(item => item.value > 0);
  }, [transactions]);

  // Export CSV Ledger
  const handleExportCSV = () => {
    const headers = ['ID Transaction', 'Date', 'Utilisateur', 'Type', 'Canal / Réseau', 'Montant XOF', 'Montant USD', 'Bonus Crypto XOF', 'TxHash / Référence Feexpay', 'Statut', 'Description'];
    const rows = filteredTransactions.map(t => [
      t.id,
      new Date(t.created_at).toLocaleString('fr-FR'),
      t.user_name || t.user_id,
      t.type,
      t.payment_method || t.provider,
      t.amount_xof,
      (t.amount_xof / 615).toFixed(2),
      t.crypto_bonus_xof || 0,
      t.crypto_tx_hash || t.provider_reference || '',
      t.status,
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `NextGenUnlockGSM_Transactions_Ledger_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Export Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100 flex items-center gap-2">
                Registre Central des Transactions & Flux Financiers
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  TEMPS RÉEL SUPABASE
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Traçabilité intégrale des dépôts Feexpay (Mobile Money & Cartes) et passerelle Crypto Trust Wallet (USDT BEP-20 / TRC-20).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all border border-slate-700 flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>Actualiser</span>
            </button>
          )}

          <button
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black transition-all shadow-md shadow-emerald-500/20 flex items-center gap-2"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>Exporter CSV Comptable</span>
          </button>
        </div>
      </div>

      {/* Modern High-Impact Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Encashment */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Volume Total Encaissé</span>
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.totalVolumeXOF.toLocaleString('fr-FR')} <span className="text-sm font-semibold text-emerald-400">XOF</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>≈ ${(stats.totalVolumeUSD).toLocaleString('en-US')} USD</span>
              <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                <ArrowUpRight className="w-3.5 h-3.5" /> 100% Vérifié
              </span>
            </div>
          </div>
        </div>

        {/* Feexpay Mobile Money & Cards Volume */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Passerelle Feexpay v2</span>
            <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Smartphone className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.feexpayVolumeXOF.toLocaleString('fr-FR')} <span className="text-sm font-semibold text-sky-400">XOF</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>Mobile Money & Cartes</span>
              <span className="text-sky-400 font-bold">MTN, Moov, Wave, Visa</span>
            </div>
          </div>
        </div>

        {/* Crypto Trust Wallet Volume */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Crypto Trust Wallet</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              {stats.cryptoVolumeXOF.toLocaleString('fr-FR')} <span className="text-sm font-semibold text-amber-400">XOF</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>≈ {stats.cryptoVolumeUSD} USDT Net</span>
              <span className="text-amber-400 font-bold">BEP-20 / TRC-20</span>
            </div>
          </div>
        </div>

        {/* Crypto Bonus Distributed */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 relative overflow-hidden shadow-lg group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Bonus Crypto Offerts</span>
            <div className="p-2.5 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-100 tracking-tight">
              +{stats.cryptoBonusTotalXOF.toLocaleString('fr-FR')} <span className="text-sm font-semibold text-purple-400">XOF</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
              <span>Taux Succès : {stats.successRate}%</span>
              <span className="text-purple-400 font-bold">Fidélisation Ateliers</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Analytics & Interactive Charts Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm sm:text-base font-bold text-slate-100">Analytiques Graphiques des Flux Financiers</h3>
          </div>

          {/* Chart View Toggles */}
          <div className="flex flex-wrap sm:flex-nowrap items-center bg-slate-950/70 p-1 rounded-xl border border-slate-800 gap-1 w-full sm:w-auto">
            <button
              onClick={() => setChartMetric('VOLUME')}
              className={`flex-1 sm:flex-none text-center px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                chartMetric === 'VOLUME'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Évolution Flux
            </button>
            <button
              onClick={() => setChartMetric('CHANNELS')}
              className={`flex-1 sm:flex-none text-center px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                chartMetric === 'CHANNELS'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Canaux & Opérateurs
            </button>
            <button
              onClick={() => setChartMetric('ACTIVITY')}
              className={`flex-1 sm:flex-none text-center px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all ${
                chartMetric === 'ACTIVITY'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Feexpay vs Crypto
            </button>
          </div>
        </div>

        {/* Charts Container */}
        <div className="h-72 w-full pt-2">
          {chartMetric === 'VOLUME' && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="cryptoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="feexpayGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={11} 
                  tickLine={false} 
                  tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} 
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '16px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                    fontSize: '12px',
                    color: '#f8fafc'
                  }}
                  formatter={(val: any) => [`${Number(val).toLocaleString('fr-FR')} XOF`, '']}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Area type="monotone" dataKey="Total" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#totalGrad)" name="Total Encaissé" />
                <Area type="monotone" dataKey="Crypto" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#cryptoGrad)" name="Crypto Trust Wallet" />
                <Area type="monotone" dataKey="Feexpay" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#feexpayGrad)" name="Feexpay Mobile Money" />
              </AreaChart>
            </ResponsiveContainer>
          )}

          {chartMetric === 'CHANNELS' && (
            channelDistributionData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                <Coins className="w-10 h-10 text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-400">Aucun dépôt enregistré pour le moment</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Le graphique en donut synthétisera automatiquement la part de chaque réseau (Feexpay MTN, Moov, Wave, Cartes, Crypto USDT) dès les premières recharges réelles.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={channelDistributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {channelDistributionData.map((entry, index) => (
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
                      formatter={(val: any) => [`${Number(val).toLocaleString('fr-FR')} XOF`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="space-y-2 pr-2 overflow-y-auto max-h-56 custom-scrollbar">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Répartition par Réseau</span>
                  {channelDistributionData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs p-1.5 rounded-xl hover:bg-slate-800/50 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-300 font-medium truncate">{item.name}</span>
                      </div>
                      <span className="font-bold text-slate-100 flex-shrink-0 ml-2">{item.value.toLocaleString('fr-FR')} XOF</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          {chartMetric === 'ACTIVITY' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={11} 
                  tickLine={false} 
                  tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} 
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '16px',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`${Number(val).toLocaleString('fr-FR')} XOF`, '']}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Bar dataKey="Feexpay" fill="#38bdf8" radius={[6, 6, 0, 0]} name="Feexpay (Mobile Money/Cartes)" />
                <Bar dataKey="Crypto" fill="#f59e0b" radius={[6, 6, 0, 0]} name="Crypto Trust Wallet (USDT)" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par TxHash, Réf Feexpay, Utilisateur, Email, Téléphone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2 bg-slate-950/80 border border-slate-800 rounded-2xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Date Filter */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 px-2 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Période :
            </span>
            {(['ALL', 'TODAY', '7DAYS', '30DAYS'] as const).map(period => (
              <button
                key={period}
                onClick={() => setDateFilter(period)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                  dateFilter === period
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {period === 'ALL' ? 'Tout' : period === 'TODAY' ? 'Aujourd\'hui' : period === '7DAYS' ? '7 Jours' : '30 Jours'}
              </button>
            ))}
          </div>
        </div>

        {/* Channel & Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
          <span className="text-xs font-bold text-slate-400 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filtrer :
          </span>

          <button
            onClick={() => setProviderFilter('ALL')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
              providerFilter === 'ALL'
                ? 'bg-slate-700 text-slate-100 border border-slate-600'
                : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            Toutes ({transactions.length})
          </button>

          <button
            onClick={() => setProviderFilter('CRYPTO')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 ${
              providerFilter === 'CRYPTO'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Crypto Trust Wallet</span>
          </button>

          <button
            onClick={() => setProviderFilter('FEEXPAY')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 ${
              providerFilter === 'FEEXPAY'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 border border-sky-500/20'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Feexpay Mobile Money & Cartes</span>
          </button>

          <button
            onClick={() => setProviderFilter('WALLET')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 ${
              providerFilter === 'WALLET'
                ? 'bg-purple-500 text-slate-950'
                : 'bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 border border-purple-500/20'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Commandes & Wallet</span>
          </button>

          <button
            onClick={() => setProviderFilter('SUCCESS')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 ${
              providerFilter === 'SUCCESS'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Succès Validés</span>
          </button>

          <button
            onClick={() => setProviderFilter('FAILED')}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 ${
              providerFilter === 'FAILED'
                ? 'bg-rose-500 text-slate-950'
                : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Échecs</span>
          </button>
        </div>
      </div>

      {/* High-Precision Transaction Ledger - Responsive Architecture */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        {/* Desktop Table View (Hidden on Mobile) */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-black tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="px-5 py-4">ID & Référence</th>
                <th className="px-4 py-4">Utilisateur</th>
                <th className="px-4 py-4">Moyen de Paiement / Réseau</th>
                <th className="px-4 py-4">Montant XOF / USD</th>
                <th className="px-4 py-4">Bonus / Frais</th>
                <th className="px-4 py-4">Statut</th>
                <th className="px-4 py-4">Date & Heure</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    <div className="max-w-sm mx-auto space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
                        <Coins className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-slate-200">Aucune transaction trouvée</p>
                      <p className="text-xs text-slate-500">Modifiez vos filtres ou effectuez une recherche par identifiant.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => {
                  const isCrypto = t.provider === 'TRUSTWALLET_CRYPTO' || t.provider === 'WEB3_CRYPTO';
                  const isFeexpay = t.provider === 'FEEXPAY_MOBILE_MONEY' || t.provider === 'FEEXPAY_CARD';

                  return (
                    <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                      {/* ID & Reference */}
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <span className="font-mono font-bold text-slate-100 text-xs flex items-center gap-1.5">
                            {t.id}
                          </span>
                          {t.crypto_tx_hash ? (
                            <div className="flex items-center gap-1 text-[11px] text-amber-400/90 font-mono">
                              <span>Tx: {t.crypto_tx_hash.slice(0, 10)}...{t.crypto_tx_hash.slice(-6)}</span>
                              <button
                                onClick={() => handleCopy(t.crypto_tx_hash!)}
                                title="Copier le Hash"
                                className="hover:text-slate-100 transition-colors"
                              >
                                {copiedHash === t.crypto_tx_hash ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          ) : t.provider_reference ? (
                            <div className="flex items-center gap-1 text-[11px] text-sky-400/90 font-mono">
                              <span>Réf: {t.provider_reference}</span>
                              <button
                                onClick={() => handleCopy(t.provider_reference!)}
                                title="Copier la référence"
                                className="hover:text-slate-100 transition-colors"
                              >
                                {copiedHash === t.provider_reference ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-500">Interne</span>
                          )}
                        </div>
                      </td>

                      {/* User */}
                      <td className="px-4 py-4">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-200">
                            {t.user_name || (t.user_id === 'usr_admin_001' ? 'Super Admin' : t.user_id)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {t.user_email || t.phone_number || 'Utilisateur plateforme'}
                          </div>
                        </div>
                      </td>

                      {/* Payment Method / Channel */}
                      <td className="px-4 py-4">
                        {isCrypto ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[11px] font-extrabold">
                            <Coins className="w-3.5 h-3.5 text-amber-400" />
                            <span>Trust Wallet {t.payment_method || 'USDT BEP-20'}</span>
                          </div>
                        ) : isFeexpay ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-500/10 text-sky-300 border border-sky-500/30 text-[11px] font-extrabold">
                            {t.provider === 'FEEXPAY_CARD' ? <CreditCard className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                            <span>Feexpay {t.payment_method || 'Mobile Money'}</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[11px] font-bold">
                            <Layers className="w-3.5 h-3.5" />
                            <span>Portefeuille (1-Clic)</span>
                          </div>
                        )}
                      </td>

                      {/* Amount XOF / USD */}
                      <td className="px-4 py-4">
                        <div>
                          <div className={`font-black text-sm ${t.type === 'DEPOSIT' ? 'text-emerald-400' : 'text-slate-200'}`}>
                            {t.type === 'DEPOSIT' ? '+' : '-'}{t.amount_xof.toLocaleString('fr-FR')} <span className="text-xs font-bold text-slate-400">XOF</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-medium">
                            ≈ ${(t.amount_xof / 615).toFixed(2)} USD
                          </div>
                        </div>
                      </td>

                      {/* Bonus / Fees */}
                      <td className="px-4 py-4">
                        {t.crypto_bonus_xof && t.crypto_bonus_xof > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-black text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20">
                            +{t.crypto_bonus_percent || 3}% (+{t.crypto_bonus_xof.toLocaleString('fr-FR')} XOF)
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">0 XOF</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        {t.status === 'SUCCESSFUL' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-black">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            CONFIRMÉ
                          </span>
                        ) : t.status === 'PENDING' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-black animate-pulse">
                            <Clock className="w-3 h-3 text-amber-400" />
                            EN COURS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-500/10 text-rose-300 border border-rose-500/30 text-[10px] font-black">
                            <XCircle className="w-3 h-3 text-rose-400" />
                            ÉCHEC
                          </span>
                        )}
                      </td>

                      {/* Date & Time */}
                      <td className="px-4 py-4 text-slate-400 text-xs">
                        {new Date(t.created_at).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedTxn(t)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 hover:border-amber-500/40 flex items-center gap-1.5 ml-auto"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-400" />
                          <span>Inspecter</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Modern Cards View (Clean, Zero Overflow) */}
        <div className="lg:hidden divide-y divide-slate-800/60">
          {filteredTransactions.length === 0 ? (
            <div className="p-8 text-center text-slate-400 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
                <Coins className="w-6 h-6" />
              </div>
              <p className="font-bold text-slate-200">Aucune transaction trouvée</p>
              <p className="text-xs text-slate-500">Modifiez vos filtres ou effectuez une recherche.</p>
            </div>
          ) : (
            filteredTransactions.map((t) => {
              const isCrypto = t.provider === 'TRUSTWALLET_CRYPTO' || t.provider === 'WEB3_CRYPTO';
              const isFeexpay = t.provider === 'FEEXPAY_MOBILE_MONEY' || t.provider === 'FEEXPAY_CARD';

              return (
                <div key={t.id} className="p-4 space-y-3 hover:bg-slate-800/30 transition-colors">
                  {/* Card Header: ID & Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-100 text-xs truncate">
                      {t.id}
                    </span>
                    {t.status === 'SUCCESSFUL' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-black">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        CONFIRMÉ
                      </span>
                    ) : t.status === 'PENDING' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-black animate-pulse">
                        <Clock className="w-3 h-3 text-amber-400" />
                        EN COURS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/30 text-[10px] font-black">
                        <XCircle className="w-3 h-3 text-rose-400" />
                        ÉCHEC
                      </span>
                    )}
                  </div>

                  {/* Amount & Method Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className={`font-black text-base ${t.type === 'DEPOSIT' ? 'text-emerald-400' : 'text-slate-200'}`}>
                        {t.type === 'DEPOSIT' ? '+' : '-'}{t.amount_xof.toLocaleString('fr-FR')} <span className="text-xs font-bold text-slate-400">XOF</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ≈ ${(t.amount_xof / 615).toFixed(2)} USD
                      </div>
                    </div>

                    <div className="text-right">
                      {isCrypto ? (
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                          <Coins className="w-3 h-3 text-amber-400" />
                          <span>Trust Wallet {t.payment_method || 'USDT'}</span>
                        </div>
                      ) : isFeexpay ? (
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/10 text-sky-300 border border-sky-500/30 text-[10px] font-bold">
                          {t.provider === 'FEEXPAY_CARD' ? <CreditCard className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                          <span>{t.payment_method || 'Feexpay'}</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[10px] font-bold">
                          <Layers className="w-3 h-3" />
                          <span>Portefeuille</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* User & TxHash Reference */}
                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 text-[11px] space-y-1">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="font-semibold truncate">{t.user_name || t.user_id}</span>
                      <span className="text-slate-500 text-[10px]">
                        {new Date(t.created_at).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {t.crypto_tx_hash ? (
                      <div className="flex items-center justify-between text-amber-400/90 font-mono text-[10px] pt-1 border-t border-slate-800/60">
                        <span className="truncate mr-2">Tx: {t.crypto_tx_hash.slice(0, 14)}...{t.crypto_tx_hash.slice(-6)}</span>
                        <button
                          onClick={() => handleCopy(t.crypto_tx_hash!)}
                          className="hover:text-slate-100 flex-shrink-0"
                        >
                          {copiedHash === t.crypto_tx_hash ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    ) : t.provider_reference ? (
                      <div className="flex items-center justify-between text-sky-400/90 font-mono text-[10px] pt-1 border-t border-slate-800/60">
                        <span className="truncate mr-2">Réf: {t.provider_reference}</span>
                        <button
                          onClick={() => handleCopy(t.provider_reference!)}
                          className="hover:text-slate-100 flex-shrink-0"
                        >
                          {copiedHash === t.provider_reference ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex items-center justify-between pt-1">
                    {t.crypto_bonus_xof && t.crypto_bonus_xof > 0 ? (
                      <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20">
                        Bonus: +{t.crypto_bonus_percent || 3}% (+{t.crypto_bonus_xof.toLocaleString('fr-FR')} XOF)
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-500">Aucun frais</span>
                    )}

                    <button
                      onClick={() => setSelectedTxn(t)}
                      className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                      <span>Inspecter</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Transaction Inspection & Electronic Receipt Modal */}
      {selectedTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-5 sm:p-8 shadow-2xl space-y-5 relative overflow-y-auto max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl ${
                  selectedTxn.provider === 'TRUSTWALLET_CRYPTO' 
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                    : 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                }`}>
                  {selectedTxn.provider === 'TRUSTWALLET_CRYPTO' ? <Coins className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-100">
                    Fiche d'Inspection & Reçu de Caisse Officiel
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    ID: {selectedTxn.id} • {new Date(selectedTxn.created_at).toLocaleString('fr-FR')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTxn(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Receipt Block */}
            <div className="bg-slate-950/90 border border-slate-800/90 rounded-2xl p-5 space-y-4 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="font-extrabold text-slate-100 text-sm">NEXTGEN UNLOCK GSM</div>
                  <div className="text-[10px] text-slate-500">Plateforme Certifiée 2026 • Genius Box</div>
                </div>
                <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold ${
                  selectedTxn.status === 'SUCCESSFUL' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}>
                  {selectedTxn.status}
                </span>
              </div>

              {/* Data Grid */}
              <div className="grid grid-cols-2 gap-3 text-slate-300">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Montant Brut</span>
                  <span className="font-bold text-slate-100 text-sm">{selectedTxn.amount_xof.toLocaleString('fr-FR')} XOF</span>
                  <span className="text-[10px] text-slate-400 block">≈ ${(selectedTxn.amount_xof / 615).toFixed(2)} USD</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Passerelle / Canal</span>
                  <span className="font-bold text-amber-400">{selectedTxn.payment_method || selectedTxn.provider}</span>
                </div>

                {selectedTxn.crypto_bonus_xof ? (
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block">Bonus Crypto Crédité</span>
                    <span className="font-bold text-purple-400">+{selectedTxn.crypto_bonus_percent || 3}% (+{selectedTxn.crypto_bonus_xof.toLocaleString('fr-FR')} XOF)</span>
                  </div>
                ) : null}

                <div>
                  <span className="text-[10px] text-slate-500 uppercase block">Type d'Opération</span>
                  <span className="font-bold text-slate-200">{selectedTxn.type}</span>
                </div>

                <div className="col-span-2">
                  <span className="text-[10px] text-slate-500 uppercase block">Description</span>
                  <span className="text-slate-200 font-sans text-xs">{selectedTxn.description}</span>
                </div>

                {selectedTxn.crypto_tx_hash && (
                  <div className="col-span-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-amber-400 uppercase font-bold flex items-center justify-between">
                      <span>Hash de Transaction Blockchain (TxHash)</span>
                      <button
                        onClick={() => handleCopy(selectedTxn.crypto_tx_hash!)}
                        className="text-slate-400 hover:text-slate-200 text-[10px] flex items-center gap-1"
                      >
                        {copiedHash === selectedTxn.crypto_tx_hash ? 'Copié !' : 'Copier'}
                      </button>
                    </span>
                    <div className="font-mono text-[11px] text-slate-300 break-all select-all">
                      {selectedTxn.crypto_tx_hash}
                    </div>
                  </div>
                )}

                {selectedTxn.provider_reference && !selectedTxn.crypto_tx_hash && (
                  <div className="col-span-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-sky-400 uppercase font-bold flex items-center justify-between">
                      <span>Référence Feexpay v2 Marchand</span>
                      <button
                        onClick={() => handleCopy(selectedTxn.provider_reference!)}
                        className="text-slate-400 hover:text-slate-200 text-[10px] flex items-center gap-1"
                      >
                        {copiedHash === selectedTxn.provider_reference ? 'Copié !' : 'Copier'}
                      </button>
                    </span>
                    <div className="font-mono text-[11px] text-slate-300 break-all select-all">
                      {selectedTxn.provider_reference}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-3 pt-2">
              {selectedTxn.crypto_tx_hash ? (
                <a
                  href={`https://bscscan.com/tx/${selectedTxn.crypto_tx_hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs flex items-center gap-1.5 transition-colors border border-slate-700"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Vérifier sur BSCScan</span>
                </a>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors border border-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer le Reçu</span>
                </button>

                <button
                  onClick={() => setSelectedTxn(null)}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
