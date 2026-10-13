const Appointment = require('../models/Appointment');
const Availability = require('../models/Availability');
const RevokedToken = require('../models/RevokedToken');
const mongoose = require('mongoose');

let verificationPromise = null;
let indexesVerified = false;

/**
 * Verifies that critical security and concurrency indexes exist in MongoDB.
 * Detects legacy conflicting data and provides diagnostic guidance.
 * Caches verification across warm invocations and safely shares in-flight promises under concurrency.
 */
const verifyIndexes = async () => {
  // If already verified on the active connection, reuse the verified state immediately
  if (indexesVerified && mongoose.connection.readyState === 1) {
    return { success: true, cached: true };
  }

  // If index verification is already in progress, reuse the existing promise
  if (verificationPromise) {
    return verificationPromise;
  }

  verificationPromise = (async () => {
    try {
      // 1. Ensure Mongoose initializes schemas
      await Promise.all([
        Appointment.init(),
        Availability.init(),
        RevokedToken.init()
      ]);

      // 2. Inspect Appointment collection indexes
      const apptIndexes = await Appointment.collection.indexes();
      const activeSlotIndex = apptIndexes.find(
        (idx) =>
          idx.key &&
          idx.key.doctorId === 1 &&
          idx.key.date === 1 &&
          idx.key.time === 1 &&
          idx.unique === true
      );

      if (!activeSlotIndex) {
        console.warn('⚠️ Active appointment uniqueness index missing. Checking for legacy duplicates...');

        // Find any duplicate active appointments that would block index creation
        const duplicates = await Appointment.aggregate([
          { $match: { status: { $in: ['pending', 'confirmed'] } } },
          {
            $group: {
              _id: { doctorId: '$doctorId', date: '$date', time: '$time' },
              count: { $sum: 1 },
              ids: { $push: '$_id' }
            }
          },
          { $match: { count: { $gt: 1 } } }
        ]);

        if (duplicates.length > 0) {
          console.error(
            `❌ Cannot build unique appointment index: Found ${duplicates.length} duplicate active slot(s) in database.`
          );
          duplicates.forEach((d) => {
            console.error(`   - Doctor ${d._id.doctorId} on ${d._id.date} ${d._id.time}: IDs [${d.ids.join(', ')}]`);
          });
          console.error('   Action Required: Resolve or cancel conflicting appointments, then restart server.');
          return { success: false, reason: 'DUPLICATE_APPOINTMENTS_EXIST', duplicates };
        }

        // Safe creation of unique partial index
        await Appointment.collection.createIndex(
          { doctorId: 1, date: 1, time: 1 },
          {
            unique: true,
            partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } },
            name: 'doctorId_1_date_1_time_1_active_unique'
          }
        );
        console.log('✅ Created unique partial index for active appointment slots.');
      } else {
        console.log('✅ Verified: Concurrency-safe unique partial index on active appointment slots is active.');
      }

      // 3. Verify RevokedToken TTL Index
      const revokedIndexes = await RevokedToken.collection.indexes();
      const ttlIndex = revokedIndexes.find((idx) => idx.key && idx.key.expiresAt === 1 && idx.expireAfterSeconds !== undefined);
      if (!ttlIndex) {
        await RevokedToken.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
        console.log('✅ Created TTL index for RevokedToken collection.');
      } else {
        console.log('✅ Verified: RevokedToken TTL auto-purge index is active.');
      }

      indexesVerified = true;
      return { success: true };
    } catch (error) {
      console.error('❌ Index verification error:', error.message);
      return { success: false, error: error.message };
    } finally {
      if (!indexesVerified) {
        verificationPromise = null;
      }
    }
  })();

  try {
    const result = await verificationPromise;
    return result;
  } catch (err) {
    verificationPromise = null;
    throw err;
  }
};

const resetIndexVerification = () => {
  verificationPromise = null;
  indexesVerified = false;
};

mongoose.connection.on('disconnected', resetIndexVerification);
mongoose.connection.on('close', resetIndexVerification);

verifyIndexes.reset = resetIndexVerification;

module.exports = verifyIndexes;

