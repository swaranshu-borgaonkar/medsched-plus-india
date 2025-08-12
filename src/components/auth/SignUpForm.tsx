import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import Spinner from '../common/Spinner';

const SignUpForm = ({ onSuccess }: { onSuccess?: () => void }) => {
  const { signUp } = useAuth();
  const { actualTheme } = useTheme();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    role: 'patient',
    practiceType: '',
    licenseNumber: '',
    companyName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Basic validation
      if (!formData.firstName || !formData.lastName) {
        throw new Error('First name and last name are required');
      }

      if (formData.password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      if (
        (formData.role === 'doctor' ||
          formData.role === 'ayush_practitioner') &&
        !formData.licenseNumber
      ) {
        throw new Error('License number is required for healthcare providers');
      }

      if (formData.role === 'medical_representative' && !formData.companyName) {
        throw new Error('Company name is required for medical representatives');
      }

      const { error } = await signUp(formData.email, formData.password, {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        role: formData.role,
        practiceType: formData.practiceType,
        licenseNumber: formData.licenseNumber,
        companyName: formData.companyName,
      });

      if (error) throw error;

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`max-w-md mx-auto p-8 rounded-lg shadow-md ${
      actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
    }`}>
      <h2 className={`text-2xl font-bold mb-6 ${
        actualTheme === 'dark' ? 'text-white' : 'text-gray-800'
      }`}>Create Account</h2>

      {error && (
        <div className={`mb-4 p-3 border-l-4 border-red-500 ${
          actualTheme === 'dark' 
            ? 'bg-red-900/50 text-red-200' 
            : 'bg-red-100 text-red-700'
        }`}>
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="firstName"
              className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}
            >
              First Name *
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white'
                  : 'border-gray-300 bg-white text-gray-900'
              }`}
              required
            />
          </div>
          <div>
            <label
              htmlFor="lastName"
              className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}
            >
              Last Name *
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white'
                  : 'border-gray-300 bg-white text-gray-900'
              }`}
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="email"
            className={`block text-sm font-medium mb-1 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}
          >
            Email *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              actualTheme === 'dark'
                ? 'border-gray-600 bg-gray-700 text-white'
                : 'border-gray-300 bg-white text-gray-900'
            }`}
            required
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className={`block text-sm font-medium mb-1 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}
          >
            Password *
          </label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              actualTheme === 'dark'
                ? 'border-gray-600 bg-gray-700 text-white'
                : 'border-gray-300 bg-white text-gray-900'
            }`}
            required
            minLength={6}
          />
          <p className={`text-xs mt-1 ${
            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
          }`}>At least 6 characters</p>
        </div>

        <div>
          <label
            htmlFor="phone"
            className={`block text-sm font-medium mb-1 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}
          >
            Phone Number
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              actualTheme === 'dark'
                ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
            }`}
            placeholder="+91 XXXXXXXXXX"
          />
        </div>

        <div>
          <label
            htmlFor="role"
            className={`block text-sm font-medium mb-1 ${
              actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
            }`}
          >
            Role *
          </label>
          <select
            id="role"
            name="role"
            value={formData.role}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              actualTheme === 'dark'
                ? 'border-gray-600 bg-gray-700 text-white'
                : 'border-gray-300 bg-white text-gray-900'
            }`}
            required
          >
            <option value="patient">Patient</option>
            <option value="doctor">Doctor (Allopathic)</option>
            <option value="nurse">Nurse</option>
            <option value="ayush_practitioner">AYUSH Practitioner</option>
            <option value="medical_representative">
              Medical Representative
            </option>
            <option value="admin">Admin</option>
            <option value="receptionist">Receptionist</option>
          </select>
        </div>

        {(formData.role === 'doctor' ||
          formData.role === 'ayush_practitioner') && (
          <div>
            <label
              htmlFor="licenseNumber"
              className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}
            >
              License/Registration Number *
            </label>
            <input
              type="text"
              id="licenseNumber"
              name="licenseNumber"
              value={formData.licenseNumber}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                  : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
              }`}
              required={
                formData.role === 'doctor' ||
                formData.role === 'ayush_practitioner'
              }
              placeholder="e.g., MH/12345/2020"
            />
          </div>
        )}

        {formData.role === 'ayush_practitioner' && (
          <div>
            <label
              htmlFor="practiceType"
              className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}
            >
              AYUSH Practice Type *
            </label>
            <select
              id="practiceType"
              name="practiceType"
              value={formData.practiceType}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white'
                  : 'border-gray-300 bg-white text-gray-900'
              }`}
              required
            >
              <option value="">Select Practice Type</option>
              <option value="Ayurveda">Ayurveda</option>
              <option value="Yoga">Yoga & Naturopathy</option>
              <option value="Unani">Unani</option>
              <option value="Siddha">Siddha</option>
              <option value="Homeopathy">Homeopathy</option>
            </select>
          </div>
        )}

        {formData.role === 'medical_representative' && (
          <div>
            <label
              htmlFor="companyName"
              className={`block text-sm font-medium mb-1 ${
                actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}
            >
              Company Name *
            </label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                actualTheme === 'dark'
                  ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400'
                  : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
              }`}
              required
              placeholder="Pharmaceutical company name"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 flex justify-center items-center"
        >
          {loading ? <Spinner size="small" /> : 'Create Account'}
        </button>
      </form>

      <div className={`mt-4 text-center text-sm ${
        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
      }`}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onSuccess?.()} // Switch to login
          className={`font-medium ${
            actualTheme === 'dark' 
              ? 'text-blue-400 hover:text-blue-300' 
              : 'text-blue-600 hover:text-blue-800'
          }`}
        >
          Sign in instead
        </button>
      </div>
    </div>
  );
};

export default SignUpForm;
