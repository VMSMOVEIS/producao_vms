import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Plus, Trash2, Smartphone, Monitor, CheckCircle, Database } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, getDocs, updateDoc, doc, writeBatch } from 'firebase/firestore';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';
import { seedInitialData } from '../services/seedService';

export default function Settings() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
    const savedMode = localStorage.getItem('viewMode');
    if (savedMode) setViewMode(savedMode as any);
  }, []);

  const fetchProducts = async () => {
    try {
      const snap = await getDocs(collection(db, 'products'));
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSteps = async (productId: string, steps: string[]) => {
    setSavingId(productId);
    try {
      await updateDoc(doc(db, 'products', productId), { steps });
      fetchProducts();
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `products/${productId}`);
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleView = (mode: 'desktop' | 'mobile') => {
    setViewMode(mode);
    localStorage.setItem('viewMode', mode);
    window.dispatchEvent(new Event('storage')); // Notify other components
    // Force a reload or just let CSS handles it? 
    // The user wants a toggle, I'll implement it as a state passed up or caught globally.
    window.location.reload();
  };

  const handleSeed = async () => {
     setLoading(true);
     await seedInitialData();
     await fetchProducts();
     setLoading(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <SettingsIcon className="text-blue-600" /> Painel de Configurações
          </h1>
          <p className="text-slate-500 text-sm">Gerencie parâmetros do sistema e preferências de visualização.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* View Mode Config */}
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
              <Monitor size={16} /> Preferências de Visualização
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => handleToggleView('desktop')}
                className={cn(
                  "p-4 rounded-xl border-2 flex flex-col items-center gap-3 transition-all",
                  viewMode === 'desktop' ? "border-blue-600 bg-blue-50 text-blue-600" : "border-slate-100 hover:border-slate-200 text-slate-400"
                )}
              >
                <Monitor size={32} />
                <span className="text-xs font-bold uppercase tracking-wider">Modo Desktop</span>
                {viewMode === 'desktop' && <CheckCircle size={16} className="text-blue-600" />}
              </button>
              <button 
                onClick={() => handleToggleView('mobile')}
                className={cn(
                  "p-4 rounded-xl border-2 flex flex-col items-center gap-3 transition-all",
                  viewMode === 'mobile' ? "border-blue-600 bg-blue-50 text-blue-600" : "border-slate-100 hover:border-slate-200 text-slate-400"
                )}
              >
                <Smartphone size={32} />
                <span className="text-xs font-bold uppercase tracking-wider">Modo Mobile</span>
                {viewMode === 'mobile' && <CheckCircle size={16} className="text-blue-600" />}
              </button>
            </div>
            <p className="mt-4 text-[10px] text-slate-400 italic">Nota: A alteração forçará a largura do container principal para simular o dispositivo escolhido.</p>
          </div>

          <div className="pt-6 border-t border-slate-100">
             <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
               <Database size={16} /> Manutenção de Dados
             </h2>
             <button 
               onClick={handleSeed}
               disabled={loading}
               className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2"
             >
               {loading ? 'Processando...' : 'Repopular Banco com Exemplos'}
             </button>
          </div>
        </section>

        {/* Workflow Config */}
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
            <CheckCircle size={16} /> Workflow de Produção por Produto
          </h2>
          <div className="space-y-6">
            {products.map(product => (
              <div key={product.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-800">{product.name}</h3>
                  <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded font-mono uppercase">{product.sku}</span>
                </div>
                
                <div className="space-y-2">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Etapas Definidas:</label>
                  <div className="flex flex-wrap gap-2">
                    {(product.steps || []).map((step: string, idx: number) => (
                      <div key={idx} className="bg-white border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-medium text-slate-600 shadow-sm group">
                        <span className="text-blue-600 font-bold">{idx + 1}.</span> {step}
                        <button 
                          onClick={() => {
                            const newSteps = [...product.steps];
                            newSteps.splice(idx, 1);
                            handleUpdateSteps(product.id, newSteps);
                          }}
                          className="text-red-400 opacity-0 group-hover:opacity-100 hover:text-red-600 transition-all"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={() => {
                        const step = prompt('Nome da nova etapa de produção:');
                        if (step) {
                          handleUpdateSteps(product.id, [...(product.steps || []), step]);
                        }
                      }}
                      className="bg-blue-50 text-blue-600 border border-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 flex items-center gap-1"
                    >
                      <Plus size={14} /> Adicionar
                    </button>
                  </div>
                </div>

                {savingId === product.id && (
                  <div className="mt-3 text-[10px] text-blue-600 font-bold animate-pulse">Salvando alterações...</div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
