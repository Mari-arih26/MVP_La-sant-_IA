import React, { useEffect, useState } from 'react';
import {
  NIVELES_LS,
  type Cargo,
  type DescripcionCargo,
  type ExternalAttachment,
} from '../shared/constants.ts';

interface DescripcionesModuleProps {
  areas: string[];
  refreshKey: number;
  onDataChanged: () => void;
}

export const DescripcionesModule: React.FC<DescripcionesModuleProps> = ({
  areas,
  refreshKey,
  onDataChanged,
}) => {
  const [tab, setTab] = useState<'consultar' | 'asistente' | 'subir'>('consultar');
  const [cargos, setCargos] = useState<Cargo[]>([]);

  // Consultar state
  const [consultaCargoId, setConsultaCargoId] = useState('');
  const [consultaDetalle, setConsultaDetalle] = useState<{
    cargo: Cargo;
    descripcion: DescripcionCargo | null;
  } | null>(null);

  // Asistente IA state
  const [tipoCargo, setTipoCargo] = useState<'existente' | 'nuevo'>('existente');
  const [destCargoId, setDestCargoId] = useState('');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoNivel, setNuevoNivel] = useState<string>('Especialista');
  const [nuevoArea, setNuevoArea] = useState('');
  const [notasExtra, setNotasExtra] = useState('');
  const [motorSel, setMotorSel] = useState<'interno' | 'gemini'>('interno');
  const [generando, setGenerando] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Preview editor state
  const [generatedPreview, setGeneratedPreview] = useState<{
    cargoId: string;
    nombreCargo: string;
    nivelLs: string;
    area: string;
    resultadoIaRaw?: string;
    mision: string;
    responsabilidades: string;
    formacion_academica: string;
    experiencia: string;
    competencias_tecnicas: string;
    competencias_organizacionales: string;
    indicadores_gestion: string;
  } | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [showRawIa, setShowRawIa] = useState(false);

  // Upload external attachment state
  const [uploadCargoId, setUploadCargoId] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [attachments, setAttachments] = useState<ExternalAttachment[]>([]);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/cargos')
      .then((r) => r.json())
      .then((list: Cargo[]) => {
        setCargos(list);
        if (list.length > 0) {
          setConsultaCargoId((prev) => prev || list[0].id);
          setDestCargoId((prev) => prev || list[0].id);
          setUploadCargoId((prev) => prev || list[0].id);
        }
        if (!nuevoArea && areas.length > 0) {
          setNuevoArea(areas[0]);
        }
      });
  }, [refreshKey, areas]);

  useEffect(() => {
    if (!consultaCargoId) return;
    fetch(`/api/descripciones/${encodeURIComponent(consultaCargoId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setConsultaDetalle(data));
  }, [consultaCargoId, refreshKey]);

  useEffect(() => {
    if (!uploadCargoId) return;
    fetch(`/api/descripciones/${encodeURIComponent(uploadCargoId)}/attachments`)
      .then((r) => r.json())
      .then((data) => setAttachments(data));
  }, [uploadCargoId, refreshKey]);

  const downloadDocx = async (cargoPayload: Partial<Cargo>, descPayload: Partial<DescripcionCargo>) => {
    const res = await fetch('/api/descripciones/docx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cargo: cargoPayload, descripcion: descPayload }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Descripcion_Cargo_LaSante_${cargoPayload.id || 'cargo'}.docx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleGenerar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    let nombreCargoIn = nuevoNombre.trim();
    let nivelLsIn = nuevoNivel;
    let areaIn = nuevoArea || areas[0] || 'General';
    let targetId = '';

    if (tipoCargo === 'existente') {
      const c = cargos.find((item) => item.id === destCargoId);
      if (!c) return;
      nombreCargoIn = c.nombre_cargo;
      nivelLsIn = c.nivel_ls;
      areaIn = c.area;
      targetId = c.id;
    } else {
      if (!nombreCargoIn) return;
      targetId = nombreCargoIn.toUpperCase().slice(0, 8);
    }

    setGenerando(true);
    setGenError(null);
    try {
      const res = await fetch('/api/descripciones/generar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre_cargo: nombreCargoIn,
          nivel_ls: nivelLsIn,
          area: areaIn,
          notas_clave: notasExtra,
          motor: motorSel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || 'Error al generar la descripción de cargo.');
        return;
      }
      setGeneratedPreview({
        cargoId: targetId,
        nombreCargo: nombreCargoIn,
        nivelLs: nivelLsIn,
        area: areaIn,
        resultadoIaRaw: data.resultado_ia_raw,
        mision: data.mision,
        responsabilidades: data.responsabilidades,
        formacion_academica: data.formacion_academica,
        experiencia: data.experiencia,
        competencias_tecnicas: data.competencias_tecnicas,
        competencias_organizacionales: data.competencias_organizacionales,
        indicadores_gestion: data.indicadores_gestion,
      });
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Error de conexión con el servidor.');
    } finally {
      setGenerando(false);
    }
  };

  const handleGuardarPreview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!generatedPreview) return;
    await fetch('/api/descripciones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cargo_id: generatedPreview.cargoId,
        version_doc: 'v1.0',
        mision: generatedPreview.mision,
        responsabilidades: generatedPreview.responsabilidades,
        formacion_academica: generatedPreview.formacion_academica,
        experiencia: generatedPreview.experiencia,
        competencias_tecnicas: generatedPreview.competencias_tecnicas,
        competencias_organizacionales: generatedPreview.competencias_organizacionales,
        indicadores_gestion: generatedPreview.indicadores_gestion,
        autor: 'Talento Humano La Santé',
      }),
    });
    setSaveMsg(
      `✅ ¡Descripción de cargo guardada exitosamente para '${generatedPreview.nombreCargo}'!`
    );
    onDataChanged();
  };

  const handleUploadAttachment = async () => {
    if (!uploadFile || !uploadCargoId) return;
    const fd = new FormData();
    fd.append('file', uploadFile);
    const res = await fetch(`/api/descripciones/${encodeURIComponent(uploadCargoId)}/attachments`, {
      method: 'POST',
      body: fd,
    });
    if (res.ok) {
      setUploadMsg(`¡Archivo almacenado y asociado a ${uploadCargoId} con éxito!`);
      setUploadFile(null);
      const list = await fetch(
        `/api/descripciones/${encodeURIComponent(uploadCargoId)}/attachments`
      ).then((r) => r.json());
      setAttachments(list);
    }
  };

  const cInfo = consultaDetalle?.cargo;
  const dActual = consultaDetalle?.descripcion;
  const misionVer =
    (dActual?.mision || cInfo?.mision) ?? 'Sin misión registrada.';
  const respVer =
    dActual?.responsabilidades ||
    'Consulte el documento institucional o genere una versión enriquecida en la pestaña de asistente.';
  const eduVer = dActual?.formacion_academica || cInfo?.requisitos_educacion || 'No especificado.';
  const expVer = dActual?.experiencia || cInfo?.experiencia_minima || 'No especificado.';
  const compTecVer =
    dActual?.competencias_tecnicas || cInfo?.competencias_clave || 'No especificado.';
  const compOrgVer =
    dActual?.competencias_organizacionales ||
    'Calidad, Integridad, Orientación al Resultado, Colaboración.';

  return (
    <div>
      <div className="module-header">
        <h2>📄 Descripciones de Cargo &amp; Asistente Inteligente</h2>
        <p>
          Consulte, estandarice y cree nuevas{' '}
          <b>Descripciones de Cargo oficiales para Laboratorios La Santé</b> apoyándose en
          inteligencia artificial y en las mejores prácticas de la industria farmacéutica.
        </p>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'consultar' ? 'active' : ''}`}
          onClick={() => setTab('consultar')}
        >
          🔍 Consultar / Descargar Descriptivo Existente
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'asistente' ? 'active' : ''}`}
          onClick={() => setTab('asistente')}
        >
          ✨ Redactar Nueva Descripción (Asistente IA)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'subir' ? 'active' : ''}`}
          onClick={() => setTab('subir')}
        >
          📤 Cargar Archivo de Descripción Externa
        </button>
      </div>

      {tab === 'consultar' && (
        <div>
          <div className="field-group">
            <label className="field-label">Seleccione el cargo a inspeccionar:</label>
            <select
              className="select"
              value={consultaCargoId}
              onChange={(e) => setConsultaCargoId(e.target.value)}
            >
              {cargos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre_cargo} ({c.id} - {c.nivel_ls})
                </option>
              ))}
            </select>
          </div>

          {cInfo && (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                  marginTop: 12,
                }}
              >
                <div>
                  <h3 style={{ color: '#0F172A', fontSize: 22 }}>{cInfo.nombre_cargo}</h3>
                  <p style={{ fontSize: 13, color: '#64748B' }}>
                    <b>Código:</b> <code>{cInfo.id}</code> | <b>Área:</b> {cInfo.area} |{' '}
                    <b>Nivel LS:</b> <code>{cInfo.nivel_ls}</code>
                  </p>
                </div>
                <div className="metric-card" style={{ minWidth: 210 }}>
                  <div className="metric-label">Ocupantes Actuales</div>
                  <div className="metric-value" style={{ fontSize: 22 }}>
                    {cInfo.total_ocupantes ?? 0} colaboradores
                  </div>
                </div>
              </div>

              <hr className="divider" />

              <h4 style={{ marginBottom: 8 }}>🎯 1. Misión y Propósito</h4>
              <div className="alert alert-info">{misionVer}</div>

              <h4 style={{ marginBottom: 8 }}>📋 2. Responsabilidades Principales</h4>
              <div style={{ whiteSpace: 'pre-line', fontSize: 14, marginBottom: 18 }}>
                {respVer}
              </div>

              <div className="grid-2" style={{ marginBottom: 16 }}>
                <div>
                  <h4 style={{ marginBottom: 6 }}>🎓 3. Formación Académica</h4>
                  <p style={{ fontSize: 14, marginBottom: 14 }}>{eduVer}</p>
                  <h4 style={{ marginBottom: 6 }}>⏳ 4. Experiencia Requerida</h4>
                  <p style={{ fontSize: 14 }}>{expVer}</p>
                </div>
                <div>
                  <h4 style={{ marginBottom: 6 }}>🧪 5. Competencias Técnicas</h4>
                  <p style={{ fontSize: 14, marginBottom: 14 }}>{compTecVer}</p>
                  <h4 style={{ marginBottom: 6 }}>🤝 6. Competencias Organizacionales</h4>
                  <p style={{ fontSize: 14 }}>{compOrgVer}</p>
                </div>
              </div>

              <hr className="divider" />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  downloadDocx(
                    cInfo,
                    dActual ?? {
                      version_doc: 'v1.0',
                      mision: misionVer,
                      responsabilidades: respVer,
                      formacion_academica: eduVer,
                      experiencia: expVer,
                      competencias_tecnicas: compTecVer,
                      competencias_organizacionales:
                        'Rigor en Calidad, Integridad Ética, Trabajo en Equipo.',
                      indicadores_gestion: 'Cumplimiento del plan de trabajo anual.',
                    }
                  )
                }
              >
                📥 Descargar Descripción Oficial en Word (.docx)
              </button>
            </>
          )}
        </div>
      )}

      {tab === 'asistente' && (
        <div>
          <h4 style={{ marginBottom: 4 }}>✨ Asistente Inteligente de Redacción de Descripciones</h4>
          <p style={{ fontSize: 13, color: '#64748B', marginBottom: 14 }}>
            Cree o actualice el descriptivo de un cargo en segundos. El asistente utiliza la
            taxonomía y estándares farmacéuticos de La Santé.
          </p>

          <form className="form-box" onSubmit={handleGenerar}>
            <div className="grid-2">
              <div>
                <label className="field-label">¿Para qué cargo es la descripción?</label>
                <div className="radio-row">
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="tipoCargo"
                      checked={tipoCargo === 'existente'}
                      onChange={() => setTipoCargo('existente')}
                    />
                    Cargo existente en la estructura
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="tipoCargo"
                      checked={tipoCargo === 'nuevo'}
                      onChange={() => setTipoCargo('nuevo')}
                    />
                    Nuevo cargo a crear
                  </label>
                </div>

                {tipoCargo === 'existente' ? (
                  <div className="field-group">
                    <label className="field-label">Seleccione el cargo:</label>
                    <select
                      className="select"
                      value={destCargoId}
                      onChange={(e) => setDestCargoId(e.target.value)}
                    >
                      {cargos.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id} - {c.nombre_cargo}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="field-group">
                      <label className="field-label">Nombre del Nuevo Cargo:</label>
                      <input
                        type="text"
                        className="input"
                        value={nuevoNombre}
                        onChange={(e) => setNuevoNombre(e.target.value)}
                        placeholder="Ej: Especialista en Farmacovigilancia y Tecnovigilancia"
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Nivel LS:</label>
                      <select
                        className="select"
                        value={nuevoNivel}
                        onChange={(e) => setNuevoNivel(e.target.value)}
                      >
                        {NIVELES_LS.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label">Área Organizacional:</label>
                      <select
                        className="select"
                        value={nuevoArea}
                        onChange={(e) => setNuevoArea(e.target.value)}
                      >
                        {areas.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div>
                <div className="field-group">
                  <label className="field-label">
                    Palabras clave, enfoque o requerimientos especiales (Opcional):
                  </label>
                  <textarea
                    className="textarea"
                    value={notasExtra}
                    onChange={(e) => setNotasExtra(e.target.value)}
                    placeholder="Ej: Reportes periódicos de seguridad, atención de eventos adversos, contacto directo con INVIMA, manejo de base de datos VigiFlow."
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">Motor de Generación:</label>
                  <select
                    className="select"
                    value={motorSel}
                    onChange={(e) => setMotorSel(e.target.value as 'interno' | 'gemini')}
                  >
                    <option value="interno">
                      🧠 Motor Farmacéutico Interno La Santé (Offline / Rápido)
                    </option>
                    <option value="gemini">✨ Gemini AI (Servidor La Santé)</option>
                  </select>
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={generando}>
              {generando
                ? '⏳ Generando contenido estructurado...'
                : '⚡ Redactar Descripción Automáticamente'}
            </button>

            {genError && (
              <div className="alert alert-error" style={{ marginTop: 14 }}>
                {genError}
              </div>
            )}
          </form>

          {generatedPreview && (
            <div style={{ marginTop: 22 }}>
              <hr className="divider" />
              <h3 style={{ marginBottom: 4 }}>
                ✏️ Vista Previa y Edición del Descriptivo Generado
              </h3>
              <p style={{ fontSize: 13, color: '#64748B', marginBottom: 14 }}>
                Revise y ajuste cualquier texto antes de guardar en la base de datos o exportar a
                Word.
              </p>

              {generatedPreview.resultadoIaRaw && (
                <div className="expander" style={{ marginBottom: 16 }}>
                  <button
                    type="button"
                    className="expander-header"
                    onClick={() => setShowRawIa((v) => !v)}
                  >
                    <span>Ver respuesta detallada de Gemini AI</span>
                    <span>{showRawIa ? '▲' : '▼'}</span>
                  </button>
                  {showRawIa && (
                    <div className="expander-body" style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>
                      {generatedPreview.resultadoIaRaw}
                    </div>
                  )}
                </div>
              )}

              <form className="form-box" onSubmit={handleGuardarPreview}>
                <div className="field-group">
                  <label className="field-label">1. Propósito y Misión:</label>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 100 }}
                    value={generatedPreview.mision}
                    onChange={(e) =>
                      setGeneratedPreview({ ...generatedPreview, mision: e.target.value })
                    }
                  />
                </div>

                <div className="field-group">
                  <label className="field-label">2. Responsabilidades y Funciones Principales:</label>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 150 }}
                    value={generatedPreview.responsabilidades}
                    onChange={(e) =>
                      setGeneratedPreview({
                        ...generatedPreview,
                        responsabilidades: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="grid-2">
                  <div>
                    <div className="field-group">
                      <label className="field-label">3. Formación Académica:</label>
                      <textarea
                        className="textarea"
                        value={generatedPreview.formacion_academica}
                        onChange={(e) =>
                          setGeneratedPreview({
                            ...generatedPreview,
                            formacion_academica: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">4. Experiencia Requerida:</label>
                      <textarea
                        className="textarea"
                        value={generatedPreview.experiencia}
                        onChange={(e) =>
                          setGeneratedPreview({
                            ...generatedPreview,
                            experiencia: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <div className="field-group">
                      <label className="field-label">5. Competencias Técnicas:</label>
                      <textarea
                        className="textarea"
                        value={generatedPreview.competencias_tecnicas}
                        onChange={(e) =>
                          setGeneratedPreview({
                            ...generatedPreview,
                            competencias_tecnicas: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">6. Competencias Organizacionales:</label>
                      <textarea
                        className="textarea"
                        value={generatedPreview.competencias_organizacionales}
                        onChange={(e) =>
                          setGeneratedPreview({
                            ...generatedPreview,
                            competencias_organizacionales: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">7. Indicadores Clave (KPIs):</label>
                  <input
                    type="text"
                    className="input"
                    value={generatedPreview.indicadores_gestion}
                    onChange={(e) =>
                      setGeneratedPreview({
                        ...generatedPreview,
                        indicadores_gestion: e.target.value,
                      })
                    }
                  />
                </div>

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button type="submit" className="btn btn-primary">
                    💾 Guardar en Base de Datos de La Santé
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      downloadDocx(
                        {
                          id: generatedPreview.cargoId,
                          nombre_cargo: generatedPreview.nombreCargo,
                          nivel_ls: generatedPreview.nivelLs,
                          area: generatedPreview.area,
                          reporta_a: 'Jefatura Inmediata',
                        },
                        {
                          version_doc: 'v1.0',
                          mision: generatedPreview.mision,
                          responsabilidades: generatedPreview.responsabilidades,
                          formacion_academica: generatedPreview.formacion_academica,
                          experiencia: generatedPreview.experiencia,
                          competencias_tecnicas: generatedPreview.competencias_tecnicas,
                          competencias_organizacionales:
                            generatedPreview.competencias_organizacionales,
                          indicadores_gestion: generatedPreview.indicadores_gestion,
                          autor: 'Talento Humano La Santé',
                        }
                      )
                    }
                  >
                    📥 Descargar este borrador en Word (.docx)
                  </button>
                </div>

                {saveMsg && (
                  <div className="alert alert-success" style={{ marginTop: 14 }}>
                    {saveMsg}
                  </div>
                )}
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'subir' && (
        <div className="form-box">
          <h4 style={{ marginBottom: 4 }}>📤 Cargar Documento Externo (.docx, .pdf, .txt)</h4>
          <p style={{ fontSize: 13, color: '#64748B', marginBottom: 14 }}>
            Si ya tiene descripciones de cargo previamente redactadas en Word o PDF, súbalas aquí
            para asociarlas a la estructura.
          </p>

          <div className="field-group">
            <label className="field-label">Asociar archivo al cargo:</label>
            <select
              className="select"
              value={uploadCargoId}
              onChange={(e) => setUploadCargoId(e.target.value)}
            >
              {cargos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} - {c.nombre_cargo}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Seleccione el archivo de la descripción de cargo:</label>
            <input
              type="file"
              accept=".docx,.pdf,.txt"
              className="input"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
            />
          </div>

          {uploadFile && (
            <div style={{ marginBottom: 14 }}>
              <div className="alert alert-success">
                Archivo recibido: <b>{uploadFile.name}</b> ({(uploadFile.size / 1024).toFixed(1)} KB)
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleUploadAttachment}
              >
                Asociar y Almacenar en Repositorio
              </button>
            </div>
          )}

          {uploadMsg && <div className="alert alert-success">{uploadMsg}</div>}

          {attachments.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h5 style={{ marginBottom: 8 }}>Archivos Asociados a {uploadCargoId}</h5>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Archivo</th>
                      <th>Tamaño</th>
                      <th>Fecha</th>
                      <th>Descarga</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attachments.map((att) => (
                      <tr key={att.id}>
                        <td>{att.filename}</td>
                        <td>{(att.size / 1024).toFixed(1)} KB</td>
                        <td>{att.uploaded_at}</td>
                        <td>
                          <a href={`/api/attachments/${att.id}/download`} download={att.filename}>
                            Descargar
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
