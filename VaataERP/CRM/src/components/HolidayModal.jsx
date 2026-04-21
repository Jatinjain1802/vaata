import React from "react";

const HolidayModal = ({
  modalOpen,
  formData,
  handleChange,
  handleSubmit,
  handleDelete,
  isSundaySelected,
  isPastDate,
  selectedEvent,
  setModalOpen,
  setSelectedEvent,
  setSelectedDate,
  canUpdate = true,  // Permission props with default values
  canDelete = true,
}) => {
  if (!modalOpen) return null; // Don't render anything when closed

  // Get today's date in YYYY-MM-DD format for min attribute
  const today = new Date();
  const todayString = today.toISOString().split('T')[0];

  return (
    <>
      {/* Modal */}
      <div className="modal fade show" style={{ display: "block" }} tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                {selectedEvent ? "Update Holiday" : "Add Holiday"}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={() => {
                  setModalOpen(false);
                  setSelectedEvent(null);
                  setSelectedDate(null);
                }}
              ></button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                {/* Date */}
                <div className="mb-3">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    className="form-control"
                    min={todayString}
                    required
                    disabled={isSundaySelected || isPastDate}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Reason</label>
                  <input
                    type="text"
                    name="reason"
                    value={formData.reason}
                    onChange={handleChange}
                    className="form-control"
                    disabled={isSundaySelected || isPastDate}
                  />
                </div>

                {/* Buttons */}
                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setModalOpen(false);
                      setSelectedEvent(null);
                      setSelectedDate(null);
                    }}
                  >
                    Cancel
                  </button>

                  {selectedEvent && !isSundaySelected && !isPastDate && (
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      onClick={handleDelete}
                      disabled={!canDelete}
                    >
                      Delete
                    </button>
                  )}

                  {!isSundaySelected && !isPastDate && (
                    <button
                      type="submit"
                      className="btn btn-outline-primary"
                      disabled={selectedEvent ? !canUpdate : false}
                    >
                      {selectedEvent ? "Update" : "Add"}
                    </button>
                  )}

                  {/* ✅ Read-only indicators */}
                  {(isSundaySelected || isPastDate) && (
                    <span className="badge bg-danger text-white align-self-center">
                      {isSundaySelected
                        ? "Sunday (read-only)"
                        : "Past Date (read-only)"}
                    </span>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Modal backdrop */}
      <div
        className="modal-backdrop fade show"
        onClick={() => {
          setModalOpen(false);
          setSelectedEvent(null);
          setSelectedDate(null);
        }}
      ></div>
    </>
  );
};

export default HolidayModal;