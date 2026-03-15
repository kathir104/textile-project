import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';
import { ValidationError } from '../errors/AppError.js';

export function validateRequest(schema: ZodSchema) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = schema.parse({
        ...req.body,
        ...req.query,
        ...req.params,
      });

      // Replace request body with validated data
      req.body = data;

      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(error);
      }
      next(new ValidationError('Invalid request data'));
    }
  };
}

export function validateBody(schema: ZodSchema) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = schema.parse(req.body);
      req.body = data;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(error);
      }
      next(new ValidationError('Invalid request body'));
    }
  };
}

export function validateQuery(schema: ZodSchema) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = schema.parse(req.query);
      req.query = data as any;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(error);
      }
      next(new ValidationError('Invalid query parameters'));
    }
  };
}
