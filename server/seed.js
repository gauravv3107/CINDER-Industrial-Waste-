/**
 * @module DatabaseSeeder
 * @author Developer 2 (Backend & Database Engineer)
 * @description Idempotent MongoDB seeder loading demo users, thermal exchanges, hardware listings, jobs, bids, and notifications.
 */
import './config/env.js';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';
import { Exchange } from './models/Exchange.js';
import { Hardware } from './models/Hardware.js';
import { Bid } from './models/Bid.js';
import { Job } from './models/Job.js';
import { Application } from './models/Application.js';
import { Notification } from './models/Notification.js';
import { resolveCityPoint } from './services/geoService.js';
import {
  SEED_FACILITIES,
  SEED_HARDWARE,
  SEED_JOBS,
  SEED_NOTIFICATIONS,
} from './seedData.js';

// Demo-only password used exclusively for seeded demo accounts (never expose in client bundle)
const DEMO_PASSWORD = 'CinderDemo2026!';

const DEMO_USERS = [
  {
    name: 'Elena Vance',
    email: 'operator@cinder.demo',
    role: 'operator',
    organization: 'Equinix DC-04 · Ashburn Ops',
    title: 'Data Center Operator',
    location: 'Ashburn, VA',
    skills: ['Direct-to-chip liquid cooling', 'Cooling distribution units (CDU)', 'Thermal balance verification'],
    profileStrengthPct: 92,
    experienceYears: 9,
    isDemo: true,
  },
  {
    name: 'Marcus Sterling',
    email: 'buyer@cinder.demo',
    role: 'buyer',
    organization: 'Potomac District Energy',
    title: 'Industrial Heat Buyer',
    location: 'Sterling, VA',
    skills: ['District Heating PPA', 'Plate heat exchangers', 'Capital Hardware Procurement'],
    profileStrengthPct: 90,
    experienceYears: 11,
    isDemo: true,
  },
  {
    name: 'Alex Morgan',
    email: 'tech@cinder.demo',
    role: 'technician',
    organization: 'Northern Virginia Thermal Field Services',
    title: 'Mechanical Systems Lead',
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
    resumeFileName: 'Alex_Morgan_Resume.pdf',
    resumeParsedDate: '30 Oct 2026',
    profileStrengthPct: 86,
    experienceYears: 8,
    isDemo: true,
  },
];

export async function seedDatabase({ reset = false, silent = false } = {}) {
  const log = (...args) => {
    if (!silent) console.log('[Seed]', ...args);
  };

  const existingCount = await Exchange.countDocuments();
  const existingUsers = await User.countDocuments();

  if (!reset && existingCount > 0 && existingUsers > 0) {
    log(`Skipped seeding (found ${existingCount} exchanges, ${existingUsers} users). Use --reset to wipe & reload.`);
    return { skipped: true };
  }

  if (reset) {
    log('Reset flag detected — clearing existing collections...');
    await Promise.all([
      Application.deleteMany({}),
      Bid.deleteMany({}),
      Exchange.deleteMany({}),
      Hardware.deleteMany({}),
      Job.deleteMany({}),
      Notification.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // Ensure geospatial & text indexes exist
  await Promise.all([
    Exchange.syncIndexes(),
    Hardware.syncIndexes(),
    Job.syncIndexes(),
  ]);

  // 1. Seed 3 demo users
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const createdUsers = [];
  for (const u of DEMO_USERS) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create({ ...u, passwordHash });
    }
    createdUsers.push(user);
  }

  const operatorUser = createdUsers.find((u) => u.role === 'operator');
  const buyerUser = createdUsers.find((u) => u.role === 'buyer');

  // 2. Seed Thermal Exchanges (12 facilities)
  const exchangeDocs = SEED_FACILITIES.map((fac, idx) => ({
    slugId: fac.id,
    name: fac.name,
    type: fac.type,
    iconType: fac.iconType || 'building',
    city: fac.city,
    location: {
      type: 'Point',
      coordinates: [fac.lng, fac.lat],
    },
    heatDemandMW: fac.heatDemandMW,
    inletC: fac.inletC,
    offtakeRatePerMWh: fac.offtakeRatePerMWh,
    continuityPct: fac.continuityPct,
    continuityDesc: fac.continuityDesc,
    operatingProfile: fac.operatingProfile,
    pipeCorridor: fac.pipeCorridor,
    tags: fac.tags,
    summary: fac.summary,
    contactPerson: fac.contactPerson,
    leadTimeWeeks: fac.leadTimeWeeks,
    flowCapacityLps: fac.flowCapacityLps,
    sourceSiteCode: idx % 3 === 0 ? 'ASH-01' : idx % 3 === 1 ? 'IAD-12' : 'MAN-03',
    status: idx < 2 ? 'Delivering' : idx === 2 ? 'Contracting' : 'Review',
    isOperational: true,
    owner: operatorUser._id,
  }));
  await Exchange.insertMany(exchangeDocs);

  // 3. Seed Hardware Listings (with fresh future auction end times)
  const now = Date.now();
  const hardwareDocs = SEED_HARDWARE.map((hw, idx) => ({
    listingCode: hw.id,
    title: hw.title,
    category: hw.category,
    categorySlug: hw.categorySlug,
    illustration: hw.illustration,
    condition: hw.condition,
    grade: hw.grade,
    seller: hw.seller,
    sellerVerified: hw.sellerVerified,
    locationLabel: hw.location,
    location: resolveCityPoint(hw.location),
    startingBid: Math.round(hw.currentBid * 0.85),
    currentBid: hw.currentBid,
    minIncrementPct: hw.minIncrementPct || 2,
    bidsCount: hw.bidsCount || 0,
    unitsAvailable: hw.unitsAvailable,
    belowNewPct: hw.belowNewPct,
    endsAt: new Date(now + (4 + idx * 3) * 3600000),
    specs: hw.specs,
    testReport: hw.testReport,
    status: 'active',
    owner: operatorUser._id,
  }));
  const insertedHardware = await Hardware.insertMany(hardwareDocs);

  // Seed sample initial bid for buyer@cinder.demo
  const gpu19 = insertedHardware.find((h) => h.listingCode === 'GPU-0019');
  if (gpu19 && buyerUser) {
    await Bid.create({
      hardware: gpu19._id,
      listingCode: gpu19.listingCode,
      bidder: buyerUser._id,
      bidderName: buyerUser.name,
      amount: gpu19.currentBid,
      quantity: 2,
      totalAmount: gpu19.currentBid * 2,
      status: 'Leading',
    });
  }

  // 4. Seed Jobs (10 contracts)
  const jobDocs = SEED_JOBS.map((job) => ({
    jobCode: job.id,
    title: job.title,
    company: job.company,
    city: job.city,
    location: resolveCityPoint(job.city),
    category: job.category,
    contractType: job.contractType,
    urgent: Boolean(job.urgent),
    rateMin: job.rateMin,
    rateMax: job.rateMax,
    durationWeeks: job.durationWeeks,
    hoursPerWeek: job.hoursPerWeek,
    postedAgo: job.postedAgo,
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    skillNotice: job.skillNotice,
    description: job.description,
    responsibilities: job.responsibilities,
    status: 'open',
  }));
  await Job.insertMany(jobDocs);

  // 5. Seed Notifications
  const notifDocs = SEED_NOTIFICATIONS.map((n) => ({
    slugId: n.id,
    title: n.title,
    message: n.message,
    timeAgo: n.timeAgo,
    read: Boolean(n.read),
    type: n.type,
    route: n.route,
  }));
  await Notification.insertMany(notifDocs);

  log(`Seeded ${createdUsers.length} demo users, ${exchangeDocs.length} exchanges, ${hardwareDocs.length} hardware listings, ${jobDocs.length} jobs, ${notifDocs.length} notifications.`);
  return {
    skipped: false,
    users: createdUsers.length,
    exchanges: exchangeDocs.length,
    hardware: hardwareDocs.length,
    jobs: jobDocs.length,
  };
}

const isCliRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isCliRun) {
  const reset = process.argv.includes('--reset');
  connectDB()
    .then(() => seedDatabase({ reset }))
    .then(() => disconnectDB())
    .then(() => {
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Seed Error]', err);
      await disconnectDB();
      process.exit(1);
    });
}
