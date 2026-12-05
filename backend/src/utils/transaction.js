const mongoose = require('mongoose');

/**
 * Runs a callback inside a MongoDB transaction when supported (Atlas / replica set).
 * Falls back to non-transactional execution only if the connected topology does not support transactions.
 * @param {(session: import('mongoose').ClientSession | null) => Promise<T>} work
 * @returns {Promise<T>}
 * @template T
 */
async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const msg = err && err.message ? err.message : '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set member or mongos') ||
      msg.includes('sessions are not supported')
    ) {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

module.exports = { runInTransaction };
