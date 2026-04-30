# Spectral Indices GEE App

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
