import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { UnauthorizedError } from '../errors/AppError.js';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'customer' | 'user' | 'admin' | 'accountant' | 'manager';
}

export interface JWTToken {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

/**
 * Generate access and refresh tokens
 */
export function generateTokens(payload: TokenPayload): JWTToken {
  const access_token = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expire,
  });

  const refresh_token = jwt.sign(
    { userId: payload.userId },
    config.jwt.refresh_secret,
    {
      expiresIn: config.jwt.refresh_expire,
    }
  );

  // Extract expires_in from access token
  const decoded = jwt.decode(access_token) as any;
  const expires_in = decoded.exp! - decoded.iat!;

  return {
    access_token,
    refresh_token,
    expires_in,
  };
}

/**
 * Verify access token
 */
export function verifyAccessToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid token');
    }
    throw error;
  }
}

/**
 * Verify refresh token
 */
export function verifyRefreshToken(token: string): Pick<TokenPayload, 'userId'> {
  try {
    const decoded = jwt.verify(token, config.jwt.refresh_secret) as Pick<
      TokenPayload,
      'userId'
    >;
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Refresh token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid refresh token');
    }
    throw error;
  }
}

/**
 * Decode token without verification (for inspection)
 */
export function decodeToken(token: string): any {
  return jwt.decode(token);
}
