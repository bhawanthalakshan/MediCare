/**
 * Secure Administrator Bootstrap Script
 * Usage:
 *   ADMIN_EMAIL="admin@medicare.lk" ADMIN_PASSWORD="SecurePassword123!" node scripts/bootstrapAdmin.js
 * Or interactively if environment variables are not supplied.
 */
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');

dotenv.config();

const bootstrapAdmin = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medicare';
  const email = (process.env.BOOTSTRAP_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'admin@medicare.lk').toLowerCase().trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'System Administrator';

  if (!password || password.trim().length === 0) {
    console.error('❌ Bootstrap failed: BOOTSTRAP_ADMIN_PASSWORD environment variable is required.');
    console.error('   Please provide a strong, unique administrator password.');
    console.error('   Example: $env:BOOTSTRAP_ADMIN_PASSWORD="YourStrongUniquePasswordHere!"; npm run bootstrap:admin');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('❌ Bootstrap failed: Admin password must be at least 8 characters.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');

    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      console.log(`ℹ️ User with email '${email}' already exists with role '${existingAdmin.role}'.`);
      if (existingAdmin.role !== 'admin') {
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log(`✅ Promoted existing user '${email}' to administrator role.`);
      } else {
        console.log('Admin account already properly provisioned.');
      }
      await mongoose.connection.close();
      return;
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: 'admin',
      phone: '+94 11 234 5678'
    });

    console.log(`✅ Administrator bootstrap succeeded: ${admin.email} (Role: ${admin.role})`);
    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Bootstrap error:', error.message);
    if (error.name === 'MongooseServerSelectionError' || error.message.includes('ECONNREFUSED')) {
      console.error(`   Unable to reach MongoDB at: ${mongoUri}`);
      console.error('   Please ensure your MongoDB service is running (or set MONGO_URI in your environment / server/.env to your MongoDB Atlas cluster).');
    }
    process.exit(1);
  }
};

bootstrapAdmin();
