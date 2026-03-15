import { Request, Response, NextFunction } from 'express';
import { User, IUser } from '../models/User.js';
import { hashPassword } from '../utils/password.js';
import { ConflictError, NotFoundError, UnauthorizedError, BadRequestError } from '../errors/AppError.js';
import { ApiResponse } from '../types/api.js';

// Removed default password - admin sets manually

export async function createStaff(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    console.log('createStaff called', {
      body: req.body,
      user: req.user,
      isAdmin: req.user?.role === 'admin'
    });

    const { firstName, lastName, email, phone, role, password } = req.body;
    const adminId = req.user?.userId;

    console.log('Parsed params:', { firstName, lastName, email, phone, role, password: '[HIDDEN]', adminId });

    if (!adminId) {
      throw new UnauthorizedError('Admin ID not found in token');
    }

    // Validate role
    if (!role || !['manager', 'accountant'].includes(role)) {
      console.log('Invalid role:', role);
      throw new UnauthorizedError('Invalid role. Must be manager or accountant');
    }

    // Check password provided
    if (!password || password.length < 8) {
      console.log('Invalid password:', password?.length);
      throw new UnauthorizedError('Password must be provided and at least 8 characters');
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log('Email exists:', email);
      throw new ConflictError('Email already registered');
    }

    console.log('Creating new User with adminId:', adminId);

    // Create staff user with provided password
    const staff = new User({
      firstName,
      lastName: lastName || '',
      email: email.toLowerCase(),
      phone,
      role,
      password,
      createdBy: adminId,
      firstLogin: false,
      isActive: true,
    });

    console.log('About to save staff');
    await staff.save();
    console.log('Staff saved successfully:', staff._id);

    const response: ApiResponse = {
      success: true,
      data: staff.toJSON(),
      message: `${role} created successfully with provided password`,
      timestamp: new Date().toISOString(),
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('createStaff error:', error);
    next(error);
  }
}

export async function getStaffList(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { role, isActive = 'true' } = req.query;

    const query: any = { role: { $in: ['manager', 'accountant'] } };
    
    if (role) {
      query.role = role;
    }
    
    query.isActive = isActive === 'true';

    const staff = await User.find(query)
      .select('-password')
      .populate('createdBy', 'firstName email')
      .sort({ createdAt: -1 });

    const response: ApiResponse = {
      success: true,
      data: {
        staff,
        total: staff.length,
      },
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching staff:', error);
    next(error);
  }
}

export async function toggleStaffStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { staffId } = req.params;
    const { isActive } = req.body;

    const staff = await User.findById(staffId);
    
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }

    if (staff.role === 'admin') {
      throw new UnauthorizedError('Cannot modify admin status');
    }

    staff.isActive = isActive;
    await staff.save();

    const response: ApiResponse = {
      success: true,
      data: staff.toJSON(),
      message: `Staff member ${isActive ? 'activated' : 'deactivated'} successfully`,
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error toggling staff status:', error);
    next(error);
  }
}

export async function updateStaff(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { staffId } = req.params;
    const { firstName, lastName, phone, role, isActive } = req.body;

    const staff = await User.findById(staffId);
    
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }

    if (staff.role === 'admin') {
      throw new UnauthorizedError('Cannot modify admin');
    }

    // Validate role if provided
    if (role && !['manager', 'accountant'].includes(role)) {
      throw new BadRequestError('Invalid role. Must be manager or accountant');
    }

    // Update fields
    if (firstName !== undefined) staff.firstName = firstName;
    if (lastName !== undefined) staff.lastName = lastName || '';
    if (phone !== undefined) staff.phone = phone;
    if (role !== undefined) staff.role = role;
    if (isActive !== undefined) staff.isActive = isActive;

    await staff.save();

    const response: ApiResponse = {
      success: true,
      data: staff.toJSON(),
      message: 'Staff member updated successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error updating staff:', error);
    next(error);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?.userId;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      throw new UnauthorizedError('New passwords do not match');
    }

    // Get user with password
    const user = await User.findById(userId).select('+password');
    
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Verify old password
    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    user.firstLogin = false;
    await user.save();

    const response: ApiResponse = {
      success: true,
      message: 'Password changed successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error changing password:', error);
    next(error);
  }
}

// Soft-delete staff member
export async function deleteStaff(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    console.log('deleteStaff called for staffId:', req.params.staffId, 'user:', req.user);
    const { staffId } = req.params;
    const adminId = req.user?.userId;

    const staff = await User.findById(staffId);
    
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }

    if (staff.role === 'admin') {
      throw new UnauthorizedError('Cannot delete admin');
    }

    // Soft delete: set inactive and add deletedAt
    staff.isActive = false;
    (staff as any).deletedAt = new Date(); // Add deletedAt field
    await staff.save();

    console.log('Staff soft-deleted:', staffId);

    const response: ApiResponse = {
      success: true,
      data: staff.toJSON(),
      message: 'Staff member soft-deleted successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error deleting staff:', error);
    next(error);
  }
}

