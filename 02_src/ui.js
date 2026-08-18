// ui.js — layout, mensajes y modales

function clearAllChecks() {
  const checkboxes = document.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach(checkbox => {
    checkbox.checked = false;
  });
}

function confirmSeparateGroupModal() {
  const { groupId, groupItems, selectedAttr, selectedValue } = separateGroupModalState;
  if (!groupId || !groupItems.length || !selectedAttr || !selectedValue) {
    showTemporaryMessage("Selecciona atributo y valor para separar.");
    return;
  }
  // Genera base de IG ID único con timestamp
  const baseId = `split-${Date.now()}`;
  const newGroupId = `${baseId}2`;
  const newOldGroupId = `${baseId}1`;
  const skuToObject = buildSkuMap(objectData);
  // Items que se van al nuevo grupo
  const itemsToMove = groupItems.filter(item => {
    const val = (skuToObject[itemSku(item)]?.[selectedAttr] || "").toString().trim().replace(/["']/g, "");
    const selected = (selectedValue || "").toString().trim().replace(/["']/g, "");
    return val === selected;
  });
  // Items que permanecen en el grupo original
  const itemsToKeep = groupItems.filter(item => {
    const val = (skuToObject[itemSku(item)]?.[selectedAttr] || "").toString().trim().replace(/["']/g, "");
    const selected = (selectedValue || "").toString().trim().replace(/["']/g, "");
    return val !== selected;
  });
  // Actualiza IG ID de los items movidos
  itemsToMove.forEach(item => {
    if (!item.__originalIGID && !item["Original IG ID"]) {
      item.__originalIGID = item["IG ID"];
      item["Original IG ID"] = item["IG ID"];
    }
    item["IG ID"] = newGroupId;
  });
  // Actualiza IG ID de los items que permanecen (grupo viejo)
  itemsToKeep.forEach(item => {
    if (!item.__originalIGID && !item["Original IG ID"]) {
      item.__originalIGID = item["IG ID"];
      item["Original IG ID"] = item["IG ID"];
    }
    item["IG ID"] = newOldGroupId;
  });

  // Elimina todos los items del grupo original antes de agregar los nuevos
  filteredItems = [
    ...filteredItems.filter(item => String(item["IG ID"]) !== groupId),
    ...itemsToMove,
    ...itemsToKeep
  ];

  // Actualiza groupOrderMap
  groupOrderMap.set(newGroupId, itemsToMove.map(item => item.SKU));
  groupOrderMap.set(newOldGroupId, itemsToKeep.map(item => item.SKU));

  // Opcional: crea objeto grupo en objectData para ambos
  const origGroupObj = objectData.find(o => String(o.SKU) === groupId);
  if (origGroupObj) {
    objectData.push({
      ...origGroupObj,
      SKU: newGroupId,
      name: `[Separado] ${origGroupObj.name || groupId}`,
      "IG ID": newGroupId
    });
    objectData.push({
      ...origGroupObj,
      SKU: newOldGroupId,
      name: `[Restante] ${origGroupObj.name || groupId}`,
      "IG ID": newOldGroupId
    });
    // Elimina el objeto original
    objectData = objectData.filter(o => String(o.SKU) !== groupId);
  }
  closeSeparateGroupModal();
  showTemporaryMessage(`Grupo separado: ${itemsToMove.length} items movidos a ${newGroupId}, ${itemsToKeep.length} items a ${newOldGroupId}`);
  render();
}

function injectSeparateGroupModal() {
  if (document.getElementById('separateGroupModal')) return;
  const modal = document.createElement('div');
  modal.id = 'separateGroupModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="separate-group-modal-backdrop"></div>
    <div class="separate-group-modal-content app-modal-content">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Separar grupo por atributo</h3>
        <button type="button" class="app-modal-close" id="separateGroupCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="separateGroupAttrList"></div>
      </div>
      <div class="app-modal-footer">
        <button id="separateGroupConfirmBtn" class="btn btn-warning btn-sm">Separar</button>
        <button id="separateGroupCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // SOLO para separar grupo: CSS exclusivo
  if (!document.getElementById('separate-group-css')) {
    const style = document.createElement('style');
    style.id = 'separate-group-css';
    style.textContent = `
      .separate-group-modal-backdrop {position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.2);}
      .separate-group-modal-content {
        background:white;max-width:400px;padding:24px 18px 18px 18px;border-radius:8px;
        box-shadow:0 6px 32px 0 #2222;position:fixed;top:50%;left:50%;
        transform:translate(-50%,-50%);
      }
      .separate-group-row {display:flex;align-items:center;gap:8px;padding:3px 0;}
      .separate-group-row.selected {background:#fffbe6;}
      .separate-group-row label {flex:1;}
    `;
    document.head.appendChild(style);
  }

  document.getElementById('separateGroupCancelBtn').onclick = closeSeparateGroupModal;
  document.getElementById('separateGroupCloseBtn').onclick = closeSeparateGroupModal;
  ensureAppModalCss();
}

function openSeparateGroupModal(groupIdStr, groupItems) {
  separateGroupModalState.groupId = groupIdStr;
  separateGroupModalState.groupItems = groupItems;
  separateGroupModalState.selectedAttr = null;
  separateGroupModalState.selectedValue = null;

const statsAttrs = Array.from(document.querySelectorAll('.attribute-stats-table tbody tr td select'))
  .map(sel => sel.getAttribute('data-attribute'))
  .filter(attr => attr && !excludedAttributes.has(attr))
  .sort((a, b) => a.localeCompare(b)); // <-- Ordena alfabéticamente

  // Obtén valores únicos por atributo en el grupo
  const skuToObject = buildSkuMap(objectData);
  const attrValuesMap = {};
  statsAttrs.forEach(attr => {
    attrValuesMap[attr] = new Set();
    groupItems.forEach(item => {
      const val = (skuToObject[itemSku(item)]?.[attr] || "").toString().trim();
      if (val) attrValuesMap[attr].add(val);
    });
  });

  // Renderiza el modal
  const listDiv = document.getElementById('separateGroupAttrList');
  listDiv.innerHTML = `
    <div>
      <label>Atributo:</label>
      <select id="separateGroupAttrSelect" class="form-control form-control-sm">
        <option value="">Selecciona atributo</option>
        ${statsAttrs.map(attr => `<option value="${escapeHtml(attr)}">${escapeHtml(attrLabel(attr))}</option>`).join('')}
      </select>
    </div>
    <div style="margin-top:10px;">
      <label>Valor:</label>
      <select id="separateGroupValueSelect" class="form-control form-control-sm" disabled>
        <option value="">Selecciona valor</option>
      </select>
    </div>
  `;

  // Listeners para selects
  const attrSelect = document.getElementById('separateGroupAttrSelect');
  const valueSelect = document.getElementById('separateGroupValueSelect');
  attrSelect.onchange = function() {
    const attr = this.value;
    separateGroupModalState.selectedAttr = attr;
    valueSelect.innerHTML = `<option value="">Selecciona valor</option>`;
    if (attr && attrValuesMap[attr]) {
      valueSelect.disabled = false;
      attrValuesMap[attr].forEach(val => {
        valueSelect.innerHTML += `<option value="${val}">${val}</option>`;
      });
    } else {
      valueSelect.disabled = true;
    }
  };
  valueSelect.onchange = function() {
    separateGroupModalState.selectedValue = this.value;
  };

  document.getElementById('separateGroupModal').style.display = 'block';
  document.getElementById('separateGroupConfirmBtn').onclick = confirmSeparateGroupModal;
}

function closeSeparateGroupModal() {
  document.getElementById('separateGroupModal').style.display = 'none';
  separateGroupModalState = { groupId: null, groupItems: [], selectedAttr: null, selectedValue: null };
}

function injectAddStatsAttributeModal() {
  if (document.getElementById('addStatsAttributeModal')) return;
  const modal = document.createElement('div');
  modal.id = 'addStatsAttributeModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content app-modal-tall">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Agregar atributos a la tabla</h3>
        <button type="button" class="app-modal-close" id="addStatsAttrCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="addStatsAttrList"></div>
      </div>
      <div class="app-modal-footer">
        <button id="addStatsAttrConfirmBtn" class="btn btn-primary btn-sm">Agregar</button>
        <button id="addStatsAttrClearBtn" class="btn btn-outline-secondary btn-sm">Limpiar</button>
        <button id="addStatsAttrCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  ensureViewToolbarModalCss();

  // Reutiliza el mismo CSS que el otro modal (solo se añade si no existe)
  if (!document.getElementById('dual-list-css')) {
    const style = document.createElement('style');
    style.id = 'dual-list-css';
    style.textContent = `
      #addStatsAttributeModal, #groupSortModal { position:fixed;z-index:2000;top:0;left:0;width:100vw;height:100vh;display:none; }
      .group-sort-modal-backdrop {position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.2);}
      .group-sort-modal-content {
        background:white;max-width:400px;padding:24px 18px 18px 18px;border-radius:8px;
        box-shadow:0 6px 32px 0 #2222;position:fixed;top:50%;left:50%;
        transform:translate(-50%,-50%);
      }
      .dual-list-modal.compact {
        display: flex;
        gap: 16px;
        justify-content: center;
        align-items: center;
        padding: 8px 0 0 0;
        font-size: 13px;
      }
      .dual-list-col {
        flex:1; min-width:120px; max-width:170px;
      }
      .dual-list-label {
        text-align: center;
        font-weight: 500;
        margin-bottom: 4px;
        font-size: 12px;
        color: #456;
      }
      .dual-list-box {
        border: 1px solid #bbb;
        background: #fafbfc;
        border-radius: 4px;
        min-height: 120px;
        max-height: 160px;
        overflow-y: auto;
        list-style: none;
        margin: 0; padding: 0;
        font-size: 13px;
      }
      .dual-list-box li {
        padding: 4px 7px;
        cursor: pointer;
        user-select: none;
        transition: background 0.13s;
        border-bottom: 1px solid #eee;
        font-size: 13px;
      }
      .dual-list-box li:last-child { border-bottom: none;}
      .dual-list-box li.selected, .dual-list-box li:focus {
        background: #e6f1ff;
        outline: none;
      }
      .dual-list-controls {
        display: flex;
        flex-direction: column;
        gap: 7px;
        justify-content: center;
        align-items: center;
      }
      .dual-list-btn {
        font-size: 1.08em;
        width: 30px; height: 30px;
        border-radius: 50%; border: none;
        background: #f1f4f7;
        color: #456;
        cursor: pointer;
        transition: background 0.15s, color 0.15s;
        padding: 0;
      }
      .dual-list-btn:active, .dual-list-btn:focus { background: #d6e8fd; color: #124;}
      .dual-list-selected li {
        cursor: grab;
      }
      @media (max-width:600px) {
        .dual-list-modal.compact { flex-direction:column; gap:7px;}
        .dual-list-controls { flex-direction:row; gap: 7px;}
      }
    `;
    document.head.appendChild(style);
  }

  document.getElementById('addStatsAttrCancelBtn').onclick = closeAddStatsAttributeModal;
  document.getElementById('addStatsAttrCloseBtn').onclick = closeAddStatsAttributeModal;
}

function openAddStatsAttributeModal() {
  // Blacklist proporcionada
  const blacklist = new Set([
    "SKU", "product.type", "url_key", "product.attribute_set", "product.websites",
    "product.required_options", "stock.manage_stock", "stock.qty", "Price", "Price_View",
    "Short_Description", "Status", "Tax_class_id", "Visibility", "Weight", "name",
    "category.name", "leaf_name_filter", "item_group_id", "catalog_page_number",
    "catalog_cover_image", "image", "small_image", "thumbnail", "ShortDescription",
    "description", "pdp_display_attribute", "pdp_description_attribute", "pdp_short_description_attribute",
    "icon_order", "orden_cms", "algolia_synced_ids", "cost", "manufactuer", "on_order_qty"
  ]);
  // Todos los keys de objectData
  let allAttrs = new Set();
  objectData.forEach(obj => Object.keys(obj).forEach(k => allAttrs.add(k)));
  // Excluye los atributos ya visibles en la tabla de stats
  document.querySelectorAll('.attribute-stats-table tbody tr').forEach(row => {
    const attr = row.querySelector('td select')?.getAttribute('data-attribute');
    if (attr) blacklist.add(attr);
  });
  // Si es la primera vez o tras cerrar: reconstruye el estado
  if (!addStatsModalState.available.length && !addStatsModalState.selected.length) {
    addStatsModalState.available = sortAttrsAlpha(Array.from(allAttrs).filter(attr => !blacklist.has(attr)));
    addStatsModalState.selected = [];
  }
  addStatsModalState.available = sortAttrsAlpha(addStatsModalState.available.slice());

  // Render dual-list
  const listDiv = document.getElementById('addStatsAttrList');
  listDiv.innerHTML = `
    <div class="dual-list-modal compact">
      <div class="dual-list-col">
        <div class="dual-list-label">Disponibles</div>
        <ul id="addStats-available" class="dual-list-box" tabindex="0">
          ${addStatsModalState.available.map(attr => attrListItem(attr)).join('')}
        </ul>
      </div>
      <div class="dual-list-controls">
        <button id="addStats-add" class="dual-list-btn compact-btn">&rarr;</button>
        <button id="addStats-remove" class="dual-list-btn compact-btn">&larr;</button>
      </div>
      <div class="dual-list-col">
        <div class="dual-list-label">Seleccionados</div>
        <ul id="addStats-selected" class="dual-list-box dual-list-selected" tabindex="0">
          ${addStatsModalState.selected.map(attr => attrListItem(attr)).join('')}
        </ul>
      </div>
    </div>
  `;

  // --- Dual-list logic ---
  const availUl = document.getElementById('addStats-available');
  const selUl = document.getElementById('addStats-selected');
  let selectedAvailable = null, selectedSelected = null;

  // Seleccionar disponible (click)
  availUl.onclick = e => {
    if (e.target.tagName === "LI") {
      selectedAvailable = e.target;
      availUl.querySelectorAll('.selected').forEach(li => li.classList.remove('selected'));
      e.target.classList.add('selected');
    }
  };
  // Seleccionar seleccionado (click)
  selUl.onclick = e => {
    if (e.target.tagName === "LI") {
      selectedSelected = e.target;
      selUl.querySelectorAll('.selected').forEach(li => li.classList.remove('selected'));
      e.target.classList.add('selected');
    }
  };
  // Pasar a la derecha (flecha o doble click)
  document.getElementById('addStats-add').onclick = () => {
    if (!selectedAvailable) return;
    const attr = attrFromLi(selectedAvailable);
    addStatsModalState.available = addStatsModalState.available.filter(a => a !== attr);
    addStatsModalState.selected.push(attr);
    openAddStatsAttributeModal(); // rerender visual
  };
  availUl.ondblclick = e => {
    if (e.target.tagName === "LI") {
      const attr = attrFromLi(e.target);
      addStatsModalState.available = addStatsModalState.available.filter(a => a !== attr);
      addStatsModalState.selected.push(attr);
      openAddStatsAttributeModal();
    }
  };

  // Quitar de la derecha (flecha o doble click)
  document.getElementById('addStats-remove').onclick = () => {
    if (!selectedSelected) return;
    const attr = attrFromLi(selectedSelected);
    addStatsModalState.selected = addStatsModalState.selected.filter(a => a !== attr);
    addStatsModalState.available.push(attr);
    openAddStatsAttributeModal();
  };
  selUl.ondblclick = e => {
    if (e.target.tagName === "LI") {
      const attr = attrFromLi(e.target);
      addStatsModalState.selected = addStatsModalState.selected.filter(a => a !== attr);
      addStatsModalState.available.push(attr);
      openAddStatsAttributeModal();
    }
  };

  document.getElementById('addStatsAttributeModal').style.display = 'block';
  document.getElementById('addStatsAttrConfirmBtn').onclick = confirmAddStatsAttributesModal;
  document.getElementById('addStatsAttrClearBtn').onclick = () => {
    addStatsModalState.available = sortAttrsAlpha(addStatsModalState.available.concat(addStatsModalState.selected));
    addStatsModalState.selected = [];
    openAddStatsAttributeModal();
  };
}

function closeAddStatsAttributeModal() {
  const modal = document.getElementById('addStatsAttributeModal');
  if (modal) modal.style.display = 'none';
  addStatsModalState = { available: [], selected: [] };
}

function confirmAddStatsAttributesModal() {
  const attrsToAdd = addStatsModalState.selected;
  if (!window.extraStatsAttributes) window.extraStatsAttributes = new Set();
  attrsToAdd.forEach(attr => window.extraStatsAttributes.add(attr));
  closeAddStatsAttributeModal();
  render();
}

function clearSelections(table = null) {
  if (table) {
    table.querySelectorAll('tr.selected').forEach(row => {
      row.classList.remove('selected');
    });
  } else {
    document.querySelectorAll('.attribute-table tr.selected').forEach(row => {
      row.classList.remove('selected');
    });
  }
}

// Función para actualizar el contador de selección

function updateSelectionCount() {
  const selectedCount = document.querySelectorAll('.attribute-table tr.selected').length;
  const counter = document.getElementById('selection-counter') || createSelectionCounter();
  counter.textContent = selectedCount > 0 ? `${selectedCount} items seleccionados` : '';
}

// Función para crear el contador de selección

function createSelectionCounter() {
  const counter = document.createElement('div');
  counter.id = 'selection-counter';
  document.body.appendChild(counter);
  return counter;
}

// Función para mostrar mensajes temporales

function showTemporaryMessage(message) {
  const existingMessage = document.getElementById('temp-message');
  if (existingMessage) existingMessage.remove();
  
  const msgDiv = document.createElement('div');
  msgDiv.id = 'temp-message';
  msgDiv.textContent = message;
  msgDiv.style.position = 'fixed';
  msgDiv.style.bottom = '20px';
  msgDiv.style.right = '20px';
  msgDiv.style.color = 'white';
  msgDiv.style.padding = '8px 15px';
  msgDiv.style.borderRadius = '4px';
  msgDiv.style.zIndex = '1000';
  msgDiv.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
  
  document.body.appendChild(msgDiv);
  
  setTimeout(() => {
    msgDiv.style.opacity = '0';
    msgDiv.style.transition = 'opacity 0.5s';
    setTimeout(() => msgDiv.remove(), 500);
  }, 3000);
}

function getSelectedItems(groupId = null) {
  const selectedRows = document.querySelectorAll(
    groupId 
      ? `[data-group-id="${groupId}"] .attribute-table tr.selected` 
      : '.attribute-table tr.selected'
  );
  
  return Array.from(selectedRows).map(row => {
    const sku = row.querySelector('[data-sku]')?.dataset.sku || 
                row.querySelector('a[href*="travers.com.mx"]')?.textContent;
    return filteredItems.find(item => item.SKU === sku);
  }).filter(Boolean);
}

function injectGroupSortModal() {
  if (document.getElementById('groupSortModal')) return;
  const modal = document.createElement('div');
  modal.id = 'groupSortModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content app-modal-tall">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Ordenar grupo por atributos</h3>
        <button type="button" class="app-modal-close" id="groupSortCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="groupSortAttrList"></div>
      </div>
      <div class="app-modal-footer">
        <button id="groupSortConfirmBtn" class="btn btn-primary btn-sm">Confirmar</button>
        <button id="groupSortClearBtn" class="btn btn-outline-secondary btn-sm">Limpiar</button>
        <button id="groupSortCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // SOLO para ordenar grupo: CSS propio
  if (!document.getElementById('group-sort-css')) {
    const style = document.createElement('style');
    style.id = 'group-sort-css';
    style.textContent = `
      #groupSortModal, #viewSortModal { position:fixed;z-index:2000;top:0;left:0;width:100vw;height:100vh;display:none; }
      .group-sort-modal-backdrop {position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.2);}
      .group-sort-modal-content {
        background:white;max-width:400px;padding:24px 18px 18px 18px;border-radius:8px;
        box-shadow:0 6px 32px 0 #2222;position:fixed;top:50%;left:50%;
        transform:translate(-50%,-50%);
      }
      .group-sort-attr-row {display:flex;align-items:center;gap:8px;padding:3px 0;}
      .group-sort-attr-row.selected {background:#e6f7ff;}
      .group-sort-attr-row .move-btn {font-size:1.2em;cursor:pointer;background:none;border:none;}
      .group-sort-attr-row .move-btn:disabled {opacity:0.2;}
      .group-sort-attr-row label {flex:1;}
    `;
    document.head.appendChild(style);
  }

  document.getElementById('groupSortCancelBtn').onclick = closeGroupSortModal;
  document.getElementById('groupSortCloseBtn').onclick = closeGroupSortModal;
  ensureAppModalCss();
}

// Estado temporal del modal (por grupo)

// MODAL DE ORDEN: SIEMPRE incluye product_ranking

function openGroupSortModal(groupId, groupItems, skuToObject, attributeList) {
  groupSortModalState.groupId = groupId;
  groupSortModalState.groupItems = groupItems;

  // Incluye todos los atributos de attributeList que no están en excludedAttributes
  let available = attributeList.filter(attr => !excludedAttributes.has(attr));
  let selected = [];

  // Forzar que 'product_ranking' esté siempre al principio
  if (!available.includes("product_ranking")) {
    available.unshift("product_ranking");
  }

  // Forzar que 'marca' esté siempre en la lista (después de product_ranking)
  if (!available.includes("marca")) {
    if (available[0] === "product_ranking") {
      available.splice(1, 0, "marca");
    } else {
      available.unshift("marca");
    }
  }

  // NUEVO: Agrega IG ID Original como opción para ordenar
  if (!available.includes("IG ID Original")) {
    available.unshift("IG ID Original");
  }
  sortAttrsAlpha(available);

  // UI ajustada
  const listDiv = document.getElementById('groupSortAttrList');
  listDiv.innerHTML = `
    <div class="dual-list-modal compact">
      <div class="dual-list-col">
        <div class="dual-list-label">Atributos disponibles</div>
        <ul id="attr-available" class="dual-list-box" tabindex="0"></ul>
      </div>
      <div class="dual-list-controls">
        <button id="attr-add" title="Agregar seleccionados" class="dual-list-btn compact-btn">&rarr;</button>
        <button id="attr-remove" title="Quitar seleccionados" class="dual-list-btn compact-btn">&larr;</button>
      </div>
      <div class="dual-list-col">
        <div class="dual-list-label">Seleccionados</div>
        <ul id="attr-selected" class="dual-list-box dual-list-selected" tabindex="0"></ul>
      </div>
    </div>
  `;

  // Añade CSS compacto una sola vez
  if (!document.getElementById('dual-list-css')) {
    const style = document.createElement('style');
    style.id = 'dual-list-css';
    style.textContent = `
      .dual-list-modal.compact {
        display: flex;
        gap: 16px;
        justify-content: center;
        align-items: center;
        padding: 8px 0 0 0;
        font-size: 13px;
      }
      .dual-list-col {
        flex:1; min-width:120px; max-width:170px;
      }
      .dual-list-label {
        text-align: center;
        font-weight: 500;
        margin-bottom: 4px;
        font-size: 12px;
        color: #456;
      }
      .dual-list-box {
        border: 1px solid #bbb;
        background: #fafbfc;
        border-radius: 4px;
        min-height: 120px;
        max-height: 160px;
        overflow-y: auto;
        list-style: none;
        margin: 0; padding: 0;
        font-size: 13px;
      }
      .dual-list-box li {
        padding: 4px 7px;
        cursor: pointer;
        user-select: none;
        transition: background 0.13s;
        border-bottom: 1px solid #eee;
        font-size: 13px;
      }
      .dual-list-box li:last-child { border-bottom: none;}
      .dual-list-box li.selected, .dual-list-box li:focus {
        background: #e6f1ff;
        outline: none;
      }
      .dual-list-controls {
        display: flex;
        flex-direction: column;
        gap: 7px;
        justify-content: center;
        align-items: center;
      }
      .dual-list-btn {
        font-size: 1.08em;
        width: 30px; height: 30px;
        border-radius: 50%; border: none;
        background: #f1f4f7;
        color: #456;
        cursor: pointer;
        transition: background 0.15s, color 0.15s;
        padding: 0;
      }
      .dual-list-btn:active, .dual-list-btn:focus { background: #d6e8fd; color: #124;}
      .dual-list-selected li {
        cursor: grab;
      }
      @media (max-width:600px) {
        .dual-list-modal.compact { flex-direction:column; gap:7px;}
        .dual-list-controls { flex-direction:row; gap: 7px;}
      }
    `;
    document.head.appendChild(style);
  }

  // Render helpers
  function renderLists() {
    const availUl = listDiv.querySelector('#attr-available');
    const selUl = listDiv.querySelector('#attr-selected');
    availUl.innerHTML = available.map(attr => attrListItem(attr)).join('');
    selUl.innerHTML = selected.map(attr => attrListItem(attr, { draggable: true })).join('');
  }
  renderLists();

  // Selection logic
  function getSelectedIndices(ul) {
    return Array.from(ul.querySelectorAll('li.selected')).map(li =>
      Array.from(ul.children).indexOf(li)
    );
  }
  function selectLi(li, multi=false) {
    const ul = li.parentElement;
    if (!multi) ul.querySelectorAll('li.selected').forEach(l => l.classList.remove('selected'));
    li.classList.add('selected');
    li.focus();
  }
  function clearSelection(ul) { ul.querySelectorAll('li.selected').forEach(l => l.classList.remove('selected')); }

  function setupListClicks(ul, multiAllowed) {
    ul.addEventListener('click', (e) => {
      if (e.target.tagName === "LI") {
        selectLi(e.target, e.ctrlKey || e.metaKey);
      }
    });
    ul.addEventListener('dblclick', (e) => {
      if (e.target.tagName !== "LI") return;
      if (ul.id === 'attr-available') addAttrs();
      else removeAttrs();
    });
    ul.addEventListener('keydown', (e) => {
      const items = ul.querySelectorAll('li');
      let idx = Array.from(items).findIndex(li => li.classList.contains('selected'));
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (idx < items.length - 1) {
          clearSelection(ul);
          selectLi(items[idx + 1]);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (idx > 0) {
          clearSelection(ul);
          selectLi(items[idx - 1]);
        }
      }
    });
  }
  setupListClicks(listDiv.querySelector('#attr-available'));
  setupListClicks(listDiv.querySelector('#attr-selected'));

  // Add to selected
  function addAttrs() {
    const ul = listDiv.querySelector('#attr-available');
    const idxs = getSelectedIndices(ul);
    const toAdd = idxs.map(i => available[i]);
    selected = selected.concat(toAdd);
    available = available.filter(a => !toAdd.includes(a));
    renderLists(); setupListClicks(listDiv.querySelector('#attr-available')); setupListClicks(listDiv.querySelector('#attr-selected'));
  }
  // Remove from selected
  function removeAttrs() {
    const ul = listDiv.querySelector('#attr-selected');
    const idxs = getSelectedIndices(ul);
    const toRemove = idxs.map(i => selected[i]);
    available = sortAttrsAlpha(available.concat(toRemove));
    selected = selected.filter(a => !toRemove.includes(a));
    renderLists(); setupListClicks(listDiv.querySelector('#attr-available')); setupListClicks(listDiv.querySelector('#attr-selected'));
  }
  listDiv.querySelector('#attr-add').onclick = addAttrs;
  listDiv.querySelector('#attr-remove').onclick = removeAttrs;

  // Drag and drop para reordenar
  const selUl = listDiv.querySelector('#attr-selected');
  let dragIdx = null;
  selUl.addEventListener('dragstart', e => {
    dragIdx = Array.from(selUl.children).indexOf(e.target);
    e.dataTransfer.effectAllowed = 'move';
    e.target.style.opacity = '0.5';
  });
  selUl.addEventListener('dragend', e => { e.target.style.opacity = ''; });
  selUl.addEventListener('dragover', e => e.preventDefault());
  selUl.addEventListener('drop', e => {
    e.preventDefault();
    if (dragIdx === null) return;
    const targetLi = e.target.closest('li');
    if (!targetLi) return;
    const dropIdx = Array.from(selUl.children).indexOf(targetLi);
    if (dropIdx === dragIdx) return;
    const moved = selected.splice(dragIdx, 1)[0];
    selected.splice(dropIdx, 0, moved);
    renderLists(); setupListClicks(listDiv.querySelector('#attr-available')); setupListClicks(listDiv.querySelector('#attr-selected'));
    dragIdx = null;
  });

  // Confirmar
  document.getElementById('groupSortConfirmBtn').onclick = () => {
    if (selected.length === 0) {
      alert('Selecciona al menos un atributo para ordenar.');
      return;
    }
    confirmGroupSortModal(selected);
    closeGroupSortModal();
  };
  document.getElementById('groupSortClearBtn').onclick = () => {
    available = sortAttrsAlpha(available.concat(selected));
    selected = [];
    renderLists();
    setupListClicks(listDiv.querySelector('#attr-available'));
    setupListClicks(listDiv.querySelector('#attr-selected'));
  };

  document.getElementById('groupSortModal').style.display = 'block';
}



// ORDENAMIENTO: product_ranking como número

function confirmGroupSortModal(orderedAttrs) {
  const { groupId } = groupSortModalState;
  const skuToObject = buildSkuMap(objectData);
  const groupItems = itemsForGroupId(groupId, skuToObject);
  const items = sortItemsByViewAttrs(groupItems, orderedAttrs, skuToObject);

  groupOrderMap.set(groupId, items.map(it => itemSku(it)));
  const groupContainer = document.querySelector(`.group-container[data-group-id="${CSS.escape(String(groupId))}"]`);
  if (groupContainer) {
    const existingTable = groupContainer.querySelector('.table-responsive');
    if (existingTable) existingTable.remove();
    const orderedSkus = groupOrderMap.get(groupId);
    const orderedItems = orderedSkus
      .map(sku => items.find(it => itemSku(it) === asSku(sku)))
      .filter(Boolean);
    createItemsTable(groupContainer, orderedItems, skuToObject);
  }
  showTemporaryMessage('Grupo ordenado por atributos seleccionados');
}

function closeGroupSortModal() {
  document.getElementById('groupSortModal').style.display = 'none';
  groupSortModalState = { groupId: null, groupItems: [], orderedAttrs: [] };
}

function ensureAppModalCss() {
  let style = document.getElementById('app-modal-css');
  if (!style) {
    style = document.createElement('style');
    style.id = 'app-modal-css';
    document.head.appendChild(style);
  }
  style.textContent = `
    .group-sort-modal-backdrop,
    .separate-group-modal-backdrop {
      background: rgba(0, 0, 0, 0.5);
    }
    .group-sort-modal-content.app-modal-content,
    .separate-group-modal-content.app-modal-content {
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
      padding: 0 !important;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      width: min(480px, 92vw);
      max-width: 480px;
      box-sizing: border-box;
    }
    .app-modal-content.app-modal-tall {
      height: 60vh;
      max-height: 60vh;
    }
    .app-modal-header {
      background: #4347FF;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex: 0 0 auto;
    }
    .app-modal-header h3,
    .app-modal-title {
      margin: 0;
      color: #ffffff;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.3;
    }
    .app-modal-close {
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: #ffffff;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 22px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      flex-shrink: 0;
    }
    .app-modal-close:hover {
      background: rgba(255, 255, 255, 0.3);
      color: #ffffff;
    }
    .app-modal-body {
      flex: 1 1 auto;
      min-height: 0;
      padding: 16px;
      display: flex;
      flex-direction: column;
    }
    .app-modal-body > [id$="AttrList"] {
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .app-modal-footer {
      background: #f8f9fa;
      padding: 10px 16px;
      border-top: 1px solid #dee2e6;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 8px;
      flex: 0 0 auto;
    }
    .app-modal-footer .btn.btn-primary,
    .app-modal-footer .btn.btn-warning {
      background: #FFAA0A !important;
      border-color: #FFAA0A !important;
      color: #fff !important;
    }
    .app-modal-footer .btn.btn-primary:hover,
    .app-modal-footer .btn.btn-warning:hover {
      background: #FA9F3A !important;
      border-color: #FA9F3A !important;
      color: #fff !important;
    }
    .app-modal-footer .btn.btn-outline-secondary,
    .app-modal-footer .btn.btn-outline-primary,
    .app-modal-footer .btn.btn-secondary {
      background: #4347FF !important;
      border-color: #4347FF !important;
      color: #fff !important;
    }
    .app-modal-footer .btn.btn-outline-secondary:hover,
    .app-modal-footer .btn.btn-outline-primary:hover,
    .app-modal-footer .btn.btn-secondary:hover {
      background: #3a3ee0 !important;
      border-color: #3a3ee0 !important;
      color: #fff !important;
    }
    .app-modal-tall .dual-list-modal.compact {
      flex: 1 1 auto;
      min-height: 0;
      height: 100%;
      align-items: stretch;
      padding: 0;
    }
    .app-modal-tall .dual-list-col {
      display: flex;
      flex-direction: column;
      min-height: 0;
      max-width: 200px;
      min-width: 160px;
    }
    .app-modal-tall .dual-list-label { flex: 0 0 auto; }
    .app-modal-tall .dual-list-box {
      flex: 1 1 auto;
      min-height: 0;
      max-height: none;
      height: auto;
      align-self: stretch;
    }
    .app-modal-tall .dual-list-controls { align-self: center; }
  `;
}

function ensureTallDualListModalCss() {
  ensureAppModalCss();
}

function ensureViewToolbarModalCss() {
  if (!document.getElementById('group-sort-css')) {
    const style = document.createElement('style');
    style.id = 'group-sort-css';
    style.textContent = `
      #groupSortModal, #viewSortModal, #viewGroupModal, #columnOrderModal, #addStatsAttributeModal, #moveInfoModal, #exportChangesModal { position:fixed;z-index:2000;top:0;left:0;width:100vw;height:100vh;display:none; }
      .group-sort-modal-backdrop {position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.2);}
      .group-sort-modal-content {
        background:white;max-width:400px;padding:24px 18px 18px 18px;border-radius:8px;
        box-shadow:0 6px 32px 0 #2222;position:fixed;top:50%;left:50%;
        transform:translate(-50%,-50%);
      }
    `;
    document.head.appendChild(style);
  } else {
    const style = document.getElementById('group-sort-css');
    if (style && !style.textContent.includes('#columnOrderModal {')) {
      style.textContent = style.textContent
        .replace('#groupSortModal, #viewSortModal, #viewGroupModal {', '#groupSortModal, #viewSortModal, #viewGroupModal, #columnOrderModal, #addStatsAttributeModal {')
        .replace('#groupSortModal, #viewSortModal {', '#groupSortModal, #viewSortModal, #viewGroupModal, #columnOrderModal, #addStatsAttributeModal {');
    }
    if (style && !style.textContent.includes('#addStatsAttributeModal {')) {
      style.textContent = style.textContent.replace(
        '#groupSortModal, #viewSortModal, #viewGroupModal, #columnOrderModal {',
        '#groupSortModal, #viewSortModal, #viewGroupModal, #columnOrderModal, #addStatsAttributeModal {'
      );
    }
  }
  ensureTallDualListModalCss();
}

function injectViewSortModal() {
  if (document.getElementById('viewSortModal')) return;
  const modal = document.createElement('div');
  modal.id = 'viewSortModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content app-modal-tall">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Ordenar por atributos</h3>
        <button type="button" class="app-modal-close" id="viewSortCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="viewSortAttrList"></div>
      </div>
      <div class="app-modal-footer">
        <button id="viewSortConfirmBtn" class="btn btn-primary btn-sm">Confirmar</button>
        <button id="viewSortClearBtn" class="btn btn-outline-secondary btn-sm">Limpiar</button>
        <button id="viewSortCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  ensureViewToolbarModalCss();
  document.getElementById('viewSortCancelBtn').onclick = closeViewSortModal;
  document.getElementById('viewSortCloseBtn').onclick = closeViewSortModal;
}

function injectViewGroupModal() {
  if (document.getElementById('viewGroupModal')) return;
  const modal = document.createElement('div');
  modal.id = 'viewGroupModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content app-modal-tall">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Agrupar por atributos</h3>
        <button type="button" class="app-modal-close" id="viewGroupCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="viewGroupAttrList"></div>
      </div>
      <div class="app-modal-footer">
        <button id="viewGroupConfirmBtn" class="btn btn-primary btn-sm">Confirmar</button>
        <button id="viewGroupClearBtn" class="btn btn-outline-secondary btn-sm">Limpiar</button>
        <button id="viewGroupCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  ensureViewToolbarModalCss();
  document.getElementById('viewGroupCancelBtn').onclick = closeViewGroupModal;
  document.getElementById('viewGroupCloseBtn').onclick = closeViewGroupModal;
}

function injectColumnOrderModal() {
  if (document.getElementById('columnOrderModal')) return;
  const modal = document.createElement('div');
  modal.id = 'columnOrderModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content app-modal-tall">
      <div class="app-modal-header">
        <h3 id="columnOrderTitle" class="app-modal-title">Orden de columna</h3>
        <button type="button" class="app-modal-close" id="columnOrderCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="columnOrderAttrList"></div>
      </div>
      <div class="app-modal-footer">
        <button id="columnOrderConfirmBtn" class="btn btn-primary btn-sm">Confirmar</button>
        <button id="columnOrderClearBtn" class="btn btn-outline-secondary btn-sm">Limpiar</button>
        <button id="columnOrderCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  ensureViewToolbarModalCss();
  document.getElementById('columnOrderCancelBtn').onclick = closeColumnOrderModal;
  document.getElementById('columnOrderCloseBtn').onclick = closeColumnOrderModal;
}

function closeColumnOrderModal() {
  const modal = document.getElementById('columnOrderModal');
  if (modal) modal.style.display = 'none';
}

function openColumnOrderModal(kind) {
  if (!document.getElementById('columnOrderModal')) injectColumnOrderModal();
  const titles = { filter: "Orden Filtro", web: "Orden Web", cat: "Orden Cat" };
  document.getElementById("columnOrderTitle").textContent = titles[kind] || "Orden de columna";
  const selector = (typeof getColumnOrderSelector === "function")
    ? getColumnOrderSelector(kind)
    : (kind === "filter" ? ".filter-order-input" : kind === "cat" ? ".order-cat-input" : ".order-input:not(.order-cat-input)");
  const inputs = Array.from(document.querySelectorAll(selector));
  const seen = new Set();
  const allAttrs = [];
  const numbered = [];
  inputs.forEach(input => {
    const attr = input.getAttribute("data-attribute");
    if (!attr || seen.has(attr)) return;
    seen.add(attr);
    allAttrs.push(attr);
    const n = parseInt(String(input.value || "").trim(), 10);
    if (n > 0) numbered.push({ attr, n });
  });
  numbered.sort((a, b) => a.n - b.n);
  const selected = numbered.map(x => x.attr);
  const dual = mountAttrDualList(
    document.getElementById("columnOrderAttrList"),
    allAttrs,
    selected,
    { includeExcluded: true }
  );
  document.getElementById("columnOrderConfirmBtn").onclick = () => {
    applyColumnOrderFromModal(kind, dual.getSelected());
    closeColumnOrderModal();
    const names = { filter: "Filtro", web: "Web", cat: "Cat" };
    showTemporaryMessage(`Orden de ${names[kind] || "columna"} actualizado`);
  };
  document.getElementById("columnOrderClearBtn").onclick = () => dual.clearSelected();
  document.getElementById("columnOrderModal").style.display = "block";
}

function sortAttrsAlpha(list) {
  return (list || []).sort((a, b) => attrLabel(a).localeCompare(attrLabel(b), "es", { sensitivity: "base" }));
}

function getAvailableViewAttributes() {
  const seen = new Set();
  const attrs = [];
  document.querySelectorAll('.filter-order-input, .order-input').forEach(el => {
    const attr = el.getAttribute('data-attribute');
    if (attr && !seen.has(attr) && !excludedAttributes.has(attr)) {
      seen.add(attr);
      attrs.push(attr);
    }
  });
  if (attrs.length) return sortAttrsAlpha(attrs);
  (objectData || []).forEach(row => {
    Object.keys(row || {}).forEach(key => {
      if (key && key !== "SKU" && !excludedAttributes.has(key) && !seen.has(key)) {
        seen.add(key);
        attrs.push(key);
      }
    });
  });
  return sortAttrsAlpha(attrs);
}

function dualListDropLineCss() {
  return `
    .dual-list-box li { position: relative; }
    .dual-list-box li.is-dragging { opacity: 0.8; }
    .dual-list-box li.drop-before::before,
    .dual-list-box li.drop-after::after {
      content: "";
      position: absolute;
      left: 4px;
      right: 4px;
      height: 2px;
      background: #2f6fed;
      border-radius: 2px;
      pointer-events: none;
      z-index: 2;
    }
    .dual-list-box li.drop-before::before { top: -1px; }
    .dual-list-box li.drop-after::after { bottom: -1px; }
  `;
}

function ensureDualListCss() {
  const existing = document.getElementById('dual-list-css');
  if (existing) {
    if (!existing.textContent.includes('.drop-before::before')) {
      existing.textContent += dualListDropLineCss();
    }
    if (existing.textContent.includes('opacity: 0.35')) {
      existing.textContent = existing.textContent.replace(/opacity:\s*0\.35/g, 'opacity: 0.8');
    }
    return;
  }
  const style = document.createElement('style');
  style.id = 'dual-list-css';
  style.textContent = `
    .dual-list-modal.compact {
      display: flex; gap: 16px; justify-content: center; align-items: stretch;
      padding: 8px 0 0 0; font-size: 13px;
    }
    .dual-list-col { flex:1; min-width:120px; max-width:170px; display:flex; flex-direction:column; min-height:0; }
    .dual-list-label { text-align: center; font-weight: 500; margin-bottom: 4px; font-size: 12px; color: #456; }
    .dual-list-box {
      border: 1px solid #bbb; background: #fafbfc; border-radius: 4px;
      flex: 1 1 auto; min-height: 0; overflow-y: auto; list-style: none;
      margin: 0; padding: 0; font-size: 13px;
    }
    .dual-list-box li {
      padding: 4px 7px; cursor: pointer; user-select: none;
      transition: background 0.13s; border-bottom: 1px solid #eee; font-size: 13px;
    }
    .dual-list-box li:last-child { border-bottom: none; }
    .dual-list-box li.selected, .dual-list-box li:focus { background: #e6f1ff; outline: none; }
    .dual-list-controls { display: flex; flex-direction: column; gap: 7px; justify-content: center; align-items: center; }
    .dual-list-btn {
      font-size: 1.08em; width: 30px; height: 30px; border-radius: 50%; border: none;
      background: #f1f4f7; color: #456; cursor: pointer; padding: 0;
    }
    .dual-list-selected li { cursor: grab; }
    ${dualListDropLineCss()}
  `;
  document.head.appendChild(style);
}

function mountAttrDualList(listDiv, attributeList, initialSelected, options) {
  const source = (options && options.includeExcluded)
    ? (attributeList || []).slice()
    : (attributeList || []).filter(attr => !excludedAttributes.has(attr));
  let available = sortAttrsAlpha(source);
  let selected = (initialSelected || []).filter(attr => available.includes(attr));
  available = sortAttrsAlpha(available.filter(attr => !selected.includes(attr)));
  const uid = `dual-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const availId = `${uid}-available`;
  const selId = `${uid}-selected`;
  const addId = `${uid}-add`;
  const removeId = `${uid}-remove`;

  listDiv.innerHTML = `
    <div class="dual-list-modal compact">
      <div class="dual-list-col">
        <div class="dual-list-label">Atributos disponibles</div>
        <ul id="${availId}" class="dual-list-box" tabindex="0"></ul>
      </div>
      <div class="dual-list-controls">
        <button id="${addId}" title="Agregar seleccionados" class="dual-list-btn compact-btn">&rarr;</button>
        <button id="${removeId}" title="Quitar seleccionados" class="dual-list-btn compact-btn">&larr;</button>
      </div>
      <div class="dual-list-col">
        <div class="dual-list-label">Seleccionados</div>
        <ul id="${selId}" class="dual-list-box dual-list-selected" tabindex="0"></ul>
      </div>
    </div>
  `;
  ensureDualListCss();

  function renderLists() {
    listDiv.querySelector(`#${availId}`).innerHTML = available.map(attr => attrListItem(attr)).join('');
    listDiv.querySelector(`#${selId}`).innerHTML = selected.map(attr => attrListItem(attr, { draggable: true })).join('');
  }
  renderLists();

  function getSelectedIndices(ul) {
    return Array.from(ul.querySelectorAll('li.selected')).map(li => Array.from(ul.children).indexOf(li));
  }
  function selectLi(li, multi) {
    const ul = li.parentElement;
    if (!multi) ul.querySelectorAll('li.selected').forEach(l => l.classList.remove('selected'));
    li.classList.add('selected');
    li.focus();
  }
  function setupListClicks(ul) {
    ul.onclick = (e) => {
      if (e.target.tagName === "LI") selectLi(e.target, e.ctrlKey || e.metaKey);
    };
    ul.ondblclick = (e) => {
      if (e.target.tagName !== "LI") return;
      if (ul.id === availId) addAttrs();
      else removeAttrs();
    };
  }
  function addAttrs() {
    const ul = listDiv.querySelector(`#${availId}`);
    const toAdd = getSelectedIndices(ul).map(i => available[i]);
    selected = selected.concat(toAdd);
    available = available.filter(a => !toAdd.includes(a));
    renderLists();
    setupListClicks(listDiv.querySelector(`#${availId}`));
    setupListClicks(listDiv.querySelector(`#${selId}`));
  }
  function removeAttrs() {
    const ul = listDiv.querySelector(`#${selId}`);
    const toRemove = getSelectedIndices(ul).map(i => selected[i]);
    available = sortAttrsAlpha(available.concat(toRemove));
    selected = selected.filter(a => !toRemove.includes(a));
    renderLists();
    setupListClicks(listDiv.querySelector(`#${availId}`));
    setupListClicks(listDiv.querySelector(`#${selId}`));
  }

  setupListClicks(listDiv.querySelector(`#${availId}`));
  setupListClicks(listDiv.querySelector(`#${selId}`));
  listDiv.querySelector(`#${addId}`).onclick = addAttrs;
  listDiv.querySelector(`#${removeId}`).onclick = removeAttrs;

  const selUl = listDiv.querySelector(`#${selId}`);
  let dragIdx = null;

  function clearDropMarks() {
    selUl.querySelectorAll('.drop-before, .drop-after, .is-dragging').forEach(el => {
      el.classList.remove('drop-before', 'drop-after', 'is-dragging');
    });
  }

  function dropInsertIndex(e) {
    const items = Array.from(selUl.children);
    const targetLi = e.target.closest('li');
    if (!targetLi || targetLi.parentElement !== selUl) return items.length;
    const dropIdx = items.indexOf(targetLi);
    const rect = targetLi.getBoundingClientRect();
    const after = (e.clientY - rect.top) >= rect.height / 2;
    return after ? dropIdx + 1 : dropIdx;
  }

  function setDropMark(e) {
    const items = Array.from(selUl.children);
    items.forEach(el => el.classList.remove('drop-before', 'drop-after'));
    const toIdx = dropInsertIndex(e);
    if (toIdx === dragIdx || toIdx === dragIdx + 1) return;
    if (toIdx >= items.length && items.length) {
      items[items.length - 1].classList.add('drop-after');
    } else if (items[toIdx]) {
      items[toIdx].classList.add('drop-before');
    }
  }

  selUl.ondragstart = (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    dragIdx = Array.from(selUl.children).indexOf(li);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', li.textContent || '');
    li.classList.add('is-dragging');
  };
  selUl.ondragend = () => {
    clearDropMarks();
    dragIdx = null;
  };
  selUl.ondragover = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragIdx === null) return;
    setDropMark(e);
  };
  selUl.ondragleave = (e) => {
    if (!selUl.contains(e.relatedTarget)) {
      selUl.querySelectorAll('.drop-before, .drop-after').forEach(el => {
        el.classList.remove('drop-before', 'drop-after');
      });
    }
  };
  selUl.ondrop = (e) => {
    e.preventDefault();
    if (dragIdx === null) return;
    let toIdx = dropInsertIndex(e);
    if (toIdx !== dragIdx && toIdx !== dragIdx + 1) {
      const moved = selected.splice(dragIdx, 1)[0];
      if (dragIdx < toIdx) toIdx -= 1;
      selected.splice(toIdx, 0, moved);
      renderLists();
      setupListClicks(listDiv.querySelector(`#${availId}`));
      setupListClicks(listDiv.querySelector(`#${selId}`));
    }
    clearDropMarks();
    dragIdx = null;
  };

  return {
    getSelected() { return selected.slice(); },
    clearSelected() {
      available = sortAttrsAlpha(available.concat(selected));
      selected = [];
      renderLists();
      setupListClicks(listDiv.querySelector(`#${availId}`));
      setupListClicks(listDiv.querySelector(`#${selId}`));
    }
  };
}

function openViewSortModal(attributeList) {
  const listDiv = document.getElementById('viewSortAttrList');
  const dual = mountAttrDualList(listDiv, attributeList, viewToolbarPreview.sortSelected || []);

  document.getElementById('viewSortConfirmBtn').onclick = () => {
    viewToolbarPreview.sortSelected = dual.getSelected();
    if (viewToolbarPreview.sortSelected.length) {
      massSortAllGroups(viewToolbarPreview.sortSelected);
    }
    closeViewSortModal();
    refreshView();
    if (viewToolbarPreview.sortSelected.length) {
      showTemporaryMessage("Todos los grupos se ordenaron por los atributos seleccionados");
    }
  };
  document.getElementById('viewSortClearBtn').onclick = () => dual.clearSelected();

  document.getElementById('viewSortModal').style.display = 'block';
}

function closeViewSortModal() {
  const modal = document.getElementById('viewSortModal');
  if (modal) modal.style.display = 'none';
}

function openViewGroupModal(attributeList) {
  const listDiv = document.getElementById('viewGroupAttrList');
  const dual = mountAttrDualList(listDiv, attributeList, viewToolbarPreview.groupByAttrs || []);

  document.getElementById('viewGroupConfirmBtn').onclick = () => {
    const selected = dual.getSelected();
    const created = applyMassGrouping(selected);
    closeViewGroupModal();
    refreshView();
    if (selected.length) {
      showTemporaryMessage(`${created} grupos unidos por ${selected.map(attrLabel).join(", ")}`);
    } else {
      showTemporaryMessage("Se quitó el agrupado masivo");
    }
  };
  document.getElementById('viewGroupClearBtn').onclick = () => dual.clearSelected();

  document.getElementById('viewGroupModal').style.display = 'block';
}

function closeViewGroupModal() {
  const modal = document.getElementById('viewGroupModal');
  if (modal) modal.style.display = 'none';
}

function isOverlayModalOpen(id) {
  const el = document.getElementById(id);
  if (!el) return false;
  const display = el.style.display || window.getComputedStyle(el).display;
  return display && display !== "none";
}

function setupModalEscapeClose() {
  if (window.__modalEscapeBound) return;
  window.__modalEscapeBound = true;
  document.addEventListener("keydown", function(e) {
    if (e.key !== "Escape") return;
    if (isOverlayModalOpen("columnOrderModal")) { closeColumnOrderModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("viewGroupModal")) { closeViewGroupModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("viewSortModal")) { closeViewSortModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("groupSortModal")) { closeGroupSortModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("moveInfoModal")) { closeMoveInfoModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("separateGroupModal")) { closeSeparateGroupModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("addStatsAttributeModal")) { closeAddStatsAttributeModal(); e.preventDefault(); return; }
    if (isOverlayModalOpen("addAttributesModal") && typeof closeAddAttributesModal === "function") {
      closeAddAttributesModal();
      e.preventDefault();
      return;
    }
    const exportModal = document.getElementById("exportChangesModal");
    if (exportModal) {
      const cancelBtn = document.getElementById("exportCancelBtn");
      if (cancelBtn) cancelBtn.click();
      else exportModal.remove();
      e.preventDefault();
    }
  });
}

function initVerticalDrag(e) {
  isVerticalDragging = true;
  startX = e.clientX;
  startLeftWidth = leftSection.getBoundingClientRect().width;
  document.addEventListener('mousemove', handleVerticalDrag);
  document.addEventListener('mouseup', stopVerticalDrag);
}

function handleVerticalDrag(e) {
  if (!isVerticalDragging) return;
  const containerWidth = container.getBoundingClientRect().width;
  const dividerWidth = verticalDivider.offsetWidth;
  const minWidth = 100;
  const dx = e.clientX - startX;
  
  let newLeftWidth = startLeftWidth + dx;
  let newRightWidth = containerWidth - newLeftWidth - dividerWidth;

  if (newLeftWidth < minWidth) {
    newLeftWidth = minWidth;
    newRightWidth = containerWidth - newLeftWidth - dividerWidth;
  } else if (newRightWidth < minWidth) {
    newRightWidth = minWidth;
    newLeftWidth = containerWidth - newRightWidth - dividerWidth;
  }

  leftSection.style.width = newLeftWidth + 'px';
  rightSection.style.flex = 'none';
  rightSection.style.width = newRightWidth + 'px';
}

function stopVerticalDrag() {
  isVerticalDragging = false;
  document.removeEventListener('mousemove', handleVerticalDrag);
  document.removeEventListener('mouseup', stopVerticalDrag);
}

function initHorizontalDrag(e, topBoxId, bottomBoxId) {
  const topBox = document.getElementById(topBoxId);
  const bottomBox = document.getElementById(bottomBoxId);
  let isDragging = true;
  let startY = e.clientY;
  let startTopHeight = topBox.getBoundingClientRect().height;
  let startBottomHeight = bottomBox.getBoundingClientRect().height;

  function handleDrag(e) {
    if (!isDragging) return;
    const dy = e.clientY - startY;
    const newTopHeight = startTopHeight + dy;
    const newBottomHeight = startBottomHeight - dy;

    if (newTopHeight >= 50 && newBottomHeight >= 50) {
      topBox.style.height = newTopHeight + 'px';
      bottomBox.style.height = newBottomHeight + 'px';
      topBox.style.flexGrow = '0';
      bottomBox.style.flexGrow = '0';
    }
  }

  function stopDrag() {
    isDragging = false;
    document.removeEventListener('mousemove', handleDrag);
    document.removeEventListener('mouseup', stopDrag);
  }

  document.addEventListener('mousemove', handleDrag);
  document.addEventListener('mouseup', stopDrag);
}

function injectMoveInfoModal() {
  if (document.getElementById('moveInfoModal')) return;
  const modal = document.createElement('div');
  modal.id = 'moveInfoModal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="group-sort-modal-backdrop"></div>
    <div class="group-sort-modal-content app-modal-content">
      <div class="app-modal-header">
        <h3 class="app-modal-title">Mover información entre atributos</h3>
        <button type="button" class="app-modal-close" id="moveInfoCloseBtn">&times;</button>
      </div>
      <div class="app-modal-body">
        <div id="moveInfoSelects" style="display:flex;gap:8px;align-items:center;justify-content:center;">
          <div>
            <label>Origen<br>
              <select id="moveInfoSource" class="form-control form-control-sm"></select>
            </label>
          </div>
          <div>
            <label>Destino<br>
              <select id="moveInfoTarget" class="form-control form-control-sm"></select>
            </label>
          </div>
        </div>
        <div style="margin-top:12px;">
          <input type="checkbox" id="moveInfoClearSource" style="vertical-align:middle;"> 
          <label for="moveInfoClearSource" style="font-size:12px;vertical-align:middle;">Vaciar origen después de copiar</label>
        </div>
        <div style="color:#8a2626;font-size:12px;margin-top:8px;" id="moveInfoWarning"></div>
      </div>
      <div class="app-modal-footer">
        <button id="moveInfoConfirmBtn" class="btn btn-primary btn-sm">Confirmar</button>
        <button id="moveInfoCancelBtn" class="btn btn-outline-secondary btn-sm">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  ensureAppModalCss();
  document.getElementById('moveInfoCancelBtn').onclick = closeMoveInfoModal;
  document.getElementById('moveInfoCloseBtn').onclick = closeMoveInfoModal;
}

function openMoveInfoModal(groupId, groupItems, attributeList) {
  moveInfoModalState.groupId = groupId;
  moveInfoModalState.groupItems = groupItems;
  moveInfoModalState.attributes = attributeList;

  // Llena los select con los atributos visibles en la tabla
  const sourceSel = document.getElementById('moveInfoSource');
  const targetSel = document.getElementById('moveInfoTarget');
  sourceSel.innerHTML = '';
  targetSel.innerHTML = '';
  attributeList.forEach(attr => {
    const opt1 = document.createElement('option');
    opt1.value = attr;
    opt1.textContent = attrLabel(attr);
    sourceSel.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = attr;
    opt2.textContent = attrLabel(attr);
    targetSel.appendChild(opt2);
  });
  // El warning oculto al principio
  document.getElementById('moveInfoWarning').textContent = '';
  // El checkbox desmarcado
  document.getElementById('moveInfoClearSource').checked = true;

  document.getElementById('moveInfoModal').style.display = 'block';

  document.getElementById('moveInfoConfirmBtn').onclick = confirmMoveInfoModal;
}

function closeMoveInfoModal() {
  document.getElementById('moveInfoModal').style.display = 'none';
  moveInfoModalState = { groupId: null, groupItems: [], attributes: [] };
}

function addUndoMoveInfoBtn(groupId, srcAttr, dstAttr, clearSrc) {
  const groupDiv = document.querySelector(`.group-container[data-group-id="${groupId}"]`);
  if (!groupDiv) return;
  const headerRight = groupDiv.querySelector('.group-header-right');
  if (!headerRight) return;

  // Quitar botón previo si existe
  let existingBtn = headerRight.querySelector('.undo-move-info-btn');
  if (existingBtn) existingBtn.remove();

  // Crea el botón de deshacer
  const undoBtn = document.createElement('button');
  undoBtn.className = "btn btn-sm btn-warning undo-move-info-btn";
  undoBtn.textContent = "Deshacer mover info";
  undoBtn.title = `Deshace el último movimiento de info (${srcAttr} → ${dstAttr})`;
  undoBtn.onclick = function() {
    undoMoveInfo(groupId, srcAttr, dstAttr, clearSrc);
  };

  headerRight.insertBefore(undoBtn, headerRight.firstChild);
}

// ========== LÓGICA DEL MOVIMIENTO ==========

function confirmMoveInfoModal() {
  const srcAttr = document.getElementById('moveInfoSource').value;
  const dstAttr = document.getElementById('moveInfoTarget').value;
  const clearSrc = document.getElementById('moveInfoClearSource').checked;
  const warningDiv = document.getElementById('moveInfoWarning');
  if (!srcAttr || !dstAttr || srcAttr === dstAttr) {
    warningDiv.textContent = 'Debes elegir atributos diferentes.';
    return;
  }
  warningDiv.textContent = '';

  const groupId = moveInfoModalState.groupId;
  const items = filteredItems.filter(item => String(item["IG ID"]) === String(groupId));
  const skuToObject = buildSkuMap(objectData);

  // Backup antes de modificar (para deshacer)
moveInfoUndoBackup[groupId] = {
  srcAttr,
  dstAttr,
  values: items.map(item => ({
    SKU: item.SKU,
    srcAttrValue: skuToObject[itemSku(item)]?.[srcAttr],
    dstAttrValue: skuToObject[itemSku(item)]?.[dstAttr]
  }))
};

  let anyChange = false;
  items.forEach(item => {
    const obj = skuToObject[itemSku(item)];
    if (!obj) return;
    const srcVal = (obj[srcAttr] || '').toString().trim();
    const dstVal = (obj[dstAttr] || '').toString().trim();
    if (!srcVal && dstVal) return;
    if (srcVal && (!dstVal || dstVal)) {
      obj[dstAttr] = srcVal;
      anyChange = true;
      if (clearSrc) obj[srcAttr] = '';
    }
  });

  if (anyChange) {
    // Highlight header destino en tabla
    groupDestHighlightAttr[groupId] = dstAttr;

    showTemporaryMessage('Información movida correctamente');
    refreshView();

    // Espera a que el DOM esté renderizado y luego: scroll + resalta head + muestra botón deshacer
    let attempts = 0;
    const maxAttempts = 20;
    const pollId = setInterval(() => {
      const output = document.getElementById('output');
      const groupDiv = document.querySelector(`.group-container[data-group-id="${groupId}"]`);
      if (output && groupDiv) {
        // Scroll
        groupDiv.scrollIntoView({ behavior: "auto", block: "start" });
        output.scrollTop -= 40;

        // Resalta header (el render de la tabla debe usar groupDestHighlightAttr[groupId])
        // Muestra botón "Deshacer mover info"

        clearInterval(pollId);
      }
      if (++attempts > maxAttempts) clearInterval(pollId);
    }, 50);
  } else {
    showTemporaryMessage('No hubo cambios');
  }
  closeMoveInfoModal();
}
