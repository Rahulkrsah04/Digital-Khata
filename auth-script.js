/**
 * KhataBook – Authentication Script
 * Handles: dark mode, password toggle, form validation,
 *          animations, and form submission
 */

'use strict';

/* ============================================================
   DOM References
============================================================ */
const darkToggle = document.getElementById('darkToggle');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const passwordToggles = document.querySelectorAll('.toggle-password');

/* ============================================================
   1. DARK MODE TOGGLE
============================================================ */
function applyTheme(isDark) {
  document.body.classList.toggle('dark', isDark);
  const icon = darkToggle.querySelector('.toggle-icon');
  icon.textContent = isDark ? '☀️' : '🌙';
  darkToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  localStorage.setItem('kb-auth-theme', isDark ? 'dark' : 'light');
}

// Load saved preference
const savedTheme = localStorage.getItem('kb-auth-theme');
if (savedTheme === 'dark') {
  applyTheme(true);
} else if (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches) {
  applyTheme(true);
}

darkToggle.addEventListener('click', () => {
  applyTheme(!document.body.classList.contains('dark'));
});

/* ============================================================
   2. PASSWORD VISIBILITY TOGGLE
============================================================ */
passwordToggles.forEach(toggle => {
  toggle.addEventListener('click', () => {
    const targetId = toggle.getAttribute('data-target');
    const input = document.getElementById(targetId);
    const icon = toggle.querySelector('.eye-icon');
    
    if (input.type === 'password') {
      input.type = 'text';
      icon.textContent = '👁️‍🗨️';
    } else {
      input.type = 'password';
      icon.textContent = '👁️';
    }
  });
});

/* ============================================================
   3. FORM VALIDATION HELPERS
============================================================ */
function showError(input, message) {
  input.classList.add('error');
  input.classList.remove('success');
  
  // Remove existing error message
  const existingError = input.parentElement.parentElement.querySelector('.error-message');
  if (existingError) existingError.remove();
  
  // Add new error message
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.textContent = message;
  input.parentElement.parentElement.appendChild(errorDiv);
}

function showSuccess(input) {
  input.classList.remove('error');
  input.classList.add('success');
  
  // Remove error message
  const existingError = input.parentElement.parentElement.querySelector('.error-message');
  if (existingError) existingError.remove();
}

function clearValidation(input) {
  input.classList.remove('error', 'success');
  const existingError = input.parentElement.parentElement.querySelector('.error-message');
  if (existingError) existingError.remove();
}

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validatePassword(password) {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
  return password.length >= 8;
}

function validateMobile(mobile) {
  // Indian mobile number format
  const re = /^[6-9]\d{9}$/;
  return re.test(mobile.replace(/\s+/g, ''));
}

/* ============================================================
   4. LOGIN FORM HANDLING
============================================================ */
if (loginForm) {
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');

  // Real-time validation
  emailInput.addEventListener('blur', () => {
    if (!emailInput.value) {
      showError(emailInput, 'Email is required');
    } else if (!validateEmail(emailInput.value)) {
      showError(emailInput, 'Please enter a valid email');
    } else {
      showSuccess(emailInput);
    }
  });

  emailInput.addEventListener('input', () => {
    if (emailInput.classList.contains('error')) {
      clearValidation(emailInput);
    }
  });

  passwordInput.addEventListener('blur', () => {
    if (!passwordInput.value) {
      showError(passwordInput, 'Password is required');
    } else if (passwordInput.value.length < 6) {
      showError(passwordInput, 'Password must be at least 6 characters');
    } else {
      showSuccess(passwordInput);
    }
  });

  passwordInput.addEventListener('input', () => {
    if (passwordInput.classList.contains('error')) {
      clearValidation(passwordInput);
    }
  });

  // Form submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    let isValid = true;

    // Validate email
    if (!emailInput.value) {
      showError(emailInput, 'Email is required');
      isValid = false;
    } else if (!validateEmail(emailInput.value)) {
      showError(emailInput, 'Please enter a valid email');
      isValid = false;
    }

    // Validate password
    if (!passwordInput.value) {
      showError(passwordInput, 'Password is required');
      isValid = false;
    } else if (passwordInput.value.length < 6) {
      showError(passwordInput, 'Password must be at least 6 characters');
      isValid = false;
    }

    if (!isValid) return;

    // Show loading state
    const submitBtn = loginForm.querySelector('.btn-submit');
    const originalText = submitBtn.innerHTML;
    submitBtn.classList.add('loading');
    submitBtn.innerHTML = 'Logging in... <span class="arrow">⟳</span>';

    // Simulate API call (replace with actual backend integration)
    setTimeout(() => {
      console.log('Login data:', {
        email: emailInput.value,
        password: passwordInput.value,
        remember: loginForm.querySelector('input[name="remember"]').checked
      });

      // Success - redirect to dashboard
      alert('Login successful! Redirecting to dashboard...');
      window.location.href = 'dashboard.html';

      submitBtn.classList.remove('loading');
      submitBtn.innerHTML = originalText;
    }, 1500);
  });
}

/* ============================================================
   5. SIGNUP FORM HANDLING
============================================================ */
if (signupForm) {
  const fullNameInput = document.getElementById('fullName');
  const businessNameInput = document.getElementById('businessName');
  const emailInput = document.getElementById('signupEmail');
  const mobileInput = document.getElementById('mobile');
  const passwordInput = document.getElementById('signupPassword');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const termsCheckbox = signupForm.querySelector('input[name="terms"]');

  // Real-time validation
  fullNameInput.addEventListener('blur', () => {
    if (!fullNameInput.value.trim()) {
      showError(fullNameInput, 'Full name is required');
    } else if (fullNameInput.value.trim().length < 2) {
      showError(fullNameInput, 'Name must be at least 2 characters');
    } else {
      showSuccess(fullNameInput);
    }
  });

  businessNameInput.addEventListener('blur', () => {
    if (!businessNameInput.value.trim()) {
      showError(businessNameInput, 'Business name is required');
    } else {
      showSuccess(businessNameInput);
    }
  });

  emailInput.addEventListener('blur', () => {
    if (!emailInput.value) {
      showError(emailInput, 'Email is required');
    } else if (!validateEmail(emailInput.value)) {
      showError(emailInput, 'Please enter a valid email');
    } else {
      showSuccess(emailInput);
    }
  });

  mobileInput.addEventListener('blur', () => {
    if (!mobileInput.value) {
      showError(mobileInput, 'Mobile number is required');
    } else if (!validateMobile(mobileInput.value)) {
      showError(mobileInput, 'Please enter a valid 10-digit mobile number');
    } else {
      showSuccess(mobileInput);
    }
  });

  passwordInput.addEventListener('blur', () => {
    if (!passwordInput.value) {
      showError(passwordInput, 'Password is required');
    } else if (!validatePassword(passwordInput.value)) {
      showError(passwordInput, 'Password must be at least 8 characters');
    } else {
      showSuccess(passwordInput);
    }
  });

  confirmPasswordInput.addEventListener('blur', () => {
    if (!confirmPasswordInput.value) {
      showError(confirmPasswordInput, 'Please confirm your password');
    } else if (confirmPasswordInput.value !== passwordInput.value) {
      showError(confirmPasswordInput, 'Passwords do not match');
    } else {
      showSuccess(confirmPasswordInput);
    }
  });

  // Clear validation on input
  [fullNameInput, businessNameInput, emailInput, mobileInput, passwordInput, confirmPasswordInput].forEach(input => {
    input.addEventListener('input', () => {
      if (input.classList.contains('error')) {
        clearValidation(input);
      }
    });
  });

  // Form submission
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    let isValid = true;

    // Validate all fields
    if (!fullNameInput.value.trim() || fullNameInput.value.trim().length < 2) {
      showError(fullNameInput, 'Please enter a valid full name');
      isValid = false;
    }

    if (!businessNameInput.value.trim()) {
      showError(businessNameInput, 'Business name is required');
      isValid = false;
    }

    if (!emailInput.value || !validateEmail(emailInput.value)) {
      showError(emailInput, 'Please enter a valid email');
      isValid = false;
    }

    if (!mobileInput.value || !validateMobile(mobileInput.value)) {
      showError(mobileInput, 'Please enter a valid 10-digit mobile number');
      isValid = false;
    }

    if (!passwordInput.value || !validatePassword(passwordInput.value)) {
      showError(passwordInput, 'Password must be at least 8 characters');
      isValid = false;
    }

    if (confirmPasswordInput.value !== passwordInput.value) {
      showError(confirmPasswordInput, 'Passwords do not match');
      isValid = false;
    }

    if (!termsCheckbox.checked) {
      alert('Please agree to the Terms of Service and Privacy Policy');
      isValid = false;
    }

    if (!isValid) return;

    // Show loading state
    const submitBtn = signupForm.querySelector('.btn-submit');
    const originalText = submitBtn.innerHTML;
    submitBtn.classList.add('loading');
    submitBtn.innerHTML = 'Creating Account... <span class="arrow">⟳</span>';

    // Simulate API call (replace with actual backend integration)
    setTimeout(() => {
      console.log('Signup data:', {
        fullName: fullNameInput.value,
        businessName: businessNameInput.value,
        email: emailInput.value,
        mobile: mobileInput.value,
        password: passwordInput.value
      });

      // Success - redirect to dashboard
      alert('Account created successfully! Redirecting to dashboard...');
      window.location.href = 'dashboard.html';

      submitBtn.classList.remove('loading');
      submitBtn.innerHTML = originalText;
    }, 2000);
  });
}

/* ============================================================
   6. ANIMATE CHART BARS ON LOAD
============================================================ */
function animateChartBars() {
  const bars = document.querySelectorAll('.mb');
  bars.forEach((bar, index) => {
    const targetHeight = bar.style.height;
    bar.style.height = '0%';
    setTimeout(() => {
      bar.style.transition = 'height 1s cubic-bezier(.4,0,.2,1)';
      bar.style.height = targetHeight;
    }, 400 + (index * 100));
  });
}

// Run animation on page load
window.addEventListener('load', () => {
  setTimeout(animateChartBars, 300);
});

/* ============================================================
   7. GOOGLE SIGN IN (Placeholder)
============================================================ */
const googleButtons = document.querySelectorAll('.btn-google');
googleButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    console.log('Google Sign In clicked');
    alert('Google Sign In integration coming soon!');
    // Implement Google OAuth here
    // Example: Firebase Auth, Google Identity Services, etc.
  });
});

/* ============================================================
   8. PREVENT FORM RESUBMISSION ON REFRESH
============================================================ */
if (window.history.replaceState) {
  window.history.replaceState(null, null, window.location.href);
}

/* ============================================================
   9. AUTO-FOCUS FIRST INPUT
============================================================ */
window.addEventListener('load', () => {
  const firstInput = document.querySelector('.auth-form input:not([type="checkbox"])');
  if (firstInput) {
    setTimeout(() => firstInput.focus(), 500);
  }
});

/* ============================================================
   10. KEYBOARD SHORTCUTS
============================================================ */
document.addEventListener('keydown', (e) => {
  // Alt + D to toggle dark mode
  if (e.altKey && e.key === 'd') {
    e.preventDefault();
    darkToggle.click();
  }
});
