
import { Request, Response, NextFunction } from 'express';
import { Company } from '../models/Company.js';
import { ApiResponse } from '../types/api.js';
import { NotFoundError, ConflictError } from '../errors/AppError.js';
import { RegisterCompanyInput } from '../schemas/company.js';
import { 
  createCompanyVerifiedNotification, 
  createCompanyRejectedNotification,
  notifyAdminCompanyVerified 
} from './notificationController.js';

export async function registerCompany(
  req: Request<{}, {}, RegisterCompanyInput>,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.userId;

    // Check if user already has a company
    if (userId) {
      const existingUserCompany = await Company.findOne({ user: userId });
      if (existingUserCompany) {
        throw new ConflictError('You have already registered a company');
      }
    }

    // Check if GST number is already registered
    const existingGST = await Company.findOne({ gstNumber: req.body.gstNumber });
    if (existingGST) {
      throw new ConflictError('GST number already registered');
    }

    const companyData = {
      ...req.body,
      ...(userId && { user: userId }),
      status: 'pending' as const,
    };

    const company = new Company(companyData);
    await company.save();

    const response: ApiResponse = {
      success: true,
      data: company,
      message: 'Company registered successfully. Pending verification.',
      timestamp: new Date().toISOString(),
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function updateCompanyStatus(
  req: Request<{ id: string }, {}, { status: string; rejectionReason?: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const { status, rejectionReason } = req.body;
    const updateData: any = { status };

    if (status === 'approved') {
      updateData.verifiedAt = new Date();
    }

    if (status === 'rejected' && rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }

    const company = await Company.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('user', 'firstName lastName email');

    if (!company) {
      throw new NotFoundError('Company not found');
    }

    // Send notifications
    if (status === 'approved' && company.user) {
      // Notify the company owner
      await createCompanyVerifiedNotification(
        company._id.toString(),
        (company.user as any)._id,
        company.companyName
      );
      // Notify admin
      await notifyAdminCompanyVerified(
        company._id.toString(),
        company.companyName,
        'Manager'
      );
    } else if (status === 'rejected' && company.user) {
      // Notify the company owner about rejection
      await createCompanyRejectedNotification(
        company._id.toString(),
        (company.user as any)._id,
        company.companyName,
        rejectionReason || 'Verification failed'
      );
    }

    const response: ApiResponse = {
      success: true,
      data: company,
      message: `Company ${status} successfully`,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function listCompanies(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { status } = req.query;
    const filter: any = {};

    if (status) {
      filter.status = status;
    }

    const companies = await Company.find(filter)
      .populate('user', 'firstName lastName email')
      .lean();

    const response: ApiResponse = {
      success: true,
      data: companies,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompany(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      throw new NotFoundError('User not found');
    }

    const company = await Company.findOne({ user: userId }).lean();

    const response: ApiResponse = {
      success: true,
      data: company,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getCompanyById(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) {
  try {
    const company = await Company.findById(req.params.id)
      .populate('user', 'firstName lastName email phone')
      .lean();

    if (!company) {
      throw new NotFoundError('Company not found');
    }

    const response: ApiResponse = {
      success: true,
      data: company,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function updateCompany(
  req: Request<{ id: string }, {}, Partial<RegisterCompanyInput>>,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.userId;
    const companyId = req.params.id;

    // Find company and verify ownership
    const company = await Company.findById(companyId);
    
    if (!company) {
      throw new NotFoundError('Company not found');
    }

    if (company.user.toString() !== userId) {
      throw new ConflictError('You can only update your own company');
    }

    // Update company data
    const updateData: any = {
      ...req.body,
      status: 'pending', // Reset to pending for re-verification
    };

    const updatedCompany = await Company.findByIdAndUpdate(
      companyId,
      updateData,
      { new: true }
    );

    const response: ApiResponse = {
      success: true,
      data: updatedCompany,
      message: 'Company updated successfully. Pending re-verification.',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

