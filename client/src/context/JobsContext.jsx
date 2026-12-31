/**
 * @module JobsContext
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Manages seeded Green Infrastructure Jobs (Read & Apply), AI resume parsing, and skill matching.
 */
import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { calculateJobSkillMatch } from '../utils/jobMatch';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useToast } from './ToastContext';
import { useWorkspace } from './WorkspaceContext';
import { useAuth } from './AuthContext';
import {
  getJobs,
  parseResumeFile,
  submitJobApplication,
  createJobPosting,
  getJobApplications,
  reviewJobApplication,
} from '../services/jobService';

const JobsContext = createContext(null);

export const JOB_CATEGORIES = [
  'All contracts',
  'HVAC',
  'Thermal piping',
  'Commissioning',
  'Electrical',
  'Controls',
];

const DEFAULT_TECHNICIAN_PROFILE = {
  name: 'Alex Morgan',
  initials: 'AM',
  role: 'Mechanical Systems Lead',
  experienceYears: 8,
  profileStrengthPct: 86,
  resumeFileName: 'Alex_Morgan_Resume.pdf',
  resumeParsedDate: '30 Oct 2026',
  email: 'tech@cinder.demo',
  location: 'Loudoun County, VA',
  skills: [
    'EPA 608 Universal',
    'Hydronic systems',
    'BMS controls',
    'Pressure testing',
    'Pre-insulated piping',
    'Plate heat exchangers',
    'Variable frequency drives (VFD)',
    'Direct-to-chip liquid cooling',
    'Chilled water commissioning',
    'HVAC retrofit',
    'Cooling distribution units (CDU)',
    'Thermal balance verification',
    'SCADA / Modbus telemetry',
    'Helium leak detection',
  ],
  certifications: [
    'EPA Section 608 Universal Certification (#VA-89102)',
    'OSHA 30-Hour Construction Safety',
    'ASHRAE Certified Commissioning Professional (BCxP)',
    'Victaulic Certified Mechanical Piping Installer',
  ],
  topTravelSkills: [
    { name: 'EPA 608 Universal', active: true },
    { name: 'Hydronic systems', active: true },
    { name: 'BMS controls', active: true },
    { name: 'Pressure testing', active: true },
  ],
};

export function JobsProvider({ children }) {
  const { addToast } = useToast();
  const { activeSite } = useWorkspace();
  const { user, updateUserSkills } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All contracts');
  const [contractTypeFilter, setContractTypeFilter] = useState('All types');
  const [maxDistanceKm, setMaxDistanceKm] = useLocalStorage('cinder_jobs_max_distance_km', 25);
  const [viewMode, setViewMode] = useState('list');
  const [sortBy, setSortBy] = useState('match');
  const [isUpdatingResume, setIsUpdatingResume] = useState(false);
  const [lastAiSource, setLastAiSource] = useState(null);
  const [userProfile, setUserProfile] = useState(DEFAULT_TECHNICIAN_PROFILE);

  const [savedJobs, setSavedJobs] = useLocalStorage('cinder_saved_jobs', ['JOB-041']);
  const [appliedJobIds, setAppliedJobIds] = useLocalStorage('cinder_applied_jobs', []);

  // Sync profile skills if logged in as technician
  useEffect(() => {
    if (user && user.role === 'technician') {
      setUserProfile((prev) => ({
        ...prev,
        name: user.name || prev.name,
        initials: user.initials || prev.initials,
        email: user.email || prev.email,
        skills: user.skills?.length ? user.skills : prev.skills,
        certifications: user.certifications?.length ? user.certifications : prev.certifications,
        resumeFileName: user.resumeFileName || prev.resumeFileName,
        resumeParsedDate: user.resumeParsedDate || prev.resumeParsedDate,
        profileStrengthPct: user.profileStrengthPct || prev.profileStrengthPct,
      }));
    }
  }, [user]);

  const loadJobs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getJobs(userProfile.skills, {
        siteId: activeSite?.id || 'ASH-01',
        maxDistanceKm: 50,
      });
      setJobs(res.jobs || []);
    } catch (err) {
      addToast(err.message || 'Failed to load green jobs', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [activeSite?.id, userProfile.skills, addToast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const toggleSaveJob = useCallback((id) => {
    setSavedJobs((prev) => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter((item) => item !== id) : [...prev, id];
      addToast(exists ? 'Job removed from saved contracts' : 'Job saved to contracts', 'info');
      return updated;
    });
  }, [setSavedJobs, addToast]);

  const triggerResumeUpdate = useCallback(async ({ fileName, resumeText } = {}) => {
    setIsUpdatingResume(true);
    const targetName = fileName || 'Alex_Morgan_Resume_v2.pdf';
    addToast(`Analyzing resume (${targetName})...`, 'info');

    try {
      const res = await parseResumeFile({
        fileName: targetName,
        resumeText: resumeText || 'EPA 608 Universal, Hydronic systems, Orbital welding (ASME Section IX), Two-phase immersion cooling, Secondary loop balancing',
        currentSkills: userProfile.skills,
      });

      const updatedSkills = res.extractedSkills || userProfile.skills;
      setUserProfile((prev) => ({
        ...prev,
        resumeFileName: res.fileName || targetName,
        resumeParsedDate: res.parsedDate || 'Just now',
        profileStrengthPct: res.profileStrengthPct || 95,
        skills: updatedSkills,
      }));
      updateUserSkills({
        skills: updatedSkills,
        resumeFileName: res.fileName || targetName,
        resumeParsedDate: res.parsedDate,
        profileStrengthPct: res.profileStrengthPct,
      });
      setLastAiSource(res.source || 'fallback');
      addToast(
        `Resume parsed (${res.source === 'gemini' ? 'Gemini AI' : 'Fallback Engine'})! ${updatedSkills.length} skills active.`,
        'success'
      );
      return res;
    } catch (err) {
      addToast(err.message || 'Failed to parse resume', 'error');
      throw err;
    } finally {
      setIsUpdatingResume(false);
    }
  }, [userProfile.skills, updateUserSkills, addToast]);

  const applyToJob = useCallback(async (jobId, coverNote = '') => {
    const res = await submitJobApplication(jobId, {
      coverNote,
      skills: userProfile.skills,
    });
    setAppliedJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]));
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, hasApplied: true, applicationStatus: 'submitted' } : j
      )
    );
    return res;
  }, [userProfile.skills, setAppliedJobIds]);

  const [applications, setApplications] = useState([]);
  const [isLoadingApplications, setIsLoadingApplications] = useState(false);

  const loadApplications = useCallback(async (jobCode) => {
    setIsLoadingApplications(true);
    try {
      const res = await getJobApplications(jobCode);
      setApplications(res.applications || []);
      return res.applications || [];
    } catch (err) {
      addToast(err.message || 'Failed to load applications', 'error');
      return [];
    } finally {
      setIsLoadingApplications(false);
    }
  }, [addToast]);

  const postJob = useCallback(async (payload) => {
    const res = await createJobPosting({
      siteId: activeSite?.id,
      ...payload,
    });
    if (res.job) {
      setJobs((prev) => [res.job, ...prev]);
    }
    addToast(`Posted job contract "${res.job?.title || payload.title}"`, 'success');
    return res.job;
  }, [activeSite?.id, addToast]);

  const reviewApplication = useCallback(async (appId, status) => {
    const res = await reviewJobApplication(appId, status);
    if (res.application) {
      setApplications((prev) =>
        prev.map((a) => (a._id === appId ? res.application : a))
      );
      addToast(
        `Application ${status === 'accepted' ? 'accepted' : status === 'rejected' ? 'rejected' : 'updated'}`,
        status === 'accepted' ? 'success' : 'info'
      );
    }
    return res.application;
  }, [addToast]);

  const scoredJobs = useMemo(() => {
    const scored = jobs.map((job) => {
      const match = calculateJobSkillMatch(
        userProfile.skills,
        job.requiredSkills,
        job.preferredSkills
      );
      return {
        ...job,
        matchPct: match.matchPct,
        matchedRequired: match.matchedRequired,
        missingRequired: match.missingRequired,
        matchedPreferred: match.matchedPreferred,
        hasApplied: Boolean(job.hasApplied || appliedJobIds.includes(job.id)),
      };
    });

    return scored
      .filter((job) => {
        if (activeCategory !== 'All contracts' && job.category !== activeCategory) return false;
        if (contractTypeFilter !== 'All types' && job.contractType !== contractTypeFilter) return false;
        if (job.distanceKm > maxDistanceKm) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rate') return b.rateMax - a.rateMax;
        if (sortBy === 'newest') return a.postedAgo.localeCompare(b.postedAgo);
        return b.matchPct - a.matchPct;
      });
  }, [jobs, userProfile.skills, appliedJobIds, activeCategory, contractTypeFilter, maxDistanceKm, sortBy]);

  const strongMatchesCount = useMemo(() => {
    return scoredJobs.filter((j) => j.matchPct >= 80).length;
  }, [scoredJobs]);

  return (
    <JobsContext.Provider
      value={{
        jobs: scoredJobs,
        totalContracts: scoredJobs.length,
        strongMatchesCount,
        isLoading,
        activeCategory,
        setActiveCategory,
        contractTypeFilter,
        setContractTypeFilter,
        maxDistanceKm,
        setMaxDistanceKm,
        viewMode,
        setViewMode,
        sortBy,
        setSortBy,
        userProfile,
        isUpdatingResume,
        lastAiSource,
        triggerResumeUpdate,
        applyToJob,
        applications,
        isLoadingApplications,
        loadApplications,
        postJob,
        reviewApplication,
        savedJobs,
        toggleSaveJob,
        isJobSaved: (id) => savedJobs.includes(id),
      }}
    >
      {children}
    </JobsContext.Provider>
  );
}

export function useJobs() {
  const ctx = useContext(JobsContext);
  if (!ctx) {
    throw new Error('useJobs must be used within a JobsProvider');
  }
  return ctx;
}
