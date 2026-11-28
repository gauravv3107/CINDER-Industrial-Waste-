/**
 * @module MatchContext
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Manages Thermal Matchmaker parameters, $geoNear exchange fetching, and Exchange CRUD operations.
 */
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { useWorkspace } from './WorkspaceContext';
import { useToast } from './ToastContext';
import {
  getFacilities,
  createExchange as createExchangeApi,
  updateExchange as updateExchangeApi,
  deleteExchange as deleteExchangeApi,
} from '../services/facilityService';
import { calculateCapacityMW, calculatePipeLossPct } from '../utils/thermo';

const MatchContext = createContext(null);

export function MatchProvider({ children }) {
  const { activeSite, selectSite } = useWorkspace();
  const { addToast } = useToast();

  const [selectedSiteId, setSelectedSiteId] = useState(activeSite.id);
  const [coolingMedium, setCoolingMedium] = useState('Direct-to-chip liquid');
  const [supplyTempC, setSupplyTempC] = useState(64);
  const [flowLps, setFlowLps] = useState(28.6);
  const [maxDistanceKm, setMaxDistanceKm] = useState(10);
  const [continuousSupply, setContinuousSupply] = useState(true);
  const [sortBy, setSortBy] = useState('fit');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [rankedFacilities, setRankedFacilities] = useState([]);
  const [selectedRouteFacilityId, setSelectedRouteFacilityId] = useState(null);
  const [savedSearches, setSavedSearches] = useState([]);

  useEffect(() => {
    setSelectedSiteId(activeSite.id);
    if (activeSite.activeSupplyTempC) setSupplyTempC(activeSite.activeSupplyTempC);
    if (activeSite.defaultFlowLps) setFlowLps(activeSite.defaultFlowLps);
    if (activeSite.coolingMedium) setCoolingMedium(activeSite.coolingMedium);
  }, [activeSite]);

  const handleSiteChange = useCallback((siteId) => {
    setSelectedSiteId(siteId);
    selectSite(siteId);
  }, [selectSite]);

  const handleCoolingMediumChange = (medium) => {
    setCoolingMedium(medium);
    if (medium === 'Direct-to-chip liquid') {
      setSupplyTempC(64);
      setFlowLps(28.6);
    } else if (medium === 'Rear-door heat exchanger') {
      setSupplyTempC(56);
      setFlowLps(34.0);
    } else if (medium === 'Immersion') {
      setSupplyTempC(52);
      setFlowLps(22.0);
    } else if (medium === 'Air-cooled') {
      setSupplyTempC(40);
      setFlowLps(45.0);
    }
  };

  const fetchExchanges = useCallback(async ({ showRefresh = false } = {}) => {
    if (showRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const res = await getFacilities({
        siteId: selectedSiteId,
        supplyTempC,
        flowLps,
        maxDistanceKm,
        sortBy,
      });
      const list = res.facilities || [];
      setRankedFacilities(list);
      if (list.length > 0) {
        setSelectedRouteFacilityId((prev) =>
          list.some((f) => f.id === prev) ? prev : list[0].id
        );
      }
    } catch (err) {
      addToast(err.message || 'Failed to load thermal exchanges', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedSiteId, supplyTempC, flowLps, maxDistanceKm, sortBy, addToast]);

  useEffect(() => {
    fetchExchanges();
  }, [fetchExchanges]);

  const capacityMW = useMemo(() => calculateCapacityMW(flowLps, 10), [flowLps]);

  const activeRouteFacility = useMemo(() => {
    if (!rankedFacilities.length) return null;
    return rankedFacilities.find((f) => f.id === selectedRouteFacilityId) || rankedFacilities[0];
  }, [rankedFacilities, selectedRouteFacilityId]);

  const activeRouteDistanceKm = activeRouteFacility?.distanceKm ?? 2.4;

  const defaultLossPct = useMemo(() => {
    return calculatePipeLossPct(activeRouteDistanceKm, supplyTempC);
  }, [activeRouteDistanceKm, supplyTempC]);

  const defaultDeliveredMW = useMemo(() => {
    return Number((capacityMW * (1 - defaultLossPct / 100)).toFixed(2));
  }, [capacityMW, defaultLossPct]);

  const refreshMatches = useCallback(async () => {
    await fetchExchanges({ showRefresh: true });
    addToast('Thermodynamic matches re-ranked via $geoNear', 'success');
  }, [fetchExchanges, addToast]);

  const createExchange = useCallback(async (payload) => {
    const res = await createExchangeApi({ ...payload, sourceSiteCode: selectedSiteId });
    addToast(`Thermal exchange added: "${res.facility?.name || payload.name}"`, 'success');
    await fetchExchanges();
    return res.facility;
  }, [selectedSiteId, fetchExchanges, addToast]);

  const updateExchange = useCallback(async (id, payload) => {
    const res = await updateExchangeApi(id, payload);
    addToast(`Updated thermal exchange: "${res.facility?.name || payload.name}"`, 'success');
    await fetchExchanges();
    return res.facility;
  }, [fetchExchanges, addToast]);

  const deleteExchange = useCallback(async (id, name) => {
    await deleteExchangeApi(id);
    addToast(`Deleted thermal exchange${name ? `: "${name}"` : ''}`, 'info');
    await fetchExchanges();
  }, [fetchExchanges, addToast]);

  const saveCurrentSearch = useCallback(() => {
    const name = `${coolingMedium} (${supplyTempC}°C, ${maxDistanceKm}km)`;
    const newSaved = {
      id: `saved-${Date.now()}`,
      name,
      coolingMedium,
      supplyTempC,
      flowLps,
      maxDistanceKm,
      resultsCount: rankedFacilities.length,
      savedAt: new Date().toLocaleDateString(),
    };
    setSavedSearches((prev) => [newSaved, ...prev]);
    addToast(`Saved search parameters: "${name}"`, 'success');
  }, [coolingMedium, supplyTempC, flowLps, maxDistanceKm, rankedFacilities.length, addToast]);

  return (
    <MatchContext.Provider
      value={{
        selectedSiteId,
        setSelectedSiteId: handleSiteChange,
        coolingMedium,
        setCoolingMedium: handleCoolingMediumChange,
        supplyTempC,
        setSupplyTempC,
        flowLps,
        setFlowLps,
        maxDistanceKm,
        setMaxDistanceKm,
        continuousSupply,
        setContinuousSupply,
        sortBy,
        setSortBy,
        capacityMW,
        defaultLossPct,
        defaultDeliveredMW,
        activeRouteFacility,
        selectedRouteFacilityId,
        setSelectedRouteFacilityId,
        rankedFacilities,
        compatibleCount: rankedFacilities.length,
        isLoading,
        isRefreshing,
        refreshMatches,
        createExchange,
        updateExchange,
        deleteExchange,
        savedSearches,
        saveCurrentSearch,
      }}
    >
      {children}
    </MatchContext.Provider>
  );
}

export function useMatch() {
  const ctx = useContext(MatchContext);
  if (!ctx) {
    throw new Error('useMatch must be used within a MatchProvider');
  }
  return ctx;
}
