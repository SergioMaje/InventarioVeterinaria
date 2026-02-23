// components/Sidebar.tsx
import { LayoutDashboard, Package, Users, Calendar, BarChart3, HelpCircle } from 'lucide-react';

export default function Sidebar() {
  const menuItems = [
    { icon: <LayoutDashboard size={18} />, label: 'Dashboard', active: false },
    { icon: <Package size={18} />, label: 'Inventario', active: true },
    { icon: <Users size={18} />, label: 'Pacientes', active: false },
    { icon: <Calendar size={18} />, label: 'Citas', active: false },
    { icon: <BarChart3 size={18} />, label: 'Reportes', active: false },
  ];

  return (
    <div
      className="w-56 min-h-screen p-5 text-white flex flex-col shrink-0"
      style={{ backgroundColor: '#000080' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10 px-1">
        <div className="bg-white p-2 rounded-xl text-lg leading-none" style={{ color: '#000080' }}>
          🐾
        </div>
        <div>
          <h1 className="text-lg font-black leading-tight">Pegatos</h1>
          <p className="text-[9px] font-semibold uppercase tracking-widest" style={{ opacity: 0.5 }}>
            VET CLINIC
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {menuItems.map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-xl cursor-pointer transition-all duration-200"
            style={{
              backgroundColor: item.active ? 'rgba(255,255,255,0.15)' : 'transparent',
              borderLeft: item.active ? '4px solid white' : '4px solid transparent',
              padding: '10px 12px',
            }}
            onMouseEnter={e => {
              if (!item.active) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.1)'
            }}
            onMouseLeave={e => {
              if (!item.active) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
            }}
          >
            <span style={{ opacity: item.active ? 1 : 0.6 }}>{item.icon}</span>
            <span className="text-sm font-semibold" style={{ opacity: item.active ? 1 : 0.6 }}>
              {item.label}
            </span>
          </div>
        ))}
      </nav>

      {/* Help card */}
      <div className="p-4 rounded-2xl text-center mt-4" style={{ backgroundColor: 'rgba(30, 30, 120, 0.5)' }}>
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center mx-auto mb-2"
          style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
        >
          <HelpCircle size={16} style={{ opacity: 0.7 }} />
        </div>
        <p className="text-xs font-semibold mb-1">Need help?</p>
        <p className="text-[10px] mb-3" style={{ opacity: 0.5 }}>
          Check our documentation for inventory management guides.
        </p>
        <button
          className="px-4 py-2 rounded-lg text-xs font-black w-full transition"
          style={{ backgroundColor: 'white', color: '#000080' }}
          onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f0f4ff')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'white')}
        >
          Support Center
        </button>
      </div>
    </div>
  );
}