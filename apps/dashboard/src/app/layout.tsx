import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/components/ui/ToastNotification';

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
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Roboto+Mono:wght@400;500;600;700&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased h-screen overflow-hidden bg-[#F7F9FC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
        <ThemeProvider>
          <ToastProvider>
            {/* Permanent Clinical Disclaimer Banner */}
            <div className="bg-amber-500/10 dark:bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs py-1.5 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-2 select-none z-50 shrink-0">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse"></span>
              <span>PROTOTIPE PENELITIAN. DATA SIMULASI IoMT. BUKAN PERANGKAT MEDIS RESMI ATAU DIAGNOSIS KLINIS.</span>
            </div>
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              {children}
            </div>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
