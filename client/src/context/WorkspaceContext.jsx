/**
 * @module WorkspaceContext
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Provides active Northern Virginia data center source site selection and geospatial origin coordinates.
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from './ToastContext';
import { getImpactData } from '../services/impactService';

const DEFAULT_SITES = [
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
  {
    id: 'HEL-01',
    code: 'HEL-01',
    name: 'Equinix HE6/HE7 · Helsinki',
    facilityName: 'HEL-01 · Fortum District Network',
    location: 'Helsinki / Espoo',
    region: 'Nordic District Heating Hub',
    ratedThermalMW: 18.2,
    activeSupplyTempC: 68,
    defaultFlowLps: 45.0,
    coolingMedium: 'Direct-to-chip liquid',
    status: 'Nominal',
    lat: 60.1699,
    lng: 24.9384,
  },
  {
    id: 'FRA-04',
    code: 'FRA-04',
    name: 'Mainova / DE-CIX · Frankfurt',
    facilityName: 'FRA-04 · Hanauer Landstraße',
    location: 'Frankfurt Ostend',
    region: 'Central European Network',
    ratedThermalMW: 12.5,
    activeSupplyTempC: 62,
    defaultFlowLps: 38.0,
    coolingMedium: 'Direct-to-chip liquid',
    status: 'Nominal',
    lat: 50.1109,
    lng: 8.6821,
  },
];

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { addToast } = useToast();
  const [sites, setSites] = useState(DEFAULT_SITES);
  const [activeSite, setActiveSite] = useState(DEFAULT_SITES[0]);

  useEffect(() => {
    let mounted = true;
    getImpactData('30d')
      .then((res) => {
        if (mounted && Array.isArray(res?.sourceSites) && res.sourceSites.length > 0) {
          setSites(res.sourceSites);
          setActiveSite((prev) => res.sourceSites.find((s) => s.id === prev.id) || res.sourceSites[0]);
        }
      })
      .catch(() => {
        // Retain default source sites when offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  const selectSite = (siteId) => {
    const found = sites.find((s) => s.id === siteId);
    if (found && found.id !== activeSite.id) {
      setActiveSite(found);
      addToast(`Switched active workspace to ${found.name}`, 'info');
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        activeSite,
        sites,
        selectSite,
        regionLabel: 'Northern Virginia',
        networkId: activeSite.code,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
