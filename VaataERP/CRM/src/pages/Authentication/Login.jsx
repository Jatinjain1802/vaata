import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';
import Cookies from 'js-cookie';
import { Link, useNavigate } from 'react-router-dom';

const Login = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loginError, setLoginError] = useState('');

  // 2FA States
  const [is2FA, setIs2FA] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    const savedPassword = localStorage.getItem('rememberedPassword');
    if (savedEmail && savedPassword) {
      setEmail(savedEmail);
      setPassword(savedPassword);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    let existingDeviceId = localStorage.getItem('deviceId');
    if (!existingDeviceId) {
      try {
        existingDeviceId =
          window.crypto && window.crypto.randomUUID
            ? window.crypto.randomUUID()
            : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      } catch {
        existingDeviceId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      }
      localStorage.setItem('deviceId', existingDeviceId);
    }
    setDeviceId(existingDeviceId);
  }, []);

  //  Added missing validation function
  const validateForm = () => {
    let valid = true;

    if (!email) {
      setEmailError('Email is required');
      valid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Invalid email format');
      valid = false;
    } else {
      setEmailError('');
    }

    if (!password) {
      setPasswordError('Password is required');
      valid = false;
    } else if (password.length <= 6) {
      setPasswordError('Password length is atleast 6 characters');
    }
    else {
      setPasswordError('');
    }

    return valid;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setIsLoggingIn(true);
      const res = await axios.post(
        'http://localhost:7000/api/employees/login',
        { email, password },
        { withCredentials: true, headers: { 'x-device-id': deviceId } }
      );

      const data = res.data || {};
      if (data.twoFactorRequired) {
        setIs2FA(true);
        setLoginError('');
        showSuccessToast('OTP sent to your email for verification');
      } else if (data.user && data.user.token) {
        completeLogin(data.user);
      } else {
        showErrorToast('Unexpected response from server');
      }
    } catch (error) {
      console.error('Login error:', error);
      const message = error.response?.data?.message || 'Invalid email or password';
      setLoginError(message);
      showErrorToast(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    if (!totpCode) {
      showErrorToast('Please enter OTP');
      return;
    }
    try {
      setIsVerifying(true);
      const res = await axios.post(
        'http://localhost:7000/api/employees/verify-2fa',
        { email, otp: totpCode },
        { withCredentials: true }
      );
      const user = res.data?.user;
      if (user && user.token) {
        completeLogin(user);
      } else {
        showErrorToast('Unexpected response from server');
      }
    } catch (err) {
      showErrorToast(err.response?.data?.message || '2FA verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const completeLogin = (userData) => {
    setLoginError('');
    localStorage.setItem("data", JSON.stringify(userData));
    // Set cookie explicitly for frontend usage in ProtectedRoute
    if (userData.token) {
      const isProduction = window.location.hostname.includes('geektheo.in');
      Cookies.set('token', userData.token, {
        expires: 7,
        domain: isProduction ? '.geektheo.in' : undefined,
        secure: false,
        sameSite: 'Lax'
      });
    }
    showSuccessToast('Login successful!');
    if (rememberMe) {
      localStorage.setItem('rememberedEmail', email);
      localStorage.setItem('rememberedPassword', password);
    } else {
      localStorage.removeItem('rememberedEmail');
      localStorage.removeItem('rememberedPassword');
    }
    setTimeout(() => navigate('/'), 2000);
  };



  const onEmailChange = (e) => {
    setEmail(e.target.value)
    setEmailError("");
    setLoginError('');
  }


  const onPasswordChange = (e) => {
    setPassword(e.target.value)
    setPasswordError("");
    setLoginError('');
  }

  const togglePasswordVisibility = () => setShowPassword((prev) => !prev);

  // Add this new function for resending OTP
  const handleResendOTP = async () => {
    try {
      const res = await axios.post(
        'http://localhost:7000/api/employees/resend-otp',
        { email },
        { withCredentials: true, headers: { 'x-device-id': deviceId } }
      );

      if (res.data.success) {
        showSuccessToast('OTP resent successfully!');
        setTotpCode(''); // Clear the OTP input
        // Focus on first OTP input
        const firstInput = document.getElementById('otp-0');
        if (firstInput) firstInput.focus();
      } else {
        showErrorToast('Failed to resend OTP');
      }
    } catch (error) {
      console.error('Resend OTP error:', error);
      const message = error.response?.data?.message || 'Failed to resend OTP';
      showErrorToast(message);
    }
  };

  return (
    <>
      <div className="main-wrapper auth-bg">
        <div className="container-fuild">
          <div className="w-100 overflow-hidden position-relative flex-wrap d-block vh-100">
            <div className="row justify-content-center align-items-center vh-100 overflow-auto flex-wrap ">
              <div className="col-lg-4 mx-auto">
                {!is2FA ? (
                  <form onSubmit={handleLogin} className="d-flex justify-content-center align-items-center">
                    <div className="d-flex flex-column justify-content-lg-center p-4 p-lg-0 pb-0 flex-fill">
                      <div className="card border-0 p-lg-3 shadow-lg">
                        <div className="card-body">
                          <div className="mx-auto text-center">
                            <img src="/assets/img/Vaata-logo.png" alt="Logo" />
                          </div>
                          <div className="text-center mb-3">
                            <h5 className="mb-2">Sign In</h5>
                            <p className="mb-0">Please enter your details to access the dashboard</p>
                          </div>
                          <div className="mb-3">
                            <label className="form-label">Email Address</label>
                            <div className="input-group">
                              <span className="input-group-text border-end-0">
                                <i className="isax isax-sms-notification" />
                              </span>
                              <input
                                type="text"
                                value={email}
                                onChange={(e) => onEmailChange(e)}
                                className="form-control border-start-0 ps-0"
                                placeholder="Enter Email Address"
                              />
                            </div>
                            {emailError && <div className="text-danger small">{emailError}</div>}
                          </div>
                          <div className="mb-3">
                            <label className="form-label">Password</label>
                            <div className="pass-group input-group">
                              <span className="input-group-text border-end-0">
                                <i className="isax isax-lock" />
                              </span>
                              <span
                                className={`isax toggle-password ${showPassword ? 'isax-eye' : 'isax-eye-slash'}`}
                                onClick={togglePasswordVisibility}
                              />
                              <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => onPasswordChange(e)}
                                className="pass-inputs form-control border-start-0 ps-0"
                                placeholder="Enter Password"
                              />
                            </div>
                            {passwordError && <div className="text-danger small">{passwordError}</div>}
                          </div>
                          <div className="d-flex align-items-center justify-content-between mb-3">
                            <div className="form-check form-check-md mb-0">
                              <input
                                className="form-check-input"
                                id="remember_me"
                                type="checkbox"
                                checked={rememberMe}
                                onChange={() => setRememberMe(!rememberMe)}
                              />
                              <label htmlFor="remember_me" className="form-check-label mt-0">
                                Remember Me
                              </label>
                            </div>
                            <div className="text-end">
                              <Link className="text-primary" to="/forget-password">Forgot Password?</Link>
                            </div>
                          </div>
                          {loginError && <div className="text-danger mb-2">{loginError}</div>}
                          <div className="mb-1">
                            <button
                              type="submit"
                              disabled={isLoggingIn}
                              className="btn text-white w-100 d-flex align-items-center justify-content-center"
                              style={{ background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)' }}
                            >
                              {isLoggingIn && (
                                <span
                                  className="spinner-border spinner-border-sm me-2"
                                  role="status"
                                  aria-hidden="true"
                                ></span>
                              )}
                              {isLoggingIn ? 'Logging in...' : 'Login'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </form>
                ) : (
                  // ---- Updated 2FA OTP Form ----
                  <form onSubmit={handleVerify2FA} className="d-flex justify-content-center align-items-center">
                    <div className="d-flex flex-column justify-content-lg-center p-4 p-lg-0 pb-0 flex-fill">
                      <div className="card border-0 p-lg-3 shadow-lg rounded-2">
                        <div className="card-body">
                          <div className="mb-3 text-center">
                            <i className="isax isax-tick-circle5 text-success fs-48" />
                          </div>
                          <div className="text-center mb-3">
                            <h5 className="mb-2">Enter OTP</h5>
                            <p className="mb-0">We've sent a 6-digit code to {email}</p>
                          </div>
                          <div className="mb-3">
                            <div className="d-flex justify-content-center gap-2">
                              {Array.from({ length: 6 }).map((_, index) => (
                                <input
                                  key={index}
                                  id={`otp-${index}`}
                                  type="text"
                                  maxLength="1"
                                  value={totpCode[index] || ''}
                                  onChange={(e) => {
                                    const value = e.target.value.replace(/[^0-9]/g, '');
                                    if (value.length <= 1) {
                                      const updatedOtp = totpCode.split('');
                                      updatedOtp[index] = value;
                                      setTotpCode(updatedOtp.join(''));
                                      if (value && index < 5) {
                                        const nextInput = document.getElementById(`otp-${index + 1}`);
                                        if (nextInput) nextInput.focus();
                                      }
                                    }
                                  }}
                                  className="form-control text-center"
                                  style={{ width: '50px', height: '50px' }}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="mb-3 d-flex align-items-center justify-content-between">
                            <p className="mb-0">
                              Didn't receive code?{' '}
                              <button
                                type="button"
                                className="btn btn-link p-0 m-0"
                                disabled={isVerifying}
                                onClick={handleResendOTP}
                              >
                                Resend Code
                              </button>
                            </p>
                          </div>
                          <button
                            type="submit"
                            className="btn text-white w-100"
                            style={{ background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)' }}
                            disabled={isVerifying || totpCode.length !== 6}
                          >
                            {isVerifying ? 'Verifying...' : 'Verify OTP'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
};

export default Login;