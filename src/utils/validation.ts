export const validateEmail = (email: string) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

export const validatePhone = (phone: string) => {
  const re = /^\+?[0-9]{10,15}$/;
  return re.test(phone);
};

export const validatePassword = (password: string) => {
  return password.length >= 6;
};

export const validateLicenseNumber = (license: string, role: string) => {
  if (role === 'doctor') {
    return /^[A-Za-z]{2}\/\d{5}\/\d{4}$/.test(license);
  }
  return true;
};
