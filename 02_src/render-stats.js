// render-stats.js — panel izquierdo de atributos y filtros

function handleStatClickFromState() {
  if (!currentStatClickFilter) return render();
  handleStatClick({
    target: {
      getAttribute: (attr) => {
        if (attr === 'data-attribute') return currentStatClickFilter.attribute;
        if (attr === 'data-type') return currentStatClickFilter.type;
        return undefined;
      }
    }
  });
}

function applyWebFilters() {
  // Implementación de applyWebFilters si es necesaria
}

// Llama a esto una vez al inicio

function applyWebFiltersVisualUpdate() {
  if (!defaultFilterAttributes.size) return;

  const filterAttrsArray = Array.from(defaultFilterAttributes);
  
  Object.keys(attributeFilterInputs).forEach(attr => {
    const isActive = defaultFilterAttributes.has(attr);
    const input = attributeFilterInputs[attr];
    
    if (input) {
      if (isActive) {
        const order = filterAttrsArray.indexOf(attr) + 1;
        input.value = order;
        lsSet('filter', attr, order);
      } else if (!forcedFilterAttributes.has(attr)) {
        input.value = ''; // Mostrar vacío en lugar de 0
        lsSet('filter', attr, '0');
      }
    }
  });
}

function getAttributeStatsForItems(items) {
  const skuToObject = buildSkuMap(objectData);
  const stats = {};

  items.forEach(item => {
    const details = skuToObject[itemSku(item)] || {};
    for (const key in details) {
      if (key === "SKU" || excludedAttributes.has(key)) continue;
      
      if (!stats[key]) {
        stats[key] = new Map();
      }

      const rawValue = details[key]?.toString().trim();
      if (rawValue) {
        stats[key].set(rawValue, (stats[key].get(rawValue) || 0) + 1);
      }
    }
  });

  return stats;
}

function updateAttributeDropdowns(filteredItems) {
  const skuToObject = buildSkuMap(objectData);
  const stats = getAttributeStatsForItems(filteredItems);

  document.querySelectorAll('.attribute-dropdown').forEach(dropdown => {
    const attribute = dropdown.getAttribute('data-attribute');
    const currentValue = dropdown.value;
    
    // Solo actualizar si no es un filtro activo o si el valor actual ya no existe
    if (!activeFilters[attribute] || !stats[attribute] || !stats[attribute].has(activeFilters[attribute])) {
      const newDropdown = createAttributeDropdown(attribute, stats[attribute], filteredItems);
      dropdown.outerHTML = newDropdown;
      
      // Restaurar el valor si era un filtro activo
      const newDropdownElement = document.querySelector(`.attribute-dropdown[data-attribute="${attribute}"]`);
      if (activeFilters[attribute]) {
        newDropdownElement.value = activeFilters[attribute];
      }
      
      // Restaurar el evento
      newDropdownElement.addEventListener('change', function() {
        filterItemsByAttributeValue(attribute, this.value);
      });
    }
  });
}

function handleDropdownFilter(e) {
  const attribute = e.target.getAttribute('data-attribute');
  const value = e.target.value;

  if (value) {
    activeFilters[attribute] = value;
  } else {
    delete activeFilters[attribute];
  }
  // Nueva lógica:
  if (Object.keys(activeFilters).length === 0) {
    render();
  } else {
    applyMultipleFilters();
  }
}

// Asignar el evento a los dropdowns

document.querySelectorAll('.attribute-dropdown').forEach(dropdown => {
  dropdown.addEventListener('change', handleDropdownFilter);
});

function processAttributeStats(skuToObject) {
  const usedInTables = new Set();
  const itemCounts = {};
  const attributeValues = {};

  for (const item of filteredItems) {
    const details = skuToObject[itemSku(item)];
    if (!details) continue;

    for (const key in details) {
      if (key === "SKU" || excludedAttributes.has(key)) continue;
      
      if (!itemCounts[key]) {
        itemCounts[key] = { withValue: 0, withoutValue: 0 };
        attributeValues[key] = new Map();
      }

      const rawValue = details[key]?.toString().trim();
      if (rawValue) {
        itemCounts[key].withValue++;
        usedInTables.add(key);
        
        if (attributeValues[key].has(rawValue)) {
          attributeValues[key].set(rawValue, attributeValues[key].get(rawValue) + 1);
        } else {
          attributeValues[key].set(rawValue, 1);
        }
      } else {
        itemCounts[key].withoutValue++;
      }
    }
  }

  // Separar los atributos prioritarios del resto
  const priorityStats = [];
  const otherStats = [];
  
  Array.from(usedInTables).forEach(attr => {
    const stat = {
      attribute: attr,
      withValue: itemCounts[attr].withValue,
      withoutValue: itemCounts[attr].withoutValue,
      uniqueValues: attributeValues[attr]
    };
    if (priorityStatsAttributes.includes(attr)) {
      priorityStats.push(stat);
    } else {
      otherStats.push(stat);
    }
  });

  // ----------- INICIO CAMBIO: incluir atributos extras seleccionados manualmente -----------
  if (window.extraStatsAttributes) {
    window.extraStatsAttributes.forEach(attr => {
      if (!priorityStats.find(s => s.attribute === attr) && !otherStats.find(s => s.attribute === attr)) {
        otherStats.push({
          attribute: attr,
          withValue: 0,
          withoutValue: filteredItems.length,
          uniqueValues: new Map(),
        });
      }
    });
  }
  // ----------- FIN CAMBIO -----------

 // ===> INICIO: AGREGAR product_ranking AL PRINCIPIO, SIEMPRE USANDO filteredItems <===
  // Quita cualquier stat existente de product_ranking
  let stats = [...priorityStats, ...otherStats].filter(s => s.attribute !== "product_ranking");
  // Calcula stats reales de product_ranking desde filteredItems:
  let pr_with = 0, pr_without = 0;
  let pr_values = new Map();
  filteredItems.forEach(item => {
    const pr = (item.product_ranking || "").toString();
    if (pr) {
      pr_with++;
      pr_values.set(pr, (pr_values.get(pr) || 0) + 1);
    } else {
      pr_without++;
    }
  });
  stats.unshift({
    attribute: "product_ranking",
    withValue: pr_with,
    withoutValue: pr_without,
    uniqueValues: pr_values,
  });
  // ===> FIN CAMBIO <===

  if (stats.length) {
    attributeStatsDiv.innerHTML = '';
    const statsContainer = document.createElement("div");
    statsContainer.className = "stats-container";
    
    if (stats.length > 100) {
      const half = Math.ceil(stats.length / 2);
      const firstHalf = stats.slice(0, half);
      const secondHalf = stats.slice(half);
      statsContainer.appendChild(createStatsColumn(firstHalf));
      statsContainer.appendChild(createStatsColumn(secondHalf));
    } else {
      statsContainer.className += " single-column";
      statsContainer.appendChild(createStatsColumn(stats));
    }
    
    attributeStatsDiv.appendChild(statsContainer);
    highlightActiveFilter();
    setupFillSequentialBtns();
  } else {
    attributeStatsDiv.innerHTML = '<p>No hay atributos usados en las tablas</p>';
  }
}

function syncColumnOrderDisplays() {
  document.querySelectorAll('.order-num-cell').forEach(cell => {
    const input = cell.querySelector('input');
    const display = cell.querySelector('.order-num-display');
    if (!input || !display) return;
    const raw = String(input.value || "").trim();
    display.textContent = (raw === "0") ? "" : raw;
  });
}

function getColumnOrderSelector(kind) {
  if (kind === "filter") return ".filter-order-input";
  if (kind === "cat") return ".order-cat-input";
  return ".order-input:not(.order-cat-input)";
}

function applyColumnOrderFromModal(kind, orderedAttrs) {
  const selector = getColumnOrderSelector(kind);
  const lsKind = kind === "filter" ? "filter" : (kind === "cat" ? "cat_order" : "order");
  const selected = orderedAttrs || [];
  document.querySelectorAll(selector).forEach(input => {
    const attr = input.getAttribute("data-attribute");
    const idx = selected.indexOf(attr);
    if (idx >= 0) {
      input.value = String(idx + 1);
      lsSet(lsKind, attr, String(idx + 1));
    } else {
      input.value = "";
      if (kind === "filter") lsSet("filter", attr, "0");
      else lsRemove(lsKind, attr);
    }
  });
  syncColumnOrderDisplays();
}

function fillSequentialOrder(columnType) {
  let selector, storagePrefix, label;
  if (columnType === 'web') {
    selector = 'input.order-input:not(.order-cat-input)';
    storagePrefix = 'order_';
    label = 'WEB';
  } else {
    selector = 'input.order-cat-input:not(.order-input)';
    storagePrefix = 'cat_order_';
    label = 'CAT';
  }
  const excludedAttributes = new Set(["titulo", "marca", "shop_by", "no_de_modelo"]);
  const inputs = Array.from(document.querySelectorAll(selector))
    .filter(input => !excludedAttributes.has(input.getAttribute('data-attribute')));

  let count = 1;
  inputs.forEach(input => {
    const attr = input.getAttribute('data-attribute');
    input.value = count;
    lsSet(storagePrefix.replace(/_$/, ''), attr, String(count));
    count++;
  });

  // updateOrderInputs(); // Descomenta sólo si sabes que no sincroniza ambas columnas
  showTemporaryMessage(`Orden secuencial aplicado para ${label}: ${inputs.length} atributos llenados`);
  syncColumnOrderDisplays();
}

function setupFillSequentialBtns() {
  const fillWebBtn = document.getElementById('stats-fillWebSequentialBtn');
  const fillCatBtn = document.getElementById('stats-fillCatSequentialBtn');

  if (fillWebBtn) {
    fillWebBtn.onclick = (e) => {
      e.preventDefault();
      fillSequentialOrder('web');
    };
  }

  if (fillCatBtn) {
    fillCatBtn.onclick = (e) => {
      e.preventDefault();
      fillSequentialOrder('cat');
    };
  }
}

function createStatsColumn(stats) {
  const colWidthAtributo = 'auto';
  const colMinWidthAtributo = '120px';
  const colWidthFiltro = '50px';
  const colWidthWeb = '55px';
  const colWidthCat = '55px';
  const colWidthConValor = '40px'; 
  const colWidthSinValor = '40px';

  const column = document.createElement("div");
  column.className = "stats-column";
  
  
  const table = document.createElement("table");
  table.className = "table table-sm table-bordered attribute-stats-table";
  table.style.tableLayout = "fixed";

  table.innerHTML = `
    <thead>
      <tr>
        <th style="width:${colWidthAtributo}; min-width:${colMinWidthAtributo}; position:relative;">
          <div class="att-header-toggle-container">
            <button type="button" id="stats-toggleEmptyBtn" class="att-header-toggle-btn" title="Mostrar/Ocultar atributos vacíos">
              <span class="toggle-content">
                Vacíos
                <span class="toggle-state">${showEmptyAttributes ? 'On' : 'Off'}</span>
              </span>
            </button>
          </div>
 <div class="attribute-header-wrapper">
  Atributo
  <button type="button" id="stats-addAttributeBtn" class="btn-clear-filter" title="Agregar atributos">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
      <line x1="12" y1="5" x2="12" y2="19"/>
      <line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  </button>
  <button type="button" id="stats-sortAlphaBtn" class="btn-clear-filter" title="Ordenar alfabéticamente">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
      <text x="9" y="16" font-size="15" fill="currentColor">A</text>
    </svg>
  </button>
  <button class="btn-clear-filter" title="Limpiar filtros" type="button">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  </button>
</div>
        </th>
 <th style="width:${colWidthFiltro}; min-width:${colWidthFiltro}; position:relative;">
  <div class="filter-header-icons">
<button type="button" id="stats-loadDefaultFiltersBtn" class="web-header-icon-btn" title="Aplicar Filtros Actuales">
<i class="bi bi-folder" style="font-size: 1.2em;"></i>
</button>
<button type="button" id="stats-clearFilterInputsBtn" class="web-header-icon-btn" title="Limpiar Filtros Nuevos">
<i class="bi bi-trash3"></i>
</button>
  </div>
  <div class="filter-header-divider"></div>
  Filtro
</th>
        <th style="width:${colWidthWeb}; min-width:${colWidthWeb}; position:relative;">
  <div class="web-header-icons grid-2x2">
  <button type="button" id="stats-loadWebOrderBtn" class="web-header-icon-btn filter-header-icon-btn" title="Aplicar Web Actual">
<i class="bi bi-folder" style="font-size: 1.2em;"></i>
  </button>
  <button type="button" id="stats-fillWebSequentialBtn" class="web-header-icon-btn filter-header-icon-btn" title="Autoordenar Web">
    <i class="bi bi-card-checklist" style="font-size: 1.2em;"></i>
  </button>
  <button type="button" id="stats-applyOrderBtn" class="web-header-icon-btn filter-header-icon-btn" title="Aplicar Web Nuevas">
    <i class="bi bi-check-circle" style="font-size: 1.1em;"></i>
  </button>
  <button type="button" id="stats-clearOrderBtn" class="web-header-icon-btn filter-header-icon-btn" title="Limpiar Web Nuevas">
<i class="bi bi-trash3"></i>
  </button>
  </div>
  <div class="web-header-divider"></div>
 <span id="copyWebToCat" class="copy-header-label" style="cursor:pointer;">Web ⏵</span>
 </th>
        <th style="width:${colWidthCat}; min-width:${colWidthCat}; position:relative;">
<div class="cat-header-icons grid-2x2">
  <button type="button" id="stats-applyCatTablesBtn" class="cat-header-icon-btn filter-header-icon-btn" title="Aplicar Catálogo Actual">
<i class="bi bi-folder" style="font-size: 1.2em;"></i>
  </button>
  <button type="button" id="stats-fillCatSequentialBtn" class="cat-header-icon-btn filter-header-icon-btn" title="Autoordenar Catálogo">
    <i class="bi bi-card-checklist" style="font-size: 1.2em;"></i>
  </button>
  <button type="button" id="stats-applyCatOrderBtn" class="cat-header-icon-btn filter-header-icon-btn" title="Aplicar Catálogo Nuevas">
    <i class="bi bi-check-circle" style="font-size: 1.1em;"></i>
  </button>
  <button type="button" id="stats-clearCatOrderBtn" class="cat-header-icon-btn filter-header-icon-btn" title="Limpiar Catálogo Nuevas">
<i class="bi bi-trash3"></i>
  </button>
</div>
  <div class="cat-header-divider"></div>
  <span id="copyCatToWeb" class="copy-header-label" style="cursor:pointer;">⏴ Cat</span>
</th>
        <th style="width:${colWidthConValor}; min-width:${colWidthConValor};">Con</th>
        <th style="width:${colWidthSinValor}; min-width:${colWidthSinValor};">Sin</th>
      </tr>
    </thead>
    <tbody>
      ${stats.map(stat => {
        // Orden Web
        const savedOrder = lsGet('order', stat.attribute);
        const defaultValue = defaultAttributesOrder[stat.attribute];
        const displayValue = (savedOrder !== null && savedOrder !== undefined) ? savedOrder : (defaultValue || '');

        // Orden Cat
        const savedCatOrder = lsGet('cat_order', stat.attribute);
        const catDisplayValue = (savedCatOrder !== null && savedCatOrder !== undefined) ? savedCatOrder : '';

        // Filtro: localStorage tiene máxima prioridad
        const savedFilter = lsGet('filter', stat.attribute);
        let filterValue = '';
        if (savedFilter !== null && savedFilter !== undefined && savedFilter !== '0') {
          filterValue = savedFilter;
        } else if (
          defaultFilterAttributes.size > 0 &&
          defaultFilterAttributes.has(stat.attribute)
        ) {
          const order = Array.from(defaultFilterAttributes).indexOf(stat.attribute) + 1;
          filterValue = order.toString();
        } else {
          filterValue = '';
        }

        // Crear dropdown para el atributo
        const dropdown = createAttributeDropdown(stat.attribute, stat.uniqueValues);

        return `
        <tr>
          <td style="width:${colWidthAtributo}; min-width:${colMinWidthAtributo};">${dropdown}</td>
          <td class="order-num-cell" data-order-kind="filter" style="width:${colWidthFiltro}; min-width:${colWidthFiltro};">
            <input type="hidden" class="filter-order-input" data-attribute="${stat.attribute}" value="${filterValue}">
            <span class="order-num-display">${filterValue}</span>
          </td>
          <td class="order-num-cell" data-order-kind="web" style="width:${colWidthWeb}; min-width:${colWidthWeb};">
            <input type="hidden" class="order-input" data-attribute="${stat.attribute}" value="${displayValue}">
            <span class="order-num-display">${displayValue}</span>
          </td>
          <td class="order-num-cell" data-order-kind="cat" style="width:${colWidthCat}; min-width:${colWidthCat};">
            <input type="hidden" class="order-cat-input" data-attribute="${stat.attribute}" value="${catDisplayValue}">
            <span class="order-num-display">${catDisplayValue}</span>
          </td>
          <td style="width:${colWidthConValor}; min-width:${colWidthConValor};" class="clickable with-value" 
              data-attribute="${stat.attribute}" 
              data-type="withValue">${stat.withValue}</td>
          <td style="width:${colWidthSinValor}; min-width:${colWidthSinValor};" class="clickable without-value" 
              data-attribute="${stat.attribute}" 
              data-type="withoutValue">${stat.withoutValue}</td>
        </tr>
      `;
      }).join('')}
    </tbody>
  `;

  // --- Listener para el botón "+" ---
  const statsAddAttributeBtn = table.querySelector('#stats-addAttributeBtn');
  if (statsAddAttributeBtn) {
    statsAddAttributeBtn.addEventListener('click', function(e) {
      e.preventDefault();
      openAddStatsAttributeModal();
    });
  }
const statsSortAlphaBtn = table.querySelector('#stats-sortAlphaBtn');
if (statsSortAlphaBtn) {
  statsSortAlphaBtn.addEventListener('click', function(e) {
    e.preventDefault();
    const isCurrentlyAlpha = column.getAttribute('data-alpha') === 'true';
    let newColumn;
    if (!isCurrentlyAlpha) {
      // Guarda el orden original solo la primera vez
      if (!window.statsOriginalOrder) window.statsOriginalOrder = [...stats];
      const sortedStats = [...stats].sort((a, b) => attrLabel(a.attribute).localeCompare(attrLabel(b.attribute), "es", { sensitivity: "base" }));
      newColumn = createStatsColumn(sortedStats, true);
      newColumn.setAttribute('data-alpha', 'true');
    } else {
      newColumn = createStatsColumn(window.statsOriginalOrder, false);
      newColumn.setAttribute('data-alpha', 'false');
    }
    column.parentNode.replaceChild(newColumn, column);
  });
}
  // --------- LISTENERS ---------
  // Limpiar filtros generales
const clearFilterBtn = table.querySelector('.btn-clear-filter[title="Limpiar filtros"]');
if (clearFilterBtn) {
  clearFilterBtn.addEventListener('click', function() {
    clearAllFilters();
  });
}
  // Dropdowns de atributo
  table.querySelectorAll('.attribute-dropdown').forEach(dropdown => {
    dropdown.addEventListener('change', function() {
      const attribute = this.getAttribute('data-attribute');
      const value = this.value;
      filterItemsByAttributeValue(attribute, value);
    });
  });
  // Inputs de filtro
  table.querySelectorAll('.filter-order-input').forEach(input => {
    const attribute = input.getAttribute('data-attribute');
    attributeFilterInputs[attribute] = input;
  });
  table.querySelectorAll('tbody .order-num-cell').forEach(cell => {
    cell.addEventListener('click', function() {
      openColumnOrderModal(this.getAttribute('data-order-kind'));
    });
  });

const statsApplyCatTablesBtn = table.querySelector('#stats-applyCatTablesBtn');
if (statsApplyCatTablesBtn) {
  statsApplyCatTablesBtn.addEventListener('click', function(e) {
    e.preventDefault();

    // 1. Obtener el CMS IG actual
    const cmsIgValue = filteredItems[0]?.['CMS IG'];
    if (!cmsIgValue || !Array.isArray(categoryData)) {
      showTemporaryMessage('No hay CMS IG seleccionado o categoryData vacío');
      return;
    }

    // 2. Buscar la fila de categoryData para el CMS actual
    const matchedItem = categoryData.find(item =>
      item.image && item.image.trim() === `W${cmsIgValue}.png`
    );
    if (!matchedItem || !matchedItem.cat_attributes) {
      showTemporaryMessage('No hay atributos de catálogo para esta categoría');
      return;
    }

    // 3. Procesar los atributos y valores
    let catAttributesStr = matchedItem.cat_attributes;
    if (!catAttributesStr.includes(',') && catAttributesStr.includes(' ')) {
      catAttributesStr = catAttributesStr.replace(/\s+/g, ',');
    }
    const catAttributes = catAttributesStr.split(',').map(attr => attr.trim()).filter(Boolean);

    // 4. Actualizar los inputs de orden Cat con los atributos de cat_attributes
    catAttributes.forEach((attr, idx) => {
      const input = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
      if (input) {
        input.value = idx + 1;
        lsSet('cat_order', attr, idx + 1);
      }
    });

    // 5. Limpiar los que no están en cat_attributes
    document.querySelectorAll('.order-cat-input').forEach(input => {
      const attr = input.getAttribute('data-attribute');
      if (!catAttributes.includes(attr)) {
        input.value = '';
        lsRemove('cat_order', attr);
      }
    });

    showTemporaryMessage('Atributos de catálogo aplicados desde category-data');
    syncColumnOrderDisplays();
  });
}

  // Inputs de orden
  table.querySelectorAll('.order-input, .order-cat-input').forEach(input => {
    input.addEventListener('change', saveAttributeOrder);
  });
  // Celdas de click
  table.querySelectorAll('.clickable').forEach(cell => {
    cell.addEventListener('click', handleStatClick);
  });

  // --------- Toggle atributos vacíos ---------
  const statsToggleEmptyBtn = table.querySelector('#stats-toggleEmptyBtn');
  if (statsToggleEmptyBtn) {
    function setToggleUI() {
      const toggleState = statsToggleEmptyBtn.querySelector('.toggle-state');
      if (showEmptyAttributes) {
        statsToggleEmptyBtn.classList.add('active');
        toggleState.textContent = 'On';
      } else {
        statsToggleEmptyBtn.classList.remove('active');
        toggleState.textContent = 'Off';
      }
    }
    setToggleUI();
    statsToggleEmptyBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof toggleEmptyAttributes === 'function') {
        toggleEmptyAttributes();
        setToggleUI();
      }
    });
  }

  // --------- Listeners Header Filtro ---------
  const statsLoadDefaultFiltersBtn = table.querySelector('#stats-loadDefaultFiltersBtn');
  if (statsLoadDefaultFiltersBtn) {
    statsLoadDefaultFiltersBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof loadDefaultFilters === 'function') loadDefaultFilters();
    });
  }
  const statsClearFilterInputsBtn = table.querySelector('#stats-clearFilterInputsBtn');
  if (statsClearFilterInputsBtn) {
    statsClearFilterInputsBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof clearFilterInputs === 'function') clearFilterInputs();
    });
  }

  // --------- Listeners Header Web ---------
  const statsLoadWebOrderBtn = table.querySelector('#stats-loadWebOrderBtn');
  if (statsLoadWebOrderBtn) {
    statsLoadWebOrderBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof loadWebOrder === 'function') loadWebOrder();
    });
  }
  const statsApplyOrderBtn = table.querySelector('#stats-applyOrderBtn');
  if (statsApplyOrderBtn) {
    statsApplyOrderBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof applyOrder === 'function') applyOrder();
    });
  }
  const statsClearOrderBtn = table.querySelector('#stats-clearOrderBtn');
  if (statsClearOrderBtn) {
    statsClearOrderBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof clearAttributeOrder === 'function') clearAttributeOrder();
    });
  }

  // --------- Listeners Header Cat ---------

  const statsApplyCatOrderBtn = table.querySelector('#stats-applyCatOrderBtn');
  if (statsApplyCatOrderBtn) {
    statsApplyCatOrderBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof applyCatOrder === 'function') applyCatOrder();
    });
  }
  const statsClearCatOrderBtn = table.querySelector('#stats-clearCatOrderBtn');
  if (statsClearCatOrderBtn) {
    statsClearCatOrderBtn.addEventListener('click', function(e) {
      e.preventDefault();
      if (typeof clearCatOrder === 'function') clearCatOrder();
    });
  }

 

  // --------- OPCIONAL: CSS global para feedback visual de hover ---------
  if (!document.getElementById('stats-header-pointer-css')) {
    const style = document.createElement('style');
    style.id = 'stats-header-pointer-css';
    style.innerHTML = `
    `;
    document.head.appendChild(style);
  }
  // --------- COPIAR ORDEN ENTRE WEB Y CAT SOLO EN EL SPAN ---------
setTimeout(() => {
  // Web → Cat
  const copyWebToCat = table.querySelector('#copyWebToCat');
  if (copyWebToCat) {
    copyWebToCat.addEventListener('click', function (e) {
      e.stopPropagation();
      document.querySelectorAll('.order-input:not(.order-cat-input)').forEach(webInput => {
        const attr = webInput.getAttribute('data-attribute');
        const catInput = document.querySelector(`.order-cat-input[data-attribute="${attr}"]`);
        if (catInput) {
          catInput.value = webInput.value;
          lsSet('cat_order', attr, webInput.value);
        }
      });
      showTemporaryMessage('Valores de Web copiados a Catálogo');
      syncColumnOrderDisplays();
    });
  }
  // Cat → Web
  const copyCatToWeb = table.querySelector('#copyCatToWeb');
  if (copyCatToWeb) {
    copyCatToWeb.addEventListener('click', function (e) {
      e.stopPropagation();
      document.querySelectorAll('.order-cat-input').forEach(catInput => {
        const attr = catInput.getAttribute('data-attribute');
        const webInput = document.querySelector(`.order-input[data-attribute="${attr}"]:not(.order-cat-input)`);
        if (webInput) {
          webInput.value = catInput.value;
          lsSet('order', attr, catInput.value);
        }
      });
      showTemporaryMessage('Valores de Catálogo copiados a Web');
      syncColumnOrderDisplays();
    });
  }
}, 0);

  column.appendChild(table);
  syncColumnOrderDisplays();
  return column;
}

let addAttributesModalState = { available: [], selected: [] };

function openAddAttributesModal() {
  // 1. Obtener todos los atributos posibles de objectData excluyendo los de la lista negra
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
  // Excluye ya los de la tabla de stats actual
  document.querySelectorAll('.attribute-stats-table tbody tr').forEach(row => {
    const attr = row.querySelector('td select')?.getAttribute('data-attribute');
    if (attr) blacklist.add(attr);
  });
  const available = Array.from(allAttrs).filter(attr => !blacklist.has(attr));
  addAttributesModalState.available = available;
  addAttributesModalState.selected = [];

  // 2. Render dual-list
  const dualListDiv = document.getElementById('addAttrDualList');
  dualListDiv.innerHTML = `
    <div class="dual-list-modal compact">
      <div class="dual-list-col">
        <div class="dual-list-label">Disponibles</div>
        <ul id="addAttr-available" class="dual-list-box" tabindex="0">
          ${available.map(attr => attrListItem(attr)).join('')}
        </ul>
      </div>
      <div class="dual-list-controls">
        <button id="addAttr-add" class="dual-list-btn compact-btn">&rarr;</button>
        <button id="addAttr-remove" class="dual-list-btn compact-btn">&larr;</button>
      </div>
      <div class="dual-list-col">
        <div class="dual-list-label">Seleccionados</div>
        <ul id="addAttr-selected" class="dual-list-box dual-list-selected" tabindex="0"></ul>
      </div>
    </div>
  `;
  // Listeners para dual-list
  setupDualListEvents('addAttr');
  document.getElementById('addAttributesModal').style.display = 'block';
  document.getElementById('addAttrConfirmBtn').onclick = confirmAddAttributesModal;
}

function closeAddAttributesModal() {
  document.getElementById('addAttributesModal').style.display = 'none';
  addAttributesModalState = { available: [], selected: [] };
}

function syncAllFilterInputsToLocalStorage() {
  document.querySelectorAll('.filter-order-input').forEach(input => {
    const attribute = input.getAttribute('data-attribute');
    const value = input.value.trim();
    if (value === '' || value === '0') {
      lsSet('filter', attribute, '0');
    } else {
      lsSet('filter', attribute, value);
    }
  });
}

function clearAllFilters() {
  syncAllFilterInputsToLocalStorage();
  activeFilters = {};
  currentStatClickFilter = null;
  currentFilter = { attribute: null, type: null };
  document.querySelectorAll('.attribute-dropdown').forEach(dropdown => {
    dropdown.value = '';
  });
  highlightActiveFilter();
  render();
}

function filterItemsByAttributeValue(attribute, value) {
  if (value) {
    activeFilters[attribute] = value;
  } else {
    delete activeFilters[attribute];
  }
  applyMultipleFilters();
}

function clearAttributeFilter() {
  if (objectData.length && filteredItems.length) {
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
    
    // Resetear los dropdowns a su estado inicial
    document.querySelectorAll('.attribute-dropdown').forEach(dropdown => {
      dropdown.value = '';
    });
  }
}

function createAttributeDropdown(attribute, valuesMap, currentFilteredItems = null) {
  // Si hay items filtrados, recalcular los valores disponibles para este atributo
  if (currentFilteredItems && currentFilteredItems.length > 0) {
    const filteredValues = new Map();
    const skuToObject = buildSkuMap(objectData);
    
    currentFilteredItems.forEach(item => {
      const details = skuToObject[itemSku(item)];
      if (details && details[attribute]) {
        const rawValue = details[attribute].toString().trim();
        if (rawValue) {
          filteredValues.set(rawValue, (filteredValues.get(rawValue) || 0) + 1);
        }
      }
    });
    
    valuesMap = filteredValues;
  }

  // Convertir el Map a array y ordenar por frecuencia (mayor a menor)
  const sortedValues = Array.from(valuesMap.entries())
    .sort((a, b) => b[1] - a[1]);

  // Crear opciones del dropdown
  const options = sortedValues.map(([value, count]) => {
    const escapedValue = value
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    
    return `<option value="${escapedValue}">(${count}) ${value}</option>`;
  }).join('');

  return `
    <select class="form-control form-control-sm attribute-dropdown" 
            data-attribute="${attribute}"
            title="Filtrar por ${escapeHtml(attrLabel(attribute))}">
      <option value="">${escapeHtml(attrLabel(attribute))} (${sortedValues.length})</option>
      ${options}
    </select>
  `;
}

function saveAttributeOrder(e) {
  const input = e.target;
  const attribute = input.getAttribute('data-attribute');
  const value = input.value.trim();
  const isCatOrder = input.classList.contains('order-cat-input');
  
  if (value) {
    lsSet(isCatOrder ? 'cat_order' : 'order', attribute, value);
  } else {
    lsRemove(isCatOrder ? 'cat_order' : 'order', attribute);
  }
}

function loadWebOrder() {
  if (Object.keys(defaultAttributesOrder).length === 0) {

    alert("Primero debes cargar los archivos necesarios");
    return;
  }

  const inputs = document.querySelectorAll('.order-input');
  inputs.forEach(input => {
    const attribute = input.getAttribute('data-attribute');
    if (defaultAttributesOrder[attribute]) {
      input.value = defaultAttributesOrder[attribute];
      lsSet('order', attribute, defaultAttributesOrder[attribute]);
    } else {
      input.value = '';
      lsRemove('order', attribute);
    }
  });
  
  if (objectData.length && filteredItems.length) {
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
  }
  syncColumnOrderDisplays();
}

function clearAttributeOrder() {
  const inputs = document.querySelectorAll('.order-input');
  inputs.forEach(input => {
    const attribute = input.getAttribute('data-attribute');
    lsRemove('order', attribute);
    input.value = '';
  });

  if (objectData.length && filteredItems.length) {
    currentViewState.webOrder = true; // Mostrar que estamos en orden web (aunque limpio)
    currentViewState.catOrder = false;
    currentViewState.catTables = false;
    
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
    createStatusMessage();
  }
  syncColumnOrderDisplays();
}

function clearCatOrder() {
  const catOrderInputs = document.querySelectorAll('.order-cat-input');
  
  catOrderInputs.forEach(input => {
    const attribute = input.getAttribute('data-attribute');
    input.value = '';
    lsRemove('cat_order', attribute);
  });
  
  if (objectData.length && filteredItems.length) {
    currentViewState.catOrder = true; // Mostrar que estamos en orden cat (aunque limpio)
    currentViewState.webOrder = false;
    currentViewState.catTables = false;
    
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
    createStatusMessage();
  }
  syncColumnOrderDisplays();
}

function toggleEmptyAttributes() {
  showEmptyAttributes = !showEmptyAttributes;
  currentViewState.showEmpty = showEmptyAttributes;
  
  const toggleBtn = document.getElementById('toggleEmptyBtn');
  // Solo intenta actualizar el toggle si existe el botón en el DOM
  if (toggleBtn) {
    const toggleState = toggleBtn.querySelector('.toggle-state');
    if (showEmptyAttributes) {
      toggleBtn.classList.add('active'); // Clase para estado activo
      if (toggleState) toggleState.textContent = 'On';
    } else {
      toggleBtn.classList.remove('active'); // Clase para estado inactivo
      if (toggleState) toggleState.textContent = 'Off';
    }
  }

  if (objectData.length && filteredItems.length) {
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
  }
}

function handleStatClick(event) {
  const attribute = event.target.getAttribute("data-attribute");
  const type = event.target.getAttribute("data-type");
  const filterAttribute = attribute === "item_code" ? "item_code" : attribute;

  if (currentFilter.attribute === filterAttribute && currentFilter.type === type) {
    clearFilter();
    return;
  }

  currentStatClickFilter = { attribute: filterAttribute, type };
  currentFilter = { attribute: filterAttribute, type };
  highlightActiveFilter();

  const skuToObject = buildSkuMap(objectData);
  const visible = [];
  filteredItems.forEach(item => {
    const details = skuToObject[itemSku(item)] || {};
    const hasValue = details[filterAttribute]?.toString().trim();
    if ((type === "withValue" && hasValue) || (type === "withoutValue" && !hasValue)) {
      visible.push(item);
    }
  });

  const groupCount = new Set(visible.map(itemGroupId)).size;
  renderGroupsView({
    items: visible,
    skuToObject,
    highlightAttribute: filterAttribute,
    bannerHtml: `<div class="filter-results">
      <h3>Item groups ${type === "withValue" ? "con" : "sin"}
        <span class="active-filter-label" style="color: ${type === "withValue" ? "#2ecc71" : "#e74c3c"}">${filterAttribute}</span>
        <button class="btn btn-sm btn-outline-secondary ml-2 clear-filter-btn">Limpiar filtro</button>
      </h3>
      <p>Mostrando ${groupCount} Item Groups</p>
    </div>`
  });
  const clearBtn = output.querySelector(".clear-filter-btn");
  if (clearBtn) {
    clearBtn.addEventListener("click", function() {
      clearFilter();
    });
  }
}

function clearFilter() {
  currentStatClickFilter = null;
  currentFilter = { attribute: null, type: null };
  highlightActiveFilter();
  // SIEMPRE regresa a la vista de grupos principal
  render();
}

function highlightActiveFilter() {
  document.querySelectorAll('.clickable').forEach(td => {
    td.classList.remove('active-filter', 'active-with-value', 'active-without-value');
  });
  
  if (currentFilter.attribute && currentFilter.type) {
    const selector = `.clickable[data-attribute="${currentFilter.attribute}"][data-type="${currentFilter.type}"]`;
    document.querySelectorAll(selector).forEach(td => {
      td.classList.add('active-filter');
      td.classList.add(currentFilter.type === 'withValue' ? 'active-with-value' : 'active-without-value');
    });
  }
}

function clearFilterInputs() {
  // 1. Limpiar inputs de filtros
  Object.keys(attributeFilterInputs).forEach(attr => {
    const input = attributeFilterInputs[attr];
    input.value = '';
    lsSet('filter', attr, '0');
  });

  // 2. Limpiar filtros activos
  activeFilters = {};

  // 3. Resetear dropdowns
  document.querySelectorAll('.attribute-dropdown').forEach(dropdown => {
    dropdown.value = '';
  });

  // 4. Actualizar visualización si hay datos
  if (objectData.length && filteredItems.length) {
    const skuToObject = buildSkuMap(objectData);
    processItemGroups(skuToObject);
  }
  syncColumnOrderDisplays();
}
// ========== MODAL "Mover Info" ==========

function loadDefaultFilters() {
  if (defaultFilterAttributes.size === 0) {
      return;
  }

  // 1. Aplicar solo a inputs de filtro
  const filterAttrsArray = Array.from(defaultFilterAttributes);
  Object.keys(attributeFilterInputs).forEach(attr => {
      if (defaultFilterAttributes.has(attr)) {
          const order = filterAttrsArray.indexOf(attr) + 1;
          attributeFilterInputs[attr].value = order;
          lsSet('filter', attr, order);
      }
  });

  // 2. Limpiar filtros activos
  attributeFiltersState = {};
  syncColumnOrderDisplays();
}
