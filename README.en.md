🇪🇸 [Leer en español](README.md)

# FinSheetFlow

**FinSheetFlow** is a free, open-source and serverless Google Apps Script tool that automates your personal finances right inside Google Sheets.

**Snap a photo of your grocery receipt and every product shows up in your sheet, categorized:**

<img src="doc/img/ticket-history.png" width="700" alt="Receipt broken down by FinSheetFlow">

▶️ **Watch it in 1 minute** (Spanish captions):

[![FinSheetFlow in 1 minute](https://img.youtube.com/vi/17kUnQPH8J0/hqdefault.jpg)](https://youtu.be/17kUnQPH8J0)

👉 [Install in 2 minutes](#-install-in-2-minutes)

> **Heads-up:** the template, its menus and its categories are currently in **Spanish**. Everything works the same for any language, but the labels you see are Spanish. An English template is planned; ⭐ star the repo if you'd like it.

---

## ✨ What it does

### 📸 AI receipt scanning (Gemini API)
* **Reads receipts:** purchase date, store and every product line from a photo (`.jpg`, `.png`) or a `.pdf`.
* **Categorizes each product:** groceries, cleaning, clothes, pets, garden, furniture, home maintenance, pharmacy, gifts and other.
* **Need vs. want:** tags each product as a need (`Necesidad`) or a want (`Deseo`), so you see how much of your basket is optional.

### 🏦 Configurable bank statement import
Cleans and categorizes your bank statements, with no third party in between. Included out of the box (Spanish banks):
* **Banca March** (accounts and cards, `.xlsx`)
* **CaixaBank** (`.xls`)
* **American Express** (`.csv`)

Different bank? Add one row to the `Config` tab with the positions of its date, description and amount columns. No code needed. Uploading the same statement twice never creates duplicates.

### 🔒 Privacy
Everything runs in **your own Google account**: no servers in between, no third-party databases, no bank passwords. Receipt images are sent to the Gemini API with **your own key**; check Google AI Studio's terms, which may differ between the free and paid tiers.

---

## 🛠️ How it works

1. **Capture:** upload a receipt photo or PDF, or a bank statement, to a Google Drive folder.
2. **Schedule:** a time-driven trigger, created by the installer, wakes the script up every hour.
3. **Read:** if the folder is empty, the script stops in milliseconds without using quota.
4. **AI:** receipts are sent to Gemini with a specialised prompt and a **JSON Schema**, so the answer always has the same structure.
5. **Write:** rows are appended to your sheet and the processed file is removed from the folder.

---

## 🚀 Install in 2 minutes

**You need:** a Google account and a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) → *Create API key*.

### 1. Copy the template
Open [this link](https://linkly.link/3LDVV) and click **Make a copy**. The code comes with the copy; there is nothing to paste into Apps Script.

<img src="doc/img/copy-document.png" width="600" alt="Make a copy of the template">

### 2. Open the FinSheetFlow menu → 🚀 Instalar FinSheetFlow

<img src="doc/img/instrucciones.png" width="600" alt="Install menu">

### 3. Grant the permissions
Google asks for permission so the script can run in your account. Click **OK**.

<img src="doc/img/authorization.png" width="600" alt="Authorization required">

Because the app is not verified by Google, you will see a warning. This is expected: the code lives in your own copy and only runs in your account. Click **Advanced → Go to FinSheetFlow (unsafe)**.

<img src="doc/img/verification-app.png" width="600" alt="Unverified app warning">

Tick **Select all** and click **Continue**.

<p>
  <img src="doc/img/wants-access-1.png" width="290" alt="FinSheetFlow permissions (1)">
  <img src="doc/img/wants-acces-2.png" width="290" alt="FinSheetFlow permissions (2)">
</p>

<details>
<summary>What is each permission for?</summary>

| Permission | What FinSheetFlow uses it for |
|---|---|
| Google Drive | Read receipts and statements from your folder, and create the «FinSheetFlow · Buzón» folder |
| Google Sheets | Write the rows into your sheet |
| External service | Send receipts to the Gemini API with your key |
| Run when you are not present | The hourly automatic processing |
| Display content in prompts | Show the installer |

</details>

### 4. Paste your Gemini key and pick a model
After you paste the key, the dropdown lists the **Gemini Flash** models available to you. If unsure, keep the **recommended** one. The income & expenses sheet is optional.

<p>
  <img src="doc/img/install-1.png" width="290" alt="Installer">
  <img src="doc/img/install-2-select-model.png" width="290" alt="Model selection">
</p>

### 5. Done
The installer creates the **«FinSheetFlow · Buzón»** folder (*buzón* = inbox) in your Drive and schedules processing **every hour**.

<img src="doc/img/install-3.png" width="600" alt="Installation complete">

---

## 📸 Using it: receipts

1. **Upload the receipt photo** (or PDF invoice) to the «FinSheetFlow · Buzón» folder, for example from the Google Drive app on your phone.
2. **Wait for the hourly run**, or click **💼 FinSheetFlow → 📸 Procesar ahora** (*process now*).
3. **Every product appears in `Historial_Tickets`** (*receipt history*) with its price, category and need/want tag.
4. **The `Dashboard Gastos` tab** summarises your spending by type and category.

<img src="doc/img/dashboard.png" width="700" alt="Spending dashboard">

## 🏦 Using it: bank statements

1. **Download the statement** from your bank's website and upload it to the same folder.
2. **Transactions appear in `Historial_banco`**, already categorized.
3. **Teach it your categories** in the `Categorias` tab: one word from the bank description, and the category it belongs to.

<img src="doc/img/bank.png" width="700" alt="Categorized bank transactions">

---

## 🧑‍💻 Manual install (developers)
To deploy the script yourself with [clasp](https://github.com/google/clasp) or by hand, push the files in `src/` to the Apps Script project bound to your sheet and run `🚀 Instalar` from the menu. Script properties used:

| Property | Source |
|---|---|
| `GEMINI_API_KEY` | Asked by the installer |
| `GEMINI_MODEL` | Picked in the installer from the Gemini Flash models available to your key |
| `INGRESOS_GASTOS` | Asked by the installer (optional): your income & expenses sheet |
| `SPREADSHEET_ID` | Automatic: the sheet it is installed in |
| `DRIVE_FOLDER_ID` | Automatic: the folder the installer creates |
| `SHEET_NAME`, `CSV_SHEET_NAME`, `OMITIR_SHEET_NAME` | Automatic: detected from the template tabs |

---

## ☕ Support and contributions

This project is and will remain **100% open source**. If it saves you time:

* **Buy me a coffee** on [Ko-fi](https://ko-fi.com/tomeu).
* Report bugs or open a **pull request**, especially to add your bank's statement format.

---

## ⚠️ Disclaimer

**FinSheetFlow** is an open-source data automation tool for personal use.

* **Not financial advice:** the software, its reports and templates are for information and organisation only. They are not financial, legal, tax or investment advice.
* **Check your data:** bank formats and the AI engine depend on third parties and may change without notice. Always verify dates, amounts and categories before making financial decisions.
* **No liability:** the author is not liable for code errors, failed imports, data loss, AI mistakes or any direct or indirect financial loss arising from its use. You use it at your own risk.

## 📄 License
MIT. Feel free to clone it, change it and send pull requests.

Templates: [FinSheetFlow](https://linkly.link/3LDVV) · [Income & expenses](https://linkly.link/3LDW8)
