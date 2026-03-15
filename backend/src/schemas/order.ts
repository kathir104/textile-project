
import { z } from 'zod';

const customizationSchema = z.object({
  material: z.string().optional(),
  color: z.string().optional(),
  pattern: z.string().optional(),
  customImage: z.string().optional(),
  notes: z.string().optional(),
});


const itemSchema = z.object({
  product: z.string().length(24),
  // Meter-based ordering (replaces quantity for wholesale)
  meters: z.number().min(0.5, 'Minimum order is 0.5 meters'),
  pricePerMeter: z.number().min(0),
  totalPrice: z.number().min(0),
  customization: customizationSchema.optional(),
});


// Customer details schema for billing (retail orders)
const customerDetailsSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  phone: z.string().min(1, 'Phone number is required'),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  pincode: z.string().min(1, 'Pincode is required'),
  email: z.string().email('Invalid email address'),
});

// Company details schema for billing (wholesale orders)
const companyDetailsSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  gstNumber: z.string().min(1, 'GST number is required'),
  companyAddress: z.string().min(1, 'Company address is required'),
  contactPerson: z.string().min(1, 'Contact person is required'),
  phone: z.string().min(1, 'Phone number is required'),
  email: z.string().email('Invalid email address'),
});

export const createOrderSchema = z.object({
  items: z.array(itemSchema).min(1),
  isWholesale: z.boolean().optional().default(false),
  companyId: z.string().length(24).optional(),
  totalAmount: z.number().min(0),
  customerDetails: customerDetailsSchema.optional(),
  companyDetails: companyDetailsSchema.optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'approved',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
  ]),
  rejectionReason: z.string().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

