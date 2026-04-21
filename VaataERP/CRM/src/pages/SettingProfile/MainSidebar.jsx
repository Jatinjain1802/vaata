import React from "react";
import { Link } from "react-router-dom";

const MainSidebar = () => {
  return (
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
                            <Link to="/settings/notifications">Notifications</Link>
                          </li>
                          <li>
                            <Link to="/settings/integrations">Integrations</Link>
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
  );
};

export default MainSidebar;
