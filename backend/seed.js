// Seeds hubs plus one agent and one admin account.
// Run with: npm run seed   (clears the existing hubs, agent and admin first)
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const hubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380009', isOperational: true },
  { name: 'Vadodara Hub', city: 'Vadodara', pincode: '390007', isOperational: true },
  { name: 'Anand Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Surat Hub', city: 'Surat', pincode: '395003', isOperational: false },
];

const staff = [
  { name: 'Delivery Agent', email: 'agent@swiftparcel.com', password: 'agent123', phone: '9000000001', role: 'agent' },
  { name: 'Admin User', email: 'admin@swiftparcel.com', password: 'admin123', phone: '9000000002', role: 'admin' },
];

async function seed() {
  await connectDB();

  await Hub.deleteMany({});
  const createdHubs = await Hub.insertMany(hubs);
  console.log(`Seeded ${createdHubs.length} hubs:`);
  createdHubs.forEach((h) => console.log(`  - ${h.name} (${h.city}) operational=${h.isOperational}`));

  await Customer.deleteMany({ email: { $in: staff.map((s) => s.email) } });
  for (const s of staff) {
    const hashed = await bcrypt.hash(s.password, 10);
    await Customer.create({ ...s, password: hashed });
    console.log(`Seeded ${s.role}: ${s.email} / ${s.password}`);
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
