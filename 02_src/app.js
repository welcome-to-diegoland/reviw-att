// app.js — wiring de la página

document.addEventListener('DOMContentLoaded', function() {
  injectMoveInfoModal();
  injectGroupSortModal();
  injectViewSortModal();
  injectViewGroupModal();
  injectColumnOrderModal();
  injectSeparateGroupModal();
  injectAddStatsAttributeModal();
  setupModalEscapeClose();

    const mergeVisibleHeaderBtn = document.getElementById('mergeVisibleGroupsBtn');
  if (mergeVisibleHeaderBtn) {
    mergeVisibleHeaderBtn.addEventListener('click', mergeVisibleItemsOnly);
  }

  verticalDivider.addEventListener('mousedown', initVerticalDrag);
  document.getElementById('horizontalDivider').addEventListener('mousedown', (e) => {
    initHorizontalDrag(e, 'box1', 'box3');
  });

  const mergeHeaderBtn = document.getElementById('mergeSelectedGroupsBtn');
  if (mergeHeaderBtn) {
    mergeHeaderBtn.addEventListener('click', mergeSelectedGroups);
  }

    // Nuevo: botón en el header para aplicar catálogo actual
  const applyCatTablesHeaderBtn = document.getElementById('applyCatTablesHeaderBtn');
  if (applyCatTablesHeaderBtn) {
    applyCatTablesHeaderBtn.addEventListener('click', function() {
      if (typeof applyCategoryTables === 'function') applyCategoryTables();
    });
  }

  csvFileInput?.addEventListener("change", handleCSV);
  combinedFileInput?.addEventListener("change", handleCombinedExcel);

  addMergeStyles();
  addSeparatedStyles();

  document.getElementById('exportWebAttributesBtn')?.addEventListener('click', exportWebAttributesToExcel);
  document.getElementById('exportStatsExcelBtn')?.addEventListener('click', exportAllDataCustom);
  document.getElementById('avanceExcelFile')?.addEventListener('change', handleAvanceExcel);
  document.getElementById('avanceCsvFile')?.addEventListener('change', handleAvanceCSV);

  document.querySelectorAll('input[type="file"]').forEach(input => {
    input.style.color = 'transparent';
    input.style.width = '120px';

    input.addEventListener('change', function() {
      if(this.files.length > 0) {
        this.style.color = 'inherit';
      } else {
        this.style.color = 'transparent';
      }
    });
  });
});
