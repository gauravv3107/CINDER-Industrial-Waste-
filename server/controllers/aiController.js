/**
 * @module AIController
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Express controllers for Gemini AI endpoints (rationale, job compatibility, and Copilot).
 */
import { Exchange } from '../models/Exchange.js';
import { Job } from '../models/Job.js';
import {
  generateMatchRationaleAI,
  analyzeJobCompatibilityAI,
  askCopilotAI,
  getGeminiStatus,
} from '../services/geminiService.js';

export async function getMatchRationale(req, res, next) {
  try {
    const { facilityId, facility: bodyFacility, supplyTempC = 64, flowLps = 28.6, capacityMW } = req.body;

    let facility = bodyFacility;
    if (!facility && facilityId) {
      const dbFac = await Exchange.findOne({
        $or: [
          { slugId: facilityId },
          ...(String(facilityId).match(/^[0-9a-fA-F]{24}$/) ? [{ _id: facilityId }] : []),
        ],
      }).lean();
      if (dbFac) facility = dbFac;
    }

    if (!facility) {
      return res.status(400).json({
        message: 'Facility data or valid facilityId is required.',
        errors: [{ field: 'facility', message: 'Provide facility details or facilityId.' }],
      });
    }

    const result = await generateMatchRationaleAI({
      facility,
      supplyTempC: Number(supplyTempC),
      flowLps: Number(flowLps),
      capacityMW: capacityMW ? Number(capacityMW) : undefined,
    });

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getJobCompatibility(req, res, next) {
  try {
    const { resumeText = '', fileName = 'Resume.pdf', currentSkills = [] } = req.body;
    const jobs = await Job.find({ status: 'open' }).lean();

    const baseSkills =
      Array.isArray(currentSkills) && currentSkills.length > 0
        ? currentSkills
        : req.user?.skills || [];

    const result = await analyzeJobCompatibilityAI({
      resumeText,
      fileName,
      currentSkills: baseSkills,
      jobs,
    });

    if (req.user && Array.isArray(result.extractedSkills)) {
      req.user.skills = result.extractedSkills;
      req.user.resumeFileName = fileName;
      req.user.resumeParsedDate = result.parsedDate;
      req.user.profileStrengthPct = result.profileStrengthPct;
      await req.user.save();
    }

    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export async function postCopilot(req, res, next) {
  try {
    const { message, history = [], context = {} } = req.body;
    const result = await askCopilotAI({ message, history, context });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

export function getAiStatus(_req, res) {
  return res.status(200).json(getGeminiStatus());
}
