function onOpen() {
    const ui = SpreadsheetApp.getUi();
    const menu = ui.createMenu('💼 FinSheetFlow');

    let instalado = false;
    try { instalado = estaInstalado(); } catch (e) { instalado = false; }
    if (instalado) {
        menu.addItem('📸 Procesar ahora', 'menuCargarTickets')
            .addSeparator()
            .addItem('⚙️ Reconfigurar', 'abrirInstalador')
            .addItem('🗑️ Desinstalar', 'desinstalar');
    } else {
        menu.addItem('🚀 Instalar FinSheetFlow', 'abrirInstalador');
    }
    menu.addToUi();
}

/**
 * Funciones puente que se ejecutan al pulsar cada botón del menú
 */
function menuCargarTickets() {
    if (!estaInstalado()) {
        abrirInstalador();
        return;
    }
    Folder.procesarCarpeta();
    ejecutarPipelineBancario(Config.obtenerMesConfiguracion());
}
