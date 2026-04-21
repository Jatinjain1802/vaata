// import React from 'react'

// const ProfileSetting = () => {
//   return (
//     <div>ProfileSetting</div>
//   )
// }

// export default ProfileSetting



import React from "react";
import { Link } from "react-router-dom";

const ProfileSetting = () => {
  return (
    <div className="row settings-wrapper d-flex">
      {/* Sidebar Start */}
      <div className="col-xl-3 col-lg-4">
        <div className="card settings-card">
          <div className="card-header">
            <h6 className="mb-0">Settings</h6>
          </div>
          <div className="card-body">
            <div className="sidebars settings-sidebar">
              <div className="sidebar-inner">
                <div className="sidebar-menu p-0">
                  <ul>
                    <li className="submenu-open">
                      <ul>
                        {/* General Settings */}
                        <li className="submenu">
                          <a href="#" className="active subdrop">
                            <i className="isax isax-setting-2 fs-18"></i>
                            <span className="fs-14 fw-medium ms-2">
                              General Settings
                            </span>
                            <span className="isax isax-arrow-down-1 arrow-menu ms-auto"></span>
                          </a>
                          <ul>
                            <li>
                              <Link to="/settings/account">Account Settings</Link>
                            </li>
                            <li>
                              <Link to="/settings/security">Security</Link>
                            </li>
                            <li>
                              <Link to="/mainSidebar/billing">Plans & Billing</Link>
                            </li>
                            <li>
                              <Link to="/mainSidebar/notifications">Notifications</Link>
                            </li>
                            <li>
                              <Link to="/mainSidebar/integrations">Integrations</Link>
                            </li>
                          </ul>
                        </li>

                        {/* Website Settings */}
                        <li className="submenu">
                          <a href="#">
                            <i className="isax isax-global fs-18"></i>
                            <span className="fs-14 fw-medium ms-2">
                              Website Settings
                            </span>
                            <span className="isax isax-arrow-down-1 arrow-menu ms-auto"></span>
                          </a>
                          <ul>
                            <li>
                              <Link to="/settings/company">Company Settings</Link>
                            </li>
                            <li>
                              <Link to="/settings/localization">Localization</Link>
                            </li>
                            <li>
                              <Link to="/settings/prefixes">Prefixes</Link>
                            </li>
                            <li>
                              <Link to="/settings/preference">Preference</Link>
                            </li>
                            <li>
                              <Link to="/settings/seo">SEO Setup</Link>
                            </li>
                            <li>
                              <Link to="/settings/language">Language</Link>
                            </li>
                            <li>
                              <Link to="/settings/maintenance">Maintenance Mode</Link>
                            </li>
                            <li>
                              <Link to="/settings/auth">Authentication</Link>
                            </li>
                            <li>
                              <Link to="/settings/ai">AI Configuration</Link>
                            </li>
                            <li>
                              <Link to="/settings/appearance">Appearance</Link>
                            </li>
                            <li>
                              <Link to="/settings/plugins">Plugin Manager</Link>
                            </li>
                          </ul>
                        </li>
                      </ul>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Sidebar End */}

      {/* Account Settings Content Start */}
      <div className="col-xl-9 col-lg-8">
        <div className="mb-6">
          <div className="pb-3 border-bottom mb-3">
            <h6 className="mb-0">Account Settings</h6>
          </div>
          <div className="d-flex align-items-center mb-3">
            <span className="bg-dark avatar avatar-sm me-2 flex-shrink-0">
              <i className="isax isax-info-circle fs-14" />
            </span>
            <h6 className="fs-16 fw-semibold mb-0">General Information</h6>
          </div>

          <form action="account-settings.html">
            {/* Profile Image */}
            <div className="mb-3">
              <span className="text-gray-9 fw-bold mb-2 d-flex">
                Profile Image<span className="text-danger ms-1">*</span>
              </span>
              <div className="d-flex align-items-center">
                <div className="avatar avatar-xxl border border-dashed bg-light me-3 flex-shrink-0">
                  <div className="position-relative d-flex align-items-center">
                    <img
                      src="assets/img/users/user-01.jpg"
                      className="avatar avatar-xl"
                      alt="User Img"
                    />
                    <a
                      href="javascript:void(0);"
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
                    <input type="file" className="form-control image-sign" multiple />
                  </div>
                  <span className="text-gray-9 fs-12">
                    JPG or PNG format, not exceeding 5MB.
                  </span>
                </div>
              </div>
            </div>

            {/* Personal Info */}
            <div className="border-bottom mb-3 pb-2">
              <div className="row gx-3">
                <div className="col-lg-4 col-md-6">
                  <div className="mb-3">
                    <label className="form-label">
                      Name <span className="text-danger">*</span>
                    </label>
                    <input type="text" className="form-control" />
                  </div>
                </div>
                <div className="col-lg-4 col-md-6">
                  <div className="mb-3">
                    <label className="form-label">
                      Email <span className="text-danger">*</span>
                    </label>
                    <input type="text" className="form-control" />
                  </div>
                </div>
                <div className="col-lg-4 col-md-6">
                  <div className="mb-3">
                    <label className="form-label">
                      Mobile Number <span className="text-danger">*</span>
                    </label>
                    <input type="text" className="form-control" />
                  </div>
                </div>
                <div className="col-lg-4 col-md-6">
                  <div className="mb-3">
                    <label className="form-label">Gender</label>
                    <select className="select">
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
                <div className="col-md-6">
                  <div className="mb-3">
                    <label className="form-label">Country</label>
                    <select className="select">
                      <option>Select</option>
                      <option>United States</option>
                      <option>Canada</option>
                      <option>UK</option>
                      <option>Germany</option>
                      <option>France</option>
                    </select>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="mb-3">
                    <label className="form-label">State</label>
                    <select className="select">
                      <option>Select</option>
                      <option>California</option>
                      <option>Ontario</option>
                      <option>Bavaria</option>
                      <option>Wellington</option>
                      <option>Le-de-France</option>
                    </select>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="mb-3">
                    <label className="form-label">
                      City<span className="text-danger ms-1">*</span>
                    </label>
                    <select className="select">
                      <option>Select</option>
                      <option>Los Angeles</option>
                      <option>Toronto</option>
                      <option>London</option>
                      <option>Munich</option>
                      <option>Sydney</option>
                    </select>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="mb-3">
                    <label className="form-label">
                      Postal Code<span className="text-danger ms-1">*</span>
                    </label>
                    <input type="text" className="form-control" />
                  </div>
                </div>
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
      {/* Account Settings Content End */}
    </div>
  );
};

export default ProfileSetting;
