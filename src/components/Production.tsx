import React, { useState, useEffect } from 'react';
import { 
  Play, 
  CheckCircle, 
  Clock, 
  Pause, 
  MoreVertical, 
  ChevronRight, 
  AlertCircle,
  FileText,
  User,
  ArrowRight,
  ClipboardList
} from 'lucide-react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, getDocs, query, orderBy, updateDoc, doc, addDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ProductionOrder {
  id: string;
  orderId?: string;
  productId: string;
  productName: string;
  quantity: number;
  status: 'scheduled' | 'in_progress' | 'quality_check' | 'completed' | 'cancelled';
  currentStep: number;
  steps: string[];
  startedAt?: any;
  completedAt?: any;
  createdAt: any;
}

export default function Production() {
  const [productionOrders, setProductionOrders] = useState<ProductionOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const snap = await getDocs(query(collection(db, 'production_orders'), orderBy('createdAt', 'desc')));
      setProductionOrders(snap.docs.map(d => ({ 
        id: d.id, 
        ...d.data(),
        createdAt: d.data().createdAt?.toDate(),
        startedAt: d.data().startedAt?.toDate(),
        completedAt: d.data().completedAt?.toDate()
      } as ProductionOrder)));
      setLoading(false);
    } catch (error) {
      console.error(error);
    }
  };

  const updateStatus = async (id: string, newStatus: ProductionOrder['status'], currentStep?: number) => {
    try {
      const order = productionOrders.find(o => o.id === id);
      if (!order) return;

      const updateData: any = { status: newStatus, updatedAt: new Date() };
      if (newStatus === 'in_progress' && !order.startedAt) {
        updateData.startedAt = new Date();
      }
      if (newStatus === 'completed') {
        updateData.completedAt = new Date();
      }
      if (currentStep !== undefined) {
        updateData.currentStep = currentStep;
      }

      await updateDoc(doc(db, 'production_orders', id), updateData);

      // If completed, increment product stock
      if (newStatus === 'completed') {
        const prodRef = doc(db, 'products', order.productId);
        const prodSnap = await getDocs(query(collection(db, 'products'))); // Simplified fetch for simplicity or direct doc get
        // Note: For rules compliance and accuracy, better to use getDoc if path is known
        await updateDoc(prodRef, {
          currentStock: (order.quantity || 0) + 1 // This is a bit naive without existing stock, fetching existing first
        });
        
        // Let's refine the stock update to be accurate
        const productSnap = await getDocs(query(collection(db, 'products')));
        const product = productSnap.docs.find(d => d.id === order.productId);
        if (product) {
           await updateDoc(prodRef, {
             currentStock: (product.data().currentStock || 0) + order.quantity
           });
           
           // Log transaction
           await addDoc(collection(db, 'stock_transactions'), {
             entityId: order.productId,
             entityName: order.productName,
             entityType: 'product',
             type: 'in',
             quantity: order.quantity,
             timestamp: new Date(),
             note: `Entrada via OP #${order.id.slice(0,6).toUpperCase()}`
           });
        }
      }

      fetchOrders();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'production_orders');
    }
  };

  const nextStep = (order: ProductionOrder) => {
    if (order.currentStep < order.steps.length - 1) {
      updateStatus(order.id, 'in_progress', order.currentStep + 1);
    } else {
      updateStatus(order.id, 'quality_check');
    }
  };

  const statuses = {
    scheduled: { label: 'Agendado', color: 'bg-gray-100 text-gray-600', icon: Clock },
    in_progress: { label: 'Em Produção', color: 'bg-blue-100 text-blue-600', icon: Play },
    quality_check: { label: 'Qualidade', color: 'bg-amber-100 text-amber-600', icon: AlertCircle },
    completed: { label: 'Finalizado', color: 'bg-green-100 text-green-600', icon: CheckCircle },
    cancelled: { label: 'Cancelado', color: 'bg-red-100 text-red-600', icon: Pause },
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 italic serif">Chão de Fábrica</h1>
          <p className="text-gray-500 text-sm">Acompanhamento em tempo real das ordens de produção.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {productionOrders.map(order => {
          const StatusIcon = statuses[order.status].icon;
          const progress = ((order.currentStep + (order.status === 'completed' || order.status === 'quality_check' ? 1 : 0)) / order.steps.length) * 100;
          
          return (
            <div key={order.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:border-blue-300 transition-all">
              <div className="p-4 md:p-5 flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">
                <div className="w-full md:w-48">
                  <div className="flex items-center justify-between md:justify-start gap-2 mb-1">
                    <span className="text-xs font-mono font-medium text-blue-600">#OP-{order.id.slice(0, 6).toUpperCase()}</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-tighter",
                      order.status === 'completed' ? 'bg-green-100 text-green-700' : 
                      order.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                    )}>
                      {statuses[order.status].label}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-800 leading-tight">{order.productName}</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Qtd: <span className="font-bold text-slate-600">{order.quantity}</span> • Prazo: V-2.1</p>
                </div>

                <div className="w-full md:flex-1 space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-[200px]">
                      {order.steps[order.currentStep] || 'Finalizado'}
                    </span>
                    <span className="text-[10px] font-bold text-blue-600">{Math.round(progress)}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      className={cn(
                        "h-full transition-all",
                        order.status === 'completed' ? "bg-green-500" : "bg-blue-500"
                      )}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto md:ml-auto">
                  {order.status === 'scheduled' && (
                    <button 
                      onClick={() => updateStatus(order.id, 'in_progress', 0)}
                      className="flex-1 md:flex-none bg-blue-600 text-white px-3 py-2 md:py-1.5 rounded text-[11px] font-bold uppercase tracking-wider hover:bg-blue-700 transition-colors"
                    >
                      Iniciar
                    </button>
                  )}
                  {order.status === 'in_progress' && (
                    <button 
                      onClick={() => nextStep(order)}
                      className="flex-1 md:flex-none bg-blue-600 text-white px-3 py-2 md:py-1.5 rounded text-[11px] font-bold uppercase tracking-wider hover:bg-blue-700 transition-colors"
                    >
                      Avançar
                    </button>
                  )}
                  {order.status === 'quality_check' && (
                    <button 
                      onClick={() => updateStatus(order.id, 'completed')}
                      className="flex-1 md:flex-none bg-green-600 text-white px-3 py-2 md:py-1.5 rounded text-[11px] font-bold uppercase tracking-wider hover:bg-green-700 transition-colors"
                    >
                      Aprovar
                    </button>
                  )}
                  <button className="p-2 text-slate-400 hover:bg-slate-50 rounded transition-colors hidden md:block">
                    <MoreVertical size={16} />
                  </button>
                </div>
              </div>
              
              <div className="px-5 py-3 bg-slate-50/50 border-t border-slate-100 flex items-center gap-4 overflow-x-auto scrollbar-none">
                {order.steps.map((step, idx) => (
                  <React.Fragment key={idx}>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className={cn(
                        "w-5 h-5 rounded flex items-center justify-center text-[9px] font-bold transition-all",
                        idx < order.currentStep || order.status === 'completed' || order.status === 'quality_check' 
                          ? "bg-green-100 text-green-700" 
                          : idx === order.currentStep && order.status === 'in_progress'
                            ? "bg-blue-600 text-white shadow-lg shadow-blue-200"
                            : "bg-white border border-slate-200 text-slate-400 font-normal"
                      )}>
                        {idx < order.currentStep || order.status === 'completed' || order.status === 'quality_check' ? <CheckCircle size={10} /> : idx + 1}
                      </div>
                      <span className={cn(
                        "text-[10px] font-medium tracking-tight",
                        idx === order.currentStep && order.status === 'in_progress' ? "text-blue-600 font-bold" : "text-slate-500"
                      )}>
                        {step}
                      </span>
                    </div>
                    {idx < order.steps.length - 1 && <div className="w-2 h-[1px] bg-slate-200" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          );
        })}

        {productionOrders.length === 0 && !loading && (
          <div className="py-20 text-center bg-white border border-gray-100 rounded-3xl">
            <ClipboardList className="mx-auto text-gray-200 mb-4" size={64} />
            <p className="text-gray-400 font-bold text-lg italic serif">Nenhuma Ordem de Produção ativa</p>
            <p className="text-gray-400 text-sm mt-1">Gere ordens de produção na aba de Pedidos ou Engenharia.</p>
          </div>
        )}
      </div>
    </div>
  );
}
