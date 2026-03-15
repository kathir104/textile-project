import { z } from 'zod';

// Product types (categories)
export const productTypes = ['lungi', 'cotton', 'gadaa', 'fabric', 'wholesale'] as const;
export type ProductType = typeof productTypes[number];

// Selling type - meter only for wholesale
// Selling type - can be by piece or by meter (meter is default for wholesale)
export const sellingTypes = ['piece', 'meter'] as const;
export type SellingType = typeof sellingTypes[number];

// Cotton material types
export const cottonMaterials = ['pure_cotton', 'organic_cotton', 'blended_cotton', 'cotton_polyester', 'khadi'] as const;
export type CottonMaterial = typeof cottonMaterials[number];

// Variant schema
export const productVariantSchema = z.object({
  color: z.string().min(1, 'Color is required'),
  colorCode: z.string().optional(),
  images: z.array(z.string().url('Invalid image URL')).default([]),
  stock: z.number().int().min(0, 'Stock cannot be negative').default(0),
  price: z.number().min(0, 'Price cannot be negative'),
  sku: z.string().optional(),
});

// Cotton material prices schema
const cottonMaterialPricesSchema = z.object({
  pure_cotton: z.number().min(0).optional(),
  organic_cotton: z.number().min(0).optional(),
  blended_cotton: z.number().min(0).optional(),
  cotton_polyester: z.number().min(0).optional(),
  khadi: z.number().min(0).optional(),
}).optional();

export const createProductSchema = z.object({
  name: z.string().min(3, 'Product name must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  price: z.number().positive('Price must be greater than 0'),
  wholesalePrice: z.number().min(0).optional(),
  gst: z.number().min(0).max(28).default(5),
  productType: z.enum(productTypes),
  sellingType: z.enum(sellingTypes).default('piece'),
  // Minimum meters required for wholesale orders (only applies when sellingType is meter)
  minimumMeters: z.number().min(1, 'Minimum order must be at least 1 meter').default(10),
  images: z.array(z.string().url('Invalid image URL')).optional(),
    stock: z.number().int().min(0, 'Stock cannot be negative').default(0),
    stockThreshold: z.number().int().min(0, 'Threshold cannot be negative').default(10),
  sku: z.string().optional(),
  
  // Variant support
  hasVariants: z.boolean().optional().default(false),
  variants: z.array(productVariantSchema).optional(),
  
  // Cotton-specific fields
  cottonMaterial: z.enum(cottonMaterials).optional(),
  cottonMaterialPrices: cottonMaterialPricesSchema,
  availableColors: z.array(z.string()).optional(),
  allowCustomDesign: z.boolean().optional().default(false),
  
  // Visibility control
  isPublished: z.boolean().default(true),
});

export const updateProductSchema = createProductSchema.partial();

export const queryProductsSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional().default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('10'),
  productType: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['name', 'price', 'createdAt']).optional().default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  color: z.string().optional(),
  cottonMaterial: z.enum(cottonMaterials).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  published: z.enum(['true', 'false']).optional(), // Optional client filter
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type QueryProductsInput = z.infer<typeof queryProductsSchema>;
export type ProductVariant = z.infer<typeof productVariantSchema>;

