// --- Modal & Project Import/Export Helpers ---
let modalReturnFocus = null;

function getModalFocusableElements(modal) {
  return Array.from(modal.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])'))
    .filter(element => !element.disabled && element.offsetParent !== null);
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.style.display = 'flex';
  modal.offsetHeight; // Force reflow
  modal.classList.add('active');

  if (window.lucide) {
    lucide.createIcons();
  }

  // Check showDirectoryPicker compatibility for export modal
  if (modalId === 'modal-export') {
    const isSupported = typeof window.showDirectoryPicker === 'function';
    const folderOpt = document.getElementById('btn-export-folder-opt');
    const badge = document.getElementById('folder-export-compatibility');
    if (folderOpt && badge) {
      if (!isSupported) {
        folderOpt.disabled = true;
        badge.style.display = 'inline-block';
      } else {
        folderOpt.disabled = false;
        badge.style.display = 'none';
      }
    }
  }

  if (modalId === 'modal-import') {
    setImportModalTab('local');
  }

  const [firstFocusable] = getModalFocusableElements(modal.querySelector('.modal-body') || modal);
  (firstFocusable || modal.querySelector('.modal-close-btn'))?.focus({ preventScroll: true });
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal || !modal.classList.contains('active')) return;
  modal.classList.remove('active');
  const returnFocus = modalReturnFocus;
  modalReturnFocus = null;
  if (returnFocus?.isConnected && !returnFocus.closest('[inert]')) {
    returnFocus.focus({ preventScroll: true });
  } else if (monacoLoaded && editor) {
    editor.focus();
  }
  setTimeout(() => {
    if (!modal.classList.contains('active')) {
      modal.style.display = 'none';
    }
  }, 220);
}

function bindModalDialog(modalId, closeBtnId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal(modalId);
    }
  });

  const closeBtn = document.getElementById(closeBtnId);
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      closeModal(modalId);
    });
  }

  modal.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('active')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeModal(modalId);
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getModalFocusableElements(modal);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

function initModalCloseEvents() {
  bindModalDialog('modal-export', 'modal-export-close');
  bindModalDialog('modal-import', 'modal-import-close');
}

function startImportOperation() {
  importGeneration += 1;
  window.cancelPendingRecovery?.();
  return importGeneration;
}

function cancelPendingImportOperations() {
  importGeneration += 1;
}

// Expose only the cancellation hook used by the editor input handlers.  The
// operation itself remains internal to this module.
window.cancelPendingImportOperations = cancelPendingImportOperations;

function beginProjectReplacement(importToken = null) {
  if (importToken !== null && importToken !== importGeneration) return false;
  if (importToken === null) importGeneration += 1;
  window.cancelPendingRecovery?.();
  projectIdentity += 1;
  invalidatePreviewLifecycle('project-replacement');
  previewLifecycle.sessionGeneration += 1;
  projectPreviewKnownPaths = new Set();
  projectPreviewSiteRoot = '';
  projectPreviewNeedsFullSync = true;
  projectPreviewLastUrl = '';
  projectPreviewMissingPath = '';
  projectPreviewNotifiedMissingPath = '';
  resetProjectPreviewLocation();
  return true;
}

function loadProjectFiles(newFiles, toastMessage = '', projectName = '', options = {}) {
  if (newFiles.length === 0) return;
  saveHistoryState();
  if (!beginProjectReplacement(options.importToken ?? null)) return false;
  const wasRestoring = isRestoringHistory;
  isRestoringHistory = true;
  try {
    switchEditorMode('split', false, { render: false });
    disposeAllFileModels();

    let cleanProjectName = projectName ? projectName.replace(/[\\/:*?"<>|]/g, '_').trim() : '';

    // 1. Check if there is already a single top-level directory segment in all newFiles
    let commonPrefix = '';
    let isFirst = true;
    let hasCommonPrefix = true;
    for (const file of newFiles) {
      const name = file.name.replace(/\\/g, '/');
      const firstSlash = name.indexOf('/');
      if (firstSlash === -1) {
        hasCommonPrefix = false;
        break;
      }
      const prefix = name.substring(0, firstSlash + 1);
      if (isFirst) {
        commonPrefix = prefix;
        isFirst = false;
      } else if (commonPrefix !== prefix) {
        hasCommonPrefix = false;
        break;
      }
    }

    // 2. Map paths to ensure they are inside the target root folder
    if (cleanProjectName) {
      const newPrefix = cleanProjectName + '/';
      newFiles.forEach(file => {
        const name = file.name.replace(/\\/g, '/');
        if (hasCommonPrefix && name.startsWith(commonPrefix)) {
          file.name = newPrefix + name.substring(commonPrefix.length);
        } else {
          file.name = newPrefix + name;
        }
      });
    } else {
      // If no project name was specified, check if they already have a common prefix.
      // If they don't, put them under 'proyecto-importado/'.
      if (!hasCommonPrefix) {
        const newPrefix = t('imported_project_name') + '/';
        newFiles.forEach(file => {
          const name = file.name.replace(/\\/g, '/');
          file.name = newPrefix + name;
        });
      }
    }

    files = newFiles.map(normalizeFileRecord);
    normalizeProjectFiles();
    syncModelsForFiles();

    selectedEntryFileId = '';
    const entryFile = getEntryFile();
    if (entryFile && isHtmlFile(entryFile)) {
      selectedEntryFileId = entryFile.id;
    }
    collapseLargeProjectFolders(entryFile);
    if (entryFile) {
      openFileIds = [entryFile.id];
      openFile(entryFile.id);
    } else {
      openFileIds = [];
      activeFileId = '';
      if (monacoLoaded && editor) {
        editor.setModel(null);
      } else if (fallbackTextarea) {
        fallbackTextarea.value = '';
      }
      renderActiveFileSummary();
      renderFileExplorer();
      updateEditorPlaceholder();
    }
  } finally {
    isRestoringHistory = wasRestoring;
  }

  const committedEntry = getEntryFile();
  updatePreview({
    force: true,
    full: true,
    forceNavigation: true,
    reason: 'project-replacement',
    targetPath: committedEntry?.name || ''
  });
  window.scheduleRecoverySave?.();
  if (toastMessage) {
    showToast(toastMessage);
  }
  if (options.source) trackEvent('import_project', { source: options.source });
  return true;
}

function addFilesToProject(newFiles, targetPath = '') {
  if (newFiles.length === 0) return;
  saveHistoryState();
  const wasRestoring = isRestoringHistory;
  isRestoringHistory = true;
  try {
    if (editorMode !== 'split') {
      switchEditorMode('split', true);
    }

    newFiles.forEach(file => {
      let desiredPath;
      if (targetPath) {
        desiredPath = joinProjectPath(targetPath, getBaseName(file.name), { folder: file.isFolder });
      } else {
        const rootFolder = getProjectRootFolder();
        if (file.name.startsWith(rootFolder)) {
          desiredPath = file.name;
        } else {
          desiredPath = joinProjectPath(rootFolder, file.name, { folder: file.isFolder });
        }
      }
      file.name = getUniquePath(desiredPath, null, { folder: Boolean(file.isFolder) });
      normalizeFileRecord(file);
      files.push(file);
      if (!file.isFolder) {
        ensureParentFoldersForPath(file.name);
      }
    });

    normalizeProjectFiles();
    syncSelectedEntryFile();
    collapseLargeProjectFolders(getEntryFile());
    syncModelsForFiles();
    const firstFile = newFiles.find(file => !file.isFolder);
    if (firstFile) openFile(firstFile.id);
  } finally {
    isRestoringHistory = wasRestoring;
  }
  renderFileExplorer();
  renderActiveFileSummary();
  updatePreview();
  window.scheduleRecoverySave?.();
}

async function compileToUnifiedHTML() {
  const revision = captureExportRevision();
  const entryFile = revision.files.find(file => file.id === revision.entryId) || revision.files.find(isHtmlFile);
  if (!entryFile) return '';

  const dataUrlMap = await createVirtualFileDataUrlSnapshot(revision.files);
  return resolveVirtualPaths(entryFile.content || '', dataUrlMap, entryFile.name);
}

let jszipLoadingPromise = null;
function ensureJSZip() {
  if (typeof window.JSZip === 'function') {
    return Promise.resolve(window.JSZip);
  }
  if (jszipLoadingPromise) {
    return jszipLoadingPromise;
  }
  const loadAttempt = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('jszip.min.js', APP_ROOT_URL).href;
    script.onload = () => {
      if (typeof window.JSZip === 'function') {
        resolve(window.JSZip);
      } else {
        reject(new Error('JSZip not defined after script load'));
      }
    };
    script.onerror = () => {
      // An ESM fallback cannot be captured by Monaco's global AMD loader.
      import(`https://cdn.jsdelivr.net/npm/jszip@${JSZIP_VERSION}/+esm`).then(module => {
        if (typeof module.default !== 'function') throw new Error('JSZip not defined after CDN load');
        window.JSZip = module.default;
        resolve(window.JSZip);
      }).catch(reject);
    };
    document.head.appendChild(script);
  });
  jszipLoadingPromise = loadAttempt.catch(error => {
    // A transient local/CDN failure must not poison every later import.
    jszipLoadingPromise = null;
    throw error;
  });
  return jszipLoadingPromise;
}

async function exportToZip() {
  const revision = captureExportRevision();
  let JSZipCtor;
  try {
    JSZipCtor = await ensureJSZip();
  } catch (err) {
    showToast(t('toast_jszip_not_loaded'), 'error');
    return;
  }

  // Get project root folder name from virtual files
  const rootFolder = getProjectRootFolder().replace(/\/$/, '');
  const folderName = rootFolder.replace(/[\\/:*?"<>|]/g, '_') || t('default_folder_name');

  const zip = new JSZipCtor();

  revision.files.forEach(file => {
    if (file.isFolder) {
      zip.folder(file.name);
    } else {
      zip.file(file.name, getRevisionFileBlob(file));
    }
  });

  zip.generateAsync({ type: 'blob' }).then(function (content) {
    const fullName = `${folderName}.zip`;
    downloadBlob(content, fullName);
    showToast(t('toast_project_exported_zip', { name: fullName }));
    closeModal('modal-export');
  }).catch(function (err) {
    showToast(t('toast_zip_generate_error'), 'error');
  });
}

async function exportToFolder() {
  if (typeof window.showDirectoryPicker !== 'function') {
    showToast(t('toast_local_export_unsupported'), 'error');
    return;
  }

  try {
    const dirHandle = await window.showDirectoryPicker({
      mode: 'readwrite'
    });

    for (const file of files) {
      if (file.isFolder) {
        const pathParts = file.name.split('/').filter(Boolean);
        let currentDirHandle = dirHandle;
        for (const part of pathParts) {
          currentDirHandle = await currentDirHandle.getDirectoryHandle(part, { create: true });
        }
        continue;
      }

      const pathParts = file.name.split('/');
      let currentDirHandle = dirHandle;

      for (let i = 0; i < pathParts.length - 1; i++) {
        const part = pathParts[i];
        if (part && part !== '.' && part !== '..') {
          currentDirHandle = await currentDirHandle.getDirectoryHandle(part, { create: true });
        }
      }

      const fileName = pathParts[pathParts.length - 1];
      const fileHandle = await currentDirHandle.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(getFileBlob(file));
      await writable.close();
    }

    trackEvent('export_project');
    showToast(t('toast_local_export_success'));
    closeModal('modal-export');
  } catch (err) {
    if (err.name === 'AbortError') {
      showToast(t('toast_export_cancelled'), 'info');
    } else {
      showToast(t('toast_folder_export_error', { message: err.message }), 'error');
    }
  }
}

async function importSingleHtmlFile(file, operationToken = null) {
  const token = operationToken ?? startImportOperation();
  try {
    const html = await readTextFile(file);
    if (token !== importGeneration || !editor) return false;

    if (!beginProjectReplacement(token)) return false;
    importCommitInProgress = true;
    try {
      setEditorValue(html);
    } finally {
      importCommitInProgress = false;
    }

    let name = file.name;
    if (name.toLowerCase().endsWith('.html')) {
      name = name.substring(0, name.length - 5);
    } else if (name.toLowerCase().endsWith('.htm')) {
      name = name.substring(0, name.length - 4);
    }
    if (filenameInput) {
      filenameInput.value = name;
      adjustFilenameWidth();
    }

    showToast(t('toast_html_imported', { name: file.name }));
    trackEvent('import_project', { source: 'file' });
    return true;
  } catch (err) {
    if (token === importGeneration) {
      void err;
      showToast(t('toast_html_read_error'), 'error');
    }
    return false;
  }
}

async function importFromZip(zipFile, operationToken = null) {
  const token = operationToken ?? startImportOperation();
  let JSZipCtor;
  try {
    JSZipCtor = await ensureJSZip();
  } catch (err) {
    showToast(t('toast_jszip_not_loaded'), 'error');
    return false;
  }

  try {
    const zip = await JSZipCtor.loadAsync(zipFile);
    const entries = [];
    zip.forEach((relativePath, zipEntry) => {
      if (isIgnorableImportedPath(zipEntry.name)) return;
      entries.push({ relativePath, zipEntry });
    });
    const newFiles = [];
    let fileCounter = 0;
    for (const { relativePath, zipEntry } of entries) {
      if (token !== importGeneration) return false;
      if (zipEntry.dir) {
        newFiles.push(createFolderRecord(relativePath.endsWith('/') ? relativePath : relativePath + '/', {
          id: createFileId('folder'),
          order: nextFileOrder + fileCounter++
        }));
        continue;
      }

      const fileId = createFileId('file');
      const order = nextFileOrder + fileCounter++;
      const content = isTextFilename(relativePath)
        ? decodeTextFileBytes(await zipEntry.async('uint8array'), relativePath)
        : await zipEntry.async('blob');
      newFiles.push(isTextFilename(relativePath)
        ? createTextFileRecord(relativePath, content, { id: fileId, order })
        : createBinaryFileRecord(relativePath, content, { id: fileId, order, mimeType: getMimeTypeForFilename(relativePath) }));
      if (fileCounter % 24 === 0) await yieldToMainThread();
    }

    if (newFiles.length === 0) {
      showToast(t('toast_zip_no_valid_files'), 'error');
      return false;
    }

    const zipName = zipFile.name.replace(/\.zip$/i, '');
    if (token !== importGeneration) return false;
    return loadProjectFiles(
      newFiles,
      t('toast_folder_imported', { count: newFiles.length }),
      zipName,
      { importToken: token, source: 'zip' }
    );
  } catch (err) {
    if (token === importGeneration) {
      void err;
      showToast(t('toast_zip_import_error'), 'error');
    }
    return false;
  }
}

function isIgnorableImportedPath(pathValue) {
  const normalized = String(pathValue || '').replace(/\\/g, '/');
  const basename = normalized.split('/').filter(Boolean).pop() || '';
  return normalized.startsWith('__MACOSX/') ||
    basename === '.DS_Store' ||
    basename === 'Thumbs.db' ||
    basename === 'desktop.ini' ||
    normalized.includes('/__MACOSX/');
}

async function createRecordsFromDataTransfer(dataTransfer, targetPath = '') {
  const records = [];
  const items = Array.from(dataTransfer.items || []);

  if (items.length > 0 && items.some(item => typeof item.webkitGetAsEntry === 'function')) {
    for (const item of items) {
      const entry = item.webkitGetAsEntry?.();
      if (!entry || isIgnorableImportedPath(entry.name)) continue;

      if (entry.isDirectory) {
        const entries = await readDirectoryEntryEntries(entry);
        records.push(createFolderRecord(joinProjectPath(targetPath, entry.name, { folder: true })));
        for (const nestedEntry of entries) {
          const nestedPath = joinProjectPath(joinProjectPath(targetPath, entry.name, { folder: true }), nestedEntry.relativePath, { folder: nestedEntry.isDirectory });
          if (isIgnorableImportedPath(nestedPath)) continue;
          if (nestedEntry.isDirectory) {
            records.push(createFolderRecord(nestedPath));
          } else {
            const browserFile = await new Promise((resolve, reject) => nestedEntry.entry.file(resolve, reject));
            const record = await createRecordFromBrowserFile(browserFile, getParentPath(nestedPath));
            record.name = normalizeProjectPath(nestedPath);
            records.push(record);
          }
        }
      } else if (entry.isFile) {
        const browserFile = item.getAsFile?.();
        if (browserFile && !isIgnorableImportedPath(browserFile.name)) {
          records.push(await createRecordFromBrowserFile(browserFile, targetPath));
        }
      }
    }
    return records;
  }

  for (const file of Array.from(dataTransfer.files || [])) {
    if (isIgnorableImportedPath(file.name)) continue;
    records.push(await createRecordFromBrowserFile(file, targetPath));
  }
  return records;
}

function isInternalExplorerDrag(event) {
  return internalDragState || Array.from(event.dataTransfer?.types || []).includes('application/x-vfs-item');
}

function isInternalTabDrag(event) {
  return Array.from(event.dataTransfer?.types || []).includes('application/x-editor-tab');
}

function isInternalAppDrag(event) {
  return isInternalExplorerDrag(event) || isInternalTabDrag(event);
}

function dataTransferHasFiles(event) {
  return Array.from(event.dataTransfer?.types || []).includes('Files');
}

let externalFileDragDepth = 0;
let explorerOpenedTemporarilyForDrag = false;

function getDropIntent(dataTransfer) {
  const items = Array.from(dataTransfer?.items || []).filter(item => item.kind === 'file');
  const filesToDrop = Array.from(dataTransfer?.files || []);
  const count = Math.max(items.length, filesToDrop.length);
  if (count > 1) return 'multiple';

  const item = items[0];
  const entry = item?.webkitGetAsEntry?.();
  if (entry?.isDirectory) return 'project';

  const file = filesToDrop[0] || item?.getAsFile?.();
  const ext = getFileExtension(file?.name || entry?.name || '');
  if (ext === 'zip') return 'project';
  if (ext === 'html' || ext === 'htm') return 'html';
  return 'files';
}

function showDragDropLoading(message = t('drag_processing_title')) {
  const overlay = document.getElementById('drag-drop-overlay');
  const title = document.getElementById('drag-drop-title');
  const description = document.getElementById('drag-drop-description');
  if (!overlay || !title || !description) return;

  title.textContent = message;
  description.textContent = t('drag_processing_desc');
  
  overlay.classList.add('is-processing');
  
  const icon = overlay.querySelector('.drag-drop-icon');
  if (icon) {
    icon.setAttribute('data-lucide', 'loader-2');
    icon.classList.add('animate-spin');
    if (window.lucide?.createIcons) {
      window.lucide.createIcons();
    }
  }
}

function updateDragDropOverlay(dataTransfer, { treeTarget = false } = {}) {
  const overlay = document.getElementById('drag-drop-overlay');
  const title = document.getElementById('drag-drop-title');
  const description = document.getElementById('drag-drop-description');
  const fileExplorer = document.getElementById('file-explorer');
  if (!overlay || !title || !description) return;

  // Reset overlay processing classes and icon
  overlay.classList.remove('is-processing');
  const icon = overlay.querySelector('.drag-drop-icon');
  if (icon) {
    icon.setAttribute('data-lucide', 'file-up');
    icon.classList.remove('animate-spin');
    if (window.lucide?.createIcons) {
      window.lucide.createIcons();
    }
  }

  if (treeTarget) {
    title.textContent = t('drag_title_add');
    description.textContent = t('drag_desc_add');
    overlay.classList.add('tree-target');
    overlay.classList.remove('project-target');
    fileExplorer?.classList.add('external-drop-target');
  } else {
    const intent = getDropIntent(dataTransfer);
    title.textContent = intent === 'project'
      ? t('drag_title_project')
      : (intent === 'html' ? t('drag_title_html') : t('drag_title_import'));
    description.textContent = intent === 'files'
      ? t('drag_desc_files')
      : t('drag_desc_main');
    overlay.classList.remove('tree-target');
    overlay.classList.toggle('project-target', intent === 'project');
    fileExplorer?.classList.remove('external-drop-target');
  }

  overlay.style.display = 'flex';
}

function beginExternalFileDrag(dataTransfer, target) {
  document.body.classList.add('external-file-dragging');
  if (editorMode === 'split' && isExplorerCollapsed && !explorerOpenedTemporarilyForDrag) {
    explorerOpenedTemporarilyForDrag = true;
    toggleFileExplorer(false);
  }
  updateDragDropOverlay(dataTransfer, { treeTarget: Boolean(target?.closest?.('#file-explorer')) });
}

function finishExternalFileDrag({ keepExplorerOpen = false } = {}) {
  const overlay = document.getElementById('drag-drop-overlay');
  const fileExplorer = document.getElementById('file-explorer');
  externalFileDragDepth = 0;
  document.body.classList.remove('external-file-dragging');
  overlay?.classList.remove('tree-target');
  overlay?.classList.remove('project-target');
  if (overlay) overlay.style.display = 'none';
  fileExplorer?.classList.remove('external-drop-target');
  document.getElementById('file-list')?.classList.remove('drop-inside');
  clearExplorerDropState();

  if (explorerOpenedTemporarilyForDrag && !keepExplorerOpen && !isExplorerCollapsed) {
    toggleFileExplorer(false);
  } else if (keepExplorerOpen && editorMode === 'split' && isExplorerCollapsed) {
    toggleFileExplorer(false);
  }
  explorerOpenedTemporarilyForDrag = false;
}

async function addDroppedFilesToProject(dataTransfer, targetPath = '', operationToken = null) {
  const token = operationToken ?? startImportOperation();
  const identityAtStart = projectIdentity;
  try {
    const records = await createRecordsFromDataTransfer(dataTransfer, targetPath);
    if (token !== importGeneration || identityAtStart !== projectIdentity) return 0;
    if (records.length === 0) {
      showToast(t('toast_no_valid_import'), 'error');
      return 0;
    }
    // createRecordsFromDataTransfer already materializes the requested target
    // path (including nested directory entries). Do not prepend it a second
    // time when committing the batch.
    addFilesToProject(records, '');
    const hasDirectory = Array.from(dataTransfer.items || []).some(item => item.webkitGetAsEntry?.()?.isDirectory);
    trackEvent('import_project', { source: hasDirectory ? 'folder' : 'file' });
    return records.length;
  } catch (error) {
    if (token === importGeneration && identityAtStart === projectIdentity) {
      console.error('Error añadiendo archivos soltados', error);
      showToast(t('toast_no_valid_import'), 'error');
    }
    return 0;
  }
}

function snapshotDataTransfer(dataTransfer) {
  const rawItems = Array.from(dataTransfer?.items || []);
  return {
    items: rawItems.map(item => {
      const entry = item.webkitGetAsEntry?.() || null;
      const file = item.getAsFile?.() || null;
      return {
        kind: item.kind,
        webkitGetAsEntry: () => entry,
        getAsFile: () => file
      };
    }),
    files: Array.from(dataTransfer?.files || [])
  };
}

async function importDroppedFilesGlobally(dataTransfer) {
  const token = startImportOperation();
  const items = Array.from(dataTransfer.items || []).filter(item => item.kind === 'file');
  const filesToDrop = Array.from(dataTransfer.files || []);
  const itemCount = Math.max(items.length, filesToDrop.length);

  if (itemCount > 1) {
    const records = await createRecordsFromDataTransfer(dataTransfer);
    if (records.length === 0) {
      showToast(t('toast_no_valid_import'), 'error');
      return { imported: false, project: false };
    }
    if (token !== importGeneration) return { imported: false, project: false };
    const imported = loadProjectFiles(
      records,
      t('toast_folder_imported', { count: records.length }),
      t('imported_project_name'),
      { importToken: token, source: items.some(item => item.webkitGetAsEntry?.()?.isDirectory) ? 'folder' : 'file' }
    );
    return { imported: imported, project: Boolean(imported) };
  }

  const item = items[0];
  const entry = item?.webkitGetAsEntry?.();
  if (entry?.isDirectory) {
    const imported = await importFolderEntry(entry, token);
    return { imported, project: imported };
  }

  const file = filesToDrop[0] || item?.getAsFile?.();
  if (!file) return { imported: false, project: false };
  const ext = getFileExtension(file.name);
  if (ext === 'zip') {
    const imported = await importFromZip(file, token);
    return { imported, project: imported };
  }
  if (ext === 'html' || ext === 'htm') {
    const imported = await importSingleHtmlFile(file, token);
    return { imported, project: false };
  }

  const added = await addDroppedFilesToProject(dataTransfer, '', token);
  if (added > 0) {
    const msgKey = added === 1 ? 'toast_file_added_to_project' : 'toast_files_added_to_project';
    showToast(`${added} ${t(msgKey)}`);
  }
  return { imported: added > 0, project: added > 0 };
}

// Global drop replaces/opens; file-tree handlers add through addDroppedFilesToProject().
function initDragAndDrop() {
  const container = document.querySelector('.app-container');
  const overlay = document.getElementById('drag-drop-overlay');
  if (!container || !overlay) return;

  window.addEventListener('dragenter', (event) => {
    if (!dataTransferHasFiles(event) || isInternalAppDrag(event)) return;
    event.preventDefault();
    externalFileDragDepth++;
    beginExternalFileDrag(event.dataTransfer, event.target);
  });

  window.addEventListener('dragover', (event) => {
    if (!dataTransferHasFiles(event) || isInternalAppDrag(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    beginExternalFileDrag(event.dataTransfer, event.target);
  });

  window.addEventListener('dragleave', (event) => {
    if (!dataTransferHasFiles(event) || isInternalAppDrag(event)) return;
    event.preventDefault();
    if (!event.relatedTarget) {
      finishExternalFileDrag();
      return;
    }
    externalFileDragDepth = Math.max(0, externalFileDragDepth - 1);
    if (externalFileDragDepth === 0) finishExternalFileDrag();
  });

  window.addEventListener('drop', async (event) => {
    if (!dataTransferHasFiles(event)) return;
    event.preventDefault();
    if (isInternalAppDrag(event) || event.target.closest?.('#file-explorer')) return;

    const payload = snapshotDataTransfer(event.dataTransfer);
    showDragDropLoading(t('drag_importing_title'));
    try {
      const result = await importDroppedFilesGlobally(payload);
      finishExternalFileDrag({ keepExplorerOpen: result.project });
    } catch (error) {
      console.error('Error importando archivos soltados', error);
      showToast(t('toast_no_valid_import'), 'error');
      finishExternalFileDrag();
    }
  });

  window.addEventListener('blur', () => {
    if (externalFileDragDepth > 0) finishExternalFileDrag();
  });
  document.addEventListener('dragend', () => finishExternalFileDrag());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && externalFileDragDepth > 0) finishExternalFileDrag();
  });
}

// Recursively traverse directory entries
function readDirectoryEntryEntries(dirEntry, path = '') {
  return new Promise((resolve, reject) => {
    const dirReader = dirEntry.createReader();
    const fileEntries = [];

    const readEntries = () => {
      dirReader.readEntries(async (entries) => {
        if (entries.length === 0) {
          resolve(fileEntries);
        } else {
          for (const entry of entries) {
            if (isIgnorableImportedPath(entry.name)) continue;

            const relativePath = path + entry.name;
            if (entry.isFile) {
              entry.relativePath = relativePath;
              fileEntries.push({ entry, relativePath, isDirectory: false });
            } else if (entry.isDirectory) {
              fileEntries.push({ entry, relativePath: `${relativePath}/`, isDirectory: true });
              try {
                const subEntries = await readDirectoryEntryEntries(entry, path + entry.name + '/');
                fileEntries.push(...subEntries);
              } catch (e) {
                void e;
              }
            }
          }
          readEntries();
        }
      }, reject);
    };
    readEntries();
  });
}

async function importFolderEntry(directoryEntry, operationToken = null) {
  const token = operationToken ?? startImportOperation();
  try {
    const fileEntries = await readDirectoryEntryEntries(directoryEntry);
    const newFiles = [];

    for (let i = 0; i < fileEntries.length; i++) {
      const fileEntry = fileEntries[i];
      if (fileEntry.isDirectory) {
        newFiles.push(createFolderRecord(fileEntry.relativePath));
        continue;
      }

      const browserFile = await new Promise((resolve, reject) => {
        fileEntry.entry.file(resolve, reject);
      });
      const record = await createRecordFromBrowserFile(browserFile, getParentPath(fileEntry.relativePath));
      record.name = normalizeProjectPath(fileEntry.relativePath);
      newFiles.push(record);
    }

    if (newFiles.length === 0) {
      showToast(t('toast_no_valid_import'), 'error');
      return false;
    }

    const folderName = directoryEntry.name;
    if (token !== importGeneration) return false;
    return loadProjectFiles(
      newFiles,
      t('toast_folder_imported', { count: newFiles.length }),
      folderName,
      { importToken: token, source: 'folder' }
    );
  } catch (err) {
    if (token === importGeneration) {
      void err;
      showToast(t('toast_folder_import_error'), 'error');
    }
    return false;
  }
}

function setImportModalTab(tabName) {
  const tabs = document.querySelectorAll('#modal-import [data-import-tab]');
  const localPanel = document.getElementById('panel-import-local');
  const githubPanel = document.getElementById('panel-import-github');
  const showGitHub = tabName === 'github';

  tabs.forEach(tab => {
    const active = tab.getAttribute('data-import-tab') === tabName;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  if (localPanel) localPanel.hidden = showGitHub;
  if (githubPanel) githubPanel.hidden = !showGitHub;
  if (showGitHub) {
    document.getElementById('github-import-input')?.focus({ preventScroll: true });
  }
}

function initImportExportOptions() {
  initModalCloseEvents();

  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.addEventListener('change', () => {
      if (langSelect.value) {
        trackEvent('change_language', { to: langSelect.selectedOptions[0]?.dataset.lang });
        window.location.href = langSelect.value;
      }
    });
  }

  document.querySelectorAll('#modal-import [data-import-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      setImportModalTab(tab.getAttribute('data-import-tab') || 'local');
    });
  });

  const btnImportFileOpt = document.getElementById('btn-import-file-opt');
  if (btnImportFileOpt) {
    btnImportFileOpt.addEventListener('click', () => {
      closeModal('modal-import');
      document.getElementById('file-input')?.click();
    });
  }

  const githubForm = document.getElementById('github-import-form');
  const githubInput = document.getElementById('github-import-input');
  const githubSubmitBtn = document.getElementById('btn-import-github-submit');
  if (githubForm && githubInput) {
    githubForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const rawValue = githubInput.value.trim();
      if (!rawValue) {
        githubInput.focus();
        return;
      }
      const btnLabel = githubSubmitBtn?.querySelector('span');
      if (githubSubmitBtn) githubSubmitBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = t('import_github_loading');
      try {
        const loaded = await loadProjectFromGitHub(rawValue);
        if (loaded) {
          githubInput.value = '';
          closeModal('modal-import');
        }
      } finally {
        if (githubSubmitBtn) githubSubmitBtn.disabled = false;
        if (btnLabel) btnLabel.textContent = t('import_github_btn');
      }
    });
  }

  const btnShare = document.getElementById('btn-share');
  if (btnShare) {
    btnShare.addEventListener('click', () => {
      void shareCurrentProject();
    });
  }

  // --- EXPORT MODAL BINDINGS ---
  const btnExportFolderOpt = document.getElementById('btn-export-folder-opt');
  if (btnExportFolderOpt) {
    btnExportFolderOpt.addEventListener('click', () => {
      exportToFolder();
    });
  }

  const btnExportZipOpt = document.getElementById('btn-export-zip-opt');
  if (btnExportZipOpt) {
    btnExportZipOpt.addEventListener('click', () => {
      exportToZip();
    });
  }

  const btnExportUnifiedOpt = document.getElementById('btn-export-unified-opt');
  if (btnExportUnifiedOpt) {
    btnExportUnifiedOpt.addEventListener('click', async () => {
      if (!editor) return;
      try {
        const code = await compileToUnifiedHTML();
        const blob = new Blob([code], { type: 'text/html;charset=utf-8' });
        const suffix = t('unified_export_suffix');
        const fullName = `${getExportBaseName()}${suffix}`;
        downloadBlob(blob, fullName);
        showToast(t('toast_unified_html_exported', { name: fullName }));
        closeModal('modal-export');
      } catch (err) {
        showToast(t('toast_unified_export_error'), 'error');
      }
    });
  }
}


// Theme Toggle (Dark / Light)
document.getElementById('btn-theme').addEventListener('click', () => {
  const htmlEl = document.documentElement;
  const currentTheme = htmlEl.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

  htmlEl.setAttribute('data-theme', newTheme);
  trackEvent('ui_action', { action: newTheme === 'dark' ? 'theme_dark' : 'theme_light' });
  writeStoredValue('theme', newTheme);

  // Update UI Text
  const themeLabel = document.querySelector('#btn-theme span');

  if (newTheme === 'dark') {
    themeLabel.textContent = t('sidebar_mode_dark');
    if (editor && monacoLoaded) {
      monaco.editor.setTheme('app-dark-theme');
    }
  } else {
    themeLabel.textContent = t('sidebar_mode_light');
    if (editor && monacoLoaded) {
      monaco.editor.setTheme('app-light-theme');
    }
  }

  if (previewIframe?.classList.contains('is-empty')) {
    lastPreviewCode = '';
    schedulePreviewUpdate({ force: true });
  }
});

// --- Client-Side Share (#p=...) & Preset Loading ---
const SHARE_URL_MAX_LENGTH = 24000;
const SHARE_BINARY_FILE_MAX_BYTES = 4096;
const SHARE_BINARY_TOTAL_MAX_BYTES = 8192;

function uint8ToBase64Url(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUint8(encoded) {
  const normalized = String(encoded || '').replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressTextDeflateRaw(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function decompressTextDeflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to a temporary textarea when Clipboard API permission is unavailable.
    }
  }
  try {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '-9999px';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    helper.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

function serializeCurrentProjectForShare() {
  if (editorMode === 'unified') {
    const content = getCurrentEditorDocumentText();
    if (!content.trim()) {
      return { errorKey: 'toast_share_empty' };
    }
    return {
      payload: {
        m: 'u',
        e: getExportBaseName(),
        f: content
      }
    };
  }

  const binaryFiles = files.filter(file => !file.isFolder && file.isBinary);
  let totalBinaryBytes = 0;
  for (const file of binaryFiles) {
    const fileSize = Number(file.size) || file.blob?.size || 0;
    totalBinaryBytes += fileSize;
    if (fileSize > SHARE_BINARY_FILE_MAX_BYTES || totalBinaryBytes > SHARE_BINARY_TOTAL_MAX_BYTES) {
      return { errorKey: 'toast_share_binary_too_large' };
    }
  }

  const textFiles = files.filter(file => !file.isFolder && !file.isBinary);
  if (textFiles.length === 0) {
    return { errorKey: 'toast_share_empty' };
  }

  const entries = textFiles.map(file => [file.name, getFileText(file)]);
  const entryFile = getEntryFile();
  return {
    payload: {
      m: 's',
      e: entryFile ? entryFile.name : textFiles[0].name,
      f: entries
    }
  };
}

async function shareCurrentProject() {
  if (typeof CompressionStream !== 'function') {
    showToast(t('toast_share_unsupported'), 'error');
    return false;
  }

  const serialized = serializeCurrentProjectForShare();
  if (serialized.errorKey) {
    showToast(t(serialized.errorKey), 'error');
    return false;
  }

  try {
    const json = JSON.stringify(serialized.payload);
    const compressed = await compressTextDeflateRaw(json);
    const encoded = uint8ToBase64Url(compressed);
    const shareUrl = new URL(window.location.href);
    shareUrl.hash = `p=${encoded}`;

    if (shareUrl.href.length > SHARE_URL_MAX_LENGTH) {
      showToast(t('toast_share_too_large'), 'error');
      return false;
    }

    trackEvent('share_url');
    const copied = await copyTextToClipboard(shareUrl.href);
    if (!copied) {
      showToast(t('toast_clipboard_error'), 'error');
      return false;
    }

    showToast(t('toast_share_copied'));
    return true;
  } catch (error) {
    console.warn('Share compression failed', error);
    showToast(t('toast_share_too_large'), 'error');
    return false;
  }
}

function applyLoadedProjectState({
  mode = 'unified',
  entry = '',
  filesList = [],
  unifiedContent = '',
  filenameStem = 'index'
} = {}) {
  const token = startImportOperation();
  if (!beginProjectReplacement(token)) return false;

  const wasRestoring = isRestoringHistory;
  isRestoringHistory = true;
  try {
    if (mode === 'split') {
      if (editorMode !== 'split') {
        switchEditorMode('split', false, { render: false });
      }
      disposeAllFileModels();

      files = filesList.map(normalizeFileRecord);
      normalizeProjectFiles();
      syncModelsForFiles();

      const normalizedEntry = normalizeProjectPath(entry || '');
      const requestedEntry = normalizedEntry
        ? files.find(file => !file.isFolder && file.name.toLowerCase() === normalizedEntry.toLowerCase())
        : null;
      selectedEntryFileId = requestedEntry && isHtmlFile(requestedEntry) ? requestedEntry.id : '';
      const entryFile = getEntryFile();
      if (entryFile && isHtmlFile(entryFile)) {
        selectedEntryFileId = entryFile.id;
      }

      collapseLargeProjectFolders(entryFile);
      const targetFile = entryFile || files.find(file => !file.isFolder && isEditableFile(file)) || files.find(file => !file.isFolder);
      if (targetFile) {
        openFileIds = [targetFile.id];
        openFile(targetFile.id, { autoCollapse: false });
      } else {
        openFileIds = [];
        activeFileId = '';
        if (monacoLoaded && editor) editor.setModel(null);
        else if (fallbackTextarea) {
          fallbackTextarea.value = '';
          fallbackLastKnownValue = '';
        }
        renderActiveFileSummary();
        renderFileExplorer();
        updateEditorPlaceholder();
      }

      const committedEntry = getEntryFile();
      lastPreviewCode = '';
      updatePreview({
        force: true,
        full: true,
        forceNavigation: true,
        reason: 'preset-or-share',
        targetPath: committedEntry?.name || ''
      });
    } else {
      if (editorMode !== 'unified') {
        switchEditorMode('unified', false, { render: false });
      }
      disposeAllFileModels();

      const cleanStem = String(filenameStem || 'index').trim().replace(/\.html?$/i, '') || 'index';
      const rootFolder = getProjectRootFolder();
      const content = String(unifiedContent || '');
      files = [
        createTextFileRecord(`${rootFolder}${cleanStem}.html`, content, { id: '1' })
      ];
      openFileIds = ['1'];
      activeFileId = '1';
      selectedEntryFileId = '1';
      cameFromSplitMode = false;

      if (monacoLoaded && unifiedModel) {
        unifiedModel.setValue(content);
        editor.setModel(unifiedModel);
        unifiedLastKnownContent = content;
      } else if (fallbackTextarea) {
        fallbackTextarea.value = content;
        fallbackLastKnownValue = content;
      }

      if (filenameInput) {
        filenameInput.value = cleanStem;
        adjustFilenameWidth();
      }
      updateFileNameExtension();
      updateEditorPlaceholder();
      lastPreviewCode = '';
      updatePreview({
        force: true,
        full: false,
        forceNavigation: true,
        reason: 'preset-or-share'
      });
    }
  } finally {
    isRestoringHistory = wasRestoring;
  }

  return true;
}

function applyPresetById(presetId) {
  const preset = typeof getPresetDefinition === 'function' ? getPresetDefinition(presetId) : null;
  if (!preset) return false;

  window.cancelPendingRecovery?.();
  if (preset.mode === 'split') {
    const prefix = preset.projectName ? `${preset.projectName}/` : '';
    const records = preset.files.map((item, idx) =>
      createTextFileRecord(`${prefix}${item.path}`, item.content, { id: String(idx + 1) })
    );
    return applyLoadedProjectState({
      mode: 'split',
      entry: `${prefix}${preset.entry}`,
      filesList: records
    });
  }

  return applyLoadedProjectState({
    mode: 'unified',
    unifiedContent: preset.html || '',
    filenameStem: preset.filename || 'index'
  });
}

async function loadSharedProjectFromHash(hash = window.location.hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#p=')) return false;
  window.cancelPendingRecovery?.();

  if (typeof DecompressionStream !== 'function') {
    showToast(t('toast_share_unsupported'), 'error');
    if (!previewLifecycle.committedGeneration) {
      updatePreview({ force: true, forceNavigation: true, reason: 'initial' });
    }
    return false;
  }

  const encoded = hash.slice(3).trim();
  if (!encoded) {
    showToast(t('toast_share_invalid'), 'error');
    if (!previewLifecycle.committedGeneration) {
      updatePreview({ force: true, forceNavigation: true, reason: 'initial' });
    }
    return false;
  }

  try {
    const bytes = base64UrlToUint8(encoded);
    const json = await decompressTextDeflateRaw(bytes);
    const payload = JSON.parse(json);

    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid shared payload');
    }

    if (payload.m === 'u' || payload.m === 'unified') {
      return await applyLoadedProjectState({
        mode: 'unified',
        unifiedContent: typeof payload.f === 'string' ? payload.f : '',
        filenameStem: typeof payload.e === 'string' ? payload.e : 'index'
      });
    }

    if ((payload.m === 's' || payload.m === 'split') && Array.isArray(payload.f)) {
      const records = [];
      let idx = 1;
      for (const item of payload.f) {
        if (!Array.isArray(item) || typeof item[0] !== 'string') continue;
        const cleanPath = normalizeProjectPath(item[0], { folder: item[1] === null });
        if (!cleanPath) continue;
        if (item[1] === null) {
          records.push(createFolderRecord(cleanPath, { id: String(idx++) }));
        } else {
          records.push(createTextFileRecord(cleanPath, String(item[1] ?? ''), { id: String(idx++) }));
        }
      }
      if (records.length === 0) {
        throw new Error('Empty shared project');
      }
      return await applyLoadedProjectState({
        mode: 'split',
        entry: typeof payload.e === 'string' ? payload.e : '',
        filesList: records
      });
    }

    throw new Error('Unsupported shared project mode');
  } catch (error) {
    console.warn('Failed to load shared project from hash', error);
    showToast(t('toast_share_invalid'), 'error');
    if (!previewLifecycle.committedGeneration) {
      updatePreview({ force: true, forceNavigation: true, reason: 'initial' });
    }
    return false;
  }
}

// --- Public GitHub Repository Loader (?github=...) ---
const GITHUB_MAX_FILES = 60;
const GITHUB_MAX_TOTAL_BYTES = 5 * 1024 * 1024;
const GITHUB_CONCURRENT_DOWNLOADS = 6;
const GITHUB_OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const GITHUB_REPO_RE = /^[A-Za-z0-9._-]+$/;
const GITHUB_IGNORED_DIRS = new Set(['.git', 'node_modules', '__macosx']);
const GITHUB_IGNORED_LOCKFILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'bun.lock',
  'composer.lock',
  'gemfile.lock',
  'cargo.lock',
  'poetry.lock',
  'pipfile.lock',
  'npm-shrinkwrap.json'
]);

function parseGitHubRepoSpec(rawInput) {
  let trimmed = String(rawInput || '').trim();
  if (!trimmed) return null;

  let pathString = trimmed;
  if (/^(?:https?:\/\/|www\.github\.com\/|github\.com\/)/i.test(trimmed)) {
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let parsedUrl;
    try {
      parsedUrl = new URL(normalizedUrl);
    } catch {
      return null;
    }
    const host = parsedUrl.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') return null;
    pathString = parsedUrl.pathname;
  } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return null;
  }

  const rawSegments = pathString.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (rawSegments.length < 2) return null;

  let owner;
  let repo;
  let rest;
  try {
    owner = decodeURIComponent(rawSegments[0]);
    repo = decodeURIComponent(rawSegments[1]).replace(/\.git$/i, '');
    rest = rawSegments.slice(2).map(seg => decodeURIComponent(seg));
  } catch {
    return null;
  }

  if (!GITHUB_OWNER_RE.test(owner)) return null;
  if (!GITHUB_REPO_RE.test(repo) || repo === '.' || repo === '..') return null;

  let branch = '';
  let subdir = '';
  if (rest.length > 0) {
    if (rest[0] === 'tree') {
      if (rest.length >= 2) {
        branch = rest[1];
        subdir = rest.slice(2).join('/');
      }
    } else if (rest[0] === 'blob') {
      if (rest.length >= 2) {
        branch = rest[1];
        const fileSegments = rest.slice(2);
        if (fileSegments.length > 1) {
          subdir = fileSegments.slice(0, -1).join('/');
        }
      }
    } else {
      branch = rest[0];
      subdir = rest.slice(1).join('/');
    }
  }

  const subdirParts = subdir ? subdir.split('/').filter(Boolean) : [];
  if (subdirParts.some(seg => seg === '.' || seg === '..' || /[\\?#]/.test(seg))) return null;
  if (branch && (branch === '.' || branch === '..' || /[\\?#]/.test(branch))) return null;

  return {
    owner,
    repo,
    branch,
    subdir: subdirParts.join('/')
  };
}

function isIgnorableGitHubPath(repoPath) {
  const normalized = String(repoPath || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || isIgnorableImportedPath(normalized)) return true;
  const parts = normalized.split('/').filter(Boolean);
  if (parts.some(seg => GITHUB_IGNORED_DIRS.has(seg.toLowerCase()))) return true;
  const basename = (parts[parts.length - 1] || '').toLowerCase();
  if (GITHUB_IGNORED_LOCKFILES.has(basename)) return true;
  return false;
}

function scoreGitHubCandidatePriority(relativePath) {
  const normalized = String(relativePath || '').toLowerCase();
  const parts = normalized.split('/').filter(Boolean);
  const basename = parts[parts.length - 1] || '';
  const depth = Math.max(0, parts.length - 1);
  let score = -depth * 20;
  if (basename === 'index.html' || basename === 'index.htm') score += 200;
  else if (basename.endsWith('.html') || basename.endsWith('.htm')) score += 120;
  else if (/\.(css|js|mjs|cjs|json|svg)$/.test(basename)) score += 60;
  return score;
}

function selectGitHubTreeEntries(treeEntries, subdir) {
  const subdirPrefix = subdir ? `${subdir.replace(/^\/+|\/+$/g, '')}/` : '';
  const candidates = [];

  for (const entry of treeEntries || []) {
    if (!entry || entry.type !== 'blob' || typeof entry.path !== 'string') continue;
    if (subdirPrefix && !entry.path.startsWith(subdirPrefix)) continue;
    const relativePath = subdirPrefix ? entry.path.slice(subdirPrefix.length) : entry.path;
    if (!relativePath || isIgnorableGitHubPath(entry.path) || isIgnorableGitHubPath(relativePath)) continue;
    if (typeof entry.size === 'number' && entry.size > GITHUB_MAX_TOTAL_BYTES) continue;
    candidates.push({
      repoPath: entry.path,
      relativePath,
      size: typeof entry.size === 'number' ? entry.size : 0
    });
  }

  if (candidates.length === 0) return { selected: [], wasLimited: false };

  const ordered = candidates.length > GITHUB_MAX_FILES
    ? [...candidates].sort((a, b) => scoreGitHubCandidatePriority(b.relativePath) - scoreGitHubCandidatePriority(a.relativePath))
    : candidates;

  const selected = [];
  let knownBytes = 0;
  let wasLimited = candidates.length > GITHUB_MAX_FILES;

  for (const item of ordered) {
    if (selected.length >= GITHUB_MAX_FILES) {
      wasLimited = true;
      break;
    }
    if (item.size > 0 && knownBytes + item.size > GITHUB_MAX_TOTAL_BYTES && selected.length > 0) {
      wasLimited = true;
      continue;
    }
    knownBytes += item.size;
    selected.push(item);
  }

  return { selected, wasLimited };
}

async function classifyGitHubApiFailure(response) {
  if (response.status === 429) return 'rate-limit';
  if (response.status === 403) {
    if (response.headers.get('x-ratelimit-remaining') === '0') return 'rate-limit';
    try {
      const data = await response.clone().json();
      if (/rate limit/i.test(data?.message || '')) return 'rate-limit';
    } catch {}
    return 'not-found';
  }
  if (response.status === 404 || response.status === 401) return 'not-found';
  return 'api-error';
}

function encodeRepoPathSegments(repoPath) {
  return String(repoPath || '').split('/').filter(Boolean).map(encodeURIComponent).join('/');
}

async function loadProjectFromGitHub(rawSpec) {
  const spec = parseGitHubRepoSpec(rawSpec);
  if (!spec) {
    showToast(t('toast_github_invalid'), 'error');
    if (!previewLifecycle.committedGeneration) {
      updatePreview({ force: true, forceNavigation: true, reason: 'initial' });
    }
    return false;
  }

  const token = startImportOperation();
  window.cancelPendingRecovery?.();

  try {
    let branch = spec.branch;
    const headers = { Accept: 'application/vnd.github+json' };

    if (!branch) {
      const repoUrl = `https://api.github.com/repos/${encodeURIComponent(spec.owner)}/${encodeURIComponent(spec.repo)}`;
      const repoRes = await fetch(repoUrl, { headers });
      if (token !== importGeneration) return false;
      if (!repoRes.ok) {
        const reason = await classifyGitHubApiFailure(repoRes);
        throw Object.assign(new Error(reason), { githubReason: reason });
      }
      const repoData = await repoRes.json();
      if (token !== importGeneration) return false;
      branch = repoData?.default_branch || 'main';
    }

    const treeUrl = `https://api.github.com/repos/${encodeURIComponent(spec.owner)}/${encodeURIComponent(spec.repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
    const treeRes = await fetch(treeUrl, { headers });
    if (token !== importGeneration) return false;
    if (!treeRes.ok) {
      const reason = await classifyGitHubApiFailure(treeRes);
      throw Object.assign(new Error(reason), { githubReason: reason });
    }
    const treeData = await treeRes.json();
    if (token !== importGeneration) return false;

    const { selected, wasLimited: selectionLimited } = selectGitHubTreeEntries(treeData?.tree, spec.subdir);
    if (selected.length === 0) {
      throw Object.assign(new Error('empty'), { githubReason: 'empty' });
    }

    let wasLimited = Boolean(treeData?.truncated) || selectionLimited;
    let totalBytes = 0;
    const downloaded = new Array(selected.length);
    let cursor = 0;

    async function downloadWorker() {
      while (cursor < selected.length) {
        if (token !== importGeneration) return;
        const index = cursor++;
        const item = selected[index];
        const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(spec.owner)}/${encodeURIComponent(spec.repo)}/${encodeURIComponent(branch)}/${encodeRepoPathSegments(item.repoPath)}`;
        const fileRes = await fetch(rawUrl);
        if (token !== importGeneration) return;
        if (!fileRes.ok) {
          if (fileRes.status === 429) {
            throw Object.assign(new Error('rate-limit'), { githubReason: 'rate-limit' });
          }
          continue;
        }
        const buffer = await fileRes.arrayBuffer();
        if (token !== importGeneration) return;
        if (totalBytes + buffer.byteLength > GITHUB_MAX_TOTAL_BYTES && totalBytes > 0) {
          wasLimited = true;
          continue;
        }
        totalBytes += buffer.byteLength;

        const fileId = createFileId('file');
        const order = nextFileOrder + index;
        if (isTextFilename(item.relativePath)) {
          const text = decodeTextFileBytes(new Uint8Array(buffer), item.relativePath);
          downloaded[index] = createTextFileRecord(item.relativePath, text, { id: fileId, order });
        } else {
          const mimeType = getMimeTypeForFilename(item.relativePath);
          downloaded[index] = createBinaryFileRecord(
            item.relativePath,
            new Blob([buffer], { type: mimeType }),
            { id: fileId, order, mimeType, size: buffer.byteLength }
          );
        }
      }
    }

    const workers = Array.from(
      { length: Math.min(GITHUB_CONCURRENT_DOWNLOADS, selected.length) },
      () => downloadWorker()
    );
    await Promise.all(workers);
    if (token !== importGeneration) return false;

    const records = downloaded.filter(Boolean);
    if (records.length === 0) {
      throw Object.assign(new Error('empty'), { githubReason: 'empty' });
    }

    const projectName = (spec.subdir ? spec.subdir.split('/').filter(Boolean).pop() : '') || spec.repo;
    const toastMessage = t(wasLimited ? 'toast_github_loaded_limited' : 'toast_github_loaded', { count: records.length });
    return Boolean(loadProjectFiles(records, toastMessage, projectName, { importToken: token, source: 'github' }));
  } catch (error) {
    if (token !== importGeneration) return false;
    const reason = error?.githubReason || 'api-error';
    const toastMap = {
      'rate-limit': 'toast_github_rate_limit',
      'not-found': 'toast_github_not_found',
      'empty': 'toast_github_empty',
      'invalid': 'toast_github_invalid'
    };
    showToast(t(toastMap[reason] || 'toast_github_error'), 'error');
    if (!previewLifecycle.committedGeneration) {
      updatePreview({ force: true, forceNavigation: true, reason: 'initial' });
    }
    return false;
  }
}

function initProjectFromEnvironment() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#p=')) {
    window.cancelPendingRecovery?.();
    void loadSharedProjectFromHash(hash);
    return true;
  }
  const githubParam = new URLSearchParams(window.location.search || '').get('github');
  if (githubParam && githubParam.trim()) {
    window.cancelPendingRecovery?.();
    void loadProjectFromGitHub(githubParam.trim());
    return true;
  }
  const presetId = document.documentElement.dataset.preset || '';
  if (presetId) {
    window.cancelPendingRecovery?.();
    return Boolean(applyPresetById(presetId));
  }
  return false;
}

window.addEventListener('hashchange', () => {
  if (window.location.hash.startsWith('#p=')) {
    void loadSharedProjectFromHash(window.location.hash);
  }
});
