// Modern HTML Online Viewer Application logic

// Matches the CSS breakpoint where the fixed sidebar and both panel minima stop fitting.
const COMPACT_LAYOUT_MAX_WIDTH = 1152;

function readStoredValue(key, fallbackValue = null) {
  try {
    const value = window.localStorage?.getItem(key);
    return value === null ? fallbackValue : value;
  } catch {
    return fallbackValue;
  }
}

function writeStoredValue(key, value) {
  try {
    window.localStorage?.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

function getOrCreatePreviewSessionId() {
  const storageKey = 'html-viewer-preview-session-id';
  try {
    const existing = window.sessionStorage?.getItem(storageKey) || '';
    if (/^session-[a-z0-9-]+$/i.test(existing)) return existing;
    const randomPart = window.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
    const sessionId = `session-${Date.now().toString(36)}-${randomPart}`;
    window.sessionStorage?.setItem(storageKey, sessionId);
    return sessionId;
  } catch {
    return `session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

// --- Language & Translation System ---
// The generated HTML determines the editor language.
// Language links navigate between the complete / and /es/ experiences.
const SUPPORTED_LOCALES = ['en', 'es', 'pt', 'de', 'fr', 'it'];
const rawDocLang = String(document.documentElement.lang || '').toLowerCase().split('-')[0];
let currentLocale = SUPPORTED_LOCALES.includes(rawDocLang) ? rawDocLang : 'en';

const TRANSLATIONS = {
  es: {
    seo: {
      title: 'Visor HTML Online Gratis y Editor con Vista Previa (HTML, CSS, JS y ZIP) | InstantViewer',
      description: 'Visor y editor HTML online gratis con vista previa en tiempo real. Abre archivos HTML, carpetas o proyectos ZIP completos con CSS, JS e imágenes sin instalar nada.',
      locale: 'es_ES',
      features: [
        'Vista previa en vivo',
        'Proyectos multiarchivo con HTML, CSS y JavaScript',
        'Importación y exportación de proyectos ZIP',
        'Vista responsive en escritorio, tableta y móvil',
        'Procesamiento local y privado en el navegador'
      ]
    },
    "sidebar_preview": "Página completa",
    "sidebar_focus": "Modo enfoque",
    "sidebar_import": "Importar proyecto",
    "sidebar_export": "Exportar HTML",
    "sidebar_examples": "Ejemplos",
    "sidebar_sample": "Ejemplo básico",
    "sidebar_clear": "Limpiar todo",
    "sidebar_mode_dark": "Modo oscuro",
    "sidebar_mode_light": "Modo claro",
    "cat_view": "Vista",
    "cat_file": "Archivo",
    "cat_file_unified": "Documento",
    "cat_file_split": "Proyecto",
    "sidebar_import_unified": "Importar HTML",
    "sidebar_import_split": "Importar proyecto",
    "sidebar_export_unified": "Descargar HTML",
    "sidebar_export_split": "Exportar proyecto",
    "cat_actions": "Acciones",
    "mobile_code": "Código",
    "mobile_view": "Vista",
    "mobile_open_menu": "Abrir menú",
    "mobile_close_menu": "Cerrar menú",
    "toggle_explorer_title": "Mostrar/ocultar menú de archivos",
    "no_file_selected": "Ningún archivo seleccionado",
    "tooltip_undo": "Deshacer (Ctrl+Z)",
    "tooltip_redo": "Rehacer (Ctrl+Y)",
    "label_undo": "Deshacer",
    "label_redo": "Rehacer",
    "mode_unified": "Simple",
    "mode_split": "Archivos",
    "mode_unified_title": "Archivo único",
    "mode_split_title": "Archivos separados",
    "choose_file": "Elegir archivo",
    "upload_files": "Subir archivos",
    "new_file": "Nuevo archivo",
    "new_folder": "Nueva carpeta",
    "rename": "Renombrar",
    "delete": "Eliminar",
    "rename_folder": "Renombrar carpeta",
    "rename_file": "Renombrar archivo",
    "delete_folder": "Eliminar carpeta",
    "delete_file": "Eliminar archivo",
    "open_preview": "Abrir en vista previa",
    "reload_preview": "Volver a cargar este HTML en la vista previa",
    "choose_file_selector_title": "Abre el selector de archivos para elegir uno",
    "change_file_aria": "Cambiar archivo. Actual: {name}",
    "placeholder_html": "Escribe aquí tu HTML",
    "placeholder_css": "Escribe aquí tu CSS",
    "placeholder_js": "Escribe aquí tu JavaScript",
    "placeholder_json": "Escribe aquí tu JSON",
    "placeholder_md": "Escribe aquí tu Markdown",
    "placeholder_code": "Escribe aquí tu código",
    "placeholder_open_file": "Abre un archivo para comenzar a editar",
    "btn_path": "Ruta",
    "btn_img": "img",
    "btn_css": "CSS",
    "title_path": "Copiar ruta",
    "title_img": "Copiar etiqueta de imagen",
    "title_css": "Copiar url CSS",
    "emulator_reload": "Recargar previsualización",
    "emulator_home": "Volver a la página inicial",
    "emulator_desktop": "Escritorio",
    "emulator_tablet": "Tablet",
    "emulator_mobile": "Móvil",
    "emulator_desktop_title": "Vista de escritorio",
    "emulator_tablet_title": "Vista de tablet",
    "emulator_mobile_title": "Vista móvil",
    "drag_title_import": "Suelta para importar archivos",
    "drag_desc_import": "Puedes soltar en cualquier zona de la aplicación",
    "drag_title_add": "Suelta aquí para añadir al proyecto",
    "drag_desc_add": "Los archivos se conservarán dentro del proyecto actual",
    "drag_title_project": "Suelta para importar proyecto",
    "drag_title_html": "Suelta para abrir HTML",
    "drag_desc_files": "El archivo se añadirá al proyecto automáticamente",
    "drag_desc_main": "La importación se abrirá como contenido principal",
    "export_title": "Exportar proyecto",
    "export_subtitle": "Elige el formato de salida para guardar tu código",
    "export_local_title": "Carpeta local",
    "export_local_desc": "Guarda los archivos directamente en una carpeta local (requiere soporte de navegador)",
    "export_local_unsupported": "No compatible",
    "export_zip_title": "Archivo ZIP",
    "export_zip_desc": "Empaqueta todos los archivos virtuales en un archivo comprimido .zip descargable",
    "export_unified_title": "Exportar como HTML único",
    "export_unified_desc": "Compila y une todos los archivos en un único HTML listo para producción",
    "toast_offline_mode": "Modo sin conexión activado (editor básico)",
    "toast_popup_blocked": "El navegador bloqueó la ventana emergente",
    "toast_project_opened_virtual": "Proyecto abierto a página completa",
    "toast_full_page_opened": "Visualización a página completa abierta",
    "toast_page_open_error": "Error al abrir la página",
    "toast_sample_loaded": "Código de ejemplo cargado",
    "toast_editor_cleared": "Editor vaciado",
    "toast_format_not_supported": "Formato no soportado. Selecciona un archivo .html o .zip",
    "toast_files_added": "{count} archivo(s) añadidos",
    "toast_file_exported_as": "Archivo exportado como {name}",
    "toast_export_error": "Error al exportar el archivo",
    "toast_jszip_not_loaded": "No se pudo cargar el módulo ZIP. Recarga la página e inténtalo de nuevo.",
    "toast_project_exported_zip": "Proyecto exportado como ZIP: {name}",
    "toast_zip_generate_error": "Error al generar el archivo ZIP",
    "toast_local_export_unsupported": "Tu navegador no soporta la exportación a carpeta local.",
    "toast_local_export_success": "Proyecto exportado con éxito a la carpeta local",
    "toast_export_cancelled": "Exportación cancelada",
    "toast_folder_export_error": "Error al exportar a carpeta: {message}",
    "toast_html_imported": "Archivo HTML importado: {name}",
    "toast_html_read_error": "Error al leer el archivo HTML",
    "toast_zip_no_valid_files": "No se encontraron archivos válidos dentro del ZIP",
    "toast_zip_import_error": "Error al importar el archivo ZIP",
    "toast_no_valid_import": "No se encontraron archivos válidos para importar",
    "toast_file_added_to_project": "archivo añadido al proyecto",
    "toast_files_added_to_project": "archivos añadidos al proyecto",
    "toast_folder_imported": "Carpeta importada con éxito: {count} archivos/carpetas cargados",
    "toast_folder_import_error": "Error al importar la carpeta soltada",
    "toast_unified_html_exported": "HTML unificado exportado como {name}",
    "toast_unified_export_error": "Error al exportar HTML unificado",
    "toast_clipboard_error": "No se pudo copiar al portapapeles",
    "toast_path_copied": "Ruta copiada",
    "toast_img_tag_copied": "Etiqueta img copiada",
    "toast_css_url_copied": "URL CSS copiada",
    "toast_move_outside_root_error": "No se pueden mover elementos fuera de la carpeta madre",
    "toast_file_exists_in_folder": "Ya existe un archivo con ese nombre en esa carpeta",
    "toast_move_inside_self_error": "No se puede mover una carpeta dentro de sí misma",
    "toast_folder_exists_in_location": "Ya existe una carpeta con ese nombre en esa ubicación",
    "toast_files_updated_paths": "{count} archivo(s) actualizados con rutas nuevas",
    "toast_files_added_to_root": "{count} archivo(s) añadidos a la raíz",
    "toast_files_added_to_folder": "{count} archivo(s) añadidos a {name}",
    "toast_folder_name_invalid": "El nombre de la carpeta no puede contener \ / : * ? \" < > |",
    "toast_folder_renamed": "Carpeta renombrada a {name}",
    "toast_references_updated": "{count} referencia(s) actualizadas",
    "toast_cannot_delete_folder_preview": "No se puede eliminar la carpeta porque contiene el HTML abierto en la vista previa",
    "toast_folder_deleted": "Carpeta \"{name}\" eliminada",
    "toast_cannot_delete_file_preview": "No se puede eliminar el HTML abierto en la vista previa",
    "toast_file_deleted": "Archivo eliminado: {name}",
    "toast_file_name_invalid": "El nombre del archivo no puede contener \ / : * ? \" < > |",
    "toast_file_renamed": "Archivo renombrado a {name}",
    "default_folder_name": "proyecto",
    "default_file_name": "archivo",
    "imported_project_name": "proyecto-importado",
    "sidebar_about": "Ayuda",
    "about_title": "Ayuda",
    "explorer_title": "Explorador",
    "close_dialog": "Cerrar",
    "resize_panels": "Cambiar el tamaño de los paneles",
    "toast_undo": "Deshacer",
    "preview_ready": "Listo",
    "preview_empty_title": "La vista previa aparecerá aquí",
    "preview_empty_hint": "Escribe HTML en el editor, carga el ejemplo o arrastra un archivo .html o .zip.",
    "zoom_in": "Acercar",
    "zoom_out": "Alejar",
    "zoom_reset": "Restablecer zoom",
    "console_title": "Diagnóstico",
    "console_open": "Abrir consola de diagnóstico",
    "console_close": "Cerrar consola",
    "console_clear": "Limpiar",
    "console_resize": "Cambiar la altura de la consola",
    "console_filters": "Filtrar diagnósticos",
    "console_filter_all": "Todos",
    "console_filter_resource": "Recursos",
    "console_filter_route": "Rutas",
    "console_filter_cors": "CORS/red",
    "console_none": "Sin problemas",
    "console_count_one": "1 problema",
    "console_count_other": "{count} problemas",
    "console_button_title": "Consola de diagnóstico: {summary}",
    "console_empty": "No se han detectado problemas.",
    "console_empty_filtered": "No hay problemas de este tipo.",
    "diag_error": "JavaScript",
    "diag_warning": "Aviso",
    "diag_resource": "Recurso",
    "diag_route": "Ruta",
    "diag_cors": "CORS/red",
    "diag_generic": "Diagnóstico",
    "diag_hint_cors": "El servidor remoto puede estar bloqueando la petición. Revisa Access-Control-Allow-Origin y la URL.",
    "diag_hint_route": "Comprueba que la ruta exista y que respete mayúsculas, carpetas y extensión.",
    "diag_hint_resource": "Comprueba la ruta del archivo y que el recurso esté incluido en el proyecto.",
    "diag_resource_failed": "No se pudo cargar el recurso",
    "diag_js_error": "Error de JavaScript",
    "diag_unhandled_rejection": "Promesa rechazada sin gestionar",
    "diag_service_worker_disabled": "La vista previa no ejecuta service workers del proyecto.",
    "preview_viewing": "Viendo",
    "full_page_loading": "Preparando la página…",
    "full_page_expired": "Esta vista ya no está disponible. Ábrela de nuevo desde el editor.",
    "sidebar_share": "Compartir",
    "toast_share_copied": "Enlace copiado",
    "toast_share_too_large": "El proyecto es demasiado grande para una URL. Usa Exportar ZIP.",
    "toast_share_binary_too_large": "Contiene imágenes o binarios pesados que no caben en una URL. Usa Exportar ZIP.",
    "toast_share_empty": "Añade contenido antes de compartir el proyecto.",
    "toast_share_invalid": "No se pudo abrir el proyecto compartido desde la URL.",
    "toast_share_unsupported": "Tu navegador no admite enlaces comprimidos. Usa Exportar ZIP.",
    "language_select_label": "Idioma",
    "import_title": "Importar proyecto",
    "import_subtitle": "Abre archivos locales o carga un repositorio público de GitHub",
    "import_tab_local": "Archivo local",
    "import_tab_github": "Desde GitHub",
    "import_local_title": "Archivo HTML o ZIP",
    "import_local_desc": "Selecciona un archivo .html o un paquete .zip desde tu equipo",
    "import_github_title": "Repositorio público de GitHub",
    "import_github_desc": "Pega una URL de GitHub o usuario/repo (ej. owner/repo o .../tree/rama/carpeta)",
    "import_github_placeholder": "https://github.com/usuario/repo",
    "import_github_btn": "Cargar repositorio",
    "import_github_loading": "Cargando...",
    "toast_github_invalid": "URL o repositorio de GitHub no válido. Usa usuario/repo o una URL de github.com.",
    "toast_github_rate_limit": "Se alcanzó el límite de la API de GitHub. Espera unos minutos o importa un ZIP.",
    "toast_github_not_found": "No se encontró el repositorio de GitHub o no es público.",
    "toast_github_empty": "No se encontraron archivos web compatibles en este repositorio de GitHub.",
    "toast_github_error": "No se pudo cargar el repositorio de GitHub.",
    "toast_github_loaded": "Repositorio de GitHub cargado: {count} archivo(s)",
    "toast_github_loaded_limited": "Repositorio de GitHub cargado: {count} archivo(s) (límite seguro alcanzado)",
    "default_css_comment": "/* Hoja de estilo del proyecto */",
    "default_js_comment": "// Código JavaScript del proyecto\nconsole.log(\"¡Proyecto cargado!\");",
    "preview_preparing": "Preparando",
    "preview_rendering": "Renderizando",
    "preview_not_found": "No encontrado",
    "preview_error": "Error de vista previa",
    "preview_isolation_fallback": "El navegador no permite separar la vista previa. Se usa el modo compatible: abre solo proyectos de confianza.",
    "preview_missing_returned": "La página {path} ya no existe. Se volvió a la entrada.",
    "drag_processing_title": "Procesando archivos...",
    "drag_processing_desc": "Por favor, espera un momento mientras procesamos los archivos...",
    "drag_importing_title": "Importando archivos...",
    "drag_adding_title": "Añadiendo archivos...",
    "unified_export_suffix": "_unificado.html",
    "toast_recovery_restored": "Se recuperó la última edición local.",
    "empty_project_preview": "No hay archivos en el proyecto"
  },
  en: {
    seo: {
      title: 'HTML Viewer Online – Live Preview & Multi-File HTML, CSS, JS Editor | InstantViewer',
      description: 'Free online HTML viewer and multi-file code editor with live preview. Open local HTML files, folders or ZIP projects with CSS, JS and images right in your browser.',
      locale: 'en_US',
      features: [
        'Live preview',
        'Multi-file HTML, CSS and JavaScript projects',
        'ZIP project import and export',
        'Responsive desktop, tablet and mobile previews',
        'Private, local processing in the browser'
      ]
    },
    "sidebar_preview": "Full Page",
    "sidebar_focus": "Focus Mode",
    "sidebar_import": "Import Project",
    "sidebar_export": "Export HTML",
    "sidebar_examples": "Examples",
    "sidebar_sample": "Basic example",
    "sidebar_clear": "Clear All",
    "sidebar_mode_dark": "Dark Mode",
    "sidebar_mode_light": "Light Mode",
    "cat_view": "View",
    "cat_file": "File",
    "cat_file_unified": "Document",
    "cat_file_split": "Project",
    "sidebar_import_unified": "Import HTML",
    "sidebar_import_split": "Import Project",
    "sidebar_export_unified": "Download HTML",
    "sidebar_export_split": "Export Project",
    "cat_actions": "Actions",
    "mobile_code": "Code",
    "mobile_view": "Preview",
    "mobile_open_menu": "Open menu",
    "mobile_close_menu": "Close menu",
    "toggle_explorer_title": "Toggle file explorer",
    "no_file_selected": "No file selected",
    "tooltip_undo": "Undo (Ctrl+Z)",
    "tooltip_redo": "Redo (Ctrl+Y)",
    "label_undo": "Undo",
    "label_redo": "Redo",
    "mode_unified": "Simple",
    "mode_split": "Files",
    "mode_unified_title": "Single file",
    "mode_split_title": "Separate files",
    "choose_file": "Choose file",
    "upload_files": "Upload files",
    "new_file": "New file",
    "new_folder": "New folder",
    "rename": "Rename",
    "delete": "Delete",
    "rename_folder": "Rename folder",
    "rename_file": "Rename file",
    "delete_folder": "Delete folder",
    "delete_file": "Delete file",
    "open_preview": "Open in preview",
    "reload_preview": "Reload this HTML in preview",
    "choose_file_selector_title": "Open the file chooser to select one",
    "change_file_aria": "Change file. Current: {name}",
    "placeholder_html": "Write your HTML here",
    "placeholder_css": "Write your CSS here",
    "placeholder_js": "Write your JavaScript here",
    "placeholder_json": "Write your JSON here",
    "placeholder_md": "Write your Markdown here",
    "placeholder_code": "Write your code here",
    "placeholder_open_file": "Open a file to start editing",
    "btn_path": "Path",
    "btn_img": "img",
    "btn_css": "CSS",
    "title_path": "Copy path",
    "title_img": "Copy image tag",
    "title_css": "Copy CSS URL",
    "emulator_reload": "Reload preview",
    "emulator_home": "Return to the home page",
    "emulator_desktop": "Desktop",
    "emulator_tablet": "Tablet",
    "emulator_mobile": "Mobile",
    "emulator_desktop_title": "Desktop view",
    "emulator_tablet_title": "Tablet view",
    "emulator_mobile_title": "Mobile view",
    "drag_title_import": "Drop to import files",
    "drag_desc_import": "You can drop anywhere on the application",
    "drag_title_add": "Drop here to add to the project",
    "drag_desc_add": "Files will be kept inside the current project",
    "drag_title_project": "Drop to import project",
    "drag_title_html": "Drop to open HTML",
    "drag_desc_files": "The file will be added to the project automatically",
    "drag_desc_main": "The import will be opened as main content",
    "export_title": "Export Project",
    "export_subtitle": "Choose the output format to save your code",
    "export_local_title": "Local Folder",
    "export_local_desc": "Save files directly to a local folder (requires browser support)",
    "export_local_unsupported": "Unsupported",
    "export_zip_title": "ZIP File",
    "export_zip_desc": "Package all virtual files into a downloadable compressed .zip file",
    "export_unified_title": "Export as single HTML",
    "export_unified_desc": "Compile and merge all files into a single HTML ready for production",
    "toast_offline_mode": "Offline mode activated (basic editor)",
    "toast_popup_blocked": "The browser blocked the pop-up window",
    "toast_project_opened_virtual": "Project opened in full page",
    "toast_full_page_opened": "Full page preview opened",
    "toast_page_open_error": "Error opening page",
    "toast_sample_loaded": "Sample code loaded",
    "toast_editor_cleared": "Editor cleared",
    "toast_format_not_supported": "Format not supported. Select a .html or .zip file",
    "toast_files_added": "{count} file(s) added",
    "toast_file_exported_as": "File exported as {name}",
    "toast_export_error": "Error exporting file",
    "toast_jszip_not_loaded": "The ZIP module could not be loaded. Reload the page and try again.",
    "toast_project_exported_zip": "Project exported as ZIP: {name}",
    "toast_zip_generate_error": "Error generating ZIP file",
    "toast_local_export_unsupported": "Your browser does not support local folder export.",
    "toast_local_export_success": "Project successfully exported to local folder",
    "toast_export_cancelled": "Export cancelled",
    "toast_folder_export_error": "Error exporting to folder: {message}",
    "toast_html_imported": "HTML file imported: {name}",
    "toast_html_read_error": "Error reading HTML file",
    "toast_zip_no_valid_files": "No valid files found inside the ZIP",
    "toast_zip_import_error": "Error importing ZIP file",
    "toast_no_valid_import": "No valid files found to import",
    "toast_file_added_to_project": "file added to project",
    "toast_files_added_to_project": "files added to project",
    "toast_folder_imported": "Folder successfully imported: {count} files/folders loaded",
    "toast_folder_import_error": "Error importing dropped folder",
    "toast_unified_html_exported": "Unified HTML exported as {name}",
    "toast_unified_export_error": "Error exporting unified HTML",
    "toast_clipboard_error": "Could not copy to clipboard",
    "toast_path_copied": "Path copied",
    "toast_img_tag_copied": "img tag copied",
    "toast_css_url_copied": "CSS URL copied",
    "toast_move_outside_root_error": "Cannot move elements outside the root folder",
    "toast_file_exists_in_folder": "A file with that name already exists in that folder",
    "toast_move_inside_self_error": "Cannot move a folder inside itself",
    "toast_folder_exists_in_location": "A folder with that name already exists in that location",
    "toast_files_updated_paths": "{count} file(s) updated with new paths",
    "toast_files_added_to_root": "{count} file(s) added to root",
    "toast_files_added_to_folder": "{count} file(s) added to {name}",
    "toast_folder_name_invalid": "Folder name cannot contain \ / : * ? \" < > |",
    "toast_folder_renamed": "Folder renamed to {name}",
    "toast_references_updated": "{count} reference(s) updated",
    "toast_cannot_delete_folder_preview": "Cannot delete the folder because it contains the HTML open in the preview",
    "toast_folder_deleted": "Folder \"{name}\" deleted",
    "toast_cannot_delete_file_preview": "Cannot delete the HTML open in the preview",
    "toast_file_deleted": "File deleted: {name}",
    "toast_file_name_invalid": "File name cannot contain \ / : * ? \" < > |",
    "toast_file_renamed": "File renamed to {name}",
    "default_folder_name": "project",
    "default_file_name": "file",
    "imported_project_name": "imported-project",
    "sidebar_about": "Help",
    "about_title": "Help",
    "explorer_title": "Explorer",
    "close_dialog": "Close",
    "resize_panels": "Resize panels",
    "toast_undo": "Undo",
    "preview_ready": "Ready",
    "preview_empty_title": "Your preview will appear here",
    "preview_empty_hint": "Write HTML in the editor, load the example or drop an .html or .zip file.",
    "zoom_in": "Zoom in",
    "zoom_out": "Zoom out",
    "zoom_reset": "Reset zoom",
    "console_title": "Diagnostics",
    "console_open": "Open diagnostics console",
    "console_close": "Close console",
    "console_clear": "Clear",
    "console_resize": "Resize console",
    "console_filters": "Filter diagnostics",
    "console_filter_all": "All",
    "console_filter_resource": "Resources",
    "console_filter_route": "Routes",
    "console_filter_cors": "CORS/network",
    "console_none": "No issues",
    "console_count_one": "1 issue",
    "console_count_other": "{count} issues",
    "console_button_title": "Diagnostics console: {summary}",
    "console_empty": "No issues detected.",
    "console_empty_filtered": "No issues of this type.",
    "diag_error": "JavaScript",
    "diag_warning": "Warning",
    "diag_resource": "Resource",
    "diag_route": "Route",
    "diag_cors": "CORS/network",
    "diag_generic": "Diagnostic",
    "diag_hint_cors": "The remote server may be blocking the request. Check Access-Control-Allow-Origin and the URL.",
    "diag_hint_route": "Check that the route exists and matches letter case, folders and extension.",
    "diag_hint_resource": "Check the file path and that the resource is included in the project.",
    "diag_resource_failed": "The resource could not be loaded",
    "diag_js_error": "JavaScript error",
    "diag_unhandled_rejection": "Unhandled promise rejection",
    "diag_service_worker_disabled": "The preview does not run the project's service workers.",
    "preview_viewing": "Viewing",
    "full_page_loading": "Preparing the page…",
    "full_page_expired": "This view is no longer available. Open it again from the editor.",
    "sidebar_share": "Share",
    "toast_share_copied": "Share link copied",
    "toast_share_too_large": "Project exceeds the share link size limit. Use Export ZIP instead.",
    "toast_share_binary_too_large": "This project includes heavy binary files or images. Use Export ZIP instead.",
    "toast_share_empty": "Add some code before sharing your project.",
    "toast_share_invalid": "Could not load the shared project from the URL.",
    "toast_share_unsupported": "Your browser does not support compressed links. Use Export ZIP instead.",
    "language_select_label": "Language",
    "import_title": "Import Project",
    "import_subtitle": "Open local files or load a public GitHub repository",
    "import_tab_local": "Local file",
    "import_tab_github": "From GitHub",
    "import_local_title": "HTML or ZIP file",
    "import_local_desc": "Select a .html file or a .zip project archive from your device",
    "import_github_title": "Public GitHub repository",
    "import_github_desc": "Paste a GitHub URL or owner/repo (e.g. user/repo or .../tree/branch/dir)",
    "import_github_placeholder": "https://github.com/owner/repo",
    "import_github_btn": "Load repository",
    "import_github_loading": "Loading...",
    "toast_github_invalid": "Invalid GitHub repository or URL. Use owner/repo or a github.com URL.",
    "toast_github_rate_limit": "GitHub API rate limit reached. Wait a few minutes or import a ZIP.",
    "toast_github_not_found": "GitHub repository not found or not public.",
    "toast_github_empty": "No compatible web files found in this GitHub repository.",
    "toast_github_error": "Could not load the GitHub repository.",
    "toast_github_loaded": "GitHub repository loaded: {count} file(s)",
    "toast_github_loaded_limited": "GitHub repository loaded: {count} file(s) (safe limit reached)",
    "default_css_comment": "/* Project stylesheet */",
    "default_js_comment": "// Project JavaScript code\nconsole.log(\"Project loaded!\");",
    "preview_preparing": "Preparing",
    "preview_rendering": "Rendering",
    "preview_not_found": "Not found",
    "preview_error": "Preview error",
    "preview_isolation_fallback": "The browser blocked preview isolation. Compatibility mode is active: open only trusted projects.",
    "preview_missing_returned": "{path} no longer exists. Returned to the entry page.",
    "drag_processing_title": "Processing files...",
    "drag_processing_desc": "Please wait a moment while we process the files...",
    "drag_importing_title": "Importing files...",
    "drag_adding_title": "Adding files...",
    "unified_export_suffix": "_unified.html",
    "toast_recovery_restored": "The latest local edit was recovered.",
    "empty_project_preview": "There are no files in the project"
  },
  pt: {
    seo: {
      title: 'Visualizador HTML Online Grátis e Editor ao Vivo (HTML, CSS, JS e ZIP) | InstantViewer',
      description: 'Visualizador e editor HTML online grátis com pré-visualização em tempo real. Abra arquivos HTML, pastas ou projetos ZIP com CSS, JS e imagens no navegador.',
      locale: 'pt_BR',
      features: [
        'Pré-visualização em tempo real',
        'Projetos multiarquivo com HTML, CSS e JavaScript',
        'Importação e exportação de projetos ZIP',
        'Visualização responsiva em desktop, tablet e celular',
        'Processamento local e privado no navegador'
      ]
    },
    "sidebar_preview": "Página inteira",
    "sidebar_focus": "Modo foco",
    "sidebar_import": "Importar projeto",
    "sidebar_export": "Exportar HTML",
    "sidebar_examples": "Exemplos",
    "sidebar_sample": "Exemplo básico",
    "sidebar_clear": "Limpar tudo",
    "sidebar_mode_dark": "Modo escuro",
    "sidebar_mode_light": "Modo claro",
    "cat_view": "Visualização",
    "cat_file": "Arquivo",
    "cat_file_unified": "Documento",
    "cat_file_split": "Projeto",
    "sidebar_import_unified": "Importar HTML",
    "sidebar_import_split": "Importar projeto",
    "sidebar_export_unified": "Baixar HTML",
    "sidebar_export_split": "Exportar projeto",
    "cat_actions": "Ações",
    "mobile_code": "Código",
    "mobile_view": "Prévia",
    "mobile_open_menu": "Abrir menu",
    "mobile_close_menu": "Fechar menu",
    "toggle_explorer_title": "Mostrar/ocultar explorador de arquivos",
    "no_file_selected": "Nenhum arquivo selecionado",
    "tooltip_undo": "Desfazer (Ctrl+Z)",
    "tooltip_redo": "Refazer (Ctrl+Y)",
    "label_undo": "Desfazer",
    "label_redo": "Refazer",
    "mode_unified": "Simples",
    "mode_split": "Arquivos",
    "mode_unified_title": "Arquivo único",
    "mode_split_title": "Arquivos separados",
    "choose_file": "Escolher arquivo",
    "upload_files": "Enviar arquivos",
    "new_file": "Novo arquivo",
    "new_folder": "Nova pasta",
    "rename": "Renomear",
    "delete": "Excluir",
    "rename_folder": "Renomear pasta",
    "rename_file": "Renomear arquivo",
    "delete_folder": "Excluir pasta",
    "delete_file": "Excluir arquivo",
    "open_preview": "Abrir na pré-visualização",
    "reload_preview": "Recarregar este HTML na pré-visualização",
    "choose_file_selector_title": "Abrir seletor de arquivos para escolher um",
    "change_file_aria": "Alterar arquivo. Atual: {name}",
    "placeholder_html": "Escreva seu HTML aqui",
    "placeholder_css": "Escreva seu CSS aqui",
    "placeholder_js": "Escreva seu JavaScript aqui",
    "placeholder_json": "Escreva seu JSON aqui",
    "placeholder_md": "Escreva seu Markdown aqui",
    "placeholder_code": "Escreva seu código aqui",
    "placeholder_open_file": "Abra um arquivo para começar a editar",
    "btn_path": "Caminho",
    "btn_img": "img",
    "btn_css": "CSS",
    "title_path": "Copiar caminho",
    "title_img": "Copiar tag de imagem",
    "title_css": "Copiar URL CSS",
    "emulator_reload": "Recarregar pré-visualização",
    "emulator_home": "Voltar para a página inicial",
    "emulator_desktop": "Desktop",
    "emulator_tablet": "Tablet",
    "emulator_mobile": "Celular",
    "emulator_desktop_title": "Visão desktop",
    "emulator_tablet_title": "Visão tablet",
    "emulator_mobile_title": "Visão celular",
    "drag_title_import": "Solte para importar arquivos",
    "drag_desc_import": "Você pode soltar em qualquer área do aplicativo",
    "drag_title_add": "Solte aqui para adicionar ao projeto",
    "drag_desc_add": "Os arquivos serão mantidos dentro do projeto atual",
    "drag_title_project": "Solte para importar projeto",
    "drag_title_html": "Solte para abrir HTML",
    "drag_desc_files": "O arquivo será adicionado ao projeto automaticamente",
    "drag_desc_main": "A importação será aberta como conteúdo principal",
    "export_title": "Exportar projeto",
    "export_subtitle": "Escolha o formato de saída para salvar seu código",
    "export_local_title": "Pasta local",
    "export_local_desc": "Salva os arquivos diretamente em uma pasta local (requer suporte do navegador)",
    "export_local_unsupported": "Não compatível",
    "export_zip_title": "Arquivo ZIP",
    "export_zip_desc": "Empacota todos os arquivos virtuais em um arquivo .zip para download",
    "export_unified_title": "Exportar como HTML único",
    "export_unified_desc": "Compila e reúne todos os arquivos em um único HTML pronto para produção",
    "toast_offline_mode": "Modo offline ativado (editor básico)",
    "toast_popup_blocked": "O navegador bloqueou a janela pop-up",
    "toast_project_opened_virtual": "Projeto aberto em página inteira",
    "toast_full_page_opened": "Visualização em página inteira aberta",
    "toast_page_open_error": "Erro ao abrir a página",
    "toast_sample_loaded": "Código de exemplo carregado",
    "toast_editor_cleared": "Editor limpo",
    "toast_format_not_supported": "Formato não suportado. Selecione um arquivo .html ou .zip",
    "toast_files_added": "{count} arquivo(s) adicionado(s)",
    "toast_file_exported_as": "Arquivo exportado como {name}",
    "toast_export_error": "Erro ao exportar o arquivo",
    "toast_jszip_not_loaded": "Não foi possível carregar o módulo ZIP. Recarregue a página e tente novamente.",
    "toast_project_exported_zip": "Projeto exportado como ZIP: {name}",
    "toast_zip_generate_error": "Erro ao gerar o arquivo ZIP",
    "toast_local_export_unsupported": "Seu navegador não suporta exportação para pasta local.",
    "toast_local_export_success": "Projeto exportado com sucesso para a pasta local",
    "toast_export_cancelled": "Exportação cancelada",
    "toast_folder_export_error": "Erro ao exportar para pasta: {message}",
    "toast_html_imported": "Arquivo HTML importado: {name}",
    "toast_html_read_error": "Erro ao ler o arquivo HTML",
    "toast_zip_no_valid_files": "Nenhum arquivo válido encontrado dentro do ZIP",
    "toast_zip_import_error": "Erro ao importar o arquivo ZIP",
    "toast_no_valid_import": "Nenhum arquivo válido encontrado para importar",
    "toast_file_added_to_project": "arquivo adicionado ao projeto",
    "toast_files_added_to_project": "arquivos adicionados ao projeto",
    "toast_folder_imported": "Pasta importada com sucesso: {count} arquivo(s)/pasta(s)",
    "toast_folder_import_error": "Erro ao importar a pasta solta",
    "toast_unified_html_exported": "HTML unificado exportado como {name}",
    "toast_unified_export_error": "Erro ao exportar HTML unificado",
    "toast_clipboard_error": "Não foi possível copiar para a área de transferência",
    "toast_path_copied": "Caminho copiado",
    "toast_img_tag_copied": "Tag img copiada",
    "toast_css_url_copied": "URL CSS copiada",
    "toast_move_outside_root_error": "Não é possível mover itens para fora da pasta raiz",
    "toast_file_exists_in_folder": "Já existe um arquivo com esse nome nessa pasta",
    "toast_move_inside_self_error": "Não é possível mover uma pasta para dentro de si mesma",
    "toast_folder_exists_in_location": "Já existe uma pasta com esse nome nesse local",
    "toast_files_updated_paths": "{count} arquivo(s) atualizado(s) com novos caminhos",
    "toast_files_added_to_root": "{count} arquivo(s) adicionado(s) à raiz",
    "toast_files_added_to_folder": "{count} arquivo(s) adicionado(s) em {name}",
    "toast_folder_name_invalid": "O nome da pasta não pode conter \\ / : * ? \" < > |",
    "toast_folder_renamed": "Pasta renomeada para {name}",
    "toast_references_updated": "{count} referência(s) atualizada(s)",
    "toast_cannot_delete_folder_preview": "Não é possível excluir a pasta porque ela contém o HTML aberto na pré-visualização",
    "toast_folder_deleted": "Pasta \"{name}\" excluída",
    "toast_cannot_delete_file_preview": "Não é possível excluir o HTML aberto na pré-visualização",
    "toast_file_deleted": "Arquivo excluído: {name}",
    "toast_file_name_invalid": "O nome do arquivo não pode conter \\ / : * ? \" < > |",
    "toast_file_renamed": "Arquivo renomeado para {name}",
    "default_folder_name": "projeto",
    "default_file_name": "arquivo",
    "imported_project_name": "projeto-importado",
    "sidebar_about": "Ajuda",
    "about_title": "Ajuda",
    "explorer_title": "Explorador",
    "close_dialog": "Fechar",
    "resize_panels": "Redimensionar painéis",
    "toast_undo": "Desfazer",
    "preview_ready": "Pronto",
    "preview_empty_title": "A pré-visualização aparecerá aqui",
    "preview_empty_hint": "Escreva HTML no editor, carregue o exemplo ou arraste um arquivo .html ou .zip.",
    "zoom_in": "Ampliar",
    "zoom_out": "Reduzir",
    "zoom_reset": "Redefinir zoom",
    "console_title": "Diagnóstico",
    "console_open": "Abrir console de diagnóstico",
    "console_close": "Fechar console",
    "console_clear": "Limpar",
    "console_resize": "Ajustar altura do console",
    "console_filters": "Filtrar diagnósticos",
    "console_filter_all": "Todos",
    "console_filter_resource": "Recursos",
    "console_filter_route": "Rotas",
    "console_filter_cors": "CORS/rede",
    "console_none": "Sem problemas",
    "console_count_one": "1 problema",
    "console_count_other": "{count} problemas",
    "console_button_title": "Console de diagnóstico: {summary}",
    "console_empty": "Nenhum problema detectado.",
    "console_empty_filtered": "Não há problemas deste tipo.",
    "diag_error": "JavaScript",
    "diag_warning": "Aviso",
    "diag_resource": "Recurso",
    "diag_route": "Rota",
    "diag_cors": "CORS/rede",
    "diag_generic": "Diagnóstico",
    "diag_hint_cors": "O servidor remoto pode estar bloqueando a solicitação. Verifique Access-Control-Allow-Origin e a URL.",
    "diag_hint_route": "Verifique se o caminho existe e respeita maiúsculas, pastas e extensão.",
    "diag_hint_resource": "Verifique o caminho do arquivo e se o recurso está incluído no projeto.",
    "diag_resource_failed": "Não foi possível carregar o recurso",
    "diag_js_error": "Erro de JavaScript",
    "diag_unhandled_rejection": "Promessa rejeitada sem tratamento",
    "diag_service_worker_disabled": "A pré-visualização não executa service workers do projeto.",
    "preview_viewing": "Visualizando",
    "full_page_loading": "Preparando a página…",
    "full_page_expired": "Esta visualização não está mais disponível. Abra novamente pelo editor.",
    "sidebar_share": "Compartilhar",
    "toast_share_copied": "Link copiado",
    "toast_share_too_large": "O projeto excede o limite de tamanho do link. Use Exportar ZIP.",
    "toast_share_binary_too_large": "Contém imagens ou binários pesados que não cabem em uma URL. Use Exportar ZIP.",
    "toast_share_empty": "Adicione código antes de compartilhar o projeto.",
    "toast_share_invalid": "Não foi possível abrir o projeto compartilhado pela URL.",
    "toast_share_unsupported": "Seu navegador não suporta links compactados. Use Exportar ZIP.",
    "language_select_label": "Idioma",
    "import_title": "Importar projeto",
    "import_subtitle": "Abra arquivos locais ou carregue um repositório público do GitHub",
    "import_tab_local": "Arquivo local",
    "import_tab_github": "Do GitHub",
    "import_local_title": "Arquivo HTML ou ZIP",
    "import_local_desc": "Selecione um arquivo .html ou um pacote .zip do seu dispositivo",
    "import_github_title": "Repositório público do GitHub",
    "import_github_desc": "Cole uma URL do GitHub ou owner/repo (ex. usuario/repo ou .../tree/branch/pasta)",
    "import_github_placeholder": "https://github.com/usuario/repo",
    "import_github_btn": "Carregar repositório",
    "import_github_loading": "Carregando...",
    "toast_github_invalid": "URL ou repositório do GitHub inválido. Use usuario/repo ou uma URL do github.com.",
    "toast_github_rate_limit": "Limite da API do GitHub atingido. Aguarde alguns minutos ou importe um ZIP.",
    "toast_github_not_found": "Repositório do GitHub não encontrado ou não é público.",
    "toast_github_empty": "Nenhum arquivo web compatível encontrado neste repositório do GitHub.",
    "toast_github_error": "Não foi possível carregar o repositório do GitHub.",
    "toast_github_loaded": "Repositório do GitHub carregado: {count} arquivo(s)",
    "toast_github_loaded_limited": "Repositório do GitHub carregado: {count} arquivo(s) (limite seguro atingido)",
    "default_css_comment": "/* Folha de estilos do projeto */",
    "default_js_comment": "// Código JavaScript do projeto\nconsole.log(\"Projeto carregado!\");",
    "preview_preparing": "Preparando",
    "preview_rendering": "Renderizando",
    "preview_not_found": "Não encontrado",
    "preview_error": "Erro na pré-visualização",
    "preview_isolation_fallback": "O navegador bloqueou o isolamento da pré-visualização. Modo compatível ativo: abra apenas projetos confiáveis.",
    "preview_missing_returned": "A página {path} não existe mais. Retornou à entrada.",
    "drag_processing_title": "Processando arquivos...",
    "drag_processing_desc": "Aguarde um momento enquanto processamos os arquivos...",
    "drag_importing_title": "Importando arquivos...",
    "drag_adding_title": "Adicionando arquivos...",
    "unified_export_suffix": "_unificado.html",
    "toast_recovery_restored": "A última edição local foi recuperada.",
    "empty_project_preview": "Não há arquivos no projeto"
  },
  de: {
    seo: {
      title: 'HTML Viewer Online – Live-Vorschau & Multi-Datei Editor (HTML, CSS, JS, ZIP) | InstantViewer',
      description: 'Kostenloser HTML Viewer und Code-Editor online mit Live-Vorschau. Öffne lokale HTML-Dateien, Ordner oder ZIP-Projekte mit CSS, JS und Bildern direkt im Browser.',
      locale: 'de_DE',
      features: [
        'Live-Vorschau in Echtzeit',
        'Multi-Datei-Projekte mit HTML, CSS und JavaScript',
        'ZIP-Projekt-Import und -Export',
        'Responsive Desktop-, Tablet- und Mobilvorschau',
        'Lokale und private Verarbeitung im Browser'
      ]
    },
    "sidebar_preview": "Vollbild",
    "sidebar_focus": "Fokusmodus",
    "sidebar_import": "Projekt importieren",
    "sidebar_export": "HTML exportieren",
    "sidebar_examples": "Beispiele",
    "sidebar_sample": "Basisbeispiel",
    "sidebar_clear": "Alles leeren",
    "sidebar_mode_dark": "Dunkelmodus",
    "sidebar_mode_light": "Hellmodus",
    "cat_view": "Ansicht",
    "cat_file": "Datei",
    "cat_file_unified": "Dokument",
    "cat_file_split": "Projekt",
    "sidebar_import_unified": "HTML importieren",
    "sidebar_import_split": "Projekt importieren",
    "sidebar_export_unified": "HTML herunterladen",
    "sidebar_export_split": "Projekt exportieren",
    "cat_actions": "Aktionen",
    "mobile_code": "Code",
    "mobile_view": "Vorschau",
    "mobile_open_menu": "Menü öffnen",
    "mobile_close_menu": "Menü schließen",
    "toggle_explorer_title": "Datei-Explorer ein-/ausblenden",
    "no_file_selected": "Keine Datei ausgewählt",
    "tooltip_undo": "Rückgängig (Strg+Z)",
    "tooltip_redo": "Wiederholen (Strg+Y)",
    "label_undo": "Rückgängig",
    "label_redo": "Wiederholen",
    "mode_unified": "Einfach",
    "mode_split": "Dateien",
    "mode_unified_title": "Einzeldatei",
    "mode_split_title": "Getrennte Dateien",
    "choose_file": "Datei wählen",
    "upload_files": "Dateien hochladen",
    "new_file": "Neue Datei",
    "new_folder": "Neuer Ordner",
    "rename": "Umbenennen",
    "delete": "Löschen",
    "rename_folder": "Ordner umbenennen",
    "rename_file": "Datei umbenennen",
    "delete_folder": "Ordner löschen",
    "delete_file": "Datei löschen",
    "open_preview": "In Vorschau öffnen",
    "reload_preview": "Dieses HTML in der Vorschau neu laden",
    "choose_file_selector_title": "Dateiauswahl öffnen",
    "change_file_aria": "Datei wechseln. Aktuell: {name}",
    "placeholder_html": "HTML hier eingeben",
    "placeholder_css": "CSS hier eingeben",
    "placeholder_js": "JavaScript hier eingeben",
    "placeholder_json": "JSON hier eingeben",
    "placeholder_md": "Markdown hier eingeben",
    "placeholder_code": "Code hier eingeben",
    "placeholder_open_file": "Öffne eine Datei zum Bearbeiten",
    "btn_path": "Pfad",
    "btn_img": "img",
    "btn_css": "CSS",
    "title_path": "Pfad kopieren",
    "title_img": "Bild-Tag kopieren",
    "title_css": "CSS-URL kopieren",
    "emulator_reload": "Vorschau neu laden",
    "emulator_home": "Zur Startseite zurückkehren",
    "emulator_desktop": "Desktop",
    "emulator_tablet": "Tablet",
    "emulator_mobile": "Mobil",
    "emulator_desktop_title": "Desktop-Ansicht",
    "emulator_tablet_title": "Tablet-Ansicht",
    "emulator_mobile_title": "Mobil-Ansicht",
    "drag_title_import": "Loslassen zum Importieren",
    "drag_desc_import": "Du kannst Dateien überall im Editor ablegen",
    "drag_title_add": "Hier ablegen, um zum Projekt hinzuzufügen",
    "drag_desc_add": "Die Dateien bleiben im aktuellen Projekt erhalten",
    "drag_title_project": "Loslassen zum Projekt-Import",
    "drag_title_html": "Loslassen zum Öffnen von HTML",
    "drag_desc_files": "Die Datei wird automatisch zum Projekt hinzugefügt",
    "drag_desc_main": "Der Import wird als Hauptinhalt geöffnet",
    "export_title": "Projekt exportieren",
    "export_subtitle": "Wähle das Ausgabeformat zum Speichern deines Codes",
    "export_local_title": "Lokaler Ordner",
    "export_local_desc": "Speichert Dateien direkt in einem lokalen Ordner (Browser-Unterstützung erforderlich)",
    "export_local_unsupported": "Nicht unterstützt",
    "export_zip_title": "ZIP-Archiv",
    "export_zip_desc": "Packt alle virtuellen Dateien in eine herunterladbare .zip-Datei",
    "export_unified_title": "Als einzelnes HTML exportieren",
    "export_unified_desc": "Kompiliert alle Dateien in eine einzige produktionsbereite HTML-Datei",
    "toast_offline_mode": "Offline-Modus aktiviert (Basis-Editor)",
    "toast_popup_blocked": "Der Browser hat das Popup-Fenster blockiert",
    "toast_project_opened_virtual": "Projekt im Vollbild geöffnet",
    "toast_full_page_opened": "Vollbildvorschau geöffnet",
    "toast_page_open_error": "Fehler beim Öffnen der Seite",
    "toast_sample_loaded": "Beispielcode geladen",
    "toast_editor_cleared": "Editor geleert",
    "toast_format_not_supported": "Format nicht unterstützt. Wähle eine .html- oder .zip-Datei",
    "toast_files_added": "{count} Datei(en) hinzugefügt",
    "toast_file_exported_as": "Datei exportiert als {name}",
    "toast_export_error": "Fehler beim Exportieren der Datei",
    "toast_jszip_not_loaded": "Das ZIP-Modul konnte nicht geladen werden. Seite neu laden und erneut versuchen.",
    "toast_project_exported_zip": "Projekt als ZIP exportiert: {name}",
    "toast_zip_generate_error": "Fehler beim Erstellen der ZIP-Datei",
    "toast_local_export_unsupported": "Dein Browser unterstützt den Export in lokale Ordner nicht.",
    "toast_local_export_success": "Projekt erfolgreich in den lokalen Ordner exportiert",
    "toast_export_cancelled": "Export abgebrochen",
    "toast_folder_export_error": "Fehler beim Ordner-Export: {message}",
    "toast_html_imported": "HTML-Datei importiert: {name}",
    "toast_html_read_error": "Fehler beim Lesen der HTML-Datei",
    "toast_zip_no_valid_files": "Keine gültigen Dateien im ZIP gefunden",
    "toast_zip_import_error": "Fehler beim Importieren der ZIP-Datei",
    "toast_no_valid_import": "Keine gültigen Dateien zum Importieren gefunden",
    "toast_file_added_to_project": "Datei zum Projekt hinzugefügt",
    "toast_files_added_to_project": "Dateien zum Projekt hinzugefügt",
    "toast_folder_imported": "Ordner erfolgreich importiert: {count} Dateien/Ordner geladen",
    "toast_folder_import_error": "Fehler beim Importieren des Ordners",
    "toast_unified_html_exported": "Zusammengeführtes HTML exportiert als {name}",
    "toast_unified_export_error": "Fehler beim Exportieren des zusammengeführten HTML",
    "toast_clipboard_error": "Konnte nicht in die Zwischenablage kopiert werden",
    "toast_path_copied": "Pfad kopiert",
    "toast_img_tag_copied": "img-Tag kopiert",
    "toast_css_url_copied": "CSS-URL kopiert",
    "toast_move_outside_root_error": "Elemente können nicht außerhalb des Stammordners verschoben werden",
    "toast_file_exists_in_folder": "In diesem Ordner existiert bereits eine Datei mit diesem Namen",
    "toast_move_inside_self_error": "Ein Ordner kann nicht in sich selbst verschoben werden",
    "toast_folder_exists_in_location": "An diesem Ort existiert bereits ein Ordner mit diesem Namen",
    "toast_files_updated_paths": "{count} Datei(en) mit neuen Pfaden aktualisiert",
    "toast_files_added_to_root": "{count} Datei(en) zum Stammordner hinzugefügt",
    "toast_files_added_to_folder": "{count} Datei(en) zu {name} hinzugefügt",
    "toast_folder_name_invalid": "Ordnername darf keine Zeichen \\ / : * ? \" < > | enthalten",
    "toast_folder_renamed": "Ordner umbenannt in {name}",
    "toast_references_updated": "{count} Referenz(en) aktualisiert",
    "toast_cannot_delete_folder_preview": "Der Ordner enthält die geöffnete Vorschau-HTML und kann nicht gelöscht werden",
    "toast_folder_deleted": "Ordner \"{name}\" gelöscht",
    "toast_cannot_delete_file_preview": "Die in der Vorschau geöffnete HTML-Datei kann nicht gelöscht werden",
    "toast_file_deleted": "Datei gelöscht: {name}",
    "toast_file_name_invalid": "Dateiname darf keine Zeichen \\ / : * ? \" < > | enthalten",
    "toast_file_renamed": "Datei umbenannt in {name}",
    "default_folder_name": "projekt",
    "default_file_name": "datei",
    "imported_project_name": "importiertes-projekt",
    "sidebar_about": "Hilfe",
    "about_title": "Hilfe",
    "explorer_title": "Explorer",
    "close_dialog": "Schließen",
    "resize_panels": "Bereiche skalieren",
    "toast_undo": "Rückgängig",
    "preview_ready": "Bereit",
    "preview_empty_title": "Deine Vorschau erscheint hier",
    "preview_empty_hint": "Schreibe HTML in den Editor, lade das Beispiel oder ziehe eine .html- oder .zip-Datei hierher.",
    "zoom_in": "Vergrößern",
    "zoom_out": "Verkleinern",
    "zoom_reset": "Zoom zurücksetzen",
    "console_title": "Diagnose",
    "console_open": "Diagnosekonsole öffnen",
    "console_close": "Konsole schließen",
    "console_clear": "Leeren",
    "console_resize": "Konsolenhöhe anpassen",
    "console_filters": "Diagnosen filtern",
    "console_filter_all": "Alle",
    "console_filter_resource": "Ressourcen",
    "console_filter_route": "Routen",
    "console_filter_cors": "CORS/Netz",
    "console_none": "Keine Probleme",
    "console_count_one": "1 Problem",
    "console_count_other": "{count} Probleme",
    "console_button_title": "Diagnosekonsole: {summary}",
    "console_empty": "Keine Probleme erkannt.",
    "console_empty_filtered": "Keine Probleme dieses Typs.",
    "diag_error": "JavaScript",
    "diag_warning": "Warnung",
    "diag_resource": "Ressource",
    "diag_route": "Route",
    "diag_cors": "CORS/Netz",
    "diag_generic": "Diagnose",
    "diag_hint_cors": "Der Remote-Server blockiert möglicherweise die Anfrage. Prüfe Access-Control-Allow-Origin und die URL.",
    "diag_hint_route": "Prüfe, ob der Pfad existiert und Groß-/Kleinschreibung, Ordner sowie Dateiendung stimmen.",
    "diag_hint_resource": "Prüfe den Dateipfad und stelle sicher, dass die Ressource im Projekt enthalten ist.",
    "diag_resource_failed": "Ressource konnte nicht geladen werden",
    "diag_js_error": "JavaScript-Fehler",
    "diag_unhandled_rejection": "Unbehandelte Promise-Zurückweisung",
    "diag_service_worker_disabled": "Die Vorschau führt keine Service Worker des Projekts aus.",
    "preview_viewing": "Ansicht",
    "full_page_loading": "Seite wird vorbereitet…",
    "full_page_expired": "Diese Ansicht ist nicht mehr verfügbar. Öffne sie erneut im Editor.",
    "sidebar_share": "Teilen",
    "toast_share_copied": "Link kopiert",
    "toast_share_too_large": "Das Projekt überschreitet das Link-Limit. Nutze stattdessen ZIP-Export.",
    "toast_share_binary_too_large": "Enthält große Bilder oder Binärdateien. Nutze stattdessen ZIP-Export.",
    "toast_share_empty": "Füge zuerst Code hinzu, bevor du das Projekt teilst.",
    "toast_share_invalid": "Das geteilte Projekt konnte nicht aus der URL geladen werden.",
    "toast_share_unsupported": "Dein Browser unterstützt keine komprimierten Links. Nutze ZIP-Export.",
    "language_select_label": "Sprache",
    "import_title": "Projekt importieren",
    "import_subtitle": "Lokale Dateien öffnen oder ein öffentliches GitHub-Repository laden",
    "import_tab_local": "Lokale Datei",
    "import_tab_github": "Von GitHub",
    "import_local_title": "HTML- oder ZIP-Datei",
    "import_local_desc": "Wähle eine .html-Datei oder ein .zip-Projektarchiv von deinem Gerät",
    "import_github_title": "Öffentliches GitHub-Repository",
    "import_github_desc": "GitHub-URL oder owner/repo einfügen (z. B. user/repo oder .../tree/branch/ordner)",
    "import_github_placeholder": "https://github.com/owner/repo",
    "import_github_btn": "Repository laden",
    "import_github_loading": "Wird geladen...",
    "toast_github_invalid": "Ungültiges GitHub-Repository oder ungültige URL. Nutze owner/repo oder eine github.com-URL.",
    "toast_github_rate_limit": "GitHub-API-Limit erreicht. Bitte kurz warten oder eine ZIP-Datei importieren.",
    "toast_github_not_found": "GitHub-Repository nicht gefunden oder nicht öffentlich.",
    "toast_github_empty": "Keine kompatiblen Web-Dateien in diesem GitHub-Repository gefunden.",
    "toast_github_error": "Das GitHub-Repository konnte nicht geladen werden.",
    "toast_github_loaded": "GitHub-Repository geladen: {count} Datei(en)",
    "toast_github_loaded_limited": "GitHub-Repository geladen: {count} Datei(en) (Limit erreicht)",
    "default_css_comment": "/* Projekt-Stylesheet */",
    "default_js_comment": "// Projekt-JavaScript-Code\nconsole.log(\"Projekt geladen!\");",
    "preview_preparing": "Vorbereiten",
    "preview_rendering": "Wird gerendert",
    "preview_not_found": "Nicht gefunden",
    "preview_error": "Vorschaufehler",
    "preview_isolation_fallback": "Der Browser hat die Vorschau-Isolierung blockiert. Kompatibilitätsmodus aktiv: nur vertrauenswürdige Projekte öffnen.",
    "preview_missing_returned": "{path} existiert nicht mehr. Zur Startseite zurückgekehrt.",
    "drag_processing_title": "Dateien werden verarbeitet...",
    "drag_processing_desc": "Bitte einen Moment warten, während die Dateien verarbeitet werden...",
    "drag_importing_title": "Dateien werden importiert...",
    "drag_adding_title": "Dateien werden hinzugefügt...",
    "unified_export_suffix": "_gesamt.html",
    "toast_recovery_restored": "Die letzte lokale Bearbeitung wurde wiederhergestellt.",
    "empty_project_preview": "Keine Dateien im Projekt vorhanden"
  },
  fr: {
    seo: {
      title: 'Visionneuse HTML en ligne – Aperçu en direct & Éditeur HTML, CSS, JS | InstantViewer',
      description: 'Visionneuse et éditeur HTML en ligne gratuit avec aperçu en direct. Ouvrez des fichiers HTML, dossiers ou projets ZIP avec CSS, JS et images dans votre navigateur.',
      locale: 'fr_FR',
      features: [
        'Aperçu en direct en temps réel',
        'Projets multi-fichiers HTML, CSS et JavaScript',
        'Import et export de projets ZIP',
        'Aperçu responsive ordinateur, tablette et mobile',
        'Traitement local et privé dans le navigateur'
      ]
    },
    "sidebar_preview": "Pleine page",
    "sidebar_focus": "Mode focus",
    "sidebar_import": "Importer un projet",
    "sidebar_export": "Exporter HTML",
    "sidebar_examples": "Exemples",
    "sidebar_sample": "Exemple de base",
    "sidebar_clear": "Tout effacer",
    "sidebar_mode_dark": "Mode sombre",
    "sidebar_mode_light": "Mode clair",
    "cat_view": "Affichage",
    "cat_file": "Fichier",
    "cat_file_unified": "Document",
    "cat_file_split": "Projet",
    "sidebar_import_unified": "Importer HTML",
    "sidebar_import_split": "Importer projet",
    "sidebar_export_unified": "Télécharger HTML",
    "sidebar_export_split": "Exporter projet",
    "cat_actions": "Actions",
    "mobile_code": "Code",
    "mobile_view": "Aperçu",
    "mobile_open_menu": "Ouvrir le menu",
    "mobile_close_menu": "Fermer le menu",
    "toggle_explorer_title": "Afficher/masquer l'explorateur de fichiers",
    "no_file_selected": "Aucun fichier sélectionné",
    "tooltip_undo": "Annuler (Ctrl+Z)",
    "tooltip_redo": "Rétablir (Ctrl+Y)",
    "label_undo": "Annuler",
    "label_redo": "Rétablir",
    "mode_unified": "Simple",
    "mode_split": "Fichiers",
    "mode_unified_title": "Fichier unique",
    "mode_split_title": "Fichiers séparés",
    "choose_file": "Choisir un fichier",
    "upload_files": "Ajouter des fichiers",
    "new_file": "Nouveau fichier",
    "new_folder": "Nouveau dossier",
    "rename": "Renommer",
    "delete": "Supprimer",
    "rename_folder": "Renommer le dossier",
    "rename_file": "Renommer le fichier",
    "delete_folder": "Supprimer le dossier",
    "delete_file": "Supprimer le fichier",
    "open_preview": "Ouvrir dans l'aperçu",
    "reload_preview": "Recharger ce HTML dans l'aperçu",
    "choose_file_selector_title": "Ouvrir le sélecteur de fichiers",
    "change_file_aria": "Changer de fichier. Actuel : {name}",
    "placeholder_html": "Écrivez votre HTML ici",
    "placeholder_css": "Écrivez votre CSS ici",
    "placeholder_js": "Écrivez votre JavaScript ici",
    "placeholder_json": "Écrivez votre JSON ici",
    "placeholder_md": "Écrivez votre Markdown ici",
    "placeholder_code": "Écrivez votre code ici",
    "placeholder_open_file": "Ouvrez un fichier pour commencer à éditer",
    "btn_path": "Chemin",
    "btn_img": "img",
    "btn_css": "CSS",
    "title_path": "Copier le chemin",
    "title_img": "Copier la balise image",
    "title_css": "Copier l'URL CSS",
    "emulator_reload": "Recharger l'aperçu",
    "emulator_home": "Revenir à la page d'accueil",
    "emulator_desktop": "Bureau",
    "emulator_tablet": "Tablette",
    "emulator_mobile": "Mobile",
    "emulator_desktop_title": "Vue bureau",
    "emulator_tablet_title": "Vue tablette",
    "emulator_mobile_title": "Vue mobile",
    "drag_title_import": "Déposer pour importer",
    "drag_desc_import": "Vous pouvez déposer n'importe où dans l'application",
    "drag_title_add": "Déposer ici pour ajouter au projet",
    "drag_desc_add": "Les fichiers seront conservés dans le projet actuel",
    "drag_title_project": "Déposer pour importer le projet",
    "drag_title_html": "Déposer pour ouvrir le HTML",
    "drag_desc_files": "Le fichier sera ajouté automatiquement au projet",
    "drag_desc_main": "L'import sera ouvert comme contenu principal",
    "export_title": "Exporter le projet",
    "export_subtitle": "Choisissez le format de sortie pour enregistrer votre code",
    "export_local_title": "Dossier local",
    "export_local_desc": "Enregistre les fichiers dans un dossier local (selon le navigateur)",
    "export_local_unsupported": "Non pris en charge",
    "export_zip_title": "Archive ZIP",
    "export_zip_desc": "Empaquette tous les fichiers virtuels dans une archive .zip téléchargeable",
    "export_unified_title": "Exporter en HTML unique",
    "export_unified_desc": "Compile et fusionne tous les fichiers en un seul HTML prêt pour la production",
    "toast_offline_mode": "Mode hors ligne activé (éditeur basique)",
    "toast_popup_blocked": "Le navigateur a bloqué la fenêtre contextuelle",
    "toast_project_opened_virtual": "Projet ouvert en pleine page",
    "toast_full_page_opened": "Aperçu pleine page ouvert",
    "toast_page_open_error": "Erreur lors de l'ouverture de la page",
    "toast_sample_loaded": "Code d'exemple chargé",
    "toast_editor_cleared": "Éditeur vidé",
    "toast_format_not_supported": "Format non pris en charge. Sélectionnez un fichier .html ou .zip",
    "toast_files_added": "{count} fichier(s) ajouté(s)",
    "toast_file_exported_as": "Fichier exporté sous {name}",
    "toast_export_error": "Erreur lors de l'exportation du fichier",
    "toast_jszip_not_loaded": "Impossible de charger le module ZIP. Rechargez la page et réessayez.",
    "toast_project_exported_zip": "Projet exporté en ZIP : {name}",
    "toast_zip_generate_error": "Erreur lors de la création de l'archive ZIP",
    "toast_local_export_unsupported": "Votre navigateur ne prend pas en charge l'export vers un dossier local.",
    "toast_local_export_success": "Projet exporté avec succès dans le dossier local",
    "toast_export_cancelled": "Exportation annulée",
    "toast_folder_export_error": "Erreur d'exportation vers le dossier : {message}",
    "toast_html_imported": "Fichier HTML importé : {name}",
    "toast_html_read_error": "Erreur lors de la lecture du fichier HTML",
    "toast_zip_no_valid_files": "Aucun fichier valide trouvé dans le ZIP",
    "toast_zip_import_error": "Erreur lors de l'importation du fichier ZIP",
    "toast_no_valid_import": "Aucun fichier valide trouvé à importer",
    "toast_file_added_to_project": "fichier ajouté au projet",
    "toast_files_added_to_project": "fichiers ajoutés au projet",
    "toast_folder_imported": "Dossier importé avec succès : {count} fichiers/dossiers chargés",
    "toast_folder_import_error": "Erreur lors de l'importation du dossier déposé",
    "toast_unified_html_exported": "HTML unifié exporté sous {name}",
    "toast_unified_export_error": "Erreur lors de l'exportation du HTML unifié",
    "toast_clipboard_error": "Impossible de copier dans le presse-papiers",
    "toast_path_copied": "Chemin copié",
    "toast_img_tag_copied": "Balise img copiée",
    "toast_css_url_copied": "URL CSS copiée",
    "toast_move_outside_root_error": "Impossible de déplacer des éléments hors du dossier racine",
    "toast_file_exists_in_folder": "Un fichier portant ce nom existe déjà dans ce dossier",
    "toast_move_inside_self_error": "Impossible de déplacer un dossier dans lui-même",
    "toast_folder_exists_in_location": "Un dossier portant ce nom existe déjà à cet emplacement",
    "toast_files_updated_paths": "{count} fichier(s) mis à jour avec les nouveaux chemins",
    "toast_files_added_to_root": "{count} fichier(s) ajouté(s) à la racine",
    "toast_files_added_to_folder": "{count} fichier(s) ajouté(s) dans {name}",
    "toast_folder_name_invalid": "Le nom du dossier ne peut pas contenir \\ / : * ? \" < > |",
    "toast_folder_renamed": "Dossier renommé en {name}",
    "toast_references_updated": "{count} référence(s) mise(s) à jour",
    "toast_cannot_delete_folder_preview": "Impossible de supprimer le dossier car il contient le HTML ouvert dans l'aperçu",
    "toast_folder_deleted": "Dossier \"{name}\" supprimé",
    "toast_cannot_delete_file_preview": "Impossible de supprimer le HTML ouvert dans l'aperçu",
    "toast_file_deleted": "Fichier supprimé : {name}",
    "toast_file_name_invalid": "Le nom du fichier ne peut pas contenir \\ / : * ? \" < > |",
    "toast_file_renamed": "Fichier renommé en {name}",
    "default_folder_name": "projet",
    "default_file_name": "fichier",
    "imported_project_name": "projet-importe",
    "sidebar_about": "Aide",
    "about_title": "Aide",
    "explorer_title": "Explorateur",
    "close_dialog": "Fermer",
    "resize_panels": "Redimensionner les panneaux",
    "toast_undo": "Annuler",
    "preview_ready": "Prêt",
    "preview_empty_title": "Votre aperçu apparaîtra ici",
    "preview_empty_hint": "Écrivez du HTML dans l'éditeur, chargez l'exemple ou déposez un fichier .html ou .zip.",
    "zoom_in": "Zoomer",
    "zoom_out": "Dézoomer",
    "zoom_reset": "Réinitialiser le zoom",
    "console_title": "Diagnostic",
    "console_open": "Ouvrir la console de diagnostic",
    "console_close": "Fermer la console",
    "console_clear": "Effacer",
    "console_resize": "Redimensionner la console",
    "console_filters": "Filtrer les diagnostics",
    "console_filter_all": "Tous",
    "console_filter_resource": "Ressources",
    "console_filter_route": "Routes",
    "console_filter_cors": "CORS/réseau",
    "console_none": "Aucun problème",
    "console_count_one": "1 problème",
    "console_count_other": "{count} problèmes",
    "console_button_title": "Console de diagnostic : {summary}",
    "console_empty": "Aucun problème détecté.",
    "console_empty_filtered": "Aucun problème de ce type.",
    "diag_error": "JavaScript",
    "diag_warning": "Avertissement",
    "diag_resource": "Ressource",
    "diag_route": "Route",
    "diag_cors": "CORS/réseau",
    "diag_generic": "Diagnostic",
    "diag_hint_cors": "Le serveur distant bloque peut-être la requête. Vérifiez Access-Control-Allow-Origin et l'URL.",
    "diag_hint_route": "Vérifiez que le chemin existe et respecte la casse, les dossiers et l'extension.",
    "diag_hint_resource": "Vérifiez le chemin du fichier et sa présence dans le projet.",
    "diag_resource_failed": "Impossible de charger la ressource",
    "diag_js_error": "Erreur JavaScript",
    "diag_unhandled_rejection": "Promesse rejetée non gérée",
    "diag_service_worker_disabled": "L'aperçu n'exécute pas les service workers du projet.",
    "preview_viewing": "Affichage",
    "full_page_loading": "Préparation de la page…",
    "full_page_expired": "Cette vue n'est plus disponible. Ouvrez-la à nouveau depuis l'éditeur.",
    "sidebar_share": "Partager",
    "toast_share_copied": "Lien copié",
    "toast_share_too_large": "Le projet dépasse la taille maximale du lien. Utilisez Exporter ZIP.",
    "toast_share_binary_too_large": "Contient des images ou binaires volumineux. Utilisez Exporter ZIP.",
    "toast_share_empty": "Ajoutez du code avant de partager le projet.",
    "toast_share_invalid": "Impossible d'ouvrir le projet partagé depuis l'URL.",
    "toast_share_unsupported": "Votre navigateur ne prend pas en charge les liens compressés. Utilisez Exporter ZIP.",
    "language_select_label": "Langue",
    "import_title": "Importer un projet",
    "import_subtitle": "Ouvrez des fichiers locaux ou chargez un dépôt GitHub public",
    "import_tab_local": "Fichier local",
    "import_tab_github": "Depuis GitHub",
    "import_local_title": "Fichier HTML ou ZIP",
    "import_local_desc": "Sélectionnez un fichier .html ou une archive .zip depuis votre appareil",
    "import_github_title": "Dépôt GitHub public",
    "import_github_desc": "Collez une URL GitHub ou owner/repo (ex. user/repo ou .../tree/branche/dossier)",
    "import_github_placeholder": "https://github.com/utilisateur/repo",
    "import_github_btn": "Charger le dépôt",
    "import_github_loading": "Chargement...",
    "toast_github_invalid": "Dépôt ou URL GitHub invalide. Utilisez owner/repo ou une URL github.com.",
    "toast_github_rate_limit": "Limite de l'API GitHub atteinte. Patientez quelques minutes ou importez un ZIP.",
    "toast_github_not_found": "Dépôt GitHub introuvable ou non public.",
    "toast_github_empty": "Aucun fichier web compatible trouvé dans ce dépôt GitHub.",
    "toast_github_error": "Impossible de charger le dépôt GitHub.",
    "toast_github_loaded": "Dépôt GitHub chargé : {count} fichier(s)",
    "toast_github_loaded_limited": "Dépôt GitHub chargé : {count} fichier(s) (limite atteinte)",
    "default_css_comment": "/* Feuille de style du projet */",
    "default_js_comment": "// Code JavaScript du projet\nconsole.log(\"Projet chargé !\");",
    "preview_preparing": "Préparation",
    "preview_rendering": "Rendu en cours",
    "preview_not_found": "Introuvable",
    "preview_error": "Erreur d'aperçu",
    "preview_isolation_fallback": "Le navigateur a bloqué l'isolation de l'aperçu. Mode compatible actif : n'ouvrez que des projets de confiance.",
    "preview_missing_returned": "{path} n'existe plus. Retour à la page d'entrée.",
    "drag_processing_title": "Traitement des fichiers...",
    "drag_processing_desc": "Veuillez patienter un instant pendant le traitement des fichiers...",
    "drag_importing_title": "Importation des fichiers...",
    "drag_adding_title": "Ajout des fichiers...",
    "unified_export_suffix": "_unifie.html",
    "toast_recovery_restored": "La dernière édition locale a été récupérée.",
    "empty_project_preview": "Aucun fichier dans le projet"
  },
  it: {
    seo: {
      title: 'Visualizzatore HTML Online Gratis – Anteprima Live ed Editor HTML, CSS, JS | InstantViewer',
      description: 'Visualizzatore ed editor HTML online gratuito con anteprima in tempo reale. Apri file HTML, cartelle o progetti ZIP con CSS, JS e immagini nel browser.',
      locale: 'it_IT',
      features: [
        'Anteprima live in tempo reale',
        'Progetti multi-file con HTML, CSS e JavaScript',
        'Importazione ed esportazione di progetti ZIP',
        'Anteprima responsive desktop, tablet e mobile',
        'Elaborazione locale e privata nel browser'
      ]
    },
    "sidebar_preview": "Pagina intera",
    "sidebar_focus": "Modalità focus",
    "sidebar_import": "Importa progetto",
    "sidebar_export": "Esporta HTML",
    "sidebar_examples": "Esempi",
    "sidebar_sample": "Esempio base",
    "sidebar_clear": "Svuota tutto",
    "sidebar_mode_dark": "Modalità scura",
    "sidebar_mode_light": "Modalità chiara",
    "cat_view": "Vista",
    "cat_file": "File",
    "cat_file_unified": "Documento",
    "cat_file_split": "Progetto",
    "sidebar_import_unified": "Importa HTML",
    "sidebar_import_split": "Importa progetto",
    "sidebar_export_unified": "Scarica HTML",
    "sidebar_export_split": "Esporta progetto",
    "cat_actions": "Azioni",
    "mobile_code": "Codice",
    "mobile_view": "Anteprima",
    "mobile_open_menu": "Apri menu",
    "mobile_close_menu": "Chiudi menu",
    "toggle_explorer_title": "Mostra/nascondi esplora file",
    "no_file_selected": "Nessun file selezionato",
    "tooltip_undo": "Annulla (Ctrl+Z)",
    "tooltip_redo": "Ripeti (Ctrl+Y)",
    "label_undo": "Annulla",
    "label_redo": "Ripeti",
    "mode_unified": "Semplice",
    "mode_split": "File",
    "mode_unified_title": "File singolo",
    "mode_split_title": "File separati",
    "choose_file": "Scegli file",
    "upload_files": "Carica file",
    "new_file": "Nuovo file",
    "new_folder": "Nuova cartella",
    "rename": "Rinomina",
    "delete": "Elimina",
    "rename_folder": "Rinomina cartella",
    "rename_file": "Rinomina file",
    "delete_folder": "Elimina cartella",
    "delete_file": "Elimina file",
    "open_preview": "Apri in anteprima",
    "reload_preview": "Ricarica questo HTML nell'anteprima",
    "choose_file_selector_title": "Apri il selettore file per sceglierne uno",
    "change_file_aria": "Cambia file. Attuale: {name}",
    "placeholder_html": "Scrivi qui il tuo HTML",
    "placeholder_css": "Scrivi qui il tuo CSS",
    "placeholder_js": "Scrivi qui il tuo JavaScript",
    "placeholder_json": "Scrivi qui il tuo JSON",
    "placeholder_md": "Scrivi qui il tuo Markdown",
    "placeholder_code": "Scrivi qui il tuo codice",
    "placeholder_open_file": "Apri un file per iniziare a modificare",
    "btn_path": "Percorso",
    "btn_img": "img",
    "btn_css": "CSS",
    "title_path": "Copia percorso",
    "title_img": "Copia tag immagine",
    "title_css": "Copia URL CSS",
    "emulator_reload": "Ricarica anteprima",
    "emulator_home": "Torna alla pagina iniziale",
    "emulator_desktop": "Desktop",
    "emulator_tablet": "Tablet",
    "emulator_mobile": "Mobile",
    "emulator_desktop_title": "Vista desktop",
    "emulator_tablet_title": "Vista tablet",
    "emulator_mobile_title": "Vista mobile",
    "drag_title_import": "Rilascia per importare i file",
    "drag_desc_import": "Puoi rilasciare in qualsiasi area dell'app",
    "drag_title_add": "Rilascia qui per aggiungere al progetto",
    "drag_desc_add": "I file verranno mantenuti nel progetto corrente",
    "drag_title_project": "Rilascia per importare il progetto",
    "drag_title_html": "Rilascia per aprire HTML",
    "drag_desc_files": "Il file verrà aggiunto automaticamente al progetto",
    "drag_desc_main": "L'importazione verrà aperta come contenuto principale",
    "export_title": "Esporta progetto",
    "export_subtitle": "Scegli il formato di output per salvare il tuo codice",
    "export_local_title": "Cartella locale",
    "export_local_desc": "Salva i file direttamente in una cartella locale (richiede supporto browser)",
    "export_local_unsupported": "Non supportato",
    "export_zip_title": "Archivio ZIP",
    "export_zip_desc": "Impacchetta tutti i file virtuali in un archivio .zip scaricabile",
    "export_unified_title": "Esporta come HTML singolo",
    "export_unified_desc": "Compila e unisce tutti i file in un unico HTML pronto per la produzione",
    "toast_offline_mode": "Modalità offline attivata (editor base)",
    "toast_popup_blocked": "Il browser ha bloccato la finestra pop-up",
    "toast_project_opened_virtual": "Progetto aperto a pagina intera",
    "toast_full_page_opened": "Anteprima a pagina intera aperta",
    "toast_page_open_error": "Errore nell'apertura della pagina",
    "toast_sample_loaded": "Codice di esempio caricato",
    "toast_editor_cleared": "Editor svuotato",
    "toast_format_not_supported": "Formato non supportato. Seleziona un file .html o .zip",
    "toast_files_added": "{count} file aggiunto/i",
    "toast_file_exported_as": "File esportato come {name}",
    "toast_export_error": "Errore durante l'esportazione del file",
    "toast_jszip_not_loaded": "Impossibile caricare il modulo ZIP. Ricarica la pagina e riprova.",
    "toast_project_exported_zip": "Progetto esportato come ZIP: {name}",
    "toast_zip_generate_error": "Errore nella generazione del file ZIP",
    "toast_local_export_unsupported": "Il tuo browser non supporta l'esportazione in cartella locale.",
    "toast_local_export_success": "Progetto esportato con successo nella cartella locale",
    "toast_export_cancelled": "Esportazione annullata",
    "toast_folder_export_error": "Errore nell'esportazione in cartella: {message}",
    "toast_html_imported": "File HTML importato: {name}",
    "toast_html_read_error": "Errore nella lettura del file HTML",
    "toast_zip_no_valid_files": "Nessun file valido trovato nello ZIP",
    "toast_zip_import_error": "Errore durante l'importazione del file ZIP",
    "toast_no_valid_import": "Nessun file valido trovato da importare",
    "toast_file_added_to_project": "file aggiunto al progetto",
    "toast_files_added_to_project": "file aggiunti al progetto",
    "toast_folder_imported": "Cartella importata con successo: {count} file/cartelle caricati",
    "toast_folder_import_error": "Errore durante l'importazione della cartella",
    "toast_unified_html_exported": "HTML unificato esportato come {name}",
    "toast_unified_export_error": "Errore durante l'esportazione dell'HTML unificato",
    "toast_clipboard_error": "Impossibile copiare negli appunti",
    "toast_path_copied": "Percorso copiato",
    "toast_img_tag_copied": "Tag img copiato",
    "toast_css_url_copied": "URL CSS copiato",
    "toast_move_outside_root_error": "Impossibile spostare elementi fuori dalla cartella principale",
    "toast_file_exists_in_folder": "Esiste già un file con questo nome in quella cartella",
    "toast_move_inside_self_error": "Impossibile spostare una cartella dentro se stessa",
    "toast_folder_exists_in_location": "Esiste già una cartella con questo nome in questa posizione",
    "toast_files_updated_paths": "{count} file aggiornato/i con nuovi percorsi",
    "toast_files_added_to_root": "{count} file aggiunto/i nella root",
    "toast_files_added_to_folder": "{count} file aggiunto/i in {name}",
    "toast_folder_name_invalid": "Il nome della cartella non può contenere \\ / : * ? \" < > |",
    "toast_folder_renamed": "Cartella rinominata in {name}",
    "toast_references_updated": "{count} riferimento/i aggiornato/i",
    "toast_cannot_delete_folder_preview": "Impossibile eliminare la cartella perché contiene l'HTML aperto in anteprima",
    "toast_folder_deleted": "Cartella \"{name}\" eliminata",
    "toast_cannot_delete_file_preview": "Impossibile eliminare l'HTML aperto in anteprima",
    "toast_file_deleted": "File eliminato: {name}",
    "toast_file_name_invalid": "Il nome del file non può contenere \\ / : * ? \" < > |",
    "toast_file_renamed": "File rinominato in {name}",
    "default_folder_name": "progetto",
    "default_file_name": "file",
    "imported_project_name": "progetto-importato",
    "sidebar_about": "Aiuto",
    "about_title": "Aiuto",
    "explorer_title": "Esplora file",
    "close_dialog": "Chiudi",
    "resize_panels": "Ridimensiona pannelli",
    "toast_undo": "Annulla",
    "preview_ready": "Pronto",
    "preview_empty_title": "L'anteprima apparirà qui",
    "preview_empty_hint": "Scrivi HTML nell'editor, carica l'esempio o trascina un file .html o .zip.",
    "zoom_in": "Ingrandisci",
    "zoom_out": "Riduci",
    "zoom_reset": "Ripristina zoom",
    "console_title": "Diagnostica",
    "console_open": "Apri console di diagnostica",
    "console_close": "Chiudi console",
    "console_clear": "Pulisci",
    "console_resize": "Ridimensiona console",
    "console_filters": "Filtra diagnostica",
    "console_filter_all": "Tutti",
    "console_filter_resource": "Risorse",
    "console_filter_route": "Percorsi",
    "console_filter_cors": "CORS/rete",
    "console_none": "Nessun problema",
    "console_count_one": "1 problema",
    "console_count_other": "{count} problemi",
    "console_button_title": "Console di diagnostica: {summary}",
    "console_empty": "Nessun problema rilevato.",
    "console_empty_filtered": "Nessun problema di questo tipo.",
    "diag_error": "JavaScript",
    "diag_warning": "Avviso",
    "diag_resource": "Risorsa",
    "diag_route": "Percorso",
    "diag_cors": "CORS/rete",
    "diag_generic": "Diagnostica",
    "diag_hint_cors": "Il server remoto potrebbe bloccare la richiesta. Controlla Access-Control-Allow-Origin e l'URL.",
    "diag_hint_route": "Verifica che il percorso esista e rispetti maiuscole, cartelle ed estensione.",
    "diag_hint_resource": "Controlla il percorso del file e verifica che la risorsa sia inclusa nel progetto.",
    "diag_resource_failed": "Impossibile caricare la risorsa",
    "diag_js_error": "Errore JavaScript",
    "diag_unhandled_rejection": "Promise rifiutata non gestita",
    "diag_service_worker_disabled": "L'anteprima non esegue i service worker del progetto.",
    "preview_viewing": "Visualizzazione",
    "full_page_loading": "Preparazione della pagina…",
    "full_page_expired": "Questa vista non è più disponibile. Riaprila dall'editor.",
    "sidebar_share": "Condividi",
    "toast_share_copied": "Link copiato",
    "toast_share_too_large": "Il progetto supera il limite di dimensione del link. Usa Esporta ZIP.",
    "toast_share_binary_too_large": "Contiene immagini o file binari pesanti. Usa Esporta ZIP.",
    "toast_share_empty": "Aggiungi codice prima di condividere il progetto.",
    "toast_share_invalid": "Impossibile aprire il progetto condiviso dall'URL.",
    "toast_share_unsupported": "Il tuo browser non supporta i link compressi. Usa Esporta ZIP.",
    "language_select_label": "Lingua",
    "import_title": "Importa progetto",
    "import_subtitle": "Apri file locali o carica un repository GitHub pubblico",
    "import_tab_local": "File locale",
    "import_tab_github": "Da GitHub",
    "import_local_title": "File HTML o ZIP",
    "import_local_desc": "Seleziona un file .html o un archivio .zip dal tuo dispositivo",
    "import_github_title": "Repository GitHub pubblico",
    "import_github_desc": "Incolla un URL GitHub o owner/repo (es. utente/repo o .../tree/branch/cartella)",
    "import_github_placeholder": "https://github.com/utente/repo",
    "import_github_btn": "Carica repository",
    "import_github_loading": "Caricamento...",
    "toast_github_invalid": "Repository o URL GitHub non valido. Usa utente/repo o un URL github.com.",
    "toast_github_rate_limit": "Limite API di GitHub raggiunto. Attendi qualche minuto o importa uno ZIP.",
    "toast_github_not_found": "Repository GitHub non trovato o non pubblico.",
    "toast_github_empty": "Nessun file web compatibile trovato in questo repository GitHub.",
    "toast_github_error": "Impossibile caricare il repository GitHub.",
    "toast_github_loaded": "Repository GitHub caricato: {count} file",
    "toast_github_loaded_limited": "Repository GitHub caricato: {count} file (limite sicuro raggiunto)",
    "default_css_comment": "/* Foglio di stile del progetto */",
    "default_js_comment": "// Codice JavaScript del progetto\nconsole.log(\"Progetto caricato!\");",
    "preview_preparing": "Preparazione",
    "preview_rendering": "Rendering",
    "preview_not_found": "Non trovato",
    "preview_error": "Errore anteprima",
    "preview_isolation_fallback": "Il browser ha bloccato l'isolamento dell'anteprima. Modalità compatibile attiva: apri solo progetti affidabili.",
    "preview_missing_returned": "{path} non esiste più. Ritorno alla pagina iniziale.",
    "drag_processing_title": "Elaborazione dei file...",
    "drag_processing_desc": "Attendi un momento mentre elaboriamo i file...",
    "drag_importing_title": "Importazione dei file...",
    "drag_adding_title": "Aggiunta dei file...",
    "unified_export_suffix": "_unificato.html",
    "toast_recovery_restored": "L'ultima modifica locale è stata ripristinata.",
    "empty_project_preview": "Nessun file nel progetto"
  }
};

function t(key, replacements = {}) {
  const dict = TRANSLATIONS[currentLocale] || TRANSLATIONS['en'];
  let text = dict[key] || TRANSLATIONS['en'][key] || key;
  for (const [placeholder, value] of Object.entries(replacements)) {
    text = text.replace(new RegExp(`\\{${placeholder}\\}`, 'g'), value);
  }
  return text;
}

function applyLocale() {
  document.documentElement.setAttribute('lang', currentLocale);
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    el.setAttribute('title', t(key));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.setAttribute('placeholder', t(key));
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
    const key = el.getAttribute('data-i18n-aria-label');
    el.setAttribute('aria-label', t(key));
  });
  updateSidebarTexts();
}

function updateSidebarTexts() {
  const catFileEl = document.querySelector('[data-i18n="cat_file"]');
  const importTextEl = document.querySelector('[data-i18n="sidebar_import"]');
  const exportTextEl = document.querySelector('[data-i18n="sidebar_export"]');

  if (catFileEl) {
    catFileEl.textContent = t(editorMode === 'unified' ? 'cat_file_unified' : 'cat_file_split');
  }
  if (importTextEl) {
    importTextEl.textContent = t(editorMode === 'unified' ? 'sidebar_import_unified' : 'sidebar_import_split');
  }
  if (exportTextEl) {
    exportTextEl.textContent = t(editorMode === 'unified' ? 'sidebar_export_unified' : 'sidebar_export_split');
  }
}

const INITIAL_EDITOR_CODE = '';
const EDITOR_PLACEHOLDER_TEXT = t('placeholder_html');

const DEFAULT_SAMPLE_COPY = {
  en: {
    title: 'A note on silence',
    kicker: 'Notebook &mdash; first entry',
    heading: 'Silence also has a shape',
    p1: 'It is not the absence of sound, but the space that remains when something finished being said.\n      Between two sentences there is always a pause more honest than the words that surround it.',
    p2: 'Writing well is not about filling the page. It is knowing how much to leave out of it.'
  },
  es: {
    title: 'Una nota sobre el silencio',
    kicker: 'Cuaderno &mdash; primera entrada',
    heading: 'El silencio también tiene forma',
    p1: 'No es la ausencia de sonido, sino el espacio que queda cuando algo termina de decirse.\n      Entre dos frases hay siempre una pausa más honesta que las palabras que la rodean.',
    p2: 'Escribir bien no es llenar la página. Es saber cuánto dejar fuera de ella.'
  },
  pt: {
    title: 'Uma nota sobre o silêncio',
    kicker: 'Caderno &mdash; primeira entrada',
    heading: 'O silêncio também tem forma',
    p1: 'Não é a ausência de som, mas o espaço que resta quando algo termina de ser dito.\n      Entre duas frases há sempre uma pausa mais honesta do que as palavras ao redor.',
    p2: 'Escrever bem não é preencher a página. É saber quanto deixar fora dela.'
  },
  de: {
    title: 'Eine Notiz über die Stille',
    kicker: 'Notizbuch &mdash; erster Eintrag',
    heading: 'Auch die Stille hat eine Form',
    p1: 'Sie ist nicht die Abwesenheit von Klang, sondern der Raum, der bleibt, wenn etwas zu Ende gesagt ist.\n      Zwischen zwei Sätzen liegt immer eine Pause, die ehrlicher ist als die Worte ringsum.',
    p2: 'Gut zu schreiben bedeutet nicht, die Seite zu füllen. Es bedeutet zu wissen, wie viel man weglässt.'
  },
  fr: {
    title: 'Une note sur le silence',
    kicker: 'Carnet &mdash; première entrée',
    heading: 'Le silence a aussi une forme',
    p1: 'Ce n’est pas l’absence de son, mais l’espace qui demeure lorsque quelque chose vient d’être dit.\n      Entre deux phrases, il y a toujours une pause plus honnête que les mots qui l’entourent.',
    p2: 'Bien écrire ne consiste pas à remplir la page, mais à savoir tout ce qu’il faut en laisser hors cadre.'
  },
  it: {
    title: 'Una nota sul silenzio',
    kicker: 'Taccuino &mdash; prima voce',
    heading: 'Anche il silenzio ha una forma',
    p1: 'Non è l’assenza di suono, ma lo spazio che resta quando qualcosa ha finito di essere detto.\n      Tra due frasi c’è sempre una pausa più sincera delle parole che la circondano.',
    p2: 'Scrivere bene non significa riempire la pagina. Significa sapere quanto lasciare fuori.'
  }
};

function buildDefaultSampleCode(locale = currentLocale) {
  const lang = SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
  const copy = DEFAULT_SAMPLE_COPY[lang];
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<title>${copy.title}</title>
</head>
<body style="background:#f4f1ea; margin:0; padding:80px 24px; font-family:Georgia, 'Times New Roman', serif; color:#2b2722;">

  <article style="max-width:560px; margin:0 auto;">

    <p style="font-family:Helvetica, Arial, sans-serif; font-size:12px; letter-spacing:3px; text-transform:uppercase; color:#9a8f7d; margin:0 0 28px;">
      ${copy.kicker}
    </p>

    <h1 style="font-size:34px; line-height:1.25; margin:0 0 24px; font-weight:normal;">
      ${copy.heading}
    </h1>

    <p style="font-size:17px; line-height:1.8; margin:0 0 20px;">
      ${copy.p1}
    </p>

    <p style="font-size:17px; line-height:1.8; margin:0 0 20px;">
      ${copy.p2}
    </p>

    <hr style="border:none; border-top:1px solid #ddd6c7; margin:36px 0;">

    <p style="font-family:Helvetica, Arial, sans-serif; font-size:13px; letter-spacing:1px; color:#9a8f7d; margin:0;">
      &mdash; A.
    </p>

  </article>

</body>
</html>`;
}

const DEFAULT_SAMPLE_CODE = buildDefaultSampleCode(currentLocale);

const MULTI_FILE_PRESET_COPY = {
  en: {
    projectName: 'web-project',
    title: 'Multi-File HTML, CSS & JS Project',
    heading: 'Quick Sprint Checklist',
    lead: 'Edit <code>index.html</code>, <code>styles.css</code>, or <code>app.js</code> in the file explorer and watch the preview update live.',
    ariaList: 'Interactive checklist',
    placeholder: 'Add a task…',
    addBtn: 'Add',
    tasks: ['Check semantic HTML layout', 'Customize palette tokens in styles.css', 'Test interactive state in app.js'],
    countInitial: '2 remaining',
    clearDone: 'Clear completed',
    oneRemaining: '1 remaining',
    manyRemaining: ' remaining'
  },
  es: {
    projectName: 'proyecto-web',
    title: 'Proyecto HTML, CSS y JS',
    heading: 'Planificador rápido de tareas',
    lead: 'Edita <code>index.html</code>, <code>styles.css</code> o <code>app.js</code> en el explorador lateral y mira los cambios en vivo.',
    ariaList: 'Lista interactiva',
    placeholder: 'Añade una tarea…',
    addBtn: 'Añadir',
    tasks: ['Revisar estructura HTML semántica', 'Ajustar variables de color en styles.css', 'Probar interacciones en app.js'],
    countInitial: '2 pendientes',
    clearDone: 'Limpiar completadas',
    oneRemaining: '1 pendiente',
    manyRemaining: ' pendientes'
  },
  pt: {
    projectName: 'projeto-web',
    title: 'Projeto HTML, CSS e JS',
    heading: 'Lista rápida de tarefas',
    lead: 'Edite <code>index.html</code>, <code>styles.css</code> ou <code>app.js</code> no explorador lateral e veja a prévia em tempo real.',
    ariaList: 'Lista interativa',
    placeholder: 'Adicione uma tarefa…',
    addBtn: 'Adicionar',
    tasks: ['Revisar estrutura HTML semântica', 'Ajustar variáveis de cor em styles.css', 'Testar interações em app.js'],
    countInitial: '2 pendentes',
    clearDone: 'Limpar concluídas',
    oneRemaining: '1 pendente',
    manyRemaining: ' pendentes'
  },
  de: {
    projectName: 'web-projekt',
    title: 'Multi-Datei HTML-, CSS- & JS-Projekt',
    heading: 'Schnelle Sprint-Checkliste',
    lead: 'Bearbeite <code>index.html</code>, <code>styles.css</code> oder <code>app.js</code> im Datei-Explorer und sieh Änderungen sofort live.',
    ariaList: 'Interaktive Checkliste',
    placeholder: 'Aufgabe hinzufügen…',
    addBtn: 'Hinzufügen',
    tasks: ['Semantisches HTML-Layout prüfen', 'Farbvariablen in styles.css anpassen', 'Interaktionen in app.js testen'],
    countInitial: '2 offen',
    clearDone: 'Erledigte entfernen',
    oneRemaining: '1 offen',
    manyRemaining: ' offen'
  },
  fr: {
    projectName: 'projet-web',
    title: 'Projet HTML, CSS et JS',
    heading: 'Liste de tâches rapide',
    lead: 'Modifiez <code>index.html</code>, <code>styles.css</code> ou <code>app.js</code> dans l’explorateur et observez l’aperçu en direct.',
    ariaList: 'Liste interactive',
    placeholder: 'Ajouter une tâche…',
    addBtn: 'Ajouter',
    tasks: ['Vérifier la structure HTML sémantique', 'Ajuster les couleurs dans styles.css', 'Tester les interactions dans app.js'],
    countInitial: '2 restantes',
    clearDone: 'Effacer terminées',
    oneRemaining: '1 restante',
    manyRemaining: ' restantes'
  },
  it: {
    projectName: 'progetto-web',
    title: 'Progetto HTML, CSS e JS',
    heading: 'Checklist rapida del progetto',
    lead: 'Modifica <code>index.html</code>, <code>styles.css</code> o <code>app.js</code> nell’esplora file e guarda l’anteprima dal vivo.',
    ariaList: 'Lista interattiva',
    placeholder: 'Aggiungi un’attività…',
    addBtn: 'Aggiungi',
    tasks: ['Verificare la struttura HTML semantica', 'Personalizzare i colori in styles.css', 'Testare le interazioni in app.js'],
    countInitial: '2 rimanenti',
    clearDone: 'Pulisci completate',
    oneRemaining: '1 rimanente',
    manyRemaining: ' rimanenti'
  }
};

const ZIP_VIEWER_PRESET_COPY = {
  en: {
    projectName: 'zip-site-demo',
    title: 'ZIP Web Package Preview',
    tipLabel: 'Tip:',
    tipBody: 'Drag and drop any <code>.zip</code> archive or website folder right onto the editor to inspect and edit it locally.',
    logoAlt: 'Project logo',
    navAria: 'Sample navigation',
    homeLabel: 'Home',
    aboutLabel: 'Package info',
    aboutFile: 'pages/about.html',
    aboutSlug: 'about.html',
    heading: 'Multi-file static bundle',
    lead: 'This sample demonstrates relative links, nested folders (<code>assets/</code> and <code>pages/</code>), stylesheets, JavaScript, and SVG assets running directly in your browser.',
    pingBtn: 'Test local script',
    pingWait: 'Waiting for interaction…',
    aboutTitle: 'Package Info · ZIP Viewer',
    aboutHeading: 'Multi-page relative routing',
    aboutBody: 'Relative asset paths like <code>../styles.css</code> and <code>../assets/logo.svg</code> resolve just as they do on a real static web server.',
    backLabel: 'Back to home',
    scriptStatusPrefix: 'Script active'
  },
  es: {
    projectName: 'sitio-zip-ejemplo',
    title: 'Visor de Proyectos ZIP',
    tipLabel: 'Consejo:',
    tipBody: 'Arrastra cualquier archivo <code>.zip</code> o carpeta sobre el editor para abrir tu propia web aquí al instante.',
    logoAlt: 'Logotipo del proyecto',
    navAria: 'Navegación de ejemplo',
    homeLabel: 'Inicio',
    aboutLabel: 'Acerca del paquete',
    aboutFile: 'pages/acerca.html',
    aboutSlug: 'acerca.html',
    heading: 'Mini web estática lista para ZIP',
    lead: 'Este ejemplo incluye rutas relativas, subcarpetas (<code>assets/</code> y <code>pages/</code>), CSS, JS e imágenes SVG ejecutándose en tu navegador.',
    pingBtn: 'Probar script local',
    pingWait: 'Esperando interacción…',
    aboutTitle: 'Acerca del paquete · Visor ZIP',
    aboutHeading: 'Navegación entre páginas HTML',
    aboutBody: 'Las rutas relativas como <code>../styles.css</code> y <code>../assets/logo.svg</code> funcionan igual que en un servidor estático real.',
    backLabel: 'Volver al inicio',
    scriptStatusPrefix: 'Script ejecutado'
  },
  pt: {
    projectName: 'site-zip-exemplo',
    title: 'Visualizador de Projetos ZIP',
    tipLabel: 'Dica:',
    tipBody: 'Arraste qualquer arquivo <code>.zip</code> ou pasta para o editor para abrir seu próprio site aqui na hora.',
    logoAlt: 'Logotipo do projeto',
    navAria: 'Navegação de exemplo',
    homeLabel: 'Início',
    aboutLabel: 'Sobre o pacote',
    aboutFile: 'pages/sobre.html',
    aboutSlug: 'sobre.html',
    heading: 'Mini site estático pronto para ZIP',
    lead: 'Este exemplo inclui caminhos relativos, subpastas (<code>assets/</code> e <code>pages/</code>), CSS, JS e imagens SVG rodando direto no navegador.',
    pingBtn: 'Testar script local',
    pingWait: 'Aguardando interação…',
    aboutTitle: 'Sobre o pacote · Visualizador ZIP',
    aboutHeading: 'Navegação entre páginas HTML',
    aboutBody: 'Caminhos relativos como <code>../styles.css</code> e <code>../assets/logo.svg</code> funcionam igual a um servidor estático real.',
    backLabel: 'Voltar ao início',
    scriptStatusPrefix: 'Script executado'
  },
  de: {
    projectName: 'zip-seite-demo',
    title: 'ZIP-Webpaket-Vorschau',
    tipLabel: 'Tipp:',
    tipBody: 'Ziehe ein beliebiges <code>.zip</code>-Archiv oder einen Website-Ordner direkt in den Editor, um es lokal zu prüfen.',
    logoAlt: 'Projekt-Logo',
    navAria: 'Beispielnavigation',
    homeLabel: 'Start',
    aboutLabel: 'Paket-Info',
    aboutFile: 'pages/info.html',
    aboutSlug: 'info.html',
    heading: 'Statisches Multi-Datei-Paket',
    lead: 'Dieses Beispiel zeigt relative Links, Unterordner (<code>assets/</code> und <code>pages/</code>), CSS, JS und SVG-Grafiken direkt im Browser.',
    pingBtn: 'Lokales Skript testen',
    pingWait: 'Warte auf Interaktion…',
    aboutTitle: 'Paket-Info · ZIP Viewer',
    aboutHeading: 'Mehrseitiges relatives Routing',
    aboutBody: 'Relative Pfade wie <code>../styles.css</code> und <code>../assets/logo.svg</code> werden wie auf einem echten Webserver aufgelöst.',
    backLabel: 'Zurück zum Start',
    scriptStatusPrefix: 'Skript aktiv'
  },
  fr: {
    projectName: 'site-zip-demo',
    title: 'Aperçu de projet ZIP',
    tipLabel: 'Astuce :',
    tipBody: 'Glissez-déposez une archive <code>.zip</code> ou un dossier sur l’éditeur pour l’inspecter et l’éditer localement.',
    logoAlt: 'Logo du projet',
    navAria: 'Navigation d’exemple',
    homeLabel: 'Accueil',
    aboutLabel: 'À propos',
    aboutFile: 'pages/a-propos.html',
    aboutSlug: 'a-propos.html',
    heading: 'Site statique prêt pour ZIP',
    lead: 'Cet exemple montre des liens relatifs, sous-dossiers (<code>assets/</code> et <code>pages/</code>), CSS, JS et SVG exécutés dans le navigateur.',
    pingBtn: 'Tester le script local',
    pingWait: 'En attente d’interaction…',
    aboutTitle: 'À propos · Visionneuse ZIP',
    aboutHeading: 'Navigation multi-pages relative',
    aboutBody: 'Les chemins relatifs comme <code>../styles.css</code> et <code>../assets/logo.svg</code> fonctionnent comme sur un serveur statique réel.',
    backLabel: 'Retour à l’accueil',
    scriptStatusPrefix: 'Script actif'
  },
  it: {
    projectName: 'sito-zip-demo',
    title: 'Anteprima pacchetto ZIP',
    tipLabel: 'Suggerimento:',
    tipBody: 'Trascina qualsiasi archivio <code>.zip</code> o cartella nell’editor per ispezionarlo e modificarlo localmente.',
    logoAlt: 'Logo del progetto',
    navAria: 'Navigazione di esempio',
    homeLabel: 'Home',
    aboutLabel: 'Info pacchetto',
    aboutFile: 'pages/info.html',
    aboutSlug: 'info.html',
    heading: 'Sito statico multi-file per ZIP',
    lead: 'Questo esempio mostra percorsi relativi, sottocartelle (<code>assets/</code> e <code>pages/</code>), CSS, JS e SVG eseguiti nel browser.',
    pingBtn: 'Testa script locale',
    pingWait: 'In attesa di interazione…',
    aboutTitle: 'Info pacchetto · Visualizzatore ZIP',
    aboutHeading: 'Navigazione relativa multi-pagina',
    aboutBody: 'I percorsi relativi come <code>../styles.css</code> e <code>../assets/logo.svg</code> si risolvono come su un vero server statico.',
    backLabel: 'Torna alla home',
    scriptStatusPrefix: 'Script attivo'
  }
};

const EMAIL_PREVIEW_PRESET_COPY = {
  en: {
    filename: 'transactional-email',
    title: 'Order Confirmation #4821',
    receipt: 'Receipt #4821',
    badge: 'Payment confirmed',
    greeting: 'Thanks for your order, Alex',
    body: 'Your annual workspace plan is now active. Switch between Desktop, Tablet, and Mobile above to test responsive stacking.',
    plan: 'Pro Annual Plan',
    price: '$96.00',
    renewal: 'Next renewal: Dec 4, 2027 · Taxes included',
    cta: 'Download PDF Invoice',
    footer: 'Sent automatically by Northwind Studio · <a href="https://example.com/preferences" style="color:#6d28d9;">Email preferences</a>'
  },
  es: {
    filename: 'email-transaccional',
    title: 'Confirmación de pedido #4821',
    receipt: 'Recibo #4821',
    badge: 'Pago confirmado',
    greeting: 'Gracias por tu compra, Lucía',
    body: 'Tu suscripción anual ya está activa. Puedes descargar la factura o revisar tu espacio de trabajo en cualquier momento.',
    plan: 'Plan Pro Anual',
    price: '96,00 €',
    renewal: 'Próxima renovación: 4 de diciembre de 2027 · IVA incluido',
    cta: 'Ver factura en PDF',
    footer: 'Enviado automáticamente por Northwind Studio · <a href="https://example.com/preferences" style="color:#6d28d9;">Gestionar preferencias</a>'
  },
  pt: {
    filename: 'email-transacional',
    title: 'Confirmação do pedido #4821',
    receipt: 'Recibo #4821',
    badge: 'Pagamento confirmado',
    greeting: 'Obrigado pela sua compra, Lucas',
    body: 'Sua assinatura anual já está ativa. Alterne entre Desktop, Tablet e Celular acima para testar a responsividade.',
    plan: 'Plano Pro Anual',
    price: 'R$ 96,00',
    renewal: 'Próxima renovação: 4 de dezembro de 2027 · Impostos incluídos',
    cta: 'Baixar fatura em PDF',
    footer: 'Enviado automaticamente por Northwind Studio · <a href="https://example.com/preferences" style="color:#6d28d9;">Gerenciar preferências</a>'
  },
  de: {
    filename: 'transaktions-email',
    title: 'Bestellbestätigung #4821',
    receipt: 'Beleg #4821',
    badge: 'Zahlung bestätigt',
    greeting: 'Danke für deine Bestellung, Jonas',
    body: 'Dein jährlicher Workspace-Tarif ist jetzt aktiv. Wechsle oben zwischen Desktop, Tablet und Mobil für den Responsive-Test.',
    plan: 'Pro Jahrestarif',
    price: '96,00 €',
    renewal: 'Nächste Verlängerung: 4. Dezember 2027 · inkl. MwSt.',
    cta: 'PDF-Rechnung laden',
    footer: 'Automatisch gesendet von Northwind Studio · <a href="https://example.com/preferences" style="color:#6d28d9;">Einstellungen verwalten</a>'
  },
  fr: {
    filename: 'email-transactionnel',
    title: 'Confirmation de commande #4821',
    receipt: 'Reçu #4821',
    badge: 'Paiement confirmé',
    greeting: 'Merci pour votre commande, Camille',
    body: 'Votre abonnement annuel est actif. Passez entre Bureau, Tablette et Mobile ci-dessus pour tester le rendu responsive.',
    plan: 'Offre Pro Annuelle',
    price: '96,00 €',
    renewal: 'Prochain renouvellement : 4 décembre 2027 · TTC',
    cta: 'Télécharger la facture PDF',
    footer: 'Envoyé automatiquement par Northwind Studio · <a href="https://example.com/preferences" style="color:#6d28d9;">Gérer mes préférences</a>'
  },
  it: {
    filename: 'email-transazionale',
    title: 'Conferma ordine #4821',
    receipt: 'Ricevuta #4821',
    badge: 'Pagamento confermato',
    greeting: 'Grazie per il tuo ordine, Giulia',
    body: 'Il tuo piano annuale è ora attivo. Passa tra Desktop, Tablet e Mobile qui sopra per testare la disposizione responsive.',
    plan: 'Piano Pro Annuale',
    price: '96,00 €',
    renewal: 'Prossimo rinnovo: 4 dicembre 2027 · IVA inclusa',
    cta: 'Scarica fattura PDF',
    footer: 'Inviato automaticamente da Northwind Studio · <a href="https://example.com/preferences" style="color:#6d28d9;">Gestisci preferenze</a>'
  }
};

const AI_HTML_PRESET_COPY = {
  en: {
    filename: 'ai-component',
    title: 'Interactive AI HTML Sandbox',
    pill: 'Paste HTML from ChatGPT / Claude / v0',
    billingAria: 'Billing cycle',
    monthly: 'Monthly',
    yearly: 'Yearly (-20%)',
    heading: 'Interactive Pricing Component',
    sub: 'Replace this code with AI-generated HTML to test layout, CSS, and interactive JavaScript instantly in your browser.',
    p1m: '$12', p1y: '$9', p2m: '$29', p2y: '$23', perMo: '/mo',
    cta1: 'Select Starter', cta2: 'Select Pro',
    selectedPrefix: 'Selected plan: '
  },
  es: {
    filename: 'componente-ia',
    title: 'Componente interactivo para HTML de IA',
    pill: 'Pega aquí HTML de ChatGPT / Claude',
    billingAria: 'Ciclo de facturación',
    monthly: 'Mensual',
    yearly: 'Anual (-20%)',
    heading: 'Selector interactivo de planes',
    sub: 'Reemplaza este código por el HTML generado por tu IA para probar estilos, JavaScript y diseño adaptable al instante.',
    p1m: '12 €', p1y: '9 €', p2m: '29 €', p2y: '23 €', perMo: '/mes',
    cta1: 'Probar Starter', cta2: 'Probar Pro',
    selectedPrefix: 'Plan seleccionado: '
  },
  pt: {
    filename: 'componente-ia',
    title: 'Sandbox interativo para HTML de IA',
    pill: 'Cole aqui HTML do ChatGPT / Claude',
    billingAria: 'Ciclo de cobrança',
    monthly: 'Mensal',
    yearly: 'Anual (-20%)',
    heading: 'Seletor interativo de planos',
    sub: 'Substitua este código pelo HTML gerado pela sua IA para testar layout, CSS e JavaScript ao vivo no navegador.',
    p1m: 'R$ 12', p1y: 'R$ 9', p2m: 'R$ 29', p2y: 'R$ 23', perMo: '/mês',
    cta1: 'Testar Starter', cta2: 'Testar Pro',
    selectedPrefix: 'Plano selecionado: '
  },
  de: {
    filename: 'ki-komponente',
    title: 'Interaktive KI-HTML-Sandbox',
    pill: 'HTML von ChatGPT / Claude hier einfügen',
    billingAria: 'Abrechnungszyklus',
    monthly: 'Monatlich',
    yearly: 'Jährlich (-20%)',
    heading: 'Interaktive Preisauswahl',
    sub: 'Ersetze diesen Code durch KI-generiertes HTML, um Layout, CSS und interaktives JavaScript sofort im Browser zu testen.',
    p1m: '12 €', p1y: '9 €', p2m: '29 €', p2y: '23 €', perMo: '/Monat',
    cta1: 'Starter wählen', cta2: 'Pro wählen',
    selectedPrefix: 'Gewählter Tarif: '
  },
  fr: {
    filename: 'composant-ia',
    title: 'Bac à sable HTML interactif IA',
    pill: 'Collez ici le HTML de ChatGPT / Claude',
    billingAria: 'Cycle de facturation',
    monthly: 'Mensuel',
    yearly: 'Annuel (-20%)',
    heading: 'Sélecteur interactif de formules',
    sub: 'Remplacez ce code par le HTML généré par votre IA pour tester la mise en page, le CSS et le JavaScript en direct.',
    p1m: '12 €', p1y: '9 €', p2m: '29 €', p2y: '23 €', perMo: '/mois',
    cta1: 'Tester Starter', cta2: 'Tester Pro',
    selectedPrefix: 'Offre choisie : '
  },
  it: {
    filename: 'componente-ia',
    title: 'Sandbox HTML interattiva per IA',
    pill: 'Incolla qui HTML da ChatGPT / Claude',
    billingAria: 'Ciclo di fatturazione',
    monthly: 'Mensile',
    yearly: 'Annuale (-20%)',
    heading: 'Selettore interattivo dei piani',
    sub: 'Sostituisci questo codice con l’HTML generato dalla tua IA per testare layout, CSS e JavaScript dal vivo nel browser.',
    p1m: '12 €', p1y: '9 €', p2m: '29 €', p2y: '23 €', perMo: '/mese',
    cta1: 'Prova Starter', cta2: 'Prova Pro',
    selectedPrefix: 'Piano selezionato: '
  }
};

const TOOL_PRESET_BUILDERS = {
  'multi-file': (locale = 'en') => {
    const lang = SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
    const c = MULTI_FILE_PRESET_COPY[lang];
    return {
      mode: 'split',
      projectName: c.projectName,
      entry: 'index.html',
      files: [
        {
          path: 'index.html',
          content: `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main class="shell">
    <header class="hero">
      <span class="badge">HTML + CSS + JS</span>
      <h1>${c.heading}</h1>
      <p>${c.lead}</p>
    </header>

    <section class="card" aria-label="${c.ariaList}">
      <form id="task-form" class="composer">
        <input id="task-input" type="text" placeholder="${c.placeholder}" autocomplete="off" required>
        <button type="submit">${c.addBtn}</button>
      </form>
      <ul id="task-list" class="tasks">
        <li class="done"><label><input type="checkbox" checked><span>${c.tasks[0]}</span></label></li>
        <li><label><input type="checkbox"><span>${c.tasks[1]}</span></label></li>
        <li><label><input type="checkbox"><span>${c.tasks[2]}</span></label></li>
      </ul>
      <footer class="card-footer">
        <span id="task-count">${c.countInitial}</span>
        <button type="button" id="clear-done" class="ghost">${c.clearDone}</button>
      </footer>
    </section>
  </main>
  <script src="app.js"></script>
</body>
</html>`
        },
        {
          path: 'styles.css',
          content: `:root {
  color-scheme: light;
  --bg: #f5f7fb;
  --surface: #ffffff;
  --border: #e2e8f0;
  --text: #0f172a;
  --muted: #64748b;
  --accent: #6d28d9;
  --accent-soft: #ede9fe;
}

* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  font-family: system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at top right, #eef2ff, var(--bg) 55%);
  color: var(--text);
  display: grid;
  place-items: center;
  padding: 24px;
}

.shell { width: min(560px, 100%); display: grid; gap: 20px; }
.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  background: var(--accent-soft);
  color: var(--accent);
}
h1 { margin: 10px 0 8px; font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -0.02em; }
.hero p { margin: 0; color: var(--muted); line-height: 1.55; }
code { background: #e2e8f0; padding: 2px 6px; border-radius: 5px; font-size: 0.9em; }

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 18px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.06);
  display: grid;
  gap: 14px;
}
.composer { display: flex; gap: 8px; }
.composer input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  font: inherit;
}
.composer button {
  padding: 10px 16px;
  border: 0;
  border-radius: 10px;
  background: var(--accent);
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.tasks { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.tasks label {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  cursor: pointer;
}
.tasks li.done span { text-decoration: line-through; color: var(--muted); }
.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: var(--muted);
}
.ghost {
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 10px;
  font: inherit;
  color: var(--text);
  cursor: pointer;
}`
        },
        {
          path: 'app.js',
          content: `const form = document.getElementById('task-form');
const input = document.getElementById('task-input');
const list = document.getElementById('task-list');
const count = document.getElementById('task-count');
const clearBtn = document.getElementById('clear-done');

function syncCount() {
  const remaining = list.querySelectorAll('li:not(.done)').length;
  count.textContent = remaining === 1 ? ${JSON.stringify(c.oneRemaining)} : remaining + ${JSON.stringify(c.manyRemaining)};
}

list.addEventListener('change', (event) => {
  const checkbox = event.target;
  if (checkbox.type !== 'checkbox') return;
  checkbox.closest('li').classList.toggle('done', checkbox.checked);
  syncCount();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const labelText = input.value.trim();
  if (!labelText) return;
  const item = document.createElement('li');
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  const span = document.createElement('span');
  span.textContent = labelText;
  label.append(box, span);
  item.appendChild(label);
  list.appendChild(item);
  input.value = '';
  syncCount();
});

clearBtn.addEventListener('click', () => {
  list.querySelectorAll('li.done').forEach((item) => item.remove());
  syncCount();
});

syncCount();`
        }
      ]
    };
  },

  'zip-viewer': (locale = 'en') => {
    const lang = SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
    const c = ZIP_VIEWER_PRESET_COPY[lang];
    return {
      mode: 'split',
      projectName: c.projectName,
      entry: 'index.html',
      files: [
        {
          path: 'index.html',
          content: `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.title}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="drop-tip" role="note">
    <strong>${c.tipLabel}</strong> ${c.tipBody}
  </div>
  <main class="container">
    <header class="site-head">
      <img src="assets/logo.svg" alt="${c.logoAlt}" width="36" height="36">
      <nav aria-label="${c.navAria}">
        <a href="index.html" class="active">${c.homeLabel}</a>
        <a href="${c.aboutFile}">${c.aboutLabel}</a>
      </nav>
    </header>
    <section class="panel">
      <h1>${c.heading}</h1>
      <p>${c.lead}</p>
      <div class="meta-row">
        <button id="ping-btn" type="button">${c.pingBtn}</button>
        <span id="ping-status">${c.pingWait}</span>
      </div>
    </section>
  </main>
  <script src="app.js"></script>
</body>
</html>`
        },
        {
          path: c.aboutFile,
          content: `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.aboutTitle}</title>
  <link rel="stylesheet" href="../styles.css">
</head>
<body>
  <main class="container">
    <header class="site-head">
      <img src="../assets/logo.svg" alt="${c.logoAlt}" width="36" height="36">
      <nav aria-label="${c.navAria}">
        <a href="../index.html">${c.homeLabel}</a>
        <a href="${c.aboutSlug}" class="active">${c.aboutLabel}</a>
      </nav>
    </header>
    <section class="panel">
      <h1>${c.aboutHeading}</h1>
      <p>${c.aboutBody}</p>
      <p><a class="back-link" href="../index.html">${c.backLabel}</a></p>
    </section>
  </main>
</body>
</html>`
        },
        {
          path: 'styles.css',
          content: `* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  background: #f8fafc;
  color: #0f172a;
}
.drop-tip {
  background: #f3e8ff;
  color: #4c1d95;
  border-bottom: 1px solid #ddd6fe;
  padding: 10px 18px;
  font-size: 13px;
  text-align: center;
}
.container { width: min(680px, 100%); margin: 32px auto; padding: 0 20px; }
.site-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}
nav { display: flex; gap: 12px; }
nav a {
  text-decoration: none;
  color: #475569;
  padding: 6px 12px;
  border-radius: 8px;
  font-weight: 500;
}
nav a.active { background: #ede9fe; color: #5b21b6; }
.panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05);
}
h1 { margin: 0 0 10px; font-size: 1.65rem; }
p { color: #475569; line-height: 1.6; }
code { background: #f1f5f9; padding: 2px 6px; border-radius: 5px; }
.meta-row { display: flex; align-items: center; gap: 14px; margin-top: 20px; flex-wrap: wrap; }
button {
  background: #7c3aed;
  color: #ffffff;
  border: 0;
  border-radius: 10px;
  padding: 10px 16px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.back-link { color: #6d28d9; font-weight: 600; }`
        },
        {
          path: 'app.js',
          content: `const btn = document.getElementById('ping-btn');
const statusEl = document.getElementById('ping-status');
let clicks = 0;

if (btn && statusEl) {
  btn.addEventListener('click', () => {
    clicks += 1;
    statusEl.textContent = ${JSON.stringify(c.scriptStatusPrefix)} + ' (' + clicks + 'x) · ' + location.pathname;
  });
}`
        },
        {
          path: 'assets/logo.svg',
          content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="12" fill="#7C3AED"/>
  <path d="M15 18L24 13L33 18V30L24 35L15 30V18Z" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M15 18L24 23L33 18M24 23V35" stroke="#DDD6FE" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`
        }
      ]
    };
  },

  'email-preview': (locale = 'en') => {
    const lang = SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
    const c = EMAIL_PREVIEW_PRESET_COPY[lang];
    return {
      mode: 'unified',
      filename: c.filename,
      html: `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.title}</title>
  <style>
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; }
      .email-pad { padding: 24px 18px !important; }
      .stack-col { display: block !important; width: 100% !important; text-align: left !important; padding-bottom: 8px !important; }
    }
  </style>
</head>
<body style="margin:0; padding:0; background-color:#f1f5f9; font-family:Arial, Helvetica, sans-serif; color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9; padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="email-container" width="600" cellspacing="0" cellpadding="0" border="0" style="width:600px; max-width:600px; background-color:#ffffff; border-radius:12px; border:1px solid #e2e8f0; overflow:hidden;">
          <tr>
            <td style="background-color:#111827; padding:22px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="color:#ffffff; font-size:18px; font-weight:700; letter-spacing:-0.02em;">Northwind Studio</td>
                  <td align="right" style="color:#94a3b8; font-size:12px;">${c.receipt}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-pad" style="padding:32px;">
              <p style="margin:0 0 8px; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:#7c3aed;">${c.badge}</p>
              <h1 style="margin:0 0 14px; font-size:24px; line-height:1.3; color:#0f172a;">${c.greeting}</h1>
              <p style="margin:0 0 24px; font-size:15px; line-height:1.6; color:#475569;">${c.body}</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 18px; border-bottom:1px solid #e2e8f0;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="stack-col" style="font-size:14px; font-weight:700; color:#0f172a;">${c.plan}</td>
                        <td class="stack-col" align="right" style="font-size:14px; font-weight:700; color:#0f172a;">${c.price}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 18px; font-size:13px; color:#64748b;">
                    ${c.renewal}
                  </td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="border-radius:8px; background-color:#7c3aed;">
                    <a href="https://example.com/invoice" style="display:inline-block; padding:12px 22px; font-size:14px; font-weight:700; color:#ffffff; text-decoration:none;">${c.cta}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px; background-color:#f8fafc; border-top:1px solid #e2e8f0; font-size:12px; line-height:1.5; color:#64748b;">
              ${c.footer}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
    };
  },

  'ai-html': (locale = 'en') => {
    const lang = SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
    const c = AI_HTML_PRESET_COPY[lang];
    return {
      mode: 'unified',
      filename: c.filename,
      html: `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.title}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: system-ui, -apple-system, sans-serif;
      background: #0b0f19;
      color: #f8fafc;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .app-card {
      width: min(720px, 100%);
      background: #111827;
      border: 1px solid #1f2937;
      border-radius: 20px;
      padding: 28px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 22px;
    }
    .pill {
      font-size: 12px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(139, 92, 246, 0.16);
      color: #c4b5fd;
    }
    .toggle {
      display: inline-flex;
      background: #090d16;
      border: 1px solid #1f2937;
      border-radius: 10px;
      padding: 3px;
      gap: 4px;
    }
    .toggle button {
      border: 0;
      background: transparent;
      color: #94a3b8;
      padding: 6px 12px;
      border-radius: 7px;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .toggle button.active { background: #7c3aed; color: #ffffff; }
    h1 { margin: 0 0 8px; font-size: clamp(1.4rem, 3vw, 1.9rem); }
    .sub { margin: 0 0 22px; color: #94a3b8; line-height: 1.5; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .plan {
      background: #0b101b;
      border: 1px solid #1f2937;
      border-radius: 14px;
      padding: 20px;
      display: grid;
      gap: 12px;
    }
    .plan.featured { border-color: #7c3aed; background: linear-gradient(180deg, rgba(124, 58, 237, 0.14), #0b101b); }
    .price { font-size: 2rem; font-weight: 800; letter-spacing: -0.03em; }
    .price small { font-size: 0.85rem; color: #94a3b8; font-weight: 500; }
    .cta {
      border: 0;
      border-radius: 10px;
      padding: 10px 14px;
      background: #7c3aed;
      color: #fff;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .feedback { margin-top: 14px; font-size: 13px; color: #a7f3d0; min-height: 18px; }
  </style>
</head>
<body>
  <main class="app-card">
    <div class="top">
      <span class="pill">${c.pill}</span>
      <div class="toggle" role="group" aria-label="${c.billingAria}">
        <button type="button" class="active" data-billing="monthly">${c.monthly}</button>
        <button type="button" data-billing="yearly">${c.yearly}</button>
      </div>
    </div>
    <h1>${c.heading}</h1>
    <p class="sub">${c.sub}</p>
    <div class="grid">
      <article class="plan">
        <strong>Starter</strong>
        <div class="price" data-monthly="${c.p1m}" data-yearly="${c.p1y}">${c.p1m} <small>${c.perMo}</small></div>
        <button class="cta" type="button" data-plan="Starter">${c.cta1}</button>
      </article>
      <article class="plan featured">
        <strong>Pro</strong>
        <div class="price" data-monthly="${c.p2m}" data-yearly="${c.p2y}">${c.p2m} <small>${c.perMo}</small></div>
        <button class="cta" type="button" data-plan="Pro">${c.cta2}</button>
      </article>
    </div>
    <p class="feedback" id="feedback" aria-live="polite"></p>
  </main>
  <script>
    const buttons = document.querySelectorAll('[data-billing]');
    const prices = document.querySelectorAll('.price');
    const feedback = document.getElementById('feedback');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cycle = btn.dataset.billing;
        prices.forEach((el) => {
          el.firstChild.textContent = el.dataset[cycle] + ' ';
        });
      });
    });

    document.querySelectorAll('[data-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        feedback.textContent = ${JSON.stringify(c.selectedPrefix)} + btn.dataset.plan;
      });
    });
  </script>
</body>
</html>`
    };
  }
};

function getPresetDefinition(presetId, locale = currentLocale) {
  const builder = TOOL_PRESET_BUILDERS[presetId];
  return typeof builder === 'function' ? builder(locale) : null;
}

// An unchanged re-render keeps the same visible state as a completed load.
const PREVIEW_IDLE_LABEL = t('preview_ready');
const PREVIEW_RENDERING_LABEL = t('preview_rendering');
const PREVIEW_READY_LABEL = t('preview_ready');
const PREVIEW_NOT_FOUND_LABEL = t('preview_not_found');
const MONACO_VERSION = '0.57.0';
const JSZIP_VERSION = '3.10.2';
// Resolve lazy libraries from the bundle, not the localized document URL.
// This also preserves Simple mode when index.html is opened via file://.
const APP_ROOT_URL = new URL('.', document.currentScript?.src || document.baseURI).href;
const CONFIGURED_PREVIEW_ORIGIN = document.querySelector('meta[name="html-viewer-preview-origin"]')?.content || '';
let PREVIEW_ROOT_URL = CONFIGURED_PREVIEW_ORIGIN
  ? new URL(new URL(APP_ROOT_URL).pathname, CONFIGURED_PREVIEW_ORIGIN).href : APP_ROOT_URL;
let PREVIEW_ORIGIN = new URL(PREVIEW_ROOT_URL).origin;
let IS_REMOTE_PREVIEW = PREVIEW_ORIGIN !== new URL(APP_ROOT_URL).origin;
const MONACO_BASE_PATH = new URL(`assets/vendor/monaco-editor/${MONACO_VERSION}/browser`, APP_ROOT_URL).href;
const MONACO_LOADER_PATH = `${MONACO_BASE_PATH}/editor.main.js`;
const MONACO_LOAD_TIMEOUT_MS = 12000;
const MONACO_RETRY_DELAY_MS = 1200;
const MONACO_MAX_AUTOMATIC_RETRIES = 1;
const EDITOR_DEFAULT_FONT_SIZE = 13;
const EDITOR_MIN_FONT_SIZE = 10;
const EDITOR_MAX_FONT_SIZE = 24;
let EDITOR_CONTENT_LEFT = 68;
function updateEditorContentLeft() {
  EDITOR_CONTENT_LEFT = window.innerWidth <= 768 ? 44 : 68;
}
updateEditorContentLeft();
window.addEventListener('resize', updateEditorContentLeft);
const HISTORY_DEBOUNCE_MS = 250;
const MAX_TOASTS = 3;
const PROJECT_PREVIEW_PREFIX = '__html_viewer_project__';
// Full-page host: shows a preview in a sandboxed frame of its own window.
const PREVIEW_HOST_PAGE = 'preview.html';
// Capabilities granted to previewed pages. `allow-same-origin` is added only
// for Files, whose pages must be served by the preview service worker.
const PREVIEW_SANDBOX_TOKENS = 'allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads allow-pointer-lock allow-presentation';
const PROJECT_PREVIEW_VERSION_PARAM = '__html_viewer_version';
const PROJECT_PREVIEW_SW_VERSION = '20260811-1';
const PROJECT_PREVIEW_SW_URL = new URL(`preview-sw.js?v=${PROJECT_PREVIEW_SW_VERSION}`, PREVIEW_ROOT_URL).href;
const PROJECT_PREVIEW_SW_SCOPE = new URL(`${PROJECT_PREVIEW_PREFIX}/`, APP_ROOT_URL).pathname;
const PROJECT_PREVIEW_SW_READY_TIMEOUT_MS = 1800;
const PROJECT_PREVIEW_MESSAGE_TIMEOUT_MS = 8000;
const PROJECT_PREVIEW_DEBOUNCE_MIN_MS = 90;
const PROJECT_PREVIEW_DEBOUNCE_MAX_MS = 650;
const EMPTY_PROJECT_PREVIEW_MESSAGE = t('empty_project_preview');

const fallbackTextarea = document.getElementById('fallback-textarea');
const fallbackLineNumbers = document.getElementById('fallback-line-numbers');
const fallbackCurrentLine = document.getElementById('fallback-current-line');
const filenameInput = document.getElementById('editor-filename');
const previewIframe = document.getElementById('preview-iframe');
const editorPlaceholder = document.getElementById('editor-placeholder');
const previewStatus = document.getElementById('preview-status');

// Toast Notification Helper. An optional action (e.g. Undo) keeps the toast
// visible a little longer and dismisses it once used.
function showToast(message, type = 'success', { action = null } = {}) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const activeToasts = container.querySelectorAll('.toast:not(.hide)');

  if (activeToasts.length >= MAX_TOASTS) {
    const oldest = activeToasts[0];
    oldest.classList.add('hide');
    setTimeout(() => {
      oldest.remove();
    }, 300);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const iconName = type === 'success' ? 'check-circle' : (type === 'error' ? 'alert-circle' : 'info');
  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', iconName);
  const text = document.createElement('span');
  text.textContent = message;
  toast.append(icon, text);

  let hideTimeout = 0;
  const dismiss = () => {
    clearTimeout(hideTimeout);
    if (!toast.parentNode || toast.classList.contains('hide')) return;
    toast.classList.add('hide');
    setTimeout(() => {
      toast.remove();
    }, 350);
  };

  if (action?.label && typeof action.onClick === 'function') {
    const actionButton = document.createElement('button');
    actionButton.type = 'button';
    actionButton.className = 'toast-action';
    actionButton.textContent = action.label;
    actionButton.addEventListener('click', () => {
      dismiss();
      action.onClick();
    }, { once: true });
    toast.appendChild(actionButton);
  }

  container.appendChild(toast);
  if (window.lucide) {
    lucide.createIcons();
  }

  // Keep the toast while the pointer rests on it, so actions stay reachable.
  const duration = action ? 6000 : 3000;
  const scheduleHide = () => {
    clearTimeout(hideTimeout);
    hideTimeout = setTimeout(dismiss, duration);
  };
  toast.addEventListener('mouseenter', () => clearTimeout(hideTimeout));
  toast.addEventListener('mouseleave', scheduleHide);
  scheduleHide();
}

// Shows a confirmation toast whose action reverts the step that was just
// recorded. Later edits make the action a no-op instead of undoing them.
function showUndoableToast(message, type = 'success') {
  const expectedState = undoStack[undoStack.length - 1];
  showToast(message, type, {
    action: {
      label: t('toast_undo'),
      onClick: () => {
        if (expectedState && undoStack[undoStack.length - 1] === expectedState) triggerUndo();
      }
    }
  });
}

// Download a Blob without revoking its URL before slower browsers start the
// transfer (Firefox/Safari can cancel a download whose URL is revoked at once).
function downloadBlob(blob, filename) {
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 30000);
  trackEvent('export_project');
}

// App State
let editor;
let isResizing = false;
let previewFrameRequest = 0;
const previewLifecycle = {
  generation: 0,
  committedGeneration: 0,
  scheduledRequest: null,
  expectedNavigation: null,
  initialized: false,
  phase: 'idle',
  mode: 'srcdoc',
  activeDiagnosticToken: '',
  loadedRuntimeToken: '',
  staleRecoveryPending: false,
  projectPath: '',
  projectSearch: '',
  projectHash: '',
  homeNavigationPending: false,
  isAwayFromHome: false,
  sessionGeneration: 0
};
let lastPreviewCode = '';
let renderingTimeoutId = null;
let monacoLoaded = false;
let editorFontSize = EDITOR_DEFAULT_FONT_SIZE;

let projectPreviewSessionId = getOrCreatePreviewSessionId();
let projectPreviewVersion = 0;
let projectPreviewIssuedVersion = 0;
let projectPreviewLastUrl = '';
let projectPreviewNeedsFullSync = true;
let projectPreviewKnownPaths = new Set();
let projectPreviewDirtyPaths = new Map();
let projectPreviewDirtySerial = 0;
let projectPreviewFullDirtySerial = 0;
let projectPreviewSyncQueue = Promise.resolve();
let projectPreviewMissingPath = '';
let projectPreviewNotifiedMissingPath = '';
let projectPreviewSiteRoot = '';
let previewShouldRestoreEditorFocus = false;
let previewBlockFocusForCurrentRender = false;
let projectPreviewLastBlockFocus = null;
let previewLastUserInteractionAt = 0;
let appStateInitialized = false;
let mobileControlsInitialized = false;

// Unified / Separated mode state variables
let editorMode = 'unified'; // 'unified' or 'split'

// Monaco Models
let unifiedModel;
const fileModels = {}; // fileId -> monaco.editor.ITextModel

const TEXT_EXTENSIONS = new Set([
  'html', 'htm', 'xhtml', 'css', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'json', 'jsonld', 'geojson', 'gltf', 'map', 'webmanifest', 'md', 'txt', 'csv', 'yaml', 'yml', 'xml', 'rss', 'atom', 'vtt', 'svg'
]);
const IMAGE_EXTENSIONS = new Set(['png', 'apng', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'ico', 'avif', 'bmp']);
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'ogg', 'm4a']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov']);
const FONT_EXTENSIONS = new Set(['woff', 'woff2', 'ttf', 'otf', 'eot']);

let fileIdCounter = 4;
let nextFileOrder = 1;
let activeAssetPreviewUrl = '';
let activeImageZoomController = null;
let internalDragState = null;
let activeExplorerDropElement = null;
let pendingAssetTargetPath = '';
let lucideRenderFrame = 0;
let pendingHtmlOpenClick = null;


function scheduleLucideIcons() {
  if (!window.lucide || lucideRenderFrame) return;
  lucideRenderFrame = requestAnimationFrame(() => {
    lucideRenderFrame = 0;
    if (window.lucide) {
      lucide.createIcons();
    }
  });
}
let activeFileId = '1';
let openFileIds = ['1', '2', '3'];
let isExplorerCollapsed = false;
requestAnimationFrame(() => {
  isExplorerCollapsed = window.innerWidth <= 768;
});
let selectedEntryFileId = '1';
let cameFromSplitMode = false;

// Global history state for Undo/Redo
const undoStack = [];
const redoStack = [];
const MAX_HISTORY = 50;
let isRestoringHistory = false;
let typingSessionActive = false;
let typingDebounceTimeout = null;
// These values are deliberately kept outside Monaco.  They let the editor
// hand off a stable document to history while Monaco/fallback events are
// delivering the already-mutated value.
let unifiedLastKnownContent = '';
let fallbackLastKnownValue = '';
let historyRestorePromise = Promise.resolve();
let historyRestoreInProgress = false;

// A replacement import is transactional.  Readers may finish out of order,
// but only the latest intention is allowed to commit.
let importGeneration = 0;
let importCommitInProgress = false;
let projectIdentity = 0;

