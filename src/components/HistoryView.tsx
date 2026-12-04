import { useMemo, useState, type MouseEvent } from 'react';
import { AREAS, type AreaType, type Submission } from '../types';
import {
  getFileIconName,
  getStatusBadgeClasses,
  triggerFileDownload,
} from '../utils/fileHelpers';

interface HistoryViewProps {
  submissions: Submission[];
  isLoading: boolean;
  onSelectSubmission: (submissionId: string) => void;
  onNavigateUpload: () => void;
}

type FilterOption = 'Todas' | AreaType;
const FILTER_OPTIONS: FilterOption[] = ['Todas', ...AREAS];

export function HistoryView({
  submissions,
  isLoading,
  onSelectSubmission,
  onNavigateUpload,
}: HistoryViewProps) {
  const [activeArea, setActiveArea] = useState<FilterOption>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  const summary = useMemo(() => {
    const total = submissions.length;
    const pendingReview = submissions.filter(
      (s) => s.status === 'Nuevo' || s.status === 'En revisión'
    ).length;
    const digitized = submissions.filter((s) => s.status === 'Digitalizado').length;
    return { total, pendingReview, digitized };
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      const areaMatch = activeArea === 'Todas' || item.area === activeArea;
      if (!areaMatch) return false;
      if (!query) return true;
      const haystack = [
        item.fileName,
        item.folio,
        item.area,
        item.description,
        item.sender,
        item.status,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [submissions, activeArea, searchQuery]);

  async function handleDownload(e: MouseEvent, submission: Submission): Promise<void> {
    e.stopPropagation();
    try {
      await triggerFileDownload(submission);
      setDownloadedId(submission.id);
      setTimeout(() => {
        setDownloadedId((current) => (current === submission.id ? null : current));
      }, 1800);
    } catch {
      // Download error handled silently if interrupted
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page title & primary action */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface text-balance">
            Historial de archivos subidos
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            Consulta los formatos recibidos por área, lee la descripción de cada proceso y
            descárgalos sin buscar en chats.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateUpload}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-120 hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            upload_file
          </span>
          <span>Subir nuevo archivo</span>
        </button>
      </section>

      {/* Glanceable summary strip */}
      <section aria-label="Resumen de envíos" className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <article className="bg-light-surface-container-low rounded-lg p-gutter-md border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Total recibidos
            </span>
            <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {summary.total}
            </span>
          </div>
          <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
            inventory_2
          </span>
        </article>

        <article className="bg-light-surface-container-low rounded-lg p-gutter-md border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Por revisar
            </span>
            <span className="font-headline text-headline-lg text-light-secondary tabular-nums">
              {summary.pendingReview}
            </span>
          </div>
          <span className="material-symbols-outlined text-[24px] text-accent" aria-hidden="true">
            pending_actions
          </span>
        </article>

        <article className="bg-light-surface-container-low rounded-lg p-gutter-md border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Digitalizados
            </span>
            <span className="font-headline text-headline-lg text-light-primary tabular-nums">
              {summary.digitized}
            </span>
          </div>
          <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
            task_alt
          </span>
        </article>
      </section>

      {/* Main list card */}
      <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-md sm:p-gutter-lg shadow-lg flex flex-col gap-gutter-lg">
        {/* Filter & search bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md border-b border-light-outline-variant/60 pb-gutter-md">
          <div
            className="flex flex-wrap items-center gap-gutter-xs sm:gap-gutter-sm"
            role="group"
            aria-label="Filtrar por área"
          >
            {FILTER_OPTIONS.map((area) => {
              const isSelected = activeArea === area;
              return (
                <button
                  key={area}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveArea(area)}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full border font-label text-label-md transition-colors duration-120 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isSelected
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container hover:border-light-primary'
                  }`}
                >
                  <span>{area}</span>
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <label className="relative flex items-center w-full lg:w-72 shrink-0">
            <span className="sr-only">Buscar por archivo o descripción</span>
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar archivo o descripción..."
              className="w-full pl-9 pr-3 py-2 rounded bg-light-surface-container-low text-light-on-surface placeholder:text-light-on-surface-variant/70 border border-light-outline-variant font-body text-body-md transition-colors duration-120 focus:outline-none focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
            {isLoading
              ? 'Cargando archivos...'
              : filteredSubmissions.length === 1
                ? 'Mostrando 1 archivo'
                : `Mostrando ${filteredSubmissions.length} archivos`}
          </span>
        </div>

        {/* Loading skeleton */}
        {isLoading ? (
          <div className="flex flex-col gap-gutter-md">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
        ) : filteredSubmissions.length > 0 ? (
          <div className="flex flex-col gap-gutter-md">
            {filteredSubmissions.map((item) => {
              const isDownloaded = downloadedId === item.id;
              return (
                <article
                  key={item.id}
                  onClick={() => onSelectSubmission(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectSubmission(item.id);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Ver detalle de ${item.fileName}`}
                  className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md cursor-pointer transition-colors duration-120 hover:bg-light-surface-container/70 hover:border-light-outline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent text-left"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {getFileIconName(item.fileName)}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-title text-title-md text-light-on-surface truncate">
                          {item.fileName}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${getStatusBadgeClasses(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                        {item.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                        <span className="font-label text-label-md text-light-primary">
                          {item.area}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {item.folio}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {item.fileSizeLabel}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          {item.sender} · {item.submittedDateShort}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleDownload(e, item)}
                    className="w-full lg:w-auto inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg transition-colors duration-120 hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {isDownloaded ? 'check' : 'download'}
                    </span>
                    <span>{isDownloaded ? 'Descargado' : 'Descargar'}</span>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center text-center gap-gutter-sm py-gutter-xl">
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
              aria-hidden="true"
            >
              folder_off
            </span>
            <p className="font-title text-title-md text-light-on-surface">
              No hay archivos que coincidan con ese filtro
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Prueba eligiendo otra área o limpiando el texto de búsqueda.
            </p>
            {(activeArea !== 'Todas' || searchQuery.trim().length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setActiveArea('Todas');
                  setSearchQuery('');
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-primary hover:bg-light-surface-container"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
