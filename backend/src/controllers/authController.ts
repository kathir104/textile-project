import { Request, Response, NextFunction } from 'express';
import { User, IUser } from '../models/User.js';
import { generateTokens, verifyRefreshToken } from '../utils/jwt.js';
import {
  RegisterInput,
  LoginInput,
  RefreshTokenInput,
  UpdateProfileInput,
} from '../schemas/auth.js';
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../errors/AppError.js';
import { ApiResponse } from '../types/api.js';

export async function register(
  req: Request<{}, {}, RegisterInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // normalize incoming email (schema already handles most, but double-check)
    let { email, password, firstName, lastName, phone } = req.body as any;
    email = (email as string).trim().toLowerCase();

    console.log('Register attempt for', email);

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.warn('Registration failed – email already registered', email);
      throw new ConflictError('Email already registered');
    }

    // Create new user, default lastName to empty string if missing
    const user = new User({
      email,
      password,
      firstName,
      lastName: lastName || '',
      phone,
    });

    await user.save();
    console.log('User saved to database', user._id.toString());

    // Generate tokens
    const tokens = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    const response: ApiResponse = {
      success: true,
      data: {
        user: user.toJSON(),
        ...tokens,
      },
      message: 'User registered successfully',
      timestamp: new Date().toISOString(),
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Error in register controller:', error);
    next(error);
  }
}

export async function login(
  req: Request<{ role?: string }, {}, LoginInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // normalize email again just in case
    let { email, password } = req.body as any;
    email = (email as string).trim().toLowerCase();
    const requiredRole = req.params.role as IUser['role'] | undefined;

    console.log('Login attempt for', email, 'role:', requiredRole || 'customer');

    // Find user and select password field
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      console.warn('Login failed – invalid credentials for', email);
      throw new UnauthorizedError('Invalid email or password');
    }

    // If no role is specified, only allow 'user' or 'customer' role to login
    // Business users (admin, manager, accountant) must use role-specific endpoints
    if (!requiredRole && user.role !== 'user' && user.role !== 'customer') {
      console.warn('Login failed – business user trying to login without role for', email, 'role:', user.role);
      throw new UnauthorizedError('Please use the appropriate login page for your account type');
    }

    if (requiredRole && ['manager', 'accountant'].includes(requiredRole)) {
      if (!user.isActive) {
        throw new UnauthorizedError('Account deactivated');
      }
      if (user.firstLogin) {
        throw new UnauthorizedError('Please complete first password change');
      }
      if (!user.createdBy) {
        throw new UnauthorizedError('No default account exists. Contact Admin');
      }
    }

    if (requiredRole && user.role !== requiredRole) {
      // user is trying to log in via wrong role endpoint
      console.warn('Login failed – wrong role for', email, 'expected', requiredRole, 'got', user.role);
      throw new UnauthorizedError('Invalid credentials for this role');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    console.log('Login successful for user', email);

    // Generate tokens
    const tokens = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    const response: ApiResponse = {
      success: true,
      data: {
        user: user.toJSON(),
        ...tokens,
      },
      message: 'Login successful',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    console.error('Error in login controller:', error);
    next(error);
  }
}

export async function refreshToken(
  req: Request<{}, {}, RefreshTokenInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { refresh_token } = req.body;

    const payload = verifyRefreshToken(refresh_token);

    const user = await User.findById(payload.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const tokens = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    const response: ApiResponse = {
      success: true,
      data: tokens,
      message: 'Token refreshed successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Not authenticated');
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const response: ApiResponse = {
      success: true,
      data: user.toJSON(),
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(
  req: Request<{}, {}, UpdateProfileInput>,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Not authenticated');
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new NotFoundError('User not found');
    }

    const response: ApiResponse = {
      success: true,
      data: user.toJSON(),
      message: 'Profile updated successfully',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function logout(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Token invalidation would require maintaining a tokenBlacklist in production
    // For now, we'll just send a success response
    const response: ApiResponse = {
      success: true,
      message: 'Logout successful',
      timestamp: new Date().toISOString(),
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
