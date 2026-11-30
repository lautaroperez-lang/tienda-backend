import { useRegisterSW } from 'virtual:pwa-register/react';

export default function ActualizacionDisponible() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('SW Registrado:', r);
    },
    onRegisterError(error) {
      console.error('SW Error de registro:', error);
    },
  });

  const cerrar = () => {
    setNeedRefresh(false);
  };

  if (!needRefresh) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-4 right-4 z-50 bg-slate-900 text-white p-4 rounded-xl shadow-2xl border border-slate-700 flex flex-col sm:flex-row items-center gap-4 max-w-md"
    >
      <div className="text-sm flex-1">
        <p className="font-semibold text-emerald-400 flex items-center gap-1.5">
          <span>✨</span> Nueva versión disponible
        </p>
        <p className="text-slate-300 text-xs mt-1">
          Hay una actualización lista con mejoras y nuevos productos.
        </p>
      </div>
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          onClick={() => updateServiceWorker(true)}
          className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-3 rounded-lg transition shadow"
        >
          Actualizar
        </button>
        <button
          onClick={cerrar}
          className="text-slate-400 hover:text-white text-xs font-medium py-2 px-2.5 rounded-lg transition"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
