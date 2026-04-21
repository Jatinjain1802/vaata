import React, { useState } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function EmployeeCreatedCard({ formData, roleOptions, createdEmployeeId, onCreateAnother, onToggleDetailsForm }) {
  const [copied, setCopied] = useState(false);


  const roleLabel =
    roleOptions?.find((opt) => opt.value === formData.role)?.label ||
    formData.role;

  const credentialText = `Hello ${formData.name},

Your account has been created.

Email: ${formData.email}
Password: ${formData.password}
Employee ID: ${createdEmployeeId}
Role: ${roleLabel}

Please change the password after first login.

Regards,
Vaata Team
`;

  const copyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(credentialText);
      toast.success("Credentials copied to clipboard!", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    } catch (err) {
      toast.error("Failed to copy credentials!", {
        position: "top-right",
        autoClose: 2000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
  };


  return (
    <div className="col-12">
      <div className="card shadow-lg border-0">
        <div className="card-header d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center mb-2">
            <i className="isax isax-tick-circle fs-3 text-success me-3"></i>
            <div>
              <h5 className="mb-1 cust-head-crd">Employee Created Successfully</h5>
              <small className="text-muted ">
                Details below — share credentials quickly
              </small>
            </div>
          </div>

        </div>

        <div className="card-body p-0">
          <div className="row">
            <div className="col-12">
              <div className="card shadow-sm  mb-3">
                <div className="card-header bg-cust-vaata text-white fw-semibold">
                  Employee Details
                </div>
                <div className="card-body">
                  <div className="row gy-3">

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-security-user fs-cust-icon text-danger me-2"></i>
                      <div>
                        <small className="text-muted d-block">Employee ID</small>
                        <span className="fw-semibold text-black">{createdEmployeeId}</span>
                      </div>
                    </div>



                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-people5 fs-cust-icon text-primary me-2"></i>
                      <div>
                        <small className="text-black d-block">Name</small>
                        <span className="fw-semibold text-black">{formData.name}</span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-sms fs-cust-icon text-danger me-2"></i>
                      <div>
                        <small className="text-black d-block">Email</small>
                        <span className="fw-semibold text-black text-break">{formData.email}</span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-key fs-cust-icon text-warning me-2"></i>
                      <div>
                        <small className="text-black d-block">Password</small>
                        <span className="fw-semibold text-black">{formData.password}</span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-call fs-cust-icon text-success me-2"></i>
                      <div>
                        <small className="text-black d-block">Phone</small>
                        <span className="fw-semibold text-black">{formData.mobile}</span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-security-user fs-cust-icon text-info me-2"></i>
                      <div>
                        <small className="text-black d-block">Role</small>
                        <span className="fw-semibold text-black">{roleLabel}</span>
                      </div>
                    </div>

                  </div>
                </div>
              </div>


              <div className="d-flex gap-2">
                <button
                  className={`btn btn-outline-secondary btn-hover-orange ${copied ? "btn-success" : ""
                    }`}
                  onClick={copyCredentials}
                >
                  <i className="isax isax-copy me-1"></i>
                  {copied ? "Copied ✓" : "Copy Credentials"}
                </button>

                <button
                  className="btn btn-outline-primary btn-hover-orange"
                  onClick={onToggleDetailsForm}
                >
                  <i className="isax isax-document-text me-1"></i>
                  Add Employee Details
                </button>

                <button
                  className="btn btn-outline-primary btn-hover-orange"
                  onClick={onCreateAnother}
                >
                  <i className="isax isax-add-circle me-1"></i>
                  Create Another Employee
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EmployeeCreatedCard;
