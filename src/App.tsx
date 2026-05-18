import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Box, 
  ClipboardList, 
  Settings, 
  ShoppingCart, 
  Truck, 
  CheckCircle2, 
  Warehouse, 
  LayoutDashboard,
  Menu,
  X,
  ChevronRight,
  Plus,
  Search,
  Filter,
  AlertCircle,
  LogIn,
  LogOut,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { auth } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User as FirebaseUser } from 'firebase/auth';

// Views
import Dashboard from './components/Dashboard';
import Orders from './components/Orders';
import Production from './components/Production';
import Engineering from './components/Engineering';
import Inventory from './components/Inventory';
import Quality from './components/Quality';
import Logistics from './components/Logistics';
import SettingsView from './components/Settings';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    const savedMode = localStorage.getItem('viewMode');
    if (savedMode) setViewMode(savedMode as any);

    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Pedidos', icon: ShoppingCart },
    { id: 'production', label: 'Produção', icon: ClipboardList },
    { id: 'engineering', label: 'Engenharia', icon: Settings },
    { id: 'inventory', label: 'Estoque', icon: Warehouse },
    { id: 'quality', label: 'Qualidade', icon: CheckCircle2 },
    { id: 'logistics', label: 'Logística', icon: Truck },
    { id: 'settings', label: 'Configuração', icon: Settings },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'orders': return <Orders />;
      case 'production': return <Production />;
      case 'engineering': return <Engineering />;
      case 'inventory': return <Inventory />;
      case 'quality': return <Quality />;
      case 'logistics': return <Logistics />;
      case 'settings': return <SettingsView />;
      default: return <Dashboard />;
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium animate-pulse">Carregando sistema...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 md:p-12 rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full text-center space-y-8"
        >
          <div className="w-20 h-20 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center text-white shadow-xl rotate-3">
            <Warehouse size={40} />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">NexPro MES</h1>
            <p className="text-slate-500 mt-2">Sistema de Gestão Industrial e Execução de Manufatura.</p>
          </div>
          
          <div className="space-y-4">
            <button 
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 p-4 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              Entrar com Google
            </button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400 font-bold">Acesso Restrito</span></div>
            </div>

            <p className="text-[10px] text-slate-400">Ao entrar, você concorda com nossos termos de uso e política de privacidade industrial.</p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex h-screen bg-slate-200 font-sans text-slate-900 overflow-hidden text-sm flex-col md:flex-row transition-all duration-500 items-center justify-center",
      viewMode === 'mobile' ? "bg-slate-900" : "w-full"
    )}>
      <div className={cn(
        "flex h-full w-full bg-slate-50 overflow-hidden shadow-2xl relative",
        viewMode === 'mobile' ? "max-w-[400px] max-h-[850px] rounded-[3rem] border-[8px] border-slate-800" : ""
      )}>
        {/* Sidebar - Desktop Only */}
        <aside 
          className={cn(
            "bg-slate-900 text-slate-300 flex-col border-r border-slate-800 transition-all duration-300 z-50 hidden md:flex",
            isSidebarOpen ? "w-64" : "w-20"
          )}
        >
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white shrink-0">
            {isSidebarOpen ? "NP" : <Box size={16} />}
          </div>
          {isSidebarOpen && (
            <span className="text-lg font-bold tracking-tight text-white">
              NexPro <span className="text-blue-400 font-medium">MES</span>
            </span>
          )}
        </div>

          <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
            <div className={cn("px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider", !isSidebarOpen && "text-center")}>
              {isSidebarOpen ? "Operacional" : "•"}
            </div>
            {[tabs[0], tabs[1], tabs[2]].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors font-medium group",
                    isActive 
                      ? "bg-blue-600/10 text-blue-400 shadow-[inset_0_0_0_1px_rgba(96,165,250,0.2)]" 
                      : "hover:bg-slate-800 hover:text-slate-100 text-slate-400"
                  )}
                >
                  <Icon size={18} className={cn(isActive ? "text-blue-400" : "group-hover:text-slate-100")} />
                  {isSidebarOpen && <span>{tab.label}</span>}
                </button>
              );
            })}

            <div className={cn("px-3 py-2 mt-4 text-[10px] font-semibold text-slate-500 uppercase tracking-wider", !isSidebarOpen && "text-center")}>
              {isSidebarOpen ? "Engenharia & Qualidade" : "•"}
            </div>
            {[tabs[3], tabs[5]].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors font-medium group",
                    isActive 
                      ? "bg-blue-600/10 text-blue-400 shadow-[inset_0_0_0_1px_rgba(96,165,250,0.2)]" 
                      : "hover:bg-slate-800 hover:text-slate-100 text-slate-400"
                  )}
                >
                  <Icon size={18} className={cn(isActive ? "text-blue-400" : "group-hover:text-slate-100")} />
                  {isSidebarOpen && <span>{tab.label}</span>}
                </button>
              );
            })}

            <div className={cn("px-3 py-2 mt-4 text-[10px] font-semibold text-slate-500 uppercase tracking-wider", !isSidebarOpen && "text-center")}>
              {isSidebarOpen ? "Cadeia de Suprimentos" : "•"}
            </div>
            {[tabs[4], tabs[6]].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors font-medium group",
                    isActive 
                      ? "bg-blue-600/10 text-blue-400 shadow-[inset_0_0_0_1px_rgba(96,165,250,0.2)]" 
                      : "hover:bg-slate-800 hover:text-slate-100 text-slate-400"
                  )}
                >
                  <Icon size={18} className={cn(isActive ? "text-blue-400" : "group-hover:text-slate-100")} />
                  {isSidebarOpen && <span>{tab.label}</span>}
                </button>
              );
            })}

            <div className={cn("px-3 py-2 mt-4 text-[10px] font-semibold text-slate-500 uppercase tracking-wider", !isSidebarOpen && "text-center")}>
              {isSidebarOpen ? "Sistema" : "•"}
            </div>
            {[tabs[7]].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors font-medium group",
                    isActive 
                      ? "bg-blue-600/10 text-blue-400 shadow-[inset_0_0_0_1px_rgba(96,165,250,0.2)]" 
                      : "hover:bg-slate-800 hover:text-slate-100 text-slate-400"
                  )}
                >
                  <Icon size={18} className={cn(isActive ? "text-blue-400" : "group-hover:text-slate-100")} />
                  {isSidebarOpen && <span>{tab.label}</span>}
                </button>
              );
            })}
          </nav>

        <div className="p-4 border-t border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-slate-700 shrink-0 flex items-center justify-center font-bold text-slate-300 text-xs shadow-inner overflow-hidden">
            {user?.photoURL ? <img src={user.photoURL} alt="User" /> : user?.displayName?.charAt(0) || 'U'}
          </div>
          {isSidebarOpen && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user?.displayName || 'Usuário'}</p>
              <button 
                onClick={handleSignOut}
                className="text-[10px] text-slate-500 hover:text-red-400 flex items-center gap-1 transition-colors"
              >
                <LogOut size={10} /> Sair do Sistema
              </button>
            </div>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1.5 hover:bg-slate-800 rounded text-slate-500 hover:text-white transition-colors"
          >
            {isSidebarOpen ? <X size={14} /> : <Menu size={14} />}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden pb-16 md:pb-0">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="md:hidden w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white shrink-0">
              NP
            </div>
            <h1 className="text-lg md:text-xl font-semibold text-slate-800 tracking-tight">
              {tabs.find(t => t.id === activeTab)?.label}
            </h1>
          </div>
          
          <div className="flex items-center gap-3 md:gap-6">
            <div className="hidden sm:flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-[10px] md:text-xs font-medium text-slate-500">Operacional</span>
            </div>
            
            <div className="h-8 w-[1px] bg-slate-200" />

            <div className="flex items-center gap-2">
              <div className="relative hidden lg:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input 
                  type="text" 
                  placeholder="Pesquisar..." 
                  className="pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-blue-500 w-48 outline-none transition-all focus:w-64"
                />
              </div>
              <div className="sm:hidden w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-500">
                <Search size={16} />
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable View */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-thin scrollbar-thumb-slate-200">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 5 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -5 }}
              transition={{ duration: 0.15 }}
              className="max-w-[1600px] mx-auto"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 flex items-center justify-around px-2 z-[60] md:hidden">
        {tabs.slice(0, 5).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-all",
                isActive ? "text-blue-600" : "text-slate-400"
              )}
            >
              <Icon size={20} className={isActive ? "scale-110" : ""} />
              <span className="text-[10px] font-bold truncate max-w-[60px]">{tab.label}</span>
              {isActive && (
                <motion.div 
                  layoutId="mobileActiveTab"
                  className="absolute bottom-0 w-12 h-1 bg-blue-600 rounded-t-full"
                />
              )}
            </button>
          );
        })}
        <button 
          onClick={() => setActiveTab('settings')}
          className={cn(
            "flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-all",
            activeTab === 'settings' ? "text-blue-600" : "text-slate-400"
          )}
        >
          <Settings size={20} className={activeTab === 'settings' ? "scale-110" : ""} />
          <span className="text-[10px] font-bold">Ajustes</span>
        </button>
      </nav>
      </div>
    </div>
  );
}
