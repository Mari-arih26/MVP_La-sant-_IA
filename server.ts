import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import {
  cargarDatosDemo,
  crearSolicitudAprobacion,
  eliminarCargo,
  eliminarColaborador,
  firmarYAprobarVersion,
  generarDescripcionMotorInterno,
  getAprobacionById,
  getArbolJerarquico,
  getAreas,
  getCargoPorId,
  getColaboradores,
  getDescripcionCargo,
  getExternalAttachmentById,
  getExternalAttachments,
  getHistorialAprobaciones,
  getTodosLosCargos,
  guardarCargo,
  guardarColaborador,
  guardarDescripcionCargo,
  saveExternalAttachment,
} from './src/server/store.ts';
import {
  generarDocxDescripcionCargo,
  generarPdfAprobacionOrganigrama,
  generarPlantillaExcel,
  importarExcelBuffer,
} from './src/server/generators.ts';

cargarDatosDemo(false);

const app = express();
app.use(express.json({ limit: '10mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

// 1. Summary & Navigation Metrics
app.get('/api/summary', (_req, res) => {
  const cargos = getTodosLosCargos();
  const colaboradores = getColaboradores();
  const historial = getHistorialAprobaciones();
  const areas = getAreas();
  const vacantesCount = cargos.filter((c) => (c.total_ocupantes ?? 0) === 0).length;
  const versionActiva = historial.length > 0 ? historial[0].version : 'v1.0';
  res.json({
    total_cargos: cargos.length,
    total_colaboradores: colaboradores.length,
    vacantes_count: vacantesCount,
    version_activa: versionActiva,
    areas,
  });
});

// 2. Cargos & Tree
app.get('/api/cargos', (req, res) => {
  const area = typeof req.query.area === 'string' ? req.query.area : undefined;
  const nivel = typeof req.query.nivel === 'string' ? req.query.nivel : undefined;
  res.json(getTodosLosCargos(area, nivel));
});

app.get('/api/cargos/:id', (req, res) => {
  const cargo = getCargoPorId(req.params.id);
  if (!cargo) {
    return res.status(404).json({ error: 'Cargo no encontrado' });
  }
  return res.json(cargo);
});

app.post('/api/cargos', (req, res) => {
  const { id, nombre_cargo, area, nivel_ls } = req.body ?? {};
  if (!id || !nombre_cargo || !area || !nivel_ls) {
    return res.status(400).json({ error: 'Código, nombre, área y nivel LS son obligatorios.' });
  }
  const saved = guardarCargo(req.body, true);
  return res.status(201).json(saved);
});

app.put('/api/cargos/:id', (req, res) => {
  const { nombre_cargo, area, nivel_ls } = req.body ?? {};
  if (!nombre_cargo || !area || !nivel_ls) {
    return res.status(400).json({ error: 'Nombre, área y nivel LS son obligatorios.' });
  }
  const saved = guardarCargo({ ...req.body, id: req.params.id }, false);
  return res.json(saved);
});

app.delete('/api/cargos/:id', (req, res) => {
  const ok = eliminarCargo(req.params.id);
  if (!ok) {
    return res.status(404).json({ error: 'Cargo no encontrado' });
  }
  return res.json({ deleted: true });
});

app.get('/api/tree', (req, res) => {
  const raizId = typeof req.query.raiz_id === 'string' ? req.query.raiz_id : undefined;
  res.json(getArbolJerarquico(raizId));
});

// 3. Colaboradores
app.get('/api/colaboradores', (req, res) => {
  const area = typeof req.query.area === 'string' ? req.query.area : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  res.json(getColaboradores(area, q));
});

app.post('/api/colaboradores', (req, res) => {
  const { documento, nombre_completo, cargo_id, fecha_ingreso } = req.body ?? {};
  if (!documento || !nombre_completo || !cargo_id || !fecha_ingreso) {
    return res.status(400).json({ error: 'Documento, nombre, cargo y fecha de ingreso son obligatorios.' });
  }
  const saved = guardarColaborador(req.body, true);
  return res.status(201).json(saved);
});

app.put('/api/colaboradores/:documento', (req, res) => {
  const { nombre_completo, cargo_id, fecha_ingreso } = req.body ?? {};
  if (!nombre_completo || !cargo_id || !fecha_ingreso) {
    return res.status(400).json({ error: 'Nombre, cargo y fecha de ingreso son obligatorios.' });
  }
  const saved = guardarColaborador({ ...req.body, documento: req.params.documento }, false);
  return res.json(saved);
});

app.delete('/api/colaboradores/:documento', (req, res) => {
  const ok = eliminarColaborador(req.params.documento);
  if (!ok) {
    return res.status(404).json({ error: 'Colaborador no encontrado' });
  }
  return res.json({ deleted: true });
});

// 4. Excel Template & Bulk Import
app.get('/api/excel/template', (_req, res) => {
  const buf = generarPlantillaExcel();
  res.setHeader('Content-Disposition', 'attachment; filename="Plantilla_Organigrama_LaSante.xlsx"');
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.send(buf);
});

app.post('/api/excel/import', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo Excel.' });
  }
  try {
    const reemplazar = req.body?.modo === 'reemplazar';
    const result = importarExcelBuffer(req.file.buffer, reemplazar);
    return res.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error procesando el archivo Excel.';
    return res.status(400).json({ error: message });
  }
});

// 5. Aprobaciones & PDF
app.get('/api/aprobaciones', (_req, res) => {
  res.json(getHistorialAprobaciones());
});

app.post('/api/aprobaciones', (req, res) => {
  const { version, area_alcance, solicitado_por, comentarios_cambios, aprobado_por, cargo_aprobador } =
    req.body ?? {};
  if (!version || !aprobado_por) {
    return res.status(400).json({ error: 'Versión y nombre del aprobador son obligatorios.' });
  }
  const sol = crearSolicitudAprobacion(
    String(version).trim(),
    String(area_alcance || 'Estructura General La Santé').trim(),
    String(solicitado_por || 'Talento Humano y Compensación').trim(),
    String(comentarios_cambios || '').trim()
  );
  const signed = firmarYAprobarVersion(
    sol.id,
    String(aprobado_por).trim(),
    String(cargo_aprobador || 'Dirección General'),
    true
  );
  return res.status(201).json(signed);
});

app.get('/api/aprobaciones/:id/pdf', async (req, res) => {
  const id = Number(req.params.id);
  const aprob = getAprobacionById(id);
  if (!aprob) {
    return res.status(404).json({ error: 'Aprobación no encontrada' });
  }
  try {
    const cargosRaw = getTodosLosCargos();
    const cargosEnriquecidos = cargosRaw
      .map((c) => getCargoPorId(c.id))
      .filter((c): c is NonNullable<typeof c> => c !== null);

    // Ensure a verification hash exists if none yet
    if (!aprob.hash_verificacion) {
      const sello = `LA_SANTE|${aprob.id}|${aprob.aprobado_por || 'Dirección General'}|${aprob.cargo_aprobador || 'Comité Ejecutivo'}|${aprob.fecha_solicitud}`;
      aprob.hash_verificacion = crypto.createHash('sha256').update(sello, 'utf8').digest('hex').toUpperCase();
    }

    const pdfBuf = await generarPdfAprobacionOrganigrama(aprob, cargosEnriquecidos);
    const safeVersion = aprob.version.replace(/[^\w.-]/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Organigrama_Oficial_LaSante_${safeVersion}.pdf"`);
    return res.send(pdfBuf);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error generando PDF';
    return res.status(500).json({ error: message });
  }
});

// 6. Descripciones de Cargo, IA & DOCX
app.get('/api/descripciones/:cargoId', (req, res) => {
  const cargo = getCargoPorId(req.params.cargoId);
  if (!cargo) {
    return res.status(404).json({ error: 'Cargo no encontrado' });
  }
  const desc = getDescripcionCargo(req.params.cargoId);
  return res.json({ cargo, descripcion: desc });
});

app.post('/api/descripciones', (req, res) => {
  const { cargo_id } = req.body ?? {};
  if (!cargo_id) {
    return res.status(400).json({ error: 'cargo_id es obligatorio' });
  }
  const saved = guardarDescripcionCargo(req.body);
  return res.status(201).json(saved);
});

app.post('/api/descripciones/generar', async (req, res) => {
  const { nombre_cargo, nivel_ls, area, notas_clave, motor } = req.body ?? {};
  if (!nombre_cargo) {
    return res.status(400).json({ error: 'El nombre del cargo es obligatorio.' });
  }

  const base = generarDescripcionMotorInterno(
    String(nombre_cargo),
    String(nivel_ls || 'Especialista'),
    String(area || 'General'),
    String(notas_clave || '')
  );

  if (motor === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error:
          'La clave de Gemini API (GEMINI_API_KEY) no está configurada en el servidor. Configúrala en Settings > Secrets o usa el Motor Farmacéutico Interno.',
      });
    }
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const prompt = `
Actúa como un Director de Compensación y Talento Humano experto en la industria farmacéutica para Laboratorios La Santé.
Redacta una Descripción de Cargo formal y estandarizada para:
- Nombre del Cargo: ${nombre_cargo}
- Nivel LS: ${nivel_ls}
- Área: ${area}
- Requerimientos adicionales: ${notas_clave || 'Ninguno'}

Entrega las siguientes secciones claramente identificadas:
1. Misión del Cargo
2. Responsabilidades Principales (5 a 7 viñetas concretas con verbos de acción y enfoque farmacéutico/BPM)
3. Formación Académica
4. Años y Tipo de Experiencia
5. Competencias Técnicas Farmacéuticas
6. Competencias Organizacionales
7. Indicadores de Gestión (KPIs)
`;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });
      const textoIa = response.text || '';
      return res.json({
        ...base,
        mision: `[Generado con Gemini AI]\n${base.mision}`,
        resultado_ia_raw: textoIa,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return res.status(502).json({
        error: `Error al consultar Gemini API: ${msg}`,
      });
    }
  }

  return res.json(base);
});

app.post('/api/descripciones/docx', async (req, res) => {
  try {
    const { cargo, descripcion } = req.body ?? {};
    if (!cargo?.id || !cargo?.nombre_cargo) {
      return res.status(400).json({ error: 'Información de cargo incompleta.' });
    }
    const docxBuf = await generarDocxDescripcionCargo(cargo, descripcion ?? {});
    const safeId = String(cargo.id).replace(/[^\w.-]/g, '_');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="Descripcion_Cargo_LaSante_${safeId}.docx"`);
    return res.send(docxBuf);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error generando DOCX';
    return res.status(500).json({ error: msg });
  }
});

app.get('/api/descripciones/:cargoId/attachments', (req, res) => {
  res.json(getExternalAttachments(req.params.cargoId));
});

app.post('/api/descripciones/:cargoId/attachments', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo.' });
  }
  const saved = saveExternalAttachment(
    req.params.cargoId,
    req.file.originalname,
    req.file.mimetype,
    req.file.buffer
  );
  return res.status(201).json(saved);
});

app.get('/api/attachments/:id/download', (req, res) => {
  const item = getExternalAttachmentById(Number(req.params.id));
  if (!item) {
    return res.status(404).json({ error: 'Archivo no encontrado' });
  }
  res.setHeader('Content-Type', item.mimetype || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${item.filename}"`);
  return res.send(item.buffer);
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`La Santé Organigramas server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
