# FinSheetFlow

**FinSheetFlow** es un motor *open-source* y *serverless* desarrollado en Google Apps Script que automatiza por completo la gestión de tus finanzas personales directamente en Google Sheets.

---

### 📸 OCR de Tickets con IA (Gemini API)
*   **OCR Avanzado:** Extrae automáticamente la fecha de compra, el nombre del establecimiento comercial y el desglose de productos desde una imagen (`.jpg`, `.png`) o archivo `.pdf`.
*   **Categorización Inteligente:** Clasifica cada producto bajo reglas financieras configurables (`Comida`, `Limpieza`, `Ropa`, `Mascotas`, `Jardín`, `Muebles`, `Mantenimiento`).
*   **Control de Gastos:** Discierne entre `Necesidad` y `Deseo` aplicando principios de la ley de Pareto para ayudarte a optimizar el presupuesto mensual.

### 🏦 Parseadores Bancarios Configurables
Procesa, limpia y categoriza los extractos de tu banco sin intermediarios. Incluidos de serie:
*   **Banca March** (cuentas y tarjetas, `.xlsx`)
*   **CaixaBank** (`.xls`)
*   **American Express** (`.csv`)

¿Tu banco no está? Añade una fila en la pestaña `Config` con las posiciones de sus columnas, sin tocar código. Los movimientos no se duplican aunque subas el mismo extracto dos veces.

### 🔒 Privacidad
Todo se ejecuta en **tu propia cuenta de Google**: sin servidores intermedios ni bases de datos de terceros. Las imágenes de los tickets se envían a la API de Gemini con **tu propia clave**; revisa las condiciones de uso de Google AI Studio, ya que pueden variar según uses la capa gratuita o la de pago.

---
## 🛠️ Arquitectura y Funcionamiento

El flujo de datos opera de forma pasiva y eficiente en los servidores de Google:

1. **Captura:** Subes una imagen (`.jpg`, `.png`) o un archivo `.pdf` desde tu móvil u ordenador a una carpeta específica de Google Drive.
2. **Orquestación:** Un activador temporal (*Time-driven Trigger*), creado por el asistente de instalación, despierta el script cada hora.
3. **Ingesta:** El script escanea la carpeta. Si está vacía, se apaga en milisegundos sin consumir cuotas. Si detecta archivos, extrae sus blobs binarios.
4. **Procesamiento de IA:** El script codifica el archivo y lo envía a la API de Gemini mediante una petición optimizada (Modo de baja latencia con `thinkingBudget: 0`) junto a un prompt especializado y un **JSON Schema**.
5. **Estructuración:** Gemini procesa el archivo visual, extrae los datos e introduce las categorías y el tipo de gasto (*Necesidad / Deseo* aplicando principios de la ley de Pareto).
6. **Indexación:** El script parsea la respuesta e inserta las filas en tiempo real en la pestaña correspondiente de Google Sheets. Una vez completado con éxito, el archivo original se envía a la papelera de Drive para mantener la carpeta limpia.

## 🛠️ Instalación (2 minutos)

1. **Consigue una clave gratuita de Gemini** en [Google AI Studio](https://aistudio.google.com/apikey) → *Create API key*.
2. **Crea tu copia de la plantilla:** [FinSheetFlow](https://docs.google.com/spreadsheets/d/17uY7_En0xcvoR4LDboTAqMN8Ew28sxi4yCqm1pZSgkE/copy). El código va incluido en la copia; no tienes que subir nada a Apps Script.
3. **Abre tu copia → menú `💼 FinSheetFlow` → `🚀 Instalar FinSheetFlow`.**
4. **Acepta los permisos.** Si aparece *«Google no ha verificado esta aplicación»*, pulsa *Configuración avanzada → Ir a FinSheetFlow*. Es normal: el código está en tu copia y se ejecuta en tu cuenta.
5. **Pega tu clave de Gemini, elige el modelo** en el desplegable (y, si la usas, el enlace de tu hoja de [Ingresos y Gastos](https://docs.google.com/spreadsheets/d/1JmGlisxVG0yTu2mDnacsDl4PNVyGZSwZoMypWpo7RX4/copy)) y pulsa **Instalar**.

El asistente crea la carpeta **«FinSheetFlow · Buzón»** en tu Drive, guarda la configuración y programa el procesado automático **cada hora**. Para cambiar la clave: menú → `⚙️ Reconfigurar`. Para quitarlo: `🗑️ Desinstalar`.

### Uso diario
Sube fotos de tickets, PDFs o extractos del banco a la carpeta **«FinSheetFlow · Buzón»** (por ejemplo, desde la app de Google Drive del móvil). Se procesan solos cada hora, o al momento con menú → `📸 Procesar ahora`.

### Instalación manual (desarrolladores)
Si prefieres montar el script tú mismo con [clasp](https://github.com/google/clasp) o a mano, sube los ficheros de `src/` al proyecto de Apps Script vinculado a tu hoja y ejecuta `🚀 Instalar` desde el menú. Las propiedades del script que usa son:

| Propiedad | Origen |
|---|---|
| `GEMINI_API_KEY` | La pide el asistente |
| `GEMINI_MODEL` | La elige el asistente en un desplegable con los modelos Gemini Flash disponibles para tu clave |
| `INGRESOS_GASTOS` | La pide el asistente (opcional) |
| `SPREADSHEET_ID` | Automática: la hoja donde se instala |
| `DRIVE_FOLDER_ID` | Automática: la carpeta que crea el asistente |
| `SHEET_NAME`, `CSV_SHEET_NAME`, `OMITIR_SHEET_NAME` | Automáticas: detecta las pestañas de la plantilla |

---

## ☕ Soporte y Contribuciones

Este proyecto es y seguirá siendo **100% de código abierto**. Si los parseadores bancarios o la integración de Gemini te facilita la organización diaria:

*   **Invítame a un café** en mi página de [Ko-fi](https://ko-fi.com/tomeu) 
*   Reporta fallos o abre un **Pull Request** si detectas cambios en los formatos de los extractos de los bancos. ¡Toda ayuda es bienvenida!

---

## ⚠️ Exención de Responsabilidad Financiera y Legal (Disclaimer)

**FinSheetFlow** es una herramienta de automatización de datos de código abierto y uso personal.

* **No es asesoramiento financiero:** El software, los informes generados y las plantillas visuales asociadas se proporcionan únicamente con fines informativos y organizativos. En ningún caso constituyen asesoramiento financiero, legal, fiscal o de inversión.
* **Responsabilidad de los datos:** Los parseadores bancarios y el motor de IA (Gemini) dependen de estructuras de terceros que pueden cambiar sin previo aviso. Es responsabilidad exclusiva del usuario verificar la exactitud de los datos importados (fechas, importes y categorías) antes de tomar cualquier decisión económica.
* **Limitación de responsabilidad:** El autor no se hace responsable de posibles errores en el código, fallos en las importaciones, pérdida de datos, alucinaciones de la IA o de cualquier perjuicio económico directo o indirecto derivado del uso de este software. El uso de esta herramienta se realiza bajo el propio riesgo del usuario.

---
Documento FinSheetFlow:
https://docs.google.com/spreadsheets/d/17uY7_En0xcvoR4LDboTAqMN8Ew28sxi4yCqm1pZSgkE/copy

Documento Ingresos y Gastos:
https://docs.google.com/spreadsheets/d/1JmGlisxVG0yTu2mDnacsDl4PNVyGZSwZoMypWpo7RX4/copy
## 📄 Licencia
Este proyecto está bajo la Licencia MIT. Siéntete libre de clonarlo, modificarlo y enviar tus Pull Requests.

* **☕ Invítame a un café:** Si este script te ha ahorrado tiempo, puedes apoyar el proyecto en [Ko-fi](https://ko-fi.com/tomeu).