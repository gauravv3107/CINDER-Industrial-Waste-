/**
 * @module ExchangeController
 * @author Developer 2 (Backend & Database Engineer)
 * @description CRUD and $geoNear thermodynamic search controller for Thermal Exchange sites.
 */
import mongoose from 'mongoose';
import { Exchange } from '../models/Exchange.js';
import { ConnectionRequest } from '../models/ConnectionRequest.js';
import { resolveSiteOrigin, resolveCityPoint, haversineKm } from '../services/geoService.js';
import { scoreFacility } from '../services/fallbackEngine.js';

function formatExchange(doc, supplyTempC = 64, flowLps = 28.6, maxDistanceKm = 50) {
  const coords = doc.location?.coordinates || [-77.4289, 39.0067];
  const distanceKm =
    typeof doc.distanceMeters === 'number'
      ? Number((doc.distanceMeters / 1000).toFixed(1))
      : Number((doc.distanceKm ?? 2.4).toFixed(1));

  const plain = {
    id: doc.slugId || doc._id.toString(),
    _id: doc._id.toString(),
    slugId: doc.slugId,
    name: doc.name,
    type: doc.type,
    iconType: doc.iconType,
    city: doc.city,
    lat: coords[1],
    lng: coords[0],
    location: doc.location,
    distanceKm,
    heatDemandMW: doc.heatDemandMW,
    inletC: doc.inletC,
    offtakeRatePerMWh: doc.offtakeRatePerMWh,
    continuityPct: doc.continuityPct,
    continuityDesc: doc.continuityDesc,
    operatingProfile: doc.operatingProfile,
    pipeCorridor: doc.pipeCorridor,
    tags: doc.tags || [],
    summary: doc.summary,
    contactPerson: doc.contactPerson,
    leadTimeWeeks: doc.leadTimeWeeks,
    flowCapacityLps: doc.flowCapacityLps,
    sourceSiteCode: doc.sourceSiteCode,
    status: doc.status,
    ownerId: doc.owner ? doc.owner.toString() : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  const scoring = scoreFacility(plain, supplyTempC, flowLps, maxDistanceKm);
  return {
    ...plain,
    matchPct: scoring.overallScore,
    isCompatible: scoring.isCompatible,
    subscores: scoring.subscores,
    estimatedLossPct: scoring.estimatedLossPct,
    deliveredMW: scoring.deliveredMW,
  };
}

async function findExchangeByIdOrSlug(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byId = await Exchange.findById(id);
    if (byId) return byId;
  }
  return Exchange.findOne({ slugId: id });
}

export async function listExchanges(req, res, next) {
  try {
    const supplyTempC = Number(req.query.supplyTempC) || 64;
    const flowLps = Number(req.query.flowLps) || 28.6;
    const maxDistanceKm = Number(req.query.maxDistanceKm) || 50;
    const sortBy = req.query.sortBy || 'fit';
    const search = (req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

    const { lat, lng } = resolveSiteOrigin(req.query.siteId, req.query.lat, req.query.lng);

    const matchStage = { isOperational: true };
    if (search) {
      matchStage.$or = [
        { name: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { type: { $regex: search, $options: 'i' } },
      ];
    }

    const docs = await Exchange.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceMeters',
          maxDistance: maxDistanceKm * 1000,
          spherical: true,
          query: matchStage,
        },
      },
    ]);

    const enriched = docs.map((doc) => formatExchange(doc, supplyTempC, flowLps, maxDistanceKm));

    enriched.sort((a, b) => {
      if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
      if (sortBy === 'offtake') return b.offtakeRatePerMWh - a.offtakeRatePerMWh;
      if (sortBy === 'demand') return b.heatDemandMW - a.heatDemandMW;
      return b.matchPct - a.matchPct;
    });

    const totalCount = enriched.length;
    const start = (page - 1) * limit;
    const paginated = enriched.slice(start, start + limit);

    return res.status(200).json({
      facilities: paginated,
      exchanges: paginated,
      totalCount,
      page,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      origin: { lat, lng },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getExchange(req, res, next) {
  try {
    const doc = await findExchangeByIdOrSlug(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Thermal exchange facility not found.' });
    }

    const { lat, lng } = resolveSiteOrigin(req.query.siteId, req.query.lat, req.query.lng);
    const coords = doc.location?.coordinates || [-77.4289, 39.0067];
    const distanceKm = haversineKm(lat, lng, coords[1], coords[0]);
    const supplyTempC = Number(req.query.supplyTempC) || 64;
    const flowLps = Number(req.query.flowLps) || 28.6;

    const formatted = formatExchange({ ...doc.toObject(), distanceKm }, supplyTempC, flowLps, 50);
    return res.status(200).json({ exchange: formatted, facility: formatted });
  } catch (err) {
    return next(err);
  }
}

export async function createExchange(req, res, next) {
  try {
    const {
      name,
      type,
      iconType = 'building',
      city,
      lat,
      lng,
      heatDemandMW,
      inletC,
      offtakeRatePerMWh,
      continuityPct = 92,
      operatingProfile = 'Continuous 8,760 h/yr',
      pipeCorridor,
      tags,
      summary,
      contactPerson,
      leadTimeWeeks = 6,
      flowCapacityLps = 25,
      sourceSiteCode = 'ASH-01',
    } = req.body;

    const point = resolveCityPoint(city, lat, lng);
    const slugId = `fac-${Date.now().toString(36)}`;

    const created = await Exchange.create({
      slugId,
      name,
      type,
      iconType,
      city,
      location: point,
      heatDemandMW: Number(heatDemandMW),
      inletC: Number(inletC),
      offtakeRatePerMWh: Number(offtakeRatePerMWh),
      continuityPct: Number(continuityPct),
      operatingProfile,
      pipeCorridor,
      tags: Array.isArray(tags) ? tags : typeof tags === 'string' ? tags.split(',').map((t) => t.trim()).filter(Boolean) : ['Temperature aligned'],
      summary: summary || `${type} connected to Northern Virginia thermal recovery corridor.`,
      contactPerson: contactPerson || req.user.name,
      leadTimeWeeks: Number(leadTimeWeeks),
      flowCapacityLps: Number(flowCapacityLps),
      sourceSiteCode,
      status: req.user.role === 'buyer' ? 'Review' : 'Contracting',
      owner: req.user._id,
    });

    const origin = resolveSiteOrigin(sourceSiteCode);
    const distanceKm = haversineKm(origin.lat, origin.lng, point.coordinates[1], point.coordinates[0]);
    const formatted = formatExchange({ ...created.toObject(), distanceKm });

    return res.status(201).json({ exchange: formatted, facility: formatted });
  } catch (err) {
    return next(err);
  }
}

export async function updateExchange(req, res, next) {
  try {
    const doc = await findExchangeByIdOrSlug(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Thermal exchange facility not found.' });
    }

    if (doc.owner && doc.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit thermal exchanges you own.' });
    }

    const updatable = [
      'name',
      'type',
      'iconType',
      'city',
      'heatDemandMW',
      'inletC',
      'offtakeRatePerMWh',
      'continuityPct',
      'operatingProfile',
      'pipeCorridor',
      'summary',
      'contactPerson',
      'leadTimeWeeks',
      'flowCapacityLps',
      'status',
    ];

    for (const key of updatable) {
      if (req.body[key] !== undefined) {
        doc[key] = req.body[key];
      }
    }

    if (req.body.tags !== undefined) {
      doc.tags = Array.isArray(req.body.tags)
        ? req.body.tags
        : String(req.body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    if (req.body.lat !== undefined || req.body.lng !== undefined || req.body.city !== undefined) {
      doc.location = resolveCityPoint(doc.city, req.body.lat, req.body.lng);
    }

    await doc.save();

    const origin = resolveSiteOrigin(req.query.siteId || doc.sourceSiteCode);
    const coords = doc.location.coordinates;
    const distanceKm = haversineKm(origin.lat, origin.lng, coords[1], coords[0]);
    const formatted = formatExchange({ ...doc.toObject(), distanceKm });

    return res.status(200).json({ exchange: formatted, facility: formatted });
  } catch (err) {
    return next(err);
  }
}

export async function deleteExchange(req, res, next) {
  try {
    const doc = await findExchangeByIdOrSlug(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Thermal exchange facility not found.' });
    }

    if (doc.owner && doc.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete thermal exchanges you own.' });
    }

    await doc.deleteOne();
    return res.status(200).json({ message: 'Thermal exchange deleted.', id: doc.slugId || doc._id.toString() });
  } catch (err) {
    return next(err);
  }
}

export async function requestExchangeIntro(req, res, next) {
  try {
    const doc = await findExchangeByIdOrSlug(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Thermal exchange facility not found.' });
    }

    const existing = await ConnectionRequest.findOne({
      exchange: doc._id,
      requester: req.user._id,
      status: 'pending',
    });
    if (existing) {
      return res.status(400).json({
        message: `You already have a pending heat connection request for ${doc.name}.`,
        request: existing,
      });
    }

    const request = await ConnectionRequest.create({
      exchange: doc._id,
      exchangeSlug: doc.slugId || doc._id.toString(),
      exchangeName: doc.name,
      requester: req.user._id,
      requesterName: req.user.name,
      requesterEmail: req.user.email,
      sourceSiteCode: req.body?.sourceSiteCode || doc.sourceSiteCode || 'ASH-01',
      note: req.body?.note || '',
    });

    doc.introRequestsCount = (doc.introRequestsCount || 0) + 1;
    await doc.save();

    return res.status(201).json({
      message: `Heat connection request submitted for ${doc.name}`,
      introRequestsCount: doc.introRequestsCount,
      request,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listConnectionRequests(req, res, next) {
  try {
    const filter = req.user.role === 'operator' ? {} : { requester: req.user._id };
    const requests = await ConnectionRequest.find(filter)
      .populate('exchange', 'slugId name city heatDemandMW inletC offtakeRatePerMWh')
      .sort({ createdAt: -1 });
    return res.status(200).json({ requests });
  } catch (err) {
    return next(err);
  }
}

export async function reviewConnectionRequest(req, res, next) {
  try {
    const { status } = req.body;
    const request = await ConnectionRequest.findByIdAndUpdate(
      req.params.reqId,
      {
        status,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
      { new: true }
    ).populate('exchange', 'slugId name city heatDemandMW inletC offtakeRatePerMWh');

    if (!request) {
      return res.status(404).json({ message: 'Connection request not found.' });
    }

    return res.status(200).json({ request });
  } catch (err) {
    return next(err);
  }
}
