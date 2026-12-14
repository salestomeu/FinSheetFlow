/**
 * Extracción de tickets con Gemini.
 * Modelo configurable (propiedad GEMINI_MODEL, la elige el asistente de instalación).
 */
const MODELO_POR_DEFECTO = 'gemini-2.5-flash';

// Mismos nombres que las filas de gastos de la plantilla de Ingresos y Gastos (columna G),
// para que el consolidador pueda trasladar los importes sin traducciones.
const CATEGORIAS_TICKET = ['Comida', 'Limpieza', 'Ropa', 'Mascotas', 'Jardín', 'Muebles / Electrodomésticos',
    'Mantenimiento / Reformas', 'Medicinas', 'Regalos', 'Otros'];

const Ticket = {
    procesarTicketEInsertar(blobImagen) {
        const props = PropertiesService.getScriptProperties();
        const apiKey = props.getProperty('GEMINI_API_KEY');
        const modelo = props.getProperty('GEMINI_MODEL') || MODELO_POR_DEFECTO;
        const nombreHoja = props.getProperty('SHEET_NAME') || 'Historial_Tickets';
        const idHoja = props.getProperty('SPREADSHEET_ID');

        if (!apiKey) throw new Error('Falta GEMINI_API_KEY. Ejecuta 🚀 Instalar desde el menú.');
        if (!idHoja) throw new Error('Falta SPREADSHEET_ID. Ejecuta 🚀 Instalar desde el menú.');

        const libro = SpreadsheetApp.openById(idHoja);
        const tiendas = Ticket.leerTiendas(libro);

        const prompt =
            'Analiza este ticket o factura de compra. ' +
            '1. TIENDA: nombre del comercio. Si coincide con alguno de esta lista, usa exactamente ese nombre: ' +
            (tiendas.length ? tiendas.join(', ') : 'Mercadona, Lidl, Aldi, Eroski, Carrefour') + '. Si no, escribe el nombre tal como aparece. ' +
            '2. FECHA de emisión en formato ISO AAAA-MM-DD. Si no la encuentras, deja el campo vacío. ' +
            '3. Lista completa de productos con cantidad, precio unitario y precio total. ' +
            'Clasifica cada producto en una de estas categorías, escrita exactamente así: ' + CATEGORIAS_TICKET.join(', ') + '. ' +
            'Los productos de higiene personal y de limpieza van en Limpieza. ' +
            'y por tipo (Necesidad o Deseo) con un criterio financiero estándar.';

        const generationConfig = {
            responseMimeType: 'application/json',
            responseSchema: {
                type: 'object',
                properties: {
                    fecha_compra: {type: 'string', description: 'Fecha en formato AAAA-MM-DD, o vacío si no aparece.'},
                    tienda: {type: 'string'},
                    items: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                cantidad: {type: 'number'},
                                producto: {type: 'string'},
                                precio_unitario: {type: 'number'},
                                precio_total: {type: 'number'},
                                categoria: {type: 'string', enum: CATEGORIAS_TICKET},
                                tipo: {type: 'string', enum: ['Necesidad', 'Deseo']}
                            },
                            required: ['cantidad', 'producto', 'precio_unitario', 'precio_total', 'categoria', 'tipo']
                        }
                    }
                },
                required: ['fecha_compra', 'tienda', 'items']
            }
        };
        // Desactivar el razonamiento solo en los modelos 2.5 Flash, que lo admiten (más rápido y barato).
        if (/2\.5-flash/.test(modelo)) generationConfig.thinkingConfig = {thinkingBudget: 0};

        const payload = {
            contents: [{
                parts: [
                    {text: prompt},
                    {inlineData: {mimeType: blobImagen.getContentType(), data: Utilities.base64Encode(blobImagen.getBytes())}}
                ]
            }],
            generationConfig: generationConfig
        };

        const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) +
            ':generateContent?key=' + encodeURIComponent(apiKey);
        const opciones = {method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true};

        // Reintentos solo ante saturación (429) o errores temporales (5xx).
        const MAX_INTENTOS = 5;
        let respuesta;
        for (let intento = 1; intento <= MAX_INTENTOS; intento++) {
            respuesta = UrlFetchApp.fetch(url, opciones);
            const codigo = respuesta.getResponseCode();
            if (codigo === 200) break;
            const temporal = codigo === 429 || codigo >= 500;
            if (!temporal || intento === MAX_INTENTOS) {
                throw new Error('Gemini (' + modelo + ') respondió ' + codigo + ': ' + respuesta.getContentText().slice(0, 300));
            }
            Utilities.sleep(Math.pow(2, intento) * 1000);
        }

        const json = JSON.parse(respuesta.getContentText());
        const texto = json.candidates && json.candidates[0] && json.candidates[0].content &&
            json.candidates[0].content.parts && json.candidates[0].content.parts[0].text;
        if (!texto) throw new Error('Gemini no devolvió datos para este ticket.');
        const datos = JSON.parse(texto);

        const hoja = libro.getSheetByName(nombreHoja) || libro.insertSheet(nombreHoja);
        if (hoja.getLastRow() === 0) {
            hoja.appendRow(['Fecha Compra', 'Tienda', 'Cantidad', 'Producto', 'Precio Unitario', 'Precio Total', 'Categoría', 'Tipo', 'Fecha Registro']);
        }

        const fecha = Ticket.aFecha(datos.fecha_compra) || 'No detectada';
        const tienda = datos.tienda || 'No detectada';
        const registro = new Date();
        const filas = (datos.items || []).map(item => [
            fecha, tienda, item.cantidad, item.producto, item.precio_unitario,
            item.precio_total, item.categoria, item.tipo, registro
        ]);
        if (!filas.length) return;

        // Una sola escritura para todo el ticket (más rápido y gasta menos cuota que appendRow por fila).
        hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
    },

    /** Convierte 'AAAA-MM-DD' (o 'DD/MM/AAAA') en Date, sin depender de la configuración regional. */
    aFecha(texto) {
        const t = String(texto || '').trim();
        let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
        m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
        if (m) {
            const anio = m[3].length === 2 ? 2000 + +m[3] : +m[3];
            return new Date(anio, +m[2] - 1, +m[1]);
        }
        return null;
    },

    /** Lee la lista de la sección "Tiendas" de la pestaña Config (hasta la primera celda vacía). */
    leerTiendas(libro) {
        const hoja = libro.getSheetByName('Config') || libro.getSheetByName('config');
        if (!hoja) return [];
        const col = hoja.getRange('A1:A100').getValues().map(f => String(f[0]).trim());
        const inicio = col.findIndex(v => v.toLowerCase() === 'tiendas');
        if (inicio < 0) return [];
        const tiendas = [];
        for (let i = inicio + 1; i < col.length && col[i] !== ''; i++) tiendas.push(col[i]);
        return tiendas;
    }
};
