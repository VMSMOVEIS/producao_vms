import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  getDocs, 
  addDoc, 
  serverTimestamp, 
} from 'firebase/firestore';

export async function seedInitialData() {
  try {
    const materialsSnap = await getDocs(collection(db, 'materials'));
    if (!materialsSnap.empty) {
      console.log('Database already has data. Skipping seed.');
      return;
    }

    console.log('Seeding initial data...');

    // 1. Raw Materials & Accessories
    const materials = [
      { name: 'Aço Inox 304 (Chapa 2mm)', sku: 'MP-AC-001', unit: 'm²', currentStock: 45, minStock: 20, unitPrice: 150.50 },
      { name: 'Alumínio 6061-T6', sku: 'MP-AL-012', unit: 'kg', currentStock: 120, minStock: 50, unitPrice: 45.00 },
      { name: 'Resina Epóxi Industrial', sku: 'MP-RE-005', unit: 'L', currentStock: 15, minStock: 25, unitPrice: 85.00 },
      { name: 'Parafuso M8x40 Galvanizado', sku: 'MP-PF-0840', unit: 'un', currentStock: 1500, minStock: 500, unitPrice: 0.25 },
      { name: 'Componente Eletrônico X1', sku: 'MP-EL-X1', unit: 'un', currentStock: 80, minStock: 30, unitPrice: 12.40 },
      { name: 'Dobradiça Reforçada 90º', sku: 'AC-DB-090', unit: 'un', currentStock: 200, minStock: 40, unitPrice: 18.20 },
      { name: 'Puxador Ergonômico Inox', sku: 'AC-PX-001', unit: 'un', currentStock: 35, minStock: 20, unitPrice: 32.00 },
      { name: 'Vidro Temperado 6mm', sku: 'AC-VD-006', unit: 'm²', currentStock: 12, minStock: 5, unitPrice: 210.00 }
    ];

    const materialRefs: Record<string, string> = {};
    for (const m of materials) {
      const docRef = await addDoc(collection(db, 'materials'), m);
      materialRefs[m.sku] = docRef.id;
    }

    // 2. Products (Finished Goods)
    const productsList = [
      {
        name: 'Gabinete Industrial G-100',
        sku: 'SKU-GAB-100',
        currentStock: 5,
        unitPrice: 1250.00,
        steps: ['Corte Manual', 'Dobra CNC', 'Soldagem TIG', 'Pintura Eletrostática', 'Montagem Final'],
        bom: [
          { materialId: materialRefs['MP-AC-001'], quantity: 1.5 },
          { materialId: materialRefs['MP-PF-0840'], quantity: 12 },
          { materialId: materialRefs['AC-DB-090'], quantity: 4 }
        ]
      },
      {
        name: 'Módulo de Controle Automático',
        sku: 'SKU-MOD-CTRL',
        currentStock: 12,
        unitPrice: 890.00,
        steps: ['Inspeção de Placa', 'Soldagem Componentes', 'Flash de Firmware', 'Calibração', 'Embalagem'],
        bom: [
          { materialId: materialRefs['MP-EL-X1'], quantity: 1 },
          { materialId: materialRefs['MP-AL-012'], quantity: 0.5 }
        ]
      },
      {
        name: 'Rack de Servidores R-200',
        sku: 'SKU-RACK-200',
        currentStock: 2,
        unitPrice: 3400.00,
        steps: ['Montagem Estrutura', 'Instalação Termostato', 'Cabeamento', 'Teste de Painel'],
        bom: [
          { materialId: materialRefs['MP-AC-001'], quantity: 3.0 },
          { materialId: materialRefs['AC-VD-006'], quantity: 0.8 },
          { materialId: materialRefs['AC-PX-001'], quantity: 2 }
        ]
      }
    ];

    const productRefs: Record<string, string> = {};
    for (const p of productsList) {
      const docRef = await addDoc(collection(db, 'products'), p);
      productRefs[p.sku] = docRef.id;
    }

    // 3. Sales Orders
    const orders = [
      {
        customerName: 'TechLogistics S.A.',
        status: 'processing',
        createdAt: serverTimestamp(),
        items: [
          { productId: productRefs['SKU-GAB-100'], quantity: 10, productName: 'Gabinete Industrial G-100' }
        ]
      },
      {
        customerName: 'Indústrias MetaBrasil',
        status: 'pending',
        createdAt: serverTimestamp(),
        items: [
          { productId: productRefs['SKU-MOD-CTRL'], quantity: 25, productName: 'Módulo de Controle Automático' }
        ]
      }
    ];

    for (const o of orders) {
      await addDoc(collection(db, 'orders'), o);
    }

    // 4. Production Orders (various stages)
    const productionOrders = [
      {
        productId: productRefs['SKU-GAB-100'],
        productName: 'Gabinete Industrial G-100',
        quantity: 10,
        status: 'in_progress',
        currentStep: 2,
        steps: productsList[0].steps,
        createdAt: serverTimestamp()
      },
      {
        productId: productRefs['SKU-MOD-CTRL'],
        productName: 'Módulo de Controle Automático',
        quantity: 5,
        status: 'quality_check',
        currentStep: 4,
        steps: productsList[1].steps,
        createdAt: serverTimestamp()
      },
      {
        productId: productRefs['SKU-RACK-200'],
        productName: 'Rack de Servidores R-200',
        quantity: 3,
        status: 'scheduled',
        currentStep: 0,
        steps: productsList[2].steps,
        createdAt: serverTimestamp()
      }
    ];

    for (const po of productionOrders) {
      await addDoc(collection(db, 'production_orders'), po);
    }

    // 5. Stock Transactions
    const transactions = [
      { entityId: materialRefs['MP-AC-001'], entityType: 'material', type: 'in', quantity: 50, timestamp: serverTimestamp(), note: 'Entrada de fornecedor' },
      { entityId: materialRefs['MP-RE-005'], entityType: 'material', type: 'out', quantity: 10, timestamp: serverTimestamp(), note: 'Consumo Ordem #OP-A12' }
    ];

    for (const tx of transactions) {
      await addDoc(collection(db, 'stock_transactions'), tx);
    }

    console.log('Seeding complete.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seeding');
  }
}
