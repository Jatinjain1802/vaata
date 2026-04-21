import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email) {
      showErrorToast('Please enter your email address');
      return;
    }

    setLoading(true);

    try {


      const response = await axios.post('http://localhost:7000/api/employees/forgot-password', {
        email: email
      }, { withCredentials: true });



      // Show success toast
      showSuccessToast(response.data?.message || 'OTP sent to your email! Please check your inbox.');

      // Navigate to OTP verification page after delay
      setTimeout(() => {

        navigate('/email-verification', { state: { email: email } });
      }, 2500);

    } catch (error) {
      console.error('Forgot password error:', error);
      console.error('Error response:', error.response?.data);

      const errorMessage = error.response?.data?.message || error.message || 'Something went wrong!';
      showErrorToast(errorMessage);
    } finally {
      setLoading(false);
    }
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
                  onSubmit={handleSubmit}
                  className="d-flex justify-content-center align-items-center"
                >
                  <div className="d-flex flex-column justify-content-lg-center p-4 p-lg-0 pb-0 flex-fill">
                    {/* <div className=" mx-auto mb-5 text-center">
                  <img
                    src="assets/img/logo.svg"
                    className="img-fluid"
                    alt="Logo"
                  />
                </div> */}
                    <div className="card border-0 p-lg-3 shadow-lg rounded-2">
                      <div className="card-body">
                        <div className="text-center mb-3">
                          <h5 className="mb-2">Forgot Paassword</h5>
                          <p className="mb-0">
                            No worries, we’ll send you reset instructions
                          </p>
                        </div>
                        <div className="mb-3">
                          <label className="form-label">Email Address</label>
                          <div className="input-group">
                            <span className="input-group-text border-end-0">
                              <i className="isax isax-sms-notification" />
                            </span>
                            <input
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              className="form-control border-start-0 ps-0"
                              placeholder="Enter Email Address"
                              required
                            />
                          </div>
                        </div>

                        <div className="mb-3">
                          <button
                            type="submit"
                            className="btn text-white w-100 d-flex align-items-center justify-content-center"
                            style={{ background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)' }}
                            disabled={loading}
                          >
                            {loading && (
                              <span
                                className="spinner-border spinner-border-sm me-2"
                                role="status"
                                aria-hidden="true"
                              ></span>
                            )}
                            {loading ? 'Sending...' : 'Send OTP'}
                          </button>
                        </div>
                        <div className="text-center">
                          <h6 className="fw-normal fs-14 text-dark mb-0">
                            Return to
                            <a href="/login" className="hover-a">
                              {" "}
                              Sign In
                            </a>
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
      <Toaster position="top-right" />
    </>

  )
}

export default ForgotPassword