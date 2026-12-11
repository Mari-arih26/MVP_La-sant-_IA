import React, { useEffect, useState } from 'react';
import type { Aprobacion } from '../shared/constants.ts';

interface AprobacionesModuleProps {
  refreshKey: number;
  onDataChanged: () => void;
}

const CARGOS_APROBADOR = [
  'Dirección General',
  'Dirección de Talento Humano',
  'Dirección Técnica y Calidad',
  'Comité Ejecutivo',
];

export const AprobacionesModule: React.FC<AprobacionesModuleProps> = ({
  refreshKey,
  onDataChanged,
}) => {
  const [tab, setTab] = useState<'actual' | 'nueva' | 'historial'>('actual');
  const [historial, setHistorial] = useState<Aprobacion[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Nueva versión form
  const [versionInput, setVersionInput] = useState('v1.0');
  const [alcanceInput, setAlcanceInput] = useState('Estructura General La Santé');
  const [solicitadoPor, setSolicitadoPor] = useState('Talento Humano y Compensación');
  const [comentarios, setComentarios] = useState('');
  const [aprobadorNombre, setAprobadorNombre] = useState('Carlos Alberto Restrepo Gómez');
  const [aprobadorCargo, setAprobadorCargo] = useState(CARGOS_APROBADOR[0]);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; msg: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/aprobaciones')
      .then((r) => r.json())
      .then((data: Aprobacion[]) => {
        setHistorial(data);
        setVersionInput(data.length > 0 ? `v${data.length + 1}.0` : 'v1.0');
      });
  }, [refreshKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!versionInput.trim() || !aprobadorNombre.trim()) {
      setStatusMsg({
        type: 'error',
        msg: 'Por favor complete el número de versión y el nombre del aprobador.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/aprobaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: versionInput.trim(),
          area_alcance: alcanceInput.trim(),
          solicitado_por: solicitadoPor.trim(),
          comentarios_cambios: comentarios.trim(),
          aprobado_por: aprobadorNombre.trim(),
          cargo_aprobador: aprobadorCargo,
        }),
      });
      const created = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'error', msg: created.error || 'Error aprobando versión.' });
      } else {
        setStatusMsg({
          type: 'success',
          msg: `✅ ¡La versión ${versionInput} ha sido Aprobada Digitalmente con éxito!`,
        });
        setComentarios('');
        onDataChanged();
        setTab('actual');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const ultima = historial[0] ?? null;

  return (
    <div>
      <div className="module-header">
        <h2>✅ Flujo Digital de Aprobación y Auditoría (Cero Papel)</h2>
        <p>
          Sustituya las firmas manuscritas y el escaneo por{' '}
          <b>aprobaciones digitales con sellado criptográfico (SHA-256)</b> y trazabilidad para
          auditorías de calidad (BPM/GMP/ISO).
        </p>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'actual' ? 'active' : ''}`}
          onClick={() => setTab('actual')}
        >
          📜 Versión Vigente Oficial
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'nueva' ? 'active' : ''}`}
          onClick={() => setTab('nueva')}
        >
          ✍️ Solicitar y Firmar Nueva Versión
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'historial' ? 'active' : ''}`}
          onClick={() => setTab('historial')}
        >
          📂 Historial de Versiones y Auditoría
        </button>
      </div>

      {tab === 'actual' && (
        <div>
          {!ultima ? (
            <div className="alert alert-info">
              Aún no hay versiones oficiales registradas. Puede crear y firmar una en la pestaña
              &apos;Solicitar y Firmar&apos;.
            </div>
          ) : (
            <>
              <div
                style={{
                  background: '#F0FDF4',
                  border: '1.5px solid #22C55E',
                  borderRadius: 10,
                  padding: 20,
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span
                      style={{
                        background: '#DCFCE7',
                        color: '#166534',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: 12,
                      }}
                    >
                      {ultima.estado.toUpperCase()}
                    </span>
                    <h3 style={{ marginTop: 8, color: '#15803D' }}>
                      Versión Oficial Vigente: {ultima.version}
                    </h3>
                    <p style={{ color: '#166534', fontSize: 13, marginBottom: 4 }}>
                      <b>Área / Alcance:</b> {ultima.area_alcance} &nbsp;|&nbsp;{' '}
                      <b>Fecha de Aprobación:</b> {ultima.fecha_aprobacion || 'Pendiente'}
                    </p>
                    <p style={{ color: '#166534', fontSize: 13 }}>
                      <b>Aprobado por:</b> {ultima.aprobado_por || 'Sin firmar'} (
                      {ultima.cargo_aprobador || 'N/D'})
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: 11,
                        color: '#475569',
                        fontWeight: 'bold',
                        marginBottom: 4,
                      }}
                    >
                      SELLO CRIPTOGRÁFICO SHA-256
                    </div>
                    <code
                      style={{
                        fontSize: 10,
                        background: '#FFFFFF',
                        padding: '6px 10px',
                        borderRadius: 4,
                        border: '1px solid #CBD5E1',
                        color: '#0F172A',
                        display: 'block',
                        maxWidth: 320,
                        wordBreak: 'break-all',
                      }}
                    >
                      {ultima.hash_verificacion || 'EN PROCESO'}
                    </code>
                  </div>
                </div>
                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 10,
                    borderTop: '1px dashed #86EFAC',
                    fontSize: 12.5,
                    color: '#14532D',
                  }}
                >
                  <b>Notas del Cambio:</b> {ultima.comentarios_cambios || 'Sin comentarios'}
                </div>
              </div>

              <a
                href={`/api/aprobaciones/${ultima.id}/pdf`}
                download={`Organigrama_Oficial_LaSante_${ultima.version}.pdf`}
                className="btn btn-primary"
                style={{ textDecoration: 'none' }}
              >
                📄 Descargar PDF Oficial con Sello de Aprobación Digital
              </a>
            </>
          )}
        </div>
      )}

      {tab === 'nueva' && (
        <div>
          <h4 style={{ marginBottom: 4 }}>📝 Crear y Aprobar Nueva Versión del Organigrama</h4>
          <p style={{ fontSize: 13, color: '#64748B', marginBottom: 16 }}>
            Utilice este formulario cada vez que se modifiquen cargos, ocupantes o líneas de
            reporte en La Santé.
          </p>

          <form className="form-box" onSubmit={handleSubmit}>
            <div className="grid-2">
              <div>
                <div className="field-group">
                  <label className="field-label">Código de Versión:</label>
                  <input
                    type="text"
                    className="input"
                    value={versionInput}
                    onChange={(e) => setVersionInput(e.target.value)}
                    placeholder="Ejemplo: v1.1, v2.0"
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Área o Alcance:</label>
                  <input
                    type="text"
                    className="input"
                    value={alcanceInput}
                    onChange={(e) => setAlcanceInput(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <div className="field-group">
                  <label className="field-label">Solicitado / Preparado por:</label>
                  <input
                    type="text"
                    className="input"
                    value={solicitadoPor}
                    onChange={(e) => setSolicitadoPor(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Justificación / Descripción de los cambios:</label>
                  <textarea
                    className="textarea"
                    value={comentarios}
                    onChange={(e) => setComentarios(e.target.value)}
                    placeholder="Ej: Creación del nuevo cargo de Especialista en Validaciones y actualización de la fuerza de ventas regional Bogotá."
                  />
                </div>
              </div>
            </div>

            <hr className="divider" />
            <h5 style={{ marginBottom: 12, color: '#1E293B', fontSize: 15 }}>
              🔐 Panel de Validación y Firma Electrónica
            </h5>

            <div className="grid-2">
              <div className="field-group">
                <label className="field-label">Nombre de quien Aprueba:</label>
                <input
                  type="text"
                  className="input"
                  value={aprobadorNombre}
                  onChange={(e) => setAprobadorNombre(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Cargo de quien Aprueba:</label>
                <select
                  className="select"
                  value={aprobadorCargo}
                  onChange={(e) => setAprobadorCargo(e.target.value)}
                >
                  {CARGOS_APROBADOR.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="alert alert-info">
              ⚠️ Al hacer clic en <b>&apos;Aprobar y Emitir Sello Digital&apos;</b>, el sistema
              congelará la estructura actual, generará el Hash SHA-256 inmutable de auditoría y
              producirá el PDF oficial firmado.
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? '⏳ Procesando firma electrónica...'
                : '🛡️ Aprobar y Emitir Sello Digital (Cero Papel)'}
            </button>

            {statusMsg && (
              <div className={`alert alert-${statusMsg.type}`} style={{ marginTop: 14 }}>
                {statusMsg.msg}
              </div>
            )}
          </form>
        </div>
      )}

      {tab === 'historial' && (
        <div>
          <h4 style={{ marginBottom: 12 }}>🗄️ Historial de Versiones y Auditorías de Calidad</h4>
          {historial.length === 0 ? (
            <div className="alert alert-info">No hay historial de versiones previas.</div>
          ) : (
            historial.map((item) => {
              const isOpen = expandedId === item.id || historial.length === 1;
              return (
                <div key={item.id} className="expander">
                  <button
                    type="button"
                    className="expander-header"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                  >
                    <span>
                      📌 Versión {item.version} — {item.area_alcance} (
                      {item.fecha_aprobacion || item.fecha_solicitud})
                    </span>
                    <span>{isOpen ? '▲' : '▼'}</span>
                  </button>
                  {isOpen && (
                    <div className="expander-body" style={{ fontSize: 13.5 }}>
                      <p style={{ marginBottom: 6 }}>
                        <b>Estado:</b> <code>{item.estado}</code>
                      </p>
                      <p style={{ marginBottom: 6 }}>
                        <b>Solicitado por:</b> {item.solicitado_por}
                      </p>
                      <p style={{ marginBottom: 6 }}>
                        <b>Aprobado por:</b> {item.aprobado_por || 'N/D'} (
                        {item.cargo_aprobador || 'N/D'})
                      </p>
                      <p style={{ marginBottom: 6 }}>
                        <b>Fecha:</b> {item.fecha_aprobacion || item.fecha_solicitud}
                      </p>
                      <p style={{ marginBottom: 10 }}>
                        <b>Comentarios del cambio:</b> {item.comentarios_cambios || 'Sin comentarios'}
                      </p>
                      <div
                        style={{
                          background: '#F1F5F9',
                          padding: '8px 12px',
                          borderRadius: 6,
                          fontFamily: 'monospace',
                          fontSize: 12,
                          marginBottom: 12,
                          wordBreak: 'break-all',
                        }}
                      >
                        HASH SHA-256: {item.hash_verificacion || 'N/A'}
                      </div>
                      <a
                        href={`/api/aprobaciones/${item.id}/pdf`}
                        download={`Organigrama_LaSante_${item.version}.pdf`}
                        className="btn"
                        style={{ textDecoration: 'none' }}
                      >
                        📥 Descargar PDF {item.version}
                      </a>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
