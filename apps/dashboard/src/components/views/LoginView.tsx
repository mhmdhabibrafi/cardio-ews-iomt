'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MaterialIcon } from '../ui/MaterialIcon';

interface LoginViewProps {
  onLogin: (credentials: { username: string; password: string }) => Promise<void>;
  onDemoLogin?: (role: string) => void;
  error?: string | null;
  isLoading?: boolean;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onDemoLogin,
  error,
  isLoading = false,
}) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('CardioAdmin2026!');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin({ username, password });
  };

  const handleQuickRole = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="flex-1 min-h-0 h-full w-full flex flex-col lg:flex-row bg-[#080E1A] text-slate-100 overflow-y-auto">
      {/* Left Column: Brand & Medical Command Center Abstract Graphic */}
      <div className="relative flex-1 p-8 sm:p-12 lg:p-16 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1528] via-[#08101E] to-[#050A14] border-b lg:border-b-0 lg:border-r border-slate-800/80">
        {/* Subtle Background ECG Grid Graphic */}
        <div className="absolute inset-0 ecg-grid-dark opacity-40 pointer-events-none" />

        {/* Ambient Glow Orbs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-brand-600/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />

        {/* Top: Logo & System Classification */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 to-teal-500 p-0.5 shadow-glow-teal flex items-center justify-center text-white">
              <MaterialIcon name="monitor_heart" size={26} filled />
            </div>
            <div>
              <div className="font-heading font-extrabold text-xl tracking-wider text-white flex items-center gap-2">
                <span>CARDIO-EWS</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  CLINICAL SUITE
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono tracking-tight">
                IoMT Medical Early Warning Station
              </p>
            </div>
          </div>
        </div>

        {/* Middle: Editorial Narrative & Visual Oscilloscope Graphic */}
        <div className="relative z-10 my-10 max-w-lg space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight text-white leading-tight">
              Sistem Pendukung Peringatan Dini Kardiovaskular Berbasis IoMT
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed font-sans">
              Integrasi elektrokardiogram satu sadapan kontinu, inferensi tanda vital waktu-nyata,
              mesin aturan deterministik, dan kecerdasan buatan lokal berpelindung data.
            </p>
          </motion.div>

          {/* Minimalist Waveform SVG Vector */}
          <div className="p-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md shadow-soft-lg space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Sintesis Pan-Tompkins 250 Hz
              </span>
              <span>Lead I &bull; 1.0 mV/cm</span>
            </div>
            <svg
              className="w-full h-20 overflow-visible text-emerald-400"
              viewBox="0 0 500 80"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M0,40 L60,40 L70,38 L75,40 L90,40 L100,43 L105,40 L115,40 L120,40 L125,48 L130,5 L138,72 L144,35 L148,40 L170,40 L180,32 L200,32 L210,40 L260,40 L270,38 L275,40 L290,40 L300,43 L305,40 L315,40 L320,40 L325,48 L330,5 L338,72 L344,35 L348,40 L370,40 L380,32 L400,32 L410,40 L500,40"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Bottom: Research Protocol Notice */}
        <div className="relative z-10 pt-4 border-t border-slate-800/60 text-xs text-slate-400 flex items-center gap-2">
          <MaterialIcon name="science" size={16} className="text-teal-400" />
          <span>Prototipe Penelitian Tugas Akhir S1 Sistem Informasi &bull; 100% Data Sintetis</span>
        </div>
      </div>

      {/* Right Column: Premium Authentication Card */}
      <div className="w-full lg:w-[480px] xl:w-[520px] p-8 sm:p-12 lg:p-14 flex flex-col justify-center bg-[#0B1220] relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="max-w-md w-full mx-auto space-y-6"
        >
          <div>
            <span className="text-xs font-mono font-bold tracking-wider text-brand-400 uppercase">
              Clinical Command Station
            </span>
            <h3 className="text-2xl font-heading font-extrabold text-white mt-1">
              Masuk ke Sistem
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Gunakan kredensial terotentikasi untuk mengakses stasiun monitoring pasien virtual.
            </p>
          </div>

          {/* Error Message & Offline Fallback Suggestion */}
          {error && (
            <motion.div
              id="login-error-msg"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl border border-rose-500/40 bg-rose-950/40 text-rose-300 text-xs flex flex-col gap-2.5 font-medium"
            >
              <div className="flex items-center gap-2.5">
                <MaterialIcon name="error" size={18} filled className="text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
              {onDemoLogin && (
                <div className="pt-2 border-t border-rose-800/60 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-rose-200">Ingin menguji tanpa backend?</span>
                  <button
                    type="button"
                    onClick={() => onDemoLogin('admin')}
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] transition shadow-soft flex items-center gap-1.5"
                  >
                    <MaterialIcon name="play_arrow" size={14} />
                    <span>Buka Mode Demo</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 font-sans">
                Username Operator
              </label>
              <div className="relative">
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username..."
                  className="w-full bg-[#111C2E] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 font-mono transition"
                  required
                />
                <div className="absolute right-3 top-2.5 text-slate-400 pointer-events-none">
                  <MaterialIcon name="account_circle" size={18} />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300 font-sans">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-brand-400 hover:text-brand-300 font-medium"
                >
                  {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#111C2E] border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 font-mono transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                >
                  <MaterialIcon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold text-xs uppercase tracking-wider transition shadow-soft-md shadow-brand-900/40 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <MaterialIcon name="login" size={18} />
                  <span>Masuk ke Stasiun Monitoring</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Role Selection Buttons */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
              Pilih Role Akun Riset Cepat:
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                id="btn-quick-admin"
                type="button"
                onClick={() => handleQuickRole('admin', 'CardioAdmin2026!')}
                className="p-2.5 rounded-xl border border-slate-700/80 bg-slate-900/60 hover:bg-slate-800 hover:border-brand-500 text-center transition group"
              >
                <div className="text-xs font-bold text-slate-200 group-hover:text-brand-400">Admin</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">Akses Penuh</div>
              </button>

              <button
                id="btn-quick-researcher"
                type="button"
                onClick={() => handleQuickRole('researcher', 'Researcher2026!')}
                className="p-2.5 rounded-xl border border-slate-700/80 bg-slate-900/60 hover:bg-slate-800 hover:border-teal-500 text-center transition group"
              >
                <div className="text-xs font-bold text-slate-200 group-hover:text-teal-400">Researcher</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">Eksperimen</div>
              </button>

              <button
                id="btn-quick-viewer"
                type="button"
                onClick={() => handleQuickRole('viewer', 'Viewer2026!')}
                className="p-2.5 rounded-xl border border-slate-700/80 bg-slate-900/60 hover:bg-slate-800 hover:border-blue-500 text-center transition group"
              >
                <div className="text-xs font-bold text-slate-200 group-hover:text-blue-400">Viewer</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">Read-Only</div>
              </button>
            </div>

            {onDemoLogin && (
              <button
                type="button"
                onClick={() => onDemoLogin(username || 'admin')}
                className="w-full mt-3 py-2.5 px-4 rounded-xl border border-teal-500/40 bg-teal-950/30 hover:bg-teal-900/40 text-teal-300 font-semibold text-xs transition shadow-soft flex items-center justify-center gap-2 group"
              >
                <MaterialIcon name="science" size={16} className="text-teal-400 group-hover:rotate-12 transition-transform" />
                <span>Masuk Mode Demonstrasi Offline (Tanpa Perlu Backend API)</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
