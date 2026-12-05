// Shared Leaflet setup: light CARTO tiles that match the sand palette.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

export { L };

export function baseMap(el: HTMLElement, options: L.MapOptions = {}): L.Map {
  const map = L.map(el, { zoomControl: false, attributionControl: true, ...options });
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
    subdomains: 'abcd',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
  }).addTo(map);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  return map;
}

/** Leaflet measures its container on creation; sheets animate in, so re-measure once they settle. */
export function settle(map: L.Map): void {
  requestAnimationFrame(() => map.invalidateSize());
  window.setTimeout(() => map.invalidateSize(), 350);
}

export function pinIcon(color: string, emoji: string, size = 34): L.DivIcon {
  return L.divIcon({
    className: 'map-pin',
    html: `<span style="--pin:${color};width:${size}px;height:${size}px">${emoji}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}
