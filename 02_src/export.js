// export.js — exportaciones Excel/CSV

function getCmsIg() {
  let cmsIg = "";
  for (const item of filteredItems) {
    if (item["CMS IG"]) {
      cmsIg = item["CMS IG"];
      break;
    }
  }
  // Sanitizar para nombre de archivo
  return String(cmsIg).replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, "_").trim();
}

// 1. EXPORTAR SOLO "Atributos"

document.getElementById('exportAtributosBtn')?.addEventListener('click', function() {
  const cmsIg = getCmsIg();

  // ============== Hoja "Atributos" ==============
  const cmsSet = new Set();
  filteredItems.forEach(item => {
    if (item["CMS IG"]) cmsSet.add(item["CMS IG"]);
  });
  const attributes = [];
  document.querySelectorAll('.filter-order-input').forEach(input => {
    const attr = input.getAttribute('data-attribute');
    if (attr) attributes.push(attr);
  });
  const data = [];
  cmsSet.forEach(cmsIgVal => {
    attributes.forEach(attr => {
      const filtroInput = document.querySelector(`.filter-order-input[data-attribute="${attr}"]`);
      const catInput = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
      const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]`);
      data.push({
        "CMS IG": cmsIgVal,          
        "Atributo": attr,
        "Filtros": filtroInput ? (filtroInput.value || "") : "",
        "Web": webInput ? (webInput.value || "") : "",
        "Cat": catInput ? (catInput.value || "") : ""
      });
    });
  });

  const atributosCols = ["CMS IG", "Atributo", "Filtros", "Web", "Cat"];
  const wsAtributos = XLSX.utils.json_to_sheet(data.length ? data : [{}], { header: atributosCols });
  XLSX.utils.sheet_add_aoa(wsAtributos, [atributosCols], { origin: "A1" });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsAtributos, "Atributos");
  XLSX.writeFile(wb, `${cmsIg}_Atributos.xlsx`);
});

// 2. EXPORTAR SOLO "Orden Grupos"

document.getElementById('exportOrdenGruposBtn')?.addEventListener('click', function() {
  const cmsIg = getCmsIg();

  // ============== Hoja "Orden Grupos" ==============
  const originalOrderByGroup = {};
  filteredItems.forEach(item => {
    const igidStr = String(item["IG ID"]);
    if (!originalOrderByGroup[igidStr]) originalOrderByGroup[igidStr] = [];
    originalOrderByGroup[igidStr].push(item.SKU);
  });
  const ordenExportData = [];
  if (typeof groupOrderMap.entries === "function") {
    for (const [igid, currentOrder] of groupOrderMap.entries()) {
      const igidStr = String(igid);
      if (igidStr.startsWith('merged-')) continue;
      if (!Array.isArray(currentOrder)) continue;
      const originalOrder = originalOrderByGroup[igidStr] || [];
      const changed = originalOrder.length === currentOrder.length &&
        originalOrder.some((sku, idx) => sku !== currentOrder[idx]);
      if (!changed) continue;
let groupObj = objectData.find(o => String(o.SKU) === igidStr);
if (!groupObj) {
  groupObj = objectData.find(o => String(o["IG ID"]) === igidStr);
}
      const titulo = groupObj && groupObj.name ? groupObj.name : "";
      currentOrder.forEach(sku => {
        ordenExportData.push({
          "IG ID": igidStr,
          "titulo": titulo,
          "Sku": sku
        });
      });
    }
  }
  const ordenCols = ["IG ID", "titulo", "Sku"];
  const wsOrden = XLSX.utils.json_to_sheet(ordenExportData.length ? ordenExportData : [{}], { header: ordenCols });
  XLSX.utils.sheet_add_aoa(wsOrden, [ordenCols], { origin: "A1" });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsOrden, "Orden Grupos");
  XLSX.writeFile(wb, `${cmsIg}_OrdenGrupos.xlsx`);
});

// 3. EXPORTAR SOLO "Merged"

document.getElementById('exportMergedBtn')?.addEventListener('click', function() {
  const cmsIg = getCmsIg();

  // ============== Hoja "Merged" ==============
  const mergedExportData = [];
  if (typeof groupOrderMap.entries === "function") {
    for (const [igid, currentOrder] of groupOrderMap.entries()) {
      const igidStr = String(igid);
let groupObj = objectData.find(o => String(o.SKU) === igidStr);
if (!groupObj) {
  groupObj = objectData.find(o => String(o["IG ID"]) === igidStr);
}      const hasItems = filteredItems.some(item => String(item["IG ID"]) === igidStr);
      if (!igidStr.startsWith('merged-') || !groupObj || !hasItems) continue;
      if (!Array.isArray(currentOrder)) continue;
      let titulo = "";
      const titleInput = document.querySelector(`.group-container[data-group-id="${igidStr}"] .group-title-input`);
      if (titleInput && titleInput.value) {
        titulo = titleInput.value;
      } else {
        titulo = groupObj.name || "";
      }
      let detalles = "";
      const detailsInput = document.querySelector(`.group-container[data-group-id="${igidStr}"] .merged-group-textarea`);
      if (detailsInput && detailsInput.value) {
        detalles = detailsInput.value.trim();
      } else {
        detalles =
          groupObj.details ||
          groupObj.detalles ||
          groupObj.ventajas ||
          groupObj.descripcion ||
          "";
      }
      currentOrder.forEach(sku => {
        const item = filteredItems.find(i => i.SKU === sku && String(i["IG ID"]) === igidStr);
        const originalIGID = item?.__originalIGID || item?.["Original IG ID"] || "";
        mergedExportData.push({
          "ID": igidStr.replace('merged-', ''),
          "IG ID Original": originalIGID,
          "titulo": titulo,
          "Detalles": detalles,
          "Sku": sku
        });
      });
    }
  }
  const mergedCols = ["ID", "IG ID Original", "titulo", "Detalles", "Sku"];
  const wsMerged = XLSX.utils.json_to_sheet(mergedExportData.length ? mergedExportData : [{}], { header: mergedCols });
  XLSX.utils.sheet_add_aoa(wsMerged, [mergedCols], { origin: "A1" });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsMerged, "Merged");
  XLSX.writeFile(wb, `${cmsIg}_Merged.xlsx`);
});

// 4. EXPORTAR SOLO "Valores Nuevos"

document.getElementById('exportValoresNuevosBtn')?.addEventListener('click', function() {
  const cmsIg = getCmsIg();

  // ============== Hoja "Valores Nuevos" ==============
  const originalMap = Object.fromEntries(objectDataOriginal.map(o => [o.SKU, o]));
  const allAttrsChanged = new Set();
  const changedByUser = {};

  objectData.forEach(obj => {
    const sku = obj.SKU;
    const original = originalMap[sku] || {};
    const changes = {};

    Object.keys(obj).forEach(attr => {
      if (attr === "SKU" || excludedAttributes.has(attr)) return;
      const oldVal = (original[attr] || "").toString().trim();
      const newVal = (obj[attr] || "").toString().trim();

      if (oldVal !== newVal) {
        changes[attr] = (oldVal && !newVal) ? '<NULL>' : newVal;
        allAttrsChanged.add(attr);
      }
    });

    if (Object.keys(changes).length > 0) {
      changedByUser[sku] = changes;
    }
  });

  const validKeys = new Set(
    Object.keys(objectDataOriginal[0] || {}).filter(k => k !== "SKU" && !excludedAttributes.has(k))
  );
  const safeAttrsChanged = Array.from(allAttrsChanged).filter(attr => validKeys.has(attr));
  const valoresCols = ["SKU", ...safeAttrsChanged];

  const valoresExport = [];
  Object.entries(changedByUser).forEach(([sku, attrs]) => {
    const row = { "SKU": sku };
    valoresCols.slice(1).forEach(attr => {
      row[attr] = attrs[attr] || "";
    });
    valoresExport.push(row);
  });

  const wsValores = XLSX.utils.json_to_sheet(
    valoresExport.length ? valoresExport : [{}],
    { header: valoresCols.length > 1 ? valoresCols : ["SKU"] }
  );
  XLSX.utils.sheet_add_aoa(wsValores, [valoresCols.length > 1 ? valoresCols : ["SKU"]], { origin: "A1" });

  // ============== Hoja "Valores Nuevos Grupos" ==============
  const valoresNuevosGrupos = [];
  const grupoCols = ["IG ID", "titulo", "detalles"];

  groupOrderMap.forEach((currentOrder, igid) => {
    const igidStr = String(igid);
let groupObj = objectData.find(o => String(o.SKU) === igidStr);
if (!groupObj) {
  groupObj = objectData.find(o => String(o["IG ID"]) === igidStr);
}    const originalObj = (window.originalGroupData || []).find(o => String(o.SKU) === igidStr) || {};

    // Valores actuales
    const titulo = (groupObj && groupObj.name ? groupObj.name : "").trim();
    const detalles = (groupObj && groupObj.details ? groupObj.details : "").trim();

    // Valores originales
    const originalTitulo = (originalObj && originalObj.name ? originalObj.name : "").trim();
    const originalDetalles = (originalObj && originalObj.details ? originalObj.details : "").trim();

    // Solo exporta si cambió alguno
    if (titulo !== originalTitulo || detalles !== originalDetalles) {
      valoresNuevosGrupos.push({
        "IG ID": igidStr,
        "titulo": titulo,
        "detalles": detalles
      });
    }
  });

  const wsValoresNuevosGrupos = XLSX.utils.json_to_sheet(
    valoresNuevosGrupos.length ? valoresNuevosGrupos : [{}],
    { header: grupoCols }
  );
  XLSX.utils.sheet_add_aoa(wsValoresNuevosGrupos, [grupoCols], { origin: "A1" });

  // ========== Construcción y descarga del archivo ==========
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsValores, "Valores Nuevos");
  XLSX.utils.book_append_sheet(wb, wsValoresNuevosGrupos, "Valores Nuevos Grupos");
  XLSX.writeFile(wb, `${cmsIg}_ValoresNuevos.xlsx`);
});

function exportAllDataCustom() {
  const cmsIg = getCmsIg();

  // ===== 1. Hoja "Atributos" =====
  const atributosCols = ["CMS IG", "Atributo", "Filtros", "Web", "Cat", "enable_table_view"];
  const viewDropdown = document.getElementById("viewModeDropdown");
  const currentViewValue = viewDropdown ? viewDropdown.value : "";

  // Detectar cambios en los valores de atributos
  let hasChanges = false;
  const cmsSet = new Set(filteredItems.map(item => item["CMS IG"]).filter(Boolean));
  const attributes = [];
  document.querySelectorAll('.filter-order-input').forEach(input => {
    const attr = input.getAttribute('data-attribute');
    if (attr) attributes.push(attr);
  });

  // Compara valores actuales vs originales
  for (const cmsIgVal of cmsSet) {
    for (const attr of attributes) {
      const filtroInput = document.querySelector(`.filter-order-input[data-attribute="${attr}"]`);
      const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]`);

      // Busca el valor original en filteredItemsOriginalStats
      const originalItem = (window.filteredItemsOriginalStats || []).find(item => item["CMS IG"] === cmsIgVal);
      const origFiltro = originalItem ? (originalItem[attr + "_filtros"] || "") : "";
      const origWeb = originalItem ? (originalItem[attr + "_web"] || "") : "";

      // Compara con el valor actual (IGNORA CAT)
      const currFiltro = filtroInput ? (filtroInput.value || "") : "";
      const currWeb = webInput ? (webInput.value || "") : "";

      if (origFiltro !== currFiltro || origWeb !== currWeb) {
        hasChanges = true;
        break;
      }
    }
    if (hasChanges) break;
  }

  // Si hay cambios, pregunta al usuario
  if (hasChanges) {
    showExportChangesModal(
      () => { exportAllDataCustomCore(false, cmsSet, attributes, atributosCols, currentViewValue, cmsIg); },
      () => { exportAllDataCustomCore(true, cmsSet, attributes, atributosCols, currentViewValue, cmsIg); },
      () => {}
    );
    return;
  }
  exportAllDataCustomCore(false, cmsSet, attributes, atributosCols, currentViewValue, cmsIg);
}

function exportAllData() {
  // Usa el CMS actual para los nombres de archivo
  const cmsIg = getCmsIg();
  const excelFilename = `${cmsIg}_FilteredItems.xlsx`;
  const csvFilename = `${cmsIg}_ObjectData.csv`;

  // 1. Exportar el Excel con los datos modificados
  const wb = XLSX.utils.book_new();
  Object.keys(originalExcelSheets).forEach(sheetName => {
    let sheetData = [];
    let sheetHeader = originalExcelSheets[sheetName].header;

    if (sheetName === "data") {
      // Agrupa por grupo
      const grouped = {};
      filteredItems.forEach(item => {
        const groupId = String(item["IG ID"]);
        if (!grouped[groupId]) grouped[groupId] = [];
        grouped[groupId].push(item);
      });

      // Orden visual según groupOrderMap
      let ordered = [];
      Object.keys(grouped).forEach(groupId => {
        const groupItems = grouped[groupId];
        const skusOrder = groupOrderMap.get(groupId) || groupItems.map(i => i.SKU);
        const groupOrdered = skusOrder
          .map(sku => groupItems.find(i => String(i.SKU) === String(sku)))
          .filter(Boolean);
        ordered = ordered.concat(groupOrdered);
      });

      // Calcula el orden de atributos Cat
      const catOrderInputs = Array.from(document.querySelectorAll('.order-cat-input'));
      const catOrderArr = catOrderInputs
        .map(input => ({
          attribute: input.getAttribute('data-attribute'),
          value: parseInt(input.value)
        }))
        .filter(input => input.value > 0 && input.attribute)
        .sort((a, b) => a.value - b.value);
      const catOrderAttributes = catOrderArr.map(x => x.attribute);
      const catOrderString = catOrderAttributes.join(',');

      // Asegura que el header tenga la columna
      if (!sheetHeader.includes('table_attributes_cat')) {
        sheetHeader.push('table_attributes_cat');
      }
      // NUEVO: agrega la columna IG ID Original si no existe
      if (!sheetHeader.includes('IG ID Original')) {
        sheetHeader.push('IG ID Original');
      }

      // Ahora usa el header original y el orden correcto
      sheetData = ordered.map(item => {
        const row = {};
        sheetHeader.forEach(col => row[col] = item[col] ?? "");
        row['table_attributes_cat'] = catOrderString;
        // NUEVO: agrega IG ID Original si existe
        row['IG ID Original'] = item.__originalIGID || item["IG ID Original"] || "";
        return row;
      });
    }
    else if (sheetName === "category-data") {
      sheetData = categoryData.map(item => {
        const row = {};
        sheetHeader.forEach(col => row[col] = item[col] ?? "");
        return row;
      });
    }
    else {
      sheetData = originalExcelSheets[sheetName].data;
    }

    // Header primero SIEMPRE
    const ws = XLSX.utils.json_to_sheet(sheetData, { header: sheetHeader });
    XLSX.utils.sheet_add_aoa(ws, [sheetHeader], { origin: "A1" });
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });


// ...existing code...
// Exportar hoja "Atributos" (stats)
const atributosCols = ["CMS IG", "Atributo", "Filtros", "Web", "Cat"];
const atributosData = [];
const cmsSet = new Set(filteredItems.map(item => item["CMS IG"]).filter(Boolean));
const attributes = [];
document.querySelectorAll('.filter-order-input').forEach(input => {
  const attr = input.getAttribute('data-attribute');
  if (attr) attributes.push(attr);
});
cmsSet.forEach(cmsIgVal => {
  attributes.forEach(attr => {
    const filtroInput = document.querySelector(`.filter-order-input[data-attribute="${attr}"]`);
    const catInput = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
    const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]`);
    atributosData.push({
      "CMS IG": cmsIgVal,
      "Atributo": attr,
      "Filtros": filtroInput ? (filtroInput.value || "") : "",
      "Web": webInput ? (webInput.value || "") : "",
      "Cat": catInput ? (catInput.value || "") : ""
    });
  });
});
const wsAtributos = XLSX.utils.json_to_sheet(atributosData.length ? atributosData : [{}], { header: atributosCols });
XLSX.utils.sheet_add_aoa(wsAtributos, [atributosCols], { origin: "A1" });
XLSX.utils.book_append_sheet(wb, wsAtributos, "Atributos");
// ...existing code...


  // 2. Exportar hoja "Orden Grupos" con el orden visual actual
  const ordenGruposData = [];
  groupOrderMap.forEach((skuList, groupId) => {
    ordenGruposData.push({
      "IG ID": groupId,
      "Orden SKUs": skuList.join(",")
    });
  });
  const wsOrdenGrupos = XLSX.utils.json_to_sheet(ordenGruposData, { header: ["IG ID", "Orden SKUs"] });
  XLSX.utils.book_append_sheet(wb, wsOrdenGrupos, "Orden Grupos");

  // 3. Guardar el Excel con el nombre personalizado
  XLSX.writeFile(wb, excelFilename);

  // 3. Exportar el CSV de objectData (modificado)
  if (objectData.length && originalCsvHeader.length) {
    // Incluye también los grupos NUEVOS (merged) en el CSV
    let mergedGroupsArr = [];
    if (typeof mergedGroups !== "undefined" && mergedGroups.size > 0) {
      for (const [mergedId, mergedGroupData] of mergedGroups.entries()) {
        let groupObj = objectData.find(o => String(o.SKU) === mergedId);
        // Intenta obtener los detalles guardados o generados dinámicamente
        let detallesGrupo = "";
        if (typeof getMergedGroupDetails === "function") {
          detallesGrupo = getMergedGroupDetails(mergedId);
        }
        // Si no hay detalles guardados, genera el texto por default al unir grupos
        if (!detallesGrupo) {
          if (mergedGroupData && mergedGroupData.originalGroups && mergedGroupData.items) {
            detallesGrupo = "";
            mergedGroupData.originalGroups.forEach(originalGroupId => {
              const originalGroupInfo = objectData.find(o => o.SKU === originalGroupId) || {};
              detallesGrupo += `${originalGroupId}, ${originalGroupInfo.name || ""}, ${originalGroupInfo.brand_logo || ""}\n`;
              const fields = ['ventajas', 'aplicaciones', 'especificaciones', 'incluye'];
              fields.forEach(field => {
                if (originalGroupInfo[field]) {
                  let fieldValue = originalGroupInfo[field]
                    .replace(/<special[^>]*>|<\/special>|<strong>|<\/strong>/gi, '')
                    .replace(/<br\s*\/?>|<\/br>/gi, '\n');
                  detallesGrupo += `${field.charAt(0).toUpperCase() + field.slice(1)}:\n${fieldValue}\n\n`;
                }
              });
              detallesGrupo += "--------------------\n\n";
            });
            detallesGrupo = detallesGrupo.trim();
          }
        }
        if (!groupObj) {
          const firstItem = mergedGroupData.items && mergedGroupData.items[0] ? mergedGroupData.items[0] : {};
          groupObj = {
            SKU: mergedId,
            name: mergedGroupData.name || firstItem.name || "",
            marca: firstItem.marca || "",
            imagen: firstItem.imagen || firstItem.image || "",
            "IG ID": mergedId,
            ventajas: detallesGrupo,
            aplicaciones: "",
            especificaciones: "",
            incluye: ""
          };
          originalCsvHeader.forEach(col => {
            if (!(col in groupObj) && col in firstItem) groupObj[col] = firstItem[col];
          });
        } else {
          groupObj.ventajas = detallesGrupo;
          groupObj.aplicaciones = "";
          groupObj.especificaciones = "";
          groupObj.incluye = "";
        }
        mergedGroupsArr.push(groupObj);
      }
    }

    // Combina los objetos normales y los merged
    const allObjectsToExport = [...objectData, ...mergedGroupsArr];

    // ---- BLOQUE CORREGIDO PARA TÍTULO Y VENTAJAS ----
    const csvRows = allObjectsToExport.map(obj => {
      const row = {};
      originalCsvHeader.forEach(col => {
        // Sobrescribe "name" o "titulo" si existe, con el valor editado
        if (col === "name" || col === "titulo") {
          row[col] = obj.name || "";
        }
        // Sobrescribe "ventajas" con details si existe, y limpia otros si hubo edición
        else if (col === "ventajas") {
          if (typeof obj.details === "string" && obj.details.trim() !== "") {
            row[col] = obj.details;
          } else {
            row[col] = obj.ventajas || "";
          }
        }
        // Si hubo edición de detalles, limpia aplicaciones, especificaciones, incluye
        else if ((col === "aplicaciones" || col === "especificaciones" || col === "incluye")) {
          if (typeof obj.details === "string" && obj.details.trim() !== "") {
            row[col] = "";
          } else {
            row[col] = obj[col] || "";
          }
        }
        // El resto igual
        else {
          row[col] = obj[col] ?? "";
        }
      });
      return row;
    });
    // ---- FIN BLOQUE CORREGIDO ----

    const csv = Papa.unparse(csvRows, { columns: originalCsvHeader });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = csvFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

function showExportChangesModal(onExportNew, onExportOriginal, onCancel) {
  // Si ya existe, elimínalo primero
  const prev = document.getElementById('exportChangesModal');
  if (prev) prev.remove();

  const modal = document.createElement('div');
  modal.id = 'exportChangesModal';
  modal.style.display = 'block';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Cambios detectados</h3>
        <button type="button" class="app-modal-close" id="exportCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div>
          El orden de los atributos ha cambiado.<br>
          ¿Qué versión quieres exportar?
        </div>
      </div>
      <div class="app-modal-footer">
        <button id="exportNewBtn" class="btn btn-primary btn-sm">Nuevos</button>
        <button id="exportOriginalBtn" class="btn btn-outline-primary btn-sm">Originales</button>
        <button id="exportCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  if (typeof ensureAppModalCss === "function") ensureAppModalCss();

  document.getElementById('exportNewBtn').onclick = () => { modal.remove(); onExportNew(); };
  document.getElementById('exportOriginalBtn').onclick = () => { modal.remove(); onExportOriginal(); };
  const cancelExport = () => { modal.remove(); if (onCancel) onCancel(); };
  document.getElementById('exportCancelBtn').onclick = cancelExport;
  document.getElementById('exportCloseBtn').onclick = cancelExport;
}

function exportAllDataCustomCore(useOriginals, cmsSet, attributes, atributosCols, currentViewValue, cmsIg) {
  const wb = XLSX.utils.book_new();

  // ===== 1. Hoja "Atributos" =====
  const atributosData = [];
  cmsSet.forEach(cmsIgVal => {
    attributes.forEach(attr => {
      let filtroVal, webVal, catVal;
      if (useOriginals) {
        // Busca en filteredItemsOriginalStats
        const originalItem = (window.filteredItemsOriginalStats || []).find(item => item["CMS IG"] === cmsIgVal);
        filtroVal = originalItem ? (originalItem[attr + "_filtros"] || "") : "";
        webVal = originalItem ? (originalItem[attr + "_web"] || "") : "";
        catVal = originalItem ? (originalItem[attr + "_cat"] || "") : "";
      } else {
        // Toma los valores actuales de los inputs
        const filtroInput = document.querySelector(`.filter-order-input[data-attribute="${attr}"]`);
        const catInput = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
        const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]`);
        filtroVal = filtroInput ? (filtroInput.value || "") : "";
        webVal = webInput ? (webInput.value || "") : "";
        catVal = catInput ? (catInput.value || "") : "";
      }
      atributosData.push({
        "CMS IG": cmsIgVal,
        "Atributo": attr,
        "Filtros": filtroVal,
        "Web": webVal,
        "Cat": catVal,
        "enable_table_view": currentViewValue
      });
    });
  });

  const wsAtributos = XLSX.utils.json_to_sheet(atributosData.length ? atributosData : [{}], { header: atributosCols });
  XLSX.utils.sheet_add_aoa(wsAtributos, [atributosCols], { origin: "A1" });
  XLSX.utils.book_append_sheet(wb, wsAtributos, "Atributos");

  // ===== 2. Hoja "Orden Grupos" =====
  const originalOrderByGroup = {};
  filteredItems.forEach(item => {
    const igidStr = String(item["IG ID"]);
    if (!originalOrderByGroup[igidStr]) originalOrderByGroup[igidStr] = [];
    originalOrderByGroup[igidStr].push(item.SKU);
  });
  const ordenExportData = [];
  if (typeof groupOrderMap.entries === "function") {
    for (const [igid, currentOrder] of groupOrderMap.entries()) {
      const igidStr = String(igid);
      if (igidStr.startsWith('merged-')) continue;
      if (!Array.isArray(currentOrder)) continue;
      const originalOrder = originalOrderByGroup[igidStr] || [];
      const changed = originalOrder.length === currentOrder.length &&
        originalOrder.some((sku, idx) => sku !== currentOrder[idx]);
      if (!changed) continue;
      let groupObj = objectData.find(o => String(o.SKU) === igidStr);
      if (!groupObj) {
        groupObj = objectData.find(o => String(o["IG ID"]) === igidStr);
      }
      const titulo = groupObj && groupObj.name ? groupObj.name : "";
      currentOrder.forEach(sku => {
        ordenExportData.push({
          "IG ID": igidStr,
          "titulo": titulo,
          "Sku": sku
        });
      });
    }
  }
  const ordenCols = ["IG ID", "titulo", "Sku"];
  const wsOrden = XLSX.utils.json_to_sheet(ordenExportData.length ? ordenExportData : [{}], { header: ordenCols });
  XLSX.utils.sheet_add_aoa(wsOrden, [ordenCols], { origin: "A1" });
  XLSX.utils.book_append_sheet(wb, wsOrden, "Orden Grupos");

  // ===== 3. Hoja "Merged" =====
  const mergedExportData = [];
  if (typeof groupOrderMap.entries === "function") {
    for (const [igid, currentOrder] of groupOrderMap.entries()) {
      const igidStr = String(igid);
      let groupObj = objectData.find(o => String(o.SKU) === igidStr);
      if (!groupObj) {
        groupObj = objectData.find(o => String(o["IG ID"]) === igidStr);
      }
      const hasItems = filteredItems.some(item => String(item["IG ID"]) === igidStr);
      if (!groupObj || !hasItems || !Array.isArray(currentOrder)) continue;
      let titulo = "";
      const titleInput = document.querySelector(`.group-container[data-group-id="${igidStr}"] .group-title-input`);
      if (titleInput && titleInput.value) {
        titulo = titleInput.value;
      } else {
        titulo = groupObj.name || "";
      }
      let detalles = "";
      const detailsInput = document.querySelector(`.group-container[data-group-id="${igidStr}"] .merged-group-textarea`);
      if (detailsInput && detailsInput.value) {
        detalles = detailsInput.value.trim();
      } else {
        detalles =
          groupObj.details ||
          groupObj.detalles ||
          groupObj.ventajas ||
          groupObj.descripcion ||
          "";
      }
      currentOrder.forEach(sku => {
        const item = filteredItems.find(i => i.SKU === sku && String(i["IG ID"]) === igidStr);
        const originalIGID = item?.__originalIGID || item?.["Original IG ID"] || "";
        mergedExportData.push({
          "ID": igidStr,
          "IG ID Original": originalIGID,
          "titulo": titulo,
          "Detalles": detalles,
          "Sku": sku
        });
      });
    }
  }
  const mergedCols = ["ID", "IG ID Original", "titulo", "Detalles", "Sku"];
  const wsMerged = XLSX.utils.json_to_sheet(mergedExportData.length ? mergedExportData : [{}], { header: mergedCols });
  XLSX.utils.sheet_add_aoa(wsMerged, [mergedCols], { origin: "A1" });
  XLSX.utils.book_append_sheet(wb, wsMerged, "Merged");

  // ===== 4. Hoja "Valores Nuevos" =====
  const originalMap = Object.fromEntries(objectDataOriginal.map(o => [o.SKU, o]));
  const allAttrsChanged = new Set();
  const changedByUser = {};

  objectData.forEach(obj => {
    const sku = obj.SKU;
    const original = originalMap[sku] || {};
    const changes = {};

    Object.keys(obj).forEach(attr => {
      if (attr === "SKU" || excludedAttributes.has(attr)) return;
      const oldVal = (original[attr] || "").toString().trim();
      const newVal = (obj[attr] || "").toString().trim();

      if (oldVal !== newVal) {
        changes[attr] = (oldVal && !newVal) ? '<NULL>' : newVal;
        allAttrsChanged.add(attr);
      }
    });

    if (Object.keys(changes).length > 0) {
      changedByUser[sku] = changes;
    }
  });

  const validKeys = new Set(
    Object.keys(objectDataOriginal[0] || {}).filter(k => k !== "SKU" && !excludedAttributes.has(k))
  );
  const safeAttrsChanged = Array.from(allAttrsChanged).filter(attr => validKeys.has(attr));
  const valoresCols = ["SKU", ...safeAttrsChanged];

  const valoresExport = [];
  Object.entries(changedByUser).forEach(([sku, attrs]) => {
    const row = { "SKU": sku };
    valoresCols.slice(1).forEach(attr => {
      row[attr] = attrs[attr] || "";
    });
    valoresExport.push(row);
  });

  const wsValores = XLSX.utils.json_to_sheet(
    valoresExport.length ? valoresExport : [{}],
    { header: valoresCols.length > 1 ? valoresCols : ["SKU"] }
  );
  XLSX.utils.sheet_add_aoa(wsValores, [valoresCols.length > 1 ? valoresCols : ["SKU"]], { origin: "A1" });
  XLSX.utils.book_append_sheet(wb, wsValores, "Valores Nuevos");

  // ===== 5. Hoja "Valores Nuevos Grupos" =====
  const valoresNuevosGrupos = [];
  const grupoCols = ["IG ID", "titulo", "detalles"];

  groupOrderMap.forEach((currentOrder, igid) => {
    const igidStr = String(igid);
    let groupObj = objectData.find(o => String(o.SKU) === igidStr);
    if (!groupObj) {
      groupObj = objectData.find(o => String(o["IG ID"]) === igidStr);
    }
    const originalObj = (window.originalGroupData || []).find(o => String(o.SKU) === igidStr) || {};

    // Valores actuales
    const titulo = (groupObj && groupObj.name ? groupObj.name : "").trim();
    const detalles = (groupObj && groupObj.details ? groupObj.details : "").trim();

    // Valores originales
    const originalTitulo = (originalObj && originalObj.name ? originalObj.name : "").trim();
    const originalDetalles = (originalObj && originalObj.details ? originalObj.details : "").trim();

    // Solo exporta si cambió alguno
    if (titulo !== originalTitulo || detalles !== originalDetalles) {
      valoresNuevosGrupos.push({
        "IG ID": igidStr,
        "titulo": titulo,
        "detalles": detalles
      });
    }
  });

  const wsValoresNuevosGrupos = XLSX.utils.json_to_sheet(
    valoresNuevosGrupos.length ? valoresNuevosGrupos : [{}],
    { header: grupoCols }
  );
  XLSX.utils.sheet_add_aoa(wsValoresNuevosGrupos, [grupoCols], { origin: "A1" });
  XLSX.utils.book_append_sheet(wb, wsValoresNuevosGrupos, "Valores Nuevos Grupos");

  // ===== 6. Hoja "reglas" =====
  const agruparAttrs = (viewToolbarPreview && viewToolbarPreview.groupByAttrs) || [];
  const ordenAttrs = (viewToolbarPreview && viewToolbarPreview.sortSelected) || [];
  const reglasRowCount = Math.max(agruparAttrs.length, ordenAttrs.length, 1);
  const reglasCols = ["agrupar", "orden"];
  const reglasData = [];
  for (let i = 0; i < reglasRowCount; i++) {
    reglasData.push({
      agrupar: agruparAttrs[i] || "",
      orden: ordenAttrs[i] || ""
    });
  }
  const wsReglas = XLSX.utils.json_to_sheet(reglasData, { header: reglasCols });
  XLSX.utils.sheet_add_aoa(wsReglas, [reglasCols], { origin: "A1" });
  XLSX.utils.book_append_sheet(wb, wsReglas, "reglas");

  // ===== Exporta el archivo Excel =====
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const fecha = `${yyyy}${mm}${dd}_${hh}${min}`;
  XLSX.writeFile(wb, `${cmsIg}_ALL_${fecha}.xlsx`);
}

function exportWebAttributesToExcel() {
  // 1. Obtén los SKUs y datos del CMS actual
  const cmsIg = getCmsIg();
  const itemsData = filteredItems.filter(item => item["CMS IG"] === cmsIg);

  // 2. Obtén el orden de atributos Web según los inputs de la columna Web
  const webOrderInputs = Array.from(document.querySelectorAll('.order-input'))
    .filter(input => input.value && parseInt(input.value) > 0)
    .sort((a, b) => parseInt(a.value) - parseInt(b.value));
  const webAttributesOrder = webOrderInputs.map(input => input.getAttribute('data-attribute'));

  // 3. Construye los datos para exportar SOLO si hay algún campo vacío
  const exportRows = [];
  exportRows.push(['SKU', 'titulo', 'marca', 'no_de_modelo',  ...webAttributesOrder]);
 itemsData.forEach(item => {
  const obj = objectData.find(o => String(o.SKU) === String(item.SKU)) || {};
  const row = [
    item.SKU,
    obj.titulo || obj.title || '',
    obj.marca || '',
    obj.no_de_modelo || obj.no_de_modelo || ''
  ];
  webAttributesOrder.forEach(attr => {
    row.push(obj[attr] !== undefined ? obj[attr] : '');
  });
  // Solo cuenta faltantes en los atributos web (no en los primeros 4)
  const hasMissing = webAttributesOrder.some((attr, idx) => {
    const val = row[4 + idx];
    return val === '' || val === null || val === undefined;
  });
  if (hasMissing) {
    exportRows.push(row);
  }
});

  // Si no hay ningún SKU con faltantes, muestra mensaje y no exporta
  if (exportRows.length === 1) {
    showTemporaryMessage('Todos los SKUs tienen información completa en los atributos exportados.');
    return;
  }

  // 4. Exporta a Excel usando XLSX
  const ws = XLSX.utils.aoa_to_sheet(exportRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Valores");
  XLSX.writeFile(wb, `${cmsIg}_Valores.xlsx`);
}
