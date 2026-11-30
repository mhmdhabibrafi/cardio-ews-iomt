'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { MaterialIcon } from './MaterialIcon';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextType {
  showToast: (title: string, message?: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
});

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((title: string, message?: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Portal Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isWarning = toast.type === 'warning';
          const isSuccess = toast.type === 'success';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto p-4 rounded-2xl border shadow-xl backdrop-blur-md flex items-start gap-3 transition-all transform animate-in slide-in-from-bottom-3 duration-200 ${
                isError
                  ? 'bg-rose-950/90 border-rose-700/80 text-rose-100'
                  : isWarning
                  ? 'bg-amber-950/90 border-amber-700/80 text-amber-100'
                  : isSuccess
                  ? 'bg-emerald-950/90 border-emerald-700/80 text-emerald-100'
                  : 'bg-slate-900/90 border-slate-700/80 text-slate-100'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl shrink-0 ${
                  isError
                    ? 'bg-rose-600 text-white'
                    : isWarning
                    ? 'bg-amber-600 text-white'
                    : isSuccess
                    ? 'bg-emerald-600 text-white'
                    : 'bg-brand-600 text-white'
                }`}
              >
                <MaterialIcon
                  name={
                    isError
                      ? 'error'
                      : isWarning
                      ? 'warning'
                      : isSuccess
                      ? 'check_circle'
                      : 'info'
                  }
                  size={16}
                  filled
                />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <div className="font-heading font-bold text-xs leading-tight">
                  {toast.title}
                </div>
                {toast.message && (
                  <div className="text-[11px] opacity-80 mt-0.5 leading-relaxed font-sans">
                    {toast.message}
                  </div>
                )}
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="text-white/60 hover:text-white transition p-1 -mr-1 -mt-1 rounded-lg"
              >
                <MaterialIcon name="close" size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
