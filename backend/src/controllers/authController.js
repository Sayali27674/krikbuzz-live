import {
  signupService,
  loginService,
  getMeService,
  checkAdminService,
} from '../services/authService.js';
import { signupSchema, loginSchema } from '../validators/authValidator.js';
import { AppError } from '../utils/errors.js';

export const signup = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    // Validate input
    const validated = signupSchema.parse({ email, password, name });

    // Create user and get token
    const result = await signupService(validated.email, validated.password, validated.name);

    res.status(201).json({
      success: true,
      message: 'Signup successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate input
    const validated = loginSchema.parse({ email, password });

    // Authenticate user
    const result = await loginService(validated.email, validated.password);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const user = await getMeService(userId);

    res.status(200).json({
      success: true,
      message: 'User fetched successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const checkAdmin = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const result = await checkAdminService(userId);

    res.status(200).json({
      success: true,
      message: 'Admin check completed',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
