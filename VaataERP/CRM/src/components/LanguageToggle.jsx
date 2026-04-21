import React from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const LanguageToggle = () => {
  const handleLanguageSwitch = (e) => {
    const isTamil = e.target.checked;

    document.querySelector("#langFlag").src = isTamil
      ? "/assets/img/flags/tamil.webp"
      : "/assets/img/flags/eng.webp";

    toast.success(
      isTamil
        ? "Switched to Tamil Language"
        : "Switched to English Language"
    );
  };

  return (
    <>
      <div className="nav-item d-flex align-items-center">
        <div className="d-flex align-items-center bg-light rounded-pill px-2 py-1 shadow-sm">
          <img
            src="/assets/img/flags/eng.webp"
            alt="Tamil"
            className="me-2"
            style={{ width: "22px", height: "22px", borderRadius: "50%" }}
          />

          <div className="form-check form-switch m-0">
            <input
              className="form-check-input"
              type="checkbox"
              id="langToggle"
              onChange={handleLanguageSwitch}
              style={{ cursor: "pointer" }}
            />
          </div>

          <img
            id="langFlag"
            src="/assets/img/flags/tamil.webp"
            alt="Language"
            className="ms-2"
            style={{ width: "22px", height: "22px", borderRadius: "50%" }}
          />
        </div>
        <ToastContainer
          position="top-right"
          autoClose={3000}

        />
      </div>

    </>
  );
};

export default LanguageToggle;
