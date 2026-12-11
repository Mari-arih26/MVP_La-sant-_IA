import PDFDocument from 'pdfkit';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import * as XLSX from 'xlsx';
import { COLOR_PRIMARY, type Aprobacion, type Cargo, type DescripcionCargo } from '../shared/constants.ts';
import { clearAllData, guardarCargo, guardarColaborador } from './store.ts';

export async function generarPdfAprobacionOrganigrama(
  aprobacion: Aprobacion,
  cargosData: Cargo[]
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'LETTER',
      margin: 30,
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - 60; // 792 - 60 = 732

    // 1. Encabezado Institucional
    const startY = 30;
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor(COLOR_PRIMARY)
      .text('LABORATORIOS LA SANTÉ S.A.', 30, startY);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#004B87')
      .text('Dirección de Talento Humano y Compensación', 30, startY + 17);

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor('#DC2626')
      .text('DOCUMENTO CONTROLADO', 530, startY, { width: 232, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#475569')
      .text(`Código: TH-ORG-2026\nVersión Oficial: ${aprobacion.version}`, 530, startY + 11, {
        width: 232,
        align: 'right',
      });

    doc
      .moveTo(30, startY + 38)
      .lineTo(30 + pageWidth, startY + 38)
      .lineWidth(1.5)
      .strokeColor(COLOR_PRIMARY)
      .stroke();

    // 2. Título del Documento y Metadatos
    let y = startY + 48;
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor(COLOR_PRIMARY)
      .text(`ESTRUCTURA Y ORGANIGRAMA OFICIAL — ${aprobacion.area_alcance.toUpperCase()}`, 30, y);
    y += 16;
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#475569')
      .text(
        `Fecha de Emisión: ${aprobacion.fecha_aprobacion || aprobacion.fecha_solicitud}   |   Solicitado por: ${aprobacion.solicitado_por}`,
        30,
        y
      );
    y += 18;

    // 3. Sello Digital de Aprobación
    const boxHeight = 68;
    doc
      .rect(30, y, pageWidth, boxHeight)
      .fillAndStroke('#EFF6FF', '#3B82F6');

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor('#1E293B')
      .text('CERTIFICADO DE APROBACIÓN DIGITAL Y CONTROL DE CALIDAD', 42, y + 8);

    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor('#1E293B')
      .text(
        `El presente organigrama ha sido formalmente revisado y validado a través de la plataforma de Estructura Organizacional de La Santé.\n` +
          `Aprobado por: ${aprobacion.aprobado_por || 'Dirección General'} (${aprobacion.cargo_aprobador || 'Comité Ejecutivo'})   |   Fecha y Hora: ${aprobacion.fecha_aprobacion || aprobacion.fecha_solicitud}`,
        42,
        y + 19,
        { width: pageWidth - 24 }
      );

    doc
      .font('Courier')
      .fontSize(7)
      .fillColor('#004B87')
      .text(`Firma Electrónica / Hash SHA-256: ${aprobacion.hash_verificacion || 'PENDIENTE'}`, 42, y + 43, {
        width: pageWidth - 24,
      });

    doc
      .font('Helvetica-Oblique')
      .fontSize(7)
      .fillColor('#475569')
      .text(
        'Este documento digital tiene plena validez institucional y auditora conforme a los procedimientos internos de Talento Humano y Calidad (BPM/GMP).',
        42,
        y + 54,
        { width: pageWidth - 24 }
      );

    y += boxHeight + 14;

    // 4. Tabla Detallada de Posiciones y Ocupantes
    const colWidths = [68, 138, 100, 96, 195, 62, 73]; // sum = 732
    const headers = ['Código', 'Cargo', 'Área', 'Nivel LS', 'Colaboradores / Ocupantes', 'Headcount', 'Reporta A'];

    const drawTableHeader = (headerY: number): number => {
      const hHeight = 20;
      doc.rect(30, headerY, pageWidth, hHeight).fill(COLOR_PRIMARY);
      let x = 30;
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#FFFFFF');
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], x + 4, headerY + 6, { width: colWidths[i] - 8, align: 'center' });
        x += colWidths[i];
      }
      return headerY + hHeight;
    };

    y = drawTableHeader(y);

    cargosData.forEach((c, idx) => {
      const ocList = c.ocupantes ?? [];
      const totalOc = c.total_ocupantes ?? ocList.length;
      const ocupantesStr =
        totalOc === 0
          ? '[VACANTE]'
          : ocList.map((o) => `• ${o.nombre_completo} (${o.antiguedad?.texto ?? 'N/D'})`).join('\n');

      const superior = c.nombre_cargo_superior || c.reporta_a || '—';

      doc.font('Helvetica').fontSize(7.5);
      const hCargo = doc.heightOfString(c.nombre_cargo, { width: colWidths[1] - 8 });
      const hArea = doc.heightOfString(c.area, { width: colWidths[2] - 8 });
      const hOc = doc.heightOfString(ocupantesStr, { width: colWidths[4] - 8 });
      const hSup = doc.heightOfString(superior, { width: colWidths[6] - 8 });
      const rowHeight = Math.max(18, Math.max(hCargo, hArea, hOc, hSup) + 8);

      if (y + rowHeight > doc.page.height - 30) {
        doc.addPage({ layout: 'landscape', size: 'LETTER', margin: 30 });
        y = drawTableHeader(30);
      }

      const bgColor = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      doc.rect(30, y, pageWidth, rowHeight).fillAndStroke(bgColor, '#CBD5E1');

      let x = 30;
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#0F172A');
      doc.text(c.id, x + 4, y + 4, { width: colWidths[0] - 8 });
      x += colWidths[0];

      doc.text(c.nombre_cargo, x + 4, y + 4, { width: colWidths[1] - 8 });
      x += colWidths[1];

      doc.font('Helvetica').fontSize(7.5).fillColor('#0F172A');
      doc.text(c.area, x + 4, y + 4, { width: colWidths[2] - 8 });
      x += colWidths[2];

      doc.text(c.nivel_ls, x + 4, y + 4, { width: colWidths[3] - 8 });
      x += colWidths[3];

      if (totalOc === 0) {
        doc.font('Helvetica-Bold').fillColor('#DC2626');
      } else {
        doc.font('Helvetica').fillColor('#0F172A');
      }
      doc.text(ocupantesStr, x + 4, y + 4, { width: colWidths[4] - 8 });
      x += colWidths[4];

      doc.font('Helvetica').fillColor('#0F172A');
      doc.text(`${totalOc} pax`, x + 4, y + 4, { width: colWidths[5] - 8 });
      x += colWidths[5];

      doc.text(superior, x + 4, y + 4, { width: colWidths[6] - 8 });

      y += rowHeight;
    });

    doc.end();
  });
}

export async function generarDocxDescripcionCargo(
  cargoInfo: Partial<Cargo> & { id: string; nombre_cargo: string; area: string; nivel_ls: string },
  descripcionData: Partial<DescripcionCargo>
): Promise<Buffer> {
  const versionStr = descripcionData.version_doc || 'v1.0';
  const fechaStr = new Date().toISOString().slice(0, 10);

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  };

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 65, type: WidthType.PERCENTAGE },
            borders: cellBorder,
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: 'LABORATORIOS LA SANTÉ S.A.\n', bold: true, size: 26, color: '004B87' }),
                  new TextRun({
                    text: 'Dirección de Talento Humano y Compensación\nDESCRIPCIÓN Y PERFIL DE CARGO',
                    size: 20,
                    color: '475569',
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 35, type: WidthType.PERCENTAGE },
            borders: cellBorder,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'DOCUMENTO CONTROLADO\n', bold: true, size: 18, color: 'DC2626' }),
                  new TextRun({
                    text: `Código: DC-${cargoInfo.id}\nVersión: ${versionStr}\nFecha: ${fechaStr}`,
                    size: 17,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const makeMetaRow = (l1: string, v1: string, l2: string, v2: string) =>
    new TableRow({
      children: [
        new TableCell({
          shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
          borders: cellBorder,
          children: [new Paragraph({ children: [new TextRun({ text: l1, bold: true, size: 17, color: '004B87' })] })],
        }),
        new TableCell({
          borders: cellBorder,
          children: [new Paragraph({ children: [new TextRun({ text: v1, size: 17 })] })],
        }),
        new TableCell({
          shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
          borders: cellBorder,
          children: [new Paragraph({ children: [new TextRun({ text: l2, bold: true, size: 17, color: '004B87' })] })],
        }),
        new TableCell({
          borders: cellBorder,
          children: [new Paragraph({ children: [new TextRun({ text: v2, size: 17 })] })],
        }),
      ],
    });

  const idTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      makeMetaRow('Nombre del Cargo:', cargoInfo.nombre_cargo || 'N/D', 'Código:', cargoInfo.id || 'N/D'),
      makeMetaRow('Área Organizacional:', cargoInfo.area || 'N/D', 'Nivel LS:', cargoInfo.nivel_ls || 'N/D'),
      makeMetaRow(
        'Reporta Directamente A:',
        cargoInfo.nombre_cargo_superior || cargoInfo.reporta_a || 'Máxima Autoridad',
        'Sede:',
        'Planta / Corporativo'
      ),
    ],
  });

  const makeSection = (titulo: string, contenido: string): Paragraph[] => [
    new Paragraph({
      spacing: { before: 200, after: 80 },
      children: [new TextRun({ text: titulo.toUpperCase(), bold: true, size: 20, color: '004B87' })],
    }),
    ...(contenido || 'No definido.')
      .split('\n')
      .map(
        (line) =>
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: line, size: 19, color: '1E293B' })],
          })
      ),
  ];

  const sigHeaders = ['Elaborado por (Talento Humano)', 'Revisado por (Jefatura de Área)', 'Aprobado por (Gerencia / Calidad)'];
  const sigTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: sigHeaders.map(
          (title) =>
            new TableCell({
              shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
              borders: cellBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: title, bold: true, size: 16 })],
                }),
              ],
            })
        ),
      }),
      new TableRow({
        children: sigHeaders.map(
          () =>
            new TableCell({
              borders: cellBorder,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: '\n\nFirma: _________________________\nFecha: _________________________',
                      size: 16,
                    }),
                  ],
                }),
              ],
            })
        ),
      }),
    ],
  });

  const children: Array<Paragraph | Table> = [
    headerTable,
    new Paragraph({ text: '' }),
    idTable,
    new Paragraph({ text: '' }),
    ...makeSection('1. Propósito y Misión del Cargo', descripcionData.mision || cargoInfo.mision || ''),
    ...makeSection('2. Responsabilidades y Funciones Principales', descripcionData.responsabilidades || ''),
    ...makeSection(
      '3. Requisitos Académicos y Formación',
      descripcionData.formacion_academica || cargoInfo.requisitos_educacion || ''
    ),
    ...makeSection(
      '4. Experiencia Laboral Requerida',
      descripcionData.experiencia || cargoInfo.experiencia_minima || ''
    ),
    ...makeSection(
      '5. Competencias Técnicas y de Calidad Farmacéutica',
      descripcionData.competencias_tecnicas || cargoInfo.competencias_clave || ''
    ),
    ...makeSection(
      '6. Competencias Organizacionales La Santé',
      descripcionData.competencias_organizacionales ||
        'Orientación al Resultado, Calidad y Rigor Técnico, Trabajo Colaborativo, Compromiso Ético.'
    ),
  ];

  if (descripcionData.indicadores_gestion) {
    children.push(...makeSection('7. Indicadores Clave de Gestión (KPIs)', descripcionData.indicadores_gestion));
  }

  children.push(new Paragraph({ text: '', spacing: { before: 300 } }), sigTable);

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1152, bottom: 1152, left: 1152, right: 1152 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

export function generarPlantillaExcel(): Buffer {
  const wb = XLSX.utils.book_new();

  const cargosSheet = XLSX.utils.json_to_sheet([
    {
      codigo_cargo: 'DIR-GEN',
      nombre_cargo: 'Dirección General',
      area: 'Presidencia & Dirección General',
      departamento: 'Dirección General',
      reporta_a_codigo: '',
      nivel_ls: 'Comite Ejecutivo',
      mision: 'Definir la estrategia corporativa y liderar la organización.',
    },
    {
      codigo_cargo: 'GER-GAR-CAL',
      nombre_cargo: 'Gerencia de Garantía de Calidad',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Calidad',
      reporta_a_codigo: 'DIR-GEN',
      nivel_ls: 'Grupo Gerencial',
      mision: 'Asegurar el cumplimiento de normatividad BPM y calidad farmacéutica.',
    },
    {
      codigo_cargo: 'COORD-VAL',
      nombre_cargo: 'Coordinación de Validaciones',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Calidad',
      reporta_a_codigo: 'GER-GAR-CAL',
      nivel_ls: 'Coordinador/Supervisor',
      mision: 'Coordinar protocolos de calificación y validación.',
    },
    {
      codigo_cargo: 'ESP-VAL',
      nombre_cargo: 'Especialista en Validación',
      area: 'Técnica y Aseguramiento de Calidad',
      departamento: 'Calidad',
      reporta_a_codigo: 'COORD-VAL',
      nivel_ls: 'Especialista',
      mision: 'Ejecutar pruebas analíticas y calificación técnica.',
    },
  ]);
  XLSX.utils.book_append_sheet(wb, cargosSheet, 'Cargos');

  const colabSheet = XLSX.utils.json_to_sheet([
    {
      documento: '80123456',
      nombre_completo: 'Carlos Restrepo Gómez',
      codigo_cargo: 'DIR-GEN',
      correo: 'carlos.restrepo@lasante.com.co',
      sede: 'Sede Corporativa',
      fecha_ingreso: '2015-03-01',
    },
    {
      documento: '52987123',
      nombre_completo: 'Ana Lucía Cárdenas',
      codigo_cargo: 'GER-GAR-CAL',
      correo: 'ana.cardenas@lasante.com.co',
      sede: 'Planta Bogotá',
      fecha_ingreso: '2020-04-12',
    },
    {
      documento: '1018456789',
      nombre_completo: 'Julián Esteban Rivera',
      codigo_cargo: 'COORD-VAL',
      correo: 'julian.rivera@lasante.com.co',
      sede: 'Planta Bogotá',
      fecha_ingreso: '2021-09-01',
    },
  ]);
  XLSX.utils.book_append_sheet(wb, colabSheet, 'Colaboradores');

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

export function importarExcelBuffer(
  buffer: Buffer,
  reemplazar: boolean
): { cargosImportados: number; colaboradoresImportados: number } {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  if (reemplazar) {
    clearAllData();
  }

  let cargosImportados = 0;
  let colaboradoresImportados = 0;

  if (wb.SheetNames.includes('Cargos')) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['Cargos']);
    for (const row of rows) {
      const codigo = row['codigo_cargo'];
      if (codigo !== undefined && codigo !== null && String(codigo).trim() !== '') {
        const repRaw = row['reporta_a_codigo'];
        const reportaA = repRaw !== undefined && repRaw !== null && String(repRaw).trim() !== '' ? String(repRaw).trim() : null;
        guardarCargo(
          {
            id: String(codigo).trim(),
            nombre_cargo: String(row['nombre_cargo'] ?? '').trim(),
            area: String(row['area'] ?? 'General').trim(),
            departamento: String(row['departamento'] ?? '').trim(),
            reporta_a: reportaA,
            nivel_ls: String(row['nivel_ls'] ?? 'Operativo').trim(),
            mision: String(row['mision'] ?? ''),
          },
          true
        );
        cargosImportados++;
      }
    }
  }

  if (wb.SheetNames.includes('Colaboradores')) {
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['Colaboradores']);
    for (const row of rows) {
      const doc = row['documento'];
      const codCargo = row['codigo_cargo'];
      if (doc !== undefined && doc !== null && codCargo !== undefined && codCargo !== null) {
        let fechaIng = '2024-01-01';
        const rawDate = row['fecha_ingreso'];
        if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
          fechaIng = rawDate.toISOString().slice(0, 10);
        } else if (rawDate !== undefined && rawDate !== null && String(rawDate).trim() !== '') {
          fechaIng = String(rawDate).trim().slice(0, 10);
        }
        guardarColaborador(
          {
            documento: String(doc).trim(),
            nombre_completo: String(row['nombre_completo'] ?? '').trim(),
            cargo_id: String(codCargo).trim(),
            correo: String(row['correo'] ?? ''),
            sede: String(row['sede'] ?? 'Planta Bogotá'),
            fecha_ingreso: fechaIng,
          },
          true
        );
        colaboradoresImportados++;
      }
    }
  }

  return { cargosImportados, colaboradoresImportados };
}
