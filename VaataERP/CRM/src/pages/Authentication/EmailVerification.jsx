import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const EmailVerification = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(45);
  const [resendDisabled, setResendDisabled] = useState(true);

  useEffect(() => {
    if (location.state?.email) {
      setEmail(location.state.email);
      localStorage.setItem('resetEmail', location.state.email);
      startTimer();
    } else {
      const storedEmail = localStorage.getItem('resetEmail');
      if (storedEmail) {
        setEmail(storedEmail);
        startTimer();
      } else {
        navigate('/forgot-password');
      }
    }
  }, [location, navigate]);

  useEffect(() => {
    let interval;
    if (resendDisabled && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setResendDisabled(false);
    }
    return () => clearInterval(interval);
  }, [timer, resendDisabled]);

  const startTimer = () => {
    setTimer(45);
    setResendDisabled(true);
  };

  const handleOtpChange = (index, value) => {
    if (value.length <= 1 && /^[0-9]*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      if (value && index < 5) {
        const nextInput = document.getElementById(`otp-${index + 1}`);
        if (nextInput) nextInput.focus();
      }
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      showErrorToast('Please enter a 6-digit OTP');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('http://localhost:7000/api/employees/verify-otp', {
        email,
        otp: otpString,
      }, { withCredentials: true });

      if (response.data.message && response.data.message.toLowerCase().includes('otp verified')) {
        showSuccessToast(response.data.message);
        setTimeout(() => {
          navigate('/reset-password', { state: { email, otp: otpString } });
        }, 2000);
      } else {
        showErrorToast(response.data.message || 'Something went wrong');
      }
    } catch (error) {
      showErrorToast(error.response?.data?.message || 'Invalid OTP! Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:7000/api/employees/forgot-password', {
        email,
      }, { withCredentials: true });
      /*if the user comes as a 2fa so use this api end point 
      http://localhost:7000/api/employees/2fa-send*/


      if (response.data.message && response.data.message.toLowerCase().includes('otp sent')) {
        showSuccessToast('New OTP sent successfully!');
        setOtp(['', '', '', '', '', '']);
        startTimer();
      } else {
        showErrorToast(response.data.message || 'Failed to resend OTP');
      }
    } catch (error) {
      showErrorToast(error.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="main-wrapper auth-bg">
        <Toaster position="top-right" />
        <div className="container-fuild">
          <div className="w-100 overflow-hidden position-relative flex-wrap d-block vh-100">
            <div className="row justify-content-center align-items-center vh-100 overflow-auto flex-wrap">
              <div className="col-lg-4 mx-auto">
                <form onSubmit={handleVerifyOtp} className="d-flex justify-content-center align-items-center">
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
                            {otp.map((digit, index) => (
                              <input
                                key={index}
                                id={`otp-${index}`}
                                type="text"
                                maxLength="1"
                                value={digit}
                                onChange={(e) => handleOtpChange(index, e.target.value)}
                                className="form-control text-center"
                                style={{ width: '50px', height: '50px' }}
                                aria-label={`OTP digit ${index + 1}`}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="mb-3 d-flex align-items-center justify-content-between">
                          <p className="mb-0">
                            Didn't receive code?{' '}
                            <button
                              type="button"
                              onClick={handleResendOtp}
                              className="btn btn-link p-0 m-0"
                              disabled={resendDisabled || loading}
                            >
                              Resend Code
                            </button>
                          </p>
                          <span className="text-danger">
                            {resendDisabled ? `00:${timer.toString().padStart(2, '0')}` : ''}
                          </span>
                        </div>
                        <button
                          type="submit"
                          className="btn text-white w-100 d-flex align-items-center justify-content-center"
                          style={{ background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)' }}
                          disabled={loading || otp.join('').length !== 6}
                        >
                          {loading && (
                            <span
                              className="spinner-border spinner-border-sm me-2"
                              role="status"
                              aria-hidden="true"
                            ></span>
                          )}
                          {loading ? 'Verifying...' : 'Verify OTP'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default EmailVerification;
