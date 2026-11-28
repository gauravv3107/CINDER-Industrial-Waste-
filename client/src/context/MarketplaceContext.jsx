/**
 * @module MarketplaceContext
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Manages circular hardware listings via REST API, CRUD actions, and live optimistic bidding with rollback.
 */
import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useToast } from './ToastContext';
import { useWorkspace } from './WorkspaceContext';
import {
  getHardwareListings,
  placeListingBid,
  withdrawListingBid,
  createEquipmentListing,
  updateEquipmentListing,
  deleteEquipmentListing,
} from '../services/marketplaceService';

const MarketplaceContext = createContext(null);

export const CATEGORIES = [
  'All equipment',
  'Enterprise GPUs',
  'AI servers',
  'Liquid cooling rigs',
  'Server chassis',
  'Power units',
];

export function MarketplaceProvider({ children }) {
  const { addToast } = useToast();
  const { activeSite } = useWorkspace();

  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All equipment');
  const [conditionFilter, setConditionFilter] = useState('All conditions');
  const [maxDistanceKm, setMaxDistanceKm] = useState(50);
  const [sortBy, setSortBy] = useState('endingSoon');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [maxPrice, setMaxPrice] = useState(100000);
  const [minUnits, setMinUnits] = useState(1);

  const [bookmarks, setBookmarks] = useLocalStorage('cinder_hardware_bookmarks', ['GPU-0024']);
  const [myBids, setMyBids] = useLocalStorage('cinder_my_bids', [
    {
      listingId: 'GPU-0019',
      title: 'NVIDIA H100 80GB PCIe Gen5',
      bidAmount: 18900,
      quantity: 2,
      totalAmount: 37800,
      placedAt: '30 Oct 2026',
      status: 'Leading',
    },
  ]);

  const loadListings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getHardwareListings({ siteId: activeSite?.id || 'ASH-01', maxDistanceKm: 100 });
      setListings(res.listings || []);
    } catch (err) {
      addToast(err.message || 'Failed to load hardware marketplace', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [activeSite?.id, addToast]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const toggleBookmark = useCallback((id) => {
    setBookmarks((prev) => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter((item) => item !== id) : [...prev, id];
      addToast(exists ? 'Removed from saved hardware' : 'Saved to bookmarks', 'info');
      return updated;
    });
  }, [setBookmarks, addToast]);

  /**
   * Live optimistic bid placement: updates UI instantly, confirms with server,
   * and rolls back state + shows error toast if the server request fails.
   */
  const placeBid = useCallback(async (listingId, bidAmount, quantity = 1) => {
    const item = listings.find((h) => h.id === listingId);
    if (!item) return false;

    const previousListings = listings;
    const previousBids = myBids;
    const optimisticBidId = `opt-${Date.now()}`;

    // 1. Optimistically update listing and My Bids
    setListings((prev) =>
      prev.map((l) =>
        l.id === listingId
          ? { ...l, currentBid: bidAmount, bidsCount: (l.bidsCount || 0) + 1 }
          : l
      )
    );

    const optimisticRecord = {
      id: optimisticBidId,
      listingId,
      title: item.title,
      bidAmount,
      quantity,
      totalAmount: bidAmount * quantity,
      placedAt: 'Just now',
      status: 'Leading',
    };
    setMyBids((prev) => [optimisticRecord, ...prev.filter((b) => b.listingId !== listingId)]);

    try {
      // 2. Confirm with server
      const res = await placeListingBid(listingId, bidAmount, quantity);
      setListings((prev) =>
        prev.map((l) =>
          l.id === listingId
            ? {
                ...l,
                currentBid: res.updatedBid ?? bidAmount,
                bidsCount: res.totalBids ?? l.bidsCount,
              }
            : l
        )
      );
      if (res?.bid?.id) {
        setMyBids((prev) =>
          prev.map((b) => (b.id === optimisticBidId ? { ...b, id: res.bid.id } : b))
        );
      }
      addToast(`Bid of $${Number(bidAmount).toLocaleString()} confirmed on ${item.title}`, 'success');
      return true;
    } catch (err) {
      // 3. Roll back optimistic update on failure
      setListings(previousListings);
      setMyBids(previousBids);
      addToast(err.message || 'Bid rejected by server — rolled back', 'error');
      throw err;
    }
  }, [listings, myBids, setMyBids, addToast]);

  const withdrawBid = useCallback(async (listingId, bidId) => {
    try {
      const res = await withdrawListingBid(listingId, bidId);
      setMyBids((prev) => prev.filter((b) => b.id !== bidId && b.listingId !== listingId));
      setListings((prev) =>
        prev.map((l) =>
          l.id === listingId
            ? {
                ...l,
                currentBid: res.updatedBid ?? l.currentBid,
                bidsCount: res.totalBids ?? Math.max(0, l.bidsCount - 1),
              }
            : l
        )
      );
      addToast('Bid withdrawn successfully', 'info');
    } catch (err) {
      addToast(err.message || 'Could not withdraw bid', 'error');
    }
  }, [setMyBids, addToast]);

  const addListing = useCallback(async (newListingData) => {
    const res = await createEquipmentListing(newListingData);
    const created = res.listing;
    setListings((prev) => [created, ...prev]);
    addToast(`Listing published: "${created.title}"`, 'success');
    return created;
  }, [addToast]);

  const updateListing = useCallback(async (listingId, updates) => {
    const res = await updateEquipmentListing(listingId, updates);
    const updated = res.listing;
    setListings((prev) => prev.map((item) => (item.id === listingId ? updated : item)));
    addToast(`Listing updated: "${updated.title}"`, 'success');
    return updated;
  }, [addToast]);

  const deleteListing = useCallback(async (listingId, title) => {
    await deleteEquipmentListing(listingId);
    setListings((prev) => prev.filter((item) => item.id !== listingId));
    addToast(`Listing removed${title ? `: "${title}"` : ''}`, 'info');
  }, [addToast]);

  const categoryCounts = useMemo(() => {
    const counts = { 'All equipment': listings.length };
    CATEGORIES.slice(1).forEach((cat) => {
      counts[cat] = listings.filter((l) => l.category === cat).length;
    });
    return counts;
  }, [listings]);

  const filteredListings = useMemo(() => {
    return listings
      .filter((item) => {
        if (activeCategory !== 'All equipment' && item.category !== activeCategory) return false;
        if (conditionFilter !== 'All conditions' && !item.condition.includes(conditionFilter)) return false;
        if (item.distanceKm > maxDistanceKm) return false;
        if (onlyVerified && !item.sellerVerified) return false;
        if (item.currentBid > maxPrice) return false;
        if (item.unitsAvailable < minUnits) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (
            !item.title.toLowerCase().includes(q) &&
            !item.id.toLowerCase().includes(q) &&
            !item.seller.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priceAsc') return a.currentBid - b.currentBid;
        if (sortBy === 'priceDesc') return b.currentBid - a.currentBid;
        if (sortBy === 'discount') return b.belowNewPct - a.belowNewPct;
        return new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime();
      });
  }, [
    listings,
    activeCategory,
    conditionFilter,
    maxDistanceKm,
    onlyVerified,
    maxPrice,
    minUnits,
    searchQuery,
    sortBy,
  ]);

  return (
    <MarketplaceContext.Provider
      value={{
        listings: filteredListings,
        rawListingsCount: listings.length,
        totalFound: filteredListings.length,
        isLoading,
        refreshListings: loadListings,
        activeCategory,
        setActiveCategory,
        categoryCounts,
        conditionFilter,
        setConditionFilter,
        maxDistanceKm,
        setMaxDistanceKm,
        sortBy,
        setSortBy,
        searchQuery,
        setSearchQuery,
        onlyVerified,
        setOnlyVerified,
        maxPrice,
        setMaxPrice,
        minUnits,
        setMinUnits,
        bookmarks,
        toggleBookmark,
        isBookmarked: (id) => bookmarks.includes(id),
        myBids,
        placeBid,
        withdrawBid,
        addListing,
        updateListing,
        deleteListing,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return ctx;
}
