// Generate the 6-language editor (EN/ES/PT/DE/FR/IT), 24 dedicated tool pages, preview host, 404, robots.txt and sitemap.xml.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const SITE_ORIGIN = 'https://instantviewer.online';
const SITE_NAME = 'InstantViewer';
const SOCIAL_IMAGE_URL = `${SITE_ORIGIN}/assets/social-preview.png`;

const LANGUAGES = [
  { code: 'en', name: 'English', ogLocale: 'en_US' },
  { code: 'es', name: 'Español', ogLocale: 'es_ES' },
  { code: 'pt', name: 'Português', ogLocale: 'pt_BR' },
  { code: 'de', name: 'Deutsch', ogLocale: 'de_DE' },
  { code: 'fr', name: 'Français', ogLocale: 'fr_FR' },
  { code: 'it', name: 'Italiano', ogLocale: 'it_IT' }
];

const HOME_ROUTES = {
  en: '/',
  es: '/es/',
  pt: '/pt/',
  de: '/de/',
  fr: '/fr/',
  it: '/it/'
};

const SITE_UI_COPY = {
  en: {
    skip: 'Skip to editor',
    editorNav: 'Editor controls',
    nojs: 'Enable JavaScript to use the editor.',
    homeLabel: 'Main editor',
    faqHeading: 'Frequently asked questions',
    otherToolsLabel: 'More tools:',
    otherNavLabel: 'Related tools',
    helpSections: [
      ['Edit and preview', 'Use Simple for one HTML document. Use Files for a project with HTML, CSS, JavaScript and assets in folders. The preview updates as you edit.'],
      ['Import and save', 'Import HTML, ZIP or a public GitHub repository with the Import button or by dragging files into the editor. Export HTML, ZIP or a local folder when your browser supports it.'],
      ['Local storage', 'Files are processed in your browser. Theme, layout and editor recovery use local browser storage. Export a copy to keep your work; clearing browser data removes recovery.'],
      ['Project preview', 'Files mode requires HTTPS or localhost. Use browser-ready code; projects that need a server or a build must be prepared before import. Scripts and resources in the preview can access the Internet.']
    ],
    shortcutsTitle: 'Keyboard shortcuts',
    shortcutsNote: 'On macOS, use ⌘ instead of Ctrl.',
    shortcuts: [
      ['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Ctrl + S', 'Export'],
      ['Ctrl + O', 'Import'], ['Ctrl + P', 'Open full page'],
      ['Ctrl + +/−', 'Editor zoom'], ['Ctrl + 0', 'Reset zoom']
    ]
  },
  es: {
    skip: 'Saltar al editor',
    editorNav: 'Controles del editor',
    nojs: 'Activa JavaScript para utilizar el editor.',
    homeLabel: 'Editor principal',
    faqHeading: 'Preguntas frecuentes',
    otherToolsLabel: 'Otras herramientas:',
    otherNavLabel: 'Herramientas relacionadas',
    helpSections: [
      ['Editar y previsualizar', 'Usa Simple para un documento HTML. Usa Archivos para un proyecto con HTML, CSS, JavaScript y recursos en carpetas. La vista previa se actualiza al editar.'],
      ['Importar y guardar', 'Importa HTML, ZIP o un repositorio público de GitHub con el botón Importar o arrastrando archivos al editor. Exporta como HTML, ZIP o carpeta local cuando tu navegador lo permita.'],
      ['Almacenamiento local', 'Los archivos se procesan en tu navegador. El tema, la distribución y la recuperación del editor usan almacenamiento local. Exporta una copia para conservar tu trabajo; borrar los datos del navegador elimina la recuperación.'],
      ['Vista previa de proyectos', 'El modo Archivos requiere HTTPS o localhost. Ejecuta código preparado para el navegador; los proyectos que necesitan un servidor o una compilación deben prepararse antes de importarlos. Los scripts y recursos de la vista previa pueden acceder a Internet.']
    ],
    shortcutsTitle: 'Atajos de teclado',
    shortcutsNote: 'En macOS, usa ⌘ en lugar de Ctrl.',
    shortcuts: [
      ['Ctrl + Z', 'Deshacer'], ['Ctrl + Y', 'Rehacer'], ['Ctrl + S', 'Exportar'],
      ['Ctrl + O', 'Importar'], ['Ctrl + P', 'Abrir a página completa'],
      ['Ctrl + +/−', 'Zoom del editor'], ['Ctrl + 0', 'Restablecer zoom']
    ]
  },
  pt: {
    skip: 'Pular para o editor',
    editorNav: 'Controles do editor',
    nojs: 'Ative o JavaScript para usar o editor.',
    homeLabel: 'Editor principal',
    faqHeading: 'Perguntas frequentes',
    otherToolsLabel: 'Mais ferramentas:',
    otherNavLabel: 'Ferramentas relacionadas',
    helpSections: [
      ['Editar e pré-visualizar', 'Use Simples para um documento HTML. Use Arquivos para um projeto com HTML, CSS, JavaScript e recursos em pastas. A pré-visualização atualiza enquanto você edita.'],
      ['Importar e salvar', 'Importe HTML, ZIP ou um repositório público do GitHub pelo botão Importar ou arrastando arquivos para o editor. Exporte como HTML, ZIP ou pasta local quando o navegador suportar.'],
      ['Armazenamento local', 'Os arquivos são processados no seu navegador. Tema, layout e recuperação do editor usam armazenamento local. Exporte uma cópia para guardar seu trabalho; limpar os dados do navegador remove a recuperação.'],
      ['Pré-visualização de projetos', 'O modo Arquivos requer HTTPS ou localhost. Use código pronto para o navegador; projetos que exigem servidor ou compilação devem ser preparados antes da importação. Scripts e recursos da pré-visualização podem acessar a Internet.']
    ],
    shortcutsTitle: 'Atalhos de teclado',
    shortcutsNote: 'No macOS, use ⌘ em vez de Ctrl.',
    shortcuts: [
      ['Ctrl + Z', 'Desfazer'], ['Ctrl + Y', 'Refazer'], ['Ctrl + S', 'Exportar'],
      ['Ctrl + O', 'Importar'], ['Ctrl + P', 'Abrir em página inteira'],
      ['Ctrl + +/−', 'Zoom do editor'], ['Ctrl + 0', 'Redefinir zoom']
    ]
  },
  de: {
    skip: 'Zum Editor springen',
    editorNav: 'Editor-Steuerung',
    nojs: 'Aktiviere JavaScript, um den Editor zu verwenden.',
    homeLabel: 'Haupteditor',
    faqHeading: 'Häufig gestellte Fragen',
    otherToolsLabel: 'Weitere Tools:',
    otherNavLabel: 'Verwandte Tools',
    helpSections: [
      ['Bearbeiten und Vorschau', 'Nutze Einfach für ein einzelnes HTML-Dokument. Nutze Dateien für ein Projekt mit HTML, CSS, JavaScript und Assets in Ordnern. Die Vorschau aktualisiert sich beim Tippen.'],
      ['Importieren und speichern', 'Importiere HTML, ZIP oder ein öffentliches GitHub-Repository über die Import-Schaltfläche oder per Drag-and-Drop. Exportiere als HTML, ZIP oder lokalen Ordner, sofern dein Browser dies unterstützt.'],
      ['Lokale Speicherung', 'Dateien werden lokal im Browser verarbeitet. Design, Layout und Wiederherstellung nutzen den lokalen Browserspeicher. Exportiere eine Kopie als Sicherung; das Löschen von Browserdaten entfernt die Wiederherstellung.'],
      ['Projektvorschau', 'Der Dateien-Modus benötigt HTTPS oder localhost. Nutze browserfertigen Code; Projekte mit Server- oder Build-Schritt müssen vorab kompiliert werden. Skripte und Ressourcen in der Vorschau können auf das Internet zugreifen.']
    ],
    shortcutsTitle: 'Tastenkürzel',
    shortcutsNote: 'Verwende unter macOS ⌘ statt Strg.',
    shortcuts: [
      ['Strg + Z', 'Rückgängig'], ['Strg + Y', 'Wiederholen'], ['Strg + S', 'Exportieren'],
      ['Strg + O', 'Importieren'], ['Strg + P', 'Vollbild öffnen'],
      ['Strg + +/−', 'Editor-Zoom'], ['Strg + 0', 'Zoom zurücksetzen']
    ]
  },
  fr: {
    skip: 'Aller à l’éditeur',
    editorNav: 'Contrôles de l’éditeur',
    nojs: 'Activez JavaScript pour utiliser l’éditeur.',
    homeLabel: 'Éditeur principal',
    faqHeading: 'Questions fréquentes',
    otherToolsLabel: 'Autres outils :',
    otherNavLabel: 'Outils associés',
    helpSections: [
      ['Éditer et prévisualiser', 'Utilisez Simple pour un document HTML unique. Utilisez Fichiers pour un projet avec HTML, CSS, JavaScript et ressources en dossiers. L’aperçu se met à jour en direct.'],
      ['Importer et enregistrer', 'Importez du HTML, un ZIP ou un dépôt GitHub public via le bouton Importer ou par glisser-déposer. Exportez en HTML, ZIP ou dossier local selon le support du navigateur.'],
      ['Stockage local', 'Les fichiers sont traités dans votre navigateur. Le thème, la disposition et la récupération utilisent le stockage local. Exportez une copie pour sauvegarder votre travail ; vider les données du navigateur supprime la récupération.'],
      ['Aperçu de projet', 'Le mode Fichiers requiert HTTPS ou localhost. Utilisez du code prêt pour le navigateur ; les projets nécessitant un serveur ou un build doivent être compilés avant l’import. Les scripts et ressources de l’aperçu peuvent accéder à Internet.']
    ],
    shortcutsTitle: 'Raccourcis clavier',
    shortcutsNote: 'Sur macOS, utilisez ⌘ au lieu de Ctrl.',
    shortcuts: [
      ['Ctrl + Z', 'Annuler'], ['Ctrl + Y', 'Rétablir'], ['Ctrl + S', 'Exporter'],
      ['Ctrl + O', 'Importer'], ['Ctrl + P', 'Ouvrir en pleine page'],
      ['Ctrl + +/−', 'Zoom de l’éditeur'], ['Ctrl + 0', 'Réinitialiser le zoom']
    ]
  },
  it: {
    skip: 'Vai all’editor',
    editorNav: 'Controlli dell’editor',
    nojs: 'Attiva JavaScript per utilizzare l’editor.',
    homeLabel: 'Editor principale',
    faqHeading: 'Domande frequenti',
    otherToolsLabel: 'Altri strumenti:',
    otherNavLabel: 'Strumenti correlati',
    helpSections: [
      ['Modifica e anteprima', 'Usa Semplice per un singolo documento HTML. Usa File per un progetto con HTML, CSS, JavaScript e risorse in cartelle. L’anteprima si aggiorna durante la modifica.'],
      ['Importa e salva', 'Importa HTML, ZIP o un repository GitHub pubblico dal pulsante Importa o trascinando i file nell’editor. Esporta in HTML, ZIP o cartella locale quando supportato dal browser.'],
      ['Archiviazione locale', 'I file vengono elaborati nel tuo browser. Tema, layout e ripristino dell’editor usano la memoria locale. Esporta una copia per conservare il lavoro; cancellando i dati del browser si rimuove il ripristino.'],
      ['Anteprima del progetto', 'La modalità File richiede HTTPS o localhost. Usa codice pronto per il browser; i progetti che richiedono un server o una build vanno preparati prima dell’importazione. Script e risorse nell’anteprima possono accedere a Internet.']
    ],
    shortcutsTitle: 'Scorciatoie da tastiera',
    shortcutsNote: 'Su macOS usa ⌘ al posto di Ctrl.',
    shortcuts: [
      ['Ctrl + Z', 'Annulla'], ['Ctrl + Y', 'Ripeti'], ['Ctrl + S', 'Esporta'],
      ['Ctrl + O', 'Importa'], ['Ctrl + P', 'Apri a pagina intera'],
      ['Ctrl + +/−', 'Zoom editor'], ['Ctrl + 0', 'Ripristina zoom']
    ]
  }
};

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const app = await readFile('src/app/00-config-state.js', 'utf8');
const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const rawPreviewOrigin = process.env.PREVIEW_ORIGIN || process.env.DEPLOY_URL || '';
const previewOrigin = rawPreviewOrigin ? new URL(rawPreviewOrigin).origin : '';
if (previewOrigin && !/^https:\/\//.test(previewOrigin) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(previewOrigin)) throw Error('Preview origin must use HTTPS or localhost');
const dictionaries = vm.runInNewContext(`${app.slice(app.indexOf('const TRANSLATIONS ='), app.indexOf('\nfunction t('))}\nTRANSLATIONS;`, {}, { timeout: 1000 });

function localize(html, lang) {
  const dict = dictionaries[lang];
  html = html.replace(/(<([\w-]+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g, (all, open, tag, key, close) => {
    if (!dict[key]) throw Error(`Missing translation: ${lang}/${key}`);
    return `${open}${escape(dict[key])}${close}`;
  });
  for (const attr of ['title', 'placeholder', 'aria-label']) html = html.replace(/<[a-z][^>]*>/gi, tag => {
    const key = tag.match(new RegExp(`data-i18n-${attr}="([^"]+)"`))?.[1];
    if (!key) return tag;
    if (!dict[key]) throw Error(`Missing translation: ${lang}/${key}`);
    const value = escape(dict[key]);
    const regex = new RegExp(`(?<![\\w-])${attr}="[^"]*"`);
    return regex.test(tag) ? tag.replace(regex, `${attr}="${value}"`) : tag.replace(/>$/, ` ${attr}="${value}">`);
  });
  return html;
}

function helpContent(lang) {
  const copy = SITE_UI_COPY[lang] || SITE_UI_COPY.en;
  return copy.helpSections.map(([title, body]) => `<section class="about-section"><h3>${escape(title)}</h3><p>${escape(body)}</p></section>`).join('\n') +
    `<section class="about-section"><h3>${escape(copy.shortcutsTitle)}</h3><div class="about-shortcuts-list">${copy.shortcuts.map(([keys, label]) => `<div class="about-shortcut-row"><kbd>${escape(keys)}</kbd><span>${escape(label)}</span></div>`).join('')}</div><p class="about-note">${escape(copy.shortcutsNote)}</p></section>`;
}

// Compute a relative directory link (preserving subpath deployments).
function relativeRouteHref(fromRoute, toRoute) {
  const fromParts = fromRoute.replace(/^\/|\/$/g, '').split('/').filter(Boolean);
  const toParts = toRoute.replace(/^\/|\/$/g, '').split('/').filter(Boolean);
  const up = '../'.repeat(fromParts.length) || './';
  return toParts.length ? `${up}${toParts.join('/')}/` : up;
}

const TOOL_ROUTES = [
  // --- multi-file ---
  {
    preset: 'multi-file',
    lang: 'en',
    path: '/multi-file-html-editor/',
    file: 'multi-file-html-editor/index.html',
    shortLabel: 'Multi-file project',
    navLabel: 'Multi-file HTML, CSS & JS Editor',
    title: 'Multi-File HTML, CSS & JS Editor with Live Preview | InstantViewer',
    description: 'Edit HTML, CSS, and JavaScript in separate files with a live browser preview, file explorer, relative paths, and instant ZIP or URL sharing.',
    h1: 'Multi-file HTML, CSS & JavaScript editor',
    subtitle: 'Work across separate HTML, stylesheet, script, and asset files with real relative paths right in your browser.',
    benefits: [
      ['Project file explorer', 'Create folders, rename files, and switch tabs across HTML, CSS, JS, and SVG assets.'],
      ['Real relative routing', 'Stylesheets, scripts, and multi-page links resolve as they do on a static web server.'],
      ['Instant export & sharing', 'Download your project as a ZIP, save to a local folder, or share small projects via URL.']
    ],
    faqs: [
      ['Can I link separate CSS and JavaScript files?', 'Yes. Files mode resolves relative paths like styles.css or app.js automatically inside an isolated browser preview.'],
      ['Does it support multiple HTML pages and folders?', 'Yes. You can create nested folders, add multiple .html pages, and double-click any HTML file to set it as the entry page.'],
      ['Are my project files uploaded to a server?', 'No. All editing, previewing, and ZIP packaging happen locally in your browser without creating an account.'],
      ['Can I share a small multi-file project?', 'Yes. Click Share in the sidebar to copy a compressed #p= link for text-based projects, or export a ZIP for larger bundles.']
    ]
  },
  {
    preset: 'multi-file',
    lang: 'es',
    path: '/es/editor-html-css-js/',
    file: 'es/editor-html-css-js/index.html',
    shortLabel: 'Proyecto multiarchivo',
    navLabel: 'Editor HTML, CSS y JS con archivos',
    title: 'Editor HTML, CSS y JavaScript Multiarchivo con Vista Previa | InstantViewer',
    description: 'Edita HTML, CSS y JavaScript en archivos separados con vista previa en vivo, explorador de carpetas, rutas relativas y exportación ZIP sin registro.',
    h1: 'Editor HTML, CSS y JavaScript con archivos separados',
    subtitle: 'Trabaja con hojas de estilo, scripts y carpetas manteniendo rutas relativas reales directamente en tu navegador.',
    benefits: [
      ['Explorador de proyecto', 'Crea carpetas, renombra documentos y organiza HTML, CSS, JS y recursos SVG en un solo espacio.'],
      ['Rutas relativas reales', 'Los enlaces entre páginas, estilos y scripts funcionan igual que en un servidor estático.'],
      ['Exportación y enlace', 'Descarga tu proyecto en ZIP, guárdalo en una carpeta local o comparte proyectos ligeros por URL.']
    ],
    faqs: [
      ['¿Puedo enlazar archivos CSS y JavaScript separados?', 'Sí. El modo Archivos resuelve rutas relativas como styles.css o app.js dentro de una vista previa aislada en el navegador.'],
      ['¿Admite varias páginas HTML y subcarpetas?', 'Sí. Puedes crear carpetas anidadas, añadir varias páginas .html y elegir cuál actúa como página inicial.'],
      ['¿Se suben mis archivos a algún servidor?', 'No. Todo el código se edita, previsualiza y empaqueta localmente en tu navegador sin cuenta ni registro.'],
      ['¿Cómo comparto un proyecto pequeño?', 'Pulsa Compartir en la barra lateral para copiar un enlace comprimido, o usa Exportar ZIP si incluye imágenes pesadas.']
    ]
  },
  {
    preset: 'multi-file',
    lang: 'pt',
    path: '/pt/editor-html-css-js/',
    file: 'pt/editor-html-css-js/index.html',
    shortLabel: 'Projeto multiarquivo',
    navLabel: 'Editor HTML, CSS e JS com arquivos',
    title: 'Editor HTML, CSS e JavaScript Online com Pré-visualização | InstantViewer',
    description: 'Edite HTML, CSS e JavaScript em arquivos separados com prévia em tempo real, explorador de pastas, caminhos relativos e exportação ZIP.',
    h1: 'Editor HTML, CSS e JavaScript com arquivos separados',
    subtitle: 'Trabalhe com folhas de estilo, scripts e pastas mantendo caminhos relativos reais diretamente no navegador.',
    benefits: [
      ['Explorador de projeto', 'Crie pastas, renomeie arquivos e organize documentos HTML, CSS, JS e imagens SVG em um só lugar.'],
      ['Caminhos relativos reais', 'Links entre páginas, estilos e scripts funcionam exatamente como em um servidor estático.'],
      ['Exportação e compartilhamento', 'Baixe o projeto em ZIP, salve em uma pasta local ou compartilhe projetos leves via URL.']
    ],
    faqs: [
      ['Posso vincular arquivos CSS e JavaScript separados?', 'Sim. O modo Arquivos resolve caminhos relativos como styles.css ou app.js automaticamente na pré-visualização isolada.'],
      ['Aceita várias páginas HTML e subpastas?', 'Sim. Você pode criar pastas aninhadas, adicionar várias páginas .html e definir qual é a página principal.'],
      ['Meus arquivos são enviados para algum servidor?', 'Não. Toda a edição, pré-visualização e geração de ZIP acontece localmente no seu navegador sem cadastro.'],
      ['Como compartilho um projeto pequeno?', 'Clique em Compartilhar na barra lateral para copiar um link compactado, ou exporte como ZIP para projetos maiores.']
    ]
  },
  {
    preset: 'multi-file',
    lang: 'de',
    path: '/de/html-css-js-editor/',
    file: 'de/html-css-js-editor/index.html',
    shortLabel: 'Multi-Datei-Projekt',
    navLabel: 'HTML-, CSS- & JS-Editor mit Dateien',
    title: 'HTML, CSS & JavaScript Editor Online mit Live-Vorschau | InstantViewer',
    description: 'Bearbeite HTML, CSS und JavaScript in getrennten Dateien mit Live-Vorschau, Datei-Explorer, relativen Pfaden und ZIP-Export direkt im Browser.',
    h1: 'Multi-Datei HTML-, CSS- & JavaScript-Editor',
    subtitle: 'Arbeite mit getrennten HTML-, Stylesheet-, Skript- und Asset-Dateien samt echten relativen Pfaden direkt im Browser.',
    benefits: [
      ['Projekt-Datei-Explorer', 'Erstelle Ordner, benenne Dateien um und wechsle nahtlos zwischen HTML, CSS, JS und SVG-Assets.'],
      ['Echte relative Pfade', 'Stylesheets, Skripte und Unterseiten werden wie auf einem statischen Webserver aufgelöst.'],
      ['Sofortiger Export & Teilen', 'Lade dein Projekt als ZIP herunter, speichere lokal oder teile kompakte Projekte per URL.']
    ],
    faqs: [
      ['Kann ich separate CSS- und JavaScript-Dateien verknüpfen?', 'Ja. Der Dateien-Modus löst relative Pfade wie styles.css oder app.js automatisch in einer isolierten Browser-Vorschau auf.'],
      ['Werden mehrere HTML-Seiten und Unterordner unterstützt?', 'Ja. Du kannst verschachtelte Ordner anlegen, mehrere .html-Seiten hinzufügen und per Doppelklick die Startseite festlegen.'],
      ['Werden meine Projektdateien hochgeladen?', 'Nein. Bearbeitung, Vorschau und ZIP-Erstellung laufen vollständig lokal im Browser ohne Konto.'],
      ['Wie kann ich ein kleines Projekt teilen?', 'Klicke in der Seitenleiste auf Teilen, um einen komprimierten #p=-Link zu kopieren, oder nutze den ZIP-Export.']
    ]
  },
  {
    preset: 'multi-file',
    lang: 'fr',
    path: '/fr/editeur-html-css-js/',
    file: 'fr/editeur-html-css-js/index.html',
    shortLabel: 'Projet multi-fichiers',
    navLabel: 'Éditeur HTML, CSS et JS',
    title: 'Éditeur HTML, CSS et JavaScript Multi-fichiers en Ligne | InstantViewer',
    description: 'Éditez HTML, CSS et JavaScript dans des fichiers séparés avec aperçu en direct, explorateur de dossiers, chemins relatifs et export ZIP.',
    h1: 'Éditeur HTML, CSS et JavaScript multi-fichiers',
    subtitle: 'Travaillez sur des fichiers HTML, feuilles de style, scripts et ressources séparés avec de vrais chemins relatifs dans votre navigateur.',
    benefits: [
      ['Explorateur de projet', 'Créez des dossiers, renommez vos fichiers et naviguez entre HTML, CSS, JS et SVG.'],
      ['Vrais chemins relatifs', 'Les styles, scripts et liens multi-pages fonctionnent comme sur un serveur statique.'],
      ['Export et partage rapides', 'Téléchargez le projet en ZIP, enregistrez dans un dossier local ou partagez via un lien compressé.']
    ],
    faqs: [
      ['Puis-je lier des fichiers CSS et JavaScript séparés ?', 'Oui. Le mode Fichiers résout automatiquement les chemins relatifs comme styles.css ou app.js dans un aperçu isolé.'],
      ['Prend-il en charge plusieurs pages HTML et dossiers ?', 'Oui. Vous pouvez créer des sous-dossiers, ajouter plusieurs pages .html et choisir la page d’entrée.'],
      ['Mes fichiers sont-ils envoyés sur un serveur ?', 'Non. L’édition, l’aperçu et la création de ZIP se font localement dans votre navigateur sans inscription.'],
      ['Comment partager un petit projet ?', 'Cliquez sur Partager dans la barre latérale pour copier un lien compressé #p=, ou exportez en ZIP.']
    ]
  },
  {
    preset: 'multi-file',
    lang: 'it',
    path: '/it/editor-html-css-js/',
    file: 'it/editor-html-css-js/index.html',
    shortLabel: 'Progetto multi-file',
    navLabel: 'Editor HTML, CSS e JS con file',
    title: 'Editor HTML, CSS e JavaScript Online con Anteprima Live | InstantViewer',
    description: 'Modifica HTML, CSS e JavaScript in file separati con anteprima in tempo reale, esplora file, percorsi relativi ed esportazione ZIP gratuita.',
    h1: 'Editor HTML, CSS e JavaScript multi-file',
    subtitle: 'Lavora su file HTML, fogli di stile, script e risorse separati con percorsi relativi reali direttamente nel browser.',
    benefits: [
      ['Esplora file del progetto', 'Crea cartelle, rinomina i file e passa rapidamente tra HTML, CSS, JS e risorse SVG.'],
      ['Percorsi relativi reali', 'Fogli di stile, script e collegamenti tra più pagine funzionano come su un server statico.'],
      ['Esportazione e condivisione', 'Scarica il progetto in ZIP, salva in una cartella locale o condividi piccoli progetti tramite URL.']
    ],
    faqs: [
      ['Posso collegare file CSS e JavaScript separati?', 'Sì. La modalità File risolve automaticamente i percorsi relativi come styles.css o app.js nell’anteprima isolata.'],
      ['Supporta più pagine HTML e sottocartelle?', 'Sì. Puoi creare cartelle nidificate, aggiungere più pagine .html e scegliere la pagina iniziale.'],
      ['I miei file vengono caricati su un server?', 'No. Modifica, anteprima e creazione di archivi ZIP avvengono localmente nel browser senza account.'],
      ['Come condivido un piccolo progetto?', 'Clicca su Condividi nella barra laterale per copiare un link compresso, oppure esporta in ZIP.']
    ]
  },

  // --- zip-viewer ---
  {
    preset: 'zip-viewer',
    lang: 'en',
    path: '/html-zip-viewer/',
    file: 'html-zip-viewer/index.html',
    shortLabel: 'ZIP project',
    navLabel: 'HTML ZIP Viewer',
    title: 'Open & Preview HTML ZIP Projects Online | InstantViewer',
    description: 'Drag and drop a ZIP website archive to preview HTML, CSS, JavaScript, and image assets instantly in your browser—no server or upload required.',
    h1: 'Open and preview HTML ZIP archives online',
    subtitle: 'Drop any exported website .zip or project folder onto the editor to inspect pages, styles, scripts, and assets locally.',
    benefits: [
      ['Instant ZIP unpacking', 'Automatically detects the entry HTML page, preserves nested folders, and loads assets in memory.'],
      ['Inspect & edit live', 'Tweak CSS, HTML, or JavaScript inside the unpacked archive and verify fixes immediately.'],
      ['Built-in diagnostics', 'Check missing asset paths, broken routes, or JavaScript errors in the preview console.']
    ],
    faqs: [
      ['How do I open a ZIP containing a website?', 'Drag and drop your .zip file anywhere on the editor or click Import Project to unpack and preview it locally.'],
      ['Does it work with Vite, Astro, or static build ZIPs?', 'Yes. Exported static builds (dist/ or build/ HTML, CSS, JS, and assets) run directly in the browser preview.'],
      ['Can I edit files inside the ZIP and download it again?', 'Yes. After editing any file or adding assets, open Export Project to download an updated .zip archive.'],
      ['Why does Files mode need HTTPS or localhost?', 'The multi-file preview uses a scoped Service Worker to serve relative URLs and folders safely inside your browser.']
    ]
  },
  {
    preset: 'zip-viewer',
    lang: 'es',
    path: '/es/visor-zip-html/',
    file: 'es/visor-zip-html/index.html',
    shortLabel: 'Proyecto ZIP',
    navLabel: 'Visor de proyectos ZIP HTML',
    title: 'Visor ZIP HTML Online — Abre Webs Comprimidas al Instante | InstantViewer',
    description: 'Arrastra un archivo ZIP con HTML, CSS, JavaScript e imágenes para previsualizar y editar webs estáticas en tu navegador sin subir archivos.',
    h1: 'Visor y editor online de proyectos web en ZIP',
    subtitle: 'Arrastra cualquier archivo .zip o carpeta exportada para abrir páginas, estilos, scripts y recursos localmente al instante.',
    benefits: [
      ['Descompresión inmediata', 'Detecta automáticamente el HTML inicial, respeta subcarpetas y carga imágenes o fuentes en memoria.'],
      ['Edición sobre la marcha', 'Corrige HTML, CSS o JavaScript dentro del paquete y comprueba el resultado en tiempo real.'],
      ['Consola de diagnóstico', 'Localiza rutas rotas, recursos faltantes o errores de JavaScript desde el panel de vista previa.']
    ],
    faqs: [
      ['¿Cómo abro una web comprimida en ZIP?', 'Arrastra el archivo .zip a cualquier zona del editor o pulsa Importar proyecto para abrirlo directamente en tu navegador.'],
      ['¿Sirve para carpetas dist/ compiladas con Vite o Astro?', 'Sí. Cualquier salida estática preparada para navegador con HTML, CSS, JS y recursos funciona sin servidor externo.'],
      ['¿Puedo modificar el proyecto y volver a descargarlo en ZIP?', 'Sí. Tras editar los archivos, pulsa Exportar proyecto para generar un nuevo .zip actualizado.'],
      ['¿Mis archivos ZIP salen de mi ordenador?', 'No. JSZip descomprime y empaqueta los archivos en memoria dentro de tu navegador.']
    ]
  },
  {
    preset: 'zip-viewer',
    lang: 'pt',
    path: '/pt/visualizador-zip-html/',
    file: 'pt/visualizador-zip-html/index.html',
    shortLabel: 'Projeto ZIP',
    navLabel: 'Visualizador de ZIP HTML',
    title: 'Visualizador de ZIP HTML Online — Abra Sites Compactados | InstantViewer',
    description: 'Arraste um arquivo ZIP com HTML, CSS, JavaScript e imagens para visualizar e editar sites estáticos no navegador sem enviar arquivos.',
    h1: 'Visualizador e editor online de projetos web em ZIP',
    subtitle: 'Solte qualquer arquivo .zip ou pasta exportada no editor para abrir páginas, estilos, scripts e imagens localmente na hora.',
    benefits: [
      ['Descompactação imediata', 'Detecta automaticamente o HTML inicial, preserva subpastas e carrega imagens ou fontes na memória.'],
      ['Inspecione e edite ao vivo', 'Ajuste HTML, CSS ou JavaScript dentro do pacote e veja o resultado em tempo real.'],
      ['Console de diagnóstico', 'Identifique caminhos quebrados, recursos ausentes ou erros de JavaScript direto na pré-visualização.']
    ],
    faqs: [
      ['Como abro um site compactado em ZIP?', 'Arraste o arquivo .zip para qualquer área do editor ou clique em Importar projeto para abrir localmente.'],
      ['Funciona com builds estáticos do Vite ou Astro?', 'Sim. Qualquer pasta dist/ ou build/ pronta para navegador com HTML, CSS, JS e recursos roda diretamente.'],
      ['Posso editar os arquivos do ZIP e baixar novamente?', 'Sim. Depois de editar qualquer arquivo, abra Exportar projeto para gerar um novo arquivo .zip atualizado.'],
      ['Meus arquivos ZIP saem do computador?', 'Não. O JSZip descompacta e empacota tudo em memória dentro do seu navegador.']
    ]
  },
  {
    preset: 'zip-viewer',
    lang: 'de',
    path: '/de/html-zip-viewer/',
    file: 'de/html-zip-viewer/index.html',
    shortLabel: 'ZIP-Projekt',
    navLabel: 'HTML ZIP Viewer',
    title: 'HTML ZIP Viewer Online – Komprimierte Websites Sofort Öffnen | InstantViewer',
    description: 'Ziehe ein ZIP-Archiv mit HTML, CSS, JavaScript und Bildern in den Browser, um statische Websites sofort lokal anzusehen und zu bearbeiten.',
    h1: 'HTML-ZIP-Archive online öffnen und prüfen',
    subtitle: 'Lege ein exportiertes Website-.zip oder einen Projektordner ab, um Seiten, Styles, Skripte und Assets sofort lokal zu testen.',
    benefits: [
      ['Sofortiges ZIP-Entpacken', 'Erkennt automatisch die Start-HTML-Datei, behält Unterordner bei und lädt Assets direkt im Arbeitsspeicher.'],
      ['Live prüfen & bearbeiten', 'Passe HTML, CSS oder JavaScript im entpackten Archiv an und sieh Korrekturen sofort.'],
      ['Integrierte Diagnose', 'Finde fehlende Asset-Pfade, fehlerhafte Routen oder JavaScript-Fehler in der Vorschau-Konsole.']
    ],
    faqs: [
      ['Wie öffne ich eine Website aus einer ZIP-Datei?', 'Ziehe die .zip-Datei auf den Editor oder klicke auf Projekt importieren, um sie lokal zu entpacken.'],
      ['Funktioniert das mit Vite-, Astro- oder statischen dist/-Builds?', 'Ja. Exportierte statische Builds mit HTML, CSS, JS und Assets laufen direkt in der Browser-Vorschau.'],
      ['Kann ich Dateien im ZIP bearbeiten und neu herunterladen?', 'Ja. Nach dem Bearbeiten öffnest du Projekt exportieren, um ein aktualisiertes .zip-Archiv herunterzuladen.'],
      ['Verlassen meine ZIP-Dateien mein Gerät?', 'Nein. JSZip entpackt und packt alle Dateien lokal im Arbeitsspeicher deines Browsers.']
    ]
  },
  {
    preset: 'zip-viewer',
    lang: 'fr',
    path: '/fr/visionneuse-zip-html/',
    file: 'fr/visionneuse-zip-html/index.html',
    shortLabel: 'Projet ZIP',
    navLabel: 'Visionneuse ZIP HTML',
    title: 'Visionneuse ZIP HTML en Ligne — Ouvrir des Sites ZIP | InstantViewer',
    description: 'Glissez-déposez une archive ZIP contenant HTML, CSS, JavaScript et images pour prévisualiser et éditer des sites statiques dans le navigateur.',
    h1: 'Ouvrir et prévisualiser des archives ZIP HTML en ligne',
    subtitle: 'Déposez n’importe quel fichier .zip ou dossier de site sur l’éditeur pour inspecter pages, styles, scripts et ressources localement.',
    benefits: [
      ['Décompression instantanée', 'Détecte automatiquement la page HTML d’entrée, conserve les sous-dossiers et charge les médias en mémoire.'],
      ['Inspecter et éditer en direct', 'Modifiez HTML, CSS ou JavaScript dans l’archive décompressée et vérifiez le rendu aussitôt.'],
      ['Console de diagnostic', 'Repérez les chemins cassés, ressources manquantes ou erreurs JavaScript depuis l’aperçu.']
    ],
    faqs: [
      ['Comment ouvrir un site web compressé en ZIP ?', 'Glissez votre fichier .zip dans l’éditeur ou cliquez sur Importer un projet pour l’ouvrir localement.'],
      ['Est-ce compatible avec les builds statiques Vite ou Astro ?', 'Oui. Tout dossier dist/ ou build/ prêt pour le navigateur avec HTML, CSS et JS fonctionne directement.'],
      ['Puis-je modifier le projet et le re-télécharger en ZIP ?', 'Oui. Après vos modifications, cliquez sur Exporter le projet pour télécharger une archive .zip à jour.'],
      ['Mes fichiers ZIP sont-ils envoyés en ligne ?', 'Non. JSZip décompresse et réempaquette vos fichiers localement dans votre navigateur.']
    ]
  },
  {
    preset: 'zip-viewer',
    lang: 'it',
    path: '/it/visualizzatore-zip-html/',
    file: 'it/visualizzatore-zip-html/index.html',
    shortLabel: 'Progetto ZIP',
    navLabel: 'Visualizzatore ZIP HTML',
    title: 'Visualizzatore ZIP HTML Online — Apri Siti Compressi Subito | InstantViewer',
    description: 'Trascina un archivio ZIP con HTML, CSS, JavaScript e immagini per visualizzare in anteprima e modificare siti statici nel browser senza upload.',
    h1: 'Visualizzatore ed editor online di progetti web ZIP',
    subtitle: 'Trascina qualsiasi file .zip o cartella sul browser per aprire pagine, stili, script e risorse localmente all’istante.',
    benefits: [
      ['Decompressione immediata', 'Rileva automaticamente la pagina HTML iniziale, mantiene le sottocartelle e carica gli asset in memoria.'],
      ['Ispeziona e modifica live', 'Correggi HTML, CSS o JavaScript dentro l’archivio e verifica subito il risultato.'],
      ['Diagnostica integrata', 'Individua percorsi mancanti, rotte errate o errori JavaScript nella console dell’anteprima.']
    ],
    faqs: [
      ['Come apro un sito compresso in ZIP?', 'Trascina il file .zip nell’editor oppure clicca su Importa progetto per aprirlo localmente nel browser.'],
      ['Funziona con build statiche di Vite o Astro?', 'Sì. Qualsiasi output statico pronto per il browser con HTML, CSS, JS e risorse funziona direttamente.'],
      ['Posso modificare i file nello ZIP e riscaricarlo?', 'Sì. Dopo aver modificato i file, usa Esporta progetto per scaricare un archivio .zip aggiornato.'],
      ['I miei file ZIP lasciano il computer?', 'No. JSZip decomprime e impacchetta i file in memoria direttamente nel tuo browser.']
    ]
  },

  // --- email-preview ---
  {
    preset: 'email-preview',
    lang: 'en',
    path: '/html-email-preview/',
    file: 'html-email-preview/index.html',
    shortLabel: 'HTML email',
    navLabel: 'HTML Email Previewer',
    title: 'HTML Email Previewer & Responsive Newsletter Tester | InstantViewer',
    description: 'Paste or upload an HTML email template to test table layouts, inline CSS, and desktop, tablet, and mobile viewports live in your browser.',
    h1: 'HTML email previewer and responsive tester',
    subtitle: 'Paste transactional emails or newsletter markup and switch between Desktop, Tablet, and Mobile widths in one click.',
    benefits: [
      ['Viewport width presets', 'Compare 100% desktop, 768px tablet, and 375px mobile rendering without leaving the editor.'],
      ['Table & inline CSS ready', 'Handles classic email table layouts, media queries, and inline styles with instant live reload.'],
      ['Full-page & clean export', 'Inspect your email in a dedicated tab or download the final HTML file ready for your ESP.']
    ],
    faqs: [
      ['Can I test responsive email media queries?', 'Yes. Use the Desktop, Tablet (768px), and Mobile (375px) controls in the preview header to inspect how columns stack.'],
      ['Are external images and tracking-free previews supported?', 'Yes. Remote HTTPS images and inline SVG or data URI assets render in the sandboxed preview frame.'],
      ['Does this send test emails or store templates?', 'No. It renders your HTML email template locally in your browser so sensitive copy never leaves your device.']
    ]
  },
  {
    preset: 'email-preview',
    lang: 'es',
    path: '/es/previsualizar-email-html/',
    file: 'es/previsualizar-email-html/index.html',
    shortLabel: 'Correo HTML',
    navLabel: 'Previsualizador de Email HTML',
    title: 'Previsualizador de Email HTML y Plantillas Responsive | InstantViewer',
    description: 'Pega o sube plantillas de correo HTML para probar tablas, CSS inline y vistas de escritorio, tablet y móvil al instante en tu navegador.',
    h1: 'Previsualizador de emails HTML y newsletters responsive',
    subtitle: 'Pega correos transaccionales o boletines y alterna entre escritorio, tablet y móvil para verificar cada detalle.',
    benefits: [
      ['Anchos responsive integrados', 'Compara vista de escritorio, tablet (768px) y móvil (375px) al instante mientras editas.'],
      ['Tablas y CSS inline', 'Compatible con maquetación clásica en tablas, media queries y estilos en línea sin alteraciones.'],
      ['Exportación limpia', 'Abre la plantilla a página completa o descárgala como HTML listo para tu plataforma de envíos.']
    ],
    faqs: [
      ['¿Puedo comprobar si mi email se adapta bien a móvil?', 'Sí. Los botones de Escritorio, Tablet (768px) y Móvil (375px) redimensionan el visor para probar tus media queries.'],
      ['¿Se guardan o envían mis plantillas a un servidor?', 'No. Todo se renderiza en tu navegador, ideal para correos transaccionales o borradores privados.'],
      ['¿Puedo importar un archivo .html de mi plantilla?', 'Sí. Arrastra el archivo .html sobre el editor o usa Importar HTML para editarlo y volver a descargarlo.']
    ]
  },
  {
    preset: 'email-preview',
    lang: 'pt',
    path: '/pt/visualizar-email-html/',
    file: 'pt/visualizar-email-html/index.html',
    shortLabel: 'E-mail HTML',
    navLabel: 'Visualizador de E-mail HTML',
    title: 'Visualizador de E-mail HTML e Templates Responsivos | InstantViewer',
    description: 'Cole ou envie templates de e-mail HTML para testar tabelas, CSS inline e larguras de desktop, tablet e celular ao vivo no navegador.',
    h1: 'Visualizador de e-mails HTML e newsletters responsivas',
    subtitle: 'Cole e-mails transacionais ou newsletters e alterne entre desktop, tablet e celular em um clique.',
    benefits: [
      ['Larguras responsivas prontas', 'Compare visualizações desktop, tablet (768px) e celular (375px) enquanto edita.'],
      ['Tabelas e CSS inline', 'Suporta layouts clássicos com tabelas, media queries e estilos inline sem alterações.'],
      ['Exportação limpa', 'Abra o template em página inteira ou baixe o arquivo HTML pronto para sua ferramenta de envio.']
    ],
    faqs: [
      ['Posso testar media queries responsivas de e-mail?', 'Sim. Use os botões Desktop, Tablet (768px) e Celular (375px) no cabeçalho da prévia para verificar colunas.'],
      ['Meus templates são enviados ou salvos em servidor?', 'Não. Tudo é renderizado localmente no navegador, mantendo seus rascunhos privados.'],
      ['Posso importar um arquivo .html do meu template?', 'Sim. Arraste o arquivo .html para o editor ou use Importar para editar e baixar novamente.']
    ]
  },
  {
    preset: 'email-preview',
    lang: 'de',
    path: '/de/html-email-vorschau/',
    file: 'de/html-email-vorschau/index.html',
    shortLabel: 'HTML-E-Mail',
    navLabel: 'HTML-E-Mail-Vorschau',
    title: 'HTML-E-Mail-Vorschau & Responsive Newsletter-Tester | InstantViewer',
    description: 'HTML-E-Mail-Vorlagen einfügen oder hochladen und Tabellenlayouts, Inline-CSS sowie Desktop-, Tablet- und Mobilansichten live im Browser testen.',
    h1: 'HTML-E-Mail-Vorschau und Responsive-Tester',
    subtitle: 'Füge Transaktions-E-Mails oder Newsletter-Code ein und wechsle per Klick zwischen Desktop, Tablet und Mobil.',
    benefits: [
      ['Responsive Ansichtswechsel', 'Vergleiche 100 % Desktop, 768 px Tablet und 375 px Mobilansicht direkt beim Bearbeiten.'],
      ['Tabellen & Inline-CSS', 'Unterstützt klassische E-Mail-Tabellenlayouts, Media Queries und Inline-Styles zuverlässig.'],
      ['Sauberer Export', 'Prüfe die E-Mail im Vollbild-Tab oder lade die fertige HTML-Datei für dein Versandtool herunter.']
    ],
    faqs: [
      ['Kann ich responsive E-Mail-Media-Queries testen?', 'Ja. Nutze die Buttons Desktop, Tablet (768px) und Mobil (375px) in der Vorschauleiste, um Umbrüche zu prüfen.'],
      ['Werden Test-E-Mails gesendet oder Vorlagen gespeichert?', 'Nein. Alles wird lokal im Browser gerendert, sodass vertrauliche Texte auf deinem Gerät bleiben.'],
      ['Kann ich eine vorhandene .html-Vorlage importieren?', 'Ja. Ziehe die .html-Datei in den Editor oder nutze Importieren zum Bearbeiten und erneuten Exportieren.']
    ]
  },
  {
    preset: 'email-preview',
    lang: 'fr',
    path: '/fr/apercu-email-html/',
    file: 'fr/apercu-email-html/index.html',
    shortLabel: 'E-mail HTML',
    navLabel: 'Aperçu e-mail HTML',
    title: 'Aperçu E-mail HTML & Testeur de Newsletter Responsive | InstantViewer',
    description: 'Collez ou importez un modèle d’e-mail HTML pour tester tableaux, CSS inline et largeurs bureau, tablette et mobile en direct dans le navigateur.',
    h1: 'Prévisualiseur d’e-mails HTML et testeur responsive',
    subtitle: 'Collez vos e-mails transactionnels ou newsletters et basculez entre Bureau, Tablette et Mobile en un clic.',
    benefits: [
      ['Largeurs responsive intégrées', 'Comparez les rendus bureau, tablette (768 px) et mobile (375 px) tout en éditant le code.'],
      ['Tableaux et CSS inline', 'Prend en charge les mises en page par tableaux, media queries et styles inline sans altération.'],
      ['Export propre et pleine page', 'Inspectez votre e-mail dans un onglet dédié ou téléchargez le HTML final prêt pour l’envoi.']
    ],
    faqs: [
      ['Puis-je tester les media queries responsive d’un e-mail ?', 'Oui. Les boutons Bureau, Tablette (768 px) et Mobile (375 px) redimensionnent l’aperçu instantanément.'],
      ['Mes modèles sont-ils envoyés ou stockés sur un serveur ?', 'Non. Le rendu s’effectue localement dans votre navigateur afin de garder vos brouillons confidentiels.'],
      ['Puis-je importer un fichier .html existant ?', 'Oui. Déposez le fichier .html sur l’éditeur ou utilisez Importer pour le modifier puis le télécharger.']
    ]
  },
  {
    preset: 'email-preview',
    lang: 'it',
    path: '/it/anteprima-email-html/',
    file: 'it/anteprima-email-html/index.html',
    shortLabel: 'Email HTML',
    navLabel: 'Anteprima Email HTML',
    title: 'Anteprima Email HTML e Tester Newsletter Responsive | InstantViewer',
    description: 'Incolla o carica un template email HTML per testare tabelle, CSS inline e viste desktop, tablet e mobile in tempo reale nel browser.',
    h1: 'Anteprima email HTML e tester responsive',
    subtitle: 'Incolla email transazionali o newsletter e passa con un clic tra Desktop, Tablet e Mobile.',
    benefits: [
      ['Viewport responsive pronti', 'Confronta le viste desktop, tablet (768px) e mobile (375px) mentre modifichi il codice.'],
      ['Tabelle e CSS inline', 'Gestisce layout a tabelle per email, media query e stili inline con aggiornamento istantaneo.'],
      ['Esportazione pulita', 'Apri l’email a pagina intera o scarica il file HTML pronto per la tua piattaforma di invio.']
    ],
    faqs: [
      ['Posso testare le media query responsive dell’email?', 'Sì. Usa i pulsanti Desktop, Tablet (768px) e Mobile (375px) nell’intestazione dell’anteprima.'],
      ['I miei template vengono inviati o salvati su un server?', 'No. Tutto viene renderizzato localmente nel browser così i contenuti restano sul tuo dispositivo.'],
      ['Posso importare un file .html già pronto?', 'Sì. Trascina il file .html nell’editor o usa Importa per modificarlo e riscaricarlo.']
    ]
  },

  // --- ai-html ---
  {
    preset: 'ai-html',
    lang: 'en',
    path: '/preview-ai-html/',
    file: 'preview-ai-html/index.html',
    shortLabel: 'AI HTML',
    navLabel: 'Preview AI HTML',
    title: 'Preview HTML from ChatGPT, Claude & v0 Online | InstantViewer',
    description: 'Paste HTML, CSS, and JavaScript generated by ChatGPT, Claude, or Gemini and inspect the live interactive result instantly with zero setup.',
    h1: 'Preview HTML generated by ChatGPT, Claude & AI',
    subtitle: 'Paste single-file AI artifacts or web snippets to run styles, scripts, and interactive components right away.',
    benefits: [
      ['Zero-friction AI sandbox', 'Paste complete HTML documents from any AI assistant and test buttons, forms, and scripts live.'],
      ['Instant error diagnostics', 'Spot JavaScript runtime errors or missing CDN assets immediately in the built-in console.'],
      ['Shareable in one click', 'Generate a compressed URL to share quick prototypes, or export a clean standalone HTML file.']
    ],
    faqs: [
      ['Can I paste HTML generated by ChatGPT or Claude directly?', 'Yes. Copy the HTML block without the Markdown ```html fences and paste it into the editor to run it live.'],
      ['What if the AI generated a React or npm project?', 'For pure HTML/CSS/JS or CDN-based UMD/ESM snippets it runs immediately; compiled React/Vite apps should be built to dist/ and dropped as a folder or ZIP.'],
      ['Can I share the AI prototype with someone else?', 'Yes. Click Share to copy a compressed #p= link that opens the exact code in their browser without any backend.']
    ]
  },
  {
    preset: 'ai-html',
    lang: 'es',
    path: '/es/previsualizar-html-ia/',
    file: 'es/previsualizar-html-ia/index.html',
    shortLabel: 'HTML de IA',
    navLabel: 'Previsualizar HTML de IA',
    title: 'Previsualizar HTML de ChatGPT, Claude y Gemini Online | InstantViewer',
    description: 'Pega código HTML, CSS y JavaScript generado por ChatGPT, Claude o Gemini y prueba el resultado interactivo al instante sin registro.',
    h1: 'Previsualiza HTML generado por ChatGPT, Claude o Gemini',
    subtitle: 'Pega artefactos o fragmentos generados por IA para probar estilos, JavaScript y diseño responsive al instante.',
    benefits: [
      ['Prueba directa sin configurar nada', 'Pega documentos HTML completos de tu asistente de IA y comprueba botones, eventos y animaciones.'],
      ['Consola de errores integrada', 'Detecta fallos de JavaScript o recursos externos bloqueados desde el botón de diagnóstico.'],
      ['Comparte o descarga al instante', 'Copia un enlace comprimido para enseñar el prototipo o descarga un archivo .html listo para publicar.']
    ],
    faqs: [
      ['¿Puedo pegar directamente código de ChatGPT o Claude?', 'Sí. Copia el documento HTML sin las marcas ```html de Markdown y pégalo en el editor para verlo funcionar.'],
      ['¿Qué pasa si la IA me dio un proyecto con npm o React?', 'El visor ejecuta código listo para navegador (HTML, CSS, JS o CDN ESM). Si requiere compilación, importa la carpeta dist/ compilada.'],
      ['¿Puedo compartir el resultado con un enlace?', 'Sí. Pulsa Compartir en la barra lateral para copiar una URL comprimida 100% privada sin servidor.']
    ]
  },
  {
    preset: 'ai-html',
    lang: 'pt',
    path: '/pt/visualizar-html-ia/',
    file: 'pt/visualizar-html-ia/index.html',
    shortLabel: 'HTML de IA',
    navLabel: 'Visualizar HTML de IA',
    title: 'Visualizar HTML do ChatGPT, Claude e Gemini Online | InstantViewer',
    description: 'Cole código HTML, CSS e JavaScript gerado por ChatGPT, Claude ou Gemini e teste o resultado interativo ao vivo sem instalar nada.',
    h1: 'Visualize HTML gerado por ChatGPT, Claude ou Gemini',
    subtitle: 'Cole artefatos ou trechos gerados por IA para testar estilos, JavaScript e design responsivo instantaneamente.',
    benefits: [
      ['Sandbox de IA sem atrito', 'Cole documentos HTML completos de qualquer assistente de IA e teste botões, formulários e scripts ao vivo.'],
      ['Diagnóstico instantâneo', 'Identifique erros de JavaScript em tempo de execução ou recursos de CDN bloqueados no console integrado.'],
      ['Compartilhe em um clique', 'Gere uma URL compactada para enviar protótipos ou baixe um arquivo .html independente.']
    ],
    faqs: [
      ['Posso colar HTML gerado pelo ChatGPT ou Claude diretamente?', 'Sim. Copie o bloco HTML sem os marcadores ```html do Markdown e cole no editor para executar na hora.'],
      ['E se a IA gerou um projeto com npm ou React?', 'Para HTML/CSS/JS puro ou snippets com CDN ESM ele roda na hora; apps compilados em Vite/React devem ser importados via pasta dist/ ou ZIP.'],
      ['Posso compartilhar o protótipo com outra pessoa?', 'Sim. Clique em Compartilhar para copiar um link compactado #p= que abre o código direto no navegador.']
    ]
  },
  {
    preset: 'ai-html',
    lang: 'de',
    path: '/de/ki-html-vorschau/',
    file: 'de/ki-html-vorschau/index.html',
    shortLabel: 'KI-HTML',
    navLabel: 'KI-HTML-Vorschau',
    title: 'HTML von ChatGPT, Claude & Gemini Online Testen | InstantViewer',
    description: 'Füge von ChatGPT, Claude oder Gemini generiertes HTML, CSS und JavaScript ein und teste das interaktive Ergebnis sofort live im Browser.',
    h1: 'HTML von ChatGPT, Claude & KI direkt testen',
    subtitle: 'Füge KI-Artefakte oder Web-Snippets ein, um Styles, Skripte und interaktive Komponenten ohne Setup auszuführen.',
    benefits: [
      ['Reibungslose KI-Sandbox', 'Füge vollständige HTML-Dokumente aus jedem KI-Assistenten ein und teste Buttons und Skripte live.'],
      ['Sofortige Fehlerdiagnose', 'Erkenne JavaScript-Laufzeitfehler oder blockierte CDN-Ressourcen direkt in der Diagnosekonsole.'],
      ['Mit einem Klick teilen', 'Erstelle einen komprimierten Link für Prototypen oder lade eine saubere HTML-Datei herunter.']
    ],
    faqs: [
      ['Kann ich HTML von ChatGPT oder Claude direkt einfügen?', 'Ja. Kopiere den HTML-Block ohne die Markdown-```html-Markierungen und füge ihn einfach in den Editor ein.'],
      ['Was ist bei einem React- oder npm-Projekt von der KI?', 'Reines HTML/CSS/JS sowie CDN-basierte ESM-Snippets laufen sofort; kompilierte Apps lassen sich als dist/-Ordner oder ZIP importieren.'],
      ['Kann ich den KI-Prototyp per Link teilen?', 'Ja. Klicke auf Teilen, um einen komprimierten #p=-Link ganz ohne Server zu kopieren.']
    ]
  },
  {
    preset: 'ai-html',
    lang: 'fr',
    path: '/fr/apercu-html-ia/',
    file: 'fr/apercu-html-ia/index.html',
    shortLabel: 'HTML IA',
    navLabel: 'Aperçu HTML IA',
    title: 'Prévisualiser le HTML de ChatGPT, Claude et Gemini | InstantViewer',
    description: 'Collez du code HTML, CSS et JavaScript généré par ChatGPT, Claude ou Gemini et testez le rendu interactif en direct sans configuration.',
    h1: 'Prévisualisez le HTML généré par ChatGPT, Claude ou Gemini',
    subtitle: 'Collez des artefacts ou extraits générés par IA pour exécuter styles, scripts et composants interactifs immédiatement.',
    benefits: [
      ['Bac à sable IA sans friction', 'Collez un document HTML complet issu d’une IA et testez boutons, formulaires et animations en direct.'],
      ['Console de diagnostic intégrée', 'Repérez aussitôt les erreurs JavaScript ou ressources CDN manquantes dans le panneau de diagnostic.'],
      ['Partage et export en un clic', 'Copiez un lien compressé pour montrer le prototype ou téléchargez un fichier .html autonome.']
    ],
    faqs: [
      ['Puis-je coller directement le HTML de ChatGPT ou Claude ?', 'Oui. Copiez le bloc HTML sans les balises Markdown ```html et collez-le dans l’éditeur pour l’exécuter.'],
      ['Et si l’IA a généré un projet React ou npm ?', 'Le HTML/CSS/JS pur et les scripts CDN ESM fonctionnent aussitôt ; pour les apps compilées, importez le dossier dist/ ou un ZIP.'],
      ['Puis-je partager le prototype avec un lien ?', 'Oui. Cliquez sur Partager pour copier une URL compressée #p= 100 % côté client.']
    ]
  },
  {
    preset: 'ai-html',
    lang: 'it',
    path: '/it/anteprima-html-ia/',
    file: 'it/anteprima-html-ia/index.html',
    shortLabel: 'HTML IA',
    navLabel: 'Anteprima HTML IA',
    title: 'Anteprima HTML da ChatGPT, Claude e Gemini Online | InstantViewer',
    description: 'Incolla codice HTML, CSS e JavaScript generato da ChatGPT, Claude o Gemini e verifica subito il risultato interattivo nel browser.',
    h1: 'Anteprima HTML generato da ChatGPT, Claude o Gemini',
    subtitle: 'Incolla artefatti o snippet generati dall’IA per eseguire stili, script e componenti interattivi all’istante.',
    benefits: [
      ['Sandbox IA immediata', 'Incolla documenti HTML completi da qualsiasi assistente IA e testa pulsanti, moduli e script dal vivo.'],
      ['Diagnostica errori integrata', 'Individua subito errori JavaScript o risorse CDN bloccate dalla console integrata.'],
      ['Condividi o scarica subito', 'Copia un link compresso per mostrare il prototipo o scarica un file .html pronto all’uso.']
    ],
    faqs: [
      ['Posso incollare direttamente il codice di ChatGPT o Claude?', 'Sì. Copia il blocco HTML senza i delimitatori Markdown ```html e incollalo nell’editor per eseguirlo live.'],
      ['E se l’IA ha creato un progetto React o npm?', 'HTML/CSS/JS puri e snippet CDN ESM funzionano subito; per app compilate importa la cartella dist/ o uno ZIP.'],
      ['Posso condividere il risultato con un link?', 'Sì. Clicca su Condividi nella barra laterale per copiare un URL compresso #p= privato senza server.']
    ]
  }
];

const TOOL_ALTERNATES = {};
for (const route of TOOL_ROUTES) {
  if (!TOOL_ALTERNATES[route.preset]) TOOL_ALTERNATES[route.preset] = {};
  TOOL_ALTERNATES[route.preset][route.lang] = route.path;
}

function buildSidebarExampleLinks(lang, currentRoutePath) {
  return TOOL_ROUTES
    .filter(item => item.lang === lang)
    .map(item => {
      const active = item.path === currentRoutePath;
      return `              <a class="sidebar-example-item${active ? ' active' : ''}" href="${relativeRouteHref(currentRoutePath, item.path)}" data-example="${item.preset}"${active ? ' aria-current="page"' : ''}>${escape(item.shortLabel)}</a>`;
    })
    .join('\n');
}

function buildLanguageSwitcher(routePath, currentLang, alternates) {
  const options = LANGUAGES.map(({ code, name }) => {
    const href = relativeRouteHref(routePath, alternates[code]);
    const selected = code === currentLang ? ' selected' : '';
    return `<option value="${escape(href)}" data-lang="${code}"${selected}>${escape(name)}</option>`;
  }).join('');

  return `<div class="language-switcher">
            <label class="visually-hidden" for="lang-select" data-i18n="language_select_label">Language</label>
            <select id="lang-select" class="language-select" data-i18n-aria-label="language_select_label" aria-label="Language">
              ${options}
            </select>
            <span class="language-select-icon" aria-hidden="true">
              <i data-lucide="globe"></i>
            </span>
          </div>`;
}

function buildToolInfoBand(route, sameLangTools) {
  const copy = SITE_UI_COPY[route.lang] || SITE_UI_COPY.en;
  const homePath = HOME_ROUTES[route.lang] || '/';

  const benefitCards = route.benefits.map(([heading, body]) =>
    `<article class="tool-benefit-card"><h2>${escape(heading)}</h2><p>${escape(body)}</p></article>`
  ).join('\n        ');

  const faqItems = route.faqs.map(([question, answer]) =>
    `<details class="tool-faq-item"><summary>${escape(question)}</summary><p class="tool-faq-answer">${escape(answer)}</p></details>`
  ).join('\n        ');

  const links = [
    `<a href="${relativeRouteHref(route.path, homePath)}">${escape(copy.homeLabel)}</a>`,
    ...sameLangTools
      .filter(item => item.path !== route.path)
      .map(item => `<a href="${relativeRouteHref(route.path, item.path)}">${escape(item.navLabel)}</a>`)
  ].join('\n          ');

  return `  <section class="tool-info-band" aria-labelledby="tool-info-heading">
    <div class="tool-info-inner">
      <header class="tool-info-hero">
        <h1 id="tool-info-heading">${escape(route.h1)}</h1>
        <p class="tool-info-subtitle">${escape(route.subtitle)}</p>
      </header>
      <div class="tool-benefits-grid">
        ${benefitCards}
      </div>
      <div class="tool-faq-section">
        <h2 class="tool-faq-heading">${escape(copy.faqHeading)}</h2>
        <div class="tool-faq-list">
        ${faqItems}
        </div>
      </div>
      <footer class="tool-links-footer">
        <span class="tool-links-label">${escape(copy.otherToolsLabel)}</span>
        <nav class="tool-links-nav" aria-label="${escape(copy.otherNavLabel)}">
          ${links}
        </nav>
      </footer>
    </div>
  </section>\n`;
}

function buildSeoHead({ lang, title, description, canonicalPath, alternates, prefix, jsonLdGraph }) {
  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;
  const defaultUrl = `${SITE_ORIGIN}${alternates.en}`;
  const currentLangMeta = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];
  const ogLocale = dictionaries[lang]?.seo?.locale || currentLangMeta.ogLocale;
  const hreflangTags = LANGUAGES.map(({ code }) =>
    `<link rel="alternate" hreflang="${code}" href="${SITE_ORIGIN}${alternates[code]}">`
  );
  const ogAltTags = LANGUAGES
    .filter(({ code }) => code !== lang)
    .map(({ code, ogLocale: altOg }) => `<meta property="og:locale:alternate" content="${dictionaries[code]?.seo?.locale || altOg}">`);

  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph }).replace(/<\/script>/gi, '<\\/script>');

  return [
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">',
    `<link rel="canonical" href="${canonicalUrl}">`,
    ...hreflangTags,
    `<link rel="alternate" hreflang="x-default" href="${defaultUrl}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${escape(title)}">`,
    `<meta property="og:description" content="${escape(description)}">`,
    `<meta property="og:url" content="${canonicalUrl}">`,
    `<meta property="og:image" content="${SOCIAL_IMAGE_URL}">`,
    `<meta property="og:locale" content="${ogLocale}">`,
    ...ogAltTags,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escape(title)}">`,
    `<meta name="twitter:description" content="${escape(description)}">`,
    `<meta name="twitter:image" content="${SOCIAL_IMAGE_URL}">`,
    '<meta name="theme-color" content="#8842FD">',
    `<link rel="icon" href="${prefix}favicon.ico">`,
    `<link rel="apple-touch-icon" href="${prefix}apple-touch-icon.png">`,
    `<script type="application/ld+json">${jsonLd}</script>`
  ].join('');
}

function buildWebAppSchema({ url, lang, name, description, features }) {
  return {
    '@type': 'WebApplication',
    '@id': `${url}#webapp`,
    name,
    url,
    description,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'All',
    isAccessibleForFree: true,
    inLanguage: lang,
    featureList: features,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    }
  };
}

// A previewed page can navigate outside the preview's virtual URLs (a
// reload of its clean URL, `location.href = '/x'`). Pages of this site must
// never start inside a preview frame: they stop, and a nested project frame
// is sent back to the project URL. The editor or the full-page host re-routes
// the preview frame itself when it loads.
const previewGuard = `<script>(()=>{try{const f=window.frameElement;if(!f){if(parent!==window){window.stop();parent.postMessage({channel:'html-viewer-preview-control',type:'navigate',recover:true,target:location.href},'*')}return;}const root=f.hasAttribute('data-html-viewer-preview');const project=root?null:window.parent.__htmlViewerPreview;if(!root&&!project)return;window.stop();if(root){const own=window.parent.location.pathname.replace(/\\/$/,''),back=location.pathname.replace(/\\/$/,'')===own;window.parent.postMessage({channel:'html-viewer-preview-control',type:'navigate',recover:true,target:back?'/':location.href},location.origin)}if(project)location.replace(new URL(location.pathname.replace(/^\\/+/,'')+location.search+location.hash,project.siteBase).href)}catch{}})();</script>`;

// The editor's preview frame and the full-page host share one policy.
const previewSandbox = app.match(/const PREVIEW_SANDBOX_TOKENS = '([^']+)';/)?.[1]?.replace(' allow-presentation', '');
if (!previewSandbox) throw Error('PREVIEW_SANDBOX_TOKENS not found');
const previewAllow = [
  'accelerometer', 'autoplay', 'camera', 'clipboard-read', 'clipboard-write', 'display-capture', 'encrypted-media',
  'fullscreen', 'geolocation', 'gyroscope', 'magnetometer', 'microphone', 'midi', 'picture-in-picture',
  'screen-wake-lock', 'xr-spatial-tracking'
].map(feature => `${feature} *`).concat([
  'payment', 'usb', 'serial', 'hid', 'bluetooth', 'publickey-credentials-get', 'identity-credentials-get'
].map(feature => `${feature} 'none'`)).join('; ');
const previewTokens = { previewGuard, previewSandbox, previewAllow: escape(previewAllow),
  previewWorkerVersion: createHash('sha256').update(await readFile('preview-sw.js')).digest('hex').slice(0, 12),
  previewOrigin: escape(previewOrigin), previewTransport: await readFile('src/app/preview-worker-transport.js', 'utf8') };

const template = await readFile('src/site/editor-shell.html', 'utf8');

async function renderEditorPage({
  lang,
  file,
  routePath,
  alternates,
  title,
  description,
  jsonLdGraph,
  preset = '',
  toolInfoBand = ''
}) {
  const copy = SITE_UI_COPY[lang] || SITE_UI_COPY.en;
  const depth = routePath.replace(/^\/|\/$/g, '').split('/').filter(Boolean).length;
  const prefix = depth === 0 ? './' : '../'.repeat(depth);
  const isToolPage = Boolean(toolInfoBand);
  const homeHref = relativeRouteHref(routePath, HOME_ROUTES[lang] || '/');
  const brandTitle = isToolPage
    ? `<a class="brand-title brand-title--link" href="${homeHref}">HTML Viewer</a>`
    : '<div class="brand-title">HTML Viewer</div>';
  const mobileBrand = isToolPage
    ? `<a class="mobile-brand mobile-brand--link" href="${homeHref}">HTML Viewer</a>`
    : '<div class="mobile-brand">HTML Viewer</div>';
  const replacements = {
    lang,
    presetAttr: preset ? ` data-preset="${escape(preset)}"` : '',
    bodyClass: toolInfoBand ? ' class="has-tool-info"' : '',
    monacoVersion: manifest.devDependencies['monaco-editor'],
    previewOrigin: escape(previewOrigin),
    head: buildSeoHead({
      lang,
      title,
      description,
      canonicalPath: routePath,
      alternates,
      prefix,
      jsonLdGraph
    }),
    skip: escape(copy.skip),
    editorNav: escape(copy.editorNav),
    languageSwitcher: buildLanguageSwitcher(routePath, lang, alternates),
    brandTitle,
    mobileBrand,
    sidebarExampleLinks: buildSidebarExampleLinks(lang, routePath),
    toolInfoBand,
    helpContent: helpContent(lang),
    nojs: escape(copy.nojs),
    ...previewTokens
  };

  let html = localize(template.replace(/\{\{(\w+)\}\}/g, (match, key) => replacements[key] ?? match), lang);
  html = html.replace(/((?:src|href)=")\/(?=assets\/|styles\.min\.css|(?:app\.bundle|lucide\.min)\.js)/g, `$1${prefix}`);
  html = html.replaceAll("url('/assets/", `url('${prefix}assets/`);
  if (/\{\{\w+\}\}/.test(html)) throw Error(`Unresolved editor template token in ${file}`);
  const dir = path.dirname(file);
  if (dir !== '.') await mkdir(dir, { recursive: true });
  await writeFile(file, `<!-- Generated by build-site.mjs; edit src/site/editor-shell.html. -->\n${html}`);
}

for (const { code: lang } of LANGUAGES) {
  const seo = dictionaries[lang].seo;
  const routePath = HOME_ROUTES[lang];
  const canonicalUrl = `${SITE_ORIGIN}${routePath}`;
  await renderEditorPage({
    lang,
    file: lang === 'en' ? 'index.html' : `${lang}/index.html`,
    routePath,
    alternates: HOME_ROUTES,
    title: seo?.title || 'HTML Viewer',
    description: seo?.description || '',
    jsonLdGraph: [
      buildWebAppSchema({
        url: canonicalUrl,
        lang,
        name: SITE_NAME,
        description: seo?.description || '',
        features: seo?.features || []
      })
    ]
  });
}

for (const route of TOOL_ROUTES) {
  const sameLangTools = TOOL_ROUTES.filter(item => item.lang === route.lang);
  const canonicalUrl = `${SITE_ORIGIN}${route.path}`;
  const alternates = TOOL_ALTERNATES[route.preset];
  const features = dictionaries[route.lang].seo?.features || [];

  await renderEditorPage({
    lang: route.lang,
    file: route.file,
    routePath: route.path,
    alternates,
    title: route.title,
    description: route.description,
    preset: route.preset,
    toolInfoBand: buildToolInfoBand(route, sameLangTools),
    jsonLdGraph: [
      buildWebAppSchema({
        url: canonicalUrl,
        lang: route.lang,
        name: route.h1,
        description: route.description,
        features
      }),
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        inLanguage: route.lang,
        mainEntity: route.faqs.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: answer
          }
        }))
      }
    ]
  });
}

const host = await readFile('src/site/preview-host.html', 'utf8');
const hostHtml = host.replace(/\{\{(\w+)\}\}/g, (match, key) => previewTokens[key] ?? match);
if (/\{\{\w+\}\}/.test(hostHtml)) throw Error('Unresolved preview host token');
await writeFile('preview.html', `<!-- Generated by build-site.mjs; edit src/site/preview-host.html. -->\n${hostHtml}`);
await writeFile('preview-bridge.html', await readFile('src/site/preview-bridge.html', 'utf8'));

// Missing URLs can be nested. GitHub Actions supplies Pages' base_path.
const rawBase = process.env.BASE_PATH || '/';
if (!/^\/(?:[A-Za-z0-9._~-]+\/?)*$/.test(rawBase) || rawBase.split('/').includes('..')) throw Error('Invalid BASE_PATH');
const base = rawBase === '/' ? '/' : `${rawBase.replace(/\/$/, '')}/`;
await writeFile('404.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${previewGuard}<meta name="robots" content="noindex"><title>Page not found · HTML Viewer</title><style>body{font-family:system-ui;max-width:40rem;margin:15vh auto;padding:2rem;background:#0b0d13;color:#fff}a{color:#c394ff}</style></head><body><h1>Page not found / Página no encontrada</h1><p><a href="${base}">Open HTML Viewer / Abrir HTML Viewer</a></p></body></html>\n`);

// robots.txt & sitemap.xml
await writeFile('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`);

const today = new Date().toISOString().slice(0, 10);
const sitemapEntries = [
  ...LANGUAGES.map(({ code }) => ({
    path: HOME_ROUTES[code],
    alternates: HOME_ROUTES,
    priority: '1.0'
  })),
  ...TOOL_ROUTES.map(route => ({
    path: route.path,
    alternates: TOOL_ALTERNATES[route.preset],
    priority: '0.8'
  }))
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries.map(entry => {
  const xhtmlLinks = [
    ...LANGUAGES.map(({ code }) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${SITE_ORIGIN}${entry.alternates[code]}" />`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${entry.alternates.en}" />`
  ].join('\n');
  return `  <url>
    <loc>${SITE_ORIGIN}${entry.path}</loc>
    <lastmod>${today}</lastmod>
    <priority>${entry.priority}</priority>
${xhtmlLinks}
  </url>`;
}).join('\n')}
</urlset>
`;
await writeFile('sitemap.xml', sitemapXml);

console.log(`Generated ${LANGUAGES.length} home pages, ${TOOL_ROUTES.length} dedicated tool pages (${LANGUAGES.length + TOOL_ROUTES.length} total), preview host, 404, robots.txt and sitemap.xml.`);
