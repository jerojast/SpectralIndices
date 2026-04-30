// ============================================================
//  ÍNDICES ESPECTRALES — GEE App v3.7https://www.gstatic.com/images/icons/material/system/1x/settings_black_24dp.png
// ============================================================

var STATE = {
  aoi:         null,
  aoiFilter:   null,
  aoiLayer:    null,
  aoiVersion:  0,
  lastTS:      null,
  lastTSName:  '',
  availDates:  [],
  colBase:     null,
  colIdx:      null,
  idxName:     '',
  metaKey:     '',
  queryParams: null
};

var PALETTES = {
  NDVI:  ['#4d1600','#9b6318','#f0e68c','#a8d870','#3da832','#1a5c00'],
  GNDVI: ['#4d1600','#9b6318','#f0e68c','#a8d870','#3da832','#1a5c00'],
  NDWI:  ['#7b0000','#d04000','#ffffff','#add8e6','#0077cc','#003366'],
  MNDWI: ['#7b0000','#d04000','#ffffff','#add8e6','#0077cc','#003366'],
  NDMI:  ['#7b3f00','#d09000','#ffffcc','#99ccff','#0055aa','#001f5c'],
  NBR:   ['#6600cc','#cc00cc','#ffffff','#ffff00','#ff8800','#cc0000'],
  SAVI:  ['#4d1600','#9b6318','#f0e68c','#a8d870','#3da832','#1a5c00'],
  EVI:   ['#4d1600','#9b6318','#f0e68c','#a8d870','#3da832','#1a5c00'],
  NDBI:  ['#000080','#4169e1','#ffffff','#ffa500','#cc0000','#4b0000']
};

var INDEX_LIST = ['NDVI','GNDVI','NDWI','MNDWI','NDMI','NBR','SAVI','EVI','NDBI'];

// ============================================================
// FUNCIONES SENTINEL-2
// ============================================================
function maskClouds(img) {
  var scl  = img.select('SCL');
  var mask = scl.neq(1).and(scl.neq(3)).and(scl.neq(8))
               .and(scl.neq(9)).and(scl.neq(10));
  return img.updateMask(mask);
}

function getS2Collection(geometry, startDate, endDate, maxCloud) {
  return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(geometry)
    .filterDate(startDate, endDate)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', maxCloud))
    .map(maskClouds)
    .map(function(img) {
      return img.select(['B2','B3','B4','B8','B8A','B11','B12'])
        .multiply(0.0001)
        .copyProperties(img, img.propertyNames());
    });
}

function addIndexBand(img, idxName, saviL) {
  var L = (saviL !== undefined) ? saviL : 0.5;
  var idx;
  if      (idxName === 'NDVI')  idx = img.normalizedDifference(['B8','B4']);
  else if (idxName === 'GNDVI') idx = img.normalizedDifference(['B8','B3']);
  else if (idxName === 'NDWI')  idx = img.normalizedDifference(['B3','B8']);
  else if (idxName === 'MNDWI') idx = img.normalizedDifference(['B3','B11']);
  else if (idxName === 'NDMI')  idx = img.normalizedDifference(['B8','B11']);
  else if (idxName === 'NBR')   idx = img.normalizedDifference(['B8','B12']);
  else if (idxName === 'NDBI')  idx = img.normalizedDifference(['B11','B8']);
  else if (idxName === 'SAVI')  idx = img.expression(
      '((NIR-RED)/(NIR+RED+L))*(1+L)',
      {NIR: img.select('B8'), RED: img.select('B4'), L: L});
  else if (idxName === 'EVI')   idx = img.expression(
      '2.5*(NIR-RED)/(NIR+6*RED-7.5*BLUE+1)',
      {NIR: img.select('B8'), RED: img.select('B4'), BLUE: img.select('B2')});
  else idx = img.normalizedDifference(['B8','B4']);
  return img.addBands(idx.rename('INDEX'));
}

function formatJsDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

// ============================================================
// LAYOUT RAÍZ
// ============================================================
var mapWidget = ui.Map();
mapWidget.setOptions('HYBRID');
mapWidget.style().set('cursor', 'crosshair');

var panel = ui.Panel({
  style: { width: '320px', padding: '12px', border: '1px solid #e0e0e0' }
});

ui.root.clear();
ui.root.add(panel);
ui.root.add(mapWidget);
ui.root.setLayout(ui.Panel.Layout.flow('horizontal'));

function makeSectionHeader(text) {
  return ui.Label(text, {
    fontWeight: 'bold', fontSize: '12px', color: '#b71c1c',
    margin: '12px 0px 4px 0px'
  });
}

// ============================================================
// HEADER
// ============================================================
panel.add(ui.Label('🛰️ ÍNDICES ESPECTRALES', {
  fontWeight: 'bold', fontSize: '16px', color: '#1565c0',
  margin: '0px 0px 2px 0px'
}));
panel.add(ui.Label('Sentinel-2 SR  |  GEE App', {
  fontSize: '11px', color: '#555555', margin: '0px 0px 8px 0px'
}));

// ============================================================
// § AOI
// ============================================================
panel.add(makeSectionHeader('① AOI — ÁREA DE INTERÉS'));

var aoiMethodSelect = ui.Select({
  items: ['Dibujar en el mapa', 'Pegar GeoJSON', 'Asset de usuario'],
  value: 'Dibujar en el mapa',
  style: { stretch: 'horizontal' }
});
panel.add(aoiMethodSelect);

var drawTypeSelect = ui.Select({
  items: ['Polígono', 'Rectángulo'], value: 'Polígono',
  style: { width: '130px' }
});
var drawBtn = ui.Button({
  label: '✏️ Activar dibujo',
  style: { margin: '0px 0px 0px 6px' }
});
var drawRow = ui.Panel([drawTypeSelect, drawBtn],
  ui.Panel.Layout.flow('horizontal'), { margin: '4px 0px', shown: true });
panel.add(drawRow);

var geojsonTextbox = ui.Textbox({
  placeholder: '{"type":"Feature","geometry":{...}}',
  style: { stretch: 'horizontal' }
});
var loadGeoJsonBtn = ui.Button({
  label: '📥 Cargar GeoJSON',
  style: { stretch: 'horizontal', margin: '4px 0px' }
});
var geojsonPanel = ui.Panel(
  [ui.Label('Pega GeoJSON:', { fontSize: '11px', color: '#555555' }),
   geojsonTextbox, loadGeoJsonBtn,
   ui.Label('Convierte SHP/KML en mapshaper.org o mygeodata.cloud',
     { fontSize: '10px', color: '#777777', whiteSpace: 'wrap' })],
  ui.Panel.Layout.flow('vertical'), { shown: false });
panel.add(geojsonPanel);

var assetTextbox = ui.Textbox({
  placeholder: 'projects/mi-proyecto/assets/mi_aoi',
  style: { stretch: 'horizontal' }
});
var loadAssetBtn = ui.Button({
  label: '📂 Cargar Asset',
  style: { stretch: 'horizontal', margin: '4px 0px' }
});
var assetPanel = ui.Panel(
  [ui.Label('Ruta del asset:', { fontSize: '11px', color: '#555555' }),
   assetTextbox, loadAssetBtn],
  ui.Panel.Layout.flow('vertical'), { shown: false });
panel.add(assetPanel);

var aoiInfoLabel = ui.Label('⚠️  Sin AOI definido', {
  fontSize: '12px', color: '#e65100', margin: '4px 0px'
});
panel.add(aoiInfoLabel);

aoiMethodSelect.onChange(function(m) {
  drawRow.style().set(     'shown', m === 'Dibujar en el mapa');
  geojsonPanel.style().set('shown', m === 'Pegar GeoJSON');
  assetPanel.style().set(  'shown', m === 'Asset de usuario');
});

// ============================================================
// § ÍNDICE
// ============================================================
panel.add(makeSectionHeader('② ÍNDICE ESPECTRAL'));

var indexSelect = ui.Select({
  items: INDEX_LIST, value: 'NDVI',
  style: { stretch: 'horizontal' }
});
panel.add(indexSelect);

var saviLLabel  = ui.Label('Factor L (SAVI): 0.5',
  { fontSize: '11px', color: '#555555', shown: false });
var saviLSlider = ui.Slider({ min: 0, max: 1, value: 0.5, step: 0.1,
  style: { stretch: 'horizontal', shown: false } });
panel.add(saviLLabel);
panel.add(saviLSlider);
indexSelect.onChange(function(v) {
  var s = v === 'SAVI';
  saviLLabel.style().set('shown', s);
  saviLSlider.style().set('shown', s);
});
saviLSlider.onChange(function(v) {
  saviLLabel.setValue('Factor L (SAVI): ' + v);
});

// ============================================================
// § FECHAS Y NUBES
// ============================================================
panel.add(makeSectionHeader('③ PERÍODO DE ANÁLISIS'));

panel.add(ui.Label('Fecha inicio:', { fontSize: '11px', color: '#555555' }));
var startSlider = ui.DateSlider({
  start: '2017-01-01', value: '2017-01-01', period: 1,
  style: { stretch: 'horizontal' }
});
panel.add(startSlider);

panel.add(ui.Label('Fecha fin:', { fontSize: '11px', color: '#555555' }));
var endSlider = ui.DateSlider({
  start: '2017-01-01', value: '2025-12-31', period: 1,
  style: { stretch: 'horizontal' }
});
panel.add(endSlider);

var cloudLabel  = ui.Label('Máx. nubes: 20 %', { fontSize: '11px', color: '#555555' });
var cloudSlider = ui.Slider({ min: 0, max: 100, value: 20, step: 5,
  style: { stretch: 'horizontal' } });
panel.add(cloudLabel);
panel.add(cloudSlider);
cloudSlider.onChange(function(v) { cloudLabel.setValue('Máx. nubes: ' + v + ' %'); });

// ============================================================
// BOTÓN CARGAR SERIE
// ============================================================
var loadSeriesBtn = ui.Button({
  label: '🔍  CARGAR FECHAS DISPONIBLES',
  style: { stretch: 'horizontal', margin: '8px 0px 4px 0px' }
});
panel.add(loadSeriesBtn);

// ============================================================
// § SELECCIÓN DE FECHA
// ============================================================
panel.add(makeSectionHeader('④ FECHA A VISUALIZAR EN EL MAPA'));

// ✅ CLAVE: contenedor que aloja el Select — se limpia y recrea
var dateSelectContainer = ui.Panel(
  [], ui.Panel.Layout.flow('vertical'), { margin: '0px', padding: '0px' }
);
panel.add(dateSelectContainer);

// Referencia mutable al widget Select activo
var dateSelectWidget = ui.Select({
  items: ['— carga fechas primero —'],
  value: '— carga fechas primero —',
  style: { stretch: 'horizontal' }
});
dateSelectContainer.add(dateSelectWidget);

// ✅ Función que destruye y recrea el Select (evita setItems/items.reset)
function rebuildDateSelect(items, selectedVal) {
  dateSelectContainer.clear();
  dateSelectWidget = ui.Select({
    items: items,
    value: selectedVal !== undefined ? selectedVal : items[0],
    style: { stretch: 'horizontal' }
  });
  dateSelectContainer.add(dateSelectWidget);
}

var dateInfoLabel = ui.Label('', { fontSize: '11px', color: '#555555', margin: '2px 0px' });
panel.add(dateInfoLabel);

// ============================================================
// § VISUALIZACIÓN
// ============================================================
panel.add(makeSectionHeader('⑤ RANGO DE VISUALIZACIÓN'));

var visMinBox = ui.Textbox({ value: '-1', placeholder: 'Min', style: { width: '60px' } });
var visMaxBox = ui.Textbox({ value: '1',  placeholder: 'Max', style: { width: '60px' } });
var showRGBCheckbox = ui.Checkbox({
  label: 'Mostrar RGB de fondo', value: true,
  style: { color: '#333333', fontSize: '11px' }
});
panel.add(ui.Panel(
  [ui.Label('Min:', {fontSize:'11px',color:'#555555',margin:'5px 4px 0 0'}), visMinBox,
   ui.Label('Max:', {fontSize:'11px',color:'#555555',margin:'5px 4px 0 8px'}), visMaxBox],
  ui.Panel.Layout.flow('horizontal'), { margin: '2px 0px' }
));
panel.add(showRGBCheckbox);

// ============================================================
// BOTONES ACCIÓN
// ============================================================
var showDateBtn = ui.Button({
  label: '🗺️  VER ÍNDICE EN MAPA',
  style: { stretch: 'horizontal', margin: '8px 0px 4px 0px' }
});
panel.add(showDateBtn);

var chartBtn = ui.Button({
  label: '📈  VER SERIE TEMPORAL',
  style: { stretch: 'horizontal', margin: '0px 0px 4px 0px' }
});
panel.add(chartBtn);

var clearBtn = ui.Button({
  label: '✕  LIMPIAR TODO',
  style: { stretch: 'horizontal', margin: '0px 0px 4px 0px' }
});
panel.add(clearBtn);

var statusLabel = ui.Label('👋 Define el AOI para comenzar.', {
  fontSize: '12px', color: '#1565c0', margin: '6px 0px', whiteSpace: 'wrap'
});
panel.add(statusLabel);

// ============================================================
// § DESCARGA
// ============================================================
panel.add(makeSectionHeader('⑥ CONFIGURAR DESCARGA'));

var exportScaleBox = ui.Textbox({ value: '10', style: { width: '60px' } });
var exportCrsBox   = ui.Textbox({ value: 'EPSG:4326', style: { width: '100px' } });

panel.add(ui.Panel(
  [ui.Label('Escala(m):', {fontSize:'11px',color:'#555555',margin:'5px 3px 0 0'}),
   exportScaleBox,
   ui.Label('CRS:', {fontSize:'11px',color:'#555555',margin:'5px 3px 0 10px'}),
   exportCrsBox],
  ui.Panel.Layout.flow('horizontal'), { margin: '2px 0px' }
));

var exportModeSelect = ui.Select({
  items: ['Imagen de la fecha seleccionada', 'Composición del período completo'],
  value: 'Imagen de la fecha seleccionada',
  style: { stretch: 'horizontal', margin: '4px 0px' }
});
panel.add(ui.Label('Modo de exportación:', { fontSize: '11px', color: '#555555' }));
panel.add(exportModeSelect);

var exportRasterBtn = ui.Button({
  label: '🛰️ Generar link de Ráster (TIF)',
  style: { stretch: 'horizontal', margin: '8px 0px 4px 0px' }
});
var exportCsvBtn = ui.Button({
  label: '📊 Generar link de Serie (CSV)',
  style: { stretch: 'horizontal', margin: '0px 0px 4px 0px' }
});
panel.add(exportRasterBtn);
panel.add(exportCsvBtn);

var exportStatusLabel = ui.Label('', {
  fontSize: '11px', color: '#333333', margin: '4px 0px', whiteSpace: 'wrap'
});
panel.add(exportStatusLabel);

// ============================================================
// PANEL GRÁFICA (flotante en mapa)
// ============================================================
var chartPanel = ui.Panel({
  style: {
    shown: false, position: 'bottom-right',
    width: '500px', maxHeight: '280px',
    backgroundColor: '#ffffff', padding: '8px',
    border: '1px solid #cccccc'
  }
});
mapWidget.add(chartPanel);

// ============================================================
// HELPERS UI — definidos DESPUÉS de todos los widgets ✅
// ============================================================
function setStatus(msg, color) {
  statusLabel.setValue(msg);
  statusLabel.style().set('color', color || '#333333');
}
function setExportStatus(msg, color) {
  exportStatusLabel.setValue(msg);
  exportStatusLabel.style().set('color', color || '#333333');
}
function getDateQueryKey() {
  var s = formatJsDate(startSlider.getValue()[0]);
  var e = formatJsDate(endSlider.getValue()[0]);
  return [STATE.aoiVersion, s, e, cloudSlider.getValue()].join('|');
}
function resetDateUI() {
  STATE.availDates  = [];
  STATE.colBase     = null;
  STATE.colIdx      = null;
  STATE.lastTS      = null;
  // ✅ Reconstruye el Select en lugar de llamar setItems
  rebuildDateSelect(['— carga fechas primero —']);
  dateInfoLabel.setValue('');
  chartPanel.style().set('shown', false);
  chartPanel.clear();
}
function ensureBaseCollection() {
  if (!STATE.aoi || !STATE.queryParams) return null;
  if (!STATE.colBase) {
    STATE.colBase = getS2Collection(
      STATE.aoiFilter,
      ee.Date(STATE.queryParams.startStr),
      ee.Date(STATE.queryParams.endStr).advance(1, 'day'),
      STATE.queryParams.maxCloud
    );
  }
  return STATE.colBase;
}

// ============================================================
// HERRAMIENTAS DE DIBUJO
// ============================================================
var drawTools = mapWidget.drawingTools();
drawTools.setShown(false);
drawTools.setLinked(false);

drawBtn.onClick(function() {
  var shape = (drawTypeSelect.getValue() === 'Rectángulo') ? 'rectangle' : 'polygon';
  drawTools.layers().reset();
  drawTools.setShape(shape);
  drawTools.setShown(true);
  drawTools.draw();
  setStatus('✏️ Dibuja el AOI. Doble clic para cerrar.', '#1565c0');
});
drawTools.onDraw(ui.util.debounce(function() {
  var layers = drawTools.layers();
  if (layers.length() === 0) return;
  var obj  = layers.get(0).getEeObject();
  var geom = (obj.name && obj.name() === 'Geometry') ? obj : obj.geometry();
  drawTools.setShown(false);
  setAOI(geom, 'Polígono dibujado');
}, 500));

// ============================================================
// CARGAR GEOJSON Y ASSET
// ============================================================
loadGeoJsonBtn.onClick(function() {
  var text = geojsonTextbox.getValue().trim();
  if (!text) { setStatus('⚠️ Campo GeoJSON vacío.', '#e65100'); return; }
  try {
    var p = JSON.parse(text);
    var geom;
    if      (p.type === 'FeatureCollection') geom = ee.FeatureCollection(p).geometry();
    else if (p.type === 'Feature')           geom = ee.Feature(p).geometry();
    else                                     geom = ee.Geometry(p);
    setAOI(geom, 'GeoJSON');
  } catch(e) { setStatus('❌ GeoJSON inválido: ' + e.message, '#c62828'); }
});

loadAssetBtn.onClick(function() {
  var path = (assetTextbox.getValue() || '').trim(); // ✅ fix aquí
  if (!path) { setStatus('⚠️ Ingresa la ruta del asset.', '#e65100'); return; }
  setStatus('⏳ Cargando asset…', '#1565c0');
  try {
    var fc = ee.FeatureCollection(path);
    fc.size().evaluate(function(size, err) {
      if (err) {
        setStatus('❌ Asset no encontrado o vacío.', '#c62828'); return;
      }
      setAOI(fc.geometry(), 'Asset: ' + path.split('/').pop());
    });
  } catch(e) { setStatus('❌ Error: ' + e.message, '#c62828'); }
});

// ============================================================
// setAOI
// ============================================================
function setAOI(geometry, label) {
  var cleanGeom     = ee.Geometry(geometry);
  STATE.aoi         = cleanGeom;
  STATE.aoiFilter   = cleanGeom.simplify(200);
  STATE.aoiVersion += 1;
  STATE.metaKey     = '';
  STATE.queryParams = null;
  resetDateUI();

  if (STATE.aoiLayer) mapWidget.layers().remove(STATE.aoiLayer);
  STATE.aoiLayer = ui.Map.Layer(cleanGeom, {color: '#d32f2f', width: 2}, 'AOI');
  mapWidget.layers().add(STATE.aoiLayer);
  mapWidget.centerObject(cleanGeom, 11);

  cleanGeom.area({maxError: 100}).divide(1e6).evaluate(function(km2, err) {
    var txt = err ? label : label + ' (' + km2.toFixed(1) + ' km²)';
    aoiInfoLabel.setValue('✅  ' + txt);
    aoiInfoLabel.style().set('color', '#2e7d32');
    if (!err && km2 > 50000) {
      setStatus('⚠️ AOI muy grande (' + km2.toFixed(0) + ' km²). Considera reducirlo.',
        '#e65100');
    } else {
      setStatus('✅ AOI listo. Pulsa "Cargar fechas disponibles".', '#2e7d32');
    }
  });
}

// ============================================================
// CARGAR SERIE
// ============================================================
loadSeriesBtn.onClick(function() {
  if (!STATE.aoi) { setStatus('⚠️ Define el AOI primero.', '#e65100'); return; }

  var startStr = formatJsDate(startSlider.getValue()[0]);
  var endStr   = formatJsDate(endSlider.getValue()[0]);
  var maxCloud = cloudSlider.getValue();
  var idxName  = indexSelect.getValue();
  var queryKey = getDateQueryKey();

  // Caché: reutiliza si nada cambió
  if (STATE.metaKey === queryKey && STATE.availDates.length > 0) {
    STATE.idxName = idxName;
    rebuildDateSelect(STATE.availDates,
      STATE.availDates[STATE.availDates.length - 1]);
    dateInfoLabel.setValue(STATE.availDates.length + ' fechas disponibles.');
    setStatus('✅ Fechas reutilizadas desde caché.', '#2e7d32');
    return;
  }

  setStatus('⏳ Consultando fechas disponibles…', '#1565c0');
  loadSeriesBtn.setDisabled(true);

  var colMeta = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(STATE.aoiFilter)
    .filterDate(ee.Date(startStr), ee.Date(endStr).advance(1, 'day'))
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', maxCloud))
    .map(function(img) {
      return img.set('date', img.date().format('YYYY-MM-dd'));
    })
    .distinct(['date'])
    .sort('system:time_start');

  colMeta.aggregate_array('date').evaluate(function(dates, err) {
    loadSeriesBtn.setDisabled(false);

    if (err || !dates || dates.length === 0) {
      resetDateUI();
      setStatus('❌ Sin imágenes válidas. Ajusta fechas o % de nubes.', '#c62828');
      return;
    }

    STATE.metaKey     = queryKey;
    STATE.availDates  = dates;
    STATE.idxName     = idxName;
    STATE.queryParams = { startStr: startStr, endStr: endStr, maxCloud: maxCloud };
    STATE.colBase     = null;
    STATE.colIdx      = null;

    // ✅ Reconstruye el Select con las nuevas fechas
    rebuildDateSelect(dates, dates[dates.length - 1]);
    dateInfoLabel.setValue(dates.length + ' fechas disponibles.');
    setStatus('✅ ' + dates.length + ' fechas. Selecciona una y visualiza.', '#2e7d32');
  });
});

// ============================================================
// VER ÍNDICE EN FECHA SELECCIONADA
// ============================================================
showDateBtn.onClick(function() {
  if (!STATE.aoi) { setStatus('⚠️ Define el AOI primero.', '#e65100'); return; }

  var colBase = ensureBaseCollection();
  if (!colBase) {
    setStatus('⚠️ Pulsa "Cargar fechas disponibles" primero.', '#e65100'); return;
  }

  var selectedDate = dateSelectWidget.getValue();
  if (!selectedDate || selectedDate === '— carga fechas primero —') {
    setStatus('⚠️ Selecciona una fecha del desplegable.', '#e65100'); return;
  }

  var idxName = STATE.idxName || indexSelect.getValue();
  var saviL   = saviLSlider.getValue();
  var visMin  = parseFloat(visMinBox.getValue()) || -1;
  var visMax  = parseFloat(visMaxBox.getValue()) ||  1;
  var showRGB = showRGBCheckbox.getValue();
  var pal     = PALETTES[idxName] || PALETTES['NDVI'];

  var dayStart = ee.Date(selectedDate);
  var dayEnd   = dayStart.advance(1, 'day');

  setStatus('⏳ Cargando imagen del ' + selectedDate + '…', '#1565c0');

  var imgDay = colBase
    .filterDate(dayStart, dayEnd)
    .map(function(img) { return addIndexBand(img, idxName, saviL); })
    .first();

  var layers = mapWidget.layers();
  layers.reset();
  if (STATE.aoiLayer) layers.add(STATE.aoiLayer);

  var imgClipped = ee.Image(imgDay).clip(STATE.aoi);

  if (showRGB) {
    mapWidget.addLayer(
      imgClipped.select(['B4','B3','B2']),
      {min: 0, max: 0.3, gamma: 1.4},
      'RGB — ' + selectedDate, true
    );
  }
  mapWidget.addLayer(
    imgClipped.select('INDEX'),
    {min: visMin, max: visMax, palette: pal},
    idxName + ' — ' + selectedDate, true
  );
  setStatus('✅ Mostrando ' + idxName + ' del ' + selectedDate, '#2e7d32');
});

// ============================================================
// SERIE TEMPORAL — bajo demanda
// ============================================================
chartBtn.onClick(function() {
  var colBase = ensureBaseCollection();
  if (!colBase) { setStatus('⚠️ Carga la serie primero.', '#e65100'); return; }

  var idxName = STATE.idxName || indexSelect.getValue();
  var saviL   = saviLSlider.getValue();

  setStatus('⏳ Calculando serie temporal… (puede tardar)', '#1565c0');

  STATE.colIdx = colBase.map(function(img) {
    return addIndexBand(img, idxName, saviL);
  });

  buildTimeSeries(STATE.colIdx, idxName);
});

// ============================================================
// buildTimeSeries
// ============================================================
function buildTimeSeries(colIdx, idxName) {
  var ts = colIdx.map(function(img) {
    var val = img.select('INDEX').reduceRegion({
      reducer:    ee.Reducer.mean(),
      geometry:   STATE.aoi,
      scale:      20,
      maxPixels:  1e9,
      bestEffort: true,
      tileScale:  4
    });
    return ee.Feature(null, {
      date:  img.date().format('YYYY-MM-dd'),
      value: val.get('INDEX')
    });
  }).filter(ee.Filter.notNull(['value']));

  STATE.lastTS     = ee.FeatureCollection(ts);
  STATE.lastTSName = idxName;

  var chart = ui.Chart.feature.byFeature({
    features:    STATE.lastTS,
    xProperty:   'date',
    yProperties: ['value']
  }).setChartType('LineChart').setOptions({
    title: 'Serie temporal — ' + idxName + ' (promedio AOI)',
    titleTextStyle: {color: '#333333', fontSize: 13},
    backgroundColor: '#ffffff',
    colors: ['#b71c1c'],
    hAxis: { title: 'Fecha', textStyle: {color:'#555'} },
    vAxis: { title: idxName, textStyle: {color:'#555'},
             viewWindow: {min: -1, max: 1} },
    lineWidth: 2, pointSize: 4, curveType: 'function'
  });

  chartPanel.clear();
  chartPanel.add(ui.Label('📈 SERIE TEMPORAL — ' + idxName, {
    fontWeight: 'bold', fontSize: '12px', color: '#b71c1c', margin: '2px 0px'
  }));
  chartPanel.add(chart);
  chartPanel.style().set('shown', true);
  setStatus('✅ Gráfica lista.', '#2e7d32');
}

// ============================================================
// LIMPIAR
// ============================================================
clearBtn.onClick(function() {
  mapWidget.layers().reset();
  STATE.aoi         = null;
  STATE.aoiLayer    = null;
  STATE.aoiFilter   = null;
  STATE.lastTS      = null;
  STATE.colBase     = null;
  STATE.colIdx      = null;
  STATE.idxName     = '';
  STATE.availDates  = [];
  STATE.metaKey     = '';
  STATE.queryParams = null;
  
  chartPanel.style().set('shown', false);
  chartPanel.clear();
  drawTools.layers().reset();
  rebuildDateSelect(['— carga fechas primero —']);
  
  // Limpiar etiquetas de estado y botones de descarga
  dateInfoLabel.setValue('');
  aoiInfoLabel.setValue('⚠️  Sin AOI definido');
  aoiInfoLabel.style().set('color', '#e65100');
  setExportStatus('');
  if (lastDownloadLabel) { panel.remove(lastDownloadLabel); lastDownloadLabel = null; }
  if (lastCsvLabel) { panel.remove(lastCsvLabel); lastCsvLabel = null; }
  
  setStatus('🗑️ App reiniciada.', '#555555');
});

// ============================================================
// EXPORTAR RÁSTER
// ============================================================

// Variable para rastrear el link actual y poder borrarlo antes de crear uno nuevo
var lastDownloadLabel = null;

exportRasterBtn.onClick(function() {
  if (!STATE.aoi) { setExportStatus('⚠️ Define el AOI primero.', '#e65100'); return; }

  var colBase = ensureBaseCollection();
  if (!colBase) { setExportStatus('⚠️ Carga la serie primero.', '#e65100'); return; }

  var idxName    = STATE.idxName || indexSelect.getValue();
  var saviL      = saviLSlider.getValue();
  var scale      = parseInt(exportScaleBox.getValue(), 10) || 10;
  var crs        = exportCrsBox.getValue().trim() || 'EPSG:4326';
  var exportMode = exportModeSelect.getValue();
  var imgToExport, fileName;

  // Lógica de selección de imagen
  if (exportMode === 'Imagen de la fecha seleccionada') {
    var selDate = dateSelectWidget.getValue();
    if (!selDate || selDate === '— carga fechas primero —') {
      setExportStatus('⚠️ Selecciona una fecha.', '#e65100'); return;
    }
    var d0 = ee.Date(selDate);
    imgToExport = colBase
      .filterDate(d0, d0.advance(1,'day'))
      .map(function(img) { return addIndexBand(img, idxName, saviL); })
      .first().select('INDEX').toFloat().clip(STATE.aoi);
    fileName = idxName + '_' + selDate.replace(/-/g,'');
  } else {
    var startDateStr = formatJsDate(startSlider.getValue()[0]);
    var endDateStr   = formatJsDate(endSlider.getValue()[0]);
    imgToExport = colBase
      .map(function(img) { return addIndexBand(img, idxName, saviL); })
      .select('INDEX').median().toFloat().clip(STATE.aoi);
    fileName = idxName + '_median_' + startDateStr.replace(/-/g,'') + '_' + endDateStr.replace(/-/g,'');
  }

  setExportStatus('⏳ Calculando Bounding Box y generando enlace...', '#1565c0');
  
  // Limpiar el link anterior si existe
  if (lastDownloadLabel) { panel.remove(lastDownloadLabel); }

  // ✅ CORRECCIÓN: Evaluamos el Bounding Box de forma asíncrona
  STATE.aoi.bounds().evaluate(function(boundsGeoJson, geomErr) {
    if (geomErr) {
      setExportStatus('❌ Error al procesar la geometría: ' + geomErr, '#c62828');
      return;
    }

    // Una vez que tenemos el GeoJSON en el cliente, armamos los parámetros
    var downloadParams = {
      name: fileName,
      scale: scale,
      crs: crs,
      region: boundsGeoJson, // Pasamos el objeto evaluado directamente
      format: 'GEO_TIFF'
    };

    // Y ahora sí, pedimos la URL de descarga
    imgToExport.getDownloadURL(downloadParams, function(url, err) {
      if (err) {
        setExportStatus('❌ Error: ' + err, '#c62828');
        return;
      }
      
      setExportStatus('✅ ¡Listo! Haz clic en el botón azul.', '#2e7d32');
      
      // Crear el nuevo link de descarga
      lastDownloadLabel = ui.Label('📥 DESCARGAR: ' + fileName + '.tif', {
        margin: '10px 0px',
        padding: '6px',
        color: '#ffffff',
        backgroundColor: '#1565c0',
        fontWeight: 'bold',
        textAlign: 'center',
        stretch: 'horizontal',
        border: '1px solid #0d47a1'
      }).setUrl(url);
      
      panel.add(lastDownloadLabel);
    });
  });
});

// ============================================================
// EXPORTAR CSV
// ============================================================

// Variable para rastrear el link del CSV y poder reemplazarlo
var lastCsvLabel = null;

exportCsvBtn.onClick(function() {
  if (!STATE.lastTS) {
    setExportStatus('⚠️ Genera la serie temporal primero.', '#e65100'); 
    return;
  }
  
  setExportStatus('⏳ Generando enlace de descarga...', '#1565c0');
  
  // Limpiar el link anterior si existe
  if (lastCsvLabel) { panel.remove(lastCsvLabel); }

  var name = (STATE.lastTSName || 'Indice') + '_timeseries';

  // En FeatureCollections, getDownloadURL acepta formato y nombre
  STATE.lastTS.getDownloadURL({
    format: 'CSV',
    filename: name,
    callback: function(url, err) {
      if (err) {
        setExportStatus('❌ Error al generar CSV: ' + err, '#c62828');
        return;
      }
      
      setExportStatus('✅ CSV generado con éxito.', '#2e7d32');
      
      // Crear el botón de descarga del CSV
      lastCsvLabel = ui.Label('📊 DESCARGAR CSV: ' + name, {
        margin: '10px 0px',
        padding: '6px',
        color: '#ffffff',
        backgroundColor: '#2e7d32', // Color verde para diferenciarlo del ráster
        fontWeight: 'bold',
        textAlign: 'center',
        stretch: 'horizontal',
        border: '1px solid #1b5e20'
      }).setUrl(url);
      
      panel.add(lastCsvLabel);
    }
  });
});

// ============================================================
// INICIALIZACIÓN
// ============================================================
mapWidget.setCenter(-74.5, 4.5, 6);