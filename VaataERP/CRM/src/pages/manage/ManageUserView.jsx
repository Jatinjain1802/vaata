import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";

const ManageUserView = () => {
  const [isLoaded, setLoading] = useState();
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState({
    employee_id: "45",
    name: "Demo User",
    address: "123 Demo Street, Demo Nagar",
    pin_code: "123456",
    home_lat: "28.7041",
    home_long: "77.1025",
    email: "demo.user@example.com",
    mobile: "9876543210",
    date_of_birth: "1990-01-01",
    city: "Demo City",
    state: "Demo State",
    country: "Demo Country",
    emergency_contact: "9123456789",
    ac_holder_name: "Demo User",
    driving_license: "DL-1234-567890",
    pan_card_no: "ABCDE1234F",
    aadhar_no: "1234 5678 9012",
    account_number: "123456789012",
    ifsc_code: "DEMO0001234",
    bank_name: "Demo Bank Name",
  });

  // Fetch employees from API
  useEffect(() => {
    const { id } = location.state || {}; // 👈 get passed id
    fetchEmployees(id);
  }, []);

  const fetchEmployees = async (id) => {
    try {
      const res = await axios.get(
        `http://localhost:7000/api/employees/details/employeealldetails/${id}`
        , { withCredentials: true });
      const data = res.data;

      if (data) {
        const userData = data.detailsNotFiled ? data.details : data;

        const requiredFields = [
          "date_of_birth",
          "address",
          "state",
          "city",
          "pin_code",
          "emergency_contact",
          "driving_license",
          "pan_card_no",
          "aadhar_no",
          "account_number",
          "ifsc_code",
          "ac_holder_name",
          "bank_name"
        ];

        const isProfileIncomplete = requiredFields.some(field => !userData[field] || userData[field].toString().trim() === "");

        let warning = document.getElementById("Warning");
        if (data.detailsNotFiled || isProfileIncomplete) {
          if (warning) {
            warning.innerHTML =
              '<div class="alert alert-warning alert-dismissible fade show text-center text-bold" role="alert"><strong>⚠️ Please complete profile</strong></div>';
          }
        } else {
          if (warning) warning.innerHTML = "";
        }
        setUser(userData);
      }
      return res.data;
    } catch (err) {
      console.error("Error fetching employees:", err.response);
      setError("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-wrapper">
        {/* Start Content */}
        <div className="content content-two">
          <div className="row px-2" id="Warning" >

          </div>
          <div className="row">
            <div className="col-xl-12">
              {/* Start User */}
              <div className="card bg-light customer-details-info position-relative overflow-hidden">
                <div className="card-body position-relative z-1">
                  {/* Profile Header */}
                  <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-3">
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                      <div className="avatar avatar-xxl rounded-circle flex-shrink-0">
                        <img
                          src={
                            user.profile_pic
                              ? `${SERVER_URL}/uploads/profile/${user.profile_pic}`
                              : "assets/img/profile.png"
                          }
                          onError={(e) => (e.currentTarget.src = "assets/img/profile.png")}
                          alt={user.name || "user"}
                          className="img-fluid rounded-circle border border-white border-2"
                          style={{ width: "80px", height: "80px", objectFit: "cover" }}
                        />
                      </div>
                      <div>
                        <p className="text-dark fs-14 fw-medium mb-1">
                          <span className="fw-semibold ">Employee ID:</span> &nbsp;
                          {user.employee_id ? user.employee_id : "-"}
                        </p>
                        <h6 className="mb-1 text-capitalize">
                          {user.name ? user.name : "-"}
                          <img
                            src="assets/img/icons/confirme.svg"
                            alt="confirme"
                            className="ms-1"
                          />
                        </h6>


                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3">
                      {user.home_lat && user.home_long && (
                        <div className="d-flex align-items-center bg-white border rounded-3 p-2 shadow-sm gap-3">
                          <div className="d-flex align-items-center gap-2">
                            <div className="avatar avatar-sm bg-light-danger rounded-circle flex-shrink-0 d-flex align-items-center justify-content-center">
                              <i className="isax isax-location text-danger fs-14"></i>
                            </div>
                            <div className="d-flex flex-column">
                              <small className="text-muted lh-1" style={{ fontSize: '10px' }}>Coordinates</small>
                              <span className="text-dark fw-bold fs-13 lh-1 mt-1">
                                {Number(user.home_lat).toFixed(5)}, {Number(user.home_long).toFixed(5)}
                              </span>
                            </div>
                          </div>
                          <div className="vr" style={{ opacity: 0.1 }}></div>
                          <a
                            href={`https://www.google.com/maps?q=${user.home_lat},${user.home_long}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary btn-sm rounded-pill d-flex align-items-center gap-1 px-3"
                          >
                            <i className="isax isax-map fs-14" />
                            View on Map
                          </a>
                        </div>
                      )}

                      <button
                        className="btn btn-white border d-flex align-items-center gap-2 shadow-sm rounded-3 py-2 px-3"
                        style={{ height: "fit-content" }}
                        onClick={() => navigate("/manageEditForm", { state: { id: user.employee_id } })}
                      >
                        <i className="isax isax-edit-2 fs-14 text-dark" />
                        <span className="fs-14 fw-medium text-dark">Edit Profile</span>
                      </button>
                    </div>
                    {/*   <a
        href="#"
        className="btn btn-outline-white border border-1 border-grey border-sm bg-white"
      >
        <i className="isax isax-edit-2 fs-13 fw-semibold text-dark me-1" /> Edit
        Profile
      </a>*/}
                  </div>

                  {/* Personal Details */}
                  <div className="card shadow-sm mb-3 bg-white">
                    {/* <div className="card-header bg-white border-0 pb-0"> */}
                    <div className="card-header bg-cust-vaata text-white fw-semibold">
                      Personal Details
                    </div>
                    <div className="card-body border-0 shadow-none">
                      <div className="row">
                        <div className="col-md-3 mb-4">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-sms text-danger fs-14 me-2" />  <small className="text-muted d-block">Email</small>
                          </div>
                          <p className="fw-semibold text-black">{user.email ? <a href={`mailto:${user.email}`}>{user.email}</a> : "-"}</p>
                        </div>
                        <div className="col-md-3 mb-4">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-call text-success fs-14 me-2" />  <small className="text-muted d-block">Phone</small>
                          </div>
                          <p className="fw-semibold text-black">{user.mobile ? user.mobile : "-"}</p>
                        </div>
                        <div className="col-md-3 mb-4">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-calendar text-primary  fs-14 me-2" /> <small className="text-muted d-block">Date of Birth</small>
                          </div>
                          <p className="fw-semibold text-black">
                            {user.date_of_birth
                              ? new Date(user.date_of_birth).toLocaleDateString()
                              : "-"}
                          </p>
                        </div>
                        <div className="col-md-3 mb-4">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-buildings text-info fs-14 me-2" /> <small className="text-muted d-block">City</small>
                          </div>
                          <p className="fw-semibold text-black">{user.city ? user.city : "-"}</p>
                        </div>
                        <div className="col-md-3">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-map text-success  fs-14 me-2" /> <small className="text-muted d-block">State</small>
                          </div>
                          <p className="fw-semibold text-black">{user.state ? user.state : "-"}</p>
                        </div>
                        <div className="col-md-3">
                          <div className="mb-1 fs-14 d-flex align-items-center">
                            <i className="isax isax-location text-warning  fs-14 me-1 text-gray-9" /> <small className="text-muted d-block">Location</small>
                          </div>
                          <p className="fw-semibold text-black">

                            {user.address ? user.address : "-"} {user.pin_code}
                            {/* <br /> */}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>


                  <div className="row">
                    <div className="col-6">
                      {/* Identity Details */}
                      <div className="card shadow-sm mb-3 bg-white">
                        <div className="card-header bg-cust-vaata text-white fw-semibold">
                          Identity Details
                        </div>
                        <div className="card-body border-0 shadow-none">
                          <div className="row gy-3">
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-card text-primary fs-14 me-2" /> <small className="text-muted d-block">Driving License</small>
                              </div>
                              <p className="fw-semibold text-black">{user.driving_license ? user.driving_license : "-"}</p>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-card-pos text-info fs-14 me-2" /> <small className="text-muted d-block">PAN Number</small>
                              </div>
                              <p className="fw-semibold text-black">{user.pan_card_no ? user.pan_card_no : "-"}</p>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-card text-success fs-14 me-2" /> <small className="text-muted d-block">Aadhaar Number</small>
                              </div>
                              <p className="fw-semibold text-black">{user.aadhar_no ? user.aadhar_no : "-"}</p>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-profile-2user text-danger fs-14 me-2" /> <small className="text-muted d-block">Emergency Contact</small>
                              </div>
                              <p className="fw-semibold text-black">{user.emergency_contact ? user.emergency_contact : "-"}</p>
                            </div>
                          </div>
                        </div>
                      </div>


                    </div>
                    <div className="col-6">
                      {/* Bank Details */}
                      <div className="card shadow-sm mb-0 bg-white">
                        <div className="card-header bg-cust-vaata text-white fw-semibold">
                          Bank Details
                        </div>
                        <div className="card-body border-0 shadow-none">
                          <div className="row gy-3">
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-bank text-info fs-14 me-2" /> <small className="text-muted d-block">Bank Name</small>
                              </div>
                              <p className="fw-semibold text-black">{user.bank_name ? user.bank_name : "-"}</p>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-user text-danger fs-14 me-2" /> <small className="text-muted d-block">Account Holder</small>
                              </div>
                              <p className="fw-semibold text-black">{user.ac_holder_name ? user.ac_holder_name : "-"}</p>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-bank text-primary fs-14 me-2" /> <small className="text-muted d-block">Account Number</small>
                              </div>
                              <p className="fw-semibold text-black">{user.account_number ? user.account_number : "-"}</p>
                            </div>
                            <div className="col-md-6">
                              <div className="mb-1 fs-14 d-flex align-items-center">
                                <i className="isax isax-money fs-14 me-2" /> <small className="text-muted d-block">IFSC Code</small>
                              </div>
                              <p className="fw-semibold text-black">{user.ifsc_code ? user.ifsc_code : "-"}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>



                </div>

                {/* Background element */}
                {/* <img
                  src="assets/img/icons/elements-01.svg"
                  alt="elements-01"
                  className="img-fluid customer-details-bg"
                /> */}
              </div>

              {/* end card */}
              {/* End User */}

              {/* Start Tablelist */}
              {/* <div className="card table-info">
                <div className="card-body">
                  <h6 className="pb-3 mb-3 border-1 border-bottom border-gray">
                    {" "}
                    Customer List{" "}
                  </h6>
                  <div className="table-responsive table-nowrap">
                    <table className="table border  m-0">
                      <thead className="table-light">
                        <tr>
                          <th className="no-sort">ID</th>
                          <th>Created On</th>
                          <th>Amount</th>
                          <th>Paid</th>
                          <th className="no-sort">Status</th>
                          <th>Due Date</th>
                          <th className="no-sort" />
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00025
                            </a>
                          </td>
                          <td>22 Feb 2025</td>
                          <td className="text-dark">$10,000</td>
                          <td className="">$5,000</td>
                          <td>
                            <span className="badge badge-soft-success badge-sm d-inline-flex align-items-center">
                              Paid
                              <i className="isax isax-tick-circle ms-1" />
                            </span>
                          </td>
                          <td>04 Mar 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00024
                            </a>
                          </td>
                          <td>07 Feb 2025</td>
                          <td className="text-dark">$25,750</td>
                          <td className="">$10,750</td>
                          <td>
                            <span className="badge badge-soft-warning badge-sm d-inline-flex align-items-center">
                              Unpaid
                              <i className="isax isax-slash ms-1" />
                            </span>
                          </td>
                          <td>04 Mar 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00023
                            </a>
                          </td>
                          <td>30 Jan 2025</td>
                          <td className="text-dark">$50,125</td>
                          <td className="">$20,000</td>
                          <td>
                            <span className="badge badge-soft-danger badge-sm d-inline-flex align-items-center">
                              Cancelled
                              <i className="isax isax-close-circle ms-1" />
                            </span>
                          </td>
                          <td>13 Feb 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00022
                            </a>
                          </td>
                          <td>17 Jan 2025</td>
                          <td className="text-dark">$75,900</td>
                          <td className="">$50,000</td>
                          <td>
                            <span className="badge badge-soft-primary badge-sm d-inline-flex align-items-center">
                              Partially Paid
                              <i className="isax isax-timer ms-1" />
                            </span>
                          </td>
                          <td>30 Jan 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00019
                            </a>
                          </td>
                          <td>02 Dec 2024</td>
                          <td className="text-dark">$2,50,000</td>
                          <td className="">$1,25,000</td>
                          <td>
                            <span className="badge badge-soft-warning badge-sm d-inline-flex align-items-center">
                              Unpaid
                              <i className="isax isax-slash ms-1" />
                            </span>
                          </td>
                          <td>15 Dec 2024</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00017
                            </a>
                          </td>
                          <td>30 Nov 2024</td>
                          <td className="text-dark">$7,50,300</td>
                          <td className="">$2,50,500</td>
                          <td>
                            <span className="badge badge-soft-primary badge-sm d-inline-flex align-items-center">
                              Partially Paid
                              <i className="isax isax-timer ms-1" />
                            </span>
                          </td>
                          <td>12 Nov 2024</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00016
                            </a>
                          </td>
                          <td>12 Oct 2024</td>
                          <td className="text-dark">$9,99,999</td>
                          <td className="">$4,00,000</td>
                          <td>
                            <span className="badge badge-soft-danger badge-sm d-inline-flex align-items-center">
                              Uncollectable
                              <i className="isax isax-danger ms-1" />
                            </span>
                          </td>
                          <td>25 Oct 2024</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00014
                            </a>
                          </td>
                          <td>09 Sep 2024</td>
                          <td className="text-dark">$10,000</td>
                          <td className="">$5,000</td>
                          <td>
                            <span className="badge badge-soft-success badge-sm d-inline-flex align-items-center">
                              Paid
                              <i className="isax isax-tick-circle ms-1" />
                            </span>
                          </td>
                          <td>04 Mar 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00013
                            </a>
                          </td>
                          <td>13 Sep 2025</td>
                          <td className="text-dark">$10,000</td>
                          <td className="">$5,000</td>
                          <td>
                            <span className="badge badge-soft-success badge-sm d-inline-flex align-items-center">
                              Paid
                              <i className="isax isax-tick-circle ms-1" />
                            </span>
                          </td>
                          <td>04 Mar 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00012
                            </a>
                          </td>
                          <td>12 Sep 2025</td>
                          <td className="text-dark">$10,000</td>
                          <td className="">$5,000</td>
                          <td>
                            <span className="badge badge-soft-success badge-sm d-inline-flex align-items-center">
                              Paid
                              <i className="isax isax-tick-circle ms-1" />
                            </span>
                          </td>
                          <td>04 Mar 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <a
                              href="invoice-details.html"
                              className="link-default"
                            >
                              INV00011
                            </a>
                          </td>
                          <td>10 Aug 2025</td>
                          <td className="text-dark">$10,000</td>
                          <td className="">$5,000</td>
                          <td>
                            <span className="badge badge-soft-primary badge-sm d-inline-flex align-items-center">
                              Partially Paid
                              <i className="isax isax-timer ms-1" />
                            </span>
                          </td>
                          <td>04 Mar 2025</td>
                          <td className="action-item">
                            <a
                              href="javascript:void(0);"
                              data-bs-toggle="dropdown"
                            >
                              <i className="fa-solid fa-ellipsis" />
                            </a>
                            <ul className="dropdown-menu">
                              <li>
                                <a
                                  href="invoice-details.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-eye me-2" />
                                  View
                                </a>
                              </li>
                              <li>
                                <a
                                  href="edit-invoice.html"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-edit me-2" />
                                  Edit
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                >
                                  <i className="isax isax-archive-2 me-2" />
                                  Archive
                                </a>
                              </li>
                              <li>
                                <a
                                  href="javascript:void(0);"
                                  className="dropdown-item d-flex align-items-center"
                                  data-bs-toggle="modal"
                                  data-bs-target="#delete_modal"
                                >
                                  <i className="isax isax-trash me-2" />
                                  Delete
                                </a>
                              </li>
                            </ul>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div> */}
              {/* End Tablelist */}
            </div>
            {/* end col */}
          </div>
          {/* end row */}
        </div>
        {/* End Content */}
      </div>
      {/* ========================
			End Page Content
		========================= */}
      {/* Delete Modal Start */}
      <div className="modal fade" id="delete_modal">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="img" />
              </div>
              <h6 className="mb-1">Delete Customer</h6>
              <p className="mb-3">Are you sure, you want to delete Customer?</p>
              <div className="d-flex justify-content-center">
                <a
                  href="javascript:void(0);"
                  className="btn btn-outline-white me-3"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </a>
                <a href="customer-details.html" className="btn btn-primary">
                  Yes, Delete
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* /Delete Modal  End */}
      {/* End Wrapper */}
    </>
  );
};

export default ManageUserView;
