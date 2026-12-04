/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileDetailView } from './components/FileDetailView';
import { HistoryView } from './components/HistoryView';
import { PortalShell, type ActiveRoute } from './components/PortalShell';
import { UploadPortalView } from './components/UploadPortalView';
import { UploadSuccessView } from './components/UploadSuccessView';
import type { Submission } from './types';

function parseHashRoute(): { route: ActiveRoute; id?: string } {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'historial') return { route: 'history' };
  if (hash.startsWith('archivo/')) {
    return { route: 'detail', id: decodeURIComponent(hash.slice('archivo/'.length)) };
  }
  if (hash.startsWith('enviado/')) {
    return { route: 'success', id: decodeURIComponent(hash.slice('enviado/'.length)) };
  }
  return { route: 'upload' };
}

export default function App() {
  const initial = parseHashRoute();
  const [route, setRoute] = useState<ActiveRoute>(initial.route);
  const [selectedId, setSelectedId] = useState<string | null>(initial.id ?? null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoadError('');
      const response = await fetch('/api/submissions');
      if (!response.ok) {
        throw new Error('No se pudo cargar el historial de archivos.');
      }
      const data = (await response.json()) as { submissions: Submission[] };
      setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Error cargando los datos del portal.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setSelectedId(parsed.id ?? null);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    switch (route) {
      case 'upload':
        document.title = 'Portal de Carga — Trans Services A & B';
        break;
      case 'success':
        document.title = 'Estado de Carga Exitosa — Trans Services A & B';
        break;
      case 'history':
        document.title = 'Historial de Archivos Subidos — Trans Services A & B';
        break;
      case 'detail':
        document.title = 'Detalle de Archivo — Trans Services A & B';
        break;
    }
  }, [route]);

  const navigateTo = useCallback((nextRoute: ActiveRoute, id?: string) => {
    setRoute(nextRoute);
    setSelectedId(id ?? null);
    if (nextRoute === 'upload') {
      window.location.hash = '';
    } else if (nextRoute === 'history') {
      window.location.hash = 'historial';
    } else if (nextRoute === 'detail' && id) {
      window.location.hash = `archivo/${encodeURIComponent(id)}`;
    } else if (nextRoute === 'success' && id) {
      window.location.hash = `enviado/${encodeURIComponent(id)}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeSubmission = useMemo(() => {
    if (!selectedId) return null;
    return (
      submissions.find((s) => s.id === selectedId || s.folio === selectedId) ?? null
    );
  }, [submissions, selectedId]);

  function handleUploadSuccess(created: Submission): void {
    setSubmissions((prev) => [created, ...prev.filter((s) => s.id !== created.id)]);
    navigateTo('success', created.id);
  }

  function handleSubmissionUpdated(updated: Submission): void {
    setSubmissions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  return (
    <PortalShell
      activeRoute={route}
      totalCount={submissions.length}
      onNavigate={(target) => navigateTo(target)}
    >
      {loadError && route === 'history' && (
        <div
          role="alert"
          className="mb-gutter-md flex items-center justify-between gap-gutter-sm px-gutter-md py-3 rounded bg-light-error-container text-light-on-error-container"
        >
          <span className="font-body text-body-md">{loadError}</span>
          <button
            type="button"
            onClick={fetchSubmissions}
            className="font-label text-label-md underline shrink-0"
          >
            Reintentar
          </button>
        </div>
      )}

      {route === 'upload' && <UploadPortalView onSuccess={handleUploadSuccess} />}

      {route === 'success' && activeSubmission && (
        <UploadSuccessView
          submission={activeSubmission}
          onUploadAnother={() => navigateTo('upload')}
          onViewDetail={(id) => navigateTo('detail', id)}
        />
      )}

      {route === 'success' && !activeSubmission && !isLoading && (
        <UploadPortalView onSuccess={handleUploadSuccess} />
      )}

      {route === 'history' && (
        <HistoryView
          submissions={submissions}
          isLoading={isLoading}
          onSelectSubmission={(id) => navigateTo('detail', id)}
          onNavigateUpload={() => navigateTo('upload')}
        />
      )}

      {route === 'detail' && activeSubmission && (
        <FileDetailView
          submission={activeSubmission}
          onBack={() => navigateTo('history')}
          onSubmissionUpdated={handleSubmissionUpdated}
        />
      )}

      {route === 'detail' && !activeSubmission && !isLoading && (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-gutter-md py-gutter-xl">
          <span className="material-symbols-outlined text-[36px] text-light-on-surface-variant">
            find_in_page
          </span>
          <h1 className="font-headline text-headline-sm text-light-on-surface">
            No encontramos ese archivo en el historial
          </h1>
          <button
            type="button"
            onClick={() => navigateTo('history')}
            className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            Volver al historial
          </button>
        </div>
      )}
    </PortalShell>
  );
}
