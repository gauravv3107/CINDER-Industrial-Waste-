/**
 * @module MarketplaceService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description REST service for Circular Hardware CRUD, bidding, and bid withdrawal.
 */
import { http, MOCK_FALLBACK_ENABLED, notifyOfflineFallback } from '../api/http';
import { HARDWARE_LISTINGS } from '../data/hardware';

export async function getHardwareListings(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.category && filters.category !== 'All equipment') params.set('category', filters.category);
    if (filters.condition && filters.condition !== 'All conditions') params.set('condition', filters.condition);
    if (filters.maxDistanceKm) params.set('maxDistanceKm', String(filters.maxDistanceKm));
    if (filters.onlyVerified) params.set('onlyVerified', 'true');
    if (filters.maxPrice) params.set('maxPrice', String(filters.maxPrice));
    if (filters.minUnits) params.set('minUnits', String(filters.minUnits));
    if (filters.search) params.set('search', filters.search);
    if (filters.sortBy) params.set('sortBy', filters.sortBy);
    if (filters.siteId) params.set('siteId', filters.siteId);

    return await http.get(`/hardware?${params.toString()}`, { skipAuthRedirect: true });
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      let items = [...HARDWARE_LISTINGS];
      if (filters.category && filters.category !== 'All equipment') {
        items = items.filter((i) => i.category === filters.category);
      }
      if (filters.condition && filters.condition !== 'All conditions') {
        items = items.filter((i) => i.condition.includes(filters.condition));
      }
      if (filters.maxDistanceKm) items = items.filter((i) => i.distanceKm <= filters.maxDistanceKm);
      if (filters.onlyVerified) items = items.filter((i) => i.sellerVerified);
      if (filters.maxPrice) items = items.filter((i) => i.currentBid <= filters.maxPrice);
      if (filters.minUnits) items = items.filter((i) => i.unitsAvailable >= filters.minUnits);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        items = items.filter(
          (i) =>
            i.title.toLowerCase().includes(q) ||
            i.id.toLowerCase().includes(q) ||
            i.seller.toLowerCase().includes(q)
        );
      }
      return { listings: items, totalCount: items.length, offlineFallback: true };
    }
    throw err;
  }
}

export async function placeListingBid(listingId, bidAmount, quantity = 1) {
  return http.post(`/hardware/${encodeURIComponent(listingId)}/bids`, { bidAmount, quantity });
}

export async function withdrawListingBid(listingId, bidId) {
  return http.delete(`/hardware/${encodeURIComponent(listingId)}/bids/${encodeURIComponent(bidId)}`);
}

export async function getListingBids(listingId) {
  return http.get(`/hardware/${encodeURIComponent(listingId)}/bids`, { skipAuthRedirect: true });
}

export async function createEquipmentListing(listingData) {
  return http.post('/hardware', listingData);
}

export async function updateEquipmentListing(listingId, listingData) {
  return http.put(`/hardware/${encodeURIComponent(listingId)}`, listingData);
}

export async function deleteEquipmentListing(listingId) {
  return http.delete(`/hardware/${encodeURIComponent(listingId)}`);
}
