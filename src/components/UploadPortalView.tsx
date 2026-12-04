import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { AREAS, type AreaType, type Submission } from '../types';
import { formatBytes, getFileIconName, readFileAsBase64 } from '../utils/fileHelpers';

interface UploadPortalViewProps {
  onSuccess: (submission: Submission) => void;
}

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = new Set([
  '.xlsx',
  '.xls',
  '.csv',
  '.pdf',
  '.doc',
  '.docx',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

export function UploadPortalView({ onSuccess }: UploadPortalViewProps) {
  const [selectedArea, setSelectedArea] = useState<AreaType>('Logística');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [sender, setSender] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);

  function validateAndSetFile(file: File | undefined): void {
    if (!file) return;
    const ext = file.name.includes('.')
      ? `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`
      : '';
    if (ext && !ACCEPTED_EXTENSIONS.has(ext)) {
      setErrorMessage(
        'Formato no compatible. Adjunta archivos Excel, PDF, Word, CSV o imagen.'
      );
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('El archivo supera el límite de 25 MB permitido.');
      return;
    }
    setSelectedFile(file);
    setErrorMessage('');
  }

  function clearFile(): void {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(): void {
    setIsDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndSetFile(file);
  }

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Adjunta primero el archivo que deseas enviar.');
      return;
    }
    const trimmedDesc = description.trim();
    if (trimmedDesc.length < 5) {
      setErrorMessage(
        'Escribe una descripción corta para que Desarrollo entienda el archivo.'
      );
      descriptionRef.current?.focus();
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const fileBase64 = await readFileAsBase64(selectedFile);
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          area: selectedArea,
          fileName: selectedFile.name,
          fileSizeBytes: selectedFile.size,
          mimeType: selectedFile.type || 'application/octet-stream',
          fileBase64,
          description: trimmedDesc,
          sender: sender.trim(),
        }),
      });

      const data = (await response.json()) as { submission?: Submission; error?: string };
      if (!response.ok || !data.submission) {
        throw new Error(data.error || 'No se pudo enviar el formato. Intenta de nuevo.');
      }

      onSuccess(data.submission);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Ocurrió un error al enviar el archivo.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex items-center">
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl lg:gap-section items-start">
        {/* Left Column: Brand context & 3-point quick guide */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-lg lg:pt-gutter-sm">
          <div className="flex flex-col gap-gutter-sm">
            <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface text-balance">
              Envía tu formato para digitalizarlo
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
              En lugar de enviarlo por WhatsApp o correo, súbelo aquí con una explicación
              breve. Así Desarrollo entiende el proceso desde el primer momento.
            </p>
          </div>

          <article className="bg-light-surface-container-low rounded-lg p-gutter-lg border border-light-outline-variant flex flex-col gap-gutter-md">
            <header>
              <h2 className="font-title text-title-md text-light-on-surface">
                Qué ayuda a avanzar más rápido
              </h2>
            </header>
            <ul className="flex flex-col gap-3">
              <li className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  folder_open
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Adjunta el archivo original tal como lo usas hoy (Excel, PDF, Word o foto).
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  edit_note
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Resume en 2 o 3 líneas quién lo llena, cada cuánto y qué te gustaría
                  automatizar.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Tu envío llega directo al backlog de Desarrollo sin perderse en chats.
                </p>
              </li>
            </ul>
          </article>
        </section>

        {/* Right Column: Elevated Upload Form Card */}
        <section className="lg:col-span-7 w-full">
          <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-lg sm:p-gutter-xl shadow-lg">
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg" noValidate>
              <header className="flex flex-col gap-gutter-xs border-b border-light-outline-variant/60 pb-gutter-md">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Datos del archivo
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Completa estos tres puntos para registrar tu solicitud.
                </p>
              </header>

              {/* 1. Area selector */}
              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-label text-label-lg text-light-on-surface">
                  1. ¿De qué área es el formato?
                </legend>
                <div
                  className="flex flex-wrap items-center gap-gutter-sm pt-1"
                  role="group"
                  aria-label="Área de la empresa"
                >
                  {AREAS.map((area) => {
                    const isSelected = selectedArea === area;
                    return (
                      <button
                        key={area}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedArea(area)}
                        className={`inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full border font-label text-label-lg transition-colors duration-120 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          isSelected
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container hover:border-light-primary'
                        }`}
                      >
                        {isSelected && (
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            check
                          </span>
                        )}
                        <span>{area}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* 2. File Upload Dropzone */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <label
                    htmlFor="file-input"
                    className="font-label text-label-lg text-light-on-surface"
                  >
                    2. Adjunta el archivo
                  </label>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    Máx. 25 MB
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  id="file-input"
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
                  className="sr-only"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                />

                {!selectedFile ? (
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Seleccionar o arrastrar un archivo para subir"
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`w-full rounded-lg p-gutter-lg border border-dashed text-center cursor-pointer transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      isDragging
                        ? 'border-light-primary bg-light-surface-container'
                        : 'bg-light-surface-container-low border-light-outline hover:bg-light-surface-container hover:border-light-primary'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-gutter-sm">
                      <div className="w-11 h-11 rounded-full bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center">
                        <span
                          className="material-symbols-outlined text-[24px] text-light-primary"
                          aria-hidden="true"
                        >
                          cloud_upload
                        </span>
                      </div>
                      <div className="flex flex-col gap-gutter-xs">
                        <p className="font-title text-title-md text-light-on-surface">
                          Toca aquí para elegir o arrastra tu archivo
                        </p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          Excel, PDF, Word, CSV o captura de imagen
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-gutter-md bg-light-surface-container-low rounded-lg px-gutter-md py-3 border border-light-outline-variant">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {getFileIconName(selectedFile.name)}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-label text-label-lg text-light-on-surface truncate">
                          {selectedFile.name}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {formatBytes(selectedFile.size)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearFile}
                      aria-label="Quitar archivo adjunto"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant shrink-0 transition-colors duration-120 hover:bg-light-error-container hover:text-light-on-error-container hover:border-light-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Short Description */}
              <label className="flex flex-col gap-gutter-xs w-full">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    3. Descripción breve
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {description.length} / 280
                  </span>
                </div>
                <textarea
                  ref={descriptionRef}
                  rows={3}
                  maxLength={280}
                  required
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (e.target.value.trim().length >= 5 && errorMessage) {
                      setErrorMessage('');
                    }
                  }}
                  placeholder="Ej. Planilla de preoperacional diario que llenan los conductores. Queremos pasarla a formulario digital con alertas."
                  aria-describedby="description-hint"
                  className="w-full px-3.5 py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant/70 border border-light-outline-variant font-body text-body-md transition-colors duration-120 focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary resize-y"
                />
                <span
                  id="description-hint"
                  className="font-label text-label-md text-light-on-surface-variant"
                >
                  Explica qué es este archivo, quién lo usa y qué necesitas automatizar.
                </span>
              </label>

              {/* Optional Sender Name */}
              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-lg text-light-on-surface">
                  Tu nombre o contacto (opcional)
                </span>
                <input
                  type="text"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="Ej. Laura Gómez — Ext. 104"
                  className="w-full px-3.5 py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant/70 border border-light-outline-variant font-body text-body-md transition-colors duration-120 focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>

              {/* Inline Validation Alert */}
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-center gap-gutter-sm px-gutter-md py-3 rounded bg-light-error-container text-light-on-error-container"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span className="font-body text-body-md">{errorMessage}</span>
                </div>
              )}

              {/* Submit Action */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md pt-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Se notificará de inmediato al equipo Dev
                </span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-120 hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 active:scale-[0.99] shrink-0 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {isSubmitting ? 'hourglass_top' : 'send'}
                  </span>
                  <span>{isSubmitting ? 'Enviando...' : 'Enviar a Desarrollo'}</span>
                </button>
              </div>
            </form>
          </article>
        </section>
      </div>
    </div>
  );
}
