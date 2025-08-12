// Login.tsx - Professional grade login component with modern UI and animations
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import Spinner, { ButtonSpinner } from '../common/Spinner';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { APP_INFO, ROLES, PRACTICE_TYPES, STORAGE_KEYS } from '../../lib/constants';
import type { SignUpData } from '../../types/auth';
import {
  Mail,
  Lock,
  User,
  Phone,
  Building,
  Award,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  Shield,
  Activity,
} from 'lucide-react';

// Modern animated background for healthcare theme

const Login: React.FC = () => {
  const { actualTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('doctor');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [signUpData, setSignUpData] = useState<SignUpData>({
    firstName: '',
    lastName: '',
    phone: '',
    role: 'patient',
    practiceType: '',
    licenseNumber: '',
    companyName: '',
  });

  const { signIn, signUp, resetPassword } = useAuth();

  useEffect(() => {
    const savedEmail = localStorage.getItem(STORAGE_KEYS.REMEMBER_EMAIL);
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');

    console.log('🔐 Login form submitted with role:', selectedRole);

    const { error } = await signIn(email, password, selectedRole);

    if (error) {
      console.error('❌ Login failed:', error.message);
      setError(error.message);
      setLoading(false);
    } else {
      console.log('✅ Login successful, processing...');
      
      if (rememberMe) {
        localStorage.setItem(STORAGE_KEYS.REMEMBER_EMAIL, email);
      } else {
        localStorage.removeItem(STORAGE_KEYS.REMEMBER_EMAIL);
      }
      
      setSuccessMessage('Login successful! Redirecting...');
      
      // Small delay to let auth context update, then set loading false
      setTimeout(() => {
        setLoading(false);
        console.log('🎯 Login component loading set to false');
      }, 100);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!signUpData.firstName || !signUpData.lastName) {
      setError('First name and last name are required');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (
      (signUpData.role === 'doctor' || signUpData.role === 'ayush_practitioner') &&
      !signUpData.licenseNumber
    ) {
      setError('License/Registration number is required for healthcare practitioners');
      return;
    }

    if (signUpData.role === 'ayush_practitioner' && !signUpData.practiceType) {
      setError('Please select your AYUSH practice type');
      return;
    }

    if (signUpData.role === 'medical_representative' && !signUpData.companyName) {
      setError('Company name is required for medical representatives');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    const { error } = await signUp(email, password, signUpData);

    if (error) {
      setError(error.message);
    } else {
      setSuccessMessage('Account created successfully! Please check your email for verification.');
      // Reset form
      setTimeout(() => {
        setIsSignUp(false);
        setSuccessMessage('');
      }, 3000);
    }

    setLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      setError('Please enter your email address');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMessage('');

    const { error } = await resetPassword(email);

    if (error) {
      setError(error.message);
    } else {
      setSuccessMessage('Password reset email sent! Check your inbox.');
      setTimeout(() => {
        setIsForgotPassword(false);
        setSuccessMessage('');
      }, 3000);
    }

    setLoading(false);
  };

  const resetForm = () => {
    setError('');
    setSuccessMessage('');
    setIsSignUp(false);
    setIsForgotPassword(false);
  };

  return (
    <div className={`min-h-screen flex items-center justify-center relative overflow-hidden ${
      actualTheme === 'dark' 
        ? 'bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900' 
        : 'gradient-medical'
    }`}>
      {/* The login screen uses a custom gradient that matches the deep blues of the MedSched+ logo */}
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 max-w-md w-full mx-4">
        {/* App Header */}
        <div className="text-center mb-8 animate-fade-in">
          {/* Display the modern MedHub+ logo */}
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl mb-4 shadow-2xl">
            <span className="text-white font-bold text-2xl">M+</span>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">MedHub+</h1>
          {/* Show the tagline below the app name */}
          <p className={`text-lg font-medium ${
            actualTheme === 'dark' ? 'text-gray-200' : 'text-white/90'
          }`}>आरोग्यम् धनसंपदा</p>
          <div className="mt-3 inline-flex items-center px-3 py-1 bg-green-500/20 backdrop-blur-lg rounded-full">
            <Activity className="w-4 h-4 text-green-300 animate-pulse mr-2" />
            <span className="text-green-300 text-sm font-medium">System Online</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className={`backdrop-blur-lg rounded-3xl shadow-2xl p-8 animate-slide-up ${
          actualTheme === 'dark' 
            ? 'bg-gray-800/95 border border-gray-700' 
            : 'bg-white/95'
        }`}>
          <h2 className={`text-2xl font-bold text-center mb-6 ${
            actualTheme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            {isForgotPassword
              ? '🔑 Reset Password'
              : isSignUp
              ? '✨ Create Account'
              : '👋 Welcome Back'}
          </h2>

          {/* Alert Messages */}
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start animate-shake">
              <AlertCircle className="w-5 h-5 text-red-500 mr-3 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl flex items-start animate-fade-in">
              <CheckCircle className="w-5 h-5 text-green-500 mr-3 flex-shrink-0 mt-0.5" />
              <p className="text-green-700 text-sm">{successMessage}</p>
            </div>
          )}

          {isForgotPassword ? (
            /* Forgot Password Form */
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                }`}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none font-medium"
              >
                {loading ? <Spinner size="sm" color="white" /> : 'Send Reset Email'}
              </button>

              <p className="text-center text-sm text-gray-600">
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Back to Sign In
                </button>
              </p>
            </form>
          ) : (
            /* Sign Up / Sign In Form */
            <form onSubmit={isSignUp ? handleSignUp : handleLogin} className="space-y-4">
              {isSignUp && (
                <>
                  {/* Name Fields */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          value={signUpData.firstName}
                          onChange={(e) =>
                            setSignUpData({ ...signUpData, firstName: e.target.value })
                          }
                          className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="John"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          value={signUpData.lastName}
                          onChange={(e) =>
                            setSignUpData({ ...signUpData, lastName: e.target.value })
                          }
                          className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="Doe"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Phone Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="tel"
                        value={signUpData.phone}
                        onChange={(e) => setSignUpData({ ...signUpData, phone: e.target.value })}
                        className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        placeholder="+91 XXXXX XXXXX"
                      />
                    </div>
                  </div>

                  {/* Role Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <div className="relative">
                      <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <select
                        value={signUpData.role}
                        onChange={(e) => setSignUpData({ ...signUpData, role: e.target.value })}
                        className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none"
                      >
                        <option value={ROLES.PATIENT}>Patient</option>
                        <option value={ROLES.DOCTOR}>Doctor (Allopathic)</option>
                        <option value={ROLES.NURSE}>Nurse</option>
                        <option value={ROLES.AYUSH_PRACTITIONER}>AYUSH Practitioner</option>
                        <option value={ROLES.MEDICAL_REPRESENTATIVE}>Medical Representative</option>
                        <option value={ROLES.ADMIN}>Admin</option>
                        <option value={ROLES.RECEPTIONIST}>Receptionist</option>
                      </select>
                    </div>
                  </div>

                  {/* Conditional Fields */}
                  {signUpData.role === ROLES.AYUSH_PRACTITIONER && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        AYUSH Practice Type
                      </label>
                      <select
                        value={signUpData.practiceType || ''}
                        onChange={(e) =>
                          setSignUpData({ ...signUpData, practiceType: e.target.value })
                        }
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        required
                      >
                        <option value="">Select Practice Type...</option>
                        {PRACTICE_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {(signUpData.role === ROLES.DOCTOR ||
                    signUpData.role === ROLES.AYUSH_PRACTITIONER) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        License/Registration Number
                      </label>
                      <div className="relative">
                        <Award className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          value={signUpData.licenseNumber || ''}
                          onChange={(e) =>
                            setSignUpData({ ...signUpData, licenseNumber: e.target.value })
                          }
                          className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="e.g., MH/12345/2020"
                          required
                        />
                      </div>
                    </div>
                  )}

                  {signUpData.role === ROLES.MEDICAL_REPRESENTATIVE && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Name
                      </label>
                      <div className="relative">
                        <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          value={signUpData.companyName || ''}
                          onChange={(e) =>
                            setSignUpData({ ...signUpData, companyName: e.target.value })
                          }
                          className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          placeholder="Pharmaceutical company"
                          required
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Email Field */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                }`}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="your.email@example.com"
                    required
                  />
                </div>
              </div>

              {/* Role Selection (only for login) */}
              {!isSignUp && (
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                }`}>Login As</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'doctor', label: '👨‍⚕️ Doctor', desc: 'Medical Practitioner' },
                      { value: 'nurse', label: '👩‍⚕️ Nurse', desc: 'Healthcare Professional' },
                      { value: 'admin', label: '👑 Admin', desc: 'System Administrator' },
                      { value: 'patient', label: '👤 Patient', desc: 'Healthcare Consumer' },
                    ].map((role) => (
                      <button
                        key={role.value}
                        type="button"
                        onClick={() => setSelectedRole(role.value)}
                        className={`p-3 border-2 rounded-xl text-left transition-all ${
                          selectedRole === role.value
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300 text-gray-700'
                        }`}
                      >
                        <div className="font-medium text-sm">{role.label}</div>
                        <div className="text-xs text-gray-500">{role.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Password Field */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${
                  actualTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
                }`}>Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              {!isSignUp && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded transition-colors"
                    />
                    <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                      Remember me
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-xl hover:shadow-lg transform hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none font-medium"
              >
                {loading ? (
                  <ButtonSpinner />
                ) : isSignUp ? (
                  '✨ Create Account'
                ) : (
                  '🚀 Sign In'
                )}
              </button>

              {/* Toggle Sign Up/Sign In */}
              <p className="text-center text-sm text-gray-600">
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setError('');
                    setSuccessMessage('');
                  }}
                  className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </button>
              </p>
            </form>
          )}

          {/* Features Section */}
          {!isForgotPassword && !isSignUp && (
            <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-100">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center">
                <Shield className="w-4 h-4 mr-2 text-blue-600" />
                Secure Healthcare Platform
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                <div className="flex items-center">
                  <CheckCircle className="w-3 h-3 text-green-500 mr-1" />
                  <span>HIPAA Compliant</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-3 h-3 text-green-500 mr-1" />
                  <span>End-to-End Encryption</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-3 h-3 text-green-500 mr-1" />
                  <span>Multi-Role Access</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-3 h-3 text-green-500 mr-1" />
                  <span>Real-time Sync</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-white/80 text-sm mt-6">
          Protected by enterprise-grade security • {APP_INFO.VERSION}
        </p>
      </div>

      <style>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
        @keyframes slide-up {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slide-up {
          animation: slide-up 0.5s ease-out;
        }
        @keyframes shake {
          0%, 100% {
            transform: translateX(0);
          }
          10%, 30%, 50%, 70%, 90% {
            transform: translateX(-2px);
          }
          20%, 40%, 60%, 80% {
            transform: translateX(2px);
          }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default Login;
