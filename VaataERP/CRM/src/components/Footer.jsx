import React from "react";

export default function Footer() {
  return (
    <div className="footer">
      <div className="main-footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top">
        <p className="text-dark mb-0">
          © {new Date().getFullYear()} <a href="javascript:void(0);" className="link-primary">Vaata</a>, All Rights Reserved
        </p>
        <p className="text-dark">Version: 1.3.8</p>
      </div>
    </div>
  );
}

