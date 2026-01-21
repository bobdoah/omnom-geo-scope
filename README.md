# Omnium Geometry Visualizer

An interactive visualizer for comparing Omnium Cargo and Mini-Max bike geometries. Check sizes, ground clearance, and standover heights with different component configurations.

## Features

- **Model Comparison**: View Cargo and Mini-Max bikes side-by-side
- **Size Selection**: Choose from XS, S, M, L, XL for each model
- **Component Configuration**:
  - Rear tyre size (25-75mm)
  - Front tyre size (25-75mm)
  - Crank length (150-185mm)
  - Rider inseam for standover check
- **Clearance Calculations**:
  - Bottom bracket height
  - Pedal/ground clearance
  - Maximum lean angle before pedal strike
  - Standover clearance for your inseam
- **Visual Alignment**: Align bikes at BB or front wheel for comparison

## Usage

Open `index.html` in a web browser. No build step required.

```bash
# Simply open in browser
open index.html

# Or use a local server
python3 -m http.server 8000
# Then visit http://localhost:8000
```

## Geometry Data Sources

- [Omnium Cargo Official Geometry Charts](https://omniumcargo.com/cargo-wifi-geometry/)
- [Geometry Geeks - Omnium Cargo WiFi 2020](https://geometrygeeks.bike/bike/omnium-cargo-wifi-2020/)
- [Geometry Geeks - Omnium Mini-Max WiFi 2020](https://geometrygeeks.bike/bike/omnium-mini-max-wifi-2020/)

**Note**: Some measurements are calculated or estimated based on available data and standard bicycle geometry principles. Always verify with official Omnium specifications before making purchasing decisions.

## Models Included

### Cargo WiFi V3
Full-size cargo bike with longer wheelbase for maximum cargo capacity.
- 700c (622mm ISO) rear wheel
- 20" (406mm ISO) front wheel
- Stock 55mm tyres

### Mini-Max WiFi V3
Compact cargo bike with shorter wheelbase for better maneuverability.
- 700c (622mm ISO) rear wheel
- 20" (406mm ISO) front wheel
- Stock 55mm tyres

## File Structure

```
omnom-geo-scope/
├── index.html          # Main HTML page
├── styles.css          # Styling
├── geometry-data.js    # Bike geometry specifications
├── bike-renderer.js    # SVG rendering engine
├── app.js             # Application logic
└── README.md          # This file
```

## License

MIT
