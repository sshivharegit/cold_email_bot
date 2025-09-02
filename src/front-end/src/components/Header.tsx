import React, { useState } from 'react';
import { Mail, Bot, Sun, Moon, Monitor, Image as ImageIcon, Palette } from 'lucide-react';

interface HeaderProps {
  theme?: 'light' | 'dark' | 'system';
  onChangeTheme?: (t: 'light' | 'dark' | 'system') => void;
  background?: string; // e.g., 'none' | preset name | image url
  onChangeBackground?: (b: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ theme = 'system', onChangeTheme, background = 'none', onChangeBackground }) => {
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

  const BgThumb: React.FC<{ id: string; label: string; style?: React.CSSProperties }>= ({ id, label, style }) => (
    <button
      onClick={() => { onChangeBackground && onChangeBackground(id); setOpen(false); }}
      className={`flex items-center space-x-2 w-full px-3 py-2 rounded text-sm hover:bg-gray-100 dark:hover:bg-gray-800 ${background === id ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-200'}`}
    >
      <div className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-700" style={style} />
      <span>{label}</span>
    </button>
  );

  return (
    <header className="bg-white/80 dark:bg-gray-950/80 backdrop-blur shadow-sm border-b border-gray-200 dark:border-gray-800 sticky top-0 z-30">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-lg">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">IceBreaker AI</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">Automated email campaigns</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
              <Mail className="w-4 h-4" />
              <span>Ready to send</span>
            </div>
            <div className="relative">
              <button
                aria-label="Theme and background"
                onClick={() => setOpen(v => !v)}
                className="w-10 h-10 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {theme === 'dark' ? <Moon className="w-5 h-5" /> : theme === 'light' ? <Sun className="w-5 h-5" /> : <Palette className="w-5 h-5" />}
              </button>
              {open && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg p-2">
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400">Theme</div>
                  <ThemeOption id="light" label="Light" Icon={Sun} />
                  <ThemeOption id="dark" label="Dark" Icon={Moon} />
                  <ThemeOption id="system" label="System" Icon={Monitor} />
                  <div className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400 mt-2">Background</div>
                  <BgThumb id="none" label="None" style={{ background: 'linear-gradient(135deg,#f8fafc,#e2e8f0)' }} />
                  <BgThumb id="grid" label="Subtle grid" style={{ background: 'linear-gradient(0deg,transparent 24%,rgba(0,0,0,0.04) 25%,rgba(0,0,0,0.04) 26%,transparent 27%,transparent 74%,rgba(0,0,0,0.04) 75%,rgba(0,0,0,0.04) 76%,transparent 77%),linear-gradient(90deg,transparent 24%,rgba(0,0,0,0.04) 25%,rgba(0,0,0,0.04) 26%,transparent 27%,transparent 74%,rgba(0,0,0,0.04) 75%,rgba(0,0,0,0.04) 76%,transparent 77%)', backgroundSize: '20px 20px', backgroundColor: 'white' }} />
                  <BgThumb id="gradient" label="Blue gradient" style={{ background: 'linear-gradient(135deg,#dbeafe,#f5f3ff)' }} />
                  <BgThumb id="img1" label="Mountains (image)" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=200&auto=format&fit=crop)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
                  <BgThumb id="img2" label="Abstract (image)" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1526318472351-c75fcf070305?q=80&w=200&auto=format&fit=crop)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
                  <div className="flex items-center space-x-2 px-2 pt-2 text-xs text-gray-500 dark:text-gray-400">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Images load from Unsplash</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};