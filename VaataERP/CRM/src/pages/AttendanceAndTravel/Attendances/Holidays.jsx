import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { showSuccessToast, showErrorToast } from "../../../utils/customToast";
import HolidayModal from "../../../components/HolidayModal";
import usePermission from "../../../hooks/usePermission";


const ManageHolidaysCalendar = () => {
  // Permission control for attendance module
  const { canCreate, canUpdate, canDelete } = usePermission('attendance');

  const [holidays, setHolidays] = useState([]);
  const [isPastDate, setIsPastDate] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isSundaySelected, setIsSundaySelected] = useState(false);
  const [visibleRange, setVisibleRange] = useState(null);
  const [visibleMonth, setVisibleMonth] = useState(new Date().getMonth());      // NEW
  const [visibleYear, setVisibleYear] = useState(new Date().getFullYear());     // NEW
  const [daysInMonth, setDaysInMonth] = useState(0);  // NEW
  const calendarRef = useRef(null);


  // Export modal states
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportYear, setExportYear] = useState(new Date().getFullYear());
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [exportType, setExportType] = useState('year'); // 'year' or 'months'


  const [formData, setFormData] = useState({
    date: "",
    type: "holiday",
    reason: "",
  });

  useEffect(() => {
    setDaysInMonth(getDaysInMonth(currentMonth, visibleYear));
  }, [visibleMonth, visibleYear]);


  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  }

  // Fetch holidays from API for a specific year/month (returns data)
  const fetchHolidays = async (year, month) => {
    try {
      const params = {};
      if (year) params.year = year;
      if (month) params.month = month;

      const res = await axios.get("http://localhost:7000/api/holidays/get", { params, withCredentials: true });


      return res.data || [];
    } catch (err) {
      console.error("Error fetching holidays:", err);
      return [];
    }
  };

  useEffect(() => {
    // initial fetch for current view (current month)
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    handleDatesSet({ start, end });
  }, []);

  // Run Sunday highlighting whenever holidays change
  useEffect(() => {
    setTimeout(() => {
      highlightSundays();
    }, 200);
  }, [holidays]);

  // When calendar view changes (month navigation), fetch holidays for visible month
  const handleDatesSet = (info) => {
    // info.start/info.end define the visible range (may include days from adjacent months)
    const start = info.start instanceof Date ? info.start : new Date(info.start);
    const end = info.end instanceof Date ? info.end : new Date(info.end);

    // store visible range so other actions can refresh the same months
    setVisibleRange({ start, end });

    // 👇 NEW: keep track of which month/year is currently visible
    setVisibleMonth(start.getMonth());
    setVisibleYear(start.getFullYear());

    // collect all year/month pairs between start (inclusive) and end (exclusive)
    const months = [];
    const cur = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cur < end) {
      months.push({ year: cur.getFullYear(), month: cur.getMonth() + 1 });
      cur.setMonth(cur.getMonth() + 1);
    }

    // fetch all months in parallel and combine results
    Promise.all(months.map((m) => fetchHolidays(m.year, m.month))).then((arrays) => {
      const combined = arrays.flat();
      // remove duplicates by date (keep DB entries first)
      const seen = new Set();
      const unique = [];
      for (const h of combined) {
        if (!seen.has(h.date)) {
          seen.add(h.date);
          unique.push(h);
        }
      }
      setHolidays(unique);

      // Apply Sunday highlighting after holidays are loaded
      setTimeout(() => {
        highlightSundays();
      }, 100);
    });
  };


  // Function to highlight all Sunday cells reliably
  const highlightSundays = () => {
    try {
      // Find all day cells
      const dayCells = document.querySelectorAll('.fc-daygrid-day');

      dayCells.forEach((cell) => {
        // Get the date from the cell's data attribute or aria-label
        const dateStr = cell.getAttribute('data-date') ||
          cell.querySelector('[data-date]')?.getAttribute('data-date');

        if (dateStr) {
          const date = new Date(dateStr);
          if (date.getDay() === 0) { // Sunday
            cell.classList.add('fc-sunday-cell');
            cell.style.backgroundColor = '#ffe5e5';

            // Also style the day number
            const dayNumber = cell.querySelector('.fc-daygrid-day-number');
            if (dayNumber) {
              dayNumber.style.color = '#dc3545';
              dayNumber.style.fontWeight = '600';
            }
          }
        }
      });
    } catch (e) {
      console.warn('Error highlighting Sundays:', e);
    }
  };

  // Export functionality
  const handleExport = async () => {
    try {
      let exportData = [];

      if (exportType === 'year') {
        // Export entire year
        const response = await axios.get(`http://localhost:7000/api/holidays/get?year=${exportYear}`, { withCredentials: true });
        exportData = response.data || [];
      } else {
        // Export selected months
        const promises = selectedMonths.map(month =>
          axios.get(`http://localhost:7000/api/holidays/get?year=${exportYear}&month=${month}`, { withCredentials: true })
        );
        const responses = await Promise.all(promises);
        exportData = responses.flatMap(res => res.data || []);
      }

      // Convert to CSV
      const csvContent = convertToCSV(exportData);
      downloadCSV(csvContent, `holidays_${exportYear}_${exportType === 'year' ? 'full' : selectedMonths.join('_')}.csv`);

      showSuccessToast('Export completed successfully!');

      // Close modal using Bootstrap
      const modalEl = document.getElementById('export_modal');
      if (modalEl) {
        const bsModal = window.bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();
      }
    } catch (error) {
      console.error('Export error:', error);
      showErrorToast('Error exporting data');
    }
  };

  const convertToCSV = (data) => {
    const headers = ['Date', 'Type', 'Reason'];
    const csvRows = [headers.join(',')];

    data.forEach(holiday => {
      const row = [
        holiday.date,
        holiday.type,
        holiday.reason || ''
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  };

  const downloadCSV = (content, filename) => {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const handleMonthToggle = (month) => {
    setSelectedMonths(prev =>
      prev.includes(month)
        ? prev.filter(m => m !== month)
        : [...prev, month]
    );
  };

  // Handle input changes
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle add/update holiday
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.date || !formData.type) {
      showErrorToast("Date and type are required!");
      return;
    }

    // Additional validation for past dates
    const selectedDate = new Date(formData.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      showErrorToast("You cannot add a holiday for a past date!");
      return;
    }

    try {
      await axios.post("http://localhost:7000/api/holidays/create", formData, { withCredentials: true });
      showSuccessToast("Holiday added/updated successfully!");
      setModalOpen(false);
      setSelectedEvent(null);
      setSelectedDate(null);
      setFormData({ date: "", type: "holiday", reason: "" });
      // refresh using the visibleRange if we have it, else refresh the submitted date's month
      if (visibleRange && visibleRange.start && visibleRange.end) {
        handleDatesSet(visibleRange);
      } else {
        try {
          const d = new Date(formData.date);
          const newData = await fetchHolidays(d.getFullYear(), d.getMonth() + 1);
          setHolidays(newData);
        } catch (err) {
          fetchHolidays();
        }
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Error adding/updating holiday");
    }
  };

  // Click on calendar date - only for viewing existing holidays
  const handleDateClick = (info) => {
    // Find all holidays for this date
    const holidaysForDate = holidays.filter((h) => h.date === info.dateStr);

    if (holidaysForDate.length > 0) {
      // If there are holidays on this date, show the first one for viewing
      const firstHoliday = holidaysForDate[0];
      const date = new Date(firstHoliday.date);
      const isSunday = date.getDay() === 0;

      setSelectedEvent({
        id: firstHoliday.id,
        startStr: firstHoliday.date,
        extendedProps: { ...firstHoliday },
      });
      setFormData({
        date: firstHoliday.date,
        type: firstHoliday.type,
        reason: firstHoliday.reason || ""
      });
      setSelectedDate(null);
      setIsSundaySelected(isSunday);
      setModalOpen(true);
    }
  };

  // Click on existing holiday event
  const handleEventClick = (info) => {

    const eventDate = new Date(info.event.startStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isPast = eventDate < today;

    setSelectedEvent(info.event);
    setFormData({
      date: info.event.startStr,
      type: info.event.extendedProps.type,
      reason: info.event.extendedProps.reason || "",
    });
    setSelectedDate(null);
    const isSun = !!info.event.extendedProps?.isSunday;
    setIsSundaySelected(isSun);

    if (isPast) {
      showSuccessToast("You can only view past holidays — editing is disabled.");
    }

    setModalOpen(true);
  };

  // Delete holiday
  const handleDelete = async () => {
    if (!selectedEvent) return;
    try {

      await axios.delete(`http://localhost:7000/api/holidays/delete/${selectedEvent.id}`, { withCredentials: true });
      showSuccessToast("Holiday deleted successfully!");
      setModalOpen(false);
      setSelectedEvent(null);
      setFormData({ date: "", type: "holiday", reason: "" });
      if (visibleRange && visibleRange.start && visibleRange.end) {
        handleDatesSet(visibleRange);
      } else {
        try {
          const d = new Date(formData.date || selectedEvent.startStr);
          const newData = await fetchHolidays(d.getFullYear(), d.getMonth() + 1);
          setHolidays(newData);
        } catch (err) {
          fetchHolidays();
        }
      }
    } catch (err) {
      console.error(err);
      showErrorToast("Error deleting holiday");
    }
  };

  const events = holidays.map((h) => {
    const date = new Date(h.date);
    const isSunday = date.getDay() === 0; // 0 = Sunday

    // Don't display Sunday events as chips - only show red highlight
    if (isSunday) {
      return null; // Return null to exclude from events array
    }

    return {
      id: h.id,
      title: h.reason || h.type,
      start: h.date,
      backgroundColor: h.type === "holiday" ? "purple" : "orange",
      textColor: "#fff",
      extendedProps: { ...h },
    };
  }).filter(Boolean); // Remove null entries

  // Calculate summary data based on VISIBLE month (from calendar)
  const currentMonth = visibleMonth + 1; // 0-based to 1-based
  const currentYear = visibleYear;

  const currentMonthHolidays = holidays.filter((h) => {
    const holidayDate = new Date(h.date);
    return (
      holidayDate.getMonth() + 1 === currentMonth &&
      holidayDate.getFullYear() === currentYear
    );
  });

  // ✅ Total Sundays in visible month (whether holiday or not)
  const sundayCount = (() => {
    const firstDay = new Date(currentYear, currentMonth - 1, 1);
    const lastDay = new Date(currentYear, currentMonth, 0);
    let count = 0;
    let d = new Date(firstDay);

    while (d <= lastDay) {
      if (d.getDay() === 0) { // Sunday
        count++;
      }
      d.setDate(d.getDate() + 1);
    }
    return count;
  })();

  // const holidayCount = currentMonthHolidays.filter((h) => h.type === "holiday").length;
  const holidayCount = currentMonthHolidays.filter((h) => {
    const isSunday = new Date(h.date).getDay() === 0;
    return h.type === "holiday" && !isSunday;
  }).length;


  return (
    <>
      <div className="page-wrapper">
        {/* Start Content */}
        <div className="content content-two">
          <div className="card">
            <div className="card-body">
              {/* Summary Cards */}
              <div className="row mb-4">

                <div className="col-md-3">
                  <div className="card shadow-sm border-0">
                    <div className="card-body d-flex align-items-center">
                      <div className="me-3">
                        <i className="isax isax-calendar text-primary" style={{ fontSize: '1.8rem' }}></i>
                      </div>
                      <div>
                        <p className="mb-1 text-muted small fw-semibold">Total Holidays</p>
                        <h5 className="fw-bold mb-0 text-dark">{holidayCount}</h5>

                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card shadow-sm border-0">
                    <div className="card-body d-flex align-items-center">
                      <div className="me-3">
                        <i className="isax isax-calendar-2 text-danger" style={{ fontSize: '1.8rem' }}></i>
                      </div>
                      <div>
                        <p className="mb-1 text-muted small fw-semibold">Sundays</p>
                        <h5 className="fw-bold mb-0 text-dark">{sundayCount}</h5>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card shadow-sm border-0">
                    <div className="card-body d-flex align-items-center">
                      <div className="me-3">
                        <i className="isax isax-calendar-add text-success" style={{ fontSize: '1.8rem' }}></i>
                      </div>
                      <div>
                        <p className="mb-1 text-muted small fw-semibold">Total Working Days</p>
                        <h5 className="fw-bold mb-0 text-dark">{daysInMonth - currentMonthHolidays.length}</h5>

                      </div>
                    </div>
                  </div>
                </div>

              </div>


              {/* Action Buttons */}
              <div className="mb-3">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                  <div className="d-flex align-items-center flex-wrap gap-2">
                    <h5 className="mb-0">Manage Holidays</h5>
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-outline-primary d-flex align-items-center"
                      data-bs-toggle="modal"
                      data-bs-target="#export_modal"
                    >
                      <i className="isax isax-document-download me-1"></i>
                      Export
                    </button>
                    <button
                      className="btn btn-primary d-flex align-items-center"
                      onClick={() => {
                        if (!canCreate) {
                          showErrorToast('You do not have permission to add holidays');
                          return;
                        }
                        setSelectedDate(null);
                        setSelectedEvent(null);
                        setFormData({ date: "", type: "holiday", reason: "" });
                        setIsSundaySelected(false);
                        setModalOpen(true);
                      }}
                      disabled={!canCreate}
                    >
                      <i className="isax isax-add-circle5 me-1"></i>
                      Add Holiday
                    </button>
                  </div>
                </div>
              </div>

              {/* Calendar */}
              <div className="card">
                <div className="card-body">
                  <FullCalendar
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                    initialView="dayGridMonth"
                    customButtons={{
                      prevBtn: {
                        text: "prev",
                        click: () => {
                          const api = calendarRef.current?.getApi();
                          if (api) {
                            api.prev();
                            const vs = api.view?.currentStart || api.view?.activeStart || api.view?.start;
                            const ve = api.view?.currentEnd || api.view?.activeEnd || api.view?.end;
                            handleDatesSet({ start: vs, end: ve });
                          }
                        },
                      },
                      nextBtn: {
                        text: "next",
                        click: () => {
                          const api = calendarRef.current?.getApi();
                          if (api) {
                            api.next();
                            const vs = api.view?.currentStart || api.view?.activeStart || api.view?.start;
                            const ve = api.view?.currentEnd || api.view?.activeEnd || api.view?.end;
                            handleDatesSet({ start: vs, end: ve });
                          }
                        },
                      },
                      todayBtn: {
                        text: "today",
                        click: () => {
                          const api = calendarRef.current?.getApi();
                          if (api) {
                            api.today();
                            const vs = api.view?.currentStart || api.view?.activeStart || api.view?.start;
                            const ve = api.view?.currentEnd || api.view?.activeEnd || api.view?.end;
                            handleDatesSet({ start: vs, end: ve });
                          }
                        },
                      },
                    }}
                    headerToolbar={{
                      left: "prevBtn,nextBtn todayBtn",
                      center: "title",
                      right: "",
                    }}
                    events={events}
                    // Remove dayCellDidMount - using CSS-only approach for Sunday detection
                    datesSet={handleDatesSet}
                    ref={calendarRef}
                    eventClick={handleEventClick}
                    dateClick={handleDateClick}
                    height="auto"
                  />

                  {/* Professional Calendar Styles */}
                  <style>{`
/* Professional Calendar Styling */
.fc {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.fc-header-toolbar {
  margin-bottom: 1.5rem !important;
}

.fc-button {
  background-color: #6c757d !important;
  border-color: #6c757d !important;
  font-weight: 500;
  padding: 0.375rem 0.75rem;
  border-radius: 0.375rem;
}

.fc-button:hover {
  background-color: #5a6268 !important;
  border-color: #545b62 !important;
}

.fc-button-primary:not(:disabled):active {
  background-color: #545b62 !important;
  border-color: #4e555b !important;
}

.fc-today-button {
  background-color: #0d6efd !important;
  border-color: #0d6efd !important;
}

.fc-today-button:hover {
  background-color: #0b5ed7 !important;
  border-color: #0a58ca !important;
}

/* Sunday cell styles - JavaScript + CSS approach */
.fc-daygrid-day.fc-sunday-cell {
  background-color: #ffe5e5 !important; /* light red background */
}

.fc-daygrid-day.fc-sunday-cell .fc-daygrid-day-number,
.fc-daygrid-day.fc-sunday-cell a.fc-daygrid-day-number {
  color: #dc3545 !important;
  font-weight: 600;
}

.fc-daygrid-day.fc-sunday-cell .fc-daygrid-day-frame {
  background-color: #ffe5e5 !important;
}

/* Event styling */
.fc-event {
  border-radius: 0.25rem !important;
  font-size: 0.875rem !important;
  font-weight: 500 !important;
}

.holiday-event { 
  background-color: #6f42c1 !important; 
  border-color: #6f42c1 !important;
}

.leave-event { 
  background-color: #fd7e14 !important; 
  border-color: #fd7e14 !important;
  color: #fff !important; 
}

/* Calendar grid styling */
.fc-daygrid-day-frame {
  min-height: 100px;
}

.fc-daygrid-day-number {
  font-weight: 500;
  color: #495057;
}

.fc-day-today {
  background-color: #e3f2fd !important;
}

.fc-day-today .fc-daygrid-day-number {
  color:rgb(255, 255, 255) !important;
  font-weight: 600;
}

/* Professional modal styling */
.modal-header {
  border-bottom: 1px solid #e9ecef;
  background-color: #f8f9fa;
}

.modal-title {
  font-weight: 600;
  color: #495057;
}

`}</style>


                  {/* Import modal here */}
                  <HolidayModal
                    modalOpen={modalOpen}
                    formData={formData}
                    handleChange={handleChange}
                    handleSubmit={handleSubmit}
                    handleDelete={handleDelete}
                    isSundaySelected={isSundaySelected}
                    selectedEvent={selectedEvent}
                    setModalOpen={setModalOpen}
                    setSelectedEvent={setSelectedEvent}
                    setSelectedDate={setSelectedDate}
                    isPastDate={
                      formData.date
                        ? new Date(formData.date) < new Date(new Date().setHours(0, 0, 0, 0))
                        : false
                    }
                    canUpdate={canUpdate}
                    canDelete={canDelete}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export Modal */}
      <div id="export_modal" className="modal fade" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                <i className="isax isax-document-download me-2"></i>
                Export Holidays
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
              ></button>
            </div>
            <div className="modal-body">
              {/* Year Selection */}
              <div className="mb-3">
                <label className="form-label">Select Year</label>
                <select
                  className="form-control"
                  value={exportYear}
                  onChange={(e) => setExportYear(parseInt(e.target.value))}
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const year = new Date().getFullYear() - 5 + i;
                    return (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Export Type */}
              <div className="mb-3">
                <label className="form-label">Export Type</label>
                <div className="d-flex gap-3">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="exportType"
                      id="exportYear"
                      value="year"
                      checked={exportType === 'year'}
                      onChange={(e) => setExportType(e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="exportYear">
                      Full Year
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="exportType"
                      id="exportMonths"
                      value="months"
                      checked={exportType === 'months'}
                      onChange={(e) => setExportType(e.target.value)}
                    />
                    <label className="form-check-label" htmlFor="exportMonths">
                      Selected Months
                    </label>
                  </div>
                </div>
              </div>

              {/* Month Selection */}
              {exportType === 'months' && (
                <div className="mb-3">
                  <label className="form-label">Select Months</label>
                  <div className="row">
                    {[
                      'January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'
                    ].map((month, index) => (
                      <div key={month} className="col-md-4 col-sm-6 mb-2">
                        <div className="form-check">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id={`month-${index + 1}`}
                            checked={selectedMonths.includes(index + 1)}
                            onChange={() => handleMonthToggle(index + 1)}
                          />
                          <label className="form-check-label" htmlFor={`month-${index + 1}`}>
                            {month}
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                  {selectedMonths.length === 0 && (
                    <small className="text-danger">Please select at least one month</small>
                  )}
                </div>
              )}

              {/* Export Button */}
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleExport}
                  disabled={exportType === 'months' && selectedMonths.length === 0}
                >
                  <i className="isax isax-document-download me-1"></i>
                  Export CSV
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ToastContainer />
    </>
  );
};

export default ManageHolidaysCalendar;
