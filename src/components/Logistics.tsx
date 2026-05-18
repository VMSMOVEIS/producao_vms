import React, { useState, useEffect } from 'react';
import { Truck, MapPin, Box, Calendar, ChevronRight } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, getDocs, query, where, updateDoc, doc } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

export default function Logistics() {
  const [deliveries, setDeliveries] = useState<any[]>([]);

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const fetchDeliveries = async () => {
    // Show orders that are pending or shipped
    const q = query(collection(db, 'orders'));
    const snap = await getDocs(q);
    setDeliveries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const updateDelivery = async (id: string, status: string) => {
    await updateDoc(doc(db, 'orders', id), { status });
    fetchDeliveries();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Logística e Entregas</h1>
          <p className="text-gray-500 text-sm">Gerencie o transporte e a distribuição de produtos acabados.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {deliveries.map(delivery => (
          <div key={delivery.id} className="bg-white rounded-xl border border-slate-200 p-4 md:p-6 flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-8 group hover:border-blue-300 transition-all shadow-sm">
            <div className="w-12 h-12 md:w-14 md:h-14 bg-slate-50 text-slate-400 rounded-lg md:rounded-xl flex items-center justify-center group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors shrink-0 border border-slate-100">
              <Truck size={24} />
            </div>

            <div className="flex-1 w-full md:w-auto">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] md:text-xs font-mono font-medium text-blue-600 uppercase">REM-{delivery.id.slice(0, 8).toUpperCase()}</span>
                <span className={cn(
                  "px-2 py-0.5 rounded text-[8px] md:text-[9px] font-bold uppercase tracking-tighter",
                  delivery.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 
                  delivery.status === 'shipped' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                )}>
                  {delivery.status}
                </span>
              </div>
              <h3 className="text-base md:text-lg font-bold text-slate-800 leading-tight truncate">{delivery.customerName}</h3>
              <div className="flex flex-wrap items-center gap-3 md:gap-4 mt-2">
                <p className="text-[9px] md:text-[10px] text-slate-400 flex items-center gap-1 font-bold uppercase tracking-widest">
                  <MapPin size={10} className="text-blue-500" /> CD-SP
                </p>
                <p className="text-[9px] md:text-[10px] text-slate-400 flex items-center gap-1 font-bold uppercase tracking-widest">
                  <Calendar size={10} className="text-blue-500" /> {delivery.createdAt ? format(delivery.createdAt.toDate(), "dd/MM/yy") : '--'}
                </p>
              </div>
            </div>

            <div className="h-10 w-[1px] bg-slate-100 hidden lg:block" />

            <div className="space-y-1.5 w-full md:w-auto min-w-[140px]">
              <div className="flex justify-between items-center text-[10px] md:text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1"><Box size={12} /> Itens:</span>
                <span className="font-bold text-slate-700">{delivery.items?.length || 0}</span>
              </div>
              <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full w-[100%]" />
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto md:ml-auto">
              {delivery.status === 'pending' && (
                <button 
                  onClick={() => updateDelivery(delivery.id, 'shipped')}
                  className="flex-1 md:flex-none bg-blue-600 text-white px-4 py-2.5 rounded-lg text-[10px] md:text-xs font-bold uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                >
                  Expedir
                </button>
              )}
              {delivery.status === 'shipped' && (
                <button 
                  onClick={() => updateDelivery(delivery.id, 'delivered')}
                  className="flex-1 md:flex-none bg-green-600 text-white px-4 py-2.5 rounded-lg text-[10px] md:text-xs font-bold uppercase tracking-widest hover:bg-green-700 transition-all shadow-lg shadow-green-100"
                >
                  Finalizar
                </button>
              )}
              <button className="p-2 text-slate-300 hover:text-slate-500 hover:bg-slate-50 rounded-lg transition-colors hidden md:block">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        ))}

        {deliveries.length === 0 && (
          <div className="p-20 text-center text-gray-300">
            <Truck size={48} className="mx-auto mb-4 opacity-20" />
            <p className="font-medium italic serif">Nenhuma remessa em aberto para entrega.</p>
          </div>
        )}
      </div>
    </div>
  );
}
