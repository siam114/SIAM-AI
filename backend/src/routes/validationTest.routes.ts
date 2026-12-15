import { Request, Response, Router } from 'express';
import { strictLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  LoginInput,
  loginSchema,
  RegisterInput,
  registerSchema,
} from '../validators/auth.validator.js';

/**
 * TEMPORARY VALIDATION TEST ROUTES
 *
 * Purpose: Isolates request validation verification for Task 03 before real
 * authentication and database models are implemented.
 *
 * Removal / Replacement Guide:
 * 1. Delete `src/routes/validationTest.routes.ts`.
 * 2. Remove the `validationTestRouter` import and `app.use('/api/v1/validation-test', ...)`
 *    registration from `src/server.ts`.
 * 3. Reuse `registerSchema`, `loginSchema`, and `validate` in the real auth routes.
 */
const validationTestRouter = Router();

validationTestRouter.use(strictLimiter);

validationTestRouter.post(
  '/register',
  validate({ body: registerSchema }),
  (req: Request<Record<string, never>, unknown, RegisterInput>, res: Response): void => {
    res.status(200).json({
      success: true,
      message: 'Registration payload is valid',
      data: {
        name: req.body.name,
        email: req.body.email,
      },
    });
  }
);

validationTestRouter.post(
  '/login',
  validate({ body: loginSchema }),
  (req: Request<Record<string, never>, unknown, LoginInput>, res: Response): void => {
    res.status(200).json({
      success: true,
      message: 'Login payload is valid',
      data: {
        email: req.body.email,
      },
    });
  }
);

export default validationTestRouter;
