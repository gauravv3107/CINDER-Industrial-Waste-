/**
 * @module HardwareController
 * @author Developer 2 (Backend & Database Engineer)
 * @description CRUD, $geoNear spatial filtering, and bidding/withdrawal controller for circular hardware.
 */
import mongoose from 'mongoose';
import { Hardware } from '../models/Hardware.js';
import { Bid } from '../models/Bid.js';
import { resolveSiteOrigin, resolveCityPoint, haversineKm } from '../services/geoService.js';

function formatHardware(doc) {
  const coords = doc.location?.coordinates || [-77.4565, 39.0185];
  const distanceKm =
    typeof doc.distanceMeters === 'number'
      ? Number((doc.distanceMeters / 1000).toFixed(1))
      : Number((doc.distanceKm ?? 3.2).toFixed(1));

  return {
    id: doc.listingCode || doc._id.toString(),
    _id: doc._id.toString(),
    listingCode: doc.listingCode,
    title: doc.title,
    category: doc.category,
    categorySlug: doc.categorySlug,
    illustration: doc.illustration,
    condition: doc.condition,
    grade: doc.grade,
    seller: doc.seller,
    sellerVerified: doc.sellerVerified,
    location: doc.locationLabel,
    locationLabel: doc.locationLabel,
    lat: coords[1],
    lng: coords[0],
    distanceKm,
    startingBid: doc.startingBid,
    currentBid: doc.currentBid,
    minIncrementPct: doc.minIncrementPct,
    bidsCount: doc.bidsCount,
    unitsAvailable: doc.unitsAvailable,
    belowNewPct: doc.belowNewPct,
    endsAt: doc.endsAt,
    specs: doc.specs || [],
    testReport: doc.testReport,
    status: doc.status,
    ownerId: doc.owner ? doc.owner.toString() : null,
    createdAt: doc.createdAt,
  };
}

async function findHardwareByIdOrCode(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byId = await Hardware.findById(id);
    if (byId) return byId;
  }
  return Hardware.findOne({ listingCode: id });
}

const CATEGORY_SLUGS = {
  'Enterprise GPUs': 'gpus',
  'AI servers': 'servers',
  'Liquid cooling rigs': 'cooling',
  'Server chassis': 'chassis',
  'Power units': 'power',
};

export async function listHardware(req, res, next) {
  try {
    const {
      category,
      condition,
      maxDistanceKm = 50,
      onlyVerified,
      maxPrice,
      minUnits,
      search,
      sortBy = 'endingSoon',
      siteId,
      lat,
      lng,
      page = 1,
      limit = 100,
    } = req.query;

    const origin = resolveSiteOrigin(siteId, lat, lng);
    const maxDist = Number(maxDistanceKm) || 50;

    const matchStage = { status: 'active' };
    if (category && category !== 'All equipment') {
      matchStage.category = category;
    }
    if (condition && condition !== 'All conditions') {
      matchStage.condition = { $regex: condition, $options: 'i' };
    }
    if (onlyVerified === 'true' || onlyVerified === true) {
      matchStage.sellerVerified = true;
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      matchStage.currentBid = { $lte: Number(maxPrice) };
    }
    if (minUnits !== undefined && minUnits !== '') {
      matchStage.unitsAvailable = { $gte: Number(minUnits) };
    }
    if (search && search.trim()) {
      const q = search.trim();
      matchStage.$or = [
        { title: { $regex: q, $options: 'i' } },
        { listingCode: { $regex: q, $options: 'i' } },
        { seller: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    const docs = await Hardware.aggregate([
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

    const items = docs.map(formatHardware);

    items.sort((a, b) => {
      if (sortBy === 'priceAsc') return a.currentBid - b.currentBid;
      if (sortBy === 'priceDesc') return b.currentBid - a.currentBid;
      if (sortBy === 'discount') return b.belowNewPct - a.belowNewPct;
      return new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime();
    });

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 100));
    const start = (pageNum - 1) * limitNum;

    return res.status(200).json({
      listings: items.slice(start, start + limitNum),
      totalCount: items.length,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(items.length / limitNum)),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getHardwareById(req, res, next) {
  try {
    const doc = await findHardwareByIdOrCode(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Hardware listing not found.' });
    }
    return res.status(200).json({ listing: formatHardware(doc) });
  } catch (err) {
    return next(err);
  }
}

export async function createHardware(req, res, next) {
  try {
    const {
      title,
      category,
      condition = 'Tested · Grade A',
      grade,
      startingBid,
      unitsAvailable = 1,
      belowNewPct = 35,
      location = 'Ashburn, VA',
      lat,
      lng,
      seller,
      specs,
      illustration,
    } = req.body;

    const point = resolveCityPoint(location, lat, lng);
    const listingCode = `EQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const resolvedIllustration =
      illustration ||
      (category === 'AI servers' || category === 'Power units' || category === 'Server chassis'
        ? 'server'
        : category === 'Liquid cooling rigs'
          ? 'cdu'
          : 'gpu');

    const numericBid = Number(startingBid);
    const created = await Hardware.create({
      listingCode,
      title,
      category,
      categorySlug: CATEGORY_SLUGS[category] || 'gpus',
      illustration: resolvedIllustration,
      condition,
      grade: grade || (condition.includes('Grade B') ? 'Grade B' : 'Grade A'),
      seller: seller || req.user.organization || req.user.name,
      sellerVerified: true,
      locationLabel: location,
      location: point,
      startingBid: numericBid,
      currentBid: numericBid,
      minIncrementPct: 2,
      bidsCount: 0,
      unitsAvailable: Number(unitsAvailable),
      belowNewPct: Number(belowNewPct),
      endsAt: new Date(Date.now() + 7 * 24 * 3600000),
      specs: Array.isArray(specs)
        ? specs
        : String(specs || 'Enterprise Grade')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      testReport: {
        id: `TR-${Math.floor(100 + Math.random() * 900)}`,
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        certifiedBy: 'Verified Technical Certification',
        thermalDeltaT: 'Δ1.5°C Normal',
        leakageRate: 'Nominal',
        benchScore: '100% Passed',
        burnInHours: 48,
      },
      owner: req.user._id,
    });

    const origin = resolveSiteOrigin('ASH-01');
    const distanceKm = haversineKm(origin.lat, origin.lng, point.coordinates[1], point.coordinates[0]);
    return res.status(201).json({ listing: formatHardware({ ...created.toObject(), distanceKm }) });
  } catch (err) {
    return next(err);
  }
}

export async function updateHardware(req, res, next) {
  try {
    const doc = await findHardwareByIdOrCode(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Hardware listing not found.' });
    }
    if (doc.owner && doc.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit hardware listings you own.' });
    }

    const fields = ['title', 'category', 'condition', 'unitsAvailable', 'belowNewPct', 'seller'];
    for (const f of fields) {
      if (req.body[f] !== undefined) doc[f] = req.body[f];
    }
    if (req.body.startingBid !== undefined && doc.bidsCount === 0) {
      doc.startingBid = Number(req.body.startingBid);
      doc.currentBid = Number(req.body.startingBid);
    }
    if (req.body.location !== undefined) {
      doc.locationLabel = req.body.location;
      doc.location = resolveCityPoint(req.body.location, req.body.lat, req.body.lng);
    }
    if (req.body.specs !== undefined) {
      doc.specs = Array.isArray(req.body.specs)
        ? req.body.specs
        : String(req.body.specs).split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (doc.category) {
      doc.categorySlug = CATEGORY_SLUGS[doc.category] || doc.categorySlug;
    }

    await doc.save();
    return res.status(200).json({ listing: formatHardware(doc) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteHardware(req, res, next) {
  try {
    const doc = await findHardwareByIdOrCode(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Hardware listing not found.' });
    }
    if (doc.owner && doc.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete hardware listings you own.' });
    }

    await Bid.deleteMany({ hardware: doc._id });
    await doc.deleteOne();
    return res.status(200).json({ message: 'Hardware listing deleted.', id: doc.listingCode });
  } catch (err) {
    return next(err);
  }
}

export async function getBidsForHardware(req, res, next) {
  try {
    const listing = await findHardwareByIdOrCode(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Hardware listing not found.' });
    }

    const bids = await Bid.find({ hardware: listing._id, status: { $ne: 'Withdrawn' } })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      bids: bids.map((b) => ({
        id: b._id.toString(),
        listingId: listing.listingCode,
        title: listing.title,
        bidAmount: b.amount,
        quantity: b.quantity,
        totalAmount: b.totalAmount,
        bidderId: b.bidder.toString(),
        bidderName: b.bidderName,
        status: b.status,
        placedAt: b.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function placeHardwareBid(req, res, next) {
  try {
    const listing = await findHardwareByIdOrCode(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Hardware listing not found.' });
    }

    const bidAmount = Number(req.body.bidAmount);
    const quantity = Number(req.body.quantity) || 1;

    if (quantity > listing.unitsAvailable) {
      return res.status(400).json({
        message: `Requested quantity exceeds ${listing.unitsAvailable} available units.`,
        errors: [{ field: 'quantity', message: `Max ${listing.unitsAvailable} units available.` }],
      });
    }

    const minAcceptable = Math.ceil(listing.currentBid * (1 + (listing.minIncrementPct || 2) / 100));
    if (bidAmount < minAcceptable) {
      return res.status(400).json({
        message: `Bid must be at least $${minAcceptable.toLocaleString()}`,
        errors: [{ field: 'bidAmount', message: `Minimum bid is $${minAcceptable.toLocaleString()}.` }],
      });
    }

    // Mark previous leading bids as outbid
    await Bid.updateMany(
      { hardware: listing._id, status: 'Leading' },
      { $set: { status: 'Outbid' } }
    );

    const bid = await Bid.create({
      hardware: listing._id,
      listingCode: listing.listingCode,
      bidder: req.user._id,
      bidderName: req.user.name,
      amount: bidAmount,
      quantity,
      totalAmount: bidAmount * quantity,
      status: 'Leading',
    });

    listing.currentBid = bidAmount;
    listing.bidsCount += 1;
    await listing.save();

    return res.status(201).json({
      success: true,
      bid: {
        id: bid._id.toString(),
        listingId: listing.listingCode,
        title: listing.title,
        bidAmount: bid.amount,
        quantity: bid.quantity,
        totalAmount: bid.totalAmount,
        status: bid.status,
        placedAt: 'Just now',
      },
      updatedBid: listing.currentBid,
      totalBids: listing.bidsCount,
      totalValue: bid.totalAmount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function withdrawHardwareBid(req, res, next) {
  try {
    const listing = await findHardwareByIdOrCode(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Hardware listing not found.' });
    }

    const bid = await Bid.findById(req.params.bidId);
    if (!bid || bid.hardware.toString() !== listing._id.toString()) {
      return res.status(404).json({ message: 'Bid not found.' });
    }

    if (bid.bidder.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only withdraw your own bids.' });
    }

    if (bid.status === 'Withdrawn') {
      return res.status(400).json({ message: 'Bid is already withdrawn.' });
    }

    bid.status = 'Withdrawn';
    await bid.save();

    const activeBids = await Bid.find({ hardware: listing._id, status: { $ne: 'Withdrawn' } })
      .sort({ amount: -1, createdAt: -1 });

    if (activeBids.length > 0) {
      activeBids[0].status = 'Leading';
      await activeBids[0].save();
      listing.currentBid = activeBids[0].amount;
    } else {
      listing.currentBid = listing.startingBid || listing.currentBid;
    }
    listing.bidsCount = Math.max(0, listing.bidsCount - 1);
    await listing.save();

    return res.status(200).json({
      message: 'Bid withdrawn successfully.',
      updatedBid: listing.currentBid,
      totalBids: listing.bidsCount,
    });
  } catch (err) {
    return next(err);
  }
}
