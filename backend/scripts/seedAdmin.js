const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Admin = require('../src/models/Admin');

async function seedAdmin() {
  const name = process.env.SEED_ADMIN_NAME || 'Business Admin';
  const username = (process.env.SEED_ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@123';

  try {
    await connectDB();
    const existing = await Admin.findOne({ username });
    if (existing) {
      console.log(`Admin account "${username}" already exists. Skipping.`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await Admin.create({
      name,
      username,
      passwordHash,
      isActive: true,
    });

    console.log(`Initial Admin account created: username="${username}"`);
  } catch (err) {
    console.error('Failed to seed admin:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seedAdmin();
