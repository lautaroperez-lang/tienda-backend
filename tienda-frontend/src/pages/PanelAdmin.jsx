import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProductos, crearProducto, subirImagen, urlImagen } from '../services/api';

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const ESTADOS_INFO = {
  pendiente: { label: 'Pendiente', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  aceptado: { label: 'Aceptado', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  en_preparacion: { label: 'En preparación', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  entregado: { label: 'Entregado', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  rechazado: { label: 'Rechazado', color: 'bg-red-100 text-red-800 border-red-200' },
  revocado: { label: 'Revocado', color: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export default function PanelAdmin() {
  const { usuario } = useAuth();
  const [pestana, setPestana] = useState('pedidos'); // 'pedidos' | 'productos'

  // Estados de Productos
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  // Estados de Pedidos
  const [pedidos, setPedidos] = useState([]);
  const [cargandoPedidos, setCargandoPedidos] = useState(true);
  const [actualizandoPedidoId, setActualizandoPedidoId] = useState(null);

  // Formulario nuevo producto
  const [nuevoForm, setNuevoForm] = useState({
    nombre: '',
    precio_final: '',
    cuotas_cantidad: '1',
    cuotas_valor: '0',
    garantia_meses: '6',
    stock: '10',
  });
  const [archivoNuevo, setArchivoNuevo] = useState(null);
  const [previewNuevo, setPreviewNuevo] = useState(null);
  const fileInputNuevoRef = useRef(null);
  const fileInputListaRefs = useRef({});

  const obtenerAuthHeaders = (extra = {}) => {
    const token = localStorage.getItem('token') || localStorage.getItem('access_token');
    return {
      ...extra,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  // Cargar productos
  const cargarLista = () => {
    setCargando(true);
    getProductos()
      .then((data) => {
        setProductos(data);
        setCargando(false);
      })
      .catch((err) => {
        setError(err.message || 'Error al cargar productos');
        setCargando(false);
      });
  };

  // Cargar todos los pedidos (Admin)
  const cargarPedidos = async () => {
    setCargandoPedidos(true);
    try {
      const res = await fetch(`${API_URL}/pedidos/admin/todos`, {
        headers: obtenerAuthHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Error al cargar los pedidos');
      }
      const data = await res.json();
      setPedidos(data);
    } catch (err) {
      setError(err.message || 'Error al obtener pedidos');
    } finally {
      setCargandoPedidos(false);
    }
  };

  useEffect(() => {
    cargarLista();
    cargarPedidos();
  }, []);

  // Preview de imagen local
  useEffect(() => {
    if (!archivoNuevo) {
      setPreviewNuevo(null);
      return;
    }
    const objectUrl = URL.createObjectURL(archivoNuevo);
    setPreviewNuevo(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [archivoNuevo]);

  const handleCambiarEstadoPedido = async (pedidoId, nuevoEstado) => {
    if (nuevoEstado === 'rechazado') {
      const confirmar = window.confirm(
        `¿Seguro que querés rechazar el Pedido #${pedidoId}? Se devolverá el stock de sus productos.`
      );
      if (!confirmar) return;
    }

    setError(null);
    setExito(null);
    setActualizandoPedidoId(pedidoId);

    try {
      const res = await fetch(`${API_URL}/pedidos/${pedidoId}/estado`, {
        method: 'PATCH',
        headers: obtenerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ estado: nuevoEstado }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'No se pudo actualizar el estado del pedido');
      }

      setPedidos((prev) =>
        prev.map((p) => (p.id === pedidoId ? { ...p, estado: data.estado } : p))
      );
      setExito(data.mensaje || `Pedido #${pedidoId} actualizado.`);

      // Si se rechazó, recargamos productos para reflejar el stock devuelto
      if (nuevoEstado === 'rechazado') {
        cargarLista();
      }
    } catch (err) {
      setError(err.message || 'Error al cambiar estado del pedido');
    } finally {
      setActualizandoPedidoId(null);
    }
  };

  const validarArchivo = (file) => {
    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      throw new Error('Tipo de archivo no permitido. Solo se aceptan JPEG, PNG y WEBP.');
    }
    if (file.size > MAX_BYTES) {
      throw new Error('La imagen pasa de 2 MB. Elegí una imagen más liviana.');
    }
  };

  const handleArchivoNuevoChange = (e) => {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) {
      setArchivoNuevo(null);
      return;
    }
    try {
      validarArchivo(file);
      setArchivoNuevo(file);
    } catch (err) {
      setError(err.message);
      if (fileInputNuevoRef.current) fileInputNuevoRef.current.value = '';
      setArchivoNuevo(null);
    }
  };

  const handleCrearProducto = async (e) => {
    e.preventDefault();
    if (subiendo) return;
    setError(null);
    setExito(null);
    setSubiendo(true);

    try {
      const prodData = {
        nombre: nuevoForm.nombre,
        precio_final: parseFloat(nuevoForm.precio_final),
        cuotas_cantidad: parseInt(nuevoForm.cuotas_cantidad, 10),
        cuotas_valor: parseFloat(nuevoForm.cuotas_valor),
        garantia_meses: parseInt(nuevoForm.garantia_meses, 10),
        stock: parseInt(nuevoForm.stock, 10),
      };

      const creado = await crearProducto(prodData);

      if (archivoNuevo) {
        await subirImagen(creado.id, archivoNuevo);
      }

      setExito(`Producto "${creado.nombre}" creado exitosamente.`);
      setNuevoForm({
        nombre: '',
        precio_final: '',
        cuotas_cantidad: '1',
        cuotas_valor: '0',
        garantia_meses: '6',
        stock: '10',
      });
      setArchivoNuevo(null);
      if (fileInputNuevoRef.current) fileInputNuevoRef.current.value = '';
      cargarLista();
    } catch (err) {
      setError(err.message || 'Error al procesar el producto');
    } finally {
      setSubiendo(false);
    }
  };

  const handleSubirImagenExistente = async (productoId, file) => {
    if (!file || subiendo) return;
    setError(null);
    setExito(null);

    try {
      validarArchivo(file);
      setSubiendo(true);
      await subirImagen(productoId, file);
      setExito(`Imagen del producto #${productoId} actualizada con éxito.`);
      if (fileInputListaRefs.current[productoId]) {
        fileInputListaRefs.current[productoId].value = '';
      }
      cargarLista();
    } catch (err) {
      setError(err.message || 'Error al subir la imagen');
      if (fileInputListaRefs.current[productoId]) {
        fileInputListaRefs.current[productoId].value = '';
      }
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
      {/* Encabezado y pestañas */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Panel de Administración</h1>
            <p className="text-sm text-slate-500">Gestión de pedidos de clientes, catálogo y stock</p>
          </div>
          <span className="self-start sm:self-auto px-3 py-1 text-xs font-semibold text-purple-700 bg-purple-100 rounded-full uppercase tracking-wider">
            Admin: {usuario?.nombre}
          </span>
        </div>

        {/* Selector de pestañas */}
        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={() => setPestana('pedidos')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${pestana === 'pedidos'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
          >
            Pedidos de Clientes ({pedidos.length})
          </button>
          <button
            type="button"
            onClick={() => setPestana('productos')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${pestana === 'productos'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
          >
            Catálogo y Productos ({productos.length})
          </button>
        </div>

        {error && (
          <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 text-sm font-medium flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="font-bold text-lg ml-2">×</button>
          </div>
        )}

        {exito && (
          <div className="mt-4 p-4 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-sm font-medium flex items-center justify-between">
            <span>{exito}</span>
            <button onClick={() => setExito(null)} className="font-bold text-lg ml-2">×</button>
          </div>
        )}
      </div>

      {/* SECCIÓN 1: GESTIÓN DE PEDIDOS */}
      {pestana === 'pedidos' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Pedidos recibidos</h2>
            <button
              type="button"
              onClick={cargarPedidos}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              Actualizar lista
            </button>
          </div>

          {cargandoPedidos ? (
            <p className="text-sm text-slate-500">Cargando pedidos...</p>
          ) : pedidos.length === 0 ? (
            <p className="text-sm text-slate-500">Todavía no hay pedidos registrados.</p>
          ) : (
            <div className="space-y-4">
              {pedidos.map((pedido) => {
                const infoEstado = ESTADOS_INFO[pedido.estado] || {
                  label: pedido.estado,
                  color: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                const bloqueado = actualizandoPedidoId === pedido.id || pedido.estado === 'revocado';

                return (
                  <div
                    key={pedido.id}
                    className="border border-slate-200 rounded-xl p-5 space-y-4 hover:border-slate-300 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-slate-800">
                            Pedido #{pedido.id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 text-xs font-bold rounded-full border uppercase ${infoEstado.color}`}
                          >
                            {infoEstado.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Cliente: <strong className="text-slate-700">{pedido.cliente?.nombre}</strong> ({pedido.cliente?.email}) •{' '}
                          {new Date(pedido.creado_en).toLocaleString('es-AR')}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="text-xs text-slate-400 block">Total</span>
                        <span className="text-lg font-extrabold text-slate-900">
                          ${Number(pedido.total).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Ítems del pedido */}
                    <ul className="text-sm text-slate-600 space-y-1 bg-slate-50 p-3 rounded-lg">
                      {pedido.items?.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>
                            {item.cantidad}× <strong>{item.nombre_producto}</strong>
                          </span>
                          <span>${(item.cantidad * item.precio_unitario).toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Acciones del administrador */}
                    {pedido.estado !== 'revocado' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={bloqueado || pedido.estado === 'aceptado'}
                          onClick={() => handleCambiarEstadoPedido(pedido.id, 'aceptado')}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition"
                        >
                          Aceptar pedido
                        </button>

                        <button
                          type="button"
                          disabled={bloqueado || pedido.estado === 'en_preparacion'}
                          onClick={() => handleCambiarEstadoPedido(pedido.id, 'en_preparacion')}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition"
                        >
                          En preparación
                        </button>

                        <button
                          type="button"
                          disabled={bloqueado || pedido.estado === 'entregado'}
                          onClick={() => handleCambiarEstadoPedido(pedido.id, 'entregado')}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 transition"
                        >
                          Marcar entregado
                        </button>

                        <button
                          type="button"
                          disabled={bloqueado || pedido.estado === 'rechazado'}
                          onClick={() => handleCambiarEstadoPedido(pedido.id, 'rechazado')}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 transition ml-auto"
                        >
                          Rechazar pedido
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECCIÓN 2: PRODUCTOS (CÓDIGO ORIGINAL CONSERVADO) */}
      {pestana === 'productos' && (
        <>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
            <form onSubmit={handleCrearProducto} className="space-y-6">
              <h2 className="text-lg font-bold text-slate-800">Agregar nuevo producto</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1" htmlFor="nombre">
                    Nombre
                  </label>
                  <input
                    id="nombre"
                    type="text"
                    required
                    value={nuevoForm.nombre}
                    onChange={(e) => setNuevoForm({ ...nuevoForm, nombre: e.target.value })}
                    placeholder="Ej: Jugo Verde Detox"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1" htmlFor="precio_final">
                    Precio final ($)
                  </label>
                  <input
                    id="precio_final"
                    type="number"
                    step="0.01"
                    required
                    value={nuevoForm.precio_final}
                    onChange={(e) => setNuevoForm({ ...nuevoForm, precio_final: e.target.value })}
                    placeholder="2500"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1" htmlFor="stock">
                    Stock
                  </label>
                  <input
                    id="stock"
                    type="number"
                    required
                    value={nuevoForm.stock}
                    onChange={(e) => setNuevoForm({ ...nuevoForm, stock: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1" htmlFor="cuotas_cantidad">
                    Cuotas cantidad
                  </label>
                  <input
                    id="cuotas_cantidad"
                    type="number"
                    value={nuevoForm.cuotas_cantidad}
                    onChange={(e) => setNuevoForm({ ...nuevoForm, cuotas_cantidad: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1" htmlFor="cuotas_valor">
                    Valor de cuota ($)
                  </label>
                  <input
                    id="cuotas_valor"
                    type="number"
                    step="0.01"
                    value={nuevoForm.cuotas_valor}
                    onChange={(e) => setNuevoForm({ ...nuevoForm, cuotas_valor: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1" htmlFor="garantia_meses">
                    Garantía (meses)
                  </label>
                  <input
                    id="garantia_meses"
                    type="number"
                    value={nuevoForm.garantia_meses}
                    onChange={(e) => setNuevoForm({ ...nuevoForm, garantia_meses: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <label className="block text-sm font-semibold text-slate-700" htmlFor="fotoNuevo">
                  Foto del producto (opcional, máx 2 MB, JPG/PNG/WEBP)
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <input
                    id="fotoNuevo"
                    type="file"
                    accept="image/*"
                    ref={fileInputNuevoRef}
                    onChange={handleArchivoNuevoChange}
                    className="text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />

                  {previewNuevo && (
                    <div className="flex items-center gap-3 bg-white p-2 rounded-lg border border-slate-200">
                      <img
                        src={previewNuevo}
                        alt="Vista previa"
                        className="w-12 h-12 object-cover rounded-md"
                      />
                      <span className="text-xs text-slate-500">Vista previa local</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={subiendo}
                className={`py-2.5 px-6 rounded-lg font-bold text-white transition ${subiendo
                    ? 'bg-slate-300 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 shadow hover:shadow-md'
                  }`}
              >
                {subiendo ? 'Subiendo…' : 'Crear Producto'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-bold text-slate-800">Productos en Catálogo</h2>

            {cargando ? (
              <p className="text-sm text-slate-500">Cargando catálogo...</p>
            ) : productos.length === 0 ? (
              <p className="text-sm text-slate-500">No hay productos cargados todavía.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {productos.map((prod) => {
                  const imgActual = urlImagen(prod);
                  return (
                    <div
                      key={prod.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-slate-100 rounded-lg overflow-hidden flex items-center justify-center shrink-0 border border-slate-200">
                          {imgActual ? (
                            <img
                              src={imgActual}
                              alt={prod.nombre}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">Sin foto</span>
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800">{prod.nombre}</h3>
                          <p className="text-xs text-slate-500">
                            Precio: ${Number(prod.precio_final).toFixed(2)} | Stock: {prod.stock}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <label
                          htmlFor={`subir-foto-${prod.id}`}
                          className="cursor-pointer text-xs font-semibold py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                        >
                          {subiendo ? 'Subiendo…' : 'Cambiar imagen'}
                        </label>
                        <input
                          id={`subir-foto-${prod.id}`}
                          type="file"
                          accept="image/*"
                          ref={(el) => {
                            fileInputListaRefs.current[prod.id] = el;
                          }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleSubirImagenExistente(prod.id, file);
                          }}
                          className="hidden"
                          disabled={subiendo}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}