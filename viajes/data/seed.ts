// Sample data loaded once into an empty app, so every screen has something to show. Fully editable.
import { countryInfo } from './countries';
import { addDays, dateRange } from './dates';
import {
  emptyTables, PLACE_TO_ACTIVITY,
  type Activity, type ActivityCategory, type Day, type Destination, type Place, type PlaceCategory, type Tables, type Trip,
} from './types';

interface PlaceSeed {
  key: string;
  name: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  description: string;
  price?: string;
  rating?: number;
  favorite?: boolean;
  status?: Place['status'];
  notes?: string;
}

/** An activity is either linked to a place (by key) or written by hand. */
type ActivitySeed = { time?: string; place: string; notes?: string }
  | { time?: string; name: string; category: ActivityCategory; description?: string; location?: string; price?: string };

interface DestSeed {
  name: string;
  kind: Destination['kind'];
  country: string;
  start: string;
  end: string;
  lat: number;
  lng: number;
  status?: Destination['status'];
  places: PlaceSeed[];
  days: { title: string; notes?: string; activities: ActivitySeed[] }[];
}

export function buildSeed(today: Date): Tables {
  const tables = emptyTables();
  const stamp = today.toISOString();
  const next = today.getFullYear() + 1;
  const last = today.getFullYear() - 1;
  const base = () => ({ id: crypto.randomUUID(), createdAt: stamp, updatedAt: stamp });

  function addTrip(trip: Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>, dests: DestSeed[]): Trip {
    const row: Trip = { ...base(), ...trip };
    tables.trips.push(row);
    dests.forEach((seed, position) => {
      const dest: Destination = {
        ...base(), tripId: row.id, countryCode: seed.country, name: seed.name, kind: seed.kind, startDate: seed.start,
        endDate: seed.end, position, lat: seed.lat, lng: seed.lng, status: seed.status ?? 'planned',
      };
      tables.destinations.push(dest);
      const placeIds = new Map<string, string>();
      for (const p of seed.places) {
        const place: Place = {
          ...base(), tripId: row.id, destinationId: dest.id, name: p.name, category: p.category, description: p.description, address: '',
          lat: p.lat, lng: p.lng, price: p.price ?? '', mapsUrl: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`,
          webUrl: '', instagramUrl: '', rating: p.rating ?? 0, notes: p.notes ?? '', favorite: p.favorite ?? false, status: p.status ?? 'pending',
        };
        placeIds.set(p.key, place.id);
        tables.places.push(place);
      }
      dateRange(seed.start, seed.end).forEach((date, index) => {
        const plan = seed.days[index] ?? { title: '', activities: [] };
        const day: Day = { ...base(), destinationId: dest.id, date, title: plan.title, notes: plan.notes ?? '', position: index };
        tables.days.push(day);
        plan.activities.forEach((a, position) => {
          const common = { ...base(), dayId: day.id, position, time: a.time, notes: '', photoId: undefined };
          let activity: Activity;
          if ('place' in a) {
            const placeId = placeIds.get(a.place)!;
            const place = seed.places.find((p) => p.key === a.place)!;
            activity = {
              ...common, placeId, notes: a.notes ?? '', name: '', category: PLACE_TO_ACTIVITY[place.category],
              description: '', location: '', price: '', url: '',
            };
          } else {
            activity = {
              ...common, name: a.name, category: a.category, description: a.description ?? '', location: a.location ?? '',
              price: a.price ?? '', url: '',
            };
          }
          tables.activities.push(activity);
        });
      });
    });
    return row;
  }

  // ——— Thailand: the trip being planned ———
  const bangkokStart = `${next}-05-10`;
  addTrip({
    title: 'Islas de Tailandia', countryCodes: ['TH'], startDate: bangkokStart, endDate: `${next}-05-18`, status: 'planning',
    budget: 2400, currency: 'EUR', memories: '', rating: 0,
  }, [
    {
      name: 'Bangkok', kind: 'city', country: 'TH', start: bangkokStart, end: addDays(bangkokStart, 1), lat: 13.7563, lng: 100.5018,
      places: [
        { key: 'palace', name: 'Gran Palacio', category: 'actividades', lat: 13.75, lng: 100.4913, description: 'Complejo real y templo del Buda de Esmeralda. Ropa que cubra hombros y rodillas.', price: '500 THB', rating: 5 },
        { key: 'arun', name: 'Wat Arun', category: 'miradores', lat: 13.7437, lng: 100.4889, description: 'Templo del Amanecer, a la orilla del río Chao Phraya. Precioso al atardecer.', price: '200 THB', rating: 5, favorite: true },
        { key: 'jayfai', name: 'Jay Fai', category: 'restaurantes', lat: 13.7529, lng: 100.5048, description: 'Puesto callejero con estrella Michelin. Famosa tortilla de cangrejo.', price: '1.000 THB', notes: 'Llegar antes de abrir: hay cola.' },
        { key: 'chatuchak', name: 'Mercado de Chatuchak', category: 'otros', lat: 13.7999, lng: 100.55, description: 'Mercado de fin de semana con más de 15.000 puestos.' },
      ],
      days: [
        { title: 'Templos y río', activities: [
          { time: '09:00', place: 'palace' },
          { time: '13:00', name: 'Comida en Tha Tien', category: 'restaurante', location: 'Muelle de Tha Tien' },
          { time: '17:30', place: 'arun', notes: 'Cruzar en barca desde Tha Tien (5 THB).' },
          { time: '20:00', place: 'jayfai' },
        ] },
        { title: 'Mercados y salida', activities: [
          { time: '10:00', place: 'chatuchak' },
          { time: '19:30', name: 'Tren nocturno a Chumphon', category: 'transporte', description: 'Litera de segunda clase con aire acondicionado.', price: '900 THB' },
        ] },
      ],
    },
    {
      name: 'Koh Tao', kind: 'island', country: 'TH', start: `${next}-05-12`, end: `${next}-05-15`, lat: 10.0956, lng: 99.8403,
      places: [
        { key: 'sairee', name: 'Sairee Beach', category: 'playas', lat: 10.0997, lng: 99.8266, description: 'La playa más larga de la isla, con atardeceres increíbles y ambiente animado.', rating: 4, favorite: true },
        { key: 'freedom', name: 'Freedom Beach', category: 'playas', lat: 10.0716, lng: 99.8279, description: 'Cala pequeña de arena blanca y aguas turquesas. Ideal para snorkel.', price: '100 THB', rating: 5 },
        { key: 'johnsuwan', name: 'Mirador John-Suwan', category: 'miradores', lat: 10.0711, lng: 99.8264, description: 'Subida corta pero empinada con vistas a las dos bahías de Chalok.', price: '50 THB', rating: 5, favorite: true },
        { key: 'nangyuan', name: 'Koh Nang Yuan', category: 'excursiones', lat: 10.1173, lng: 99.8135, description: 'Tres islotes unidos por bancos de arena. Mirador y snorkel espectacular.', price: '400 THB', rating: 5 },
        { key: 'tanote', name: 'Tanote Bay', category: 'naturaleza', lat: 10.0941, lng: 99.8495, description: 'Bahía tranquila rodeada de rocas, con peces y corales cerca de la orilla.', rating: 4 },
        { key: 'shark', name: 'Shark Bay', category: 'actividades', lat: 10.0743, lng: 99.8395, description: 'Snorkel con tiburones punta negra (inofensivos) y tortugas por la mañana.' },
        { key: 'barracuda', name: 'Barracuda Restaurant', category: 'restaurantes', lat: 10.0965, lng: 99.8272, description: 'Cocina fusión tailandesa con pescado del día.', price: '600 THB', rating: 4 },
        { key: 'coconut', name: 'Coconut Monkey', category: 'cafeterias', lat: 10.087, lng: 99.8269, description: 'Desayunos y smoothie bowls frente al muelle de Mae Haad.', price: '200 THB' },
        { key: 'bungalow', name: 'Bungalows en Sairee', category: 'alojamiento', lat: 10.1012, lng: 99.8259, description: 'Bungalow de madera a dos minutos de la playa.', price: '45 €/noche', status: 'none' },
      ],
      days: [
        { title: 'Llegada y atardecer', notes: 'Ferry Lomprayah desde Chumphon a las 7:00.', activities: [
          { time: '10:30', name: 'Ferry a Koh Tao', category: 'transporte', price: '600 THB', location: 'Muelle de Mae Haad' },
          { time: '12:00', place: 'bungalow' },
          { time: '17:30', place: 'sairee' },
          { time: '20:00', place: 'barracuda' },
        ] },
        { title: 'Snorkel en el sur', activities: [
          { time: '08:30', place: 'coconut' },
          { time: '10:00', place: 'freedom' },
          { time: '16:30', place: 'johnsuwan' },
        ] },
        { title: 'Koh Nang Yuan', activities: [
          { time: '09:00', place: 'nangyuan' },
          { time: '14:00', name: 'Bautismo de buceo', category: 'actividad', price: '2.500 THB', description: 'Inmersión de prueba con instructor.' },
        ] },
        { title: 'Costa este', activities: [
          { time: '08:00', place: 'shark' },
          { time: '12:00', place: 'tanote' },
        ] },
      ],
    },
    {
      name: 'Koh Samui', kind: 'island', country: 'TH', start: `${next}-05-16`, end: `${next}-05-18`, lat: 9.512, lng: 100.0136,
      places: [
        { key: 'chaweng', name: 'Chaweng Beach', category: 'playas', lat: 9.5317, lng: 100.0624, description: 'Playa principal: arena fina, chiringuitos y vida nocturna.' },
        { key: 'buddha', name: 'Big Buddha', category: 'miradores', lat: 9.57, lng: 100.0606, description: 'Buda dorado de 12 metros sobre un islote unido por una calzada.', rating: 4 },
        { key: 'fisherman', name: "Fisherman's Village", category: 'restaurantes', lat: 9.5585, lng: 100.0262, description: 'Calle de casas de madera en Bophut con mercado nocturno los viernes.', favorite: true },
        { key: 'angthong', name: 'Parque Marino Ang Thong', category: 'excursiones', lat: 9.6333, lng: 99.6667, description: '42 islas de piedra caliza. Kayak y mirador de la laguna esmeralda.', price: '2.000 THB', rating: 5 },
        { key: 'namuang', name: 'Cascada Na Muang', category: 'naturaleza', lat: 9.4697, lng: 99.9927, description: 'Dos cascadas en la selva; la segunda requiere caminata de 30 minutos.' },
      ],
      days: [
        { title: 'Playa y Big Buddha', activities: [
          { time: '11:00', name: 'Ferry a Koh Samui', category: 'transporte', price: '700 THB' },
          { time: '15:00', place: 'chaweng' },
          { time: '18:00', place: 'buddha' },
        ] },
        { title: 'Ang Thong', activities: [{ time: '07:30', place: 'angthong' }] },
        { title: 'Último día', activities: [
          { time: '10:00', place: 'namuang' },
          { time: '19:00', place: 'fisherman' },
        ] },
      ],
    },
  ]);

  // ——— Portugal: a finished trip for the diary ———
  const lisbonStart = `${last}-10-03`;
  const portugal = addTrip({
    title: 'Lisboa y Oporto', countryCodes: ['PT'], startDate: lisbonStart, endDate: `${last}-10-08`, status: 'done',
    budget: 900, currency: 'EUR', rating: 5,
    memories: 'Tranvías, miradores y pastéis de nata recién hechos. El atardecer en el Duero desde la Serra do Pilar fue lo mejor del viaje.',
  }, [
    {
      name: 'Lisboa', kind: 'city', country: 'PT', start: lisbonStart, end: `${last}-10-05`, lat: 38.7223, lng: -9.1393, status: 'visited',
      places: [
        { key: 'graca', name: 'Miradouro da Senhora do Monte', category: 'miradores', lat: 38.7193, lng: -9.1327, description: 'El mirador más alto de Lisboa.', rating: 5, status: 'visited', favorite: true },
        { key: 'belem', name: 'Pastéis de Belém', category: 'cafeterias', lat: 38.6975, lng: -9.2032, description: 'Los pastéis de nata originales desde 1837.', price: '1,40 €', rating: 5, status: 'visited' },
        { key: 'hotel', name: 'Hotel en Alfama', category: 'alojamiento', lat: 38.7118, lng: -9.1303, description: 'Habitación con vistas al Tajo.', price: '95 €/noche', status: 'visited' },
      ],
      days: [
        { title: 'Alfama', activities: [{ time: '18:00', place: 'graca' }] },
        { title: 'Belém', activities: [{ time: '10:00', place: 'belem' }, { time: '12:00', name: 'Torre de Belém', category: 'actividad', price: '8 €' }] },
        { title: 'Sintra', activities: [{ time: '09:00', name: 'Excursión a Sintra', category: 'excursion', price: '25 €' }] },
      ],
    },
    {
      name: 'Oporto', kind: 'city', country: 'PT', start: `${last}-10-06`, end: `${last}-10-08`, lat: 41.1579, lng: -8.6291, status: 'visited',
      places: [
        { key: 'pilar', name: 'Serra do Pilar', category: 'miradores', lat: 41.1386, lng: -8.6094, description: 'Atardecer sobre la Ribeira y el puente Dom Luís I.', rating: 5, status: 'visited', favorite: true },
        { key: 'lello', name: 'Livraria Lello', category: 'otros', lat: 41.1469, lng: -8.6149, description: 'Librería neogótica con escalera roja.', price: '10 €', rating: 4, status: 'visited' },
      ],
      days: [
        { title: 'Ribeira', activities: [{ time: '19:00', place: 'pilar' }] },
        { title: 'Centro', activities: [{ time: '10:00', place: 'lello' }, { time: '16:00', name: 'Bodegas de Gaia', category: 'actividad', price: '15 €' }] },
        { title: 'Vuelta', activities: [{ time: '12:00', name: 'Vuelo de regreso', category: 'transporte' }] },
      ],
    },
  ]);

  const expenses: [string, number, string][] = [
    ['Vuelos', 180, 'Transporte'], ['Hoteles', 470, 'Alojamiento'], ['Comidas', 210, 'Comida'], ['Entradas y excursiones', 75, 'Actividades'],
  ];
  expenses.forEach(([concept, amount, category]) => tables.expenses.push({ ...base(), tripId: portugal.id, concept, amount, category, date: lisbonStart }));

  // ——— Countries and wishlist ———
  for (const [code, status] of [['TH', 'wished'], ['PT', 'visited']] as const) {
    const info = countryInfo(code);
    tables.countries.push({ ...base(), id: code, name: info.name, flag: info.flag, status });
  }
  tables.wishItems.push(
    { ...base(), kind: 'pais', name: 'Japón', countryCode: 'JP', links: [], notes: 'En primavera, para ver los cerezos en flor.', photoIds: [] },
    { ...base(), kind: 'experiencia', name: 'Ver auroras boreales', countryCode: 'IS', links: [], notes: 'Entre septiembre y marzo, lejos de Reikiavik.', photoIds: [] },
    { ...base(), kind: 'lugar', name: 'Santorini', countryCode: 'GR', links: [], notes: 'Atardecer en Oia.', photoIds: [] },
  );

  return tables;
}
