import mongoose, { Document, Schema } from 'mongoose';

export interface IInvoiceItem {
  product: mongoose.Types.ObjectId;
  name: string;
  type: string;
  quantity: number;
  price: number;
  customization?: {
    material?: string;
    color?: string;
    pattern?: string;
    customImage?: string;
    notes?: string;
  };
}

// Customer billing details for retail orders
export interface ICustomerBillingDetails {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
}

// Company billing details for wholesale orders
export interface ICompanyBillingDetails {
  companyName: string;
  gstNumber: string;
  companyAddress: string;
  contactPerson: string;
  phone: string;
  email: string;
}

// GST details
export interface IGSTDetails {
  cgst: number;
  sgst: number;
  igst: number;
  totalGST: number;
  gstRate: number;
}

export interface IInvoice extends Document {
  invoiceId: string;
  order: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  company?: mongoose.Types.ObjectId;
  items: IInvoiceItem[];
  subtotal: number;
  gst: number;
  totalAmount: number;
  isWholesale: boolean;
  // Customer/Company billing details
  customerDetails?: ICustomerBillingDetails;
  companyDetails?: ICompanyBillingDetails;
  // GST details
  gstDetails?: IGSTDetails;
  // Payment tracking
  paymentMethod?: string;
  paymentStatus: 'pending' | 'paid' | 'partial' | 'unpaid';
  amountPaid?: number;
  paymentDate?: Date;
  generatedAt: Date;
}

const invoiceItemSchema = new Schema<IInvoiceItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    type: String,
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
    customization: Schema.Types.Mixed,
  },
  { _id: false }
);

const customerBillingSchema = new Schema<ICustomerBillingDetails>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  { _id: false }
);

const companyBillingSchema = new Schema<ICompanyBillingDetails>(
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

const gstSchema = new Schema<IGSTDetails>(
  {
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    totalGST: { type: Number, default: 0 },
    gstRate: { type: Number, default: 0 },
  },
  { _id: false }
);

const invoiceSchema = new Schema<IInvoice>(
  {
    invoiceId: { type: String, required: true, unique: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: Schema.Types.ObjectId, ref: 'Company' },
    items: { type: [invoiceItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    gst: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    isWholesale: { type: Boolean, default: false },
    customerDetails: customerBillingSchema,
    companyDetails: companyBillingSchema,
    gstDetails: gstSchema,
    paymentMethod: String,
    paymentStatus: { 
      type: String, 
      enum: ['pending', 'paid', 'partial', 'unpaid'], 
      default: 'pending' 
    },
    amountPaid: { type: Number, default: 0 },
    paymentDate: Date,
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Invoice = mongoose.model<IInvoice>('Invoice', invoiceSchema);

