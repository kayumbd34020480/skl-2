
import React from 'react';
import { User } from '../types';

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ user, onLogout, children }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="bg-indigo-600 p-1.5 sm:p-2 rounded-lg shadow-sm">
                <svg className="w-5 h-5 sm:w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="text-lg sm:text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600 tracking-tight">
                SKL Tech Zone
              </span>
            </div>

            {user && (
              <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden xs:flex flex-col items-end">
                  <span className="text-xs sm:text-sm font-black text-slate-900 leading-none">{user.fullName}</span>
                  <span className="text-[10px] text-slate-500 capitalize font-bold">{user.role}</span>
                </div>
                <button
                  onClick={onLogout}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-sm font-black text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-all active:scale-95 border border-red-100/50"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>
      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
      <footer className="py-6 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest border-t border-slate-100 bg-white">
        © {new Date().getFullYear()} SKL TECH ZONE MANAGEMENT
      </footer>
    </div>
  );
};

export default Layout;
