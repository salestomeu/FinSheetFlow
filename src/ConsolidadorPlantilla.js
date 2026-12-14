/**
 * Módulo especializado en la inyección de totales en la plantilla de presupuestos.
 * Cumple con la Ley de Demeter: Solo conoce y modifica su propio dominio (INGRESOS_GASTOS).
 */
const ConsolidadorPlantilla = {

    /**
     * Recibe los datos ya calculados e indexados y los plasma en el documento de presupuestos.
     * @param {Map<string, Map<string, number>>} mapaMesesCategorias Estructura de datos calculada en memoria.
     */
    inyectarTotales(mapaMesesCategorias) {
        const props = PropertiesService.getScriptProperties();
        const PRESUPUESTO_SPREADSHEET_ID = props.getProperty('INGRESOS_GASTOS');

        if (!PRESUPUESTO_SPREADSHEET_ID) {
            Logger.log("Error crítico: No se ha configurado la propiedad 'INGRESOS_GASTOS'.");
            return;
        }

        // 🔥 Único documento que abre y conoce este módulo
        const tsPresupuesto = SpreadsheetApp.openById(PRESUPUESTO_SPREADSHEET_ID);

        // Iteramos sobre los datos puros recibidos por parámetro
        for (let [nombrePestañaMes, mapaTotalesReales] of mapaMesesCategorias.entries()) {
            const hojaMes = tsPresupuesto.getSheetByName(nombrePestañaMes);
            if (!hojaMes) continue;

            Logger.log(`Escribiendo datos consolidados en Presupuestos -> Pestaña: ${nombrePestañaMes}`);
            const rangoPlantilla = hojaMes.getDataRange();
            const datosPlantilla = rangoPlantilla.getValues();
            const formulasPlantilla = rangoPlantilla.getFormulas();

            const COL_INGRESOS_ETIQUETA = 1; // Columna B (Sueldo, Intereses, Dividendos…)
            const COL_INGRESOS_ACTUAL = 4;   // Columna D (número de columna, base 1)
            const COL_GASTOS_ETIQUETA = 6;   // Columna G
            const COL_GASTOS_ACTUAL = 9;     // Columna I (número de columna, base 1)

            // Cada categoría se escribe una sola vez (p. ej. "Otros" aparece en varias secciones)
            // y nunca se pisa una celda con fórmula (p. ej. dividendos alimentados desde otra hoja).
            const escritas = new Set();
            const escribir = (fila, col, etiqueta, valor) => {
                if (escritas.has(etiqueta)) return;
                if (formulasPlantilla[fila][col - 1]) {
                    Logger.log(`↷ ${nombrePestañaMes}: "${etiqueta}" tiene fórmula; no se sobrescribe.`);
                    escritas.add(etiqueta);
                    return;
                }
                hojaMes.getRange(fila + 1, col).setValue(valor);
                escritas.add(etiqueta);
            };

            for (let fila = 0; fila < datosPlantilla.length; fila++) {
                const filaDatos = datosPlantilla[fila];

                // Gastos: importe en positivo en la columna "Actual"
                const gasto = String(filaDatos[COL_GASTOS_ETIQUETA] ?? '').trim();
                if (gasto && mapaTotalesReales.has(gasto)) {
                    escribir(fila, COL_GASTOS_ACTUAL, 'G:' + gasto, Math.abs(mapaTotalesReales.get(gasto)));
                }

                // Ingresos: solo si el neto de la categoría es positivo
                const ingreso = String(filaDatos[COL_INGRESOS_ETIQUETA] ?? '').trim();
                if (ingreso && mapaTotalesReales.has(ingreso)) {
                    const importe = mapaTotalesReales.get(ingreso);
                    if (importe > 0) escribir(fila, COL_INGRESOS_ACTUAL, 'I:' + ingreso, importe);
                }
            }
        }

        SpreadsheetApp.flush();
        Logger.log("Escritura aislada en el libro de Presupuestos completada con éxito.");
    }
};