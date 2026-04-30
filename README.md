# 🛰️ Spectral Indices GEE App

A Google Earth Engine Web App for visualizing, analyzing, charting, and exporting spectral indices from Sentinel-2 Surface Reflectance imagery.

The app allows users to define an Area of Interest, select a spectral index, filter Sentinel-2 imagery by date and cloud cover, visualize index maps, generate temporal charts, and export raster or CSV outputs.

---

## 🌍 Overview

This app is designed for remote sensing analysis using **Sentinel-2 SR Harmonized** imagery in Google Earth Engine.

It supports multiple spectral indices commonly used for vegetation, water, moisture, burn severity, and built-up area analysis.

---

## ✨ Features

- Define an Area of Interest using:
  - Drawing tools
  - GeoJSON input
  - Google Earth Engine user asset

- Use Sentinel-2 Surface Reflectance imagery:
  - `COPERNICUS/S2_SR_HARMONIZED`

- Apply cloud masking using the Sentinel-2 Scene Classification Layer.

- Calculate and visualize spectral indices:
  - NDVI
  - GNDVI
  - NDWI
  - MNDWI
  - NDMI
  - NBR
  - SAVI
  - EVI
  - NDBI

- Select date ranges and maximum cloud percentage.

- Display:
  - RGB background image
  - Spectral index layer
  - Time-series chart for the selected index

- Export:
  - GeoTIFF raster for a selected date
  - Median composite for the full period
  - CSV time series

---

## 📊 Supported Indices

| Index | Description | Main Use |
|---|---|---|
| NDVI | Normalized Difference Vegetation Index | Vegetation health |
| GNDVI | Green Normalized Difference Vegetation Index | Chlorophyll and vegetation vigor |
| NDWI | Normalized Difference Water Index | Water bodies |
| MNDWI | Modified Normalized Difference Water Index | Surface water detection |
| NDMI | Normalized Difference Moisture Index | Vegetation/water stress |
| NBR | Normalized Burn Ratio | Burn severity and fire impact |
| SAVI | Soil Adjusted Vegetation Index | Vegetation in sparse-cover areas |
| EVI | Enhanced Vegetation Index | Dense vegetation monitoring |
| NDBI | Normalized Difference Built-up Index | Urban and built-up areas |

---

## 🧪 Index Formulas

### NDVI

```text
NDVI = (NIR - RED) / (NIR + RED)
```

Sentinel-2 bands:

```text
NDVI = (B8 - B4) / (B8 + B4)
```

### GNDVI

```text
GNDVI = (NIR - GREEN) / (NIR + GREEN)
```

Sentinel-2 bands:

```text
GNDVI = (B8 - B3) / (B8 + B3)
```

### NDWI

```text
NDWI = (GREEN - NIR) / (GREEN + NIR)
```

Sentinel-2 bands:

```text
NDWI = (B3 - B8) / (B3 + B8)
```

### MNDWI

```text
MNDWI = (GREEN - SWIR1) / (GREEN + SWIR1)
```

Sentinel-2 bands:

```text
MNDWI = (B3 - B11) / (B3 + B11)
```

### NDMI

```text
NDMI = (NIR - SWIR1) / (NIR + SWIR1)
```

Sentinel-2 bands:

```text
NDMI = (B8 - B11) / (B8 + B11)
```

### NBR

```text
NBR = (NIR - SWIR2) / (NIR + SWIR2)
```

Sentinel-2 bands:

```text
NBR = (B8 - B12) / (B8 + B12)
```

### SAVI

```text
SAVI = ((NIR - RED) / (NIR + RED + L)) * (1 + L)
```

Default value:

```text
L = 0.5
```

### EVI

```text
EVI = 2.5 * (NIR - RED) / (NIR + 6 * RED - 7.5 * BLUE + 1)
```

Sentinel-2 bands:

```text
EVI = 2.5 * (B8 - B4) / (B8 + 6 * B4 - 7.5 * B2 + 1)
```

### NDBI

```text
NDBI = (SWIR1 - NIR) / (SWIR1 + NIR)
```

Sentinel-2 bands:

```text
NDBI = (B11 - B8) / (B11 + B8)
```

---

## 🛰️ Data Source

The app uses the Sentinel-2 Surface Reflectance Harmonized collection:

```javascript
COPERNICUS/S2_SR_HARMONIZED
```

Selected Sentinel-2 bands:

| Band | Description |
|---|---|
| B2 | Blue |
| B3 | Green |
| B4 | Red |
| B8 | Near Infrared |
| B8A | Narrow Near Infrared |
| B11 | SWIR 1 |
| B12 | SWIR 2 |
| SCL | Scene Classification Layer |

Reflectance values are scaled by:

```javascript
0.0001
```

---

## ☁️ Cloud Masking

The app masks Sentinel-2 pixels using the `SCL` band.

The following SCL classes are excluded:

| SCL Value | Description |
|---|---|
| 1 | Saturated or defective |
| 3 | Cloud shadow |
| 8 | Medium probability cloud |
| 9 | High probability cloud |
| 10 | Thin cirrus |

---

## 🚀 How to Use

### 1. Open Google Earth Engine

Go to the Google Earth Engine Code Editor:

```text
https://code.earthengine.google.com/
```

### 2. Create a New Script

Create a new script and paste the contents of:

```text
App_GEE.js
```

### 3. Run the App

Click **Run** in the Earth Engine Code Editor.

### 4. Define an AOI

Choose one of the following options:

- Draw a polygon or rectangle on the map
- Paste a GeoJSON geometry
- Load a Google Earth Engine asset

### 5. Select an Index

Choose a spectral index from the dropdown menu.

For SAVI, adjust the `L` factor using the slider.

### 6. Select Date Range and Cloud Filter

Set:

- Start date
- End date
- Maximum cloud percentage

Then click:

```text
CARGAR FECHAS DISPONIBLES
```

### 7. Visualize an Image

Select one of the available dates and click:

```text
VER ÍNDICE EN MAPA
```

### 8. Generate a Time Series

Click:

```text
VER SERIE TEMPORAL
```

The app calculates the mean index value over the AOI for each available image.

### 9. Export Results

You can export:

- A GeoTIFF raster for the selected date
- A median composite for the full period
- A CSV time series

---

## 📤 Export Options

### Raster Export

The raster export generates a downloadable GeoTIFF link.

Available modes:

- Selected date image
- Median composite for the full period

Configurable parameters:

- Scale in meters
- Coordinate Reference System

Default values:

```text
Scale: 10 m
CRS: EPSG:4326
```

### CSV Export

The CSV export generates a time-series table with:

```text
date,value
```

Where `value` is the mean spectral index value inside the AOI.

---

## 🧭 App Interface

The app interface is organized into the following sections:

1. **AOI — Área de Interés**
2. **Índice Espectral**
3. **Período de Análisis**
4. **Fecha a Visualizar en el Mapa**
5. **Rango de Visualización**
6. **Configurar Descarga**

---

## 📁 Repository Structure

```text
.
├── App_GEE.js
└── README.md
└── LICENSE
└── Guia_AppGEE_Indices_GitVersion.pdf
```

---

## ⚙️ Requirements

To use this app, you need:

- A Google Earth Engine account
- Access to the Google Earth Engine Code Editor
- Basic familiarity with Sentinel-2 imagery and spectral indices

---

## 📝 Notes

- Large AOIs may slow down processing or exports.
- The app simplifies AOI geometry for filtering.
- Time-series calculations use the mean value over the AOI.
- Raster exports use the AOI bounding box as the download region.
- For best performance, use smaller AOIs and reasonable date ranges.
- The current app interface is written in Spanish.

---

## 🌐 Interface Language

The app interface is currently written in Spanish.

Main UI labels include:

- `ÍNDICES ESPECTRALES`
- `ÁREA DE INTERÉS`
- `PERÍODO DE ANÁLISIS`
- `VER ÍNDICE EN MAPA`
- `VER SERIE TEMPORAL`
- `GENERAR LINK DE RÁSTER`
- `GENERAR LINK DE SERIE`

---

## 🧩 Main App Sections

The app code includes the following main components:

- Global state management through the `STATE` object
- Spectral color palettes through the `PALETTES` object
- Sentinel-2 cloud masking
- Sentinel-2 collection filtering
- Spectral index calculation
- AOI drawing and loading tools
- Date selection and image filtering
- Map visualization
- Time-series chart generation
- Raster export
- CSV export

---

## 🧮 Processing Workflow

The general workflow is:

1. The user defines an AOI.
2. The app filters Sentinel-2 SR Harmonized imagery by AOI, date range, and cloud percentage.
3. Cloudy and invalid pixels are masked using the SCL band.
4. The selected spectral index is calculated.
5. Available dates are listed in the interface.
6. The user selects a date to visualize the index on the map.
7. The user can generate a time-series chart using mean index values over the AOI.
8. The user can export raster or CSV results.

---

## 📌 Default Map View

The app initializes the map over Colombia:

```javascript
mapWidget.setCenter(-74.5, 4.5, 6);
```

---

## 👨‍💻 Author

Developed for spectral index analysis in Google Earth Engine.

---

## 📄 License

Add your preferred license here.

Recommended options:

- MIT License
- Apache License 2.0
- Creative Commons Attribution 4.0

Example:

```text
MIT License
```

---

## 🙌 Acknowledgments

This app uses satellite imagery and cloud computing resources from:

- Google Earth Engine
- Copernicus Sentinel-2 Surface Reflectance Harmonized Collection
