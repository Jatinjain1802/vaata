import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { io } from "socket.io-client";

const SERVER_URL = "http://localhost:7000/";

const ReportIssueDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [issue, setIssue] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewFile, setPreviewFile] = useState(null);

  useEffect(() => {
    if (id) fetchIssueDetails(id);

    const socket = io(SERVER_URL);

    socket.on("connect", () => {
      console.log("Socket Connected");
    });

    // Listen for updates to this specific issue
    socket.on("issue_update", (data) => {
      if (data.entity_id == id) {
        fetchIssueDetails(id);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  const fetchIssueDetails = async (issueId) => {
    try {
      setLoading(true);
      const { data } = await axios.get(`http://localhost:7000/api/report-issues/get/${issueId}`, { withCredentials: true });
      setIssue(data);

      let imgs = [];
      try {
        imgs = Array.isArray(data.images)
          ? data.images
          : JSON.parse(data.images || "[]");
      } catch {
        imgs = [];
      }
      setAttachments(imgs);
    } catch {
      toast.error("Unable to load issue details");
      navigate("/report-issues");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString("en-IN") : "—";

  if (loading)
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border"></div>
      </div>
    );

  return (
    <>
      {/* Main View Modal */}
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        aria-hidden="true"
        style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content border-0 shadow rounded-4">
            <div className="modal-header bg-light border-bottom">
              <h4 className="modal-title fw-bold text-dark">Issue Details</h4>
              <button
                type="button"
                className="btn-close"
                onClick={() => navigate("/report-issues")}
              ></button>
            </div>

            <div className="modal-body bg-white p-4">
              {issue && (
                <>
                  <div className="row gy-3">
                    <div className="col-md-4 d-flex align-items-center">

                      <i
                        className="isax isax-barcode text-primary me-2"
                        style={{ fontSize: "1.1rem" }}
                      ></i>
                      <div>
                        <small className="text-muted d-block">Issue ID</small>
                        <span className="fw-semibold text-dark">{issue.id}</span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-calendar-1  text-success me-2"
                        style={{ fontSize: "1.1rem" }}></i>
                      <div>
                        <small className="text-muted d-block">Created Date</small>
                        <span className="fw-semibold text-dark">
                          {formatDate(issue.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-user  text-info me-2"
                        style={{ fontSize: "1.1rem" }}
                      ></i>
                      <div>
                        <small className="text-muted d-block">Created By</small>
                        <span className="fw-semibold text-dark">
                          {issue.created_by || "---"}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i className="isax isax-category text-warning me-2"
                        style={{ fontSize: "1.1rem" }}></i>
                      <div>
                        <small className="text-muted d-block">Issue Type</small>
                        <span className="fw-semibold text-dark">
                          {issue.issue_type}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-4 d-flex align-items-center">
                      <i
                        className={`isax ${issue.status === "reviewed"
                          ? "isax-shield-tick text-success"
                          : "isax-timer text-warning"
                          }  me-2`}
                        style={{ fontSize: "1.1rem" }}
                      ></i>
                      <div>
                        <small className="text-muted d-block">Status</small>
                        <span className="fw-semibold text-dark text-capitalize">
                          {issue.status}
                        </span>
                      </div>
                    </div>

                    <div className="col-md-8 d-flex align-items-start">
                      <i className="isax isax-message-text text-secondary me-2 mt-1"
                        style={{ fontSize: "1.1rem" }}></i>
                      <div>
                        <small className="text-muted d-block">Description</small>
                        <span className="fw-semibold text-dark">
                          {issue.description || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Attachments */}
                  <div className="mt-4">
                    <h6 className="fw-semibold mb-2">
                      <i className="isax isax-attachment text-primary me-2"></i>
                      View Attachments
                    </h6>

                    {attachments.length === 0 ? (
                      <p className="text-muted">No attachments found</p>
                    ) : (
                      <div className="list-group">
                        {attachments.map((file, idx) => {
                          const fileUrl = `${SERVER_URL}/uploads/report_issues/${file}`;
                          const isPdf = file.toLowerCase().endsWith(".pdf");

                          return (
                            <div
                              key={idx}
                              className="list-group-item d-flex justify-content-between align-items-center"
                            >
                              <div className="d-flex align-items-center">
                                <i
                                  className={`isax ${isPdf
                                    ? "isax-document-text"
                                    : "isax-gallery"
                                    } text-secondary me-2`}
                                ></i>
                                <span className="text-truncate" style={{ maxWidth: "200px" }}>
                                  {file}
                                </span>
                              </div>

                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => setPreviewFile({ url: fileUrl, isPdf })}
                                >
                                  <i className="isax isax-eye"></i>
                                </button>

                                <a
                                  href={fileUrl}
                                  download
                                  className="btn btn-sm btn-outline-success"
                                >
                                  <i className="isax isax-import"></i>
                                </a>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="modal-footer bg-light border-top-0">
              <button
                type="button"
                className="btn btn-secondary rounded-pill px-4"
                onClick={() => navigate("/report-issues")}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Attachment Modal */}
      {previewFile && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          aria-hidden="true"
          style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-header">
                <h5 className="modal-title">Attachment Preview</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setPreviewFile(null)}
                ></button>
              </div>

              <div className="modal-body text-center">
                {previewFile.isPdf ? (
                  <iframe
                    src={previewFile.url}
                    className="w-100 border rounded"
                    style={{ height: "500px" }}
                  ></iframe>
                ) : (
                  <img
                    src={previewFile.url}
                    className="img-fluid border rounded"
                    style={{ maxHeight: "500px" }}
                    alt="preview"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ReportIssueDetails;
