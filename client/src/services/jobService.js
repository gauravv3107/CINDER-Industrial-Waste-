/**
 * @module JobService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description REST service for seeded Green Infrastructure Jobs (Read & Apply) and AI resume compatibility.
 */
import { http, MOCK_FALLBACK_ENABLED, notifyOfflineFallback } from '../api/http';
import { INITIAL_JOBS } from '../data/jobs';
import { calculateJobSkillMatch } from '../utils/jobMatch';

export async function getJobs(candidateSkills = [], filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.category && filters.category !== 'All contracts') params.set('category', filters.category);
    if (filters.contractType && filters.contractType !== 'All types') params.set('contractType', filters.contractType);
    if (filters.maxDistanceKm) params.set('maxDistanceKm', String(filters.maxDistanceKm));
    if (filters.sortBy) params.set('sortBy', filters.sortBy);
    if (filters.search) params.set('search', filters.search);
    if (filters.siteId) params.set('siteId', filters.siteId);
    if (Array.isArray(candidateSkills) && candidateSkills.length > 0) {
      params.set('skills', candidateSkills.join(','));
    }

    return await http.get(`/jobs?${params.toString()}`, { skipAuthRedirect: true });
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      const items = INITIAL_JOBS.map((job) => {
        const match = calculateJobSkillMatch(candidateSkills, job.requiredSkills, job.preferredSkills);
        return {
          ...job,
          matchPct: match.matchPct,
          matchedRequired: match.matchedRequired,
          missingRequired: match.missingRequired,
          matchedPreferred: match.matchedPreferred,
        };
      });
      return {
        jobs: items,
        totalCount: items.length,
        strongMatchesCount: items.filter((j) => j.matchPct >= 80).length,
        offlineFallback: true,
      };
    }
    throw err;
  }
}

export async function parseResumeFile({ fileName, resumeText, currentSkills = [] }) {
  try {
    return await http.post('/ai/job-compat', { fileName, resumeText, currentSkills }, { skipAuthRedirect: true });
  } catch (err) {
    if (err.isNetworkError && MOCK_FALLBACK_ENABLED) {
      notifyOfflineFallback();
      const newSkills = [
        'Orbital welding (ASME Section IX)',
        'Two-phase immersion cooling',
        'Secondary loop balancing',
      ];
      return {
        success: true,
        fileName: fileName || 'Resume.pdf',
        extractedSkills: Array.from(new Set([...currentSkills, ...newSkills])),
        extractedSkillsCount: currentSkills.length + newSkills.length,
        parsedDate: 'Offline Demo',
        profileStrengthPct: 95,
        newSkillsFound: newSkills,
        source: 'fallback',
      };
    }
    throw err;
  }
}

export async function submitJobApplication(jobId, applicationData = {}) {
  return http.post(`/jobs/${encodeURIComponent(jobId)}/apply`, applicationData);
}

export async function createJobPosting(payload) {
  return http.post('/jobs', payload);
}

export async function getJobApplications(jobCode) {
  const qs = jobCode ? `?jobCode=${encodeURIComponent(jobCode)}` : '';
  return http.get(`/jobs/applications${qs}`);
}

export async function reviewJobApplication(appId, status) {
  return http.patch(`/jobs/applications/${encodeURIComponent(appId)}`, { status });
}
