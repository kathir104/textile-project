import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { hashPassword } from '../utils/password.js';

dotenv.config();

async function seedUsers() {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/textile';
  if (!uri) {
    console.error('MONGODB_URI not set in environment');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const defaults = [
    {
      email: 'admin@textile.com',
      password: 'admin123',
      role: 'admin',
      firstName: 'Admin',
      lastName: 'User',
    },
  ];

  for (const u of defaults) {
    // include password field so we can compare/update if needed
    const exists = await User.findOne({ email: u.email }).select('+password');
    if (!exists) {
      // pass plain password to model; the pre-save hook hashes it once
      const user = new User({
        email: u.email,
        password: u.password,
        role: u.role,
        firstName: u.firstName,
        lastName: u.lastName,
      } as any);
      await user.save();
      console.log(`created default user ${u.email}`);
    } else {
      // if password doesn't match (double-hashed etc.), update it
      const pwdMatches = await exists.comparePassword(u.password);
      if (!pwdMatches) {
        exists.password = u.password; // will be re-hashed on save
        await exists.save();
        console.log(`updated password for existing user ${u.email}`);
      } else {
        console.log(`user ${u.email} already exists`);
      }
    }
  }

  console.log('seed users complete');
  process.exit(0);
}

seedUsers().catch((e) => {
  console.error('error seeding users', e);
  process.exit(1);
});
