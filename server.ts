import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import type { AreaType, DevNote, Submission, SubmissionStatus } from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const VALID_AREAS: ReadonlySet<string> = new Set<AreaType>([
  'Logística',
  'Nómina',
  'Contabilidad',
  'HSE',
  'Talento Humano',
]);

const VALID_STATUSES: ReadonlySet<string> = new Set<SubmissionStatus>([
  'Nuevo',
  'En revisión',
  'Digitalizado',
]);

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function formatShortDateEs(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_ES[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours}:${minutes}`;
}

function formatFullDateEs(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_ES[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getFileTypeLabel(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.xlsx' || ext === '.xls') return 'Hoja de cálculo Excel';
  if (ext === '.csv') return 'Archivo CSV';
  if (ext === '.pdf') return 'Documento PDF';
  if (ext === '.doc' || ext === '.docx') return 'Documento Word';
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return 'Imagen / Captura';
  return 'Archivo adjunto';
}

function sanitizeFilename(name: string): string {
  return path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
}

const INITIAL_SUBMISSIONS: Submission[] = [
  {
    id: 'sub-0418',
    folio: 'TSAB-2026-0418',
    area: 'HSE',
    fileName: 'inspeccion_preoperacional_flota.xlsx',
    fileSizeBytes: 254362,
    fileSizeLabel: '248.4 KB',
    fileTypeLabel: 'Hoja de cálculo Excel',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    description:
      'Planilla de preoperacional diario que llenan los conductores. Queremos pasarla a formulario digital con alertas automáticas cuando un vehículo reporte fallas críticas.',
    sender: 'Laura Gómez · Ext. 104',
    submittedAt: '2026-12-04T10:48:00.000Z',
    submittedDateShort: '04 dic, 10:48',
    submittedDateFull: '04 dic 2026, 10:48',
    status: 'Nuevo',
    hasStoredFile: false,
    notes: [
      {
        id: 'note-1',
        createdAt: '2026-12-04T11:02:00.000Z',
        timestampLabel: '04 dic, 11:02',
        text: 'Revisando columnas de kilometraje y firma del conductor para mapearlas a la base de datos.',
      },
    ],
  },
  {
    id: 'sub-0417',
    folio: 'TSAB-2026-0417',
    area: 'Logística',
    fileName: 'control_despacho_rutas_sur.xlsx',
    fileSizeBytes: 1258291,
    fileSizeLabel: '1.2 MB',
    fileTypeLabel: 'Hoja de cálculo Excel',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    description:
      'Consolidado de salidas y placas por turno. Necesitamos cruzarlo con el manifiesto de carga para evitar digitación doble.',
    sender: 'Carlos Ruiz',
    submittedAt: '2026-12-04T09:15:00.000Z',
    submittedDateShort: '04 dic, 09:15',
    submittedDateFull: '04 dic 2026, 09:15',
    status: 'Nuevo',
    hasStoredFile: false,
    notes: [],
  },
  {
    id: 'sub-0416',
    folio: 'TSAB-2026-0416',
    area: 'Nómina',
    fileName: 'reporte_horas_extras_noviembre.csv',
    fileSizeBytes: 86118,
    fileSizeLabel: '84.1 KB',
    fileTypeLabel: 'Archivo CSV',
    mimeType: 'text/csv',
    description:
      'Archivo plano que exporta el reloj biométrico. Hay que calcular recargos nocturnos y festivos antes de cada quincena.',
    sender: 'Marta Díaz',
    submittedAt: '2026-12-03T16:40:00.000Z',
    submittedDateShort: '03 dic, 16:40',
    submittedDateFull: '03 dic 2026, 16:40',
    status: 'En revisión',
    hasStoredFile: false,
    notes: [
      {
        id: 'note-2',
        createdAt: '2026-12-03T17:15:00.000Z',
        timestampLabel: '03 dic, 17:15',
        text: 'Validado separador por punto y coma y formato horario 24h del reloj biométrico.',
      },
    ],
  },
  {
    id: 'sub-0415',
    folio: 'TSAB-2026-0415',
    area: 'Contabilidad',
    fileName: 'legalizacion_viaticos_formato.pdf',
    fileSizeBytes: 524288,
    fileSizeLabel: '512.0 KB',
    fileTypeLabel: 'Documento PDF',
    mimeType: 'application/pdf',
    description:
      'Formato impreso para legalizar peajes y combustible. Buscamos que suban la foto del recibo y quede causado por centro de costo.',
    sender: 'Andrés Castro',
    submittedAt: '2026-12-02T11:20:00.000Z',
    submittedDateShort: '02 dic, 11:20',
    submittedDateFull: '02 dic 2026, 11:20',
    status: 'Digitalizado',
    hasStoredFile: false,
    notes: [
      {
        id: 'note-3',
        createdAt: '2026-12-02T16:10:00.000Z',
        timestampLabel: '02 dic, 16:10',
        text: 'Digitalizado como formulario web con captura de foto del recibo y causación automática.',
      },
    ],
  },
  {
    id: 'sub-0414',
    folio: 'TSAB-2026-0414',
    area: 'Talento Humano',
    fileName: 'solicitud_vacaciones_permisos.docx',
    fileSizeBytes: 132710,
    fileSizeLabel: '129.6 KB',
    fileTypeLabel: 'Documento Word',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    description:
      'Carta en Word que firman los colaboradores para pedir permisos o vacaciones. Requiere flujo de aprobación del jefe inmediato.',
    sender: 'Paula Vega',
    submittedAt: '2026-12-01T14:05:00.000Z',
    submittedDateShort: '01 dic, 14:05',
    submittedDateFull: '01 dic 2026, 14:05',
    status: 'Digitalizado',
    hasStoredFile: false,
    notes: [
      {
        id: 'note-4',
        createdAt: '2026-12-01T18:00:00.000Z',
        timestampLabel: '01 dic, 18:00',
        text: 'Flujo de aprobación digital habilitado con notificación automática al jefe inmediato.',
      },
    ],
  },
];

function ensureStorage(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(SUBMISSIONS_FILE)) {
    fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(INITIAL_SUBMISSIONS, null, 2), 'utf-8');
  }
}

function readSubmissions(): Submission[] {
  ensureStorage();
  try {
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback to initial seed if JSON is unreadable
  }
  return INITIAL_SUBMISSIONS;
}

function writeSubmissions(submissions: Submission[]): void {
  ensureStorage();
  fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(submissions, null, 2), 'utf-8');
}

function nextFolio(submissions: Submission[]): string {
  let maxSeq = 418;
  for (const item of submissions) {
    const match = item.folio.match(/TSAB-\d{4}-(\d+)/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxSeq) {
        maxSeq = n;
      }
    }
  }
  const year = new Date().getFullYear();
  return `TSAB-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

function buildSampleFileContent(sub: Submission): { buffer: Buffer; contentType: string; downloadName: string } {
  const ext = path.extname(sub.fileName).toLowerCase();
  if (ext === '.csv') {
    const csv = [
      'folio,area,archivo,remitente,fecha,estado',
      `"${sub.folio}","${sub.area}","${sub.fileName}","${sub.sender}","${sub.submittedDateFull}","${sub.status}"`,
      '',
      'empleado,fecha,hora_ingreso,hora_salida,recargo_nocturno',
      'Conductor 01,2026-11-28,05:30,19:00,2.5',
      'Conductor 02,2026-11-28,14:00,23:30,4.5',
    ].join('\n');
    return {
      buffer: Buffer.from(csv, 'utf-8'),
      contentType: 'text/csv; charset=utf-8',
      downloadName: sub.fileName,
    };
  }

  const content = [
    `COOPERATIVA DE TRANSPORTES Y SERVICIOS A & B`,
    `Resumen del Formato Adjunto — Canal Directo a Desarrollo`,
    `==========================================================`,
    `Folio:        ${sub.folio}`,
    `Área:         ${sub.area}`,
    `Archivo:      ${sub.fileName}`,
    `Tipo:         ${sub.fileTypeLabel}`,
    `Remitente:    ${sub.sender}`,
    `Fecha envío:  ${sub.submittedDateFull}`,
    `Estado:       ${sub.status}`,
    ``,
    `Descripción del proceso:`,
    sub.description,
    ``,
    `Notas de Desarrollo:`,
    ...(sub.notes.length > 0
      ? sub.notes.map((n) => `- [${n.timestampLabel}] ${n.text}`)
      : ['- Sin notas registradas']),
  ].join('\n');

  return {
    buffer: Buffer.from(content, 'utf-8'),
    contentType: 'text/plain; charset=utf-8',
    downloadName: `${path.basename(sub.fileName, ext)}_resumen.txt`,
  };
}

async function startServer(): Promise<void> {
  ensureStorage();

  const app = express();
  app.use(express.json({ limit: '40mb' }));

  app.get('/api/submissions', (_req, res) => {
    const submissions = readSubmissions();
    res.json({ submissions });
  });

  app.get('/api/submissions/:id', (req, res) => {
    const submissions = readSubmissions();
    const submission = submissions.find((s) => s.id === req.params.id || s.folio === req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Archivo no encontrado' });
      return;
    }
    res.json({ submission });
  });

  app.post('/api/submissions', (req, res) => {
    const body = req.body as {
      area?: string;
      fileName?: string;
      fileSizeBytes?: number;
      mimeType?: string;
      fileBase64?: string;
      description?: string;
      sender?: string;
    };

    const area = typeof body.area === 'string' ? body.area.trim() : '';
    const fileName = typeof body.fileName === 'string' ? path.basename(body.fileName.trim()) : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const sender = typeof body.sender === 'string' && body.sender.trim().length > 0
      ? body.sender.trim().slice(0, 120)
      : 'Colaborador interno';
    const mimeType = typeof body.mimeType === 'string' && body.mimeType.trim().length > 0
      ? body.mimeType.trim()
      : 'application/octet-stream';

    if (!VALID_AREAS.has(area)) {
      res.status(400).json({ error: 'Selecciona un área válida para el formato.' });
      return;
    }
    if (!fileName) {
      res.status(400).json({ error: 'Adjunta primero el archivo que deseas enviar.' });
      return;
    }
    if (description.length < 5 || description.length > 280) {
      res.status(400).json({ error: 'La descripción debe tener entre 5 y 280 caracteres.' });
      return;
    }

    let fileBuffer: Buffer | null = null;
    if (typeof body.fileBase64 === 'string' && body.fileBase64.length > 0) {
      const cleaned = body.fileBase64.includes(',')
        ? body.fileBase64.split(',').pop() || ''
        : body.fileBase64;
      fileBuffer = Buffer.from(cleaned, 'base64');
      if (fileBuffer.byteLength > MAX_FILE_BYTES) {
        res.status(400).json({ error: 'El archivo supera el límite máximo permitido de 25 MB.' });
        return;
      }
    }

    const fileSizeBytes = fileBuffer
      ? fileBuffer.byteLength
      : Math.max(0, Number(body.fileSizeBytes) || 0);

    if (fileSizeBytes > MAX_FILE_BYTES) {
      res.status(400).json({ error: 'El archivo supera el límite máximo permitido de 25 MB.' });
      return;
    }

    const submissions = readSubmissions();
    const id = `sub-${crypto.randomUUID().slice(0, 8)}`;
    const folio = nextFolio(submissions);
    const now = new Date();

    let storedFileName: string | undefined;
    let hasStoredFile = false;

    if (fileBuffer && fileBuffer.byteLength > 0) {
      storedFileName = `${id}_${sanitizeFilename(fileName)}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, storedFileName), fileBuffer);
      hasStoredFile = true;
    }

    const newSubmission: Submission = {
      id,
      folio,
      area: area as AreaType,
      fileName,
      fileSizeBytes,
      fileSizeLabel: formatBytes(fileSizeBytes),
      fileTypeLabel: getFileTypeLabel(fileName),
      mimeType,
      description,
      sender,
      submittedAt: now.toISOString(),
      submittedDateShort: formatShortDateEs(now),
      submittedDateFull: formatFullDateEs(now),
      status: 'Nuevo',
      hasStoredFile,
      storedFileName,
      notes: [],
    };

    submissions.unshift(newSubmission);
    writeSubmissions(submissions);

    res.status(201).json({ submission: newSubmission });
  });

  app.patch('/api/submissions/:id', (req, res) => {
    const body = req.body as { status?: string };
    const nextStatus = typeof body.status === 'string' ? body.status.trim() : '';

    if (!VALID_STATUSES.has(nextStatus)) {
      res.status(400).json({ error: 'Estado no válido.' });
      return;
    }

    const submissions = readSubmissions();
    const idx = submissions.findIndex((s) => s.id === req.params.id || s.folio === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Archivo no encontrado.' });
      return;
    }

    submissions[idx] = {
      ...submissions[idx],
      status: nextStatus as SubmissionStatus,
    };
    writeSubmissions(submissions);
    res.json({ submission: submissions[idx] });
  });

  app.post('/api/submissions/:id/notes', (req, res) => {
    const body = req.body as { text?: string };
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Escribe una nota técnica antes de guardar.' });
      return;
    }

    const submissions = readSubmissions();
    const idx = submissions.findIndex((s) => s.id === req.params.id || s.folio === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Archivo no encontrado.' });
      return;
    }

    const now = new Date();
    const newNote: DevNote = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now.toISOString(),
      timestampLabel: formatShortDateEs(now),
      text: text.slice(0, 500),
    };

    submissions[idx] = {
      ...submissions[idx],
      notes: [newNote, ...submissions[idx].notes],
    };
    writeSubmissions(submissions);
    res.status(201).json({ submission: submissions[idx] });
  });

  app.get('/api/submissions/:id/download', (req, res) => {
    const submissions = readSubmissions();
    const submission = submissions.find((s) => s.id === req.params.id || s.folio === req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Archivo no encontrado.' });
      return;
    }

    if (submission.hasStoredFile && submission.storedFileName) {
      const targetPath = path.join(UPLOADS_DIR, path.basename(submission.storedFileName));
      if (fs.existsSync(targetPath)) {
        res.setHeader('Content-Type', submission.mimeType || 'application/octet-stream');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${encodeURIComponent(submission.fileName)}"`
        );
        fs.createReadStream(targetPath).pipe(res);
        return;
      }
    }

    const fallback = buildSampleFileContent(submission);
    res.setHeader('Content-Type', fallback.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(fallback.downloadName)}"`
    );
    res.send(fallback.buffer);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Trans Services A & B server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
