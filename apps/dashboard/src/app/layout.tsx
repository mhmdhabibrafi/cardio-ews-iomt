import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cardio-EWS | IoMT Cardiovascular Early Warning System Prototype',
  description: 'Sistem Pendukung Peringatan Dini Kardiovaskular Berbasis Simulasi IoMT dengan Integrasi ECG, Rule Engine, dan Local LLM',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        {/* Permanent Clinical Disclaimer Banner */}
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-300 text-xs py-1.5 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          <span>PROTOTIPE PENELITIAN. DATA SIMULASI IoMT. BUKAN PERANGKAT MEDIS RESMI ATAU DIAGNOSIS KLINIS.</span>
        </div>
        <div className="flex-1 flex flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
