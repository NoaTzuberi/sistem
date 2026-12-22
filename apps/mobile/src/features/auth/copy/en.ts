import type { CopyShape } from '@sistem/shared';
import type { he } from './he';

export const en: CopyShape<typeof he> = {
  // PLACEHOLDER English of the approved Hebrew tagline.
  tagline: 'Your workout. Your pace. Your coach.',
  loginTitle: 'Log In',
  registerTitle: 'Create Account',
  forgotTitle: 'Forgot Password',
  resetTitle: 'Reset Password',
  name: 'Name',
  namePlaceholder: 'Your full name',
  email: 'Email',
  password: 'Password',
  passwordPlaceholder: 'Enter your password',
  newPasswordPlaceholder: 'At least 8 characters',
  confirmPassword: 'Confirm password',
  confirmPasswordPlaceholder: 'Enter the password again',
  passwordVisible: 'Hide password',
  passwordHidden: 'Show password',
  passwordsMatch: 'Passwords match ✓',
  passwordsMismatch: 'Passwords do not match',
  forgotLink: 'Forgot password?',
  forgotShort: 'Forgot?',
  loginButton: 'Log In',
  rememberMe: 'Remember me', // DRAFT
  rememberMeHint: 'Stay signed in for 90 days from your last visit', // DRAFT
  registerButton: 'Create Account',
  noAccount: "Don't have an account?",
  registerLink: 'Register',
  socialDivider: 'or',
  continueWithGoogle: 'Continue with Google',
  continueWithApple: 'Continue with Apple',
  // PLACEHOLDER English of the owner's Hebrew line.
  coachDashboardLink: 'Coach? Go to the dashboard',
  haveAccount: 'Already have an account?',
  loginLink: 'Log In',
  forgotIntro: "Enter the email on your account and we'll send you a link to reset your password.",
  sendResetLink: 'Send Reset Link',
  backToLogin: 'Back to Log In',
  resetSentTitle: 'Check your email', // DRAFT
  passwordUpdated: 'Password updated', // DRAFT
  resetLinkInvalid: 'This reset link is missing or invalid. Request a new one to continue.',
  requestNewLink: 'Request a new link',
  newPassword: 'New Password',
  resetButton: 'Reset Password',
  loginFailed: 'Login failed. Please try again.',
  registerFailed: 'Registration failed. Please try again.',
  somethingWrong: 'Something went wrong. Please try again.',
  emailTaken: 'There is already an account with this email', // DRAFT
  emailTakenLogin: 'Log in', // DRAFT
  errors: {
    nameRequired: 'Name is required.',
    emailInvalid: 'Enter a valid email address.',
    passwordTooShort: 'Password must be at least {min} characters.',
    passwordRequired: 'Password is required.',
    passwordsDiffer: 'Passwords do not match.',
  },
};
