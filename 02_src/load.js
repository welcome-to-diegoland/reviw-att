// load.js — carga de xlsx/csv/avance y árbol de categorías

function handleCombinedExcel(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });

      // GUARDAR TODAS LAS HOJAS ORIGINALES (headers y datos)
      originalExcelSheets = {};
      workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }); // array de arrays
        if (rows.length) {
          originalExcelSheets[sheetName] = {
            header: rows[0],
            data: XLSX.utils.sheet_to_json(sheet, { defval: "" }) // array de objetos
          };
        }
      });

      // CARGAR TUS DATOS NORMALES (usa los objetos, como ya tienes)
      const dataSheet = workbook.Sheets["data"];
      const catSheet = workbook.Sheets["category-data"];
      const valueOrderSheet = workbook.Sheets["value order"];
      const rankingSheet = workbook.Sheets["product_ranking"];
      const atributosSheet = findWorkbookSheet(workbook, ["atributos", "Atributos", "ATRIBUTOS"]);
      if (atributosSheet) {
        loadAttributeNamesFromRows(XLSX.utils.sheet_to_json(atributosSheet, { defval: "" }));
      } else {
        attributeNameByCode = {};
      }

      if (!dataSheet || !catSheet) {
        alert("El archivo no contiene las hojas necesarias.");
        return;
      }

      // 1. Cargar datos principales
      filteredItemsOriginal = XLSX.utils.sheet_to_json(dataSheet, { defval: "" }).map(normalizeItemRow);
      filteredItems = filteredItemsOriginal.map(o => ({ ...o }));
      categoryData = XLSX.utils.sheet_to_json(catSheet, { defval: "" });

      // 2. Value order (opcional)
      if (valueOrderSheet) {
        window.valueOrderList = XLSX.utils.sheet_to_json(valueOrderSheet, { defval: "" });
      } else {
        window.valueOrderList = [];
      }

      // 3. Merge product_ranking
      if (rankingSheet) {
        const rankingRows = XLSX.utils.sheet_to_json(rankingSheet, { defval: "" });
        const rankingMap = {};
        rankingRows.forEach(row => {
          let sku =
            (row.sku !== undefined ? row.sku :
            row.SKU !== undefined ? row.SKU :
            row.Sku !== undefined ? row.Sku :
            row.Codigo !== undefined ? row.Codigo :
            row.ID !== undefined ? row.ID : ""
            );
          sku = sku ? sku.toString().trim() : "";

          let ranking =
            (row.product_ranking !== undefined ? row.product_ranking :
            row.ranking !== undefined ? row.ranking :
            row.Product_Ranking !== undefined ? row.Product_Ranking :
            row.Ranking !== undefined ? row.Ranking : ""
            );
          ranking = (ranking !== null && ranking !== undefined) ? ranking : "";

          rankingMap[sku] = ranking;
        });

        filteredItems.forEach(item => {
          item.product_ranking = rankingMap[itemSku(item)] || "";
        });
        filteredItemsOriginal.forEach(item => {
          item.product_ranking = rankingMap[itemSku(item)] || "";
        });
      } else {
        filteredItems.forEach(item => { item.product_ranking = ""; });
        filteredItemsOriginal.forEach(item => { item.product_ranking = ""; });
      }

      window.originalGroupData = filteredItems.map(obj => ({
        SKU: itemSku(obj),
        name: obj.name || "",
        details: obj.details || ""
      }));

      renderCategoryTree(categoryData, document.getElementById('fileInfo'));

    } catch (error) {
      console.error("Error procesando archivo combinado:", error);
      alert("Ocurrió un error procesando el archivo combinado: " + error.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

// ---- FUNCION COMPLETA: Cuando cargas el CSV ----

function handleCSV(event) {
  const file = event.target.files[0];
  if (!file) return;

  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (results) => {
      csvCatalog = results.data.map(normalizeItemRow);
      objectDataOriginal = csvCatalog.map(o => ({ ...o }));
      objectData = csvCatalog.map(o => ({ ...o }));

      originalCsvHeader = results.meta.fields ? [...results.meta.fields] : Object.keys(results.data[0] || {});
      originalCsvData = csvCatalog;

      window.originalGroupData = objectData.map(obj => ({
        SKU: itemSku(obj),
        name: obj.name || "",
        details: obj.details || ""
      }));

      // --- HABILITA EL BOTÓN ---
      const btn = document.getElementById('btn-cargar-categoria');
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');
      }
      // NO render() aquí: Espera a que elijan categoría
    },
    error: (error) => {
      console.error("Error procesando Data File:", error);
    }
  });
}

// Aplica el avance de datos_modificados.xlsx sobre el originalExcelSheets y filteredItems

function handleAvanceExcel(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      // Aplica SOLO la hoja "data"
      const dataSheet = workbook.Sheets["data"];
      if (dataSheet) {
        const avanceItems = XLSX.utils.sheet_to_json(dataSheet, { defval: "" }).map(normalizeItemRow);
        const avanceMap = {};
        avanceItems.forEach(item => {
          const key = itemSku(item);
          if (key) avanceMap[key] = item;
        });
        const applyAvance = (orig) => {
          const avance = avanceMap[itemSku(orig)];
          if (!avance) return orig;
          const next = { ...orig, ...avance };
          next.__originalIGID = asSku(avance["IG ID Original"] || avance.__originalIGID || orig.__originalIGID || "");
          return next;
        };
        filteredItems = filteredItems.map(applyAvance);
        filteredItemsOriginal = filteredItemsOriginal.map(applyAvance);
      }
// ...existing code...
const atributosSheet = workbook.Sheets["Atributos"];
if (atributosSheet) {
  const atributosRows = XLSX.utils.sheet_to_json(atributosSheet, { defval: "" });
  atributosRows.forEach(row => {
    const attr = row["Atributo"];
    if (!attr) return;
    // Filtros
    if (attributeFilterInputs[attr]) {
      attributeFilterInputs[attr].value = row["Filtros"] || "";
      lsSet('filter', attr, row["Filtros"] || "0");
    }
    // Orden Web
    const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]`);
    if (webInput) {
      webInput.value = row["Web"] || "";
      lsSet('order', attr, row["Web"] || "");
    }
    // Orden Cat
    const catInput = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
    if (catInput) {
      catInput.value = row["Cat"] || "";
      lsSet('cat_order', attr, row["Cat"] || "");
    }
  });
}
// ...existing code...
      // NUEVO: restaurar el orden visual de los grupos si existe la hoja "Orden Grupos"
      const ordenGruposSheet = workbook.Sheets["Orden Grupos"];
      if (ordenGruposSheet) {
        const ordenRows = XLSX.utils.sheet_to_json(ordenGruposSheet, { defval: "" });
        ordenRows.forEach(row => {
          if (row["IG ID"] && row["Orden SKUs"]) {
            const skuList = row["Orden SKUs"].split(",").map(s => s.trim()).filter(Boolean);
            groupOrderMap.set(row["IG ID"], skuList);
          }
        });
      }

      showTemporaryMessage('Avance Excel aplicado');
      render();
    } catch (e) {
      alert("Error cargando avance Excel: " + e.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

// Aplica el avance de object_data_modificado.csv sobre objectData

function handleAvanceCSV(event) {
  const file = event.target.files[0];
  if (!file) return;
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (results) => {
      const avanceRows = results.data.map(normalizeItemRow);

      avanceRows.forEach(row => {
        if (itemSku(row).startsWith("merged-")) {
          if (!row.name && row.titulo) row.name = row.titulo;
        }
      });

      const avanceMap = {};
      avanceRows.forEach(row => {
        const key = itemSku(row);
        if (key) avanceMap[key] = row;
      });

      const mergeAvance = (orig) => {
        const av = avanceMap[itemSku(orig)];
        return av ? { ...orig, ...av } : orig;
      };
      objectData = objectData.map(mergeAvance);
      csvCatalog = csvCatalog.map(mergeAvance);

      avanceRows.forEach(row => {
        const key = itemSku(row);
        if (
          key &&
          (key.startsWith("merged-") || key.startsWith("split-")) &&
          !objectData.find(o => itemSku(o) === key)
        ) {
          objectData.push(row);
        }
      });

      mergedGroups.clear();
      objectData.forEach(obj => {
        const gid = itemSku(obj);
        if (gid.startsWith("merged-")) {
          mergedGroups.set(gid, {
            originalGroups: obj.__originalGroups || [],
            items: filteredItems.filter(i => itemGroupId(i) === gid).map(i => ({ ...i })),
            creationTime: obj.groupCreatedAt || Date.now(),
            details: obj.details || "",
            name: obj.name || ""
          });
        }
      });
      showTemporaryMessage('Avance CSV aplicado');
      render();
    },
    error: (error) => {
      alert("Error cargando avance CSV: " + error.message);
    }
  });
}

function clearAllOrderAndFilterInputs() {
  document.querySelectorAll('.filter-order-input, .order-input, .order-cat-input').forEach(input => {
    input.value = '';
    const attr = input.getAttribute('data-attribute');
    if (!attr) return;
    if (input.classList.contains('filter-order-input')) lsRemove('filter', attr);
    else if (input.classList.contains('order-cat-input')) lsRemove('cat_order', attr);
    else lsRemove('order', attr);
  });
}

function renderCategoryTree(categoryData, fileInfoDiv) {
  // Construir estructura de árbol y mapa de imágenes
  const tree = {};
  const pathToImage = {};

  categoryData.forEach(row => {
    if (!row.category || typeof row.category !== "string") return;
    const path = row.category.split('ç');
    let node = tree;
    let currentPath = '';
    for (let i = 0; i < path.length; i++) {
      const key = path[i];
      currentPath = currentPath ? currentPath + 'ç' + key : key;
      if (!node[key]) node[key] = { __children: {}, __path: currentPath };
      node = node[key].__children;
      if (i === path.length - 1 && row.image) {
        pathToImage[currentPath] = row.image;
      }
    }
  });

  function createTreeHTML(nodeObj) {
    const ul = document.createElement('ul');
    ul.className = 'category-tree-ul';
    Object.keys(nodeObj).forEach(key => {
      if (key === '__children' || key === '__path') return;
      const node = nodeObj[key];
      const li = document.createElement('li');
      li.className = 'category-tree-li';
      const nodePath = node.__path;
      const imageRaw = pathToImage[nodePath] || '';
      let code = '';
      if (imageRaw) code = imageRaw.replace(/^W/, '').replace(/\.png$/i, '');
      const label = document.createElement('span');
      label.className = 'category-tree-label';
      label.setAttribute('data-path', nodePath);
      label.textContent = code ? `[${code}] ${key}` : key;
      label.addEventListener('click', function(e) {
        e.stopPropagation();
        document.querySelectorAll('.category-tree-label.selected').forEach(el => el.classList.remove('selected'));
        label.classList.add('selected');
      });
      li.appendChild(label);
      const childrenKeys = Object.keys(node.__children).filter(k => k !== '__children' && k !== '__path');
      if (childrenKeys.length > 0) {
        const expandBtn = document.createElement('span');
        expandBtn.textContent = '⏵';
        expandBtn.className = 'category-tree-expand-btn';
        expandBtn.setAttribute('aria-expanded', 'false');
        li.insertBefore(expandBtn, label);
        const childrenUl = createTreeHTML(node.__children);
        childrenUl.style.display = 'none';
        expandBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          const expanded = expandBtn.getAttribute('aria-expanded') === 'true';
          expandBtn.setAttribute('aria-expanded', !expanded);
          childrenUl.style.display = expanded ? 'none' : 'block';
          expandBtn.textContent = expanded ? '⏵' : '⏷';
        });
        li.appendChild(childrenUl);
      } else {
        const emptySpan = document.createElement('span');
        emptySpan.className = 'category-tree-expand-btn empty';
        emptySpan.textContent = '⏷';
        emptySpan.style.visibility = 'hidden';
        li.insertBefore(emptySpan, label);
      }
      ul.appendChild(li);
    });
    return ul;
  }

  // Limpiar y montar la estructura
  fileInfoDiv.innerHTML = '';

  // Header sticky con el botón
  let header = document.createElement('div');
  header.className = 'category-tree-header';
  fileInfoDiv.appendChild(header);

  let cargarBtn = document.createElement('button');
  cargarBtn.id = 'btn-cargar-categoria';
  cargarBtn.className = 'btn btn-secondary';
  cargarBtn.textContent = 'Cargar categoría';
  cargarBtn.disabled = true;
  header.appendChild(cargarBtn);

  // Contenedor para el árbol (hace scroll, no el header)
  let treeList = document.createElement('div');
  treeList.className = 'category-tree-list';
  fileInfoDiv.appendChild(treeList);

  const treeHtml = createTreeHTML(tree);
  treeList.appendChild(treeHtml);

  cargarBtn.addEventListener('click', function() {
    const selected = fileInfoDiv.querySelector('.category-tree-label.selected');
    if (!selected) {
      alert("Selecciona una categoría del árbol");
      return;
    }
    const match = selected.textContent.match(/\[(.*?)\]/);
    if (!match) {
      alert("La categoría seleccionada no tiene código CMS válido");
      return;
    }
    const cmsCode = asSku(match[1]);

    if (!filteredItemsOriginal.length || !csvCatalog.length) {
      alert("Primero carga los archivos de datos.");
      return;
    }

    const filtered = filteredItemsOriginal
      .filter(x => asSku(x["CMS IG"]) === cmsCode)
      .map(o => ({ ...o }));

    if (!filtered.length) {
      alert("No hay SKUs para este código CMS en los datos cargados.");
      return;
    }

    const validSkus = new Set(filtered.map(itemSku));
    const groupIds = new Set(filtered.map(itemGroupId).filter(Boolean));

    objectDataOriginal = csvCatalog.filter(obj =>
      validSkus.has(itemSku(obj)) || groupIds.has(itemSku(obj))
    ).map(o => ({ ...o }));
    objectData = objectDataOriginal.map(o => ({ ...o }));

    filteredItems = filtered;
    resetSessionForCategory();
    rebuildOriginalGroupOrderMap(filteredItems);

  // 5.1 LIMPIA TODOS LOS INPUTS Y LOCALSTORAGE DE FILTRO/ORDEN
  if (typeof clearAllOrderAndFilterInputs === "function") {
    clearAllOrderAndFilterInputs();
  }

  // 6. Procesar datos de categorías para orden/filtros
  processCategoryDataFromSheet();

  // 7. Renderiza
  render();

  // 8. AHORA sí, actualiza los inputs visuales con los valores correctos
  setTimeout(() => {
    updateOrderInputs();
    applyWebFiltersVisualUpdate();

    // === SNAPSHOT: Guarda los valores originales de los inputs para el CMS actual ===
    window.filteredItemsOriginalStats = [];
    const cmsIgValue = filteredItems[0]?.["CMS IG"];
    const attributes = [];
    document.querySelectorAll('.filter-order-input').forEach(input => {
      const attr = input.getAttribute('data-attribute');
      if (attr) attributes.push(attr);
    });
    const row = { "CMS IG": cmsIgValue };
    attributes.forEach(attr => {
      const filtroInput = document.querySelector(`.filter-order-input[data-attribute="${attr}"]`);
      const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]`);
      const catInput = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
      row[attr + "_filtros"] = filtroInput ? (filtroInput.value || "") : "";
      row[attr + "_web"] = webInput ? (webInput.value || "") : "";
      row[attr + "_cat"] = catInput ? (catInput.value || "") : "";
    });
    window.filteredItemsOriginalStats.push(row);
    // Opcional: log para depuración
    console.log("Snapshot actualizado para CMS:", cmsIgValue, window.filteredItemsOriginalStats);
  }, 150);
});
}

function processCategoryDataFromSheet() {
  if (!categoryData.length || !filteredItems.length) return;
  const cmsIgValue = asSku(filteredItems[0]['CMS IG']);
  const matchedItem = categoryData.find(item => asSku(item.image) === `W${cmsIgValue}.png`);
  if (!matchedItem) return;

  let catAttributesStr = matchedItem.cat_attributes || "";
  if (!catAttributesStr.includes(',') && catAttributesStr.includes(' ')) {
    catAttributesStr = catAttributesStr.replace(/\s+/g, ',');
  }
  const catAttributes = catAttributesStr.split(',').map(attr => attr.trim()).filter(Boolean);
  defaultCatAttributesOrder = {};
  catAttributes.forEach((attr, idx) => {
    defaultCatAttributesOrder[attr] = idx + 1;
    const input = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
    if (input) {
      input.value = idx + 1;
      lsSet('cat_order', attr, idx + 1);
    }
  });
  document.querySelectorAll('.order-cat-input').forEach(input => {
    const attr = input.getAttribute('data-attribute');
    if (!catAttributes.includes(attr)) {
      input.value = '';
      lsRemove('cat_order', attr);
    }
  });

  let webAttributesStr = matchedItem.table_attributes || "";
  if (!webAttributesStr.includes(',') && webAttributesStr.includes(' ')) {
    webAttributesStr = webAttributesStr.replace(/\s+/g, ',');
  }
  const webAttributes = webAttributesStr.split(',').map(attr => attr.trim()).filter(Boolean);
  defaultAttributesOrder = {};
  webAttributes.forEach((attr, idx) => {
    defaultAttributesOrder[attr] = idx + 1;
    const input = document.querySelector(`.order-input[data-attribute="${attr}"]`);
    if (input) {
      input.value = idx + 1;
      lsSet('order', attr, idx + 1);
    }
  });
  document.querySelectorAll('.order-input').forEach(input => {
    const attr = input.getAttribute('data-attribute');
    if (!webAttributes.includes(attr)) {
      input.value = '';
      lsRemove('order', attr);
    }
  });

  let filterAttributesStr = matchedItem.filter_attributes || "";
  if (!filterAttributesStr.includes(',') && filterAttributesStr.includes(' ')) {
    filterAttributesStr = filterAttributesStr.replace(/\s+/g, ',');
  }
  const filterAttributes = filterAttributesStr.split(',').map(attr => attr.trim()).filter(Boolean);
  defaultFilterAttributes = new Set(filterAttributes);
  forcedFilterAttributes.forEach(attr => defaultFilterAttributes.add(attr));
  filterAttributes.forEach((attr, idx) => {
    const input = document.querySelector(`.filter-order-input[data-attribute="${attr}"]`);
    if (input) {
      input.value = idx + 1;
      lsSet('filter', attr, idx + 1);
    }
  });
  document.querySelectorAll('.filter-order-input').forEach(input => {
    const attr = input.getAttribute('data-attribute');
    if (!filterAttributes.includes(attr)) {
      input.value = '';
      lsRemove('filter', attr);
    }
  });
}

function handleCategoryData(event) {
  const file = event.target.files[0];
  if (!file) return;

  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      categoryData = XLSX.utils.sheet_to_json(sheet);
      
      
      if (filteredItems.length > 0 && filteredItems[0]['CMS IG']) {
        const cmsIgValue = filteredItems[0]['CMS IG'];
        const matchedItem = categoryData.find(item => item.image && item.image.includes(`W${cmsIgValue}.png`));
        
        if (matchedItem) {
          if (matchedItem.table_attributes) {
            let attributesStr = matchedItem.table_attributes;
            if (!attributesStr.includes(',') && attributesStr.includes(' ')) {
              attributesStr = attributesStr.replace(/\s+/g, ',');
            }
            
            const attributes = attributesStr.split(',')
              .map(attr => attr.trim())
              .filter(attr => attr && !['marca', 'sku', 'price'].includes(attr));
            
            defaultAttributesOrder = {};
            attributes.forEach((attr, index) => {
              defaultAttributesOrder[attr] = index + 1;
            });
          }
          
          if (matchedItem.filter_attributes) {
            let filterAttributesStr = matchedItem.filter_attributes;
            if (!filterAttributesStr.includes(',') && filterAttributesStr.includes(' ')) {
              filterAttributesStr = filterAttributesStr.replace(/\s+/g, ',');
            }
            
            const filterAttributes = filterAttributesStr.split(',')
              .map(attr => attr.trim())
              .filter(attr => attr);
            
            defaultFilterAttributes = new Set(filterAttributes);
            forcedFilterAttributes.forEach(attr => {
              defaultFilterAttributes.add(attr);
            });
            
            applyWebFiltersVisualUpdate();
          }
          
          updateOrderInputs();
        }
      }
      
      if (filteredItems.length > 0 && objectData.length > 0) {
        render();
      }
    } catch (error) {
      console.error("Error procesando Category Data:", error);
    }
  };
  reader.readAsArrayBuffer(file);
}
