function ejecutarPipelineBancario(month) {
    // ... (Toda tu lógica inicial de procesar archivos CSV y XLSX en la carpeta drop)

    // =================================================================
    // 📈 FASE DE LECTURA Y AGREGACIÓN (Espacio Global / Main)
    // =================================================================
    Logger.log("Iniciando fase de lectura analítica de históricos...");

    // Año con el que se concilia (el del libro de presupuestos)
    const anio = new Date().getFullYear();

    // Concilia tickets con banco y devuelve: mes -> categoría -> importe neto
    const { mapa, informe } = Conciliador.construirMapa(anio);
    Logger.log(Conciliador.resumen(informe));

    // =================================================================
    // 🧪 INYECCIÓN POR MES
    // =================================================================
    if (mapa.has(month)) {
        Logger.log(`🧪 Inyectando solo la pestaña ${month}.`);
        const soloMes = new Map([[month, mapa.get(month)]]);
        const informes = ConsolidadorPlantilla.inyectarTotales(soloMes);
        Logger.log(JSON.stringify(informes));
    } else {
        Logger.log(`⚠️ Aviso: no hay ninguna transacción fechada en ${month} de ${anio}.`);
    }
}