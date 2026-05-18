import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, ShieldCheck, Search, ClipboardCheck } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, getDocs, query, where, updateDoc, doc, addDoc } from 'firebase/firestore';
import { cn } from '../lib/utils';

export default function Quality() {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    const q = query(collection(db, 'production_orders'), where('status', '==', 'quality_check'));
    const snap = await getDocs(q);
    setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const processCheck = async (id: string, pass: boolean) => {
    try {
      await updateDoc(doc(db, 'production_orders', id), {
        status: pass ? 'completed' : 'cancelled'
      });
      fetchItems();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">Gestão da Qualidade</h1>
          <p className="text-slate-500 text-xs md:text-sm">Aprove ou reprove lotes finalizados.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="bg-green-50 text-green-700 px-4 py-2 rounded-xl text-[10px] md:text-xs font-bold border border-green-100 flex items-center justify-center gap-2 flex-1 sm:flex-none">
            <CheckCircle2 size={16} /> Aprovação: 98.2%
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h2 className="font-bold text-slate-800 text-xs md:text-sm">Fila de Inspeção</h2>
          <span className="text-[9px] md:text-[10px] text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 uppercase font-bold tracking-wider">Aguardando Avaliação</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-50 text-[9px] md:text-[10px] uppercase text-slate-500 font-bold sticky top-0 border-b border-slate-200">
              <tr>
                <th className="px-4 md:px-6 py-4">Lote / OP</th>
                <th className="px-4 md:px-6 py-4">Produto</th>
                <th className="px-4 md:px-6 py-4 text-center">Quantidade</th>
                <th className="px-4 md:px-6 py-4 text-right">Decisão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[11px] md:text-xs">
              {items.map(item => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 md:px-6 py-4">
                    <p className="font-mono font-medium text-blue-600 leading-none">#LT-{item.id.slice(0, 6).toUpperCase()}</p>
                    <p className="text-[9px] text-slate-400 mt-1 uppercase">OP #{item.id.slice(0,4)}</p>
                  </td>
                  <td className="px-4 md:px-6 py-4 font-semibold text-slate-800 line-clamp-1">{item.productName}</td>
                  <td className="px-4 md:px-6 py-4 text-center font-bold text-slate-700">{item.quantity} un</td>
                  <td className="px-4 md:px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => processCheck(item.id, true)}
                        className="bg-green-100 text-green-700 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider hover:bg-green-200 transition-colors flex items-center gap-1"
                      >
                        <CheckCircle2 size={12} /> <span className="hidden md:inline">Aprovar</span>
                      </button>
                      <button 
                        onClick={() => processCheck(item.id, false)}
                        className="bg-red-100 text-red-700 px-3 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider hover:bg-red-200 transition-colors flex items-center gap-1"
                      >
                        <XCircle size={12} /> <span className="hidden md:inline">Refugar</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {items.length === 0 && (
          <div className="p-16 text-center text-slate-400">
            <ShieldCheck size={40} className="mx-auto mb-2 opacity-20" />
            <p className="text-xs font-medium">Todos os lotes foram inspecionados.</p>
          </div>
        )}
      </div>
    </div>
  );
}
