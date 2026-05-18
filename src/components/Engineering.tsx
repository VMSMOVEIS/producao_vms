import React, { useState, useEffect } from 'react';
import { Plus, Settings, Save, Trash2, Layers, Box } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';
import { handleFirestoreError, OperationType, cn } from '../lib/utils';

interface Material {
  id: string;
  name: string;
  sku: string;
  unit: string;
}

interface Product {
  id?: string;
  name: string;
  sku: string;
  bom: { materialId: string; quantity: number }[];
  steps: string[];
  currentStock: number;
  unitPrice: number;
}

export default function Engineering() {
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const [newProduct, setNewProduct] = useState<Product>({
    name: '',
    sku: '',
    bom: [],
    steps: [],
    currentStock: 0,
    unitPrice: 0
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const pSnap = await getDocs(query(collection(db, 'products'), orderBy('name')));
      setProducts(pSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      
      const mSnap = await getDocs(query(collection(db, 'materials'), orderBy('name')));
      setMaterials(mSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Material)));
    } catch (error) {
      console.error(error);
    }
  };

  const handleSave = async () => {
    try {
      await addDoc(collection(db, 'products'), newProduct);
      setIsAdding(false);
      setNewProduct({ name: '', sku: '', bom: [], steps: [], currentStock: 0, unitPrice: 0 });
      fetchData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  };

  const addBomItem = () => {
    setNewProduct({
      ...newProduct,
      bom: [...newProduct.bom, { materialId: '', quantity: 0 }]
    });
  };

  const addStep = () => {
    setNewProduct({
      ...newProduct,
      steps: [...newProduct.steps, '']
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 italic serif">Configuração de Engenharia</h1>
          <p className="text-gray-500">Defina os produtos, listas de materiais (BOM) e roteiros de produção.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Plus size={20} />
            Novo Produto
          </button>
        )}
      </div>

      {isAdding ? (
        <div className="bg-white rounded-xl border border-slate-200 p-4 md:p-8 shadow-xl space-y-6 md:space-y-8 animate-in slide-in-from-bottom-2 duration-300">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center text-white shrink-0">
              <Plus size={24} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-slate-800">Definição de Novo Produto</h2>
              <p className="text-[10px] md:text-xs text-slate-500">Configure as especificações técnicas, materiais e processos.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Identificação do Produto</label>
              <input 
                type="text" 
                value={newProduct.name}
                onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500 text-sm font-medium"
                placeholder="Ex: Motor Eletro-Hidráulico S300"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">SKU / Código Interno</label>
              <input 
                type="text" 
                value={newProduct.sku}
                onChange={e => setNewProduct({...newProduct, sku: e.target.value})}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500 text-sm font-mono"
                placeholder="Ex: MEH-S300-21"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Preço de Venda Unitário (R$)</label>
              <input 
                type="number" 
                step="0.01"
                value={newProduct.unitPrice}
                onChange={e => setNewProduct({...newProduct, unitPrice: Number(e.target.value)})}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-blue-500 text-sm font-bold text-blue-600"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <Layers size={14} className="text-blue-600" />
                  Lista de Insumos (BOM)
                </h3>
                <button onClick={addBomItem} className="text-blue-600 text-[10px] font-bold hover:underline uppercase">+ Adicionar</button>
              </div>
              <div className="space-y-3">
                {newProduct.bom.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <select 
                      value={item.materialId}
                      onChange={e => {
                        const newBom = [...newProduct.bom];
                        newBom[idx].materialId = e.target.value;
                        setNewProduct({...newProduct, bom: newBom});
                      }}
                      className="flex-1 p-3 bg-white border border-slate-200 rounded-lg outline-none text-xs truncate"
                    >
                      <option value="">Material...</option>
                      {materials.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                    <div className="relative w-20">
                       <input 
                        type="number" 
                        placeholder="Qtd"
                        value={item.quantity}
                        onChange={e => {
                          const newBom = [...newProduct.bom];
                          newBom[idx].quantity = Number(e.target.value);
                          setNewProduct({...newProduct, bom: newBom});
                        }}
                        className="w-full p-3 bg-white border border-slate-200 rounded-lg outline-none text-xs font-bold text-center"
                      />
                    </div>
                    <button 
                      onClick={() => setNewProduct({...newProduct, bom: newProduct.bom.filter((_, i) => i !== idx)})}
                      className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <Settings size={14} className="text-blue-600" />
                  Fluxo de Produção
                </h3>
                <button onClick={addStep} className="text-blue-600 text-[10px] font-bold hover:underline uppercase">+ Etapa</button>
              </div>
              <div className="space-y-3">
                {newProduct.steps.map((step, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <span className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-400 text-[10px] font-bold border border-slate-200 shrink-0">{idx + 1}</span>
                    <input 
                      type="text" 
                      placeholder="Ex: Soldagem, Pintura..."
                      value={step}
                      onChange={e => {
                        const newSteps = [...newProduct.steps];
                        newSteps[idx] = e.target.value;
                        setNewProduct({...newProduct, steps: newSteps});
                      }}
                      className="flex-1 p-3 bg-white border border-slate-200 rounded-lg outline-none text-xs"
                    />
                    <button 
                      onClick={() => setNewProduct({...newProduct, steps: newProduct.steps.filter((_, i) => i !== idx)})}
                      className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row gap-4 border-t border-slate-100">
            <button 
              onClick={handleSave}
              className="flex-1 bg-blue-600 text-white py-4 rounded-lg font-bold text-[10px] md:text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
            >
              Salvar Engenharia
            </button>
            <button 
              onClick={() => setIsAdding(false)}
              className="px-8 py-4 border border-slate-200 rounded-lg font-bold text-[10px] text-slate-500 hover:bg-slate-50 uppercase tracking-widest transition-all"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {products.map(product => (
            <div key={product.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 transition-all group relative overflow-hidden">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors leading-tight">{product.name}</h3>
                  <code className="text-[10px] font-mono text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded mt-1 inline-block uppercase tracking-tight">{product.sku}</code>
                </div>
                <div className="p-2 bg-slate-50 text-slate-400 rounded-lg group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                  <Box size={18} />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-50 mb-4">
                <div className="text-center">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Insumos</p>
                  <p className="text-lg font-bold text-slate-700">{product.bom.length}</p>
                </div>
                <div className="text-center border-l border-slate-50">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Etapas</p>
                  <p className="text-lg font-bold text-slate-700">{product.steps.length}</p>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Disponibilidade</span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded",
                  product.currentStock > 0 ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                )}>
                  {product.currentStock > 0 ? `${product.currentStock} UN DISPONÍVEL` : 'SEM ESTOQUE'}
                </span>
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <div className="col-span-full py-24 text-center bg-white rounded-xl border-2 border-dashed border-slate-200">
              <Settings className="mx-auto text-slate-200 mb-4" size={48} />
              <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Nenhum registro técnico encontrado.</p>
              <button onClick={() => setIsAdding(true)} className="mt-4 text-blue-600 font-bold text-xs hover:underline">Iniciar Novo Cadastro</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
