import { useState, type FormEvent } from 'react';
import { STATUSES, type Submission, type SubmissionStatus } from '../types';
import {
  getFileIconName,
  getStatusBadgeClasses,
  triggerFileDownload,
} from '../utils/fileHelpers';

interface FileDetailViewProps {
  submission: Submission;
  onBack: () => void;
  onSubmissionUpdated: (updated: Submission) => void;
}

export function FileDetailView({
  submission,
  onBack,
  onSubmissionUpdated,
}: FileDetailViewProps) {
  const [downloaded, setDownloaded] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [actionError, setActionError] = useState('');

  async function handleDownload(): Promise<void> {
    try {
      await triggerFileDownload(submission);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 1800);
    } catch {
      setActionError('No se pudo descargar el archivo en este momento.');
    }
  }

  async function handleStatusChange(nextStatus: SubmissionStatus): Promise<void> {
    if (nextStatus === submission.status || isUpdatingStatus) return;
    setActionError('');
    setIsUpdatingStatus(true);
    try {
      const response = await fetch(`/api/submissions/${encodeURIComponent(submission.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json()) as { submission?: Submission; error?: string };
      if (!response.ok || !data.submission) {
        throw new Error(data.error || 'No se pudo actualizar el estado.');
      }
      onSubmissionUpdated(data.submission);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Error al actualizar el estado.');
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  async function handleAddNote(e: FormEvent): Promise<void> {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed || isSavingNote) return;
    setActionError('');
    setIsSavingNote(true);
    try {
      const response = await fetch(
        `/api/submissions/${encodeURIComponent(submission.id)}/notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: trimmed }),
        }
      );
      const data = (await response.json()) as { submission?: Submission; error?: string };
      if (!response.ok || !data.submission) {
        throw new Error(data.error || 'No se pudo guardar la nota.');
      }
      onSubmissionUpdated(data.submission);
      setNoteInput('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Error al guardar la nota.');
    } finally {
      setIsSavingNote(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Contextual back link */}
      <nav aria-label="Navegación de regreso">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Volver al historial</span>
        </button>
      </nav>

      {/* Responsive 2-column detail layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left column: File details & area description */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-lg sm:p-gutter-xl shadow-lg flex flex-col gap-gutter-lg">
            {/* File identity header */}
            <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-gutter-md border-b border-light-outline-variant/60 pb-gutter-md">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    {getFileIconName(submission.fileName)}
                  </span>
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      {submission.folio}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${getStatusBadgeClasses(
                        submission.status
                      )}`}
                    >
                      {submission.status}
                    </span>
                  </div>
                  <h1 className="font-headline text-headline-sm text-light-on-surface break-words">
                    {submission.fileName}
                  </h1>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {submission.fileSizeLabel} · {submission.fileTypeLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-120 hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shrink-0 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {downloaded ? 'check' : 'download'}
                </span>
                <span>{downloaded ? 'Descargado' : 'Descargar archivo'}</span>
              </button>
            </header>

            {/* Key attributes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Área
                </span>
                <span className="font-label text-label-lg text-light-on-surface">
                  {submission.area}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Enviado por
                </span>
                <span className="font-label text-label-lg text-light-on-surface">
                  {submission.sender}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Fecha de envío
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                  {submission.submittedDateFull}
                </span>
              </div>
            </div>

            {/* Area description box */}
            <section
              aria-label="Descripción del área"
              className="bg-light-surface-container-low rounded-lg p-gutter-md border border-light-outline-variant flex flex-col gap-gutter-xs"
            >
              <h2 className="font-label text-label-lg text-light-on-surface">
                Contexto enviado por el área
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                {submission.description}
              </p>
            </section>
          </article>
        </section>

        {/* Right column: Developer status & internal notes */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-lg shadow-lg flex flex-col gap-gutter-lg">
            <header className="border-b border-light-outline-variant/60 pb-gutter-sm">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Gestión de Desarrollo
              </h2>
            </header>

            {actionError && (
              <div
                role="alert"
                className="flex items-center gap-gutter-sm px-3 py-2 rounded bg-light-error-container text-light-on-error-container text-body-md"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  error
                </span>
                <span>{actionError}</span>
              </div>
            )}

            {/* Status selector */}
            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="font-label text-label-lg text-light-on-surface">
                Estado del formato
              </legend>
              <div
                className="flex flex-wrap items-center gap-gutter-sm pt-1"
                role="group"
                aria-label="Cambiar estado del archivo"
              >
                {STATUSES.map((statusOption) => {
                  const isSelected = submission.status === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      disabled={isUpdatingStatus}
                      aria-pressed={isSelected}
                      onClick={() => handleStatusChange(statusOption)}
                      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full border font-label text-label-md transition-colors duration-120 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isSelected
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container hover:border-light-primary'
                      }`}
                    >
                      {isSelected && (
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          check
                        </span>
                      )}
                      <span>{statusOption}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Internal dev notes */}
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-label text-label-lg text-light-on-surface">
                  Notas internas de desarrollo
                </h3>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {submission.notes.length === 1
                    ? '1 nota'
                    : `${submission.notes.length} notas`}
                </span>
              </div>

              {/* Notes list */}
              <div className="flex flex-col gap-gutter-sm">
                {submission.notes.length === 0 ? (
                  <p className="font-body text-body-md text-light-on-surface-variant py-2">
                    Aún no hay notas técnicas registradas para este archivo.
                  </p>
                ) : (
                  submission.notes.map((note) => (
                    <div
                      key={note.id}
                      className="rounded bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-col gap-1"
                    >
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {note.timestampLabel}
                      </span>
                      <p className="font-body text-body-md text-light-on-surface text-pretty">
                        {note.text}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Add note form */}
              <form onSubmit={handleAddNote} className="flex flex-col gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="sr-only">Escribir nueva nota técnica</span>
                  <textarea
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Ej. Pendiente validar con HSE si el campo de placas es obligatorio..."
                    className="w-full px-3.5 py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant/70 border border-light-outline-variant font-body text-body-md transition-colors duration-120 focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary resize-y"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isSavingNote || !noteInput.trim()}
                  className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg transition-colors duration-120 hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add_comment
                  </span>
                  <span>{isSavingNote ? 'Guardando...' : 'Guardar nota'}</span>
                </button>
              </form>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}
