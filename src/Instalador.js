/**
 * Asistente de instalación de FinSheetFlow.
 *
 * Pensado para que el script vaya VINCULADO a la plantilla: al hacer
 * "Archivo > Crear una copia", el código viaja con la hoja y el usuario
 * solo tiene que abrir el menú y pulsar "Instalar".
 *
 * Qué hace:
 *  1. Comprueba la clave de Gemini con una llamada ligera.
 *  2. Crea (o reutiliza) la carpeta "FinSheetFlow · Buzón" en Drive.
 *  3. Guarda las propiedades del script (SPREADSHEET_ID = esta hoja).
 *  4. Crea el activador horario que procesa la carpeta.
 *  5. (Opcional, solo si el usuario lo marca) envía un aviso anónimo de instalación.
 */

const INSTALADOR_VERSION = '1.0.0';

// URL del webhook que cuenta instalaciones (por ejemplo, un Webhook de n8n).
// Déjala vacía para no enviar nada nunca.
const TELEMETRIA_URL = '';

const NOMBRE_CARPETA_BUZON = 'FinSheetFlow · Buzón';
const FUNCION_ACTIVADOR = 'procesoAutomatico';

/**
 * true si esta copia de la hoja ya está configurada.
 * Compara SPREADSHEET_ID con la hoja actual: si alguien copia una hoja
 * ya configurada, las propiedades antiguas no cuentan.
 */
function estaInstalado() {
    const props = PropertiesService.getScriptProperties();
    const idHoja = SpreadsheetApp.getActiveSpreadsheet().getId();
    return props.getProperty('SPREADSHEET_ID') === idHoja &&
        !!props.getProperty('GEMINI_API_KEY') &&
        !!props.getProperty('DRIVE_FOLDER_ID');
}

/** Abre el asistente como diálogo. */
function abrirInstalador() {
    // Con clasp (rootDir ".") el archivo se llama 'src/InstaladorUI'; copiado a mano, 'InstaladorUI'.
    let plantilla;
    try {
        plantilla = HtmlService.createTemplateFromFile('src/InstaladorUI');
    } catch (e) {
        plantilla = HtmlService.createTemplateFromFile('InstaladorUI');
    }
    plantilla.instalado = estaInstalado();
    plantilla.telemetriaDisponible = TELEMETRIA_URL !== '';
    const html = plantilla.evaluate().setWidth(460).setHeight(560);
    SpreadsheetApp.getUi().showModalDialog(html, 'Instalar FinSheetFlow');
}

/**
 * Lo llama el diálogo al pulsar "Instalar".
 * @param {{apiKey:string, urlIngresosGastos:string, telemetria:boolean}} datos
 * @return {{ok:boolean, mensaje:string, carpetaUrl?:string}}
 */
function instalar(datos) {
    const apiKey = String(datos.apiKey || '').trim();
    if (!apiKey) return {ok: false, mensaje: 'Falta la clave de Gemini.'};

    // 1. Validar la clave sin gastar cuota de generación.
    const prueba = UrlFetchApp.fetch(
        'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=' + encodeURIComponent(apiKey),
        {muteHttpExceptions: true});
    if (prueba.getResponseCode() !== 200) {
        return {ok: false, mensaje: 'La clave de Gemini no es válida (código ' + prueba.getResponseCode() + '). Revísala en Google AI Studio.'};
    }

    // 2. Hoja opcional de Ingresos y Gastos.
    let idIngresosGastos = '';
    const url = String(datos.urlIngresosGastos || '').trim();
    if (url) {
        const m = url.match(/\/d\/([a-zA-Z0-9_-]{20,})/) || url.match(/^([a-zA-Z0-9_-]{20,})$/);
        if (!m) return {ok: false, mensaje: 'No reconozco el enlace de Ingresos y Gastos. Pega la URL completa de la hoja.'};
        try {
            SpreadsheetApp.openById(m[1]);
        } catch (e) {
            return {ok: false, mensaje: 'No puedo abrir la hoja de Ingresos y Gastos. ¿Es tuya o la tienes compartida con edición?'};
        }
        idIngresosGastos = m[1];
    }

    // 3. Carpeta buzón: reutiliza la existente si ya la había.
    const hoja = SpreadsheetApp.getActiveSpreadsheet();
    const props = PropertiesService.getScriptProperties();
    let carpeta = null;
    const idCarpetaPrevia = props.getProperty('DRIVE_FOLDER_ID');
    if (idCarpetaPrevia) {
        try {
            carpeta = DriveApp.getFolderById(idCarpetaPrevia);
            if (carpeta.isTrashed()) carpeta = null;
        } catch (e) {
            carpeta = null;
        }
    }
    if (!carpeta) {
        const existentes = DriveApp.getFoldersByName(NOMBRE_CARPETA_BUZON);
        carpeta = existentes.hasNext() ? existentes.next() : DriveApp.createFolder(NOMBRE_CARPETA_BUZON);
    }

    // 4. Propiedades.
    const nuevas = {
        GEMINI_API_KEY: apiKey,
        SPREADSHEET_ID: hoja.getId(),
        DRIVE_FOLDER_ID: carpeta.getId()
    };
    if (idIngresosGastos) nuevas.INGRESOS_GASTOS = idIngresosGastos;
    props.setProperties(nuevas, false);

    // 5. Activador horario (uno solo, aunque se reinstale).
    ScriptApp.getProjectTriggers()
        .filter(t => t.getHandlerFunction() === FUNCION_ACTIVADOR)
        .forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger(FUNCION_ACTIVADOR).timeBased().everyHours(1).create();

    // 6. Aviso anónimo, solo con consentimiento explícito.
    if (datos.telemetria === true && TELEMETRIA_URL) {
        try {
            UrlFetchApp.fetch(TELEMETRIA_URL, {
                method: 'post',
                contentType: 'application/json',
                payload: JSON.stringify({
                    evento: 'instalacion',
                    version: INSTALADOR_VERSION,
                    mes: Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM')
                }),
                muteHttpExceptions: true
            });
        } catch (e) {
            // Nunca bloquear la instalación por esto.
        }
    }

    return {
        ok: true,
        mensaje: 'Listo. Sube tus tickets y extractos a la carpeta "' + carpeta.getName() + '" y se procesarán cada hora.',
        carpetaUrl: carpeta.getUrl()
    };
}

/** Desinstala: borra el activador y las propiedades (no toca datos ni la carpeta). */
function desinstalar() {
    const ui = SpreadsheetApp.getUi();
    const r = ui.alert('Desinstalar FinSheetFlow',
        'Se borrarán el activador horario y la configuración (incluida tu clave de Gemini). Tus datos y la carpeta no se tocan. ¿Continuar?',
        ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
    ScriptApp.getProjectTriggers()
        .filter(t => t.getHandlerFunction() === FUNCION_ACTIVADOR)
        .forEach(t => ScriptApp.deleteTrigger(t));
    PropertiesService.getScriptProperties().deleteAllProperties();
    ui.alert('FinSheetFlow se ha desinstalado.');
}

/** Lo ejecuta el activador horario. El bloqueo evita dos ejecuciones a la vez. */
function procesoAutomatico() {
    if (!estaInstalado()) return;
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(1000)) return;
    try {
        Folder.procesarCarpeta();
        ejecutarPipelineBancario(Config.obtenerMesConfiguracion());
    } finally {
        lock.releaseLock();
    }
}
