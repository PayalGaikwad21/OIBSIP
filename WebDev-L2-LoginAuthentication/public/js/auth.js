(function () {
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const formAlert = document.getElementById('form-alert');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  function showAlert(message, type) {
    if (!formAlert) return;
    formAlert.textContent = message;
    formAlert.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
  }

  function clearAlert() {
    if (!formAlert) return;
    formAlert.textContent = '';
    formAlert.className = 'alert hidden';
  }

  function setFieldError(fieldId, message) {
    const input = document.getElementById(fieldId);
    const errorEl = document.getElementById(`${fieldId}-error`);
    if (input) {
      input.classList.toggle('input-invalid', Boolean(message));
    }
    if (errorEl) {
      errorEl.textContent = message || '';
    }
  }

  function clearAllFieldErrors(fieldIds) {
    fieldIds.forEach((id) => setFieldError(id, ''));
  }

  function setLoadingState(isLoading, defaultLabel) {
    const submitBtn = document.getElementById('submit-btn');
    if (!submitBtn) return;
    const labelEl = submitBtn.querySelector('.btn-label');
    const spinnerEl = submitBtn.querySelector('.btn-spinner');

    submitBtn.disabled = isLoading;
    if (labelEl) {
      labelEl.textContent = isLoading ? 'Please wait...' : defaultLabel;
    }
    if (spinnerEl) {
      spinnerEl.classList.toggle('hidden', !isLoading);
    }
  }

  // Accessible password visibility toggles
  document.querySelectorAll('.toggle-password').forEach((button) => {
    button.addEventListener('click', () => {
      const targetId = button.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;

      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(isHidden));
      button.setAttribute(
        'aria-label',
        isHidden
          ? `Hide ${targetId === 'confirmPassword' ? 'confirm password' : 'password'}`
          : `Show ${targetId === 'confirmPassword' ? 'confirm password' : 'password'}`
      );

      const eyeIcon = button.querySelector('.icon-eye');
      const eyeOffIcon = button.querySelector('.icon-eye-off');
      if (eyeIcon && eyeOffIcon) {
        eyeIcon.classList.toggle('hidden', isHidden);
        eyeOffIcon.classList.toggle('hidden', !isHidden);
      }
    });
  });

  // Live password policy feedback on registration page
  const passwordInput = document.getElementById('password');
  const rulesContainer = document.getElementById('password-rules');
  if (passwordInput && rulesContainer) {
    const updatePasswordRules = (value) => {
      const checks = {
        length: value.length >= 8 && value.length <= 72,
        uppercase: /[A-Z]/.test(value),
        lowercase: /[a-z]/.test(value),
        number: /\d/.test(value),
        special: /[^A-Za-z0-9\s]/.test(value)
      };

      Object.entries(checks).forEach(([rule, met]) => {
        const item = rulesContainer.querySelector(`[data-rule="${rule}"]`);
        if (item) {
          item.classList.toggle('met', met);
        }
      });
    };

    passwordInput.addEventListener('input', (event) => {
      updatePasswordRules(event.target.value);
    });
  }

  // Login Form Handling
  if (loginForm) {
    const fieldIds = ['email', 'password'];

    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAlert();
      clearAllFieldErrors(fieldIds);

      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;

      let hasError = false;
      if (!email) {
        setFieldError('email', 'Email address is required.');
        hasError = true;
      } else if (!EMAIL_REGEX.test(email)) {
        setFieldError('email', 'Please enter a valid email address.');
        hasError = true;
      }

      if (!password) {
        setFieldError('password', 'Password is required.');
        hasError = true;
      }

      if (hasError) return;

      setLoadingState(true, 'Sign In');
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          if (data.errors) {
            Object.entries(data.errors).forEach(([field, msg]) => setFieldError(field, msg));
          }
          showAlert(data.message || 'Unable to sign in. Please try again.', 'error');
          setLoadingState(false, 'Sign In');
          return;
        }

        showAlert(data.message || 'Sign in successful!', 'success');
        window.location.replace(data.redirectTo || '/dashboard');
      } catch (_err) {
        showAlert('Network error. Please verify the server is running and try again.', 'error');
        setLoadingState(false, 'Sign In');
      }
    });
  }

  // Registration Form Handling
  if (registerForm) {
    const fieldIds = ['fullName', 'email', 'password', 'confirmPassword'];

    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAlert();
      clearAllFieldErrors(fieldIds);

      const fullName = document.getElementById('fullName').value.trim();
      const email = document.getElementById('email').value.trim().toLowerCase();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;

      let hasError = false;

      if (!fullName) {
        setFieldError('fullName', 'Full name is required.');
        hasError = true;
      } else if (fullName.length < 2 || fullName.length > 100) {
        setFieldError('fullName', 'Full name must be between 2 and 100 characters.');
        hasError = true;
      }

      if (!email) {
        setFieldError('email', 'Email address is required.');
        hasError = true;
      } else if (!EMAIL_REGEX.test(email)) {
        setFieldError('email', 'Please enter a valid email address.');
        hasError = true;
      }

      if (!password) {
        setFieldError('password', 'Password is required.');
        hasError = true;
      } else if (
        password.length < 8 ||
        password.length > 72 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/\d/.test(password) ||
        !/[^A-Za-z0-9\s]/.test(password)
      ) {
        setFieldError(
          'password',
          'Password must be 8–72 characters and meet all complexity rules.'
        );
        hasError = true;
      }

      if (!confirmPassword) {
        setFieldError('confirmPassword', 'Please confirm your password.');
        hasError = true;
      } else if (password !== confirmPassword) {
        setFieldError('confirmPassword', 'Passwords do not match.');
        hasError = true;
      }

      if (hasError) return;

      setLoadingState(true, 'Create Account');
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ fullName, email, password, confirmPassword })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          if (data.errors) {
            Object.entries(data.errors).forEach(([field, msg]) => setFieldError(field, msg));
          }
          showAlert(data.message || 'Registration failed. Please check your details.', 'error');
          setLoadingState(false, 'Create Account');
          return;
        }

        showAlert(data.message || 'Account created successfully! Redirecting...', 'success');
        registerForm.reset();
        setTimeout(() => {
          window.location.replace('/');
        }, 1200);
      } catch (_err) {
        showAlert('Network error. Please verify the server is running and try again.', 'error');
        setLoadingState(false, 'Create Account');
      }
    });
  }
})();
