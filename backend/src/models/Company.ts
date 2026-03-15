import mongoose, { Document, Schema } from 'mongoose';

export interface ICompany extends Document {
  user: mongoose.Types.ObjectId;
  companyName: string;
  gstNumber: string;
  businessLicense?: string;
  companyAddress?: string;
  contactPerson: string;
  phone: string;
  email: string;
  documents: {
    businessRegistration?: string;
    gstCertificate?: string;
    otherDocuments?: string[];
  };
  status: 'pending' | 'approved' | 'rejected';
  verifiedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const companySchema = new Schema<ICompany>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true, unique: true },
    companyName: { type: String, required: true, trim: true },
    gstNumber: { type: String, required: true, trim: true },
    businessLicense: String,
    companyAddress: String,
    contactPerson: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    documents: {
      businessRegistration: { type: String },
      gstCertificate: { type: String },
      otherDocuments: [{ type: String }],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    verifiedAt: Date,
    rejectionReason: String,
  },
  {
    timestamps: true,
  }
);

export const Company = mongoose.model<ICompany>('Company', companySchema);

