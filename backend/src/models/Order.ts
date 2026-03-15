
import mongoose, { Document, Schema } from 'mongoose';

export interface ICustomization {
  material?: string;
  color?: string;
  pattern?: string;
  customImage?: string;
  notes?: string;
}


export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  quantity: number;
  price: number;
  customization?: ICustomization;
}


// Customer billing details interface
export interface ICustomerDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  email: string;
}

// Company billing details for wholesale orders
export interface ICompanyDetails {
  companyName: string;
  gstNumber: string;
  companyAddress: string;
  contactPerson: string;
  phone: string;
  email: string;
}

// GST calculation details
export interface IGSTDetails {
  cgst: number;
  sgst: number;
  igst: number;
  totalGST: number;
}

export interface IOrder extends Document {
  user: mongoose.Types.ObjectId;
  company?: mongoose.Types.ObjectId; // for wholesale orders
  items: IOrderItem[];
  totalAmount: number;
  status:
    | 'pending'
    | 'approved'
    | 'processing'
    | 'shipped'
    | 'delivered'
    | 'cancelled';
  isWholesale: boolean;
  payment?: mongoose.Types.ObjectId;
  paymentId?: string;
  paymentMethod?: 'razorpay' | 'stripe' | 'cod';
  paymentStatus?: 'pending' | 'paid' | 'failed';
  amountPaid?: number;
  invoiceId?: string;
  // Customer billing details (retail orders)
  customerDetails?: ICustomerDetails;
  // Company billing details (wholesale orders)
  companyDetails?: ICompanyDetails;
  createdAt: Date;
  updatedAt: Date;
}

const customizationSchema = new Schema<ICustomization>(
  {
    material: String,
    color: String,
    pattern: String,
    customImage: String,
    notes: String,
  },
  { _id: false }
);


const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    customization: customizationSchema,
  },
  { _id: false }
);


const customerDetailsSchema = new Schema<ICustomerDetails>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    pincode: { type: String, required: true },
    email: { type: String, required: true },
  },
  { _id: false }
);

const companyDetailsSchema = new Schema<ICompanyDetails>(
  {
    companyName: { type: String, required: true },
    gstNumber: { type: String, required: true },
    companyAddress: { type: String, required: true },
    contactPerson: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: Schema.Types.ObjectId, ref: 'Company' },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        'pending',
        'approved',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
      ],
      default: 'pending',
    },
    isWholesale: { type: Boolean, default: false },
    payment: { type: Schema.Types.ObjectId, ref: 'Payment' },
    paymentId: { type: String },
    paymentMethod: { type: String, enum: ['razorpay', 'stripe', 'cod'] },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    amountPaid: { type: Number, default: 0 },
    invoiceId: { type: String },
    customerDetails: customerDetailsSchema,
    companyDetails: companyDetailsSchema,
  },
  {
    timestamps: true,
  }
);

export const Order = mongoose.model<IOrder>('Order', orderSchema);

