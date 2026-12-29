/**
 * READ-ONLY: the workout bank in a database — templates by scope + status, the import's share, and the exercises
 * it created / tagged. Writes nothing.
 *
 *   npm run status:workout-bank -w @sistem/server                              (local database)
 *   npm run status:workout-bank -w @sistem/server -- --allow-remote            (a non-local database)
 *   npm run status:workout-bank -w @sistem/server -- --env-file .env.prod --allow-remote
 */
import '../../../config/envFile';
import mongoose from 'mongoose';
import { connectDatabase } from '../../../config/database';
import { Exercise } from '../../exercises/exercise.model';
import { Template } from '../../templates/template.model';
import { assertSetupDatabase } from '../../users/scripts/devDatabaseGuard';

async function main() {
  assertSetupDatabase(process.argv.includes('--allow-remote'));
  await connectDatabase();
  try {
    const byScope = await Template.aggregate<{ _id: { scope: string; status: string }; count: number }>([
      { $match: { type: 'workout', bank: { $exists: true } } },
      { $group: { _id: { scope: '$scope', status: '$status' }, count: { $sum: 1 } } },
      { $sort: { '_id.scope': -1, '_id.status': 1 } },
    ]);
    console.log('Bank workouts by scope + status:');
    if (byScope.length === 0) console.log('  (none)');
    for (const row of byScope) console.log(`  ${row._id.scope} / ${row._id.status}: ${row.count}`);
    const [imported, importedPublished, warmups, created, needsReview, bodyweight, homeFriendly] = await Promise.all([
      Template.countDocuments({ scope: 'system', bankKey: /^sheet:/ }),
      Template.countDocuments({ scope: 'system', bankKey: /^sheet:/, status: 'published' }),
      Template.countDocuments({ scope: 'system', 'bank.subcategory': 'warmup' }),
      Exercise.countDocuments({ 'source.dataset': 'workout-bank' }),
      Exercise.countDocuments({ needsReview: true }),
      Exercise.countDocuments({ tags: 'bodyweight' }),
      Exercise.countDocuments({ tags: 'home_friendly' }),
    ]);
    console.log(`From the sheets: ${imported} workouts (${importedPublished} published; ${warmups} warm-ups, shown as the warm-up switch).`);
    console.log(`Exercises created by the import: ${created} (${needsReview} marked needsReview). Tagged: bodyweight ${bodyweight}, home_friendly ${homeFriendly}.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
