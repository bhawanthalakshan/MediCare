const User = require('./models/User');
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');
const Specialization = require('./models/Specialization');
const Availability = require('./models/Availability');
const Appointment = require('./models/Appointment');
const Notification = require('./models/Notification');

/**
 * Seed the database with demo data.
 * Uses the ALREADY-ESTABLISHED mongoose connection (does NOT call connectDB itself).
 */
const seedData = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Seeding demo data is strictly disabled in production environments.');
    return;
  }

  try {
    console.log('Clearing existing data (dev environment)...');

    await User.deleteMany({});
    await Patient.deleteMany({});
    await Doctor.deleteMany({});
    await Specialization.deleteMany({});
    await Availability.deleteMany({});
    await Appointment.deleteMany({});
    await Notification.deleteMany({});

    console.log('Seeding Specializations...');
    const specializations = await Specialization.insertMany([
      { name: 'General Medicine', description: 'Comprehensive primary medical care and routine health evaluations.' },
      { name: 'Cardiology', description: 'Diagnosis and medical management of heart disease and cardiovascular health.' },
      { name: 'Dermatology', description: 'Diagnosis and treatment of skin conditions, allergies, and cosmetic dermatology.' },
      { name: 'Pediatrics', description: 'Specialized healthcare and developmental care for infants, children, and adolescents.' },
      { name: 'Neurology', description: 'Medical management of brain, nerve, and spinal cord disorders.' },
      { name: 'Orthopedics', description: 'Care for bones, joints, muscles, ligaments, and sports injuries.' },
      { name: 'Psychiatry', description: 'Mental health assessment, therapy, and medical psychiatric care.' },
      { name: 'Gynecology', description: 'Women health services, prenatal care, and reproductive medicine.' }
    ]);

    const specMap = {};
    specializations.forEach((s) => { specMap[s.name] = s._id; });

    console.log('Seeding Admin User...');
    await User.create({
      name: 'System Administrator',
      email: 'admin@medicare.lk',
      password: 'admin123',
      role: 'admin',
      phone: '+94 11 234 5678'
    });

    console.log('Seeding Doctors...');
    const doc1User = await User.create({ name: 'Dr. Nadeesha Perera', email: 'nadeesha@medicare.lk', password: 'doctor123', role: 'doctor', phone: '+94 77 123 4567' });
    const doc1 = await Doctor.create({ userId: doc1User._id, specializationId: specMap['Cardiology'], qualification: 'MBBS (Colombo), MD (Cardiology)', experience: 8, bio: 'Consultant Cardiologist with 8 years of clinical experience in non-invasive cardiology and preventative heart care.', licenseNumber: 'SLMC-48201', profileImage: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80' });

    const doc2User = await User.create({ name: 'Dr. Kusal Mendis', email: 'kusal@medicare.lk', password: 'doctor123', role: 'doctor', phone: '+94 71 987 6543' });
    const doc2 = await Doctor.create({ userId: doc2User._id, specializationId: specMap['Pediatrics'], qualification: 'MBBS (Peradeniya), DCH (UK)', experience: 6, bio: 'Dedicated Pediatrician focusing on child growth monitoring, vaccinations, and pediatric emergency care.', licenseNumber: 'SLMC-51092', profileImage: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80' });

    const doc3User = await User.create({ name: 'Dr. Anura Jayasinghe', email: 'anura@medicare.lk', password: 'doctor123', role: 'doctor', phone: '+94 70 555 1234' });
    const doc3 = await Doctor.create({ userId: doc3User._id, specializationId: specMap['General Medicine'], qualification: 'MBBS (Kelaniya), FRCP', experience: 12, bio: 'Senior Consultant Physician specializing in chronic illness management, hypertension, and diabetes care.', licenseNumber: 'SLMC-39105', profileImage: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=600&q=80' });

    const doc4User = await User.create({ name: 'Dr. Dilani Silva', email: 'dilani@medicare.lk', password: 'doctor123', role: 'doctor', phone: '+94 76 444 8899' });
    const doc4 = await Doctor.create({ userId: doc4User._id, specializationId: specMap['Dermatology'], qualification: 'MBBS (Colombo), MD (Dermatology)', experience: 7, bio: 'Specialist Dermatologist offering clinical treatments for acne, eczema, psoriasis, and aesthetic dermatology.', licenseNumber: 'SLMC-49811', profileImage: 'https://images.unsplash.com/photo-1594824813566-88855ce78905?auto=format&fit=crop&w=600&q=80' });

    console.log('Seeding Patients...');
    const p1User = await User.create({ name: 'Amal Fernando', email: 'amal@gmail.com', password: 'patient123', role: 'patient', phone: '+94 77 333 2211' });
    const p1 = await Patient.create({ userId: p1User._id, dateOfBirth: new Date('1990-05-15'), gender: 'Male', address: 'No. 45, Galle Road, Colombo 03' });

    const p2User = await User.create({ name: 'Sunethra Bandara', email: 'sunethra@gmail.com', password: 'patient123', role: 'patient', phone: '+94 71 888 9900' });
    const p2 = await Patient.create({ userId: p2User._id, dateOfBirth: new Date('1985-11-20'), gender: 'Female', address: 'No. 12, Kandy Road, Peradeniya' });

    const p3User = await User.create({ name: 'Kasun Rajitha', email: 'kasun@gmail.com', password: 'patient123', role: 'patient', phone: '+94 75 222 3344' });
    const p3 = await Patient.create({ userId: p3User._id, dateOfBirth: new Date('1998-03-08'), gender: 'Male', address: 'Main Street, Kurunegala' });

    console.log('Seeding Doctor Availability Slots...');
    const today = new Date();
    const formatDate = (offsetDays) => {
      const d = new Date(today);
      d.setDate(d.getDate() + offsetDays);
      return d.toISOString().split('T')[0];
    };

    const d1Date1 = formatDate(1);
    const d1Date2 = formatDate(2);
    const d2Date1 = formatDate(1);
    const d3Date1 = formatDate(3);

    await Availability.insertMany([
      { doctorId: doc1._id, date: d1Date1, startTime: '09:00', endTime: '09:30', isAvailable: true },
      { doctorId: doc1._id, date: d1Date1, startTime: '09:30', endTime: '10:00', isAvailable: false },
      { doctorId: doc1._id, date: d1Date1, startTime: '10:00', endTime: '10:30', isAvailable: true },
      { doctorId: doc1._id, date: d1Date2, startTime: '14:00', endTime: '14:30', isAvailable: true },
      { doctorId: doc1._id, date: d1Date2, startTime: '14:30', endTime: '15:00', isAvailable: true },
      { doctorId: doc2._id, date: d2Date1, startTime: '10:00', endTime: '10:30', isAvailable: true },
      { doctorId: doc2._id, date: d2Date1, startTime: '10:30', endTime: '11:00', isAvailable: true },
      { doctorId: doc3._id, date: d3Date1, startTime: '16:00', endTime: '16:30', isAvailable: true },
      { doctorId: doc3._id, date: d3Date1, startTime: '16:30', endTime: '17:00', isAvailable: true }
    ]);

    console.log('Seeding Sample Appointments...');
    await Appointment.create({ appointmentReference: 'MC-2026-000101', patientId: p1._id, doctorId: doc1._id, date: d1Date1, time: '09:30', reason: 'Routine cardiac health assessment and cholesterol check', status: 'confirmed' });
    await Appointment.create({ appointmentReference: 'MC-2026-000102', patientId: p2._id, doctorId: doc2._id, date: d2Date1, time: '10:00', reason: 'Child routine wellness checkup and vaccination advice', status: 'pending' });
    await Appointment.create({ appointmentReference: 'MC-2026-000103', patientId: p3._id, doctorId: doc3._id, date: formatDate(-5), time: '15:00', reason: 'Blood pressure check and prescription renewal', status: 'completed' });

    console.log('Seeding Sample Notifications...');
    await Notification.insertMany([
      { userId: p1User._id, type: 'appointment_confirmed', message: `Your appointment (Ref: MC-2026-000101) with Dr. Nadeesha Perera on ${d1Date1} at 09:30 has been confirmed.`, isRead: false },
      { userId: doc2User._id, type: 'appointment_booked', message: `New appointment request from Sunethra Bandara for ${d2Date1} at 10:00. Ref: MC-2026-000102`, isRead: false },
      { userId: p3User._id, type: 'appointment_confirmed', message: 'Your past appointment with Dr. Anura Jayasinghe has been marked completed.', isRead: true }
    ]);

    console.log('✅ Demo data seeded successfully.');
    console.log('   Admin:   admin@medicare.lk    / admin123');
    console.log('   Doctor:  nadeesha@medicare.lk / doctor123');
    console.log('   Patient: amal@gmail.com       / patient123');

  } catch (error) {
    console.error('❌ Seed error:', error.message);
  }
};

module.exports = seedData;
