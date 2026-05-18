import React, { useState, useEffect } from 'react';
import { Plus, Package, ArrowUpRight, ArrowDownLeft, History, AlertTriangle, Scale, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, updateDoc, doc } from 'firebase/firestore';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Material {
  id?: string;
  name: string;
  sku: string;
  unit: string;
  currentStock: number;
  minStock: number;
  unitPrice: number;
}

interface Product {
  id?: string;
  name: string;
  sku: string;
  currentStock: number;
  unitPrice: number;
}

interface Transaction {
  id?: string;
  entityId: string;
  entityName: string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  timestamp: Date;
  note: string;
}

export default function Inventory() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productionOrders, setProductionOrders] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeCategory, setActiveCategory] = useState<'materials' | 'products' | 'wip'>('materials');
  const [isAdding, setIsAdding] = useState(false);
  const [isTxDialog, setIsTxDialog] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);

  const [newMaterial, setNewMaterial] = useState({
    name: '',
    sku: '',
    unit: 'un',
    currentStock: 0,
    minStock: 0,
    unitPrice: 0
  });

  const [txData, setTxData] = useState({
    type: 'in' as 'in' | 'out' | 'adjustment',
    quantity: 0,
    note: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const mSnap = await getDocs(query(collection(db, 'materials'), orderBy('name')));
      setMaterials(mSnap.docs.map(d => ({ id: d.id, ...d.data() } as Material)));

      const pSnap = await getDocs(query(collection(db, 'products'), orderBy('name')));
      setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));

      const poSnap = await getDocs(query(collection(db, 'production_orders'), orderBy('createdAt', 'desc')));
      setProductionOrders(poSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const tSnap = await getDocs(query(collection(db, 'stock_transactions'), orderBy('timestamp', 'desc')));
        setTransactions(tSnap.docs.map(d => ({ 
          id: d.id, 
          ...d.data(), 
          timestamp: d.data().timestamp?.toDate() || new Date()
        } as Transaction)));
    } catch (error) {
      console.error(error);
    }
  };

  const handleSaveMaterial = async () => {
    try {
      await addDoc(collection(db, 'materials'), newMaterial);
      setIsAdding(false);
      setNewMaterial({ name: '', sku: '', unit: 'un', currentStock: 0, minStock: 0, unitPrice: 0 });
      fetchData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'materials');
    }
  };

  const calculateTotalValue = () => {
    if (activeCategory === 'materials') {
      return materials.reduce((acc, m) => acc + (m.currentStock * (m.unitPrice || 0)), 0);
    }
    if (activeCategory === 'products') {
      return products.reduce((acc, p) => acc + (p.currentStock * (p.unitPrice || 0)), 0);
    }
    return 0;
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const handleTransaction = async () => {
    if (!selectedMaterial || !selectedMaterial.id) return;
    try {
      const change = txData.type === 'out' ? -txData.quantity : txData.quantity;
      const newStock = (selectedMaterial.currentStock || 0) + (txData.type === 'adjustment' ? txData.quantity - selectedMaterial.currentStock : change);
      
      await updateDoc(doc(db, 'materials', selectedMaterial.id), {
        currentStock: txData.type === 'adjustment' ? txData.quantity : newStock
      });

      await addDoc(collection(db, 'stock_transactions'), {
        entityId: selectedMaterial.id,
        entityName: selectedMaterial.name,
        entityType: 'material',
        type: txData.type,
        quantity: txData.quantity,
        timestamp: new Date(),
        note: txData.note
      });

      setIsTxDialog(false);
      fetchData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'stock_transactions');
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">Gestão de Estoques</h1>
          <p className="text-slate-500 text-xs md:text-sm">Controle segregado de insumos, acabados e WIP.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="hidden sm:flex bg-slate-100 p-1 rounded-lg border border-slate-200">
            <div className="px-3 py-1.5 flex flex-col items-end">
              <span className="text-[8px] uppercase font-bold text-slate-400">Vlr. Total {activeCategory === 'materials' ? 'MP' : 'Acabados'}</span>
              <span className="text-xs font-bold text-blue-600 font-mono tracking-tight">{formatCurrency(calculateTotalValue())}</span>
            </div>
          </div>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex-1 sm:flex-none bg-blue-600 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors shadow-sm text-xs md:text-sm font-bold uppercase tracking-wider"
          >
            <Plus size={18} />
            Novo Insumo
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl w-full max-w-md">
        {[
          { id: 'materials', label: 'Insumos / MP' },
          { id: 'products', label: 'Acabados' },
          { id: 'wip', label: 'WIP (Processo)' }
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id as any)}
            className={cn(
              "flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
              activeCategory === cat.id ? "bg-white text-blue-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        {/* Inventory List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-4 md:px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="font-bold text-slate-800 text-xs md:text-sm">
                {activeCategory === 'materials' ? 'Almoxarifado Geral' : activeCategory === 'products' ? 'Estoque de Produtos Acabados' : 'Produtos em Fluxo de Fábrica'}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono text-slate-400 sm:hidden">Total: {formatCurrency(calculateTotalValue())}</span>
                <span className="text-[9px] md:text-[10px] text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 uppercase font-bold tracking-wider">Sincronizado</span>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50 text-[9px] md:text-[10px] uppercase text-slate-500 font-bold sticky top-0 border-b border-slate-200">
                    <th className="px-4 md:px-6 py-4 font-medium">SKU / Item</th>
                    <th className="px-4 md:px-6 py-4 font-medium text-center">{activeCategory === 'wip' ? 'Status' : 'Un'}</th>
                    <th className="px-4 md:px-6 py-4 font-medium text-center">{activeCategory === 'wip' ? 'Estágio' : 'Estoque'}</th>
                    {activeCategory !== 'wip' && <th className="px-4 md:px-6 py-4 font-medium text-right">Vlr. Unit</th>}
                    {activeCategory !== 'wip' && <th className="px-4 md:px-6 py-4 font-medium text-right">Ação</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px] md:text-xs">
                  {activeCategory === 'materials' && materials.map(m => (
                    <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 md:px-6 py-4">
                        <div className="font-bold text-slate-800 line-clamp-1">{m.name}</div>
                        <div className="text-[9px] md:text-[10px] text-slate-400 font-mono uppercase mt-0.5">{m.sku}</div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-center">
                        <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[9px] uppercase font-bold">{m.unit}</span>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-center">
                        <div className={cn(
                          "font-bold text-sm",
                          m.currentStock <= m.minStock ? "text-red-500 flex items-center justify-center gap-1" : "text-slate-700"
                        )}>
                          {m.currentStock}
                          {m.currentStock <= m.minStock && <AlertTriangle size={12} />}
                        </div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-right font-mono text-slate-500">
                        {formatCurrency(m.unitPrice || 0)}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-right">
                        <button 
                          onClick={() => { setSelectedMaterial(m); setIsTxDialog(true); }}
                          className="text-blue-600 hover:text-blue-800 text-[10px] md:text-[11px] font-bold uppercase tracking-wider flex items-center justify-end gap-1 ml-auto"
                        >
                          Lançar <ChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {activeCategory === 'products' && products.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 md:px-6 py-4">
                        <div className="font-bold text-slate-800 line-clamp-1">{p.name}</div>
                        <div className="text-[9px] md:text-[10px] text-slate-400 font-mono uppercase mt-0.5">{p.sku}</div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-center">
                        <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[9px] uppercase font-bold">Un</span>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-center">
                        <div className="font-bold text-sm text-slate-700">{p.currentStock}</div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-right font-mono text-slate-500">
                        {formatCurrency(p.unitPrice || 0)}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-right">
                        <button className="text-slate-400 hover:text-blue-600">
                          <History size={16} className="ml-auto" />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {activeCategory === 'wip' && productionOrders.filter(o => o.status !== 'completed').map(o => (
                    <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 md:px-6 py-4">
                        <div className="font-bold text-slate-800 line-clamp-1">{o.productName}</div>
                        <div className="text-[9px] md:text-[10px] text-slate-400 font-mono uppercase mt-0.5">OP-{o.id.slice(0,6).toUpperCase()}</div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-center">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[8px] font-bold uppercase",
                          o.status === 'in_progress' ? "bg-blue-100 text-blue-600" : "bg-yellow-100 text-yellow-600"
                        )}>
                          {o.status === 'in_progress' ? 'Em curso' : 'Agendado'}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-center font-bold text-slate-500 italic">
                        {o.steps?.[o.currentStep] || 'Preparando'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>


        {/* Recent Activity */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <History size={14} />
            Movimentação Recente
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {transactions.slice(0, 8).map(tx => (
              <div key={tx.id} className="bg-white p-3 md:p-4 rounded-xl border border-slate-100 shadow-sm flex gap-3 items-start hover:border-slate-200 transition-colors">
                <div className={cn(
                  "p-1.5 rounded shrink-0",
                  tx.type === 'in' ? "bg-green-50 text-green-600" : tx.type === 'out' ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                )}>
                  {tx.type === 'in' ? <ArrowDownLeft size={14} /> : tx.type === 'out' ? <ArrowUpRight size={14} /> : <Scale size={14} />}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-[11px] font-bold text-slate-800 truncate">{tx.entityName}</p>
                  <p className="text-[9px] text-slate-400 font-medium">#{tx.id?.slice(0,6).toUpperCase()} • {format(tx.timestamp, "HH:mm", { locale: ptBR })}</p>
                </div>
                <div className={cn(
                  "font-mono font-bold text-[11px] md:text-xs",
                  tx.type === 'in' ? "text-green-600" : tx.type === 'out' ? "text-red-600" : "text-blue-600"
                )}>
                  {tx.type === 'out' ? '-' : '+'}{tx.quantity}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-4 bg-slate-900 rounded-xl text-white shadow-lg overflow-hidden relative group">
             <div className="relative z-10">
               <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                 <Package size={12} /> Sugestão de Reposição
               </h4>
               <p className="text-xs text-slate-300">Há <span className="text-red-400 font-bold">3 itens</span> que necessitam de pedido imediato junto aos fornecedores.</p>
             </div>
             <div className="absolute -bottom-2 -right-4 text-slate-800 opacity-50 group-hover:opacity-100 transition-opacity">
               <Package size={64} />
             </div>
          </div>
        </div>
      </div>

      {/* New Material Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-white rounded-2xl w-full max-w-md p-6 md:p-8 shadow-2xl"
          >
            <h2 className="text-xl font-bold mb-6 text-slate-800">Novo Insumo</h2>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nome do Material</label>
                <input 
                  type="text" 
                  value={newMaterial.name}
                  onChange={e => setNewMaterial({...newMaterial, name: e.target.value})}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500 text-sm font-medium"
                  placeholder="Ex: Aço Inox 304"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">SKU</label>
                  <input 
                    type="text" 
                    value={newMaterial.sku}
                    onChange={e => setNewMaterial({...newMaterial, sku: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm font-medium"
                    placeholder="SKU-XXXX"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unidade</label>
                  <select 
                    value={newMaterial.unit}
                    onChange={e => setNewMaterial({...newMaterial, unit: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm font-medium text-slate-600"
                  >
                    <option value="un">un</option>
                    <option value="kg">kg</option>
                    <option value="m">m</option>
                    <option value="l">l</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Início</label>
                  <input 
                    type="number" 
                    value={newMaterial.currentStock}
                    onChange={e => setNewMaterial({...newMaterial, currentStock: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mínimo</label>
                  <input 
                    type="number" 
                    value={newMaterial.minStock}
                    onChange={e => setNewMaterial({...newMaterial, minStock: Number(e.target.value)})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm font-bold text-red-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Preço Unitário (R$)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={newMaterial.unitPrice}
                  onChange={e => setNewMaterial({...newMaterial, unitPrice: Number(e.target.value)})}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500 text-sm font-bold text-blue-600"
                  placeholder="0.00"
                />
              </div>

              <div className="flex gap-3 pt-6 border-t border-slate-100 mt-4">
                <button 
                  onClick={handleSaveMaterial} 
                  className="flex-1 bg-blue-600 text-white font-bold py-3.5 rounded-lg hover:bg-blue-700 text-[10px] uppercase tracking-widest transition-all"
                >
                  Salvar
                </button>
                <button 
                  onClick={() => setIsAdding(false)} 
                  className="px-6 py-3.5 border border-slate-200 rounded-lg font-bold text-slate-500 text-[10px] uppercase tracking-widest hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Transaction Modal */}
      {isTxDialog && selectedMaterial && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl"
          >
            <h2 className="text-xl font-bold mb-2">Movimentação de Estoque</h2>
            <p className="text-indigo-600 font-semibold mb-6 flex items-center gap-1.5"><Package size={16} /> {selectedMaterial.name}</p>
            
            <div className="space-y-4">
              <div className="flex bg-gray-100 p-1 rounded-xl">
                {(['in', 'out', 'adjustment'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTxData({...txData, type: t})}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all",
                      txData.type === t ? "bg-white text-indigo-600 shadow-sm" : "text-gray-400"
                    )}
                  >
                    {t === 'in' ? 'Entrada' : t === 'out' ? 'Saída' : 'Ajustar'}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400">Quantidade</label>
                <input 
                  type="number" 
                  value={txData.quantity}
                  onChange={e => setTxData({...txData, quantity: Number(e.target.value)})}
                  className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-2xl font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400">Motivo / Observação</label>
                <textarea 
                  value={txData.note}
                  onChange={e => setTxData({...txData, note: e.target.value})}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl outline-none"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={handleTransaction} className="flex-1 bg-black text-white font-bold py-4 rounded-xl hover:bg-gray-900 shadow-lg">Confirmar Movimentação</button>
                <button onClick={() => setIsTxDialog(false)} className="px-6 py-4 font-bold text-gray-500">Voltar</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
