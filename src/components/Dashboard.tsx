import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Package, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  TrendingDown,
  Target
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { seedInitialData } from '../services/seedService';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeProduction: 0,
    completedToday: 0,
    lowStockItems: 0,
    efficiency: 85, 
    volumeData: [
      { name: 'Seg', volume: 40 },
      { name: 'Ter', volume: 30 },
      { name: 'Qua', volume: 60 },
      { name: 'Qui', volume: 45 },
      { name: 'Sex', volume: 70 },
      { name: 'Sáb', volume: 20 },
      { name: 'Dom', volume: 5 },
    ],
    qualityRate: 98.2
  });
  const [isSeeding, setIsSeeding] = useState(false);
  const [showSeedButton, setShowSeedButton] = useState(false);

  useEffect(() => {
    fetchRealStats();
  }, []);

  const fetchRealStats = async () => {
    try {
      const orders = await getDocs(collection(db, 'orders'));
      const production = await getDocs(collection(db, 'production_orders'));
      const materials = await getDocs(collection(db, 'materials'));

      const lowStock = materials.docs.filter(d => d.data().currentStock <= d.data().minStock).length;
      const active = production.docs.filter(d => d.data().status === 'in_progress' || d.data().status === 'scheduled').length;
      
      setStats(prev => ({
        ...prev,
        totalOrders: orders.size,
        activeProduction: active,
        lowStockItems: lowStock
      }));

      // If no materials, suggest seeding
      if (materials.empty) {
        setShowSeedButton(true);
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'orders/production_orders/materials');
    }
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      await seedInitialData();
      await fetchRealStats();
      setShowSeedButton(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSeeding(false);
    }
  };

  const kpis = [
    { title: 'Eficiência Geral', value: `${stats.efficiency}%`, change: '+2.4%', up: true, icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { title: 'Ordens em Curso', value: stats.activeProduction, change: '-4', up: false, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Índice de Qualidade', value: `${stats.qualityRate}%`, change: '+0.5%', up: true, icon: Target, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Insumos Críticos', value: stats.lowStockItems, change: '+1', up: false, icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50', alarm: stats.lowStockItems > 0 },
  ];

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-700">
      {/* Seed Data Banner */}
      {showSeedButton && (
        <div className="bg-blue-600 rounded-xl p-6 text-white shadow-xl shadow-blue-100 flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center shrink-0">
              <Package size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Ambiente Vazio</h3>
              <p className="text-blue-100 text-sm">Deseja carregar dados de exemplo para explorar as funcionalidades do sistema?</p>
            </div>
          </div>
          <button 
            onClick={handleSeed}
            disabled={isSeeding}
            className="w-full md:w-auto bg-white text-blue-600 px-6 py-3 rounded-lg font-bold text-xs uppercase tracking-widest hover:bg-blue-50 transition-all disabled:opacity-50"
          >
            {isSeeding ? 'Carregando...' : 'Carregar Exemplos'}
          </button>
        </div>
      )}

      {/* Header with Title and Target progress */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 sm:gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">Painel de Controle</h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1">Status operacional em tempo real.</p>
        </div>
        <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm w-full sm:w-auto">
          <div className="text-right flex-1 sm:flex-none">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Meta Mensal</p>
            <p className="text-sm md:text-lg font-bold text-slate-900">1,250 / 2,000 un</p>
          </div>
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full border-4 border-blue-50 border-t-blue-600 flex items-center justify-center shrink-0">
            <span className="text-[9px] md:text-[10px] font-bold">62%</span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 transition-all relative overflow-hidden group">
              <p className="text-[9px] md:text-[10px] text-slate-500 font-bold uppercase tracking-wider">{kpi.title}</p>
              <div className="flex justify-between items-end mt-1">
                <h3 className={cn("text-lg md:text-2xl font-bold", kpi.alarm ? "text-red-600" : "text-slate-800")}>{kpi.value}</h3>
                <div className={cn(
                  "flex items-center gap-0.5 text-[9px] md:text-[10px] font-bold px-1 py-0.5 rounded",
                  kpi.up ? "text-green-600" : "text-red-600"
                )}>
                  {kpi.up ? <ArrowUpRight size={10} /> : <TrendingDown size={10} />}
                  {kpi.change}
                </div>
              </div>
              
              <div className="mt-3 w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                <div 
                  className={cn("h-full", kpi.up ? "bg-blue-500" : "bg-slate-300")} 
                  style={{ width: kpi.up ? '75%' : '40%' }} 
                />
              </div>

              <div className="absolute top-2 right-4 text-slate-100 group-hover:text-slate-200 transition-colors pointer-events-none hidden md:block">
                <Icon size={32} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Production Volume Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-600" />
              Volume de Produção Semanal
            </h3>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 uppercase font-bold tracking-wider">Tempo Real</span>
            </div>
          </div>
          <div className="p-6 flex-1 h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.volumeData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748B', fontSize: 10 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748B', fontSize: 10 }} 
                />
                <Tooltip 
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                />
                <Bar 
                  dataKey="volume" 
                  fill="#2563EB" 
                  radius={[3, 3, 0, 0]} 
                  barSize={40}
                >
                  {stats.volumeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 4 ? '#2563EB' : '#94A3B8'} fillOpacity={0.6} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quality Monitor */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col">
          <h3 className="font-bold text-slate-800 text-sm mb-6 flex items-center gap-2 uppercase tracking-wider">
            <span>📉</span> Monitor de Qualidade
          </h3>
          <div className="space-y-6 flex-1">
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-[11px] font-medium text-slate-500 uppercase">Aprovados (First Pass)</span>
                <span className="font-bold text-green-600">98.4%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="bg-green-500 h-full w-[98.4%]" />
              </div>

              <div className="flex justify-between items-end">
                <span className="text-[11px] font-medium text-slate-500 uppercase">Necessidade de Retrabalho</span>
                <span className="font-bold text-yellow-600">1.2%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="bg-yellow-400 h-full w-[12%]" />
              </div>

              <div className="flex justify-between items-end">
                <span className="text-[11px] font-medium text-slate-500 uppercase">Não Conformidade</span>
                <span className="font-bold text-red-600">0.4%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="bg-red-500 h-full w-[4%]" />
              </div>
            </div>

            <div className="mt-auto p-4 bg-slate-900 rounded-lg text-white shadow-xl">
              <h3 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Package size={14} /> Alerta de Insumos
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center bg-slate-800/50 p-2 rounded border border-slate-700/50">
                  <div className="text-[10px]">
                    <p className="font-medium text-slate-200">Aço Inox 304 (Chapa)</p>
                    <p className="text-red-400 font-bold">Estoque Crítico: 150kg</p>
                  </div>
                  <button className="px-2 py-1 bg-blue-600 rounded text-[9px] font-black uppercase tracking-tighter hover:bg-blue-500">Repor</button>
                </div>
                <div className="flex justify-between items-center bg-slate-800/50 p-2 rounded border border-slate-700/50">
                  <div className="text-[10px]">
                    <p className="font-medium text-slate-200">Comp. Eletrônico Z-10</p>
                    <p className="text-yellow-400 font-bold">Reserva: 45 un</p>
                  </div>
                  <button className="px-2 py-1 bg-slate-700 rounded text-[9px] font-black text-slate-300 uppercase tracking-tighter">Detalhes</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
