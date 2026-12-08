require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const INITIAL_HUBS = [
  {
    name: 'Anand Main Hub',
    city: 'Anand',
    pincode: '388001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara Maintenance Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

async function seedDatabase() {
  try {
    await connectDB();

    // Seed hubs if collection is empty
    const existingHubs = await Hub.countDocuments();
    if (existingHubs === 0) {
      await Hub.insertMany(INITIAL_HUBS);
      console.log(`Seeded ${INITIAL_HUBS.length} hubs (including 1 non-operational hub).`);
    } else {
      console.log(`Hubs already exist (${existingHubs} found), skipping hub seed.`);
    }

    // Seed an agent account directly in MongoDB (register endpoint always forces 'customer')
    const agentEmail = 'agent@swiftparcel.in';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      const hashedPassword = await bcrypt.hash('Agent@123', 10);
      await Customer.create({
        name: 'Delivery Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent',
      });
      console.log('Seeded delivery agent account: agent@swiftparcel.in / Agent@123');
    }

    // Seed a sample customer account for quick testing
    const customerEmail = 'customer@swiftparcel.in';
    const existingCustomer = await Customer.findOne({ email: customerEmail });
    if (!existingCustomer) {
      const hashedPassword = await bcrypt.hash('Customer@123', 10);
      await Customer.create({
        name: 'Aarav Patel',
        email: customerEmail,
        password: hashedPassword,
        phone: '9876501234',
        role: 'customer',
      });
      console.log('Seeded customer account: customer@swiftparcel.in / Customer@123');
    }

    await mongoose.disconnect();
    console.log('Seed complete.');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seedDatabase();
