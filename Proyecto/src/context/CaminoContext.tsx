

  const completarActividadDigital = useCallback(
    (unitId: string) => {
      setActividades((prev) => {
        if (prev[unitId]) return prev;
        const next = { ...prev, [unitId]: true };
        persistirProgreso({ actividades: next });
        return next;
      });
    },
    [persistirProgreso]
  );

  const registrarCierreUnidad = useCallback(
    (unitId: string, logro: 'solo' | 'ayuda' | 'aun') => {
      if (logro === 'aun') {
        setIntentos((prev) => {
          const next = { ...prev, [unitId]: (prev[unitId] || 0) + 1 };
          persistirProgreso({ intentos: next });
          return next;
        });
        return;
      }
      setDone((prev) => {
        const next: Record<string, DoneRecord> = {
          ...prev,
          [unitId]: { t: Date.now(), logro },
        };
        persistirProgreso({ done: next });
        return next;
      });
    },
    [persistirProgreso]
  );

  const guardarContenido = useCallback(
    (id: string, obj: Partial<UnitDef> | null) => {
      setContenido((prev) => {
        const next = { ...prev };
        if (obj === null) delete next[id];
        else next[id] = obj;
        LS.set('ct-contenido', next);
        return next;
      });
      if (modo === 'nube' && dbRef.current) {
        const ref = dbRef.current.doc(`contenido/${id}`);
        enCola(ref.path, () => (obj === null ? ref.delete() : ref.set(obj)));
      }
    },
    [enCola, modo]
  );

  const guardarNotaAlumnoCloud = useCallback(
    async (alumnoId: string, nota: string) => {
      const next = alumnosRef.current.map((a) =>
        a.id === alumnoId
          ? { ...a, notaDocente: nota, actualizado: Date.now() }
          : a
      );
      alumnosRef.current = next;
      if (!authUserId) LS.set(KEY_ALUMNOS, next);
      setAlumnos(next);
      if (activoRef.current === alumnoId) {
        setNotaLocal(nota);
      } else if (authUserId) {
        const record = next.find((a) => a.id === alumnoId);
        if (record) {
          try {
            await guardarRegistroRemoto(record);
          } catch {
            mostrarToast('No se pudo guardar la nota en Supabase.');
            return;
          }
        }
      }
      mostrarToast('Nota guardada.');
    },
    [authUserId, guardarRegistroRemoto, mostrarToast, setNotaLocal]
  );

  const reiniciarAvanceAlumno = useCallback(
    async (
      alumnoId: string,
      perfilAlumno: PerfilAcompanamiento,
      notaPrev = ''
    ) => {
      const vacio = {
        done: {} as Record<string, DoneRecord>,
        checks: {} as Record<string, boolean[]>,
        actividades: {} as Record<string, boolean>,
        intentos: {} as Record<string, number>,
      };
      const next = alumnosRef.current.map((a) =>
        a.id === alumnoId
          ? {
              ...a,
              perfil: perfilAlumno,
              notaDocente: notaPrev,
              ...vacio,
              actualizado: Date.now(),
            }
          : a
      );
      alumnosRef.current = next;
      if (!authUserId) LS.set(KEY_ALUMNOS, next);
      setAlumnos(next);
      if (activoRef.current === alumnoId) {
        setPerfilState(perfilAlumno);
        setDone({});
        setChecks({});
        setActividades({});
        setIntentos({});
        setNotaDocente(notaPrev);
        persistirProgreso({
          ...vacio,
          perfil: perfilAlumno,
          notaDocente: notaPrev,
        });
      } else if (authUserId) {
        const record = next.find((a) => a.id === alumnoId);
        if (record) {
          try {
            await guardarRegistroRemoto(record);
          } catch {
            mostrarToast('No se pudo reiniciar el avance en Supabase.');
            return;
          }
        }
      }
      mostrarToast('Avance reiniciado.');
    },
    [authUserId, guardarRegistroRemoto, mostrarToast, persistirProgreso]
  );

  return (
    <CaminoContext.Provider
      value={{
        ruta,
        navegar,
        modo,
        rol,
        setRol,
        puedeDocente,
        uid,
        soloLectura,
        cargando,
        perfil,
        setPerfil,
        done,
        checks,
        actividades,
        intentos,
        notaDocente,
        setNotaLocal,
        contenido,
        alumnos,
        activoId,
        refrescarDatos,
        crearAlumno,
        seleccionarAlumno,
        eliminarAlumno,
        ajustes,
        actualizarAjustes,
        tabUnidad,
        setTabUnidad,
        marcarPaso,
        completarActividadDigital,
        registrarCierreUnidad,
        guardarContenido,
        guardarNotaAlumnoCloud,
        reiniciarAvanceAlumno,
        toastMsg,
        mostrarToast,
        anunciarVivo,
        vivoText,
        modalAjustesAbierto,
        setModalAjustesAbierto,
        modalPerfilAbierto,
        setModalPerfilAbierto,
      }}
    >
      {autenticado && cargando ? (
        <main
          className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--ink)]"
          role="status"
          aria-live="polite"
        >
          Cargando el aula y el progreso…
        </main>
      ) : (
        children
      )}
    </CaminoContext.Provider>
  );
};

export function useCamino(): CaminoContextValue {
  const ctx = useContext(CaminoContext);
  if (!ctx) throw new Error('useCamino debe usarse dentro de CaminoProvider');
  return ctx;
}
