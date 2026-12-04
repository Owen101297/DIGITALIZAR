import { useState } from 'react';
import type { Submission } from '../types';
import { getFileIconName } from '../utils/fileHelpers';

interface UploadSuccessViewProps {
  submission: Submission;
  onUploadAnother: () => void;
  onViewDetail: (submissionId: string) => void;
}

export function UploadSuccessView({
  submission,
  onUploadAnother,
  onViewDetail,
}: UploadSuccessViewProps) {
  const [copied, setCopied] = useState(false);

  function handleCopyFolio(): void {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(submission.folio).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex-1 flex items-center justify-center">
      <article className="w-full max-w-[600px] bg-light-surface-container-lowest rounded-lg p-gutter-lg sm:p-gutter-xl shadow-lg flex flex-col items-center text-center gap-gutter-lg">
        {/* Success badge */}
        <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
          <span
            className="material-symbols-outlined text-[32px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            check_circle
          </span>
        </div>

        {/* Headline & reassurance */}
        <header className="flex flex-col gap-gutter-xs max-w-md">
          <h1 className="font-display text-display-md-mobile lg:text-headline-lg text-light-on-surface text-balance">
            ¡Archivo enviado a Desarrollo!
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Ya recibimos tu documento junto con su descripción. El equipo de automatización lo
            revisará y te contactará si necesita algún detalle.
          </p>
        </header>

        {/* Submission summary */}
        <section
          aria-label="Resumen del envío"
          className="w-full bg-light-surface-container-low rounded-lg p-gutter-md sm:p-gutter-lg border border-light-outline-variant flex flex-col gap-gutter-md text-left"
        >
          <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant/60 pb-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Folio de registro
              </span>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                {submission.folio}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyFolio}
              className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-md transition-colors duration-120 hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'Folio copiado' : 'Copiar folio'}</span>
            </button>
          </div>

          {/* Key metadata rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-md text-light-on-surface-variant">Área</span>
              <span className="font-label text-label-lg text-light-on-surface">
                {submission.area}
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

          {/* File box */}
          <div className="flex items-center gap-3 bg-light-surface-container-lowest rounded px-3 py-2.5 border border-light-outline-variant">
            <div className="w-9 h-9 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {getFileIconName(submission.fileName)}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-light-on-surface truncate">
                {submission.fileName}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {submission.fileSizeLabel}
              </span>
            </div>
          </div>

          {/* Description recap */}
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Descripción enviada
            </span>
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              {submission.description}
            </p>
          </div>
        </section>

        {/* Actions */}
        <footer className="w-full flex flex-col sm:flex-row items-center justify-between gap-gutter-md pt-gutter-xs">
          <button
            type="button"
            onClick={() => onViewDetail(submission.id)}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              open_in_new
            </span>
            <span>Ver detalle del envío</span>
          </button>
          <button
            type="button"
            onClick={onUploadAnother}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-120 hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              upload_file
            </span>
            <span>Subir otro archivo</span>
          </button>
        </footer>
      </article>
    </div>
  );
}
