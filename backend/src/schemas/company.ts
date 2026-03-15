
import { z } from 'zod';

export const registerCompanySchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  gstNumber: z.string().min(1, 'GST number is required'),
  businessLicense: z.string().optional(),
  companyAddress: z.string().optional(),
  contactPerson: z.string().min(1, 'Contact person is required'),
  phone: z.string().min(1, 'Phone number is required'),
  email: z.string().email('Invalid email address'),
  documents: z.object({
    businessRegistration: z.string().optional(),
    gstCertificate: z.string().optional(),
    otherDocuments: z.array(z.string()).optional(),
  }).optional(),
});

export const updateCompanyStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
  rejectionReason: z.string().optional(),
});

export type RegisterCompanyInput = z.infer<typeof registerCompanySchema>;
export type UpdateCompanyStatusInput = z.infer<typeof updateCompanyStatusSchema>;

