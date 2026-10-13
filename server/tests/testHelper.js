const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Specialization = require('../models/Specialization');
const Availability = require('../models/Availability');
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const RevokedToken = require('../models/RevokedToken');
const generateToken = require('../utils/generateToken');
const verifyIndexes = require('../config/indexVerification');

let mongoServer;

const setupTestDB = async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'super_secure_test_jwt_secret_key_32_characters_long!';
  process.env.JWT_EXPIRES_IN = '1h';

  if (mongoServer) {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      await mongoServer.stop();
    } catch (_) {}
    mongoServer = null;
  }

  mongoServer = await MongoMemoryServer.create({
    instance: { startupTimeout: 60000 }
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Ensure indexes are verified and created
  await verifyIndexes();
};

const teardownTestDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  } catch (_) {}
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
};

const clearCollections = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};

const seedTestFixtures = async () => {
  await clearCollections();

  // Create Specialization
  const cardiology = await Specialization.create({
    name: 'Cardiology',
    description: 'Heart care'
  });

  const pediatrics = await Specialization.create({
    name: 'Pediatrics',
    description: 'Child care'
  });

  // Admin
  const adminUser = await User.create({
    name: 'Admin Test',
    email: 'admin.test@medicare.lk',
    password: 'AdminPassword123!',
    role: 'admin',
    phone: '+94 11 000 0000'
  });
  const adminToken = generateToken(adminUser._id, 'admin');

  // Doctor 1
  const doc1User = await User.create({
    name: 'Dr. Test One',
    email: 'doc1.test@medicare.lk',
    password: 'DoctorPassword123!',
    role: 'doctor',
    phone: '+94 77 111 1111'
  });
  const doc1 = await Doctor.create({
    userId: doc1User._id,
    specializationId: cardiology._id,
    qualification: 'MBBS, MD',
    experience: 10,
    licenseNumber: 'SLMC-99999'
  });
  const doc1Token = generateToken(doc1User._id, 'doctor');

  // Doctor 2
  const doc2User = await User.create({
    name: 'Dr. Test Two',
    email: 'doc2.test@medicare.lk',
    password: 'DoctorPassword123!',
    role: 'doctor',
    phone: '+94 77 222 2222'
  });
  const doc2 = await Doctor.create({
    userId: doc2User._id,
    specializationId: pediatrics._id,
    qualification: 'MBBS, DCH',
    experience: 5,
    licenseNumber: 'SLMC-88888'
  });
  const doc2Token = generateToken(doc2User._id, 'doctor');

  // Patient 1
  const patient1User = await User.create({
    name: 'Patient One',
    email: 'patient1.test@gmail.com',
    password: 'PatientPassword123!',
    role: 'patient',
    phone: '+94 77 333 3333'
  });
  const patient1 = await Patient.create({
    userId: patient1User._id,
    gender: 'Male',
    address: '123 Colombo Rd'
  });
  const patient1Token = generateToken(patient1User._id, 'patient');

  // Patient 2
  const patient2User = await User.create({
    name: 'Patient Two',
    email: 'patient2.test@gmail.com',
    password: 'PatientPassword123!',
    role: 'patient',
    phone: '+94 77 444 4444'
  });
  const patient2 = await Patient.create({
    userId: patient2User._id,
    gender: 'Female',
    address: '456 Kandy Rd'
  });
  const patient2Token = generateToken(patient2User._id, 'patient');

  // Add Availability slot for Doctor 1 (Tomorrow 10:00 to 10:30)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const doc1Slot = await Availability.create({
    doctorId: doc1._id,
    date: tomorrowStr,
    startTime: '10:00',
    endTime: '10:30',
    isAvailable: true
  });

  const doc1Slot2 = await Availability.create({
    doctorId: doc1._id,
    date: tomorrowStr,
    startTime: '11:00',
    endTime: '11:30',
    isAvailable: true
  });

  return {
    adminUser,
    adminToken,
    doc1User,
    doc1,
    doc1Token,
    doc2User,
    doc2,
    doc2Token,
    patient1User,
    patient1,
    patient1Token,
    patient2User,
    patient2,
    patient2Token,
    cardiology,
    pediatrics,
    tomorrowStr,
    doc1Slot,
    doc1Slot2
  };
};

module.exports = {
  setupTestDB,
  teardownTestDB,
  clearCollections,
  seedTestFixtures,
  getTestUri: () => (mongoServer ? mongoServer.getUri() : null)
};
