// Data model. Mirrors the future server schema one table per entity, so swapping storage changes only repo/db.
import type { IconName } from '../../shared/icons';

export interface Base {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type CountryStatus = 'visited' | 'wished' | 'none';
export type TripStatus = 'done' | 'planning' | 'pending';
export type DestinationKind = 'city' | 'island' | 'region';
export type DestinationStatus = 'planned' | 'visited';
export type PlaceCategory = 'playas' | 'restaurantes' | 'cafeterias' | 'actividades' | 'excursiones' | 'miradores' | 'naturaleza' | 'alojamiento' | 'otros';
export type PlaceStatus = 'pending' | 'visited' | 'none';
export type ActivityCategory = 'playa' | 'restaurante' | 'excursion' | 'actividad' | 'transporte' | 'alojamiento' | 'otro';
export type WishKind = 'pais' | 'ciudad' | 'isla' | 'lugar' | 'experiencia' | 'actividad';
export type EntityType = 'country' | 'trip' | 'destination' | 'place' | 'day' | 'activity' | 'wishItem';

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

export interface Place extends Base {
  destinationId: string;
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
}

export type TableName = keyof Tables;
export type Row<K extends TableName> = Tables[K][number];
export type NewRow<K extends TableName> = Omit<Row<K>, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };

export const TABLE_NAMES: TableName[] = ['countries', 'trips', 'destinations', 'places', 'days', 'activities', 'expenses', 'wishItems', 'photos'];

export function emptyTables(): Tables {
  return { countries: [], trips: [], destinations: [], places: [], days: [], activities: [], expenses: [], wishItems: [], photos: [] };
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
};

interface CategoryInfo {
  label: string;
  icon: IconName;
  emoji: string;
  color: string;
}

export const PLACE_CATEGORIES: Record<PlaceCategory, CategoryInfo> = {
  playas: { label: 'Playas', icon: 'pin', emoji: '🏖️', color: '#4f93a8' },
  restaurantes: { label: 'Restaurantes', icon: 'pin', emoji: '🍽️', color: '#c0714f' },
  cafeterias: { label: 'Cafeterías', icon: 'pin', emoji: '☕', color: '#9a7550' },
  actividades: { label: 'Actividades', icon: 'pin', emoji: '🤿', color: '#6c78b4' },
  excursiones: { label: 'Excursiones', icon: 'pin', emoji: '🥾', color: '#8a7a3a' },
  miradores: { label: 'Miradores', icon: 'pin', emoji: '🌅', color: '#c8894a' },
  naturaleza: { label: 'Naturaleza', icon: 'pin', emoji: '🌿', color: '#5f7f6a' },
  alojamiento: { label: 'Alojamiento', icon: 'bed', emoji: '🛏️', color: '#8e6a8f' },
  otros: { label: 'Otros', icon: 'pin', emoji: '📍', color: '#7b746a' },
};

export const ACTIVITY_CATEGORIES: Record<ActivityCategory, CategoryInfo> = {
  playa: { label: 'Playa', icon: 'pin', emoji: '🏖️', color: '#4f93a8' },
  restaurante: { label: 'Restaurante', icon: 'pin', emoji: '🍽️', color: '#c0714f' },
  excursion: { label: 'Excursión', icon: 'pin', emoji: '🥾', color: '#8a7a3a' },
  actividad: { label: 'Actividad', icon: 'pin', emoji: '🤿', color: '#6c78b4' },
  transporte: { label: 'Transporte', icon: 'route', emoji: '⛴️', color: '#6b8fa8' },
  alojamiento: { label: 'Alojamiento', icon: 'bed', emoji: '🛏️', color: '#8e6a8f' },
  otro: { label: 'Otro', icon: 'pin', emoji: '📍', color: '#7b746a' },
};

/** Place category → the activity category it becomes in the itinerary. */
export const PLACE_TO_ACTIVITY: Record<PlaceCategory, ActivityCategory> = {
  playas: 'playa', restaurantes: 'restaurante', cafeterias: 'restaurante', actividades: 'actividad',
  excursiones: 'excursion', miradores: 'excursion', naturaleza: 'excursion', alojamiento: 'alojamiento', otros: 'otro',
};

export const TRIP_STATUS: Record<TripStatus, string> = { done: 'Realizado', planning: 'En planificación', pending: 'Pendiente' };
export const DESTINATION_KINDS: Record<DestinationKind, string> = { city: 'Ciudad', island: 'Isla', region: 'Región' };
export const WISH_KINDS: Record<WishKind, { label: string; emoji: string }> = {
  pais: { label: 'País', emoji: '🌍' },
  ciudad: { label: 'Ciudad', emoji: '🏙️' },
  isla: { label: 'Isla', emoji: '🏝️' },
  lugar: { label: 'Lugar', emoji: '📍' },
  experiencia: { label: 'Experiencia', emoji: '✨' },
  actividad: { label: 'Actividad', emoji: '🎯' },
};
