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

const ROLE_PRESETS = [
  { id: 'admin', label: 'Admin', desc: 'Akses Penuh', pass: 'CardioAdmin2026!' },
  { id: 'researcher', label: 'Researcher', desc: 'Lab & Uji TA', pass: 'Researcher2026!' },
  { id: 'viewer', label: 'Viewer', desc: 'Baca Saja', pass: 'Viewer2026!' },
];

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
    <div className="flex-1 min-h-0 h-full w-full flex flex-col bg-[#070D18] text-slate-100 overflow-y-auto">
      {/* Sleek Integrated Dark Clinical Disclaimer Strip */}
      <div className="w-full border-b border-amber-500/20 bg-[#0B1324] px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-amber-300/90 flex items-center justify-center gap-2 shrink-0 select-none">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
        <span className="truncate">
          PROTOTIPE PENELITIAN TUGAS AKHIR · DATA SIMULASI IoMT · BUKAN PERANGKAT MEDIS ATAU DIAGNOSIS KLINIS
        </span>
      </div>

      {/* Responsive Split Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Column: Clinical Branding & Telemetry Preview */}
        <div className="lg:col-span-7 relative px-6 py-8 sm:px-10 sm:py-10 lg:px-14 lg:py-12 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B162B] via-[#08101E] to-[#050A14] border-b lg:border-b-0 lg:border-r border-slate-800/80">
          {/* ECG Grid Overlay */}
          <div className="absolute inset-0 ecg-grid-dark opacity-35 pointer-events-none" />
          <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-blue-600/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 right-0 w-80 h-80 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />

          {/* Brand Header */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-500 shadow-glow-teal flex items-center justify-center text-white shrink-0">
                <MaterialIcon name="monitor_heart" size={24} filled />
              </div>
              <div>
                <div className="font-heading font-extrabold text-lg tracking-wider text-white flex items-center gap-2">
                  <span>CARDIO-EWS</span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30">
                    NON-ICU IoMT
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono">
                  Stasiun Peringatan Dini Kardiovaskular
                </p>
              </div>
            </div>
          </div>

          {/* Centerpiece Narrative & ECG Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="relative z-10 my-6 lg:my-8 max-w-xl space-y-5"
          >
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl xl:text-[34px] font-heading font-extrabold tracking-tight text-white leading-[1.2]">
                Sistem Peringatan Dini Kardiovaskular{' '}
                <span className="bg-gradient-to-r from-teal-300 to-blue-400 bg-clip-text text-transparent">
                  Berbasis IoMT
                </span>
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
                Pemantauan elektrokardiogram satu sadapan 250 Hz, deteksi dini deterministik via{' '}
                <span className="text-slate-200 font-medium">Rule Engine</span>, dan penjelasan naratif aman oleh{' '}
                <span className="text-slate-200 font-medium">Local LLM</span>.
              </p>
            </div>

            {/* 3 Capability Chips */}
            <div className="flex flex-wrap gap-2">
              {[
                { icon: 'sensors', label: 'Node ESP32 & MQTT' },
                { icon: 'rule', label: 'Rule Engine v1.0' },
                { icon: 'neurology', label: 'Ollama Air-Gapped' },
              ].map((chip) => (
                <div
                  key={chip.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-300 font-medium"
                >
                  <MaterialIcon name={chip.icon} size={15} className="text-teal-400" />
                  <span>{chip.label}</span>
                </div>
              ))}
            </div>

            {/* Live-styled Oscilloscope Vector Card */}
            <div className="p-4 rounded-2xl border border-slate-800/90 bg-[#091222]/90 backdrop-blur-md shadow-xl space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Sintesis Pan-Tompkins 250 Hz
                </span>
                <span>Lead I · 25 mm/s · 1.0 mV</span>
              </div>
              <svg
                className="w-full h-16 overflow-visible text-emerald-400"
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
          </motion.div>

          {/* Research Footer */}
          <div className="relative z-10 pt-4 border-t border-slate-800/70 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MaterialIcon name="science" size={15} className="text-teal-400" />
              <span>Tugas Akhir S1 Sistem Informasi · Ruang Pemulihan Non-ICU</span>
            </div>
            <span className="font-mono text-slate-500">v1.0.0 · 250 Hz</span>
          </div>
        </div>

        {/* Right Column: Clean Anchored Auth Card */}
        <div className="lg:col-span-5 px-6 py-8 sm:px-10 lg:px-10 flex items-center justify-center bg-[#070D18]">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="w-full max-w-[400px] rounded-2xl border border-slate-800/90 bg-[#0D1627]/95 p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div>
              <span className="text-[11px] font-mono font-bold tracking-wider text-teal-400 uppercase">
                Otentikasi Stasiun Klinis
              </span>
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-white mt-1">
                Masuk ke Sistem
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Pilih akun riset atau masukkan kredensial operator.
              </p>
            </div>

            {error && (
              <div
                id="login-error-msg"
                className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-950/40 text-rose-200 text-xs space-y-2"
              >
                <div className="flex items-start gap-2">
                  <MaterialIcon name="error" size={16} filled className="text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {onDemoLogin && (
                  <button
                    type="button"
                    onClick={() => onDemoLogin(username || 'admin')}
                    className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-[11px] transition flex items-center justify-center gap-1.5"
                  >
                    <MaterialIcon name="play_arrow" size={14} />
                    <span>Lanjut dengan Mode Demo Offline</span>
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Username Operator
                </label>
                <div className="relative">
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username"
                    className="w-full bg-[#121E33] border border-slate-700/80 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono transition"
                    required
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                    <MaterialIcon name="account_circle" size={18} />
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-[#121E33] border border-slate-700/80 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                  >
                    <MaterialIcon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                </div>
              </div>

              <button
                id="login-submit-btn"
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white font-semibold text-xs uppercase tracking-wider transition shadow-lg shadow-blue-950/50 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <MaterialIcon name="login" size={17} />
                    <span>Masuk Stasiun Monitoring</span>
                  </>
                )}
              </button>
            </form>

            {/* Compact Role Selector Pills */}
            <div className="pt-4 border-t border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-mono uppercase tracking-wider">Akun Cepat (RBAC)</span>
                <span className="text-slate-500">Klik untuk isi otomatis</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {ROLE_PRESETS.map((role) => {
                  const selected = username === role.id;
                  return (
                    <button
                      key={role.id}
                      id={`btn-quick-${role.id}`}
                      type="button"
                      onClick={() => handleQuickRole(role.id, role.pass)}
                      className={`px-2 py-2 rounded-xl border text-center transition ${
                        selected
                          ? 'border-blue-500/70 bg-blue-500/10 text-blue-300'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="text-xs font-bold">{role.label}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{role.desc}</div>
                    </button>
                  );
                })}
              </div>

              {onDemoLogin && (
                <button
                  type="button"
                  onClick={() => onDemoLogin(username || 'admin')}
                  className="w-full py-2 px-3 rounded-xl border border-slate-700/80 bg-slate-900/50 hover:bg-slate-800/80 hover:border-teal-500/50 text-slate-300 hover:text-teal-300 font-medium text-xs transition flex items-center justify-center gap-2"
                >
                  <MaterialIcon name="science" size={15} className="text-teal-400" />
                  <span>Buka Mode Demo Offline (Tanpa Backend)</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
