import type { Submission, SubmissionStatus } from '../types';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function getFileIconName(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.includes('despacho') || lower.endsWith('.xls')) return 'table_chart';
  if (lower.endsWith('.xlsx') || lower.endsWith('.csv')) return 'description';
  if (lower.endsWith('.pdf')) return 'picture_as_pdf';
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'article';
  if (
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp')
  ) {
    return 'image';
  }
  return 'description';
}

export function getStatusBadgeClasses(status: SubmissionStatus): string {
  switch (status) {
    case 'Nuevo':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    case 'En revisión':
      return 'bg-light-surface-variant text-light-on-surface';
    case 'Digitalizado':
      return 'bg-success-container text-on-success-container';
  }
}

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo seleccionado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

export async function triggerFileDownload(submission: Submission): Promise<void> {
  const response = await fetch(`/api/submissions/${encodeURIComponent(submission.id)}/download`);
  if (!response.ok) {
    throw new Error('No se pudo descargar el archivo.');
  }
  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  let downloadName = submission.fileName;
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plainMatch = disposition.match(/filename="([^"]+)"/i);
  if (utf8Match?.[1]) {
    downloadName = decodeURIComponent(utf8Match[1]);
  } else if (plainMatch?.[1]) {
    downloadName = decodeURIComponent(plainMatch[1]);
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = downloadName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
