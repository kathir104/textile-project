import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Product } from '../models/Product.js';

dotenv.config();

async function seedProducts() {
  const uri =
    process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/textile';
  if (!uri) {
    console.error('MONGODB_URI not set in environment');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const samples = [
    {
      name: 'Traditional Cotton Lungi',
      productType: 'lungi',
      description: 'Comfortable cotton lungi suitable for daily wear.',
      price: 350,
      wholesalePrice: 300,
      gst: 5,
      stock: 100,
      images: [],
      sellingType: 'piece',
      minimumMeters: 10,
      stockThreshold: 10,
      isPublished: true,
    },
    {
      name: 'Premium Silk Lungi',
      productType: 'lungi',
      description: 'Luxurious silk lungi with smooth finish.',
      price: 1200,
      wholesalePrice: 1000,
      gst: 5,
      stock: 50,
      images: [],
      sellingType: 'piece',
      minimumMeters: 10,
      stockThreshold: 10,
      isPublished: true,
    },
    {
      name: 'Pure Cotton Fabric',
      productType: 'cotton',
      description: 'High quality pure cotton fabric by meter.',
      price: 150,
      wholesalePrice: 120,
      gst: 5,
      stock: 200,
      images: [],
      sellingType: 'meter',
      minimumMeters: 10,
      stockThreshold: 10,
      cottonMaterial: 'pure_cotton',
      isPublished: true,
    },
    {
      name: 'Gadaa Traditional',
      productType: 'gadaa',
      description: 'Traditional gada with elaborate designs.',
      price: 500,
      wholesalePrice: 420,
      gst: 5,
      stock: 80,
      images: [],
      sellingType: 'piece',
      minimumMeters: 10,
      stockThreshold: 10,
      isPublished: true,
    },
    {
      name: 'Wholesale Fabric Roll',
      productType: 'wholesale',
      description: 'Bulk wholesale fabric rolls for businesses.',
      price: 120,
      wholesalePrice: 100,
      gst: 5,
      stock: 500,
      images: [],
      sellingType: 'meter',
      minimumMeters: 50,
      stockThreshold: 20,
      isPublished: true,
    },
  ];

  for (const p of samples) {
    const exists = await Product.findOne({ name: p.name });
    if (!exists) {
      const prod = new Product(p);
      await prod.save();
      console.log(`created sample product ${p.name}`);
    } else {
      console.log(`product ${p.name} already exists, skipping`);
    }
  }

  console.log('Sample products seeded successfully');
  process.exit(0);
}

seedProducts().catch((e) => {
  console.error('error seeding products', e);
  process.exit(1);
});

