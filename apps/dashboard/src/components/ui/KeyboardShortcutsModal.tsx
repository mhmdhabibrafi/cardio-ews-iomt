'use client';

import React, { useEffect } from 'react';
import { MaterialIcon } from './MaterialIcon';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Space', desc: 'Jeda / Lanjutkan visual osiloskop gelombang ECG' },
    { key: 'M', desc: 'Bungkam / Aktifkan audio QRS beep & alarm' },
    { key: 'A', desc: 'Acknowledge peringatan klinis aktif' },
    { key: '1', desc: 'Buka Live Patient Monitoring' },
    { key: '2', desc: 'Buka Cardiovascular Overview' },
    { key: '3', desc: 'Buka Alert Management' },
    { key: '4', desc: 'Buka Simulation Controls' },
    { key: '5', desc: 'Buka Experiment Lab' },
    { key: '6', desc: 'Buka Research Analytics' },
    { key: '7', desc: 'Buka Research Reports & Exports' },
    { key: '?', desc: 'Buka panduan pintasan tombol ini' },
    { key: 'Esc', desc: 'Tutup jendela dialog / modal' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#111C2E] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
              <MaterialIcon name="keyboard" size={20} />
            </div>
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
                Pintasan Papan Ketik (Hotkeys)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Akses cepat fungsi stasiun pemantauan klinis
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {shortcuts.map((sc, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 text-xs"
            >
              <span className="text-slate-700 dark:text-slate-300 font-medium">{sc.desc}</span>
              <kbd className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-900 dark:text-white shadow-soft-sm text-[11px]">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
