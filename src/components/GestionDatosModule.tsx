import React, { useEffect, useState } from 'react';
import { NIVELES_LS, type Cargo, type Colaborador } from '../shared/constants.ts';

interface GestionDatosModuleProps {
  areas: string[];
  refreshKey: number;
  onDataChanged: () => void;
}

const SEDES = [
  'Planta Bogotá',
  'Sede Corporativa',
  'Regional Bogotá Norte',
  'Regional Bogotá Sur',
  'Regional Cundinamarca',
  'Regional Occidente',
];

export const GestionDatosModule: React.FC<GestionDatosModuleProps> = ({
  areas,
  refreshKey,
  onDataChanged,
}) => {
  const [tab, setTab] = useState<'excel' | 'cargos' | 'colaboradores'>('excel');

  // Excel state
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [modoCarga, setModoCarga] = useState<'actualizar' | 'reemplazar'>('actualizar');
  const [excelStatus, setExcelStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(
    null
  );
  const [importing, setImporting] = useState(false);

  // Cargos & Colaboradores lists
  const [cargos, setCargos] = useState<Cargo[]>([]);
  const [colabs, setColabs] = useState<Colaborador[]>([]);

  // Cargo form state
  const [modoCargo, setModoCargo] = useState<'nuevo' | 'editar'>('nuevo');
  const [cargoEditId, setCargoEditId] = useState('');
  const [cargoId, setCargoId] = useState('');
  const [nombreCargo, setNombreCargo] = useState('');
  const [areaCargo, setAreaCargo] = useState('');
  const [reportaA, setReportaA] = useState('');
  const [nivelCargo, setNivelCargo] = useState<string>('Especialista');
  const [misionCargo, setMisionCargo] = useState('');
  const [cargoDelId, setCargoDelId] = useState('');
  const [showDelCargo, setShowDelCargo] = useState(false);
  const [cargoStatus, setCargoStatus] = useState<{ type: 'success' | 'error' | 'warning'; msg: string } | null>(
    null
  );

  // Colaborador form state
  const [modoColab, setModoColab] = useState<'nuevo' | 'editar'>('nuevo');
  const [colabEditDoc, setColabEditDoc] = useState('');
  const [docIn, setDocIn] = useState('');
  const [nomIn, setNomIn] = useState('');
  const [cargoSelIn, setCargoSelIn] = useState('');
  const [correoIn, setCorreoIn] = useState('');
  const [sedeIn, setSedeIn] = useState('Planta Bogotá');
  const [fechaIn, setFechaIn] = useState(() => new Date().toISOString().slice(0, 10));
  const [busqColab, setBusqColab] = useState('');
  const [colabDelDoc, setColabDelDoc] = useState('');
  const [showDelColab, setShowDelColab] = useState(false);
  const [colabStatus, setColabStatus] = useState<{ type: 'success' | 'error' | 'warning'; msg: string } | null>(
    null
  );

  const areaOptions =
    areas.length > 0
      ? areas
      : [
          'Técnica y Aseguramiento de Calidad',
          'Operaciones y Manufactura',
          'Comercial y Mercadeo',
          'Talento Humano',
        ];

  useEffect(() => {
    Promise.all([
      fetch('/api/cargos').then((r) => r.json()),
      fetch('/api/colaboradores').then((r) => r.json()),
    ]).then(([cList, colList]: [Cargo[], Colaborador[]]) => {
      setCargos(cList);
      setColabs(colList);
      if (!areaCargo && areaOptions.length > 0) {
        setAreaCargo(areaOptions[0]);
      }
      if (!cargoEditId && cList.length > 0) setCargoEditId(cList[0].id);
      if (!cargoDelId && cList.length > 0) setCargoDelId(cList[0].id);
      if (!cargoSelIn && cList.length > 0) setCargoSelIn(cList[0].id);
      if (!colabEditDoc && colList.length > 0) setColabEditDoc(colList[0].documento);
      if (!colabDelDoc && colList.length > 0) setColabDelDoc(colList[0].documento);
    });
  }, [refreshKey]);

  // Sync cargo form when switching to edit
  useEffect(() => {
    if (modoCargo === 'editar') {
      const target = cargos.find((c) => c.id === cargoEditId);
      if (target) {
        setCargoId(target.id);
        setNombreCargo(target.nombre_cargo);
        setAreaCargo(target.area);
        setReportaA(target.reporta_a ?? '');
        setNivelCargo(target.nivel_ls);
        setMisionCargo(target.mision ?? '');
      }
    } else {
      setCargoId('');
      setNombreCargo('');
      setAreaCargo(areaOptions[0] ?? '');
      setReportaA('');
      setNivelCargo('Especialista');
      setMisionCargo('');
    }
  }, [modoCargo, cargoEditId, cargos]);

  // Sync colaborador form when switching to edit
  useEffect(() => {
    if (modoColab === 'editar') {
      const target = colabs.find((c) => c.documento === colabEditDoc);
      if (target) {
        setDocIn(target.documento);
        setNomIn(target.nombre_completo);
        setCargoSelIn(target.cargo_id);
        setCorreoIn(target.correo ?? '');
        setSedeIn(SEDES.includes(target.sede) ? target.sede : 'Planta Bogotá');
        setFechaIn(target.fecha_ingreso);
      }
    } else {
      setDocIn('');
      setNomIn('');
      setCargoSelIn(cargos[0]?.id ?? '');
      setCorreoIn('');
      setSedeIn('Planta Bogotá');
      setFechaIn(new Date().toISOString().slice(0, 10));
    }
  }, [modoColab, colabEditDoc, colabs, cargos]);

  const handleImportExcel = async () => {
    if (!excelFile) return;
    setImporting(true);
    setExcelStatus(null);
    try {
      const fd = new FormData();
      fd.append('file', excelFile);
      fd.append('modo', modoCarga);
      const res = await fetch('/api/excel/import', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setExcelStatus({ type: 'error', msg: data.error || 'Error al procesar el archivo Excel.' });
      } else {
        setExcelStatus({
          type: 'success',
          msg: `¡Datos importados y estructura actualizada exitosamente! (${data.cargosImportados} cargos, ${data.colaboradoresImportados} colaboradores)`,
        });
        setExcelFile(null);
        onDataChanged();
      }
    } catch (err) {
      setExcelStatus({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Error al procesar el archivo Excel.',
      });
    } finally {
      setImporting(false);
    }
  };

  const handleSaveCargo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargoStatus(null);
    if (!cargoId.trim() || !nombreCargo.trim()) {
      setCargoStatus({ type: 'error', msg: 'El código y el nombre del cargo son obligatorios.' });
      return;
    }
    const payload = {
      id: cargoId.trim(),
      nombre_cargo: nombreCargo.trim(),
      area: areaCargo.trim(),
      departamento: areaCargo.trim(),
      reporta_a: reportaA ? reportaA : null,
      nivel_ls: nivelCargo,
      mision: misionCargo.trim(),
    };
    const isNew = modoCargo === 'nuevo';
    const res = await fetch(isNew ? '/api/cargos' : `/api/cargos/${encodeURIComponent(cargoId.trim())}`, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      setCargoStatus({ type: 'error', msg: err.error || 'Error guardando cargo.' });
      return;
    }
    setCargoStatus({ type: 'success', msg: '¡Cargo guardado exitosamente!' });
    onDataChanged();
  };

  const handleDeleteCargo = async () => {
    if (!cargoDelId) return;
    await fetch(`/api/cargos/${encodeURIComponent(cargoDelId)}`, { method: 'DELETE' });
    setCargoStatus({ type: 'warning', msg: `Cargo ${cargoDelId} eliminado.` });
    onDataChanged();
  };

  const handleSaveColab = async (e: React.FormEvent) => {
    e.preventDefault();
    setColabStatus(null);
    if (!docIn.trim() || !nomIn.trim()) {
      setColabStatus({ type: 'error', msg: 'Cédula y Nombre son obligatorios.' });
      return;
    }
    const payload = {
      documento: docIn.trim(),
      nombre_completo: nomIn.trim(),
      cargo_id: cargoSelIn,
      correo: correoIn.trim(),
      sede: sedeIn,
      fecha_ingreso: fechaIn,
      estado: 'Activo',
    };
    const isNew = modoColab === 'nuevo';
    const res = await fetch(
      isNew ? '/api/colaboradores' : `/api/colaboradores/${encodeURIComponent(docIn.trim())}`,
      {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      const err = await res.json();
      setColabStatus({ type: 'error', msg: err.error || 'Error guardando colaborador.' });
      return;
    }
    setColabStatus({ type: 'success', msg: '¡Colaborador guardado exitosamente!' });
    onDataChanged();
  };

  const handleDeleteColab = async () => {
    if (!colabDelDoc) return;
    await fetch(`/api/colaboradores/${encodeURIComponent(colabDelDoc)}`, { method: 'DELETE' });
    setColabStatus({
      type: 'warning',
      msg: `Colaborador ${colabDelDoc} retirado de la estructura.`,
    });
    onDataChanged();
  };

  const colabsFiltrados = colabs.filter(
    (c) =>
      !busqColab ||
      c.nombre_completo.toLowerCase().includes(busqColab.toLowerCase()) ||
      c.documento.includes(busqColab)
  );

  return (
    <div>
      <div className="module-header">
        <h2>👥 Gestión de Estructura y Colaboradores</h2>
        <p>
          Cargue archivos masivos en <b>Excel (.xlsx)</b>, descargue la plantilla corporativa o cree
          y modifique cargos y colaboradores en tiempo real sin salir de la plataforma.
        </p>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'excel' ? 'active' : ''}`}
          onClick={() => setTab('excel')}
        >
          📊 Carga y Descarga de Excel
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'cargos' ? 'active' : ''}`}
          onClick={() => setTab('cargos')}
        >
          🏛️ Administrar Cargos
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'colaboradores' ? 'active' : ''}`}
          onClick={() => setTab('colaboradores')}
        >
          👤 Administrar Colaboradores
        </button>
      </div>

      {tab === 'excel' && (
        <div className="grid-2">
          <div className="form-box">
            <h4 style={{ marginBottom: 8 }}>📥 1. Descargar Plantilla Oficial</h4>
            <p style={{ fontSize: 13.5, color: '#475569', marginBottom: 14 }}>
              Descargue el formato estándar en Excel con las hojas preconfiguradas de <b>Cargos</b>{' '}
              y <b>Colaboradores</b>.
            </p>
            <a
              href="/api/excel/template"
              download="Plantilla_Organigrama_LaSante.xlsx"
              className="btn btn-primary"
              style={{ textDecoration: 'none' }}
            >
              ⬇️ Descargar Plantilla Excel (.xlsx)
            </a>
            <p style={{ fontSize: 12, color: '#64748B', marginTop: 12 }}>
              Nota: Los valores en &apos;nivel_ls&apos; deben coincidir exactamente con los 7
              niveles institucionales de La Santé.
            </p>
          </div>

          <div className="form-box">
            <h4 style={{ marginBottom: 8 }}>📤 2. Subir Archivo Excel Actualizado</h4>
            <div className="field-group">
              <label className="field-label">Arrastre o seleccione el archivo Excel (.xlsx):</label>
              <input
                type="file"
                accept=".xlsx,.xls"
                className="input"
                onChange={(e) => setExcelFile(e.target.files?.[0] ?? null)}
              />
            </div>

            <div className="field-group">
              <label className="field-label">Modo de actualización:</label>
              <div className="radio-row">
                <label className="radio-option">
                  <input
                    type="radio"
                    name="modoCarga"
                    checked={modoCarga === 'actualizar'}
                    onChange={() => setModoCarga('actualizar')}
                  />
                  Actualizar / Agregar (sin borrar previos)
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="modoCarga"
                    checked={modoCarga === 'reemplazar'}
                    onChange={() => setModoCarga('reemplazar')}
                  />
                  Reemplazar toda la estructura
                </label>
              </div>
            </div>

            {excelFile && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={importing}
                onClick={handleImportExcel}
              >
                {importing ? '⏳ Procesando...' : '🚀 Procesar e Importar Datos'}
              </button>
            )}

            {excelStatus && (
              <div className={`alert alert-${excelStatus.type}`} style={{ marginTop: 14 }}>
                {excelStatus.msg}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'cargos' && (
        <div className="grid-split">
          <div>
            <h4 style={{ marginBottom: 10 }}>➕ Crear / Editar Cargo</h4>
            <div className="radio-row">
              <label className="radio-option">
                <input
                  type="radio"
                  name="modoCargo"
                  checked={modoCargo === 'nuevo'}
                  onChange={() => setModoCargo('nuevo')}
                />
                Crear Nuevo Cargo
              </label>
              <label className="radio-option">
                <input
                  type="radio"
                  name="modoCargo"
                  checked={modoCargo === 'editar'}
                  onChange={() => setModoCargo('editar')}
                />
                Modificar Existente
              </label>
            </div>

            {modoCargo === 'editar' && cargos.length > 0 && (
              <div className="field-group">
                <label className="field-label">Seleccione el cargo a modificar:</label>
                <select
                  className="select"
                  value={cargoEditId}
                  onChange={(e) => setCargoEditId(e.target.value)}
                >
                  {cargos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} - {c.nombre_cargo}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form className="form-box" onSubmit={handleSaveCargo}>
              <div className="field-group">
                <label className="field-label">Código / ID del Cargo:</label>
                <input
                  type="text"
                  className="input"
                  value={cargoId}
                  onChange={(e) => setCargoId(e.target.value)}
                  disabled={modoCargo === 'editar'}
                  placeholder="Ej: ESP-CAL"
                />
              </div>

              <div className="field-group">
                <label className="field-label">Nombre del Cargo:</label>
                <input
                  type="text"
                  className="input"
                  value={nombreCargo}
                  onChange={(e) => setNombreCargo(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Área:</label>
                <select
                  className="select"
                  value={areaCargo}
                  onChange={(e) => setAreaCargo(e.target.value)}
                >
                  {areaOptions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label">Reporta a:</label>
                <select
                  className="select"
                  value={reportaA}
                  onChange={(e) => setReportaA(e.target.value)}
                >
                  <option value="">(Ninguno - Máxima Jerarquía)</option>
                  {cargos
                    .filter((c) => modoCargo === 'nuevo' || c.id !== cargoEditId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} - {c.nombre_cargo}
                      </option>
                    ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label">Nivel LS:</label>
                <select
                  className="select"
                  value={nivelCargo}
                  onChange={(e) => setNivelCargo(e.target.value)}
                >
                  {NIVELES_LS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label">Misión del Cargo:</label>
                <textarea
                  className="textarea"
                  value={misionCargo}
                  onChange={(e) => setMisionCargo(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary">
                💾 Guardar Cargo
              </button>

              {cargoStatus && (
                <div className={`alert alert-${cargoStatus.type}`} style={{ marginTop: 12 }}>
                  {cargoStatus.msg}
                </div>
              )}
            </form>
          </div>

          <div>
            <h4 style={{ marginBottom: 10 }}>📋 Catálogo Actual de Cargos</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cargo</th>
                    <th>Área</th>
                    <th>Nivel LS</th>
                    <th>Reporta A</th>
                    <th>Ocupantes</th>
                  </tr>
                </thead>
                <tbody>
                  {cargos.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <code>{c.id}</code>
                      </td>
                      <td>
                        <strong>{c.nombre_cargo}</strong>
                      </td>
                      <td>{c.area}</td>
                      <td>{c.nivel_ls}</td>
                      <td>{c.nombre_cargo_superior || c.reporta_a || '—'}</td>
                      <td>{c.total_ocupantes ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {cargos.length > 0 && (
              <div className="expander">
                <button
                  type="button"
                  className="expander-header"
                  onClick={() => setShowDelCargo((v) => !v)}
                >
                  <span>🗑️ Zona de Peligro: Eliminar Cargo</span>
                  <span>{showDelCargo ? '▲' : '▼'}</span>
                </button>
                {showDelCargo && (
                  <div className="expander-body">
                    <div className="field-group">
                      <label className="field-label">Cargo a eliminar:</label>
                      <select
                        className="select"
                        value={cargoDelId}
                        onChange={(e) => setCargoDelId(e.target.value)}
                      >
                        {cargos.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.id} - {c.nombre_cargo}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="button" className="btn btn-danger" onClick={handleDeleteCargo}>
                      Confirmar Eliminación del Cargo
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'colaboradores' && (
        <div className="grid-split">
          <div>
            <h4 style={{ marginBottom: 10 }}>👤 Registrar / Editar Colaborador</h4>
            <div className="radio-row">
              <label className="radio-option">
                <input
                  type="radio"
                  name="modoColab"
                  checked={modoColab === 'nuevo'}
                  onChange={() => setModoColab('nuevo')}
                />
                Nuevo Ingreso / Colaborador
              </label>
              <label className="radio-option">
                <input
                  type="radio"
                  name="modoColab"
                  checked={modoColab === 'editar'}
                  onChange={() => setModoColab('editar')}
                />
                Modificar Existente
              </label>
            </div>

            {modoColab === 'editar' && colabs.length > 0 && (
              <div className="field-group">
                <label className="field-label">Seleccione colaborador por documento:</label>
                <select
                  className="select"
                  value={colabEditDoc}
                  onChange={(e) => setColabEditDoc(e.target.value)}
                >
                  {colabs.map((c) => (
                    <option key={c.documento} value={c.documento}>
                      {c.documento} - {c.nombre_completo}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form className="form-box" onSubmit={handleSaveColab}>
              <div className="field-group">
                <label className="field-label">Número de Documento / Cédula:</label>
                <input
                  type="text"
                  className="input"
                  value={docIn}
                  onChange={(e) => setDocIn(e.target.value)}
                  disabled={modoColab === 'editar'}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Nombre Completo:</label>
                <input
                  type="text"
                  className="input"
                  value={nomIn}
                  onChange={(e) => setNomIn(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Cargo Asignado:</label>
                <select
                  className="select"
                  value={cargoSelIn}
                  onChange={(e) => setCargoSelIn(e.target.value)}
                >
                  {cargos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} - {c.nombre_cargo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label">Correo Electrónico Corporativo:</label>
                <input
                  type="email"
                  className="input"
                  value={correoIn}
                  onChange={(e) => setCorreoIn(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Sede:</label>
                <select
                  className="select"
                  value={sedeIn}
                  onChange={(e) => setSedeIn(e.target.value)}
                >
                  {SEDES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label">Fecha de Ingreso a La Santé:</label>
                <input
                  type="date"
                  className="input"
                  value={fechaIn}
                  onChange={(e) => setFechaIn(e.target.value)}
                />
              </div>

              <button type="submit" className="btn btn-primary">
                💾 Guardar Colaborador
              </button>

              {colabStatus && (
                <div className={`alert alert-${colabStatus.type}`} style={{ marginTop: 12 }}>
                  {colabStatus.msg}
                </div>
              )}
            </form>
          </div>

          <div>
            <h4 style={{ marginBottom: 10 }}>👥 Listado de Ocupantes Activos</h4>
            <div className="field-group">
              <input
                type="text"
                className="input"
                value={busqColab}
                onChange={(e) => setBusqColab(e.target.value)}
                placeholder="Buscar colaborador en lista: Cédula o nombre..."
              />
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doc</th>
                    <th>Nombre</th>
                    <th>Cargo</th>
                    <th>Nivel LS</th>
                    <th>Antigüedad</th>
                    <th>Ingreso</th>
                  </tr>
                </thead>
                <tbody>
                  {colabsFiltrados.map((c) => (
                    <tr key={c.documento}>
                      <td>{c.documento}</td>
                      <td>
                        <strong>{c.nombre_completo}</strong>
                      </td>
                      <td>{c.nombre_cargo}</td>
                      <td>{c.nivel_ls}</td>
                      <td>{c.antiguedad?.texto ?? 'N/D'}</td>
                      <td>{c.fecha_ingreso}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {colabs.length > 0 && (
              <div className="expander">
                <button
                  type="button"
                  className="expander-header"
                  onClick={() => setShowDelColab((v) => !v)}
                >
                  <span>🗑️ Dar de Baja Colaborador</span>
                  <span>{showDelColab ? '▲' : '▼'}</span>
                </button>
                {showDelColab && (
                  <div className="expander-body">
                    <div className="field-group">
                      <label className="field-label">Colaborador a retirar:</label>
                      <select
                        className="select"
                        value={colabDelDoc}
                        onChange={(e) => setColabDelDoc(e.target.value)}
                      >
                        {colabs.map((c) => (
                          <option key={c.documento} value={c.documento}>
                            {c.documento} - {c.nombre_completo}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="button" className="btn btn-danger" onClick={handleDeleteColab}>
                      Confirmar Retiro
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
