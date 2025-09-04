import React from 'react';
import { Home, UserCheck, Layers, Settings as SettingsIcon, ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';

interface SidebarProps {
  mode: 'home' | 'single' | 'batch' | 'settings' | 'review';
  onChange: (m: 'home' | 'single' | 'batch' | 'settings' | 'review') => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mode, onChange, collapsed = false, onToggleCollapse }) => {
  const Item: React.FC<{ id: 'home' | 'single' | 'batch' | 'settings' | 'review'; label: string; Icon: any }>= ({ id, label, Icon }) => (
    <button
      onClick={() => onChange(id)}
      title={label}
      className={`w-full flex items-center justify-start space-x-3 text-left px-3 py-2 rounded-lg mb-1 transition-colors ${
        mode === id ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800'
      }`}
    >
      <Icon className="w-5 h-5" />
      {!collapsed && <span>{label}</span>}
    </button>
  );

  return (
    <aside className={`${collapsed ? 'w-16' : 'w-56'} p-3 border-r bg-white relative dark:bg-gray-950 dark:border-gray-800`}>
      <div className={`flex items-center ${collapsed ? 'justify-start' : 'justify-between'} mb-3`}>
        {!collapsed && <div className="text-sm font-semibold text-gray-500 dark:text-gray-400">Navigation</div>}
        <button
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
          className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 ${collapsed ? '' : 'ml-2'}`}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Theme controls moved to Header */}

      <Item id="home" label="Home" Icon={Home} />
      <Item id="single" label="Single" Icon={UserCheck} />
      <Item id="batch" label="Batch" Icon={Layers} />
      <Item id="review" label="Review" Icon={MessageSquare} />
      <Item id="settings" label="Settings" Icon={SettingsIcon} />
    </aside>
  );
};
