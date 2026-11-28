/**
 * Safely inserts any missing Green Jobs demo contracts into the configured database.
 * Existing job records are left untouched. This script does not clear any collection.
 */
import 'dotenv/config';
import { connectDB, disconnectDB } from './config/db.js';
import { Job } from './models/Job.js';
import { resolveCityPoint } from './services/geoService.js';
import { SEED_JOBS } from './seedData.js';

async function seedMissingJobs() {
  await connectDB();
  await Job.createIndexes();

  const operations = SEED_JOBS.map((job) => ({
    updateOne: {
      filter: { jobCode: job.id },
      update: {
        $setOnInsert: {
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
          requiredSkills: job.requiredSkills || [],
          preferredSkills: job.preferredSkills || [],
          skillNotice: job.skillNotice || '',
          description: job.description,
          responsibilities: job.responsibilities || [],
          status: 'open',
        },
      },
      upsert: true,
    },
  }));

  const result = await Job.bulkWrite(operations, { ordered: false });
  const openJobCount = await Job.countDocuments({ status: 'open' });

  console.log(
    `[Seed:Jobs] Complete. Inserted ${result.upsertedCount || 0} missing jobs; ` +
    `preserved ${result.matchedCount || 0} existing jobs; ${openJobCount} open jobs now available.`
  );
}

try {
  await seedMissingJobs();
} catch (error) {
  console.error('[Seed:Jobs] Failed:', error);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
