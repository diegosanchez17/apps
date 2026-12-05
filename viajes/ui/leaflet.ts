// Shared Leaflet setup for the destination map and the location picker.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { icon, type IconName } from '../../shared/icons';

export { L };

export function baseMap(el: HTMLElement, options: L.MapOptions = {}): L.Map {
  const map = L.map(el, { zoomControl: false, attributionControl: true, ...options });
  // OpenStreetMap's own tiles: free, no key. Softened with CSS (.map-tiles) to sit on the sand palette.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    className: 'map-tiles',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  return map;
}

/** Leaflet measures its container on creation; sheets animate in, so re-measure once they settle. */
export function settle(map: L.Map): void {
  requestAnimationFrame(() => map.invalidateSize());
  window.setTimeout(() => map.invalidateSize(), 350);
}

export function pinIcon(color: string, name: IconName, size = 34): L.DivIcon {
  return L.divIcon({
    className: 'map-pin',
    html: `<span style="--pin:${color};width:${size}px;height:${size}px">${icon(name)}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}
