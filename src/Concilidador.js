const Conciliador = {

    CFG: {
        HOJA_TICKETS: 'Historial_Tickets',
        HOJA_OMITIR: 'Omitir',
        SIN_CATEGORIA: 'SIN CATEGORIA',
        TOL_CENT: 0.01,
        TOL_REL: 0.06,
        DIAS_EXACTO: 10,
        DIAS_APROX: 3,
        CONCILIABLES: ['Comida', 'Otros', 'Ropa', 'Limpieza', 'Mantenimiento / Reformas',
            'Muebles / Electrodomésticos', 'Jardín', 'Regalos', 'Medicinas'],
        // Categorías antiguas de los tickets -> nombre de la plantilla
        ALIAS: { 'mantenimiento': 'Limpieza', 'higiene': 'Limpieza', 'muebles': 'Muebles / Electrodomésticos' }
    },

    MESES: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto',
        'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],

    norm(s) {
        return String(s == null ? '' : s).trim().toLowerCase()
            .normalize('NFD').replace(/[̀-ͯ]/g, '');
    },
    r2(n) { return Math.round(n * 100) / 100; },
    dias(a, b) { return Math.abs(Math.round((a.getTime() - b.getTime()) / 86400000)); },
    fmt(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); },

    fecha(v) {
        if (v instanceof Date) {
            return isNaN(v.getTime()) ? null : new Date(v.getFullYear(), v.getMonth(), v.getDate());
        }
        const s = String(v == null ? '' : v).trim();
        let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
        m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
        return null;
    },

    fechaAlt(f) {
        const d = f.getDate(), m = f.getMonth() + 1;
        if (d > 12 || d === m) return null;
        return new Date(f.getFullYear(), d - 1, m);
    },

    importe(v) {
        if (typeof v === 'number') return v;
        let s = String(v == null ? '' : v).replace(/[€\s]/g, '');
        if (!s) return NaN;
        const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
        if (c > -1 && p > -1) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
        else if (c > -1) s = /,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
        return parseFloat(s);
    },

    catTicket(c) {
        const t = String(c == null ? '' : c).trim() || 'Otros';
        return this.CFG.ALIAS[this.norm(t)] || t;
    },

    leerOmitir(ss) {
        const h = ss.getSheetByName(this.CFG.HOJA_OMITIR);
        if (!h) return [];
        return h.getDataRange().getValues().map(r => this.norm(r[0])).filter(Boolean);
    },

    leerBanco(hoja, anio, omitir) {
        const filas = hoja.getDataRange().getValues();
        const movs = [];
        let omitidos = 0;
        for (let i = 1; i < filas.length; i++) {
            const r = filas[i];
            const f = this.fecha(r[0]);
            const imp = this.importe(r[2]);
            if (!f || isNaN(imp)) continue;
            if (anio && f.getFullYear() !== anio) continue;
            const desc = String(r[1] == null ? '' : r[1]);
            const dn = this.norm(desc);
            if (omitir.some(o => dn.includes(o))) { omitidos++; continue; }
            movs.push({
                fila: i + 1, fecha: f, desc, importe: imp,
                categoria: String(r[5] == null ? '' : r[5]).trim() || this.CFG.SIN_CATEGORIA
            });
        }
        return { movs, omitidos };
    },

    leerTickets(hoja, anio) {
        if (!hoja) return [];
        const filas = hoja.getDataRange().getValues();
        const grupos = new Map();
        for (let i = 1; i < filas.length; i++) {
            const r = filas[i];
            const f = this.fecha(r[0]);
            const total = this.importe(r[5]);
            if (!f || !(total > 0)) continue;
            if (anio && f.getFullYear() !== anio) continue;
            const reg = r[8] instanceof Date ? r[8].getTime() : String(r[8]);
            const k = [f.getTime(), this.norm(r[1]), reg].join('|');
            let g = grupos.get(k);
            if (!g) {
                g = { id: k, fecha: f, tienda: String(r[1] == null ? '' : r[1]).trim(), total: 0, cats: new Map(), lineas: 0 };
                grupos.set(k, g);
            }
            const cat = this.catTicket(r[6]);
            g.total += total;
            g.lineas++;
            g.cats.set(cat, (g.cats.get(cat) || 0) + total);
        }
        return [...grupos.values()].map(g => ({ ...g, total: this.r2(g.total), fechaAlt: this.fechaAlt(g.fecha) }));
    },

    tiendaCoincide(m, t) {
        const tn = this.norm(t.tienda);
        if (!tn || tn === 'otros') return this.norm(m.categoria) === 'comida';
        return this.norm(m.desc).includes(tn);
    },

    emparejar(movs, tickets) {
        const C = this.CFG;
        const conc = new Set(C.CONCILIABLES.map(c => this.norm(c)));
        conc.add(this.norm(C.SIN_CATEGORIA));
        const candidatos = movs.filter(m => m.importe < 0 && conc.has(this.norm(m.categoria)));

        const movUsado = new Set(), ticketUsado = new Set();
        const pares = new Map();
        const pasadas = [
            { nombre: 'importe exacto', exacto: true, dias: C.DIAS_EXACTO, alt: false, tienda: false },
            { nombre: 'importe exacto con fecha dd/mm invertida', exacto: true, dias: C.DIAS_APROX, alt: true, tienda: false },
            { nombre: 'importe parecido (misma tienda)', exacto: false, dias: C.DIAS_APROX, alt: false, tienda: true }
        ];

        for (const p of pasadas) {
            const cand = [];
            for (const t of tickets) {
                if (ticketUsado.has(t.id)) continue;
                const fechaT = p.alt ? t.fechaAlt : t.fecha;
                if (!fechaT) continue;
                for (const m of candidatos) {
                    if (movUsado.has(m.fila)) continue;
                    const dd = this.dias(fechaT, m.fecha);
                    if (dd > p.dias) continue;
                    const imp = Math.abs(m.importe);
                    const diff = Math.abs(imp - t.total);
                    const ok = p.exacto ? diff <= C.TOL_CENT : diff / imp <= C.TOL_REL;
                    if (!ok) continue;
                    const tiendaOk = this.tiendaCoincide(m, t);
                    if (p.tienda && !tiendaOk) continue;
                    cand.push({ t, m, diff, dd, tiendaOk });
                }
            }
            cand.sort((a, b) => (b.tiendaOk - a.tiendaOk) || (a.diff - b.diff) || (a.dd - b.dd));
            for (const c of cand) {
                if (ticketUsado.has(c.t.id) || movUsado.has(c.m.fila)) continue;
                ticketUsado.add(c.t.id);
                movUsado.add(c.m.fila);
                pares.set(c.m.fila, { ticket: c.t, pasada: p.nombre, diff: this.r2(c.diff), dias: c.dd });
            }
        }
        return pares;
    },

    repartir(importeAbs, ticket) {
        const cats = [...ticket.cats.entries()].sort((a, b) => b[1] - a[1]);
        let acum = 0;
        return cats.map(([cat, v], i) => {
            const imp = i === cats.length - 1 ? this.r2(importeAbs - acum) : this.r2(importeAbs * v / ticket.total);
            acum += imp;
            return [cat, imp];
        });
    },

    construirMapa(anio) {
        const ss = SpreadsheetApp.openById(Config.SPREADSHEET_ID);
        const hojaBanco = ss.getSheetByName(Config.CSV_SHEET_NAME);
        if (!hojaBanco) throw new Error('No encuentro la hoja del banco: ' + Config.CSV_SHEET_NAME);

        const omitir = this.leerOmitir(ss);
        const { movs, omitidos } = this.leerBanco(hojaBanco, anio, omitir);
        const tickets = this.leerTickets(ss.getSheetByName(this.CFG.HOJA_TICKETS), anio);
        const pares = this.emparejar(movs, tickets);

        const mapa = new Map();
        const sumar = (fecha, cat, imp) => {
            const mes = this.MESES[fecha.getMonth()];
            if (!mapa.has(mes)) mapa.set(mes, new Map());
            const mm = mapa.get(mes);
            mm.set(cat, (mm.get(cat) || 0) + imp);
        };

        let reclasificado = 0;
        for (const m of movs) {
            const par = pares.get(m.fila);
            if (!par) { sumar(m.fecha, m.categoria, m.importe); continue; }
            for (const [cat, imp] of this.repartir(Math.abs(m.importe), par.ticket)) sumar(m.fecha, cat, -imp);
            reclasificado += Math.abs(m.importe);
        }

        const usados = new Set([...pares.values()].map(p => p.ticket.id));
        const porPasada = {};
        for (const p of pares.values()) porPasada[p.pasada] = (porPasada[p.pasada] || 0) + 1;

        const informe = {
            anio, movimientos: movs.length, omitidos, tickets: tickets.length,
            emparejados: pares.size, importe_reclasificado: this.r2(reclasificado),
            por_pasada: porPasada,
            tickets_sin_pareja: tickets.filter(t => !usados.has(t.id))
                .map(t => ({ fecha: this.fmt(t.fecha), tienda: t.tienda, total: t.total, lineas: t.lineas }))
        };
        return { mapa, informe };
    },

    resumen(inf) {
        const l = [
            `Conciliación ${inf.anio}: ${inf.emparejados} de ${inf.tickets} tickets emparejados (${inf.importe_reclasificado} € reclasificados). ` +
            `Movimientos: ${inf.movimientos}; omitidos por la hoja Omitir: ${inf.omitidos}.`
        ];
        for (const [k, v] of Object.entries(inf.por_pasada)) l.push(`  - ${k}: ${v}`);
        if (inf.tickets_sin_pareja.length) {
            l.push(`Tickets sin movimiento equivalente (${inf.tickets_sin_pareja.length}):`);
            inf.tickets_sin_pareja.forEach(t => l.push(`  ${t.fecha} ${t.tienda} ${t.total} € (${t.lineas} líneas)`));
        }
        return l.join('\n');
    }
};

function corregirSignoAmexOctubre(simular = true) {
    const hoja = SpreadsheetApp.openById(Config.SPREADSHEET_ID).getSheetByName(Config.CSV_SHEET_NAME);
    const datos = hoja.getDataRange().getValues();
    const desde = new Date(2026, 10, 3, 7, 53, 0).getTime();
    const hasta = new Date(2026, 10, 3, 7, 53, 19).getTime();
    let total = 0, n = 0;
    for (let i = 1; i < datos.length; i++) {
        const reg = datos[i][4] instanceof Date ? datos[i][4] : new Date(datos[i][4]);
        const imp = Conciliador.importe(datos[i][2]);
        if (isNaN(reg.getTime()) || !(imp > 0)) continue;
        const t = reg.getTime();
        if (t < desde || t > hasta) continue;
        Logger.log(`Fila ${i + 1}: ${datos[i][1]}  ${imp} -> ${-imp}`);
        total += imp;
        n++;
        if (!simular) hoja.getRange(i + 1, 3).setValue(-imp);
    }
    Logger.log(`${simular ? 'SIMULACIÓN: ' : ''}${n} filas, ${Math.round(total * 100) / 100} €`);
}