import React from 'react';
import { Home, UserCheck, Layers, ChevronLeft, ChevronRight } from 'lucide-react';

interface SidebarProps {
  mode: 'home' | 'single' | 'batch';
  onChange: (m: 'home' | 'single' | 'batch') => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mode, onChange, collapsed = false, onToggleCollapse }) => {
  const Item: React.FC<{ id: 'home' | 'single' | 'batch'; label: string; Icon: any }>= ({ id, label, Icon }) => (
    <button
      onClick={() => onChange(id)}
      title={label}
      className={`w-full flex items-center justify-start space-x-3 text-left px-3 py-2 rounded-lg mb-1 transition-colors ${
        mode === id ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      <Icon className="w-5 h-5" />
      {!collapsed && <span>{label}</span>}
    </button>
  );

  return (
    <aside className={`${collapsed ? 'w-16' : 'w-56'} p-3 border-r bg-white relative`}>
      <div className={`flex items-center ${collapsed ? 'justify-start' : 'justify-between'} mb-3`}>
        {!collapsed && <div className="text-sm font-semibold text-gray-500">Navigation</div>}
        <button
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
          className={`p-1 rounded hover:bg-gray-100 ${collapsed ? '' : 'ml-2'}`}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
      <Item id="home" label="Home" Icon={Home} />
      <Item id="single" label="Single" Icon={UserCheck} />
      <Item id="batch" label="Batch" Icon={Layers} />
    </aside>
  );
};
