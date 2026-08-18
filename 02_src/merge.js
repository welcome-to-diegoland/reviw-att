// merge.js — agrupar, desagrupar y separar visibles

function selectAllGroups() {
  const checkboxes = document.querySelectorAll('.group-checkbox');
  checkboxes.forEach(checkbox => {
    checkbox.checked = true;
    selectedGroups.add(checkbox.dataset.groupId);
  });
  
  // Actualizar contador
  const selectionCount = document.querySelector('.selection-count');
  if (selectionCount) selectionCount.textContent = `(${selectedGroups.size} seleccionados)`;
}

// Función para deseleccionar todos los grupos

function deselectAllGroups() {
  const checkboxes = document.querySelectorAll('.group-checkbox');
  checkboxes.forEach(checkbox => {
    checkbox.checked = false;
  });
  
  selectedGroups.clear();
  
  // Actualizar contador
  const selectionCount = document.querySelector('.selection-count');
  if (selectionCount) selectionCount.textContent = "";
}

// Función para desagrupar un grupo unido

function unmergeGroup(groupId, options = {}) {
  if (!mergedGroups.has(groupId)) {
    console.error(`El grupo ${groupId} no es un grupo unido`);
    return;
  }

  const mergedGroupData = mergedGroups.get(groupId);
  
  // 1. Eliminar los items del grupo unido
  filteredItems = filteredItems.filter(item => itemGroupId(item) !== asSku(groupId));
  
  // 2. Restaurar los items originales con sus IG IDs originales
  mergedGroupData.items.forEach(item => {
    const originalItem = {
      ...item,
      "IG ID": item.__originalIGID,
      "Original IG ID": undefined,
      __originalIGID: undefined
    };
    filteredItems.push(originalItem);
  });
  
  // 3. Eliminar el grupo unido del mapa mergedGroups
  mergedGroups.delete(groupId);
  
  // 4. Eliminar el grupo de objectData
  objectData = objectData.filter(o => itemSku(o) !== asSku(groupId));
  
  // 5. Limpiar selección si estaba seleccionado
  selectedGroups.delete(groupId);
  
  if (!options.silent && filteredItems.length && objectData.length) {
    refreshView();
  }
  if (!options.silent) fileInfoDiv.scrollTop = fileInfoDiv.scrollHeight;
}

function undoMassMergedGroups() {
  const ids = (viewToolbarPreview.massMergedIds || []).slice();
  ids.forEach(id => {
    groupOrderMap.delete(id);
    if (mergedGroups.has(id)) unmergeGroup(id, { silent: true });
  });
  viewToolbarPreview.massMergedIds = [];
}

function formatGroupValuesTitle(values) {
  return (values || []).map(value => value || "(vacío)").join(" ");
}

function getItemGroupValues(item, attrs, skuToObject) {
  return (attrs || []).map(attr => getItemAttrValue(item, attr, skuToObject));
}

function massMergeByAttributes(attrs) {
  if (!attrs || !attrs.length) return 0;
  const skuToObject = buildSkuMap(objectData);
  const { groups, orderedGroupIds } = groupItemsByIg(filteredItems);
  const buckets = new Map();

  orderedGroupIds.forEach(groupId => {
    (groups[groupId] || []).forEach(item => {
      const values = getItemGroupValues(item, attrs, skuToObject);
      const key = values.join("|||");
      if (!buckets.has(key)) {
        buckets.set(key, { items: [], sourceGroupIds: [], values, title: formatGroupValuesTitle(values) });
      }
      const bucket = buckets.get(key);
      bucket.items.push(item);
      if (!bucket.sourceGroupIds.includes(groupId)) bucket.sourceGroupIds.push(groupId);
    });
  });

  viewToolbarPreview.massMergedIds = [];
  let mergeIndex = 0;

  buckets.forEach(bucket => {
    const sources = bucket.sourceGroupIds;
    const newGroupId = `merged-${Date.now()}-${mergeIndex++}`;
    const firstGroupId = sources[0];
    const firstGroupInfo = objectData.find(o => itemSku(o) === asSku(firstGroupId)) || {
      SKU: firstGroupId,
      name: firstGroupId
    };
    const title = bucket.title || firstGroupInfo.name || firstGroupId;

    bucket.items.forEach(item => {
      const currentIg = itemGroupId(item);
      item.__originalIGID = item.__originalIGID || item["Original IG ID"] || currentIg;
      item["Original IG ID"] = item.__originalIGID;
      item["IG ID"] = newGroupId;
    });

    mergedGroups.set(newGroupId, {
      originalGroups: [...sources],
      items: bucket.items.map(i => ({ ...i })),
      creationTime: Date.now(),
      details: firstGroupInfo.details || ""
    });

    objectData = objectData.filter(o => itemSku(o) !== asSku(newGroupId));
    objectData.push({
      ...firstGroupInfo,
      SKU: newGroupId,
      name: title,
      __isMergedGroup: true,
      __originalGroups: [...sources],
      groupCreatedAt: Date.now(),
      details: firstGroupInfo.details || ""
    });

    groupOrderMap.set(newGroupId, bucket.items.map(itemSku));
    viewToolbarPreview.massMergedIds.push(newGroupId);
  });

  return viewToolbarPreview.massMergedIds.length;
}

function applyMassGrouping(attrs) {
  undoMassMergedGroups();
  viewToolbarPreview.groupByAttrs = (attrs || []).slice();
  if (!viewToolbarPreview.groupByAttrs.length) return 0;
  const created = massMergeByAttributes(viewToolbarPreview.groupByAttrs);
  massSortAllGroups(viewToolbarPreview.groupByAttrs);
  if ((viewToolbarPreview.sortSelected || []).length) {
    massSortAllGroups(viewToolbarPreview.sortSelected);
  }
  return created;
}

function massSortAllGroups(orderedAttrs) {
  if (!orderedAttrs || !orderedAttrs.length) return;
  const skuToObject = buildSkuMap(objectData);
  const { groups, orderedGroupIds } = groupItemsByIg(filteredItems);
  const valueOrderMap = buildValueOrderMap();

  orderedGroupIds.forEach(id => {
    const sorted = sortItemsByViewAttrs(groups[id], orderedAttrs, skuToObject, valueOrderMap);
    groupOrderMap.set(id, sorted.map(itemSku));
  });

  const sortedIds = orderedGroupIds.slice().sort((idA, idB) => {
    const a = (groups[idA] || [])[0];
    const b = (groups[idB] || [])[0];
    if (!a && !b) return 0;
    if (!a) return 1;
    if (!b) return -1;
    return compareItemsByAttrs(a, b, orderedAttrs, skuToObject, valueOrderMap);
  });

  const seen = new Set();
  const next = [];
  sortedIds.forEach(id => {
    (groups[id] || []).forEach(item => {
      next.push(item);
      seen.add(item);
    });
  });
  filteredItems.forEach(item => {
    if (!seen.has(item)) next.push(item);
  });
  filteredItems = next;
}

function mergeSelectedGroups() {
  if (selectedGroups.size < 2) {
    alert("Debes seleccionar al menos 2 grupos para unir");
    return;
  }

  const groupsToMerge = Array.from(selectedGroups);
  const newGroupId = `merged-${Date.now()}`;

  // Recupera detalles si ya existían (en memoria o localStorage)
  let previousDetails = '';
  if (mergedGroups.has(newGroupId)) {
    previousDetails = mergedGroups.get(newGroupId).details || '';
  } else if (localStorage.getItem(`merged_details_${newGroupId}`)) {
    previousDetails = localStorage.getItem(`merged_details_${newGroupId}`);
  }

  // Crear array para los items unidos, ÚNICOS por item_code o SKU
  const mergedItemsMap = new Map();
  groupsToMerge.forEach(groupId => {
    const itemsInGroup = filteredItems.filter(item => String(item["IG ID"]) === String(groupId));
    itemsInGroup.forEach(item => {
      const code = item.item_code || item.SKU; // Usa aquí el campo correcto
      if (!mergedItemsMap.has(code)) {
        const mergedItem = {
  ...item,
  __originalIGID: item.__originalIGID || item["Original IG ID"] || groupId,
  "IG ID": newGroupId,
  "Original IG ID": item.__originalIGID || item["Original IG ID"] || groupId
};
        mergedItemsMap.set(code, mergedItem);
      }
    });
  });
  const mergedItems = Array.from(mergedItemsMap.values());

  // Eliminar items de los grupos originales
  filteredItems = filteredItems.filter(item => !groupsToMerge.map(asSku).includes(itemGroupId(item)));

  // Agregar el nuevo grupo al principio
  filteredItems = [...mergedItems, ...filteredItems];

  // Registrar el grupo unido
  mergedGroups.set(newGroupId, {
    originalGroups: [...groupsToMerge],
    items: [...mergedItems],
    creationTime: Date.now(),
    details: previousDetails
  });

  // Agregar el nuevo grupo a objectData
  const firstGroupId = groupsToMerge[0];
  let firstGroupInfo = objectData.find(o => itemSku(o) === asSku(firstGroupId));
  if (!firstGroupInfo) {
    firstGroupInfo = {
      SKU: firstGroupId,
      name: `Grupo ${firstGroupId}`
    };
  }
  objectData = objectData.filter(o => o.SKU !== newGroupId);
  objectData.push({
    ...firstGroupInfo,
    SKU: newGroupId,
    name: `[Grouped] ${firstGroupInfo.name || firstGroupId}`,
    __isMergedGroup: true,
    __originalGroups: [...groupsToMerge],
    groupCreatedAt: Date.now(),
    details: previousDetails
  });

  // Limpiar la selección visual
  selectedGroups.clear();
  document.querySelectorAll('.group-checkbox').forEach(cb => {
    cb.checked = false;
  });

  // Forzar render completo
  if (filteredItems.length && objectData.length) {
    render();
  }

  // Mensaje visual
  const message = `✅ ${groupsToMerge.length} grupos unidos como ${newGroupId}`;
  fileInfoDiv.scrollTop = fileInfoDiv.scrollHeight;
}

// 4. Agregar estos estilos CSS (puedes ponerlos en tu archivo CSS o crear un elemento style)

function addMergeStyles() {
  if (document.getElementById('group-border-css')) return;
  const style = document.createElement('style');
  style.id = 'group-border-css';
  style.textContent = `

    .group-container.merged-group {
      border-left: 5px solid #007bff;
      margin-bottom: 18px;
      background: #fff;
    }
  `;
  document.head.appendChild(style);
}

function addSeparatedStyles() {
  if (document.getElementById('group-separated-css')) return;
  const style = document.createElement('style');
  style.id = 'group-separated-css';
  style.textContent = `
    .group-container.separated-group {
      border-left: 5px solid #ffe066;
      margin-bottom: 18px;
    }
  `;
  document.head.appendChild(style);
}

function mergeVisibleItemsOnly() {
  const selectedGroupIds = Array.from(selectedGroups).map(asSku);

  if (selectedGroupIds.length < 2) {
    alert("Selecciona al menos 2 grupos visibles para unir");
    return;
  }

  const sourceVisible = currentFilteredItems.length ? currentFilteredItems : filteredItems;
  const visibleSkus = new Set(sourceVisible.map(itemSku));
  const newGroupId = `merged-${Date.now()}`;
  const originalGroups = [];
  const mergedItems = [];

  selectedGroupIds.forEach(groupId => {
    originalGroups.push(groupId);
    const allItems = filteredItems.filter(item => itemGroupId(item) === groupId);
    const visibleItems = allItems.filter(item => visibleSkus.has(itemSku(item)));
    const notVisibleItems = allItems.filter(item => !visibleSkus.has(itemSku(item)));

    visibleItems.forEach(item => {
      item.__originalIGID = item.__originalIGID || item["Original IG ID"] || groupId;
      item["Original IG ID"] = item.__originalIGID;
      item["IG ID"] = newGroupId;
      mergedItems.push(item);
    });

    if (notVisibleItems.length > 0) {
      const splitRestId = `split-${Date.now()}-${groupId}`;
      notVisibleItems.forEach(item => {
        item.__originalIGID = item.__originalIGID || item["Original IG ID"] || groupId;
        item["Original IG ID"] = item.__originalIGID;
        item["IG ID"] = splitRestId;
      });
      groupOrderMap.set(splitRestId, notVisibleItems.map(itemSku));
      const groupObj = objectData.find(o => itemSku(o) === groupId);
      if (groupObj) {
        objectData.push({
          ...groupObj,
          SKU: splitRestId,
          "IG ID": splitRestId,
          name: `[Restante] ${groupObj.name || groupId}`
        });
      }
    }
  });

  if (mergedItems.length === 0) {
    alert("No hay items visibles en los grupos seleccionados");
    return;
  }

  groupOrderMap.set(newGroupId, mergedItems.map(itemSku));
  const firstGroupId = selectedGroupIds[0];
  const firstGroupInfo = objectData.find(o => itemSku(o) === firstGroupId) || { SKU: firstGroupId, name: firstGroupId };
  objectData.push({
    ...firstGroupInfo,
    SKU: newGroupId,
    name: `[Grouped] ${firstGroupInfo.name || firstGroupId}`,
    __isMergedGroup: true,
    __originalGroups: [...originalGroups],
    groupCreatedAt: Date.now(),
    details: ''
  });

  mergedGroups.set(newGroupId, {
    originalGroups,
    items: mergedItems.map(i => ({ ...i })),
    creationTime: Date.now(),
    details: ''
  });

  selectedGroups.clear();
  document.querySelectorAll('.group-checkbox').forEach(cb => { cb.checked = false; });
  render();
  showTemporaryMessage(`Solo los SKUs visibles se agruparon como ${newGroupId}`);
}

function separateVisibleAndRestFromGroups(selectedGroupIds, filteredItems, objectData) {
  const visibleSkus = new Set(filteredItems.map(item => item.SKU));
  const splitVisibleItems = [];
  const splitRestItems = [];
  const splitGroupObjects = [];
  const originalGroups = [];

  selectedGroupIds.forEach(groupId => {
    // Busca los SKUs en filteredItems, no solo en objectData
    const allItems = filteredItems.filter(item => String(item["IG ID"]) === String(groupId));
    const visibleItems = allItems.filter(item => visibleSkus.has(item.SKU));
    const notVisibleItems = allItems.filter(item => !visibleSkus.has(item.SKU));

    // Split para visibles
    if (visibleItems.length > 0) {
      const splitVisibleId = `split-visible-${Date.now()}-${groupId}`;
      visibleItems.forEach(item => {
        item.__originalIGID = item.__originalIGID || item["Original IG ID"] || groupId;
        item["Original IG ID"] = item.__originalIGID;
        item["IG ID"] = splitVisibleId;
        splitVisibleItems.push(item);
      });
      groupOrderMap.set(splitVisibleId, visibleItems.map(item => item.SKU));
      let groupObj = objectData.find(o => String(o.SKU) === String(groupId));
      if (groupObj) {
        splitGroupObjects.push({
          ...groupObj,
          SKU: splitVisibleId,
          "IG ID": splitVisibleId,
          name: `[Filtrado] ${groupObj.name || groupId}`,
        });
      }
    }

    // Split para no visibles
    if (notVisibleItems.length > 0) {
      const splitRestId = `split-${Date.now()}-${groupId}`;
      notVisibleItems.forEach(item => {
        item.__originalIGID = item.__originalIGID || item["Original IG ID"] || groupId;
        item["Original IG ID"] = item.__originalIGID;
        item["IG ID"] = splitRestId;
        splitRestItems.push(item);
      });
      groupOrderMap.set(splitRestId, notVisibleItems.map(item => item.SKU));
      let groupObj = objectData.find(o => String(o.SKU) === String(groupId));
      if (groupObj) {
        splitGroupObjects.push({
          ...groupObj,
          SKU: splitRestId,
          "IG ID": splitRestId,
          name: `[Restante] ${groupObj.name || groupId}`,
        });
      }
    }

    // Elimina el objeto grupo original (solo el objeto de grupo, no los SKUs)
    objectData = objectData.filter(o => String(o.SKU) !== String(groupId));
    originalGroups.push(groupId);
  });

  return {
    splitVisibleItems,
    splitRestItems,
    splitGroupObjects,
    originalGroups,
    objectData
  };
}
