import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';

dotenv.config();

async function seed() {
  // read the same variable used by config/index.ts (MONGODB_URI)
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/textile';
  if (!uri) {
    console.error('MONGODB_URI not set in environment');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const defaults = [
    {
      email: 'admin@textile.com',
      password: 'Admin123!',
      role: 'admin',
      firstName: 'Admin',
      lastName: 'User',
    },
    {
      email: 'manager@textile.com',
      password: 'Manager123!',
      role: 'manager',
      firstName: 'Manager',
      lastName: 'User',
    },
    {
      email: 'accountant@textile.com',
      password: 'Account123!',
      role: 'accountant',
      firstName: 'Accountant',
      lastName: 'User',
    },
  ];

  for (const u of defaults) {
    const exists = await User.findOne({ email: u.email });
    if (!exists) {
      const user = new User(u as any);
      await user.save();
      console.log(`created default user ${u.email}`);
    } else {
      console.log(`user ${u.email} already exists`);
    }
  }

  console.log('seeding complete');
  process.exit(0);
}

seed().catch((e) => {
  console.error('error seeding defaults', e);
  process.exit(1);
});
