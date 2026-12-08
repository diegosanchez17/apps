// Data model. Mirrors the future server schema one table per entity, so swapping storage changes only repo/db.
import type { IconName } from '../../shared/icons';

export interface Base {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type CountryStatus = 'visited' | 'wished' | 'none';
export type TripStatus = 'done' | 'planning';
export type DestinationKind = 'city' | 'island' | 'region';
export type DestinationStatus = 'planned' | 'visited';
export type PlaceCategory = 'playas' | 'restaurantes' | 'cafeterias' | 'actividades' | 'excursiones' | 'miradores' | 'naturaleza' | 'pueblos' | 'alojamiento' | 'otros';
export type PlaceStatus = 'pending' | 'visited' | 'none';
export type ActivityCategory = 'playa' | 'restaurante' | 'excursion' | 'actividad' | 'transporte' | 'alojamiento' | 'otro';
export type WishKind = 'pais' | 'ciudad' | 'isla' | 'lugar' | 'experiencia' | 'actividad';
export type EntityType = 'country' | 'trip' | 'destination' | 'place' | 'day' | 'activity' | 'wishItem';
export type DocumentCategory = 'transporte' | 'alojamiento' | 'seguros' | 'identidad' | 'reservas' | 'otros';

/** id is the ISO 3166-1 alpha-2 code. */
export interface Country extends Base {
  name: string;
  flag: string;
  coverPhotoId?: string;
  status: CountryStatus;
}

export interface Trip extends Base {
  title: string;
  countryCodes: string[];
  startDate?: string;
  endDate?: string;
  status: TripStatus;
  budget?: number;
  currency: string;
  memories: string;
  rating: number;
  coverPhotoId?: string;
}

export interface Destination extends Base {
  tripId: string;
  countryCode: string;
  name: string;
  kind: DestinationKind;
  startDate?: string;
  endDate?: string;
  position: number;
  lat?: number;
  lng?: number;
  coverPhotoId?: string;
  status: DestinationStatus;
}

/** A checklist place: it belongs to the trip; the destination comes from the days it is added to. */
export interface Place extends Base {
  tripId: string;
  /** Destination it was first saved under (older data and samples); the map also shows it there. */
  destinationId?: string;
  name: string;
  category: PlaceCategory;
  description: string;
  address: string;
  lat?: number;
  lng?: number;
  price: string;
  mapsUrl: string;
  webUrl: string;
  instagramUrl: string;
  rating: number;
  notes: string;
  favorite: boolean;
  status: PlaceStatus;
  photoId?: string;
}

export interface Day extends Base {
  destinationId: string;
  date?: string;
  title: string;
  notes: string;
  position: number;
}

export interface Activity extends Base {
  dayId: string;
  position: number;
  time?: string;
  /** When set, name, description, location, url, price and photo come from the place. */
  placeId?: string;
  name: string;
  category: ActivityCategory;
  description: string;
  location: string;
  lat?: number;
  lng?: number;
  notes: string;
  price: string;
  url: string;
  photoId?: string;
}

export interface Expense extends Base {
  tripId: string;
  concept: string;
  amount: number;
  category: string;
  date?: string;
}

export interface WishItem extends Base {
  kind: WishKind;
  name: string;
  countryCode?: string;
  links: string[];
  notes: string;
  photoIds: string[];
  /** The card's picture, apart from the photos in its gallery. */
  coverPhotoId?: string;
}

export interface Photo extends Base {
  blob: Blob;
  width: number;
  height: number;
  caption: string;
  entityType: EntityType;
  entityId: string;
  position: number;
}

/** A file kept for a trip (boarding pass, booking, insurance policy...). Stored on the device only. */
export interface TripDocument extends Base {
  tripId: string;
  category: DocumentCategory;
  name: string;
  blob: Blob;
  size: number;
}

export interface Tables {
  countries: Country[];
  trips: Trip[];
  destinations: Destination[];
  places: Place[];
  days: Day[];
  activities: Activity[];
  expenses: Expense[];
  wishItems: WishItem[];
  photos: Photo[];
  documents: TripDocument[];
}

export type TableName = keyof Tables;
export type Row<K extends TableName> = Tables[K][number];
export type NewRow<K extends TableName> = Omit<Row<K>, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };

export const TABLE_NAMES: TableName[] = ['countries', 'trips', 'destinations', 'places', 'days', 'activities', 'expenses', 'wishItems', 'photos', 'documents'];

export function emptyTables(): Tables {
  return { countries: [], trips: [], destinations: [], places: [], days: [], activities: [], expenses: [], wishItems: [], photos: [], documents: [] };
}

export const TABLE_LABELS: Record<TableName, [string, string]> = {
  countries: ['país', 'países'],
  trips: ['viaje', 'viajes'],
  destinations: ['destino', 'destinos'],
  places: ['lugar', 'lugares'],
  days: ['día', 'días'],
  activities: ['actividad', 'actividades'],
  expenses: ['gasto', 'gastos'],
  wishItems: ['deseo', 'deseos'],
  photos: ['foto', 'fotos'],
  documents: ['documento', 'documentos'],
};

interface CategoryInfo {
  label: string;
  icon: IconName;
  color: string;
}

export const PLACE_CATEGORIES: Record<PlaceCategory, CategoryInfo> = {
  playas: { label: 'Playas', icon: 'umbrella', color: '#0fa3c4' },
  restaurantes: { label: 'Restaurantes', icon: 'utensils', color: '#f2583e' },
  cafeterias: { label: 'Cafeterías', icon: 'coffee', color: '#b0743c' },
  actividades: { label: 'Actividades', icon: 'waves', color: '#5b6cff' },
  excursiones: { label: 'Excursiones', icon: 'mountain', color: '#5f9e2f' },
  miradores: { label: 'Miradores', icon: 'sunrise', color: '#ff9a1f' },
  naturaleza: { label: 'Naturaleza', icon: 'leaf', color: '#16a36b' },
  pueblos: { label: 'Pueblos y ciudades', icon: 'building', color: '#c2567f' },
  alojamiento: { label: 'Alojamiento', icon: 'bed', color: '#a855f7' },
  otros: { label: 'Otros', icon: 'pin', color: '#776d60' },
};

export const ACTIVITY_CATEGORIES: Record<ActivityCategory, CategoryInfo> = {
  playa: { label: 'Playa', icon: 'umbrella', color: '#0fa3c4' },
  restaurante: { label: 'Restaurante', icon: 'utensils', color: '#f2583e' },
  excursion: { label: 'Excursión', icon: 'mountain', color: '#5f9e2f' },
  actividad: { label: 'Actividad', icon: 'waves', color: '#5b6cff' },
  transporte: { label: 'Transporte', icon: 'boat', color: '#2f86d6' },
  alojamiento: { label: 'Alojamiento', icon: 'bed', color: '#a855f7' },
  otro: { label: 'Otro', icon: 'pin', color: '#776d60' },
};

/** Place category → the activity category it becomes in the itinerary. */
export const PLACE_TO_ACTIVITY: Record<PlaceCategory, ActivityCategory> = {
  playas: 'playa', restaurantes: 'restaurante', cafeterias: 'restaurante', actividades: 'actividad',
  excursiones: 'excursion', miradores: 'excursion', naturaleza: 'excursion', pueblos: 'excursion', alojamiento: 'alojamiento', otros: 'otro',
};

export const DOCUMENT_CATEGORIES: Record<DocumentCategory, CategoryInfo> = {
  transporte: { label: 'Billetes de transporte', icon: 'plane', color: '#2f86d6' },
  alojamiento: { label: 'Alojamiento', icon: 'bed', color: '#a855f7' },
  seguros: { label: 'Seguros', icon: 'shield', color: '#16a36b' },
  identidad: { label: 'Pasaporte y visados', icon: 'idcard', color: '#f2583e' },
  reservas: { label: 'Entradas y reservas', icon: 'ticket', color: '#e8a317' },
  otros: { label: 'Otros', icon: 'file', color: '#776d60' },
};

export const TRIP_STATUS: Record<TripStatus, string> = { done: 'Realizado', planning: 'Próximo' };
export const DESTINATION_KINDS: Record<DestinationKind, string> = { city: 'Ciudad', island: 'Isla', region: 'Región' };
export const WISH_KINDS: Record<WishKind, { label: string; icon: IconName }> = {
  pais: { label: 'País', icon: 'globe' },
  ciudad: { label: 'Ciudad', icon: 'building' },
  isla: { label: 'Isla', icon: 'palm' },
  lugar: { label: 'Lugar', icon: 'pin' },
  experiencia: { label: 'Experiencia', icon: 'sparkle' },
  actividad: { label: 'Actividad', icon: 'target' },
};
