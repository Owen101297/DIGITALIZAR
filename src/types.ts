export type AreaType =
  | 'Logística'
  | 'Nómina'
  | 'Contabilidad'
  | 'HSE'
  | 'Talento Humano';

export type SubmissionStatus = 'Nuevo' | 'En revisión' | 'Digitalizado';

export interface DevNote {
  id: string;
  createdAt: string;
  timestampLabel: string;
  text: string;
}

export interface Submission {
  id: string;
  folio: string;
  area: AreaType;
  fileName: string;
  fileSizeBytes: number;
  fileSizeLabel: string;
  fileTypeLabel: string;
  mimeType: string;
  description: string;
  sender: string;
  submittedAt: string;
  submittedDateShort: string;
  submittedDateFull: string;
  status: SubmissionStatus;
  hasStoredFile: boolean;
  storedFileName?: string;
  notes: DevNote[];
}

export const AREAS: AreaType[] = [
  'Logística',
  'Nómina',
  'Contabilidad',
  'HSE',
  'Talento Humano',
];

export const STATUSES: SubmissionStatus[] = [
  'Nuevo',
  'En revisión',
  'Digitalizado',
];
