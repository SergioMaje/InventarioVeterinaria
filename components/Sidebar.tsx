'use client'
import { LayoutDashboard, Package, Users, Calendar, BarChart3, HelpCircle } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { id: 'productos', icon: <Package size={18} />, label: 'Inventario' },
    { id: 'categorias', icon: <Users size={18} />, label: 'Categorías' },
    { id: 'vender', icon: <Calendar size={18} />, label: 'Vender' },
    { id: 'ventas', icon: <BarChart3 size={18} />, label: 'Historial' },
  ];

  return (
    <div
      className="w-64 min-h-screen p-6 text-white flex flex-col shrink-0"
      style={{ 
        backgroundColor: '#000080',
        background: 'linear-gradient(135deg, #000080 0%, #00004d 100%)'
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 mb-12 px-2">
        <div className="bg-white p-2.5 rounded-xl text-lg leading-none shadow-lg" style={{ color: '#000080' }}>
          🐾
        </div>
        <div>
          <h1 className="text-xl font-black leading-tight">Pegatos</h1>
          <p className="text-[8px] font-bold uppercase tracking-widest" style={{ opacity: 0.7 }}>
            Vet Clinic System
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => (
          <div
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className="flex items-center gap-3 rounded-xl cursor-pointer transition-all duration-300 px-3 py-3"
            style={{
              backgroundColor: activeTab === item.id ? 'rgba(255,255,255,0.2)' : 'transparent',
              borderLeft: activeTab === item.id ? '3px solid white' : '3px solid transparent',
            }}
            onMouseEnter={e => {
              if (activeTab !== item.id) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.08)'
            }}
            onMouseLeave={e => {
              if (activeTab !== item.id) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
            }}
          >
            <span style={{ opacity: activeTab === item.id ? 1 : 0.7 }} className="transition-opacity">
              {item.icon}
            </span>
            <span className="text-sm font-semibold" style={{ opacity: activeTab === item.id ? 1 : 0.7 }}>
              {item.label}
            </span>
          </div>
        ))}
      </nav>

      {/* Help card */}
      <div className="p-4 rounded-xl text-center mt-4 border border-white/10" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
        <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3 border border-white/20" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
          <HelpCircle size={18} style={{ opacity: 0.8 }} />
        </div>
        <p className="text-xs font-bold mb-1">¿Necesitas ayuda?</p>
        <p className="text-[11px] mb-3" style={{ opacity: 0.7 }}>
          Consulta la guía de gestión de inventario.
        </p>
        <button
          className="px-4 py-2.5 rounded-lg text-xs font-bold w-full transition duration-200 shadow-lg"
          style={{ 
            backgroundColor: 'white', 
            color: '#000080',
            fontWeight: 800
          }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '0.9')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
        >
          Centro de Ayuda
        </button>
      </div>
    </div>
  );
}