import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaUserGraduate } from "react-icons/fa6";
const LockScreen = ({ setIsLocked }) => {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Previous path from localStorage
  const lastPath = localStorage.getItem("lastPath") || "/";

  const handleUnlock = (e) => {
    e.preventDefault();

    // Static password check
    if (password === "vaata@1234") {
      setIsLocked(false);
      navigate(lastPath);
    } else {
      alert("Wrong password");
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };
  return (
    <div className="main-wrapper auth-bg">
      <div className="container-fuild">
        <div className="w-100 overflow-hidden position-relative flex-wrap d-block vh-100">
          <div className="row justify-content-center align-items-center vh-100 overflow-auto flex-wrap">
            <div className="col-lg-4 mx-auto">
              <form
                onSubmit={handleUnlock}
                className="d-flex justify-content-center align-items-center"
              >
                <div className="d-flex flex-column justify-content-lg-center p-4 p-lg-0 pb-0 flex-fill">
                  <div className="card border-0 p-lg-3 shadow-lg rounded-2">
                    <div className="card-body">
                      <div className="text-center mb-3">
                        <h5 className="mb-2">Welcome Back!</h5>
                      </div>
                      <div className="text-center mb-3">
                        {/* <span className="avatar avatar-xl rounded-circle flex-shrink-0">
                          <img
                            src="assets/img/users/user-01.jpg"
                            className="rounded-circle"
                            alt="img"
                          />
                        </span> */}
                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, background: "#f0f0f0", borderRadius: "50%" }}>
                          <FaUserGraduate size={40} color="black" />
                        </span>

                      </div>
                      <div className="mb-3">
                        <label className="form-label">Password</label>
                        <div className="pass-group input-group">
                          <span className="input-group-text border-end-0">
                            <i className="isax isax-lock" />
                          </span>
                          <span className={`isax toggle-password ${showPassword ? 'isax-eye' : 'isax-eye-slash'}`} onClick={togglePasswordVisibility} />
                          <input
                            type={showPassword ? "text" : "password"}
                            className="pass-inputs form-control border-start-0 ps-0"
                            placeholder="****************"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="mb-0">
                        <button
                          type="submit"
                          className="btn bg-primary-gradient text-white w-100"
                        >
                          Unlock
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LockScreen;

