/**
 * @module SearchContext
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Global Cmd+K search querying Exchanges, Hardware, and Jobs through REST services.
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFacilities } from '../services/facilityService';
import { getHardwareListings } from '../services/marketplaceService';
import { getJobs } from '../services/jobService';

const SearchContext = createContext(null);

export function SearchProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ facilities: [], hardware: [], jobs: [], total: 0 });
  const [isSearching, setIsSearching] = useState(false);
  const navigate = useNavigate();

  const openSearch = () => setIsOpen(true);
  const closeSearch = () => {
    setIsOpen(false);
    setQuery('');
    setResults({ facilities: [], hardware: [], jobs: [], total: 0 });
  };

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults({ facilities: [], hardware: [], jobs: [], total: 0 });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const [facRes, hwRes, jobRes] = await Promise.all([
          getFacilities({ search: q, maxDistanceKm: 50 }),
          getHardwareListings({ search: q, maxDistanceKm: 100 }),
          getJobs([], { search: q, maxDistanceKm: 50 }),
        ]);

        if (cancelled) return;
        const facilities = (facRes.facilities || []).slice(0, 4);
        const hardware = (hwRes.listings || []).slice(0, 4);
        const jobs = (jobRes.jobs || []).slice(0, 4);

        setResults({
          facilities,
          hardware,
          jobs,
          total: facilities.length + hardware.length + jobs.length,
        });
      } catch {
        if (!cancelled) {
          setResults({ facilities: [], hardware: [], jobs: [], total: 0 });
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const selectResult = (type, item) => {
    closeSearch();
    if (type === 'facility') {
      navigate(`/matchmaker?facility=${item.id}`);
    } else if (type === 'hardware') {
      navigate(`/marketplace?id=${item.id}`);
    } else if (type === 'job') {
      navigate(`/jobs?id=${item.id}`);
    }
  };

  return (
    <SearchContext.Provider
      value={{
        isOpen,
        query,
        setQuery,
        openSearch,
        closeSearch,
        results,
        isSearching,
        selectResult,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
}

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) {
    throw new Error('useSearch must be used within a SearchProvider');
  }
  return ctx;
}
