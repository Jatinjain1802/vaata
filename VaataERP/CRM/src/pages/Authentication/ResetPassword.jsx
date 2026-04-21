import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const ResetPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Add validation states
  const [newPasswordError, setNewPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  useEffect(() => {
    if (location.state?.email && location.state?.otp) {
      setEmail(location.state.email);
      setOtp(location.state.otp);
      localStorage.setItem('resetEmail', location.state.email);
      localStorage.setItem('resetOtp', location.state.otp);
      localStorage.setItem('otpTimestamp', Date.now().toString());
    } else {
      const storedEmail = localStorage.getItem('resetEmail');
      const storedOtp = localStorage.getItem('resetOtp');
      const otpTimestamp = localStorage.getItem('otpTimestamp');
      if (storedEmail && storedOtp && otpTimestamp) {
        if (Date.now() - parseInt(otpTimestamp) > 10 * 60 * 1000) {
          showErrorToast('OTP has expired. Please request a new one.');
          localStorage.clear();
          navigate('/email-verification');
        } else {
          setEmail(storedEmail); 4
          setOtp(storedOtp);
        }
      } else {
        showErrorToast('No valid email or OTP found. Please verify your email first.');
        navigate('/email-verification');
      }
    }
  }, [location, navigate]);

  // Add password validation function
  const validateNewPassword = (password) => {
    if (!password) {
      setNewPasswordError('');
      return false;
    }
    if (password.length < 6) {
      setNewPasswordError('Password must be at least 6 characters');
      return false;
    }
    setNewPasswordError('');
    return true;
  };

  // Add confirm password validation function
  const validateConfirmPassword = (confirmPass) => {
    if (!confirmPass) {
      setConfirmPasswordError('');
      return false;
    }
    if (newPassword && confirmPass !== newPassword) {
      setConfirmPasswordError('Passwords do not match');
      return false;
    }
    setConfirmPasswordError('');
    return true;
  };

  // Update password change handlers
  const handleNewPasswordChange = (e) => {
    const value = e.target.value;
    setNewPassword(value);
    validateNewPassword(value);
    // Also validate confirm password when new password changes
    if (confirmPassword) {
      validateConfirmPassword(confirmPassword);
    }
  };

  const handleConfirmPasswordChange = (e) => {
    const value = e.target.value;
    setConfirmPassword(value);
    validateConfirmPassword(value);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!otp || otp.length !== 6 || isNaN(otp)) {
      showErrorToast('Invalid OTP format. Please request a new OTP.');
      localStorage.clear();
      navigate('/email-verification');
      return;
    }

    // Validate passwords before submission
    const isNewPasswordValid = validateNewPassword(newPassword);
    const isConfirmPasswordValid = validateConfirmPassword(confirmPassword);

    if (!isNewPasswordValid || !isConfirmPasswordValid) {
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      showErrorToast('Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      showErrorToast('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('http://localhost:7000/api/employees/reset-password', {
        email,
        otp,
        newPassword,
      });

      const message = response.data.message?.toLowerCase() || '';

      // Flexible success check
      if (
        response.data.success === true ||
        message.includes('reset') ||
        message.includes('updated') ||
        message.includes('success')
      ) {
        showSuccessToast('Your new password has been successfully saved!');
        localStorage.clear();
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 2500);
      } else {
        showErrorToast(response.data.message || 'Something went wrong.');
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Password reset failed. Please try again.';
      showErrorToast(errorMessage);

      if (errorMessage.toLowerCase().includes('invalid otp') || errorMessage.toLowerCase().includes('otp has expired')) {
        localStorage.clear();
        navigate('/email-verification');
      }
    } finally {
      setLoading(false);
    }
  };

  // Toggle functions
  const toggleNewPasswordVisibility = () => {
    setShowNewPassword((prev) => !prev);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword((prev) => !prev);
  };

  return (
    <>
      {/* Begin Wrapper */}
      <div className="main-wrapper auth-bg">


        {/* Start Content */}
        <div className="container-fuild">
          <div className="w-100 overflow-hidden position-relative flex-wrap d-block vh-100">
            {/* start row */}
            <div className="row justify-content-center align-items-center vh-100 overflow-auto flex-wrap ">
              <div className="col-lg-4 mx-auto">
                <form
                  onSubmit={handleResetPassword}
                  className="d-flex justify-content-center align-items-center"
                >
                  <div className="d-flex flex-column justify-content-lg-center p-4 p-lg-0 pb-0 flex-fill">

                    <div className="card border-0 p-lg-3 shadow-lg rounded-2">
                      <div className="card-body">
                        <div className="text-center mb-3">
                          <h5 className="mb-2">Reset Password</h5>
                          <p className="mb-0">Enter new password</p>
                        </div>
                        {/* New Password */}
                        <div className="mb-3">
                          <label className="form-label">New Password</label>
                          <div className="pass-group input-group">
                            <span className="input-group-text border-end-0">
                              <i className="isax isax-lock" />
                            </span>
                            <span
                              className={`isax toggle-password ${showNewPassword ? 'isax-eye' : 'isax-eye-slash'}`}
                              onClick={toggleNewPasswordVisibility}
                              style={{ cursor: 'pointer' }}
                            />
                            <input
                              type={showNewPassword ? 'text' : 'password'}
                              value={newPassword}
                              onChange={handleNewPasswordChange}
                              className="pass-input form-control border-start-0 ps-0"
                              placeholder="****************"
                            />
                          </div>
                          {/* Password validation error message - styled like success message */}
                          {newPasswordError && (
                            <div className="alert alert-danger mt-2 mb-0" style={{ fontSize: '14px', padding: '8px 12px' }}>
                              {newPasswordError}
                            </div>
                          )}
                        </div>
                        {/* Confirm Password */}
                        <div className="mb-3">
                          <label className="form-label">Confirm Password</label>
                          <div className="pass-group input-group">
                            <span className="input-group-text border-end-0">
                              <i className="isax isax-lock" />
                            </span>
                            <span
                              className={`isax toggle-password ${showConfirmPassword ? 'isax-eye' : 'isax-eye-slash'}`}
                              onClick={toggleConfirmPasswordVisibility}
                              style={{ cursor: 'pointer' }}
                            />
                            <input
                              type={showConfirmPassword ? 'text' : 'password'}
                              className="pass-input form-control border-start-0 ps-0"
                              placeholder="****************"
                              value={confirmPassword}
                              onChange={handleConfirmPasswordChange}
                            />
                          </div>
                          {/* Confirm password validation error message - styled like success message */}
                          {confirmPasswordError && (
                            <div className="alert alert-danger mt-2 mb-0" style={{ fontSize: '14px', padding: '8px 12px' }}>
                              {confirmPasswordError}
                            </div>
                          )}
                        </div>
                        {/* Submit Button */}
                        <div className="mb-3">
                          <button
                            type="submit"
                            className="btn text-white w-100"
                            style={{ background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)' }}
                            disabled={loading || !newPassword || !confirmPassword || newPasswordError || confirmPasswordError}
                          >
                            {loading ? 'Resetting...' : 'Reset Password'}
                          </button>
                        </div>
                        <div className="text-center">
                          <h6 className="fw-normal fs-14 text-dark mb-0">
                            Return to
                            <Link to="/login" className="hover-a">
                              Sign In
                            </Link>
                          </h6>
                        </div>
                      </div>
                      {/* end card body */}
                    </div>
                    {/* end card */}
                  </div>
                </form>
              </div>
              {/* end col */}
            </div>
            {/* end row */}
          </div>
        </div>
        {/* End Content */}
      </div>
      {/* End Wrapper */}
    </>
  )
}

export default ResetPassword