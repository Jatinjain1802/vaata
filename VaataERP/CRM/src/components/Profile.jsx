import React, { useEffect } from "react";
export default function Profilee() {

   
  return (
    <div className="page-wrapper">
      {/* Start Container */}
      <div className="content content-two">
        {/* Start Row */}
        <div className="row justify-content-center">
          <div className="col-lg-10">
            <div className="mb-3 border-bottom pb-3">
              <h6 className="mb-0">Profile</h6>
            </div>

            <div className="card mb-0">
              <div className="card-body">
                {/* General Info */}
                <div className="d-flex align-items-center mb-3">
                  <span className="bg-dark avatar avatar-sm me-2 flex-shrink-0">
                    <i className="isax isax-info-circle fs-14" />
                  </span>
                  <h6 className="fs-16 fw-semibold mb-0">General Information</h6>
                </div>

                <form>
                  {/* Profile Image */}
                  <div className="mb-3">
                    <span className="text-gray-9 fw-bold mb-2 d-flex">
                      Profile Image
                    </span>
                    <div className="d-flex align-items-center">
                      <div className="avatar avatar-xxl border border-dashed bg-light me-3 flex-shrink-0">
                        <div className="position-relative d-flex align-items-center">
                          <img
                            src="assets/img/users/user-01.jpg"
                            className="avatar avatar-xl"
                            alt="User"
                          />
                          <a
                            href="#"
                            className="rounded-trash trash-top d-flex align-items-center justify-content-center"
                          >
                            <i className="isax isax-trash" />
                          </a>
                        </div>
                      </div>
                      <div className="d-inline-flex flex-column align-items-start">
                        <div className="drag-upload-btn btn btn-sm btn-primary position-relative mb-2">
                          <i className="isax isax-image me-1" />
                          Upload Image
                          <input type="file" className="form-control image-sign" />
                        </div>
                        <span className="text-gray-9 fs-12">
                          JPG or PNG format, not exceeding 5MB.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* General Info Inputs */}
                  <div className="border-bottom mb-3 pb-2">
                    <div className="row gx-3">
                      {[
                        { label: "Name", required: true },
                        { label: "Email", required: true },
                        { label: "Mobile Number", required: true }
                      ].map((field, idx) => (
                        <div className="col-lg-4 col-md-6" key={idx}>
                          <div className="mb-3">
                            <label className="form-label">
                              {field.label}
                              {field.required && <span className="text-danger"> *</span>}
                            </label>
                            <input type="text" className="form-control" />
                          </div>
                        </div>
                      ))}

                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">Gender</label>
                          <Select2Initializer/>
                          <select className="select form-control">
                            <option>Select</option>
                            <option>Male</option>
                            <option>Female</option>
                          </select>
                        </div>
                      </div>

                      <div className="col-lg-4 col-md-6">
                        <div className="mb-3">
                          <label className="form-label">DOB</label>
                          <div className="input-group position-relative mb-3">
                            <input
                              type="text"
                              className="form-control datetimepicker rounded-end"
                              placeholder="25 Mar 2025"
                            />
                            <span className="input-icon-addon fs-16 text-gray-9">
                              <i className="isax isax-calendar-2" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Address Info */}
                  <div className="border-bottom mb-3">
                    <div className="d-flex align-items-center mb-3">
                      <span className="bg-dark avatar avatar-sm me-2 flex-shrink-0">
                        <i className="isax isax-info-circle fs-14" />
                      </span>
                      <h6 className="fs-16 fw-semibold mb-0">Address Information</h6>
                    </div>

                    <div className="row gx-3">
                      <div className="col-lg-12">
                        <div className="mb-3">
                          <label className="form-label">Address</label>
                          <input type="text" className="form-control" />
                        </div>
                      </div>

                      {[
                        { label: "Country", options: ["United States", "Canada", "UK", "Germany", "France"] },
                        { label: "State", options: ["California", "Ontario", "Bavaria", "Wellington", "Le-de-France"] },
                        { label: "City", required: true, options: ["Los Angeles", "Toronto", "London", "Munich", "Sydney"] },
                        { label: "Postal Code", required: true, isInput: true }
                      ].map((field, idx) => (
                        <div className="col-md-6" key={idx}>
                          <div className="mb-3">
                            <label className="form-label">
                              {field.label}
                              {field.required && <span className="text-danger ms-1">*</span>}
                            </label>
                            {field.isInput ? (
                              <input type="text" className="form-control" />
                            ) : (
                              <select className="select form-control">
                                <option>Select</option>
                                {field.options.map((opt, i) => (
                                  <option key={i}>{opt}</option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="d-flex align-items-center justify-content-between">
                    <button type="button" className="btn btn-outline-white">
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          {/* End col */}
        </div>
        {/* End Row */}
      </div>

      {/* Footer */}
      <div className="footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top">
        <p className="text-dark mb-0">
          © {new Date().getFullYear()} <a href="#" className="link-primary">Vaata</a>, All Rights Reserved
        </p>
        <p className="text-dark">Developed by geek theory</p>
      </div>
    </div>
  );
}
