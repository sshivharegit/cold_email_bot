import React, { useState } from 'react';
import { Mail, Bot, Sun, Moon, Monitor, LogOut, User, ArrowLeft } from 'lucide-react';

interface HeaderProps {
  theme?: 'light' | 'dark' | 'system';
  onChangeTheme?: (t: 'light' | 'dark' | 'system') => void;
  user?: { email: string; full_name: string } | null;
  onLogout?: () => void;
  onGoBack?: () => void;
  showBackButton?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ 
  theme = 'system', 
  onChangeTheme, 
  user, 
  onLogout, 
  onGoBack, 
  showBackButton = false 
}) => {
  const [open, setOpen] = useState(false);

  const ThemeOption: React.FC<{ id: 'light'|'dark'|'system'; label: string; Icon: any }>= ({ id, label, Icon }) => (
    <button
      onClick={() => { onChangeTheme && onChangeTheme(id); setOpen(false); }}
      className={`w-full flex items-center space-x-2 px-3 py-2 rounded text-sm hover:bg-gray-100 dark:hover:bg-gray-800 ${theme === id ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-200'}`}
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );



  return (
    <header className="bg-white/80 dark:bg-gray-950/80 backdrop-blur shadow-sm border-b border-gray-200 dark:border-gray-800 sticky top-0 z-30">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
                    {showBackButton && (
          <button
            onClick={onGoBack}
            className="flex items-center space-x-2 px-3 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            title="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
        )}
            <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-lg">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">IceBreaker AI</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">Automated email campaigns</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {user && (
              <div className="hidden sm:flex items-center space-x-3">
                <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                  <User className="w-4 h-4" />
                  <span>{user.full_name}</span>
                </div>
                <button
                  onClick={onLogout}
                  className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
            <div className="relative">
              <button
                aria-label="Theme selector"
                onClick={() => setOpen(v => !v)}
                className="w-10 h-10 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {theme === 'dark' ? <Moon className="w-5 h-5" /> : theme === 'light' ? <Sun className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
              </button>
              {open && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-2">
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400">Theme</div>
                  <ThemeOption id="light" label="Light" Icon={Sun} />
                  <ThemeOption id="dark" label="Dark" Icon={Moon} />
                  <ThemeOption id="system" label="System" Icon={Monitor} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};