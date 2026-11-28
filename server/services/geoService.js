/**
 * @module GeoService
 * @author Developer 2 (Backend & Database Engineer)
 * @description Geospatial coordinate registry and thermodynamic scoring helpers for MongoDB $geoNear queries.
 */

export const SOURCE_SITES = [
  {
    id: 'ASH-01',
    code: 'ASH-01',
    name: 'Equinix DC-04 · Ashburn',
    facilityName: 'ASH-01 · Ashburn Compute',
    location: 'Ashburn, VA',
    region: 'Northern Virginia',
    ratedThermalMW: 4.8,
    activeSupplyTempC: 64,
    defaultFlowLps: 28.6,
    coolingMedium: 'Direct-to-chip liquid',
    status: 'Nominal',
    lat: 39.0185,
    lng: -77.4565,
  },
  {
    id: 'IAD-12',
    code: 'IAD-12',
    name: 'Digital Realty IAD-12 · Sterling',
    facilityName: 'IAD-12 · Sterling High-Density',
    location: 'Sterling, VA',
    region: 'Northern Virginia',
    ratedThermalMW: 6.2,
    activeSupplyTempC: 60,
    defaultFlowLps: 34.0,
    coolingMedium: 'Rear-door heat exchanger',
    status: 'Nominal',
    lat: 39.0062,
    lng: -77.4286,
  },
  {
    id: 'MAN-03',
    code: 'MAN-03',
    name: 'CyrusOne · Manassas',
    facilityName: 'MAN-03 · Manassas Campus',
    location: 'Manassas, VA',
    region: 'Northern Virginia',
    ratedThermalMW: 5.5,
    activeSupplyTempC: 62,
    defaultFlowLps: 30.5,
    coolingMedium: 'Direct-to-chip liquid',
    status: 'Nominal',
    lat: 38.7550,
    lng: -77.4800,
  },
  {
    id: 'LEE-02',
    code: 'LEE-02',
    name: 'QTS · Leesburg',
    facilityName: 'LEE-02 · Leesburg Hyperscale',
    location: 'Leesburg, VA',
    region: 'Northern Virginia',
    ratedThermalMW: 3.9,
    activeSupplyTempC: 56,
    defaultFlowLps: 22.0,
    coolingMedium: 'Immersion',
    status: 'Nominal',
    lat: 39.1100,
    lng: -77.5600,
  },
];

export const CITY_COORDINATES = {
  'ashburn, va': [-77.4875, 39.0438],
  'sterling, va': [-77.4289, 39.0067],
  'herndon, va': [-77.3861, 38.9696],
  'leesburg, va': [-77.5647, 39.1157],
  'manassas, va': [-77.4753, 38.7509],
  'reston, va': [-77.3592, 38.9587],
  'lansdowne, va': [-77.4653, 39.0734],
  'purcellville, va': [-77.7144, 39.1384],
};

export function resolveSiteOrigin(siteId, lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isFinite(numLat) && Number.isFinite(numLng) && Math.abs(numLat) <= 90 && Math.abs(numLng) <= 180) {
    return { lat: numLat, lng: numLng, site: SOURCE_SITES[0] };
  }
  const site = SOURCE_SITES.find((s) => s.id === siteId || s.code === siteId) || SOURCE_SITES[0];
  return { lat: site.lat, lng: site.lng, site };
}

export function resolveCityPoint(cityLabel, lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isFinite(numLat) && Number.isFinite(numLng)) {
    return { type: 'Point', coordinates: [numLng, numLat] };
  }
  const key = (cityLabel || '').toLowerCase().trim();
  const matched = CITY_COORDINATES[key];
  if (matched) {
    return { type: 'Point', coordinates: matched };
  }
  // Default to Ashburn, VA corridor
  return { type: 'Point', coordinates: [-77.4565, 39.0185] };
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}
