// render-groups.js — tablas de grupos

function tableHeaderAttrCodes(table) {
  return Array.from(table.querySelectorAll("thead th"))
    .map(th => (th.getAttribute("data-attribute") || th.textContent || "").trim())
    .filter(header => header && !["×", "Drag", "Origen", ""].includes(header));
}

function createGroupHeaderRight({
  groupIdStr, groupItems, skuToObject, isMergedGroup, groupDiv
}) {
  const rightContainer = document.createElement("div");
  rightContainer.className = "group-header-right";

  // === Primera línea: botones y acciones ===
  const topDiv = document.createElement("div");
  topDiv.className = "group-header-right-top";

  // 1. Botón Mover info
  const moveBtn = document.createElement("button");
  moveBtn.className = "btn btn-sm btn-outline-secondary move-info-btn";
  moveBtn.textContent = "Mover info";
  moveBtn.onclick = function () {
      console.log('Mover info click', groupIdStr);

    let attributeList = [];
    const table = groupDiv.querySelector('.attribute-table');
    if (table) {
      attributeList = tableHeaderAttrCodes(table);
    } else if (window.filteredItems && window.filteredItems.length > 0) {
      const item = groupItems[0];
      attributeList = Object.keys(item || {});
    }
    openMoveInfoModal(groupIdStr, groupItems, attributeList);
  };
  topDiv.appendChild(moveBtn);

  // 2. Botón Editar
  const editAllBtn = document.createElement("button");
  editAllBtn.textContent = "Editar";
  editAllBtn.className = "btn btn-sm btn-outline-primary";
  editAllBtn.dataset.editing = "false";
 editAllBtn.onclick = function() {
  const titleContainer = groupDiv.querySelector('.group-title-container');
  const groupTitle = titleContainer && titleContainer.querySelector('.group-title');
  const existingInput = titleContainer && titleContainer.querySelector('.group-title-input');
  const detailsDiv = groupDiv.querySelector('.group-extra-details');
  const detailsTextDiv = detailsDiv && detailsDiv.querySelector('.group-details-text');
  const detailsTextarea = detailsDiv && detailsDiv.querySelector('.group-details-textarea');

  if (editAllBtn.dataset.editing === "false") {
    editAllBtn.textContent = "Guardar cambios";
    editAllBtn.dataset.editing = "true";
    makeGroupItemsEditable(groupDiv, groupIdStr);
    if (groupTitle && !existingInput) {
      const currentText = groupTitle.textContent;
      const input = document.createElement('input');
      input.type = "text";
      input.className = "group-title-input";
      input.value = currentText;
      input.style.fontSize = "1.1rem";
      input.style.width = "90%";
      groupTitle.replaceWith(input);
      input.focus();
    }
    if (!isMergedGroup && detailsTextDiv && detailsTextarea) {
      // Copia el texto actual al textarea
      let html = detailsTextDiv.innerHTML;
      // Convierte <br> y <div> a saltos de línea
      html = html.replace(/<div[^>]*>/gi, '\n').replace(/<\/div>/gi, '').replace(/<br\s*\/?>/gi, '\n');
      // Quita etiquetas HTML restantes
      html = html.replace(/<[^>]+>/g, '');
      detailsTextarea.value = html.trim();
      detailsTextDiv.style.display = "none";
      detailsTextarea.style.display = "";
      detailsTextarea.removeAttribute('readonly');
      detailsTextarea.focus();
    }
  } else {
    saveGroupItemEdits(groupDiv, groupIdStr);
    editAllBtn.textContent = "Editar";
    editAllBtn.dataset.editing = "false";
    if (titleContainer) {
      const input = titleContainer.querySelector('.group-title-input');
      if (input) {
        const newTitle = input.value.trim() || groupIdStr;
        const groupObj = objectData.find(o => String(o.SKU) === String(groupIdStr));
        if (groupObj) groupObj.name = newTitle;
        if (mergedGroups.has(groupIdStr)) {
          mergedGroups.get(groupIdStr).name = newTitle;
        }
        const h2 = document.createElement('h2');
        h2.className = "group-title";
        const link = document.createElement('a');
        link.href = `https://www.travers.com.mx/${groupIdStr}`;
        link.target = "_blank";
        link.textContent = newTitle;
        h2.appendChild(link);
        input.replaceWith(h2);
      }
    }
    if (!isMergedGroup && detailsTextDiv && detailsTextarea) {
      const newValue = detailsTextarea.value.trim();
      const groupObj = objectData.find(o => String(o.SKU) === String(groupIdStr));
      if (groupObj) groupObj.details = newValue;
      detailsTextDiv.innerHTML = newValue
        ? newValue.replace(/\n/g, "<br>")
        : "<em>Sin detalles</em>";
      detailsTextDiv.style.display = "";
      detailsTextarea.style.display = "none";
      detailsTextarea.setAttribute('readonly', 'readonly');
    }
    refreshView();
    setTimeout(() => highlightActiveFilter(), 0);

    let attempts = 0;
    const maxAttempts = 20;
    const pollId = setInterval(() => {
      const output = document.getElementById('output');
      const groupDivNew = document.querySelector(`.group-container[data-group-id="${groupIdStr}"]`);
      if (output && groupDivNew) {
        groupDivNew.scrollIntoView({ behavior: "auto", block: "start" });
        output.scrollTop -= 40;
        clearInterval(pollId);
      } else if (++attempts > maxAttempts) {
        clearInterval(pollId);
      }
    }, 40);
  }
};
  topDiv.appendChild(editAllBtn);

  // 3. Botón Ordenar
  const sortBtn = document.createElement("button");
  sortBtn.className = "btn btn-sm btn-outline-primary group-sort-btn";
  sortBtn.textContent = "Ordenar";
  sortBtn.onclick = function () {
      console.log('Ordenar click', groupIdStr);

    let attributeList = [];
    const table = groupDiv.querySelector('.attribute-table');
    if (table) {
      attributeList = tableHeaderAttrCodes(table);
    } else if (window.filteredItems && window.filteredItems.length > 0) {
      const item = groupItems[0];
      attributeList = Object.keys(item || {});
    }
    openGroupSortModal(groupIdStr, groupItems, skuToObject, attributeList);
  };
  topDiv.appendChild(sortBtn);

  // 4. Botón Borrar
  const borrarBtn = document.createElement("button");
  borrarBtn.textContent = "Borrar";
  borrarBtn.className = "btn btn-sm btn-danger";
  borrarBtn.onclick = function() {
    const titleInput = groupDiv.querySelector('.group-title-input');
    const groupTitle = groupDiv.querySelector('.group-title');
    let currTitle = "";

    if (titleInput) {
      currTitle = titleInput.value.trim();
      if (!currTitle.startsWith("[BORRAR]")) {
        titleInput.value = `[BORRAR] ${currTitle}`;
      }
    } else if (groupTitle) {
      currTitle = groupTitle.textContent.trim();
      if (!currTitle.startsWith("[BORRAR]")) {
        const link = groupTitle.querySelector('a');
        if (link) link.textContent = `[BORRAR] ${currTitle}`;
        else groupTitle.textContent = `[BORRAR] ${currTitle}`;
      }
    }

    const groupObj = objectData.find(o => String(o.SKU) === String(groupIdStr));
    if (groupObj) {
      if (!groupObj.name || !groupObj.name.startsWith("[BORRAR]")) {
        groupObj.name = `[BORRAR] ${groupObj.name || currTitle}`;
      }
    }
    if (mergedGroups.has(groupIdStr)) {
      let mg = mergedGroups.get(groupIdStr);
      if (mg && mg.name && !mg.name.startsWith("[BORRAR]")) {
        mg.name = `[BORRAR] ${mg.name}`;
      }
    }
  };
  topDiv.appendChild(borrarBtn);

  // 5. Botón de desagrupar (solo si es grupo unido)
  if (isMergedGroup) {
    const unmergeBtn = document.createElement("button");
    unmergeBtn.className = "btn btn-sm btn-outline-danger";
    unmergeBtn.textContent = "Desagrupar";
    unmergeBtn.title = "Revertir esta unión de grupos";
    unmergeBtn.dataset.groupIdStr = groupIdStr;
    unmergeBtn.addEventListener('click', function() {
      unmergeGroup(this.dataset.groupIdStr);
    });
    topDiv.appendChild(unmergeBtn);
  }

  // 6. Botón de "Deshacer mover info" (solo si aplica)
  if (moveInfoUndoBackup[groupIdStr]) {
    const undoBtn = document.createElement("button");
    undoBtn.textContent = "Deshacer mover info";
    undoBtn.className = "btn btn-warning btn-sm";
    undoBtn.onclick = function() {
      const backup = moveInfoUndoBackup[groupIdStr];
      if (backup && backup.values && backup.values.length) {
        backup.values.forEach(b => {
          const obj = objectData.find(o => String(o.SKU) === String(b.SKU));
          if (obj) {
            obj[backup.srcAttr] = b.srcAttrValue;
            obj[backup.dstAttr] = b.dstAttrValue;
          }
        });
      }
      delete moveInfoUndoBackup[groupIdStr];
      if (groupDestHighlightAttr[groupIdStr]) delete groupDestHighlightAttr[groupIdStr];

      refreshView();
      setTimeout(() => highlightActiveFilter(), 0);

      let attempts = 0;
      const maxAttempts = 20;
      const pollId = setInterval(() => {
        const output = document.getElementById('output');
        const newGroupDiv = document.querySelector(`.group-container[data-group-id="${groupIdStr}"]`);
        if (output && newGroupDiv) {
          newGroupDiv.scrollIntoView({ behavior: "auto", block: "start" });
          output.scrollTop -= 40;
          newGroupDiv.classList.add('just-undone');
          setTimeout(() => newGroupDiv.classList.remove('just-undone'), 1200);
          clearInterval(pollId);
        }
        if (++attempts > maxAttempts) clearInterval(pollId);
      }, 50);
    };
    topDiv.appendChild(undoBtn);
  }

  rightContainer.appendChild(topDiv);

  // === Segunda línea: IG ID, PG, Llenos, #Items (nuevo), Unión de grupos (azul, al final) ===
  const bottomDiv = document.createElement("div");
  bottomDiv.className = "group-header-right-bottom";

  // 1. IG ID
  const igIdTag = document.createElement("span");
  igIdTag.className = "badge bg-secondary text-white small";
  igIdTag.textContent = groupIdStr;
  bottomDiv.appendChild(igIdTag);

// 2. PG (siempre se muestra)
const groupObj = objectData.find(o => String(o.SKU) === String(groupIdStr));
let pgTag;
if (groupObj && groupObj.catalog_page_number && String(groupObj.catalog_page_number).trim() !== "") {
  pgTag = document.createElement("a");
  pgTag.className = "badge bg-secondary text-white small";
  pgTag.textContent = `PG. ${groupObj.catalog_page_number}`;
  pgTag.href = `https://catalogo.travers.com.mx/catalogo/?page=${groupObj.catalog_page_number}`;
  pgTag.target = "_blank";
  pgTag.rel = "noopener noreferrer";
  pgTag.style.textDecoration = "none"; // Opcional: por si quieres quitar el subrayado
} else {
  pgTag = document.createElement("span");
  pgTag.className = "badge bg-secondary text-white small";
  pgTag.textContent = "No en Catálogo";
}
bottomDiv.appendChild(pgTag);

  // 3. Llenos badge
  setTimeout(() => {
    // Elimina el anterior si existe
    const oldBadge = bottomDiv.querySelector('.group-cols-badge');
    if (oldBadge) oldBadge.remove();

    const table = groupDiv.querySelector('.attribute-table');
    if (!table) return;
    const ths = tableHeaderAttrCodes(table);
    let withValue = 0;
    ths.forEach(attr => {
      const hasAny = groupItems.some(item => {
        const details = skuToObject[itemSku(item)] || {};
        return details[attr] && details[attr].toString().trim() !== "";
      });
      if (hasAny) withValue++;
    });
    const badgeLl = Math.max(withValue - 2, 0);
    const badgeTot = Math.max(ths.length - 4, 0);
    if (ths.length > 0) {
      const badge = document.createElement("span");
      badge.className = "badge bg-secondary text-white small group-cols-badge";
      badge.textContent = `Llenos: ${badgeLl} / ${badgeTot}`;
      // Insertar después de los dos primeros badges (IG ID y PG)
      let insertAfter = bottomDiv.querySelectorAll("span")[1] || bottomDiv.lastChild;
      if (insertAfter && insertAfter.nextSibling) {
        bottomDiv.insertBefore(badge, insertAfter.nextSibling);
      } else {
        bottomDiv.appendChild(badge);
      }
    }
  }, 0);

  // 4. NUEVO: Número de items (penúltimo)
  const itemsTag = document.createElement("span");
  itemsTag.className = "badge bg-secondary text-white small";
  itemsTag.textContent = `Items: ${groupItems.length}`;
  bottomDiv.appendChild(itemsTag);

  // 5. Unión de grupos (si aplica, SIEMPRE al final y azul)
  if (isMergedGroup && mergedGroups.has(groupIdStr)) {
    const mergedBadge = document.createElement("span");
    mergedBadge.className = "badge bg-info text-white small";
    mergedBadge.textContent = `Unión de ${mergedGroups.get(groupIdStr).originalGroups.length} grupos`;
    bottomDiv.appendChild(mergedBadge);
  }

    // 6. Botón Separar grupo
  const separarBtn = document.createElement("button");
  separarBtn.textContent = "Separar";
  separarBtn.className = "btn btn-sm btn-warning";
  separarBtn.onclick = function() {
      console.log('Separar click', groupIdStr);

    openSeparateGroupModal(groupIdStr, groupItems);
  };
  topDiv.appendChild(separarBtn);


  rightContainer.appendChild(bottomDiv);

  return rightContainer;
}

function createBrandLogoElement(brandLogoPath) {
  const logo = document.createElement("img");
  logo.className = "brand-logo";

  const fallbackUrl = 'https://i.imgur.com/7K4mHkh.jpeg';

  // Si no viene ruta de logo, usamos fallback directamente
  if (!brandLogoPath || brandLogoPath.trim() === "") {
    logo.src = fallbackUrl;
    return logo;
  }

  // Si viene algo, intentamos cargarlo
  logo.src = `https://www.travers.com.mx/media/catalog/category/${brandLogoPath}`;
  logo.onerror = () => {
    logo.src = fallbackUrl;
    logo.onerror = () => {
      logo.style.display = 'none';
    };
  };

  return logo;
}

function createProductImageElement(rawImagePath) {
  const img = document.createElement("img");
  img.className = "product-img";

  const fallbackUrl = 'https://i.imgur.com/xrt9MK3.jpeg';

  const imagePath = rawImagePath
    ? rawImagePath
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/["']/g, '')
        .trim()
    : '';

  // Si no hay un path válido, usar fallback
  if (!imagePath || !/\.(png|jpe?g|webp)$/i.test(imagePath)) {
    img.src = fallbackUrl;
    return img;
  }

  const testImage = new Image();
  const imageUrl = `https://www.travers.com.mx/media/catalog/product/${imagePath}`;

  testImage.onload = () => {
    img.src = imageUrl;
  };

  testImage.onerror = () => {
    img.src = fallbackUrl;
  };

  testImage.src = imageUrl;

  return img;
}

function refreshView() {
  if (currentStatClickFilter) {
    handleStatClickFromState();
  } else if (Object.keys(activeFilters).length > 0) {
    applyMultipleFilters();
  } else {
    render();
  }
}

function initializeDragAndDrop() {
  // Agregar SortableJS si no está cargado
  if (typeof Sortable === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/sortablejs@1.14.0/Sortable.min.js';
    script.onload = setupDragAndDropForAllTables;
    document.head.appendChild(script);
  } else {
    setupDragAndDropForAllTables();
  }
}

function setupDragAndDropForAllTables() {
  document.querySelectorAll('.attribute-table tbody').forEach(tbody => {
    new Sortable(tbody, {
      animation: 0,
      handle: '.drag-handle',
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      forceFallback: true, //
      onStart: function(evt) {
        setTimeout(() => {
          const originalRow = evt.item;
          const ghostRow = document.querySelector('.sortable-ghost');
          if (ghostRow && originalRow) {
            ghostRow.style.height = `${originalRow.offsetHeight}px`;
            Array.from(ghostRow.children).forEach((cell, i) => {
              if (originalRow.children[i])
                cell.style.width = `${originalRow.children[i].offsetWidth}px`;
            });
          }
          // ---- DRAG IMAGE INVISIBLE FIX ----
          // Crea un canvas vacío como drag image invisible
          if (evt.originalEvent && evt.originalEvent.dataTransfer) {
            const img = document.createElement('img');
            img.src =
              'data:image/svg+xml;base64,' +
              btoa('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
            evt.originalEvent.dataTransfer.setDragImage(img, 0, 0);
          }
          // ---- FIN DRAG IMAGE INVISIBLE FIX ----
        }, 0);
      },
      onEnd: function(evt) {
        // Refuerza el tamaño por si la animación hace un "snap"
        const originalRow = evt.item;
        const ghostRow = document.querySelector('.sortable-ghost');
        if (ghostRow && originalRow) {
          ghostRow.style.height = `${originalRow.offsetHeight}px`;
          Array.from(ghostRow.children).forEach((cell, i) => {
            if (originalRow.children[i])
              cell.style.width = `${originalRow.children[i].offsetWidth}px`;
          });
        }
        handleRowReorder(evt);
      }
    });
  });
}


// Función para manejar el reordenamiento de filas

function handleRowReorder(evt) {
  const tbody = evt.to;
  const groupId = tbody.closest('.group-container').dataset.groupId;
  const rows = Array.from(tbody.querySelectorAll('tr:not(.skip-dnd)'));
  const newVisibleOrder = rows.map(row => row.dataset.sku).filter(Boolean);

  // Orden completo anterior
  const prevFullOrder = groupOrderMap.get(groupId) || 
    filteredItems.filter(item => item["IG ID"] === groupId).map(item => item.SKU);

  // Nuevo orden: visibles primero (en el nuevo orden), luego los demás
  const newFullOrder = [
    ...newVisibleOrder,
    ...prevFullOrder.filter(sku => !newVisibleOrder.includes(sku))
  ];

  groupOrderMap.set(groupId, newFullOrder);

  // Feedback visual
  showTemporaryMessage(`Orden del grupo ${groupId} actualizado`);
}

// Función para configurar la selección múltiple

function setupRowSelection(table) {
  let lastSelectedRow = null;
  
  table.querySelectorAll('tbody tr').forEach((row, index) => {
    // Excluir el handle de arrastre de la selección
    row.querySelectorAll('td:not(.drag-handle)').forEach(cell => {
      cell.addEventListener('click', function(e) {
        // No hacer nada si se hace clic en un input
        if (e.target.tagName === 'INPUT') return;
        
        // Ctrl/Cmd para selección múltiple
        if (e.ctrlKey || e.metaKey) {
          row.classList.toggle('selected');
        } 
        // Shift para rango
        else if (e.shiftKey && lastSelectedRow) {
          selectRange(lastSelectedRow, row);
        } 
        // Selección simple
        else {
          clearSelections(table);
          row.classList.add('selected');
        }
        
        lastSelectedRow = row;
        updateSelectionCount();
      });
    });
  });
}

// Función para seleccionar un rango de filas

function selectRange(startRow, endRow) {
  const table = startRow.closest('table');
  const rows = Array.from(table.querySelectorAll('tbody tr'));
  const startIndex = rows.indexOf(startRow);
  const endIndex = rows.indexOf(endRow);
  
  const [start, end] = [startIndex, endIndex].sort((a, b) => a - b);
  
  rows.forEach((row, idx) => {
    if (idx >= start && idx <= end) {
      row.classList.add('selected');
    }
  });
}
// 1. Guarda el orden original de cada grupo al filtrar/cargar la categoría
// (pon esto después de: filteredItems = filtered; en tu renderCategoryTree o donde filtras por CMS IG)

function resetGroupOrder(groupId) {
  // Usa el orden original guardado, o el de filteredItems si no existe
  const originalSkus = (window.originalGroupOrderMap && window.originalGroupOrderMap.get(groupId))
    || filteredItems.filter(item => String(item["IG ID"]) === String(groupId)).map(item => item.SKU);

  groupOrderMap.set(groupId, originalSkus);

  // Volver a renderizar el grupo
  const skuToObject = buildSkuMap(objectData);
  // Toma los items filtrados para el grupo
  const groupItems = filteredItems.filter(item => String(item["IG ID"]) === String(groupId));
  // Ordena los groupItems según el orden original
  groupItems.sort((a, b) => originalSkus.indexOf(a.SKU) - originalSkus.indexOf(b.SKU));

  // Buscar el contenedor del grupo en el DOM
  const groupContainer = document.querySelector(`.group-container[data-group-id="${groupId}"]`);
  if (groupContainer) {
    const existingTable = groupContainer.querySelector('.table-responsive');
    if (existingTable) existingTable.remove();
    createItemsTable(groupContainer, groupItems, skuToObject);
  }

  showTemporaryMessage(`Orden del grupo ${groupId} restaurado`);
}

// Función para limpiar selecciones

function render() {
  const token = ++renderToken;
  attributeStatsDiv.innerHTML = "<p>Generando estadísticas...</p>";
  output.innerHTML = "<p>Preparando visualización...</p>";

  setTimeout(() => {
    if (token !== renderToken) return;
    try {
      const skuToObject = buildSkuMap(objectData);
      updateOrderInputs();
      processAttributeStats(skuToObject);
      processItemGroups(skuToObject);
      setVisibleItems(filteredItems);
    } catch (error) {
      console.error("Error en render:", error);
      output.innerHTML = `<div class="alert alert-danger">Error: ${error.message}</div>`;
    }
  }, 0);
}

function updateOrderInputs() {
  document.querySelectorAll('.order-input, .order-cat-input, .filter-order-input').forEach(input => {
    const attribute = input.getAttribute('data-attribute');
    if (!attribute) return;

    if (input.classList.contains('filter-order-input')) {
      const saved = lsGet('filter', attribute);
      if (saved !== null && saved !== undefined && saved !== "" && saved !== "0") {
        input.value = saved;
      } else if (defaultFilterAttributes.has(attribute)) {
        const order = Array.from(defaultFilterAttributes).indexOf(attribute) + 1;
        input.value = order;
        lsSet('filter', attribute, order);
      } else {
        input.value = input.value || '';
      }
      return;
    }

    if (input.classList.contains('order-cat-input')) {
      const saved = lsGet('cat_order', attribute);
      if (saved) {
        input.value = saved;
      } else if (defaultCatAttributesOrder[attribute]) {
        input.value = defaultCatAttributesOrder[attribute];
        lsSet('cat_order', attribute, defaultCatAttributesOrder[attribute]);
      } else {
        input.value = '';
      }
      return;
    }

    const saved = lsGet('order', attribute);
    if (saved) {
      input.value = saved;
    } else if (defaultAttributesOrder[attribute]) {
      input.value = defaultAttributesOrder[attribute];
      lsSet('order', attribute, defaultAttributesOrder[attribute]);
    } else {
      input.value = '';
    }
  });
}

// Función corregida: applyMultipleFilters

function applyMultipleFilters() {
  if (Object.keys(activeFilters).length === 0) {
    // Mostrar todos los items agrupados, como render()
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
    setVisibleItems(filteredItems);
    return;
  }

  const skuToObject = buildSkuMap(objectData);
  const filteredSet = new Set();

  filteredItems.forEach(item => {
    const details = skuToObject[itemSku(item)];
    let matches = true;

    for (const [attr, val] of Object.entries(activeFilters)) {
      const value = (details?.[attr] || "").toString().toLowerCase();

      if (val === '__withValue__') {
        if (!value.trim()) {
          matches = false;
          break;
        }
      } else if (val === '__withoutValue__') {
        if (value.trim()) {
          matches = false;
          break;
        }
      } else {
        if (!value.includes(val.toLowerCase())) {
          matches = false;
          break;
        }
      }
    }

    if (matches) {
      filteredSet.add(itemSku(item));
    }
  });

  const groupMap = {};
  const orderedGroupIds = [];

  filteredItems.forEach(item => {
    const groupId = itemGroupId(item);
    if (!groupMap[groupId]) {
      groupMap[groupId] = [];
      orderedGroupIds.push(groupId);
    }
    if (filteredSet.has(itemSku(item))) {
      groupMap[groupId].push(item);
    }
  });

  const visibleItems = [];
  orderedGroupIds.forEach(groupId => {
    const groupItems = groupMap[groupId];
    if (!groupItems || groupItems.length === 0) return;

    // ORDEN MANUAL DEL USUARIO
    if (!groupOrderMap.has(groupId)) {
      groupOrderMap.set(groupId, groupItems.map(item => item.SKU));
    }
    const orderedSkus = groupOrderMap.get(groupId);
    const orderedItems = [...groupItems].sort((a, b) => orderedSkus.indexOf(itemSku(a)) - orderedSkus.indexOf(itemSku(b)));
    visibleItems.push(...orderedItems);
  });

  displayFilteredResults(visibleItems);
}

//al aplicar filtros de atributos

function displayFilteredResults(items) {
  updateAttributeDropdowns(items);
  const filtersHtml = Object.keys(activeFilters).map(attr =>
    `<span class="active-filter-tag" data-attribute="${attr}">
      ${attrLabel(attr)}: ${activeFilters[attr]}
      <button class="remove-filter-btn" data-attribute="${attr}">×</button>
    </span>`
  ).join("");
  renderGroupsView({
    items,
    extraClass: "filtered-group",
    bannerHtml: `<div class="filter-results">
      <h3>Filtros activos: ${filtersHtml || "Ninguno"}</h3>
      <p>Mostrando ${items.length} items</p>
    </div>`
  });
  document.querySelectorAll(".remove-filter-btn").forEach(btn => {
    btn.addEventListener("click", function() {
      delete activeFilters[this.getAttribute("data-attribute")];
      if (Object.keys(activeFilters).length === 0) render();
      else applyMultipleFilters();
    });
  });
}

function createFilteredItemsTable(container, groupItems, skuToObject, highlightAttribute) {
  const table = document.createElement("table");
  table.className = "table table-striped table-bordered filtered-items-table";
  
  // Crear THEAD
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  
  // Columna del atributo filtrado
  const attributeHeader = document.createElement("th");
  attributeHeader.textContent = attrLabel(highlightAttribute);
  attributeHeader.setAttribute("data-attribute", highlightAttribute);
  headerRow.appendChild(attributeHeader);
  
  // Columnas forzadas
  forcedColumns.forEach(col => {
    const th = document.createElement("th");
    th.textContent = attrLabel(col);
    th.setAttribute("data-attribute", col);
    headerRow.appendChild(th);
  });
  
  thead.appendChild(headerRow);
  table.appendChild(thead);
  
  // Crear TBODY
  const tbody = document.createElement("tbody");
  
  groupItems.forEach(item => {
    const details = skuToObject[itemSku(item)] || {};
    const row = document.createElement("tr");
    
    // Celda del atributo filtrado
    const attributeCell = document.createElement("td");
    attributeCell.className = "highlight-cell";
    attributeCell.textContent = details[highlightAttribute] || '(vacío)';
    row.appendChild(attributeCell);
    
    // Columnas forzadas
    forcedColumns.forEach(col => {
      const cell = document.createElement("td");
      const cellValue = details[col] || '';
      
      if (col === 'item_code' && cellValue) {
        const link = document.createElement("a");
        link.href = `https://www.travers.com.mx/${cellValue}`;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = cellValue;
        cell.appendChild(link);
      } else {
        cell.textContent = cellValue;
      }
      
      row.appendChild(cell);
    });
    
    tbody.appendChild(row);
  });
  
  table.appendChild(tbody);
  
  const tableContainer = document.createElement("div");
  tableContainer.className = "table-responsive";
  tableContainer.appendChild(table);
  container.appendChild(tableContainer);
}

function getOrderedAttributes(groupItems, skuToObject) {
  const orderedAttributes = [];
  const uniqueAttributes = new Set();

  // Para tablas de catálogo
  if (currentViewState.catTables) {
    const itemWithCatAttrs = groupItems.find(item => item.table_attributes_cat);
    if (itemWithCatAttrs) {
      return itemWithCatAttrs.table_attributes_cat
        .replace(/\s+/g, ',')
        .split(',')
        .map(attr => attr.trim())
        .filter(attr => attr)
        .map(attr => ({
          attribute: attr,
          order: 0,
          isForced: forcedColumns.includes(attr)
        }));
    }
  }

  
  // Determinar qué selector usar basado en useCatOrder
  const selector = useCatOrder ? '.order-cat-input' : '.order-input';
  
  document.querySelectorAll(selector).forEach(input => {
    const attr = input.getAttribute('data-attribute');
    const value = input.value.trim();

    if (value && !uniqueAttributes.has(attr)) {
      uniqueAttributes.add(attr);
      orderedAttributes.push({
        attribute: attr,
        order: parseInt(value),
        isForced: forcedColumns.includes(attr)
      });
    }
  });

  // Ordenar: primero columnas forzadas, luego por orden asignado
  return orderedAttributes.sort((a, b) => {
    if (a.isForced !== b.isForced) return a.isForced ? -1 : 1;
    return a.order - b.order;
  });
}

function applyOrder() {
  if (objectData.length && filteredItems.length) {

    // 1. Establecer los estados correctos
    currentViewState.webOrder = true;
    currentViewState.catOrder = false;
    currentViewState.catTables = false;
    useCatOrder = false;

    // 2. Guardar los órdenes web
    document.querySelectorAll('.order-input').forEach(input => {
      const attribute = input.getAttribute('data-attribute');
      const value = input.value.trim();
      if (value) {
        lsSet('order', attribute, value);
      } else {
        lsRemove('order', attribute);
      }
    });

    // 3. Procesar los grupos con el orden web
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
    
    // 4. Feedback visual
  } 
}

function applyCatOrder() {
  if (objectData.length && filteredItems.length) {

    // 1. Establecer los estados correctos
    currentViewState.catOrder = true;
    currentViewState.webOrder = false;
    currentViewState.catTables = false;
    useCatOrder = true; // Esto es CLAVE para que use el orden de catálogo

    // 2. Guardar los órdenes de catálogo
    document.querySelectorAll('.order-cat-input').forEach(input => {
      const attribute = input.getAttribute('data-attribute');
      const value = input.value.trim();
      if (value) {
        lsSet('cat_order', attribute, value);
      } else {
        lsRemove('cat_order', attribute);
      }
    });

    // 3. Procesar los grupos con el orden de catálogo
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
    
    // 4. Feedback visual

  }
}



// Función para seleccionar todos los grupos

function displayFilteredGroups(filteredGroupIds, attribute) {
  const items = filteredItems.filter(item => filteredGroupIds.has(itemGroupId(item)));
  renderGroupsView({
    items,
    highlightAttribute: attribute,
    bannerHtml: `<div class="filter-results">
      <h3>Item groups filtrados</h3>
      <p>Mostrando ${filteredGroupIds.size} Item Groups</p>
    </div>`
  });
}

function createStatusMessage() {
  document.querySelectorAll('.status-message').forEach(el => el.remove());
  
  const messagesContainer = document.createElement('div');
  messagesContainer.id = 'status-messages-container';

  // Solo mostrar un mensaje a la vez según el estado actual
  if (currentViewState.catTables) {
    const message = document.createElement('div');
    message.className = 'status-message cat-tables';
    message.innerHTML = `Tablas con orden de Catálogo actual <span class="toggle-status">| Vacíos ${currentViewState.showEmpty ? 'ON' : 'OFF'}</span>`;
    messagesContainer.appendChild(message);
  } 
  else if (currentViewState.webOrder) {
    const message = document.createElement('div');
    message.className = 'status-message web-order';
    message.innerHTML = `Tablas con orden Web <span class="toggle-status">| Vacíos ${currentViewState.showEmpty ? 'ON' : 'OFF'}</span>`;
    messagesContainer.appendChild(message);
  }
  else if (currentViewState.catOrder) {
    const message = document.createElement('div');
    message.className = 'status-message cat-order';
    message.innerHTML = `Tablas con nuevo orden de Catálogo <span class="toggle-status">| Vacíos ${currentViewState.showEmpty ? 'ON' : 'OFF'}</span>`;
    messagesContainer.appendChild(message);
  }

  if (output.firstChild) {
    output.insertBefore(messagesContainer, output.firstChild);
  } else {
    output.appendChild(messagesContainer);
  }
}

function getMergedGroupDetails(groupId) {
  if (mergedGroups.has(groupId) && typeof mergedGroups.get(groupId).details === 'string' && mergedGroups.get(groupId).details !== '') {
    return mergedGroups.get(groupId).details;
  }
  const local = localStorage.getItem(`merged_details_${groupId}`);
  if (local) return local;
  return '';
}

function saveMergedGroupDetails(groupId, value) {
  if (mergedGroups.has(groupId)) mergedGroups.get(groupId).details = value;
  localStorage.setItem(`merged_details_${groupId}`, value);
  const groupObj = objectData.find(o => itemSku(o) === asSku(groupId));
  if (groupObj) groupObj.details = value;
  showTemporaryMessage('Detalles de grupo guardados');
}

function groupItemsByIg(items) {
  const groups = {};
  const orderedGroupIds = [];
  (items || []).forEach(item => {
    const groupIdStr = itemGroupId(item);
    if (!groups[groupIdStr]) {
      groups[groupIdStr] = [];
      orderedGroupIds.push(groupIdStr);
    }
    groups[groupIdStr].push(item);
  });
  return { groups, orderedGroupIds };
}

const VIEW_GROUP_PREFIX = "viewgroup::";

function isViewGroupId(groupId) {
  return String(groupId || "").startsWith(VIEW_GROUP_PREFIX);
}

function makeViewGroupId(attr, value) {
  return `${VIEW_GROUP_PREFIX}${encodeURIComponent(attr)}::${encodeURIComponent(value)}`;
}

function parseViewGroupId(groupId) {
  if (!isViewGroupId(groupId)) return null;
  const rest = String(groupId).slice(VIEW_GROUP_PREFIX.length);
  const sep = rest.indexOf("::");
  if (sep < 0) return null;
  return {
    attr: decodeURIComponent(rest.slice(0, sep)),
    value: decodeURIComponent(rest.slice(sep + 2))
  };
}

function getItemAttrValue(item, attr, skuToObject) {
  if (!item) return "";
  if (attr === "IG ID Original") {
    return String(item["IG ID Original"] || item.__originalIGID || "").trim();
  }
  if (attr === "IG ID") return itemGroupId(item);
  const obj = skuToObject ? (skuToObject[itemSku(item)] || {}) : {};
  const raw = obj[attr] ?? item[attr] ?? "";
  return raw == null ? "" : String(raw).trim();
}

function buildValueOrderMap() {
  const valueOrderMap = new Map();
  (window.valueOrderList || []).forEach(row => {
    if (!row["Nombre atributo"] || !row["Valor de Atributo"]) return;
    const key = `${row["Nombre atributo"]}|||${row["Valor de Atributo"]}`;
    valueOrderMap.set(key, Number(row.sort_order));
  });
  return valueOrderMap;
}

function compareItemsByAttrs(a, b, orderedAttrs, skuToObject, valueOrderMap) {
  const orderMap = valueOrderMap || buildValueOrderMap();
  for (const attr of orderedAttrs || []) {
    const va = getItemAttrValue(a, attr, skuToObject);
    const vb = getItemAttrValue(b, attr, skuToObject);
    if (attr === "product_ranking") {
      const na = Number(va) || Infinity;
      const nb = Number(vb) || Infinity;
      if (na !== nb) return na - nb;
      continue;
    }
    const sortA = orderMap.get(`${attr}|||${va}`);
    const sortB = orderMap.get(`${attr}|||${vb}`);
    if (sortA !== undefined && sortB !== undefined) {
      if (sortA !== sortB) return sortA - sortB;
    } else if (sortA !== undefined) {
      return -1;
    } else if (sortB !== undefined) {
      return 1;
    } else if (va < vb) {
      return -1;
    } else if (va > vb) {
      return 1;
    }
  }
  return 0;
}

function sortItemsByViewAttrs(items, orderedAttrs, skuToObject, valueOrderMap) {
  return (items || []).slice().sort((a, b) =>
    compareItemsByAttrs(a, b, orderedAttrs, skuToObject, valueOrderMap)
  );
}

function viewGroupIdForItem(item, skuToObject, attr) {
  const attrs = attr ? [attr] : (viewToolbarPreview.groupByAttrs || []);
  if (!attrs.length) return itemGroupId(item);
  const values = attrs.map(name => getItemAttrValue(item, name, skuToObject));
  return makeViewGroupId(attrs.join("|"), values.join("|||"));
}

function itemsForGroupId(groupId, skuToObject) {
  const skuMap = skuToObject || buildSkuMap(objectData);
  const pool = (currentFilteredItems && currentFilteredItems.length) ? currentFilteredItems : filteredItems;
  if (isViewGroupId(groupId)) {
    const meta = parseViewGroupId(groupId);
    if (!meta) return [];
    return pool.filter(item => viewGroupIdForItem(item, skuMap, meta.attr) === groupId);
  }
  return (filteredItems || []).filter(item => itemGroupId(item) === asSku(groupId));
}

function groupItemsForView(items, skuToObject) {
  const attr = (viewToolbarPreview.groupByAttrs || [])[0];
  if (!attr) return groupItemsByIg(items);
  const skuMap = skuToObject || buildSkuMap(objectData);
  const groups = {};
  const orderedGroupIds = [];
  (items || []).forEach(item => {
    const groupIdStr = viewGroupIdForItem(item, skuMap, attr);
    if (!groups[groupIdStr]) {
      groups[groupIdStr] = [];
      orderedGroupIds.push(groupIdStr);
    }
    groups[groupIdStr].push(item);
  });
  return { groups, orderedGroupIds };
}

function applyViewToolbarOrder(groups, orderedGroupIds, skuToObject) {
  const attrs = viewToolbarPreview.sortSelected || [];
  if (!attrs.length) return { groups, orderedGroupIds };
  const skuMap = skuToObject || buildSkuMap(objectData);
  const valueOrderMap = buildValueOrderMap();
  const nextGroups = {};
  orderedGroupIds.forEach(groupId => {
    if (groupOrderMap.has(groupId)) {
      nextGroups[groupId] = groups[groupId];
      return;
    }
    const sorted = sortItemsByViewAttrs(groups[groupId], attrs, skuMap, valueOrderMap);
    nextGroups[groupId] = sorted;
    groupOrderMap.set(groupId, sorted.map(itemSku));
  });
  const sortedIds = orderedGroupIds.slice().sort((idA, idB) => {
    const a = (nextGroups[idA] && nextGroups[idA][0]) || null;
    const b = (nextGroups[idB] && nextGroups[idB][0]) || null;
    if (!a && !b) return 0;
    if (!a) return 1;
    if (!b) return -1;
    return compareItemsByAttrs(a, b, attrs, skuMap, valueOrderMap);
  });
  return { groups: nextGroups, orderedGroupIds: sortedIds };
}

function resetGroupOrderForViewToolbar() {
  groupOrderMap.clear();
  if (!(viewToolbarPreview.groupByAttrs || []).length && !(viewToolbarPreview.sortSelected || []).length && window.originalGroupOrderMap) {
    window.originalGroupOrderMap.forEach((skus, id) => {
      groupOrderMap.set(id, [...skus]);
    });
  }
}

function orderedGroupItems(groupIdStr, groupItems) {
  if (!groupOrderMap.has(groupIdStr)) {
    groupOrderMap.set(groupIdStr, groupItems.map(itemSku));
  }
  const orderedSkus = groupOrderMap.get(groupIdStr);
  if (!Array.isArray(orderedSkus)) return groupItems.slice();
  return groupItems.slice().sort((a, b) =>
    orderedSkus.indexOf(itemSku(a)) - orderedSkus.indexOf(itemSku(b))
  );
}

function defaultMergedDetails(groupIdStr) {
  const mergedGroupData = mergedGroups.get(groupIdStr);
  if (!mergedGroupData) return "";
  let mergedContent = "";
  (mergedGroupData.originalGroups || []).forEach(originalGroupId => {
    const originalGroupInfo = objectData.find(o => itemSku(o) === asSku(originalGroupId)) || {};
    mergedContent += `${originalGroupId}, ${originalGroupInfo.name || ""}, ${originalGroupInfo.brand_logo || ""}\n`;
    ["ventajas", "aplicaciones", "especificaciones", "incluye"].forEach(field => {
      if (originalGroupInfo[field]) {
        const fieldValue = String(originalGroupInfo[field])
          .replace(/<special[^>]*>|<\/special>|<strong>|<\/strong>/gi, "")
          .replace(/<br\s*\/?>|<\/br>/gi, "\n");
        mergedContent += `${field.charAt(0).toUpperCase() + field.slice(1)}:\n${fieldValue}\n\n`;
      }
    });
    mergedContent += "--------------------\n\n";
  });
  return mergedContent.trim();
}

function createGroupsToolbar() {
  const controlsDiv = document.createElement("div");
  controlsDiv.className = "groups-controls";

  const mergeBtn = document.createElement("button");
  mergeBtn.className = "btn btn-primary";
  mergeBtn.textContent = "Agrupar (bloques)";
  mergeBtn.addEventListener("click", mergeSelectedGroups);

  const mergeVisibleBtn = document.createElement("button");
  mergeVisibleBtn.className = "btn btn-warning";
  mergeVisibleBtn.textContent = "Agrupar visibles";
  mergeVisibleBtn.title = "Agrupa solo los items visibles en pantalla";
  mergeVisibleBtn.addEventListener("click", mergeVisibleItemsOnly);

  const selectAllBtn = document.createElement("button");
  selectAllBtn.className = "btn btn-secondary";
  selectAllBtn.textContent = "Seleccionar Todos";
  selectAllBtn.addEventListener("click", selectAllGroups);

  const deselectAllBtn = document.createElement("button");
  deselectAllBtn.className = "btn btn-outline-secondary";
  deselectAllBtn.textContent = "Deseleccionar Todos";
  deselectAllBtn.addEventListener("click", deselectAllGroups);

  const selectionCount = document.createElement("span");
  selectionCount.className = "selection-count";
  selectionCount.textContent = selectedGroups.size > 0 ? `(${selectedGroups.size} seleccionados)` : "";

  controlsDiv.appendChild(mergeBtn);
  controlsDiv.appendChild(mergeVisibleBtn);
  controlsDiv.appendChild(selectAllBtn);
  controlsDiv.appendChild(deselectAllBtn);
  controlsDiv.appendChild(selectionCount);

  const vistaContainer = document.createElement("div");
  vistaContainer.style.display = "flex";
  vistaContainer.style.alignItems = "center";
  vistaContainer.style.marginLeft = "auto";
  vistaContainer.style.gap = "10px";

  const vistaIcon = document.createElement("i");
  vistaIcon.className = "bi bi-columns-gap";
  vistaIcon.style.fontSize = "1.1em";

  const vistaLabel = document.createElement("label");
  vistaLabel.textContent = "View";
  vistaLabel.style.fontWeight = "600";
  vistaLabel.style.fontSize = "1em";
  vistaLabel.htmlFor = "viewModeDropdown";
  vistaLabel.style.margin = "0";

  const viewDropdown = document.createElement("select");
  viewDropdown.className = "form-select view-mode-dropdown";
  viewDropdown.id = "viewModeDropdown";
  viewDropdown.style.width = "150px";
  ["table", "grid", "list"].forEach(opt => {
    const option = document.createElement("option");
    option.value = opt;
    option.textContent = opt;
    viewDropdown.appendChild(option);
  });

  const cmsIgValue = asSku(filteredItems[0]?.["CMS IG"]);
  if (cmsIgValue && Array.isArray(categoryData)) {
    const matchedItem = categoryData.find(item => asSku(item.image) === `W${cmsIgValue}.png`);
    if (matchedItem && matchedItem.enable_table_view) {
      const viewValue = String(matchedItem.enable_table_view).toLowerCase();
      if (Array.from(viewDropdown.options).some(opt => opt.value === viewValue)) {
        viewDropdown.value = viewValue;
      }
    }
  }
  if (viewToolbarPreview.tableView && Array.from(viewDropdown.options).some(opt => opt.value === viewToolbarPreview.tableView)) {
    viewDropdown.value = viewToolbarPreview.tableView;
  }
  viewDropdown.addEventListener("change", () => {
    viewToolbarPreview.tableView = viewDropdown.value;
  });

  const viewGroupBtn = document.createElement("button");
  viewGroupBtn.type = "button";
  viewGroupBtn.className = "btn btn-sm btn-outline-primary";
  viewGroupBtn.id = "viewGroupBtn";
  viewGroupBtn.style.marginLeft = "8px";
  const groupCount = (viewToolbarPreview.groupByAttrs || []).length;
  viewGroupBtn.textContent = groupCount ? `Agrupar (${groupCount})` : "Agrupar";
  viewGroupBtn.addEventListener("click", () => {
    openViewGroupModal(getAvailableViewAttributes());
  });

  const viewSortBtn = document.createElement("button");
  viewSortBtn.type = "button";
  viewSortBtn.className = "btn btn-sm btn-outline-primary";
  viewSortBtn.id = "viewSortBtn";
  const sortCount = (viewToolbarPreview.sortSelected || []).length;
  viewSortBtn.textContent = sortCount ? `Ordenar (${sortCount})` : "Ordenar";
  viewSortBtn.addEventListener("click", () => {
    openViewSortModal(getAvailableViewAttributes());
  });

  vistaContainer.appendChild(vistaIcon);
  vistaContainer.appendChild(vistaLabel);
  vistaContainer.appendChild(viewDropdown);
  vistaContainer.appendChild(viewGroupBtn);
  vistaContainer.appendChild(viewSortBtn);
  controlsDiv.appendChild(vistaContainer);
  return controlsDiv;
}

function renderGroupBlock({ groupIdStr, groupItems, skuToObject, highlightAttribute = null, customAttributes = null, extraClass = "" }) {
  const orderedItems = orderedGroupItems(groupIdStr, groupItems);
  const viewMeta = parseViewGroupId(groupIdStr);
  let groupInfo = skuToObject[groupIdStr] || {};
  if (viewMeta && groupItems[0]) {
    const firstIg = itemGroupId(groupItems[0]);
    const firstObj = skuToObject[itemSku(groupItems[0])] || {};
    const igInfo = skuToObject[firstIg] || {};
    groupInfo = {
      ...igInfo,
      name: viewMeta.value || "(vacío)",
      image: igInfo.image || firstObj.image,
      brand_logo: firstObj.brand_logo || igInfo.brand_logo
    };
  }
  const isMergedGroup = mergedGroups.has(groupIdStr);
  const isSeparatedGroup = groupIdStr.startsWith("split-") || groupIdStr.startsWith("split-visible-");
  const isViewGroup = !!viewMeta;

  const groupDiv = document.createElement("div");
  groupDiv.className = `group-container${extraClass ? " " + extraClass : ""}${isMergedGroup ? " merged-group" : ""}${isSeparatedGroup ? " separated-group" : ""}${isViewGroup ? " view-grouped" : ""}`;
  groupDiv.dataset.groupId = groupIdStr;

  const checkboxDiv = document.createElement("div");
  checkboxDiv.className = "group-checkbox-container";
  checkboxDiv.innerHTML = `
      <input type="checkbox" class="group-checkbox" id="group-${groupIdStr}"
             data-group-id="${groupIdStr}"
             ${selectedGroups.has(groupIdStr) ? "checked" : ""}>
      <label for="group-${groupIdStr}"></label>
    `;
  groupDiv.appendChild(checkboxDiv);

  const headerDiv = document.createElement("div");
  headerDiv.className = "group-header";
  const headerContentDiv = document.createElement("div");
  headerContentDiv.className = "group-header-content";

  const leftContainer = document.createElement("div");
  leftContainer.className = "group-header-left";
  leftContainer.appendChild(createProductImageElement(groupInfo.image));

  const infoDiv = document.createElement("div");
  infoDiv.className = "group-info";
  const titleContainer = document.createElement("div");
  titleContainer.className = "group-title-container";

  if (isViewGroup) {
    const title = document.createElement("h2");
    title.className = "group-title";
    title.textContent = viewMeta.value || "(vacío)";
    titleContainer.appendChild(title);
    const hint = document.createElement("div");
    hint.className = "view-group-hint";
    hint.textContent = `Agrupado por ${String(viewMeta.attr).split(",").map(a => attrLabel(a.trim())).join(", ")}`;
    titleContainer.appendChild(hint);
  } else if (isMergedGroup) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "group-title-input";
    input.value = groupInfo.name || groupIdStr;
    input.style.fontSize = "1.1rem";
    input.style.width = "90%";
    input.addEventListener("blur", function() {
      const newTitle = this.value.trim();
      if (!newTitle) return;
      const groupObj = objectData.find(o => itemSku(o) === groupIdStr);
      if (groupObj) groupObj.name = newTitle;
      const mergedGroup = mergedGroups.get(groupIdStr);
      if (mergedGroup) mergedGroup.name = newTitle;
    });
    titleContainer.appendChild(input);
  } else {
    const title = document.createElement("h2");
    title.className = "group-title";
    const link = document.createElement("a");
    link.href = `https://www.travers.com.mx/${groupIdStr}`;
    link.target = "_blank";
    link.textContent = groupInfo.name || groupIdStr;
    title.appendChild(link);
    titleContainer.appendChild(title);
  }
  infoDiv.appendChild(titleContainer);
  infoDiv.appendChild(createBrandLogoElement(groupInfo.brand_logo));
  if (groupInfo.sku) {
    const skuP = document.createElement("p");
    skuP.textContent = "SKU: " + groupInfo.sku;
    infoDiv.appendChild(skuP);
  }
  leftContainer.appendChild(infoDiv);
  headerContentDiv.appendChild(leftContainer);
  headerContentDiv.appendChild(createGroupHeaderRight({
    groupIdStr,
    groupItems: orderedItems,
    skuToObject,
    isMergedGroup,
    groupDiv
  }));
  headerDiv.appendChild(headerContentDiv);

  const detailsContainer = document.createElement("div");
  detailsContainer.className = "group-details-container";
  const toggleDetailsBtn = document.createElement("button");
  toggleDetailsBtn.className = "toggle-details-btn";
  toggleDetailsBtn.textContent = "▼ Detalles";
  toggleDetailsBtn.setAttribute("aria-expanded", "false");
  const detailsDiv = document.createElement("div");
  detailsDiv.className = "group-extra-details";
  detailsDiv.style.display = "none";

  if (isMergedGroup) {
    const mergedTextarea = document.createElement("textarea");
    mergedTextarea.className = "form-control merged-group-textarea";
    mergedTextarea.rows = 10;
    mergedTextarea.value = (getMergedGroupDetails(groupIdStr) || defaultMergedDetails(groupIdStr)).trim();
    const saveBtn = document.createElement("button");
    saveBtn.className = "btn btn-sm btn-primary save-merged-btn";
    saveBtn.textContent = "Guardar Cambios";
    saveBtn.addEventListener("click", function() {
      saveMergedGroupDetails(groupIdStr, mergedTextarea.value);
    });
    detailsDiv.appendChild(mergedTextarea);
    detailsDiv.appendChild(saveBtn);
  } else {
    let detailsHtml = "";
    if (groupInfo.details && groupInfo.details.trim() !== "") {
      detailsHtml = groupInfo.details.replace(/\n/g, "<br>");
    } else {
      if (groupInfo.ventajas) detailsHtml += `<div><strong>Ventajas:</strong><br> ${groupInfo.ventajas}</div><br>`;
      if (groupInfo.aplicaciones) detailsHtml += `<div><strong>Aplicaciones:</strong><br> ${groupInfo.aplicaciones}</div><br>`;
      if (groupInfo.especificaciones) detailsHtml += `<div><strong>Especificaciones:</strong><br> ${groupInfo.especificaciones}</div><br>`;
      if (groupInfo.incluye) detailsHtml += `<div><strong>Incluye:</strong><br> ${groupInfo.incluye}</div><br>`;
    }
    detailsDiv.innerHTML = `
  <div class="group-details-text">${detailsHtml || "<em>Sin detalles</em>"}</div>
  <textarea class="group-details-textarea form-control" style="display:none;" rows="6">${groupInfo.details || ""}</textarea>
`;
  }

  toggleDetailsBtn.addEventListener("click", function() {
    const expanded = toggleDetailsBtn.getAttribute("aria-expanded") === "true";
    toggleDetailsBtn.setAttribute("aria-expanded", !expanded);
    detailsDiv.style.display = expanded ? "none" : "block";
    toggleDetailsBtn.textContent = expanded ? "▼ Detalles" : "▲ Detalles";
  });
  detailsContainer.appendChild(toggleDetailsBtn);
  detailsContainer.appendChild(detailsDiv);
  headerDiv.appendChild(detailsContainer);
  groupDiv.appendChild(headerDiv);

  createItemsTable(groupDiv, orderedItems, skuToObject, highlightAttribute, customAttributes);
  output.appendChild(groupDiv);

  const groupCheckbox = groupDiv.querySelector(".group-checkbox");
  if (groupCheckbox) {
    groupCheckbox.addEventListener("change", function() {
      if (this.checked) selectedGroups.add(this.dataset.groupId);
      else selectedGroups.delete(this.dataset.groupId);
      const selectionCount = document.querySelector(".selection-count");
      if (selectionCount) {
        selectionCount.textContent = selectedGroups.size > 0 ? `(${selectedGroups.size} seleccionados)` : "";
      }
    });
  }
  return groupDiv;
}

function renderGroupsView({ items, skuToObject, bannerHtml = "", highlightAttribute = null, extraClass = "", getCustomAttributes = null }) {
  const skuMap = skuToObject || buildSkuMap(objectData);
  output.innerHTML = bannerHtml || "";
  if (!bannerHtml) createStatusMessage();
  output.appendChild(createGroupsToolbar());

  const { groups, orderedGroupIds } = groupItemsByIg(items);
  orderedGroupIds.forEach(groupIdStr => {
    const groupItems = groups[groupIdStr];
    if (!groupItems || !groupItems.length) return;
    renderGroupBlock({
      groupIdStr,
      groupItems,
      skuToObject: skuMap,
      highlightAttribute,
      customAttributes: typeof getCustomAttributes === "function" ? getCustomAttributes(groupItems) : null,
      extraClass
    });
  });
  setVisibleItems(items);
}

function processItemGroups(skuToObject) {
  renderGroupsView({ items: filteredItems, skuToObject });
}

function renderMergedGroups(skuToObject) {
  renderGroupsView({ items: filteredItems, skuToObject });
}

function saveGroupDetails(groupId, updatedDetails) {
  // Buscar y actualizar en objectData principal
  const groupIndex = objectData.findIndex(o => String(o.SKU) === String(groupId));
  if (groupIndex !== -1) {
      // Conservar todos los datos existentes y solo actualizar los modificados
      objectData[groupIndex] = { 
          ...objectData[groupIndex], 
          ...updatedDetails 
      };
  }
  
  // Si es un grupo fusionado, actualizar también en mergedGroups
  if (mergedGroups.has(groupId)) {
      const mergedGroup = mergedGroups.get(groupId);
      mergedGroups.set(groupId, {
          ...mergedGroup,
          name: updatedDetails.name || mergedGroup.name,
          ventajas: updatedDetails.ventajas || mergedGroup.ventajas,
          aplicaciones: updatedDetails.aplicaciones || mergedGroup.aplicaciones,
          especificaciones: updatedDetails.especificaciones || mergedGroup.especificaciones,
          incluye: updatedDetails.incluye || mergedGroup.incluye
      });
  }
  
  // Guardar en localStorage para persistencia
  localStorage.setItem('modifiedGroups', JSON.stringify({
      objectData,
      mergedGroups: Array.from(mergedGroups.entries())
  }));
}

// Convierte todas las celdas del grupo a inputs (solo si no son ya input)

function getColumnHeaderName(th) {
  return (th && (th.getAttribute("data-attribute") || th.textContent || "")).trim();
}

function applyColumnBulkValue(table, colIndex, value) {
  Array.from(table.tBodies[0]?.rows || []).forEach(row => {
    if (row.classList.contains("sub-table-header")) return;
    const cell = row.cells[colIndex];
    if (!cell || cell.classList.contains("not-editable")) return;
    const input = cell.querySelector("input.table-input, input");
    if (!input) return;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function openColumnBulkHeaderInput(th) {
  if (th.querySelector("input.column-bulk-input")) {
    th.querySelector("input.column-bulk-input").focus();
    return;
  }
  const table = th.closest("table");
  const colIndex = Array.from(th.parentElement.cells).indexOf(th);
  const colName = getColumnHeaderName(th);
  th.setAttribute("data-attribute", colName);
  const input = document.createElement("input");
  input.type = "text";
  input.className = "form-control form-control-sm column-bulk-input";
  input.placeholder = attrLabel(colName);
  input.title = "Este valor se aplica a toda la columna";
  input.addEventListener("click", e => e.stopPropagation());
  input.addEventListener("mousedown", e => e.stopPropagation());
  input.addEventListener("input", () => applyColumnBulkValue(table, colIndex, input.value));
  th.textContent = "";
  th.appendChild(input);
  input.focus();
}

function restoreColumnBulkHeaders(table) {
  if (!table || !table.tHead) return;
  Array.from(table.tHead.querySelectorAll("th[data-attribute]")).forEach(th => {
    const name = th.getAttribute("data-attribute");
    if (th.querySelector("input.column-bulk-input") && name) {
      th.textContent = attrLabel(name);
    }
  });
}

function handleColumnHeaderBulkClick(e) {
  const th = e.target.closest("th");
  if (!th || !th.classList.contains("bulk-editable-th")) return;
  if (e.target.closest("input, .drag-reset-btn")) return;
  e.preventDefault();
  e.stopPropagation();
  openColumnBulkHeaderInput(th);
}

function makeGroupItemsEditable(groupDiv, groupId) {
  const table = groupDiv.querySelector('table');
  if (!table) return;

  const validAttrs = new Set(
    Object.keys(objectData[0] || {}).filter(k => k !== "marca" && k !== "item_code" && k !== "SKU")
  );

  const headerCells = table.tHead ? table.tHead.rows[0].cells : [];
  const skipColumns = new Set(["×", "Origen", "marca", "item_code"]);

  Array.from(table.tBodies[0].rows).forEach(row => {
    if (row.classList.contains('sub-table-header')) return;

    Array.from(row.cells).forEach((cell, i) => {
      if (cell.querySelector('input,select') || cell.classList.contains('not-editable')) return;

      let colName = getColumnHeaderName(headerCells[i]);
      if (skipColumns.has(colName)) return;
      if (colName && !validAttrs.has(colName)) return;

      const prevVal = cell.textContent.trim();
      const input = document.createElement('input');
      input.type = "text";
      input.value = prevVal;
      input.className = "form-control form-control-sm table-input";
      input.style.minWidth = "80px";
      input.dataset.sku = row.dataset.sku || "";
      input.dataset.attribute = colName;
      cell.textContent = "";
      cell.appendChild(input);
    });
  });

  Array.from(headerCells).forEach(th => {
    const colName = getColumnHeaderName(th);
    if (th.classList.contains("drag-handle-column")) return;
    if (skipColumns.has(colName)) return;
    if (colName && !validAttrs.has(colName)) return;
    th.classList.add("bulk-editable-th");
    if (!th.getAttribute("data-attribute") && colName) {
      th.setAttribute("data-attribute", colName);
    }
  });

  table.classList.add("editing-columns");
  if (table.tHead && !table.dataset.bulkEditBound) {
    table.dataset.bulkEditBound = "true";
    table.tHead.addEventListener("click", handleColumnHeaderBulkClick);
  }
}

function saveGroupItemEdits(groupDiv, groupIdStr) {
  const table = groupDiv.querySelector('table');
  restoreColumnBulkHeaders(table);
  if (table) {
    table.classList.remove("editing-columns");
    table.dataset.bulkEditBound = "";
  }

  const inputs = groupDiv.querySelectorAll('.table-input');

  inputs.forEach(input => {
    const cell = input.closest('td');
    const row = input.closest('tr');
    let sku = null;
    let attribute = null;

    if (input.dataset.sku && input.dataset.attribute) {
      sku = input.dataset.sku;
      attribute = input.dataset.attribute;
    } else {
      sku = row.dataset.sku || row.getAttribute('data-sku');
      const colIndex = Array.from(row.cells).indexOf(cell);
      const th = table && table.tHead ? table.tHead.rows[0].cells[colIndex] : null;
      attribute = getColumnHeaderName(th);
    }

    if (sku && attribute) {
      const obj = objectData.find(o => String(o.SKU) === String(sku));
      if (obj) {
        obj[attribute] = input.value;
      }
      const item = filteredItems.find(o => String(o.SKU) === String(sku));
      if (item) {
        item[attribute] = input.value;
      }
    }
  });

  showTemporaryMessage('Cambios guardados correctamente');
}

function loadSavedChanges() {
  const savedData = localStorage.getItem('modifiedGroups');
  if (savedData) {
      const { objectData: savedObjectData, mergedGroups: savedMergedGroups } = JSON.parse(savedData);
      
      // Fusionar cambios guardados con los datos actuales
      if (savedObjectData) {
          objectData = objectData.map(item => {
              const savedItem = savedObjectData.find(s => String(s.SKU) === String(item.SKU));
              return savedItem ? { ...item, ...savedItem } : item;
          });
      }
      
      if (savedMergedGroups) {
          mergedGroups.clear();
          const entries = Array.isArray(savedMergedGroups) ? savedMergedGroups : [];
          entries.forEach(entry => {
            if (Array.isArray(entry) && entry.length >= 2) mergedGroups.set(entry[0], entry[1]);
          });
      }
  }
}

function initializeData(initialObjectData, initialFilteredItems) {
  // Cargar datos iniciales
  objectData = initialObjectData;
  filteredItems = initialFilteredItems;
  
  // Cargar modificaciones guardadas
  loadSavedChanges();
  
  // Inicializar groupOrderMap si es necesario
  if (!groupOrderMap) {
      groupOrderMap = new Map();
  }
}

function createItemsTable(container, groupItems, skuToObject, highlightAttribute = null, customAttributes = null) {
  // Remueve tabla anterior si existe
  const existingHeader = container.querySelector('.group-header');
  const plecaDiv = container.querySelector('.group-details-pleca');
  const existingTable = container.querySelector('.table-responsive');
  if (existingTable) existingTable.remove();

  const groupId = groupItems[0]?.["IG ID"] || groupItems[0]?.SKU || groupItems[0]?.sku;
  const isMergedGroup = typeof mergedGroups !== "undefined" && mergedGroups.has(groupId);
  if (isMergedGroup) container.classList.add('merged-group');

  const table = document.createElement("table");
  table.className = "table table-striped table-bordered sticky-table-header attribute-table";
  table.style.width = "100%";
  table.style.tableLayout = "fixed";

  // FILTRA SKUs DUPLICADOS SOLO EN ESTE GRUPO
  const seenSkus = new Set();
  const uniqueGroupItems = groupItems.filter(item => {
    const sku = item.SKU || item.sku;
    if (seenSkus.has(sku)) return false;
    seenSkus.add(sku);
    return true;
  });

  // Obtener atributos ordenados
  let orderedAttributes;
  if (customAttributes) {
    orderedAttributes = customAttributes.map(attr => ({
      attribute: attr.trim(),
      order: 0,
      isForced: typeof forcedColumns !== "undefined" && forcedColumns.includes(attr.trim())
    }));
  } else {
    orderedAttributes = typeof getOrderedAttributes === "function"
      ? getOrderedAttributes(uniqueGroupItems, skuToObject)
      : Object.keys(uniqueGroupItems[0] || {}).map(attr => ({ attribute: attr, order: 0, isForced: false }));
  }

  // Filtrar atributos según showEmptyAttributes
  const filteredAttributes = orderedAttributes.filter(attr => {
    if (typeof showEmptyAttributes !== "undefined" && showEmptyAttributes) return true;
    return uniqueGroupItems.some(item => {
      const details = skuToObject[itemSku(item)] || {};
      if (attr.attribute === "product_ranking") {
        return (item.product_ranking || "").toString().trim();
      }
      return details[attr.attribute]?.toString().trim();
    });
  });

  // Detección de SKUs repetidos SOLO EN LA TABLA ACTUAL
  const allSkus = uniqueGroupItems.map(item => item.sku || item.SKU || "").filter(x => x);
  const skuCounts = {};
  allSkus.forEach(sku => {
    skuCounts[sku] = (skuCounts[sku] || 0) + 1;
  });
  const duplicatedSkus = Object.keys(skuCounts).filter(sku => skuCounts[sku] > 1);

  // Crear THEAD y guardar los TH para sub-header
  let theadRowCells = '';
  theadRowCells += `
    <th style='width: 10px;' class='drag-handle-column'>
      <span class='drag-reset-btn' title='Reordenar a estado original'>×</span>
    </th>
  `;
  filteredAttributes.forEach(attr => {
    let isAllEmpty = true;
    for (const item of uniqueGroupItems) {
      const details = skuToObject[itemSku(item)] || {};
      if (attr.attribute === "product_ranking") {
        if ((item.product_ranking || "").toString().trim()) {
          isAllEmpty = false;
          break;
        }
      } else if (details[attr.attribute]?.toString().trim()) {
        isAllEmpty = false;
        break;
      }
    }
    const isHighlighted = attr.attribute === highlightAttribute;
    const highlightClass = typeof groupDestHighlightAttr !== "undefined" &&
      groupDestHighlightAttr[groupId] === attr.attribute ? 'destination-filled-th' : '';
    theadRowCells += `<th class="${isAllEmpty ? 'empty-header' : ''} ${isHighlighted ? 'highlight-column' : ''} ${highlightClass}" data-attribute="${escapeHtml(attr.attribute)}">${escapeHtml(attrLabel(attr.attribute))}</th>`;
  });
  if (typeof forcedColumns !== "undefined") {
    const existingAttrNames = new Set(filteredAttributes.map(a => a.attribute));
    forcedColumns.forEach(forced => {
      if (existingAttrNames.has(forced)) return;
      let width = "";
      if (forced === "sku") width = "width:95px;min-width:95px;max-width:95px;";
      if (forced === "item_code") width = "width:95px;min-width:95px;max-width:95px;";
      if (forced === "precio") width = "width:58px;min-width:58px;max-width:58px;";
      theadRowCells += `<th style="${width}" data-attribute="${escapeHtml(forced)}">${escapeHtml(attrLabel(forced))}</th>`;
    });
  }
  theadRowCells += `<th style="width:70px;min-width:70px;max-width:70px;" data-attribute="Origen">Origen</th>`;

  let theadHtml = "<thead><tr>" + theadRowCells + "</tr></thead>";

  // Crear TBODY
  const tbody = document.createElement("tbody");
  tbody.id = `tbody-${groupId}`;

  let currentColorClass = 'origen-cell-color1';
  let lastOrigenValue = null;

  uniqueGroupItems.forEach((item, itemIndex) => {

    const details = skuToObject[itemSku(item)] || {};
    const currentItem = typeof filteredItems !== "undefined"
      ? filteredItems.find(fi => (fi.SKU || fi.sku) === (item.SKU || item.sku))
      : null;
    const isMergedItem = item.__originalIGID || item["Original IG ID"];

    const row = document.createElement("tr");
    row.dataset.sku = item.SKU || item.sku;

    // Celda de drag handle
    const dragCell = document.createElement("td");
    dragCell.className = "drag-handle";
    dragCell.innerHTML = '≡';
    dragCell.title = "Arrastrar para reordenar";
    row.appendChild(dragCell);

    // Columnas de atributos normales
    filteredAttributes.forEach((attr, attrIdx) => {
      let originalValue;
      if (attr.attribute === "product_ranking") {
        originalValue = (item.product_ranking || "").toString().trim();
      } else {
        originalValue = details[attr.attribute]?.toString().trim() || "";
      }
      const cellKey = `${item.SKU || item.sku}-${attr.attribute}`;
      const cellData = typeof editedCells !== "undefined" ? editedCells[cellKey] : null;
      const shouldShowInput = !originalValue || (cellData && cellData.wasOriginallyEmpty);
      const isHighlighted = attr.attribute === highlightAttribute;
      const cell = document.createElement("td");
      cell.style.minWidth = "100px";
      if (isHighlighted) {
        cell.classList.add('highlight-cell');
      }
      if (shouldShowInput) {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "form-control form-control-sm table-input";
        input.value = cellData?.value || originalValue;
        input.dataset.sku = item.SKU || item.sku;
        input.dataset.attribute = attr.attribute;
        input.dataset.originallyEmpty = (!originalValue).toString();
        input.addEventListener('input', function() {
          if (typeof editedCells !== "undefined") {
            editedCells[cellKey] = {
              value: this.value,
              wasOriginallyEmpty: this.dataset.originallyEmpty === 'true'
            };
          }
          if (typeof updateCellStyle === "function") {
            updateCellStyle(cell, this.value.trim());
          }
          if (typeof objectData !== "undefined") {
            const itemToUpdate = objectData.find(o => itemSku(o) === asSku(this.dataset.sku));
            if (itemToUpdate) {
              itemToUpdate[this.dataset.attribute] = this.value.trim();
            }
          }
        });
        if (typeof updateCellStyle === "function") {
          updateCellStyle(cell, input.value.trim());
        }
        cell.appendChild(input);
      } else {
        cell.textContent = originalValue;
        if (originalValue.length > 40) {
          cell.style.whiteSpace = "normal";
          cell.style.wordBreak = "break-word";
        }
      }
      row.appendChild(cell);
    });

    // Columnas forzadas con anchos fijos
    if (typeof forcedColumns !== "undefined") {
      const existingAttrNames = new Set(filteredAttributes.map(a => a.attribute));
      forcedColumns.forEach(forced => {
        if (existingAttrNames.has(forced)) return;
        const cell = document.createElement("td");
        let width = "";
        if (forced === "sku") width = "100px";
        if (forced === "item_code") width = "100px";
        if (forced === "precio") width = "100px";
        cell.style.width = width;
        cell.style.minWidth = width;
        cell.style.maxWidth = width;

        const value = details[forced] || details[forced?.toUpperCase?.()] || "";

        if (forced === 'item_code' && value) {
          const link = document.createElement("a");
          link.href = `https://www.travers.com.mx/${encodeURIComponent(value)}`;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = value;
          const code = value.toString().trim();
          if (duplicatedSkus.includes(code)) {
            cell.classList.add("item-code-duplicate");
            cell.title = `item_code duplicado (${skuCounts[code]} veces en la tabla)`;
          }
          cell.appendChild(link);
        } else {
          cell.textContent = value;
        }

        row.appendChild(cell);
      });
    }

    // Columna de origen con ancho fijo
    const originCell = document.createElement("td");
    originCell.style.width = "100px";
    originCell.style.minWidth = "100px";
    originCell.style.maxWidth = "100px";
    let origenValue;
    // CAMBIO: SIEMPRE muestra el IG ID original si existe, aunque se agrupe varias veces
    origenValue = item["Original IG ID"] || item.__originalIGID || "-";
    if (origenValue !== "-") {
      if (lastOrigenValue !== origenValue) {
        currentColorClass = currentColorClass === 'origen-cell-color1'
          ? 'origen-cell-color2'
          : 'origen-cell-color1';
        lastOrigenValue = origenValue;
      }
      originCell.textContent = origenValue;
      originCell.classList.add(currentColorClass);
      originCell.style.fontSize = "0.8em";
      originCell.style.color = "#666";
    } else {
      originCell.textContent = "-";
      originCell.style.fontSize = "0.8em";
      originCell.style.color = "#28a745";
      originCell.style.fontWeight = "bold";
    }
    row.appendChild(originCell);
    tbody.appendChild(row);
  });

  table.innerHTML = theadHtml;
  table.appendChild(tbody);

  if (typeof Sortable !== 'undefined') {
    new Sortable(tbody, {
      animation: 150,
      handle: '.drag-handle',
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      onEnd: function(evt) {
        if (typeof handleRowReorder === "function") {
          handleRowReorder(evt);
        }
      }
    });
  }

  if (typeof setupRowSelection === "function") {
    setupRowSelection(table);
  }

  const dragResetBtn = table.querySelector('.drag-reset-btn');
  if (dragResetBtn) {
    dragResetBtn.addEventListener('click', function() {
      if (typeof resetGroupOrder === "function") {
        resetGroupOrder(groupId);
      }
    });
  }

  if (!groupTableStyleInjected) {
    const style = document.createElement('style');
    style.id = 'group-table-cell-css';
    style.textContent = `
    .origen-cell-color1 { background-color: #e8f5e9 !important; }
    .origen-cell-color2 { background-color: #e3f2fd !important; }
    .drag-handle-column {
      position: relative;
    }
    .drag-reset-btn {
      position: absolute;
      top: 0;
      right: 0;
      cursor: pointer;
      font-size: 16px;
      padding: 0 3px;
      color: #999;
      z-index: 10;
    }
    .drag-reset-btn:hover {
      color: #333;
      background-color: #eee;
      border-radius: 3px;
    }
  `;
    document.head.appendChild(style);
    groupTableStyleInjected = true;
  }

  const tableContainer = document.createElement("div");
  tableContainer.className = "table-responsive";
  tableContainer.appendChild(table);

  if (plecaDiv) {
    plecaDiv.insertAdjacentElement('afterend', tableContainer);
  } else if (existingHeader) {
    existingHeader.insertAdjacentElement('afterend', tableContainer);
  } else {
    container.appendChild(tableContainer);
  }
}


// === POPUP/MODAL PARA ORDENAR GRUPO POR ATRIBUTOS ===

function updateCellStyle(cell, hasValue) {
  cell.classList.toggle('filled-cell', !!hasValue);
  cell.classList.toggle('empty-cell', !hasValue);
}

function clearEditedCells() {
  editedCells = {};
}

function applyCategoryTables() {
  if (!filteredItems.length || !objectData.length) {
    alert("Primero debes cargar los archivos necesarios");
    return;
  }
  currentViewState.catTables = true;
  currentViewState.webOrder = false;
  currentViewState.catOrder = false;
  renderGroupsView({
    items: filteredItems,
    getCustomAttributes: (groupItems) => {
      const groupObj = groupItems.find(item => item.table_attributes_cat) || groupItems[0];
      if (!groupObj || !groupObj.table_attributes_cat) return null;
      return String(groupObj.table_attributes_cat)
        .replace(/\s+/g, ",")
        .split(",")
        .map(attr => attr.trim())
        .filter(attr => attr && attr !== "marca" && attr !== "sku" && attr !== "price");
    }
  });
}
