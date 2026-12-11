import React, { useEffect, useState } from 'react';
import { NIVELES_LS, NIVEL_LS_COLORS, type Cargo, type TreeNode } from '../shared/constants.ts';
import { VisualTree } from './VisualTree.tsx';

interface OrganigramaModuleProps {
  areas: string[];
  refreshKey: number;
}

export const OrganigramaModule: React.FC<OrganigramaModuleProps> = ({ areas, refreshKey }) => {
  const [areaSel, setAreaSel] = useState('Todas');
  const [nivelSel, setNivelSel] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [cargosFiltrados, setCargosFiltrados] = useState<Cargo[]>([]);
  const [arbolDatos, setArbolDatos] = useState<TreeNode[]>([]);
  const [listaCargosDetalle, setListaCargosDetalle] = useState<Cargo[]>([]);
  const [showList, setShowList] = useState(false);

  useEffect(() => {
    const load = async () => {
      const params = new URLSearchParams();
      if (areaSel !== 'Todas') params.set('area', areaSel);
      if (nivelSel !== 'Todos') params.set('nivel', nivelSel);
      const cargosRes = await fetch(`/api/cargos?${params.toString()}`);
      const cargos: Cargo[] = await cargosRes.json();
      setCargosFiltrados(cargos);

      let raizId: string | null = null;
      if (areaSel !== 'Todas') {
        const found = cargos.find(
          (c) => c.nivel_ls === 'Comite Ejecutivo' || c.nivel_ls === 'Grupo Gerencial'
        );
        if (found) raizId = found.id;
      }

      const treeUrl = raizId ? `/api/tree?raiz_id=${encodeURIComponent(raizId)}` : '/api/tree';
      const treeRes = await fetch(treeUrl);
      const tree: TreeNode[] = await treeRes.json();
      setArbolDatos(tree);

      if (showList) {
        const details = await Promise.all(
          cargos.map((c) => fetch(`/api/cargos/${encodeURIComponent(c.id)}`).then((r) => r.json()))
        );
        setListaCargosDetalle(details);
      }
    };
    load();
  }, [areaSel, nivelSel, refreshKey, showList]);

  const totalCargos = cargosFiltrados.length;
  const totalOcupantes = cargosFiltrados.reduce((acc, c) => acc + (c.total_ocupantes ?? 0), 0);
  const vacantes = cargosFiltrados.filter((c) => (c.total_ocupantes ?? 0) === 0).length;
  const areaTxt = areaSel === 'Todas' ? 'General' : areaSel;

  return (
    <div>
      <div className="module-header">
        <h2>🌳 Organigrama Interactivo</h2>
        <p>
          Visualice, explore y filtre la estructura jerárquica de <b>Laboratorios La Santé</b> en
          tiempo real. Haga clic sobre cualquier cargo para desplegar el panel de colaboradores,
          fechas de ingreso y descriptivo.
        </p>
      </div>

      {/* 1. Filtros y Búsqueda */}
      <div className="grid-filters">
        <div>
          <label className="field-label">🏢 Filtrar por Área / Gerencia:</label>
          <select
            className="select"
            value={areaSel}
            onChange={(e) => setAreaSel(e.target.value)}
          >
            <option value="Todas">Todas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label">🏷️ Filtrar por Nivel LS:</label>
          <select
            className="select"
            value={nivelSel}
            onChange={(e) => setNivelSel(e.target.value)}
          >
            <option value="Todos">Todos</option>
            {NIVELES_LS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label">🔍 Buscar colaborador, cargo o cédula:</label>
          <input
            type="text"
            className="input"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Ej: Restrepo, Calidad, 80123..."
          />
        </div>
      </div>

      {/* 2. Métricas Rápidas */}
      <div className="grid-4">
        <div className="metric-card">
          <div className="metric-label">Total Cargos</div>
          <div className="metric-value">{totalCargos}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Colaboradores Activos</div>
          <div className="metric-value">{totalOcupantes}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Cargos Vacantes</div>
          <div className="metric-value">{vacantes}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Alcance Visual</div>
          <div className="metric-value" style={{ fontSize: 20 }}>
            {areaTxt.length > 18 ? `${areaTxt.slice(0, 18)}...` : areaTxt}
          </div>
        </div>
      </div>

      {/* 3. Canvas Interactivo */}
      <VisualTree arbolData={arbolDatos} filtroBusqueda={busqueda} />

      {/* 4. Leyenda de Niveles LS */}
      <div style={{ marginTop: 15, fontSize: 12, fontWeight: 600, color: '#475569' }}>
        Convenciones de Niveles LS:
      </div>
      <div className="grid-legend">
        {NIVELES_LS.map((nivel) => {
          const colorInfo = NIVEL_LS_COLORS[nivel] ?? {
            bg: '#004B87',
            badge: '#E2E8F0',
            badge_text: '#0F172A',
          };
          return (
            <div
              key={nivel}
              style={{
                background: colorInfo.badge,
                color: colorInfo.badge_text,
                padding: '5px 6px',
                borderRadius: 4,
                fontSize: 11,
                textAlign: 'center',
                fontWeight: 700,
                border: `1px solid ${colorInfo.bg}30`,
              }}
            >
              {nivel}
            </div>
          );
        })}
      </div>

      {/* 5. Vista en Tablero Detallada */}
      <div className="expander">
        <button
          type="button"
          className="expander-header"
          onClick={() => setShowList((v) => !v)}
        >
          <span>📋 Ver lista estructurada de cargos y ocupantes</span>
          <span>{showList ? '▲' : '▼'}</span>
        </button>
        {showList && (
          <div className="expander-body">
            {listaCargosDetalle.length === 0 ? (
              <div className="alert alert-info">
                No hay cargos que coincidan con los filtros seleccionados.
              </div>
            ) : (
              listaCargosDetalle.map((detalle) => {
                const colorN = NIVEL_LS_COLORS[detalle.nivel_ls]?.badge_text ?? '#004B87';
                const nOcup = detalle.total_ocupantes ?? 0;
                return (
                  <div key={detalle.id}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '2fr 1.2fr 1.2fr',
                        gap: 12,
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong>{detalle.nombre_cargo}</strong> (<code>{detalle.id}</code>) —{' '}
                        <em>{detalle.area}</em>
                        {detalle.nombre_cargo_superior && (
                          <div style={{ fontSize: 12, color: '#64748B' }}>
                            ↳ Reporta a: {detalle.nombre_cargo_superior}
                          </div>
                        )}
                      </div>
                      <div style={{ color: colorN, fontWeight: 600, fontSize: 13.5 }}>
                        {detalle.nivel_ls}
                      </div>
                      <div>
                        {nOcup === 0 ? (
                          <div className="alert alert-error" style={{ marginBottom: 0, padding: '6px 10px' }}>
                            Vacante (0 ocupantes)
                          </div>
                        ) : (
                          <div className="alert alert-success" style={{ marginBottom: 0, padding: '6px 10px' }}>
                            {nOcup} {nOcup === 1 ? 'ocupante' : 'ocupantes'}
                          </div>
                        )}
                      </div>
                    </div>

                    {detalle.ocupantes && detalle.ocupantes.length > 0 && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                          gap: 10,
                          marginTop: 10,
                        }}
                      >
                        {detalle.ocupantes.map((oc) => (
                          <div key={oc.documento} className="occupant-item" style={{ marginBottom: 0 }}>
                            <div className="occupant-name">👤 {oc.nombre_completo}</div>
                            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 4 }}>
                              Doc: {oc.documento} | ⏳ Antigüedad: {oc.antiguedad?.texto ?? 'N/D'}
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748B' }}>
                              Ingreso: {oc.fecha_ingreso}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <hr className="divider" />
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
