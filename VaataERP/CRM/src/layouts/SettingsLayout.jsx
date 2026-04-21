import React from "react";
import { Outlet } from "react-router-dom";

const SettingsLayout = () => {
  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="row justify-content-center">
          <div className="col-xl-12">
            <div className="row settings-wrapper d-flex">
              {/* Outlet (yaha har page ka content aayega) */}
              <div className="col-12">
                <Outlet />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsLayout;
