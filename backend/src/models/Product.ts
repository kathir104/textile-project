import mongoose, { Document, Schema } from 'mongoose';

// Product type (category)
export type ProductType = 'lungi' | 'cotton' | 'gadaa' | 'fabric' | 'wholesale';

// Selling type - piece or meter. piece is default for most products, meter used for fabrics/wholesale
export type SellingType = 'piece' | 'meter';

// Cotton material types
export type CottonMaterial = 'pure_cotton' | 'organic_cotton' | 'blended_cotton' | 'cotton_polyester' | 'khadi';

// Product Variant Interface
export interface IProductVariant {
  _id?: mongoose.Types.ObjectId;
  color: string;
  colorCode?: string;
  images: string[];
  stock: number;
  price: number;
  sku?: string;
}

// Product interface
export interface IProduct extends Document {
  name: string;
  description: string;
  price: number;
  wholesalePrice?: number;
  gst: number;
  productType: ProductType;
  sellingType: SellingType;
  minimumMeters: number;
  images?: string[];
  stock: number;
  stockThreshold: number; // Minimum level for low stock alert

  sku?: string;
  rating: number;
  reviews: number;
  createdAt: Date;
  updatedAt: Date;
  
  // Variant support
  hasVariants: boolean;
  variants?: IProductVariant[];
  
  // Cotton-specific fields
  cottonMaterial?: CottonMaterial;
  cottonMaterialPrices?: Record<CottonMaterial, number>;
  availableColors?: string[];
  allowCustomDesign?: boolean;
  
  // Visibility control
  isPublished: boolean;
  
  // Tracking
  updatedBy?: {
    userId: mongoose.Types.ObjectId;
    role: string;
    name: string;
    timestamp: Date;
  };
}

// Cotton material labels for display
export const cottonMaterialLabels: Record<CottonMaterial, string> = {
  pure_cotton: 'Pure Cotton',
  organic_cotton: 'Organic Cotton',
  blended_cotton: 'Blended Cotton',
  cotton_polyester: 'Cotton-Polyester',
  khadi: 'Khadi',
};

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    wholesalePrice: {
      type: Number,
      min: 0,
      default: 0,
    },
    gst: {
      type: Number,
      default: 5,
      min: 0,
      max: 28,
    },
    productType: {
      type: String,
      required: true,
      index: true,
      enum: ['lungi', 'cotton', 'gadaa', 'fabric', 'wholesale'],
    },

    sellingType: {
      type: String,
      required: true,
      default: 'piece',
      enum: ['piece', 'meter'],
      index: true,
    },
    // Minimum meters required for wholesale orders
    minimumMeters: {
      type: Number,
      default: 10,
      min: 1,
    },
    images: {
      type: [String],
      default: [],
    },
    stock: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    stockThreshold: {
      type: Number,
      default: 10,
      min: 0,
    },
    sku: {
      type: String,
      unique: true,
      sparse: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Variant support
    hasVariants: {
      type: Boolean,
      default: false,
      index: true,
    },
    variants: [
      {
        color: { type: String, required: true },
        colorCode: String,
        images: [String],
        stock: { type: Number, default: 0, min: 0 },
        price: { type: Number, default: 0, min: 0 },
        sku: String,
      },
    ],
    // Cotton-specific fields
    cottonMaterial: {
      type: String,
      enum: ['pure_cotton', 'organic_cotton', 'blended_cotton', 'cotton_polyester', 'khadi'],
    },
    cottonMaterialPrices: {
      type: Map,
      of: Number,
    },
    availableColors: [String],
    allowCustomDesign: {
      type: Boolean,
      default: false,
    },
    // Visibility control
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    // Tracking
    updatedBy: {
      userId: { type: Schema.Types.ObjectId, ref: 'User' },
      role: String,
      name: String,
      timestamp: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Create text index for search
productSchema.index({ name: 'text', description: 'text' });

export const Product = mongoose.model<IProduct>('Product', productSchema);

