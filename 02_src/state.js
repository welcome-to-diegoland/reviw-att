// state.js — DOM refs, estado global y helpers de SKU

// Elementos del DOM (sección modificada)
const verticalDivider = document.getElementById('verticalDivider');
const leftSection = document.getElementById('leftSection');
const rightSection = document.getElementById('rightSection');
const container = document.querySelector('.main-container');
const attributeStatsDiv = document.getElementById("attributeStats");
const output = document.getElementById("output");
const xlsxFileInput = document.getElementById("xlsxFile");
const csvFileInput = document.getElementById("csvFile");
const categoryDataFileInput = document.getElementById("categoryDataFile");
const fileInfoDiv = document.getElementById("fileInfo");
const applyOrderBtn = document.getElementById("applyOrderBtn");
const applyCatOrderBtn = document.getElementById("applyCatOrderBtn");
const loadWebOrderBtn = document.getElementById("loadWebOrderBtn");
const clearOrderBtn = document.getElementById("clearOrderBtn");
const clearCatOrderBtn = document.getElementById("clearCatOrderBtn");
const toggleEmptyBtn = document.getElementById("toggleEmptyBtn");
const clearChecksBtn = document.getElementById("clearChecksBtn");
const webFiltersBtn = document.getElementById("webFiltersBtn");
const clearFilterInputsBtn = document.getElementById("clearFilterInputs");
const loadDefaultFiltersBtn = document.getElementById("loadDefaultFilters");
const combinedFileInput = document.getElementById("combinedFile");


// Variables de estado
let filteredItems = [];
let editedCells = {};
let objectData = [];
let categoryData = [];
let currentStatClickFilter = null;
let isVerticalDragging = false;
let defaultCatAttributesOrder = {};
let startX, startLeftWidth;
let currentFilter = {
  attribute: null,
  type: null
};
let showEmptyAttributes = false;
let defaultAttributesOrder = {};
let selectedGroups = new Set();
let filteredItemsOriginal = [];
let moveInfoUndoBackup = {};
let objectDataOriginal = [];
let groupDestHighlightAttr = {};
// Copia de seguridad por grupo para "Deshacer mover info"
let moveInfoBackups = {}; // { [groupId]: [array de copias de objetos] }

let attributeFiltersState = {};
let attributeFilterInputs = {};
let statsOriginalOrder = null; // Variable global o fuera de la función
let currentFilteredItems = [];
let originalExcelSheets = {}; // { sheetName: { header: [], data: [] } }
let originalCsvHeader = [];
let moveInfoModalState = { groupId: null, groupItems: [], attributes: [] };
let groupSortModalState = { groupId: null, groupItems: [], orderedAttrs: [] };
let separateGroupModalState = { groupId: null, groupItems: [], selectedAttr: null, selectedValue: null };
let originalCsvData = [];
let csvCatalog = []; // CSV completo; no se recorta al cambiar de categoría
let activeFilters = {};
let defaultFilterAttributes = new Set();
const forcedFilterAttributes = new Set(['marca', 'shop_by']);
let addStatsModalState = { available: [], selected: [] };
const mergedGroupsMap = new Map();
const mergedGroups = new Map();
let groupOrderMap = new Map(); // clave: groupId, valor: array de SKUs ordenados
let useCatOrder = false;
let renderToken = 0;
let groupTableStyleInjected = false;
let currentViewState = {
  catTables: false,
  webOrder: false,
  catOrder: false,
  showEmpty: false
};
let viewToolbarPreview = {
  tableView: "",
  groupByAttrs: [],
  sortSelected: [],
  massMergedIds: []
};

function asSku(value) {
  return value == null ? "" : String(value).trim();
}

function itemSku(item) {
  return asSku(item?.SKU ?? item?.sku);
}

function itemGroupId(item) {
  return asSku(item?.["IG ID"]);
}

function normalizeItemRow(row) {
  if (!row || typeof row !== "object") return row;
  const out = { ...row };
  if (out.SKU != null && out.SKU !== "") out.SKU = asSku(out.SKU);
  if (out.sku != null && out.sku !== "") out.sku = asSku(out.sku);
  if (out["IG ID"] != null && out["IG ID"] !== "") out["IG ID"] = asSku(out["IG ID"]);
  if (out["CMS IG"] != null && out["CMS IG"] !== "") out["CMS IG"] = asSku(out["CMS IG"]);
  return out;
}

function buildSkuMap(rows) {
  const map = Object.create(null);
  (rows || []).forEach(o => {
    const key = itemSku(o);
    if (key) map[key] = o;
  });
  return map;
}

function getActiveCmsCode() {
  for (const item of filteredItems) {
    if (item["CMS IG"]) return asSku(item["CMS IG"]);
  }
  return "";
}

function lsKey(kind, attr) {
  const cms = getActiveCmsCode();
  return cms ? `${kind}_${cms}_${attr}` : `${kind}_${attr}`;
}

function lsGet(kind, attr) {
  const namespaced = localStorage.getItem(lsKey(kind, attr));
  if (namespaced !== null) return namespaced;
  return localStorage.getItem(`${kind}_${attr}`);
}

function lsSet(kind, attr, value) {
  localStorage.setItem(lsKey(kind, attr), String(value));
}

function lsRemove(kind, attr) {
  localStorage.removeItem(lsKey(kind, attr));
  localStorage.removeItem(`${kind}_${attr}`);
}

function rebuildOriginalGroupOrderMap(items) {
  window.originalGroupOrderMap = new Map();
  const groups = {};
  (items || []).forEach(item => {
    const groupId = itemGroupId(item);
    if (!groups[groupId]) groups[groupId] = [];
    groups[groupId].push(itemSku(item));
  });
  Object.entries(groups).forEach(([groupId, skuList]) => {
    window.originalGroupOrderMap.set(groupId, [...skuList]);
  });
}

function setVisibleItems(items) {
  currentFilteredItems = Array.isArray(items) ? items.slice() : [];
}

function resetSessionForCategory() {
  selectedGroups.clear();
  mergedGroups.clear();
  groupOrderMap.clear();
  currentFilteredItems = [];
  currentStatClickFilter = null;
  currentFilter = { attribute: null, type: null };
  activeFilters = {};
  editedCells = {};
  viewToolbarPreview = { tableView: "", groupByAttrs: [], sortSelected: [], massMergedIds: [] };
}




// Configuración
const forcedColumns = ["marca", "item_code", "precio"];
const priorityStatsAttributes = ["titulo", "marca", "orden_tabla", "shop_by"];
const excludedAttributes = new Set([
  "product.type", "url_key", "product.attribute_set", "product.websites",
  "product.required_options", "stock.manage_stock", "stock.qty", "Price", "Status",
  "Tax_class_id", "Visibility", "name", "category.name", "leaf_name_filter",
  "image", "small_image", "thumbnail", "pdp_display_attribute",
  "pdp_description_attribute", "pdp_short_description_attribute", "icon_order",
  "orden_cms", "aplicaciones", "cms_web", "incluye", 
  "seccion", "ventajas", "brand_logo",
  "categoria", "item_codeunspcweb_search_term",
  "beneficio_principal", "catalog_cover_image", "item_code", "titulo_web",
  "unspc", "description", "especificaciones", "web_search_term", 
  "Weight", "icono_nuevo"
]);

const script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/sortablejs@1.14.0/Sortable.min.js';
document.head.appendChild(script);

window.originalGroupOrderMap = new Map();

let attributeNameByCode = {};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeAttrKey(value) {
  return String(value || "").toLowerCase().replace(/[_\s]+/g, " ").trim();
}

function rowValueByNames(row, names) {
  const wanted = names.map(normalizeAttrKey);
  for (const [key, value] of Object.entries(row || {})) {
    if (wanted.includes(normalizeAttrKey(key)) && value != null && String(value).trim() !== "") {
      return value;
    }
  }
  return "";
}

function attrLabel(code) {
  if (code == null || code === "") return "";
  const key = String(code);
  return attributeNameByCode[key] || attributeNameByCode[key.toLowerCase()] || key;
}

function attrListItem(attr, options) {
  const drag = options && options.draggable ? ' draggable="true"' : "";
  return `<li tabindex="0" data-attr="${escapeHtml(attr)}"${drag}>${escapeHtml(attrLabel(attr))}</li>`;
}

function attrFromLi(li) {
  if (!li) return "";
  return li.getAttribute("data-attr") || li.textContent || "";
}

function loadAttributeNamesFromRows(rows) {
  attributeNameByCode = {};
  (rows || []).forEach(row => {
    const code = String(rowValueByNames(row, [
      "WA attribute_code", "WA attribute code", "attribute_code", "attribute code", "code"
    ])).trim();
    if (!code) return;
    const name = String(rowValueByNames(row, ["Name", "Nombre", "label"])).trim() || code;
    attributeNameByCode[code] = name;
    attributeNameByCode[code.toLowerCase()] = name;
  });
}

function findWorkbookSheet(workbook, names) {
  if (!workbook) return null;
  const byLower = {};
  (workbook.SheetNames || []).forEach(n => {
    byLower[String(n).toLowerCase().trim()] = workbook.Sheets[n];
  });
  for (const name of names) {
    const hit = byLower[String(name).toLowerCase().trim()];
    if (hit) return hit;
  }
  return null;
}
