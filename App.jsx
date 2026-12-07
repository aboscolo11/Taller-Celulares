import React, { useState, useEffect } from 'react';
import { 
  guardarReparacion, 
  obtenerReparaciones, 
  eliminarReparacion, 
  actualizarEstado,
  escucharReparaciones
} from './firebase';

function App() {
  const [reparaciones, setReparaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');
  const [errorMensaje, setErrorMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [formData, setFormData] = useState({
    cliente: '',
    telefono: '',
    equipo: '',
    modelo: '',
    problema: '',
    costoRepuesto: '',
    costoManoObra: ''
  });

  // Cargar reparaciones al iniciar y suscribirse en tiempo real
  useEffect(() => {
    setCargando(true);
    const unsubscribe = escucharReparaciones((data) => {
      setReparaciones(data);
      setCargando(false);
    });

    return () => unsubscribe();
  }, []);

  const cargarReparaciones = async () => {
    setCargando(true);
    try {
      const data = await obtenerReparaciones();
      setReparaciones(data);
    } catch (error) {
      console.error(error);
      setErrorMensaje('No se pudieron cargar las reparaciones.');
    }
    setCargando(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (guardando) return;
    setErrorMensaje('');
    setAviso('');
    const campoVacio = ['cliente', 'equipo'].find((campo) => !formData[campo].trim());
    if (campoVacio) {
      e.currentTarget.elements.namedItem(campoVacio).focus();
      setErrorMensaje('Ingresá el nombre del cliente y el equipo.');
      return;
    }

    setGuardando(true);
    try {
      const total = (parseFloat(formData.costoRepuesto) || 0) + (parseFloat(formData.costoManoObra) || 0);
      
      await guardarReparacion({
        cliente: formData.cliente.trim(),
        telefono: formData.telefono.trim(),
        equipo: formData.equipo.trim(),
        modelo: formData.modelo.trim(),
        problema: formData.problema.trim(),
        costoRepuesto: parseFloat(formData.costoRepuesto) || 0,
        costoManoObra: parseFloat(formData.costoManoObra) || 0,
        total: total
      });

      // Resetear formulario
      setFormData({
        cliente: '',
        telefono: '',
        equipo: '',
        modelo: '',
        problema: '',
        costoRepuesto: '',
        costoManoObra: ''
      });

      await cargarReparaciones();
      setAviso('Reparación guardada.');
    } catch (error) {
      setErrorMensaje('No se pudo guardar la reparación.');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (id, cliente) => {
    if (confirm(`¿Eliminar la reparación de ${cliente}?`)) {
      try {
        await eliminarReparacion(id);
        await cargarReparaciones();
        alert('✅ Reparación eliminada');
      } catch (error) {
        alert('❌ Error al eliminar');
      }
    }
  };

  const handleCambiarEstado = async (id, estadoActual) => {
    const estados = ['Pendiente', 'En reparación', 'Reparado', 'Entregado'];
    const index = estados.indexOf(estadoActual);
    const nuevoEstado = estados[(index + 1) % estados.length];
    
    try {
      await actualizarEstado(id, nuevoEstado);
      await cargarReparaciones();
    } catch (error) {
      alert('❌ Error al actualizar estado');
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const calcularTotal = () => {
    const repuesto = parseFloat(formData.costoRepuesto) || 0;
    const manoObra = parseFloat(formData.costoManoObra) || 0;
    return repuesto + manoObra;
  };

  const calcularGananciasMensuales = () => {
    const ahora = new Date();
    const mesActual = ahora.getMonth();
    const anioActual = ahora.getFullYear();

    let totalRepuestos = 0;
    let totalManoObra = 0;
    let totalGanancia = 0;

    reparaciones.forEach((rep) => {
      if (rep.fechaIngreso) {
        const fecha = new Date(rep.fechaIngreso);
        if (fecha.getMonth() === mesActual && fecha.getFullYear() === anioActual) {
          totalRepuestos += rep.costoRepuesto || 0;
          totalManoObra += rep.costoManoObra || 0;
          totalGanancia += rep.total || 0;
        }
      }
    });

    return { totalRepuestos, totalManoObra, totalGanancia };
  };

  const ganancias = calcularGananciasMensuales();

  const getEstadoColor = (estado) => {
    const colores = {
      'Pendiente': '#f39c12',
      'En reparación': '#3498db',
      'Reparado': '#2ecc71',
      'Entregado': '#95a5a6'
    };
    return colores[estado] || '#95a5a6';
  };

  return (
    <div className="app-container">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="header">
        <h1>Taller de Celulares</h1>
        <p>Gestión de reparaciones</p>
        <nav aria-label="Secciones del taller">
          <a href="#nueva-reparacion">Nueva reparación</a>
          <a href="#reparaciones">Reparaciones</a>
        </nav>
      </header>

      <main id="contenido" className="main-content" tabIndex={-1}>
        {/* RESUMEN DE GANANCIAS MENSUALES */}
        <section className="summary-section" aria-labelledby="resumen">
          <h2 id="resumen">Resumen del mes</h2>
          <div className="summary-card repuesto">
            <h3>Repuestos</h3>
            <div className="amount">${ganancias.totalRepuestos.toFixed(2)}</div>
          </div>
          <div className="summary-card mano-obra">
            <h3>Mano de obra</h3>
            <div className="amount">${ganancias.totalManoObra.toFixed(2)}</div>
          </div>
          <div className="summary-card total">
            <h3>Total del mes</h3>
            <div className="amount">${ganancias.totalGanancia.toFixed(2)}</div>
          </div>
        </section>

        {/* FORMULARIO */}
        <section className="form-section" aria-labelledby="nueva-reparacion">
          <h2 id="nueva-reparacion" tabIndex={-1}>Nueva reparación</h2>
          <form onSubmit={handleSubmit} className="form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cliente">Cliente *</label>
                <input
                  type="text"
                  id="cliente"
                  name="cliente"
                  value={formData.cliente}
                  onChange={handleChange}
                  placeholder="Nombre del cliente"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="telefono">Teléfono</label>
                <input
                  type="tel"
                  id="telefono"
                  name="telefono"
                  value={formData.telefono}
                  onChange={handleChange}
                  placeholder="Teléfono de contacto"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="equipo">Equipo *</label>
                <input
                  type="text"
                  id="equipo"
                  name="equipo"
                  value={formData.equipo}
                  onChange={handleChange}
                  placeholder="Ej: iPhone, Samsung, Motorola"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="modelo">Modelo</label>
                <input
                  type="text"
                  id="modelo"
                  name="modelo"
                  value={formData.modelo}
                  onChange={handleChange}
                  placeholder="Ej: iPhone 12, Galaxy S21"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="problema">Problema reportado</label>
              <textarea
                id="problema"
                name="problema"
                value={formData.problema}
                onChange={handleChange}
                placeholder="Describe el problema del equipo"
                rows="3"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="costoRepuesto">Costo repuesto ($)</label>
                <input
                  type="number"
                  id="costoRepuesto"
                  name="costoRepuesto"
                  value={formData.costoRepuesto}
                  onChange={handleChange}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>
              <div className="form-group">
                <label htmlFor="costoManoObra">Mano de obra ($)</label>
                <input
                  type="number"
                  id="costoManoObra"
                  name="costoManoObra"
                  value={formData.costoManoObra}
                  onChange={handleChange}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group total-display">
                <strong>Total: ${calcularTotal().toFixed(2)}</strong>
              </div>
            </div>

            <button type="submit" className="btn-primary" aria-disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar reparación'}
            </button>
            <p className="form-status" role="status">{aviso}</p>
            <p className="form-error" role="alert">{errorMensaje}</p>
          </form>
        </section>

        {/* LISTA DE REPARACIONES */}
        <section className="list-section" aria-labelledby="reparaciones">
          <h2 id="reparaciones" tabIndex={-1}>Reparaciones ({reparaciones.length})</h2>
          
          {cargando ? (
            <p className="loading" role="status">Cargando reparaciones…</p>
          ) : reparaciones.length === 0 ? (
            <p className="empty-message">No hay reparaciones registradas</p>
          ) : (
            <div className="reparaciones-grid">
              {reparaciones.map((rep) => (
                <div key={rep.id} className="reparacion-card">
                  <div className="card-header">
                    <h3>{rep.cliente}</h3>
                    <span 
                      className="estado-badge"
                      style={{ backgroundColor: getEstadoColor(rep.estado) }}
                    >
                      {rep.estado || 'Pendiente'}
                    </span>
                  </div>
                  
                  <div className="card-body">
                    <p><strong>Equipo:</strong> {rep.equipo} {rep.modelo && `(${rep.modelo})`}</p>
                    <p><strong>Teléfono:</strong> {rep.telefono || 'No especificado'}</p>
                    <p><strong>Problema:</strong> {rep.problema || 'No especificado'}</p>
                    <p><strong>Total:</strong> ${(rep.total || 0).toFixed(2)}</p>
                    <p><strong>Fecha:</strong> {rep.fechaIngreso ? new Date(rep.fechaIngreso).toLocaleDateString() : 'N/A'}</p>
                  </div>
                  
                  <div className="card-actions">
                    <button 
                      type="button"
                      className="btn-estado"
                      aria-label={`Cambiar estado de ${rep.cliente} · ${rep.equipo}`}
                      onClick={() => handleCambiarEstado(rep.id, rep.estado)}
                    >
                      Cambiar estado
                    </button>
                    <button 
                      type="button"
                      className="btn-eliminar"
                      aria-label={`Eliminar reparación de ${rep.cliente} · ${rep.equipo}`}
                      onClick={() => handleEliminar(rep.id, rep.cliente)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;