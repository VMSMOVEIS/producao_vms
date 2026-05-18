import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, MoreVertical, FileText, Send, User, ChevronDown, Package } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { format } from 'date-fns';

interface Product {
  id: string;
  name: string;
  steps: string[];
}

interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
}

interface Order {
  id: string;
  customerName: string;
  items: OrderItem[];
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
  createdAt: any;
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newOrder, setNewOrder] = useState({
    customerName: '',
    items: [] as OrderItem[]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const oSnap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc')));
      setOrders(oSnap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: d.data().createdAt?.toDate() } as Order)));
      
      const pSnap = await getDocs(query(collection(db, 'products'), orderBy('name')));
      setProducts(pSnap.docs.map(d => ({ id: d.id, name: d.data().name, steps: d.data().steps } as Product)));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddOrder = async () => {
    try {
      const orderRef = await addDoc(collection(db, 'orders'), {
        ...newOrder,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      // Automatically generate Production Orders for each product in the order
      for (const item of newOrder.items) {
        const product = products.find(p => p.id === item.productId);
        await addDoc(collection(db, 'production_orders'), {
          orderId: orderRef.id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          status: 'scheduled',
          currentStep: 0,
          steps: product?.steps || ['Produção Geral'],
          createdAt: serverTimestamp()
        });
      }

      setIsAdding(false);
      setNewOrder({ customerName: '', items: [] });
      fetchData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'orders');
    }
  };

  const addItem = () => {
    setNewOrder({...newOrder, items: [...newOrder.items, { productId: '', productName: '', quantity: 1 }]});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">Gestão de Pedidos</h1>
          <p className="text-slate-500 text-xs md:text-sm">Registre e acompanhe o status comercial.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="w-full sm:w-auto bg-blue-600 text-white px-6 py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 font-bold text-xs uppercase tracking-widest"
          >
            <Plus size={20} />
            Novo Pedido
          </button>
        )}
      </div>

      {isAdding ? (
        <div className="bg-white rounded-xl border border-slate-200 p-4 md:p-8 shadow-xl animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-8">
            <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center text-white shrink-0">
              <Plus size={24} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-slate-800">Novo Pedido de Venda</h2>
              <p className="text-[10px] md:text-xs text-slate-500">Registre a entrada de demanda comercial.</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-1 text-left">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Cliente / Razão Social</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  value={newOrder.customerName}
                  onChange={e => setNewOrder({...newOrder, customerName: e.target.value})}
                  placeholder="Nome Fantasia ou Identificador do Cliente"
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500 text-sm font-medium"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center px-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Configuração do Lote</label>
                <button onClick={addItem} className="text-blue-600 font-bold text-[10px] hover:underline flex items-center gap-1 uppercase tracking-tighter">
                  + Adicionar Produto
                </button>
              </div>
              
              <div className="space-y-3">
                {newOrder.items.map((item, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row gap-3 items-center">
                    <div className="w-full sm:flex-1 relative">
                      <select 
                        value={item.productId}
                        onChange={e => {
                          const product = products.find(p => p.id === e.target.value);
                          const newItems = [...newOrder.items];
                          newItems[idx].productId = e.target.value;
                          newItems[idx].productName = product?.name || '';
                          setNewOrder({...newOrder, items: newItems});
                        }}
                        className="w-full pl-4 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-lg outline-none appearance-none text-sm font-medium truncate"
                      >
                        <option value="">Selecione um SKU...</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                    </div>
                    <div className="w-full sm:w-32 relative">
                       <input 
                        type="number" 
                        value={item.quantity}
                        onChange={e => {
                          const newItems = [...newOrder.items];
                          newItems[idx].quantity = Number(e.target.value);
                          setNewOrder({...newOrder, items: newItems});
                        }}
                        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-center outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                      />
                      <span className="absolute -top-2 right-2 px-1 bg-white text-[8px] font-black text-slate-400 uppercase tracking-tighter">Qtd</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row gap-4 border-t border-slate-100">
              <button 
                onClick={handleAddOrder}
                className="flex-1 bg-blue-600 text-white py-4 rounded-lg font-bold text-[10px] md:text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
              >
                Gerar Pedido
              </button>
              <button 
                onClick={() => setIsAdding(false)}
                className="px-8 py-4 text-slate-500 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 rounded-lg transition-colors border border-slate-100"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      ) : (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <h2 className="font-bold text-slate-800 text-sm">Fila de Pedidos de Venda</h2>
        <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 uppercase font-bold tracking-wider">Comercial</span>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold sticky top-0">
            <tr className="border-b border-slate-200">
              <th className="px-6 py-4">ID Pedido / Data</th>
              <th className="px-6 py-4">Cliente / Razão Social</th>
              <th className="px-6 py-4">Itens / Composição</th>
              <th className="px-6 py-4 text-center">Status</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {orders.map(order => (
              <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <p className="font-mono font-medium text-blue-600 leading-none">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-[10px] text-slate-400 mt-1 uppercase"> {order.createdAt ? format(order.createdAt, 'dd MMM yyyy') : '--'} </p>
                </td>
                <td className="px-6 py-4 font-semibold text-slate-800">
                  {order.customerName}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1">
                    {order.items.slice(0, 2).map((item, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-medium">
                        {item.quantity}x {item.productName.split(' ')[0]}
                      </span>
                    ))}
                    {order.items.length > 2 && <span className="text-[10px] text-slate-400">+{order.items.length - 2}</span>}
                  </div>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase",
                    order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                  )}>
                    {order.status === 'pending' ? 'Pendente' : 'Finalizado'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="p-1.5 hover:bg-slate-100 rounded text-slate-400 transition-colors">
                    <MoreVertical size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
          
          {orders.length === 0 && (
            <div className="p-20 text-center text-gray-300">
              <FileText size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-medium italic serif">Nenhum pedido registrado no sistema.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
