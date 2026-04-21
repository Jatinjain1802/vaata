import React, { useEffect } from "react";

export default function PageContent() {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (window.$ && window.$.fn.select2) {
        window.$(".select").select2({
          minimumResultsForSearch: Infinity,
        });
      }
    }, 100); // 100ms delay

    return () => {
      if (window.$ && window.$.fn.select2) {
        window.$(".select").select2("destroy");
      }
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="page-wrapper d-flex flex-column min-vh-100">
      {/* Coming Soon Content */}
      <div className="content flex-grow-1 d-flex align-items-center justify-content-center text-center">
        <div className="container">
          <h1 className="display-3 fw-bold mb-3">🚀 Coming Soon</h1>
          <p className="lead mb-4">
            We’re working hard to bring you something amazing. Stay tuned for the launch!
          </p>

        
        </div>
      </div>

      {/* Footer */}
      <div className="footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top">
        <p className="text-dark mb-0">
          © {new Date().getFullYear()}{" "}
          <a href="javascript:void(0);" className="link-primary">
            Vaata
          </a>
          , All Rights Reserved
        </p>
        <p className="text-dark">Developed by geek theory</p>
      </div>
    </div>
  );
}