/**
 * @module JobController
 * @author Developer 2 (Backend & Database Engineer)
 * @description Read-and-apply controller for seeded green infrastructure contracts with skill matching.
 */
import mongoose from 'mongoose';
import { Job } from '../models/Job.js';
import { Application } from '../models/Application.js';
import { resolveSiteOrigin } from '../services/geoService.js';
import { calculateJobSkillMatch } from '../services/fallbackEngine.js';

function formatJob(doc, candidateSkills = []) {
  const coords = doc.location?.coordinates || [-77.4565, 39.0185];
  const distanceKm =
    typeof doc.distanceMeters === 'number'
      ? Number((doc.distanceMeters / 1000).toFixed(1))
      : Number((doc.distanceKm ?? 3.5).toFixed(1));

  const match = calculateJobSkillMatch(candidateSkills, doc.requiredSkills, doc.preferredSkills);

  return {
    id: doc.jobCode || doc._id.toString(),
    _id: doc._id.toString(),
    jobCode: doc.jobCode,
    title: doc.title,
    company: doc.company,
    city: doc.city,
    lat: coords[1],
    lng: coords[0],
    distanceKm,
    category: doc.category,
    contractType: doc.contractType,
    urgent: doc.urgent,
    rateMin: doc.rateMin,
    rateMax: doc.rateMax,
    durationWeeks: doc.durationWeeks,
    hoursPerWeek: doc.hoursPerWeek,
    postedAgo: doc.postedAgo,
    requiredSkills: doc.requiredSkills || [],
    preferredSkills: doc.preferredSkills || [],
    skillNotice: doc.skillNotice,
    description: doc.description,
    responsibilities: doc.responsibilities || [],
    matchPct: match.matchPct,
    matchedRequired: match.matchedRequired,
    missingRequired: match.missingRequired,
    matchedPreferred: match.matchedPreferred,
  };
}

async function findJobByIdOrCode(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byId = await Job.findById(id);
    if (byId) return byId;
  }
  return Job.findOne({ jobCode: id });
}

export async function listJobs(req, res, next) {
  try {
    const {
      category,
      contractType,
      maxDistanceKm = 50,
      sortBy = 'match',
      search,
      skills,
      siteId,
      lat,
      lng,
    } = req.query;

    const candidateSkills = skills
      ? String(skills)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : req.user?.skills?.length
        ? req.user.skills
        : [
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
          ];

    const origin = resolveSiteOrigin(siteId, lat, lng);
    const maxDist = Number(maxDistanceKm) || 50;

    const matchStage = { status: 'open' };
    if (category && category !== 'All contracts') {
      matchStage.category = category;
    }
    if (contractType && contractType !== 'All types') {
      matchStage.contractType = contractType;
    }
    if (search && search.trim()) {
      const q = search.trim();
      matchStage.$or = [
        { title: { $regex: q, $options: 'i' } },
        { company: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    const docs = await Job.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [origin.lng, origin.lat] },
          distanceField: 'distanceMeters',
          maxDistance: maxDist * 1000,
          spherical: true,
          query: matchStage,
        },
      },
    ]);

    let appliedStatusMap = new Map();
    if (req.user) {
      const apps = await Application.find({ applicant: req.user._id }).select('jobCode status');
      appliedStatusMap = new Map(apps.map((a) => [a.jobCode, a.status]));
    }

    let countsMap = new Map();
    if (req.user?.role === 'operator') {
      const agg = await Application.aggregate([
        { $group: { _id: '$jobCode', count: { $sum: 1 } } },
      ]);
      countsMap = new Map(agg.map((row) => [row._id, row.count]));
    }

    const formatted = docs.map((d) => ({
      ...formatJob(d, candidateSkills),
      hasApplied: appliedStatusMap.has(d.jobCode),
      applicationStatus: appliedStatusMap.get(d.jobCode) || null,
      ...(req.user?.role === 'operator'
        ? { applicationsCount: countsMap.get(d.jobCode) || 0 }
        : {}),
    }));

    if (sortBy === 'rate') {
      formatted.sort((a, b) => b.rateMax - a.rateMax);
    } else if (sortBy === 'newest') {
      formatted.sort((a, b) => a.postedAgo.localeCompare(b.postedAgo));
    } else {
      formatted.sort((a, b) => b.matchPct - a.matchPct);
    }

    return res.status(200).json({
      jobs: formatted,
      totalCount: formatted.length,
      strongMatchesCount: formatted.filter((j) => j.matchPct >= 80).length,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getJobById(req, res, next) {
  try {
    const doc = await findJobByIdOrCode(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Job contract not found.' });
    }
    const candidateSkills = req.user?.skills || [];
    return res.status(200).json({ job: formatJob(doc, candidateSkills) });
  } catch (err) {
    return next(err);
  }
}

export async function applyToJob(req, res, next) {
  try {
    const job = await findJobByIdOrCode(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job contract not found.' });
    }

    const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
    if (existing) {
      return res.status(400).json({
        message: 'You have already applied to this contract.',
        application: existing,
      });
    }

    const candidateSkills = Array.isArray(req.body.skills) && req.body.skills.length
      ? req.body.skills
      : req.user.skills || [];

    const match = calculateJobSkillMatch(candidateSkills, job.requiredSkills, job.preferredSkills);
    const referenceId = `APP-${job.jobCode}-${Math.floor(100 + Math.random() * 900)}`;

    const application = await Application.create({
      job: job._id,
      jobCode: job.jobCode,
      applicant: req.user._id,
      applicantName: req.user.name,
      applicantEmail: req.user.email,
      referenceId,
      coverNote: req.body.coverNote || '',
      matchPct: match.matchPct,
      matchedSkills: match.matchedRequired,
      missingSkills: match.missingRequired,
    });

    return res.status(201).json({
      success: true,
      referenceId: application.referenceId,
      submittedAt: application.createdAt,
      application,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createJob(req, res, next) {
  try {
    const origin = resolveSiteOrigin(req.body.siteId, req.body.lat, req.body.lng);
    const jobCode = `JOB-${Math.floor(100 + Math.random() * 900)}`;

    const requiredSkills = Array.isArray(req.body.requiredSkills)
      ? req.body.requiredSkills.map((s) => String(s).trim()).filter(Boolean)
      : String(req.body.requiredSkills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const rateMin = Number(req.body.rateMin) || 55;
    const rateMax = Math.max(rateMin, Number(req.body.rateMax) || rateMin + 20);

    const job = await Job.create({
      jobCode,
      title: req.body.title,
      company: req.body.company || req.user.company || 'CINDER Partner Facility',
      city: req.body.city || origin.city || 'Ashburn, VA',
      location: {
        type: 'Point',
        coordinates: [origin.lng, origin.lat],
      },
      category: req.body.category || 'HVAC',
      contractType: req.body.contractType || 'Contract',
      urgent: Boolean(req.body.urgent),
      rateMin,
      rateMax,
      durationWeeks: Number(req.body.durationWeeks) || 12,
      hoursPerWeek: Number(req.body.hoursPerWeek) || 40,
      postedAgo: 'Just now',
      requiredSkills,
      preferredSkills: Array.isArray(req.body.preferredSkills) ? req.body.preferredSkills : [],
      skillNotice: req.body.skillNotice || '',
      description: req.body.description,
      responsibilities: Array.isArray(req.body.responsibilities) ? req.body.responsibilities : [],
      status: 'open',
      postedBy: req.user._id,
    });

    return res.status(201).json({
      job: {
        ...formatJob(job, []),
        hasApplied: false,
        applicationStatus: null,
        applicationsCount: 0,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listApplications(req, res, next) {
  try {
    const filter = {};
    if (req.query.jobCode) {
      filter.jobCode = String(req.query.jobCode).trim();
    }

    const apps = await Application.find(filter)
      .populate('job', 'jobCode title company city category')
      .sort({ createdAt: -1 });

    return res.status(200).json({ applications: apps });
  } catch (err) {
    return next(err);
  }
}

export async function reviewApplication(req, res, next) {
  try {
    const { status } = req.body;
    const application = await Application.findByIdAndUpdate(
      req.params.appId,
      {
        status,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
      { new: true }
    ).populate('job', 'jobCode title company city category');

    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    return res.status(200).json({ application });
  } catch (err) {
    return next(err);
  }
}
