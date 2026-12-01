/**
 * Idempotent migration script: Local MongoDB -> Client MongoDB Atlas (MONGO_URI).
 *
 * - Reads source URI from LOCAL_MONGO_URI (or --source=<uri> CLI flag).
 * - Reads target Atlas URI from process.env.MONGO_URI / process.env.MONGODB_URI.
 * - Backs up all source collections to --backup-dir (using EJSON-safe BSON serialization).
 * - Upserts documents into target Atlas using $setOnInsert keyed by _id so existing
 *   target documents are never overwritten and re-runs are completely safe.
 * - Verifies target collection counts and cross-collection references.
 * - Never logs connection strings or credentials.
 */
for (const f of ['.env.local', '.env']) require('dotenv').config({ path: f });
const fs = require('fs');
const path = require('path');
const { MongoClient, BSON } = require('mongodb');
const { EJSON } = BSON;

function argVal(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : '';
}

async function main() {
  const sourceUri = argVal('source') || process.env.LOCAL_MONGO_URI || '';
  const targetUri = process.env.MONGO_URI || process.env.MONGODB_URI || '';
  const backupDir =
    argVal('backup-dir') ||
    path.join(process.cwd(), '.migration-backup', new Date().toISOString().replace(/[:.]/g, '-'));

  if (!sourceUri) {
    console.error('Missing source URI. Set LOCAL_MONGO_URI or pass --source=<uri>.');
    process.exit(1);
  }
  if (!targetUri) {
    console.error('Missing target MONGO_URI in .env.');
    process.exit(1);
  }

  const srcClient = new MongoClient(sourceUri, { serverSelectionTimeoutMS: 5000 });
  const dstClient = new MongoClient(targetUri, { serverSelectionTimeoutMS: 10000 });

  try {
    await srcClient.connect();
    await dstClient.connect();

    const srcDb = srcClient.db();
    const dstDb = dstClient.db();

    console.log(`Connected source DB "${srcDb.databaseName}" -> target Atlas DB "${dstDb.databaseName}"`);

    const collections = await srcDb.listCollections().toArray();
    fs.mkdirSync(backupDir, { recursive: true });
    console.log(`Backup directory ready: ${backupDir}`);

    const summary = [];

    for (const colInfo of collections) {
      const name = colInfo.name;
      if (name.startsWith('system.')) continue;

      const srcCol = srcDb.collection(name);
      const dstCol = dstDb.collection(name);
      const docs = await srcCol.find({}).toArray();

      // Backup every collection in EJSON so ObjectIds & Dates stay lossless
      const backupFile = path.join(backupDir, `${name}.ejson.json`);
      fs.writeFileSync(backupFile, EJSON.stringify(docs, { relaxed: false }, 2), 'utf8');

      let inserted = 0;
      let skipped = 0;
      const failed = [];

      if (docs.length > 0) {
        for (const doc of docs) {
          try {
            const res = await dstCol.updateOne(
              { _id: doc._id },
              { $setOnInsert: doc },
              { upsert: true }
            );
            if (res.upsertedCount > 0) inserted++;
            else skipped++;
          } catch (err) {
            failed.push({ _id: String(doc._id), error: err.message });
          }
        }
      }

      const dstCount = await dstCol.countDocuments();
      summary.push({
        collection: name,
        sourceCount: docs.length,
        inserted,
        alreadyExisted: skipped,
        failed: failed.length,
        targetCount: dstCount,
      });

      if (failed.length > 0) {
        console.warn(`Failed records in ${name}:`, failed);
      }
    }

    // Verify key relational integrity in target Atlas DB
    const [categories, products, banners, combos, settings, admins, coupons] = await Promise.all([
      dstDb.collection('categories').find({}).project({ _id: 1, parent: 1, name: 1 }).toArray(),
      dstDb.collection('products').find({}).project({ _id: 1, category: 1, name: 1 }).toArray(),
      dstDb.collection('banners').countDocuments(),
      dstDb.collection('combos').countDocuments(),
      dstDb.collection('settings').countDocuments(),
      dstDb.collection('admins').countDocuments(),
      dstDb.collection('coupons').countDocuments(),
    ]);

    const catIdSet = new Set(categories.map((c) => String(c._id)));
    const brokenProductCategories = products.filter(
      (p) => p.category && !catIdSet.has(String(p.category))
    );
    const brokenParentCategories = categories.filter(
      (c) => c.parent && !catIdSet.has(String(c.parent))
    );

    console.log('\nMigration Summary:');
    console.table(summary);
    console.log('Integrity Check:', {
      productsTotal: products.length,
      categoriesTotal: categories.length,
      brokenProductCategoryRefs: brokenProductCategories.length,
      brokenCategoryParentRefs: brokenParentCategories.length,
      banners,
      combos,
      settings,
      admins,
      coupons,
    });
  } finally {
    await srcClient.close().catch(() => {});
    await dstClient.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
