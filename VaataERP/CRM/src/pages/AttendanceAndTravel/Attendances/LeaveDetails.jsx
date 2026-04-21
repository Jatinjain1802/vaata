
import React, { useEffect, useState } from 'react';
// import useDataTable from '../../../components/UseData';
import axios from 'axios';

const LeaveDetails = () => {
  // useDataTable(); // Custom hook for DataTable initialization
  const [tableData, setTableData] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null); // for delete modal
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({
    profile_pic: "",
    ac_holder_name: "",
    email: "",
    mobile: "",
    role: "Admin",
    status: "Active",
  });

  useEffect(() => {
    getAllAttendances();

  }, []);


  const getAllAttendances = async () => {
    try {
      const response = await axios.get("http://localhost:7000/api/attendance/get", {
        withCredentials: true,
      });
      setDataLoaded(true);
      setTableData(response.data);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      // alert("Failed to fetch attendance");
      setDataLoaded(true); // Set to true to allow table rendering even on error
    }
  };



  // Handle search input change
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };


  const filteredData = tableData.filter((item) =>
    Object.values(item).some((value) =>
      value &&
      typeof value === "string" &&
      value.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );





  const handleDelete = () => {
    if (selectedUser) {
      setUsers(users.filter((u) => u.id !== selectedUser.id));
      setSelectedUser(null);
    }
  };
  const openEdit = (user) => {
    setEditUser(user);
    setEditForm({
      profile_pic: user.profile_pic || "",
      ac_holder_name: user.ac_holder_name || "",
      email: user.email || "",
      mobile: user.mobile || "",
      role: user.role || "Admin",
      status: user.status || "Active",
    });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const formatHeader = (key) => {
    return key
      .replace(/_/g, " ")      // replace underscores with space
      .replace(/\b\w/g, (c) => c.toUpperCase()); // capitalize words
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === editUser.id ? { ...u, ...editForm } : u))
    );
    setEditUser(null);
  };

  return (
    <>
      <div className="page-wrapper">
        {/* Start Content */}
        <div className="content content-two">

          {/* Table Search */}
          <div className="mb-3">
            <div className="d-flex align-items-top justify-content-between flex-wrap gap-3">
              <div className="d-flex align-items-center flex-wrap gap-2 mb-2">
                <div className="position-relative">
                  <input
                    type="text"
                    id="customSearchInput"
                    className="form-control ps-5"
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={handleSearch}
                  />
                  <i
                    className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"
                  ></i>
                </div>

              </div>
              <div class="dropdown">
                <a href="javascript:void(0);" class="btn btn-danger d-inline-flex align-items-center" data-bs-toggle="dropdown">
                  <i class="isax isax-export-1 me-1"></i>Export
                </a>
                <ul class="dropdown-menu">
                  <li>
                    <a class="dropdown-item" href="javascript:void(0);">Download as PDF</a>
                  </li>
                  <li>
                    <a class="dropdown-item" href="javascript:void(0);">Download as Excel</a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="card">


              <div className="card-body">

                <div className="tab-pane" id="messages-b2">
                  <div className="table-responsive table-scroll-body rounded">
                    <table id="datatable" className="table table-nowrap datatable">
                      <thead className="thead-light">
                        <tr>
                          <th>S.No</th>
                          <th>Name</th>
                          <th>Date</th>
                          <th>Remark</th>
                          <th>Status</th>

                        </tr>
                      </thead>
                      <tbody>
                        {tableData.length > 0 ? (
                          tableData.map((item, index) => (
                            <tr>
                              <td>{index + 1}</td>
                              <td>{item.name}</td>
                              <td>{item.date}</td>
                              <td>Ajj Main Bimar Hu</td>
                              <td>{item.status}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="100%" className="text-center">
                              No results found
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                  </div>
                </div>

              </div>
            </div>
          </div>
          {/* /Table Search */}
          {/* Table List */}

        </div>
        <div
          className="footer d-sm-flex align-items-center justify-content-between bg-white py-2 px-4 border-top"
        >
          <p className="text-dark mb-0">
            © {new Date().getFullYear()}{' '}
            <a href="javascript:void(0);" className="link-primary">
              Vaata
            </a>
            , All Rights Reserved
          </p>
          <p className="text-dark">Developed by geek theory</p>
        </div>
        {/* End Footer */}
      </div>
      {/* edit model */}

      <div id="edit_modal" className="modal fade">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h4 className="modal-title">Edit User</h4>
              <button
                type="button"
                className="btn-close btn-close-modal custom-btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              >
                <i className="fa-solid fa-x" />
              </button>
            </div>{" "}
            {/* end modal-header */}
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body pb-0">
                <div className="row">
                  <div className="col-md-12">
                    <div className="mb-3">
                      <span className="text-gray-9 fw-bold mb-2 d-flex">Image</span>
                      <div className="d-flex align-items-center">
                        <div className="avatar avatar-xxl border border-dashed bg-light me-3 flex-shrink-0">
                          <div className="position-relative d-flex align-items-center">
                            <img
                              src={editForm.profile_pic || "assets/img/users/user-26.jpg"}
                              className="avatar avatar-xl"
                              alt="User Img"
                              onError={(e) => (e.currentTarget.src = "assets/img/users/user-26.jpg")}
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
                            <input
                              type="file"
                              className="form-control image-sign"
                              multiple=""
                            />
                          </div>
                          <span className="text-gray-9 fs-12">
                            JPG or PNG format, not exceeding 5MB.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        First Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        defaultValue="Daniel"
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        Last Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        defaultValue="Patrick"
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-12">
                    <div className="mb-3">
                      <label className="form-label">
                        User Name<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="ac_holder_name"
                        value={editForm.ac_holder_name}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        Email<span className="text-danger ms-1">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="email"
                        value={editForm.email}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label d-block">
                        Phone Number<span className="text-danger ms-1">*</span>
                      </label>
                      <input type="text" className="form-control" id="phone2" name="mobile" value={editForm.mobile} onChange={handleEditChange} />
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Password</label>
                      <div className="position-relative" id="passwordInput1">
                        <input
                          type="password"
                          className="pass-inputs form-control"
                          defaultValue={123456}
                        />
                        <span className="isax toggle-passwords isax-eye-slash text-gray-7 fs-14" />
                      </div>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">
                        Confirm Password<span className="text-danger ms-1">*</span>
                      </label>
                      <div className="position-relative">
                        <input
                          type="password"
                          className="pass-inputa form-control"
                          defaultValue={123456}
                        />
                        <span className="isax toggle-passworda isax-eye-slash text-gray-7 fs-14" />
                      </div>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Role</label>
                      <select className="select" name="role" value={editForm.role} onChange={handleEditChange}>
                        <option>Select</option>
                        <option value="Admin">Admin</option>
                        <option value="Customer">Customer</option>
                        <option value="Shop Owner">Shop Owner</option>
                        <option value="Receptionist">Receptionist</option>
                      </select>
                    </div>
                  </div>{" "}
                  {/* end col */}
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label className="form-label">Status</label>
                      <select className="select" name="status" value={editForm.status} onChange={handleEditChange}>
                        <option>Select</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>{" "}
                  {/* end col */}
                </div>{" "}
                {/* end row */}
              </div>{" "}
              {/* end modal-body */}
              <div className="modal-footer d-flex align-items-center justify-content-between gap-1">
                <button
                  type="button"
                  className="btn btn-outline-white"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" data-bs-dismiss="modal">
                  Save Changes
                </button>
              </div>{" "}
              {/* end modal-footer */}
            </form>
          </div>{" "}
          {/* end modal-content */}
        </div>
      </div>
      {/* End Modal */}


      {/* Delete Modal */}
      <div
        className="modal fade"
        id="delete_modal"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete User</h6>
              <p className="mb-3">
                Are you sure, you want to delete{" "}
                <strong>{selectedUser?.ac_holder_name}</strong>?
              </p>
              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-white me-3"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-bs-dismiss="modal"
                  onClick={handleDelete}
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
};

export default LeaveDetails;
