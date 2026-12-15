🇬🇧 [Read in English](README.en.md)

# FinSheetFlow

**FinSheetFlow** es un motor *open-source* y *serverless* desarrollado en Google Apps Script que automatiza por completo la gestión de tus finanzas personales directamente en Google Sheets.

**Haz una foto al ticket del súper y cada producto aparece en tu hoja, categorizado:**

<img src="doc/img/ticket-history.png" width="700" alt="Ticket desglosado por FinSheetFlow">

▶️ **Míralo en 1 minuto:**

[![Vídeo de FinSheetFlow en 1 minuto](https://img.youtube.com/vi/17kUnQPH8J0/hqdefault.jpg)](https://youtu.be/17kUnQPH8J0)

👉 [Instalación en 2 minutos](#️-instalación-paso-a-paso-2-minutos)

---

### 📸 OCR de Tickets con IA (Gemini API)
*   **OCR Avanzado:** Extrae automáticamente la fecha de compra, el nombre del establecimiento comercial y el desglose de productos desde una imagen (`.jpg`, `.png`) o archivo `.pdf`.
*   **Categorización Inteligente:** Clasifica cada producto con las mismas categorías que la plantilla de Ingresos y Gastos (`Comida`, `Limpieza`, `Ropa`, `Mascotas`, `Jardín`, `Muebles / Electrodomésticos`, `Mantenimiento / Reformas`, `Medicinas`, `Regalos`, `Otros`).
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

## 🛠️ Instalación paso a paso (2 minutos)

**Necesitas:** una cuenta de Google y una clave gratuita de Gemini, que se crea en [Google AI Studio](https://aistudio.google.com/apikey) → *Create API key*.

### 1. Copia la plantilla
Abre [este enlace](https://docs.google.com/spreadsheets/d/17uY7_En0xcvoR4LDboTAqMN8Ew28sxi4yCqm1pZSgkE/copy) y pulsa **Make a copy**. El código va incluido en la copia; no tienes que subir nada a Apps Script.

<img src="doc/img/copy-document.png" width="600" alt="Crear una copia de la plantilla">

### 2. Abre el menú FinSheetFlow → 🚀 Instalar FinSheetFlow

<img src="doc/img/instrucciones.png" width="600" alt="Menú Instalar FinSheetFlow">

### 3. Acepta los permisos
Google pide permiso para que el script funcione en tu cuenta. Pulsa **OK**.

<img src="doc/img/authorization.png" width="600" alt="Autorización requerida">

Como la app no está verificada por Google, aparece un aviso. Es normal: el código está en tu copia y solo se ejecuta en tu cuenta. Pulsa **Advanced → Go to FinSheetFlow (unsafe)**.

<img src="doc/img/verification-app.png" width="600" alt="Aviso de app no verificada">

Marca **Select all** y pulsa **Continue**.

<p>
  <img src="doc/img/wants-access-1.png" width="290" alt="Permisos de FinSheetFlow (1)">
  <img src="doc/img/wants-acces-2.png" width="290" alt="Permisos de FinSheetFlow (2)">
</p>

<details>
<summary>¿Para qué es cada permiso?</summary>

| Permiso | Para qué lo usa FinSheetFlow |
|---|---|
| Google Drive | Leer los tickets y extractos de tu carpeta y crear la carpeta «FinSheetFlow · Buzón» |
| Google Sheets | Escribir los movimientos en tu hoja |
| Servicio externo | Enviar los tickets a la API de Gemini con tu clave |
| Ejecutarse sin ti | El procesado automático cada hora |
| Contenido en ventanas | Mostrar el asistente de instalación |

</details>

### 4. Pega tu clave de Gemini y elige el modelo
Al pegar la clave, el desplegable muestra los modelos **Gemini Flash** disponibles para ti. Si no sabes cuál elegir, deja el **recomendado**. La hoja de Ingresos y Gastos es opcional.

<p>
  <img src="doc/img/install-1.png" width="290" alt="Asistente de instalación">
  <img src="doc/img/install-2-select-model.png" width="290" alt="Selección del modelo de IA">
</p>

### 5. ¡Listo!
El asistente crea la carpeta **«FinSheetFlow · Buzón»** en tu Drive y programa el procesado automático **cada hora**.

<img src="doc/img/install-3.png" width="600" alt="Instalación completada">

---

## 📸 Uso: tickets de compra

**1. Sube la foto del ticket** (o la factura en PDF) a la carpeta «FinSheetFlow · Buzón». Desde el móvil, con la app de Google Drive.

<img src="doc/img/folder-2.png" width="600" alt="Ticket subido a la carpeta">

**2. Espera al procesado automático** (cada hora) o pulsa **💼 FinSheetFlow → 📸 Procesar ahora**.

<img src="doc/img/menu.png" width="600" alt="Menú Procesar ahora">

**3. Cada producto aparece en Historial_Tickets**, con su precio, su categoría y si es *Necesidad* o *Deseo*.

<img src="doc/img/ticket-history.png" width="700" alt="Productos del ticket desglosados">

**4. El Dashboard resume tu gasto** por tipo y categoría.

<img src="doc/img/dashboard.png" width="700" alt="Dashboard de gastos">

## 🏦 Uso: extractos del banco

**1. Descarga el extracto** desde la web de tu banco y súbelo a la misma carpeta.

<img src="doc/img/folder-4-upload-xlsx.png" width="600" alt="Extracto subido a la carpeta">

**2. Los movimientos aparecen en Historial_banco**, ya categorizados. Si subes el mismo extracto dos veces, no se duplican.

<img src="doc/img/bank.png" width="700" alt="Movimientos del banco categorizados">

**3. Enseña a FinSheetFlow tus categorías.** En la pestaña **Categorias**, escribe una palabra del concepto del banco y la categoría que le corresponde.

<img src="doc/img/category.png" width="450" alt="Pestaña Categorias">

**¿Tu banco no aparece?** Añade una fila en la pestaña **Config** con la fila de cabecera y las posiciones de las columnas de fecha, descripción e importe de su Excel o CSV.

<img src="doc/img/config.png" width="600" alt="Pestaña Config con los bancos">

---

## 🧑‍💻 Instalación manual (desarrolladores)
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
https://linkly.link/3LDVV

Documento Ingresos y Gastos:
https://linkly.link/3LDW8

## 📄 Licencia
Este proyecto está bajo la Licencia MIT. Siéntete libre de clonarlo, modificarlo y enviar tus Pull Requests.

* **☕ Invítame a un café:** Si este script te ha ahorrado tiempo, puedes apoyar el proyecto en [Ko-fi](https://ko-fi.com/tomeu).