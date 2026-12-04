import { useState, type ReactNode } from 'react';

export type ActiveRoute = 'upload' | 'success' | 'history' | 'detail';

interface PortalShellProps {
  activeRoute: ActiveRoute;
  totalCount: number;
  onNavigate: (route: 'upload' | 'history') => void;
  children: ReactNode;
}

const STITCH_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBnO9wscayjD1TKmdWy5YruxxUkkzNok9G2Ix9SzcahMN53DKyCeh9HHLSSmc192Mo1yF2DxiPh2jOJuccaFOtpPvOJwWFVYET-JZlkOJeIy0Q93tdX3lx4yklJcUeF-A0-GWhUuffw6M1RdEoxq6MinxmYm6UA42lTkK3BAgHSoUssViyjtf5cPhTvJ_qR_HcXX8nUir0vDvhteOnuK9cGpq91Th9Fs6oOxfN0o3-NcSyuaDk4HFZP4PDe';

export function PortalShell({
  activeRoute,
  totalCount,
  onNavigate,
  children,
}: PortalShellProps) {
  const [logoError, setLogoError] = useState(false);

  const isUploadSection = activeRoute === 'upload' || activeRoute === 'success';
  const isHistorySection = activeRoute === 'history' || activeRoute === 'detail';

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface text-light-on-surface">
      <header className="w-full border-b border-light-outline-variant/60 bg-light-surface-container-lowest/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-[1120px] mx-auto px-gutter-md sm:px-gutter-lg py-3 flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded shrink-0"
          >
            {!logoError ? (
              <img
                src={STITCH_LOGO_URL}
                alt="Logo Trans Services A & B"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-10 w-auto object-contain"
              />
            ) : (
              <div className="h-10 w-10 rounded bg-light-primary text-light-on-primary flex items-center justify-center font-display font-bold text-sm">
                TS
              </div>
            )}
            <div className="hidden sm:flex flex-col">
              <span className="font-label text-label-lg text-light-on-surface whitespace-nowrap">
                Trans Services A &amp; B
              </span>
              <span className="font-label text-label-md text-light-on-surface-variant whitespace-nowrap">
                Recepción de formatos y automatización
              </span>
            </div>
          </button>

          <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isUploadSection
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                upload_file
              </span>
              <span>Subir formato</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isHistorySection
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                folder_managed
              </span>
              <span>Historial</span>
              <span
                className={`font-mono text-mono-sm tabular-nums ${
                  isHistorySection ? 'text-light-on-primary/85' : 'text-light-on-surface-variant'
                }`}
              >
                ({totalCount})
              </span>
            </button>
          </nav>

          <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant shrink-0">
            <span className="material-symbols-outlined text-[16px] text-light-primary" aria-hidden="true">
              terminal
            </span>
            <span className="font-label text-label-md text-light-on-surface whitespace-nowrap">
              Canal directo a Desarrollo
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg lg:py-section flex flex-col">
        {children}
      </main>

      <footer className="w-full py-gutter-md px-gutter-md sm:px-gutter-lg border-t border-light-outline-variant/40">
        <div className="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-gutter-xs text-center sm:text-left">
          <span className="font-label text-label-md text-light-on-surface-variant">
            Cooperativa de Transportes y Servicios A &amp; B
          </span>
          <span className="font-label text-label-md text-light-on-surface-variant">
            Automatización y Digitalización Interna
          </span>
        </div>
      </footer>
    </div>
  );
}
