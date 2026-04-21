import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Platform,
    PermissionsAndroid,
    Text,
    Modal,
    Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import * as XLSX from 'xlsx';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { API, BASE_URL } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

// Components
import DownloadModal from '../components/DownloadModal';
import SuccessModal from '../components/SuccessModal';
import ReportFilters from '../components/ReportFilters';
import ReportCalendar from '../components/ReportCalendar';
import AttendanceSummary from './components/AttendanceSummary';
import AttendanceCharts from './components/AttendanceCharts';
import AttendanceList from './components/AttendanceList';

const AttendanceReportScreen = ({ route, navigation }) => {
    const { t } = useTranslation();
    const { report } = route.params || {};

    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];
    const statusFilters = ['All', 'Present', 'Half Day', 'Absent', 'Leave', 'Holiday'];

    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedFilter, setSelectedFilter] = useState(filters[0]); // All status (Default)
    const [selectedStatus, setSelectedStatus] = useState(statusFilters[0]); // All
    const [markedDates, setMarkedDates] = useState({});
    const [dailyReports, setDailyReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
    const [agentId, setAgentId] = useState(null);
    const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [downloadedFile, setDownloadedFile] = useState(null);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'info',
        onConfirm: null,
        confirmText: 'OK',
        cancelText: 'Cancel',
    });

    const showAlert = (title, message, type = 'info', onConfirm = null, confirmText = 'OK', cancelText = 'Cancel') => {
        setAlertConfig({
            visible: true,
            title,
            message,
            type,
            onConfirm,
            confirmText,
            cancelText,
        });
    };

    const hideAlert = () => {
        setAlertConfig(prev => ({ ...prev, visible: false }));
    };

    useEffect(() => {
        const getUserId = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (id) setAgentId(id);
        };
        getUserId();
    }, []);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Attendance Report',
            headerBackTitleVisible: false,
            headerTitleStyle: {
                fontSize: 18,
                fontWeight: '600',
                color: '#000',
            },
            headerRight: () => (
                <TouchableOpacity style={styles.downloadButton} onPress={() => setShowDownloadDropdown(true)}>
                    <Icon name="share-2" size={20} color="#E06C0E" />
                </TouchableOpacity>
            ),
        });
    }, [report, navigation]);

    useEffect(() => {
        if (agentId) loadReportData();
    }, [selectedDate, selectedFilter, agentId]);

    const loadReportData = async () => {
        if (!agentId) return;
        setLoading(true);
        try {
            const currentMonth = selectedDate.substring(0, 7); // Get current month in YYYY-MM format

            const [attendanceRes, holidaysRes, leavesRes, summaryRes] = await Promise.all([
                axios.get(API.ATTENDANCE_BY_EMPLOYEE(agentId)),
                axios.get(API.HOLIDAYS_GET_ALL),
                axios.get(API.LEAVE_BY_EMPLOYEE(agentId)),
                axios.get(API.ATTENDANCE_SUMMARY(agentId, currentMonth)).catch(() => ({ data: {} }))
            ]);

            const attendanceData = Array.isArray(attendanceRes.data) ? attendanceRes.data :
                (attendanceRes.data.data && Array.isArray(attendanceRes.data.data) ? attendanceRes.data.data : []);

            const holidaysData = Array.isArray(holidaysRes.data) ? holidaysRes.data :
                (holidaysRes.data.data && Array.isArray(holidaysRes.data.data) ? holidaysRes.data.data : []);

            const leavesData = Array.isArray(leavesRes.data) ? leavesRes.data :
                (leavesRes.data.data && Array.isArray(leavesRes.data.data) ? leavesRes.data.data : []);

            console.log('[DEBUG] Raw Leaves Data:', JSON.stringify(leavesData, null, 2));

            // Master data map for merging
            const mergedDataMap = new Map();

            // 1. Process Holidays (Base Layer)
            holidaysData.forEach(holiday => {
                const dateStr = (holiday.date || holiday.holiday_date)?.split('T')[0];
                if (!dateStr) return;

                const [year, month, day] = dateStr.split('-').map(Number);
                const holidayDate = new Date(year, month - 1, day);
                const dateKey = `${holidayDate.getFullYear()}-${String(holidayDate.getMonth() + 1).padStart(2, '0')}-${String(holidayDate.getDate()).padStart(2, '0')}`;

                mergedDataMap.set(dateKey, {
                    date: dateKey,
                    status: 'Holiday',
                    type: 'holiday',
                    holidayName: holiday.name || holiday.holiday_name || 'Public Holiday',
                    dots: [{ key: 'holiday', color: '#7B1FA2' }],
                    total: 0
                });
            });

            // 2. Process Leaves (Middle Layer)
            leavesData.forEach(leave => {
                if (leave.status !== 'Approved') return;

                const startStr = (leave.start_date || leave.from_date || leave.date)?.split('T')[0];
                const endStr = (leave.end_date || leave.to_date || leave.date || leave.from_date)?.split('T')[0];
                if (!startStr || !endStr) return;

                const [sY, sM, sD] = startStr.split('-').map(Number);
                const [eY, eM, eD] = endStr.split('-').map(Number);
                const start = new Date(sY, sM - 1, sD);
                const end = new Date(eY, eM - 1, eD);

                for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    const existing = mergedDataMap.get(dateKey);

                    // Skip if holiday - Holidays take precedence over leaves
                    if (existing?.type === 'holiday') continue;

                    // Handle Half Day Leave logic (API returns "First", "Second" or null)
                    const isHalfDay = !!leave.half_day && leave.half_day !== 'None' && leave.half_day !== 'null';
                    console.log(`[DEBUG] Date: ${dateKey} | Leave ID: ${leave.id} | isHalfDay: ${!!isHalfDay} | half_day: ${leave.half_day}`);

                    const finalStatus = isHalfDay ? 'Half Day' : 'Leave';
                    const dotColor = isHalfDay ? '#F59E0B' : '#1976D2';

                    mergedDataMap.set(dateKey, {
                        date: dateKey,
                        status: finalStatus,
                        type: 'leave',
                        leaveType: leave.leave_type || leave.type || 'Leave',
                        isApprovedLeave: true,
                        isHalfDay: !!isHalfDay,
                        halfDayDetails: leave.half_day,
                        dots: [{ key: 'leave', color: dotColor }],
                        total: 0
                    });
                }
            });

            // 3. Process Attendance (Top Layer - Priority)
            attendanceData.forEach(item => {
                const dateKey = item.date?.split('T')[0];
                if (!dateKey) return;

                const existing = mergedDataMap.get(dateKey) || { date: dateKey, dots: [] };

                let totalHours = parseFloat(item.work_hours || 0);
                if (item.check_in_time && item.check_out_time) {
                    const [inH, inM] = item.check_in_time.split(':').map(Number);
                    const [outH, outM] = item.check_out_time.split(':').map(Number);
                    const diff = (outH * 60 + outM) - (inH * 60 + inM);
                    if (diff > 0) totalHours = diff / 60;
                }

                let dotColor = '#2E7D32';
                if (totalHours > 0 && totalHours < 4.5) dotColor = '#F59E0B';
                else if (item.status?.toLowerCase() === 'absent') dotColor = '#C62828';

                let finalStatus = item.status || (totalHours > 0 ? 'Present' : 'Absent');
                if (totalHours > 0 && totalHours < 4.5) finalStatus = 'Half Day';

                // If no work done, keep existing Holiday/Leave status
                if (totalHours === 0 && (existing.type === 'holiday' || existing.type === 'leave')) {
                    finalStatus = existing.status;
                }

                mergedDataMap.set(dateKey, {
                    ...existing,
                    // Only apply item properties if they are not null/undefined,
                    // and explicitly preserve holidayName and leaveType
                    ...(item.id && { id: item.id }),
                    ...(item.employee_id && { employee_id: item.employee_id }),
                    ...(item.status && { status: finalStatus }), // Use finalStatus determined above
                    ...(item.work_hours && { work_hours: item.work_hours }),
                    ...(item.check_in_time && { check_in_time: item.check_in_time }),
                    ...(item.check_out_time && { check_out_time: item.check_out_time }),
                    ...(item.check_in_location && { check_in_location: item.check_in_location }),
                    ...(item.check_out_location && { check_out_location: item.check_out_location }),
                    ...(item.location && { location: item.location }),
                    ...(item.remarks && { remarks: item.remarks }),
                    ...(item.created_at && { created_at: item.created_at }),
                    ...(item.updated_at && { updated_at: item.updated_at }),

                    date: dateKey,
                    type: (totalHours > 0 || (existing.type !== 'holiday' && existing.type !== 'leave')) ? 'attendance' : existing.type,
                    total: totalHours,
                    check_in: item.check_in_time || existing.check_in,
                    check_out: item.check_out_time || existing.check_out,
                    attendanceLocation: item.check_in_location || item.location || existing.attendanceLocation,
                    // Preserve holidayName and leaveType if they exist from previous layers
                    holidayName: existing.holidayName,
                    leaveType: existing.leaveType,
                    isApprovedLeave: existing.isApprovedLeave,
                    dots: [...existing.dots.filter(d => d.key !== 'attendance'), { key: 'attendance', color: dotColor }]
                });
            });

            const processedData = Array.from(mergedDataMap.values()).sort((a, b) => new Date(b.date) - new Date(a.date));

            console.log('[DEBUG] Processed Data Sample (First 5):', JSON.stringify(processedData.slice(0, 5), null, 2));

            console.log(`[AttendanceReportScreen] Processed ${processedData.length} total entries for agent ${agentId}.`);

            setDailyReports(processedData);
            updateMarkedDates(processedData);
        } catch (error) {
            console.error('[AttendanceReportScreen] Error loading report data:', error);
            showAlert('Error', 'Failed to load report data', 'error');
        } finally {
            setLoading(false);
        }
    };

    const updateMarkedDates = (data) => {
        const marked = {};
        data.forEach((item) => {
            const dots = item.dots || [];

            marked[item.date] = {
                dots: dots,
                selected: item.date === selectedDate,
                selectedColor: '#E06C0E',
            };
        });

        // Ensure selected date is always highlighted even if no data
        if (!marked[selectedDate]) {
            marked[selectedDate] = {
                selected: true,
                selectedColor: '#E06C0E',
            };
        }

        setMarkedDates(marked);
    };

    // --- Filtering Logic ---
    // --- Filtering Logic ---
    const dateFilteredReports = useMemo(() => {
        const filterType = selectedFilter;
        if (filterType === 'All') return dailyReports;

        const today = new Date();
        let startDate, endDate;

        switch (filterType) {
            case 'Daily':
                startDate = new Date(selectedDate);
                startDate.setHours(0, 0, 0, 0);
                endDate = new Date(selectedDate);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'Weekly':
                endDate = new Date(today);
                endDate.setHours(23, 59, 59, 999);
                startDate = new Date(today);
                startDate.setDate(today.getDate() - 6);
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'Monthly':
                const mDate = new Date(selectedDate);
                startDate = new Date(mDate.getFullYear(), mDate.getMonth(), 1);
                endDate = new Date(mDate.getFullYear(), mDate.getMonth() + 1, 0);
                endDate.setHours(23, 59, 59, 999);
                break;
            default:
                return dailyReports;
        }

        return dailyReports.filter((item) => {
            const itemDate = new Date(item.date);
            return itemDate >= startDate && itemDate <= endDate;
        });
    }, [dailyReports, selectedFilter, selectedDate]);

    const filteredReports = useMemo(() => {
        if (selectedStatus === 'All') return dateFilteredReports;
        const statusToMatch = selectedStatus.toLowerCase();

        return dateFilteredReports.filter((item) => {
            const status = item.status?.toLowerCase() || '';
            if (statusToMatch === 'half day') {
                return status === 'half day' || ((status === 'present' || status === 'completed') && item.total < 4.5 && item.total > 0);
            }
            if (statusToMatch === 'present') {
                return (status === 'present' || status === 'completed') && item.total >= 4.5;
            }
            return status === statusToMatch;
        });
    }, [dateFilteredReports, selectedStatus]);

    // --- Stats Logic ---
    const stats = useMemo(() => {
        let present = 0, absent = 0, halfDay = 0, leave = 0, holiday = 0, totalHours = 0;
        dateFilteredReports.forEach(item => {
            const hours = item.total || 0;
            const status = item.status?.toLowerCase() || 'pending';

            totalHours += hours;

            if (status === 'half day') {
                halfDay++;
            } else if (status === 'present' || status === 'completed') {
                if (hours < 4.5 && hours > 0) halfDay++;
                else present++;
            } else if (status === 'absent' || status === 'rejected') {
                absent++;
            } else if (status === 'leave') {
                leave++;
            } else if (status === 'holiday') {
                holiday++;
            } else {
                if (hours > 0) {
                    if (hours < 4.5) halfDay++; else present++;
                } else {
                    absent++;
                }
            }
        });
        return { present, absent, halfDay, leave, holiday, totalHours };
    }, [dateFilteredReports]);

    // --- Chart Data ---
    const chartData = useMemo(() => {
        if (dateFilteredReports.length === 0) return { labels: [], data: [] };

        // Sort by date
        const sorted = [...dateFilteredReports].sort((a, b) => new Date(a.date) - new Date(b.date));

        const labels = sorted.map(item => {
            const d = new Date(item.date);
            return `${d.getDate()}/${d.getMonth() + 1}`;
        });
        const data = sorted.map(item => item.total);

        return { labels, data };
    }, [dateFilteredReports]);

    const categoryData = useMemo(() => [
        { name: 'Present', population: stats.present, color: '#10B981', legendFontColor: '#7F7F7F', legendFontSize: 12 },
        { name: 'Half Day', population: stats.halfDay, color: '#F59E0B', legendFontColor: '#7F7F7F', legendFontSize: 12 },
        { name: 'Leave', population: stats.leave, color: '#1976D2', legendFontColor: '#7F7F7F', legendFontSize: 12 },
        { name: 'Holiday', population: stats.holiday, color: '#7B1FA2', legendFontColor: '#7F7F7F', legendFontSize: 12 },
        { name: 'Absent', population: stats.absent, color: '#EF4444', legendFontColor: '#7F7F7F', legendFontSize: 12 }
    ].filter(item => item.population > 0), [stats]);

    const screenWidth = Dimensions.get('window').width - 32;
    const chartWidth = Math.max(screenWidth, chartData.labels.length * 50);

    const formatCurrency = (amount) => `${parseFloat(amount).toFixed(2)} hrs`;
    const formatDate = (dateString) => new Date(dateString).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'completed':
            case 'present': return '#2E7D32';
            case 'absent':
            case 'rejected': return '#C62828';
            case 'half day': return '#F59E0B';
            case 'leave': return '#1976D2';
            case 'holiday': return '#7B1FA2';
            default: return '#666';
        }
    };

    const handleDownload = async (type) => {
        try {
            if (dateFilteredReports.length === 0) {
                showAlert('No Data', 'There are no records to download.', 'warning');
                return;
            }

            if (Platform.OS === 'android' && Platform.Version < 33) {
                const granted = await PermissionsAndroid.requestMultiple([
                    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                ]);
                if (granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] !== PermissionsAndroid.RESULTS.GRANTED) {
                    console.log('Storage permissions denied.');
                }
            }

            const timestamp = new Date().getTime();
            const fileName = `Attendance_Report_${selectedFilter}_${timestamp}`;
            const headers = ['Date', 'Status', 'Check In', 'Check Out', 'Location', 'Work Hours'];

            const dataForExport = dateFilteredReports.map(item => {
                const totalHours = parseFloat(item.work_hours || item.total || 0);

                const safeFormatTime = (timeStr) => {
                    if (!timeStr || item.type === 'holiday' || item.type === 'leave') return '-';
                    const parts = timeStr.split(':');
                    if (parts.length >= 2) {
                        const date = new Date();
                        date.setHours(parseInt(parts[0], 10));
                        date.setMinutes(parseInt(parts[1], 10));
                        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
                    }
                    return timeStr;
                };

                let displayStatus = (item.status || '-').toUpperCase();
                if (item.holidayName) displayStatus = `HOLIDAY: ${item.holidayName.toUpperCase()}`;
                else if (item.isApprovedLeave) {
                    const leaveSuffix = item.isHalfDay ? 'HALF DAY LEAVE' : (item.leaveType || 'LEAVE');
                    displayStatus = `APPROVED ${leaveSuffix}`.toUpperCase();
                }

                return {
                    Date: formatDate(item.date),
                    Status: displayStatus,
                    'Check In': safeFormatTime(item.check_in),
                    'Check Out': safeFormatTime(item.check_out),
                    Location: item.attendanceLocation || '-',
                    'Work Hours': (item.holidayName || item.isApprovedLeave || item.type === 'leave') && totalHours === 0 ? '-' : `${totalHours.toFixed(2)} hrs`
                };
            });

            const downloadDir = Platform.OS === 'android' ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                const tableHeaders = headers.map(h => `<th>${h}</th>`).join('');

                const tableRows = dataForExport.map(row => {
                    const cells = headers.map(header => {
                        let val = row[header];
                        if (header === 'Status') {
                            let color = '#64748B';
                            const s = val.toLowerCase();
                            if (s === 'present' || s === 'completed') color = '#10B981';
                            else if (s === 'absent' || s === 'rejected') color = '#EF4444';
                            else if (s === 'half day') color = '#F59E0B';
                            else if (s === 'leave') color = '#3B82F6';
                            else if (s === 'holiday') color = '#8B5CF6';
                            return `<td><span class="status-badge" style="background-color: ${color}20; color: ${color};">${val}</span></td>`;
                        }
                        if (header === 'Work Hours') return `<td style="font-weight:bold; color:#E06C0E;">${val}</td>`;
                        return `<td>${val}</td>`;
                    }).join('');
                    return `<tr>${cells}</tr>`;
                }).join('');

                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'employee@vaata.com';
                const userId = agentId || 'N/A';
                const logoBase64 = LOGO_BASE64;

                const generationDate = new Date();
                const dateStr = generationDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = generationDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                // Calculate Report Period
                let reportPeriod = 'All Records';
                if (selectedFilter === 'Daily') {
                    reportPeriod = `Daily (${formatDate(selectedDate)})`;
                } else if (selectedFilter === 'Weekly') {
                    const end = new Date();
                    const start = new Date();
                    start.setDate(end.getDate() - 6);
                    reportPeriod = `Weekly (${formatDate(start)} - ${formatDate(end)})`;
                } else if (selectedFilter === 'Monthly') {
                    const d = new Date(selectedDate);
                    reportPeriod = `Monthly (${d.toLocaleString('en-US', { month: 'long', year: 'numeric' })})`;
                }

                let htmlContent = `
                  <html>
                    <head>
                      <style>
                        @page { margin: 30px; }
                        body { font-family: 'Helvetica', 'Arial', sans-serif; margin: 0; padding: 0; color: #1E293B; background-color: #FFFFFF; }
                        .container { padding: 20px; }
                        .header-container { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #E06C0E; padding-bottom: 15px; margin-bottom: 25px; }
                        .logo-box { width: 60%; }
                        .logo-img { height: 45px; width: auto; margin-bottom: 10px; }
                        .address-text { font-size: 10px; color: #64748B; line-height: 1.4; }
                        .report-title-box { width: 35%; text-align: right; }
                        .report-title-box h1 { margin: 0; font-size: 22px; color: #0F172A; text-transform: uppercase; letter-spacing: 1px; }
                        .report-meta { font-size: 11px; color: #64748B; margin-top: 4px; }
                        
                        .info-grid { display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 15px 0; margin-left: -15px; }
                        .info-col { display: table-cell; width: 50%; vertical-align: top; }
                        .card { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 15px; height: 100px; }
                        .card-header { font-size: 11px; font-weight: 800; color: #E06C0E; text-transform: uppercase; margin-bottom: 10px; border-bottom: 1px solid #CBD5E1; padding-bottom: 5px; letter-spacing: 0.5px; }
                        .info-line { display: flex; margin-bottom: 6px; font-size: 11px; align-items: flex-start; }
                        .label { color: #64748B; font-weight: 500; width: 70px; flex-shrink: 0; }
                        .value { color: #0F172A; font-weight: 700; flex: 1; text-align: left; }
                        
                        .stats-grid { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 25px; }
                        .stat-box { flex: 1; padding: 10px; border-radius: 10px; text-align: center; border: 1px solid #E2E8F0; background-color: #fff; }
                        .stat-label { font-size: 9px; font-weight: bold; text-transform: uppercase; color: #64748B; margin-bottom: 4px; }
                        .stat-value { font-size: 14px; font-weight: 800; color: #0F172A; }

                        table { width: 100%; border-collapse: collapse; font-size: 9px; margin-top: 10px; }
                        th { background-color: #0F172A; color: #FFFFFF; padding: 10px 8px; text-align: left; font-weight: 700; text-transform: uppercase; border: 1px solid #334155; }
                        td { padding: 8px; border: 1px solid #E2E8F0; vertical-align: middle; color: #334155; }
                        tr:nth-child(even) { background-color: #F8FAFC; }
                        
                        .status-badge { padding: 3px 6px; border-radius: 4px; font-size: 8px; font-weight: 800; text-transform: uppercase; }
                        .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #E2E8F0; text-align: center; font-size: 10px; color: #94A3B8; font-style: italic; }
                      </style>
                    </head>
                    <body>
                      <div class="container">
                        <div class="header-container">
                          <div class="logo-box">
                            <img src="${logoBase64}" class="logo-img" alt="Vaata Logo" />
                            <div class="address-text">
                              4th floor Wescare Towers, 16, Cenotaph Road,<br/>
                              Teynampet, Chennai - 600018<br/>
                              Mobile: 73587 73277
                            </div>
                          </div>
                          <div class="report-title-box">
                            <h1>Attendance</h1>
                            <div class="report-meta" style="font-weight: 700; color: #1E293B;">Date: ${dateStr}</div>
                            <div class="report-meta">${timeStr}</div>
                          </div>
                        </div>

                        <div class="info-grid">
                          <div class="info-col">
                            <div class="card">
                              <div class="card-header">Employee Details</div>
                              <div class="info-line"><span class="label">Name:</span> <span class="value">${userName}</span></div>
                              <div class="info-line"><span class="label">ID:</span> <span class="value">${userId}</span></div>
                              <div class="info-line"><span class="label">Email:</span> <span class="value">${userEmail}</span></div>
                            </div>
                          </div>
                          <div class="info-col">
                            <div class="card">
                              <div class="card-header">Report Parameters</div>
                              <div class="info-line"><span class="label">Filter:</span> <span class="value">${selectedFilter}</span></div>
                              <div class="info-line"><span class="label">Period:</span> <span class="value">${reportPeriod}</span></div>
                              <div class="info-line"><span class="label">Generated:</span> <span class="value">${dateStr}</span></div>
                            </div>
                          </div>
                        </div>

                        <div class="stats-grid" style="display: table; width: 100%; border-spacing: 8px 0;">
                          <div style="display: table-cell;" class="stat-box"><div class="stat-label">Present</div><div class="stat-value">${stats.present}</div></div>
                          <div style="display: table-cell;" class="stat-box"><div class="stat-label">Half Day</div><div class="stat-value">${stats.halfDay}</div></div>
                          <div style="display: table-cell;" class="stat-box"><div class="stat-label">Absent</div><div class="stat-value">${stats.absent}</div></div>
                          <div style="display: table-cell;" class="stat-box"><div class="stat-label">Leave</div><div class="stat-value">${stats.leave}</div></div>
                          <div style="display: table-cell;" class="stat-box"><div class="stat-label">Holiday</div><div class="stat-value">${stats.holiday}</div></div>
                          <div style="display: table-cell;" class="stat-box" style="border-color: #E06C0E; background-color: #FFF2E8;"><div class="stat-label" style="color: #E06C0E;">Total Hrs</div><div class="stat-value" style="color: #E06C0E;">${stats.totalHours.toFixed(1)}</div></div>
                        </div>

                        <table>
                          <thead><tr>${tableHeaders}</tr></thead>
                          <tbody>${tableRows}</tbody>
                        </table>

                        <div class="footer">
                          <p>This is a system generated attendance report from Vaata Sales App.</p>
                        </div>
                      </div>
                    </body>
                  </html>
                `;

                const options = { html: htmlContent, fileName: fileName, directory: 'Documents' };
                const file = await generatePDF(options);
                filePath = Platform.OS === 'android' ? `${downloadDir}/${fileName}.pdf` : file.filePath;
                if (Platform.OS === 'android') await RNFS.copyFile(file.filePath, filePath);

            } else if (type === 'excel') {
                mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                const ws = XLSX.utils.json_to_sheet(dataForExport);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Attendance");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');

            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const csvRows = [headers.join(',')];
                dataForExport.forEach(row => {
                    const values = headers.map(header => {
                        const val = String(row[header] || '').replace(/"/g, '""');
                        return `"${val}"`;
                    });
                    csvRows.push(values.join(','));
                });
                filePath = `${downloadDir}/${fileName}.csv`;
                await RNFS.writeFile(filePath, csvRows.join('\n'), 'utf8');
            }

            if (Platform.OS === 'android') await RNFS.scanFile(filePath);
            setDownloadedFile({ filePath, mimeType, type });
            setShowSuccessModal(true);
        } catch (error) {
            console.error('Download error:', error);
            showAlert('Error', `Failed to download: ${error.message}`, 'error');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            Share.open({
                url: `file://${downloadedFile.filePath}`,
                type: downloadedFile.mimeType,
                title: `Share Attendance Report`
            }).catch(() => console.log('Share dismissed'));
            setShowSuccessModal(false);
        }
    };

    const handleDownloadAction = async () => {
        if (!downloadedFile?.filePath) return;

        if (Platform.OS === 'android') {
            setAlertConfig({
                visible: true,
                title: 'Download Complete',
                message: `File saved to Downloads folder:\n${downloadedFile.filePath.split('/').pop()}`,
                type: 'success',
                onConfirm: () => {
                    setAlertConfig(prev => ({ ...prev, visible: false }));
                    setShowSuccessModal(false);
                }
            });
        } else {
            handleSuccessShare();
        }
    };

    const handleMonthSelect = (monthIndex) => {
        const newDate = new Date(pickerYear, monthIndex, 1);
        setSelectedDate(newDate.toISOString().split('T')[0]);
        setMonthPickerVisible(false);
    };

    return (
        <View style={styles.container}>
            <DownloadModal visible={showDownloadDropdown} onClose={() => setShowDownloadDropdown(false)} onDownload={handleDownload} />
            <SuccessModal
                visible={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                onShare={handleSuccessShare}
                onDownload={handleDownloadAction}
                message="File successfully created. You can now share it."
            />

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={hideAlert}
                onConfirm={alertConfig.onConfirm}
                confirmText={alertConfig.confirmText}
                cancelText={alertConfig.cancelText}
            />

            <Modal
                visible={isMonthPickerVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMonthPickerVisible(false)}>
                <Pressable
                    style={styles.monthModalOverlay}
                    onPress={() => setMonthPickerVisible(false)}>
                    <View style={styles.monthModalCard}>
                        <View style={styles.pickerHeader}>
                            <Text style={styles.pickerTitle}>Select Month</Text>
                            <View style={styles.yearSelector}>
                                <TouchableOpacity onPress={() => setPickerYear(y => y - 1)} style={styles.yearArrow}>
                                    <Icon name="chevron-left" size={20} color="#E06C0E" />
                                </TouchableOpacity>
                                <Text style={styles.yearText}>{pickerYear}</Text>
                                <TouchableOpacity onPress={() => setPickerYear(y => y + 1)} style={styles.yearArrow}>
                                    <Icon name="chevron-right" size={20} color="#E06C0E" />
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={styles.monthsGrid}>
                            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((month, index) => (
                                <TouchableOpacity
                                    key={month}
                                    style={[
                                        styles.monthGridItem,
                                        new Date(selectedDate).getMonth() === index &&
                                        new Date(selectedDate).getFullYear() === pickerYear &&
                                        styles.monthGridItemActive
                                    ]}
                                    onPress={() => handleMonthSelect(index)}>
                                    <Text style={[
                                        styles.monthGridText,
                                        new Date(selectedDate).getMonth() === index &&
                                        new Date(selectedDate).getFullYear() === pickerYear &&
                                        styles.monthGridTextActive
                                    ]}>{month}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <TouchableOpacity style={styles.closePickerButton} onPress={() => setMonthPickerVisible(false)}>
                            <Text style={styles.closePickerText}>Close</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <ReportFilters
                    filters={filters}
                    selectedFilter={selectedFilter}
                    onFilterChange={setSelectedFilter}
                    statusFilters={statusFilters}
                    selectedStatus={selectedStatus}
                    onStatusChange={setSelectedStatus}
                    getStatusColor={getStatusColor}
                />

                {selectedFilter === 'Monthly' && (
                    <View style={styles.monthSelectorContainer}>
                        <Text style={styles.sectionTitle}>Reporting Month</Text>
                        <TouchableOpacity
                            style={styles.monthSelectorInput}
                            onPress={() => setMonthPickerVisible(true)}>
                            <View>
                                <Text style={styles.monthSelectorValue}>
                                    {new Date(selectedDate).toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                                </Text>
                                <Text style={styles.monthSelectorHint}>Tap to change month</Text>
                            </View>
                            <Icon name="calendar" size={20} color="#E06C0E" />
                        </TouchableOpacity>
                    </View>
                )}

                {selectedFilter === 'Weekly' && (() => {
                    const today = new Date();
                    const startDate = new Date(today);
                    startDate.setDate(today.getDate() - 6);
                    const options = { month: 'short', day: 'numeric' };
                    const range = `${startDate.toLocaleDateString('en-US', options)} to ${today.toLocaleDateString('en-US', options)}`;
                    return (
                        <View style={styles.monthSelectorContainer}>
                            <Text style={styles.sectionTitle}>Weekly Breakdown</Text>
                            <Text style={styles.rangeText}>{range}</Text>
                        </View>
                    );
                })()}

                {(selectedFilter === 'Daily' || selectedFilter === 'Monthly') && (
                    <ReportCalendar
                        selectedDate={selectedDate}
                        onDateSelect={(day) => setSelectedDate(day.dateString)}
                        markedDates={markedDates}
                        hideArrows={selectedFilter === 'Monthly'}
                        disableMonthChange={selectedFilter === 'Monthly'}
                        hideExtraDays={selectedFilter === 'Monthly'}
                    />
                )}

                <AttendanceSummary stats={stats} formatHours={formatCurrency} />

                <AttendanceCharts chartData={chartData} chartWidth={chartWidth} categoryData={categoryData} />

                <AttendanceList
                    loading={loading}
                    filteredReports={filteredReports}
                    selectedFilter={selectedFilter}
                    formatDate={formatDate}
                    getStatusColor={getStatusColor}
                />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    scrollContent: { padding: 16, paddingBottom: 100 },
    downloadButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF2E8', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 12,
        color: '#18181B',
    },
    monthSelectorInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    monthSelectorValue: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    monthSelectorHint: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    monthSelectorContainer: {
        marginBottom: 20,
    },
    rangeText: {
        fontSize: 16,
        color: '#4B5563',
        fontWeight: '600',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        overflow: 'hidden',
    },
    // Month Picker Modal Styles
    monthModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    monthModalCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
    },
    pickerHeader: {
        alignItems: 'center',
        marginBottom: 24,
    },
    pickerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 16,
    },
    yearSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#FFF7ED',
        borderRadius: 30,
        paddingHorizontal: 16,
        paddingVertical: 10,
        width: 180,
    },
    yearArrow: {
        padding: 6,
        backgroundColor: '#FFF',
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    yearText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#E06C0E',
        textAlign: 'center',
    },
    monthsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginHorizontal: -4,
    },
    monthGridItem: {
        width: '30%',
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#fff',
        marginBottom: 10,
        marginHorizontal: 4,
    },
    monthGridItemActive: {
        backgroundColor: '#E06C0E',
        borderColor: '#E06C0E',
    },
    monthGridText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#4B5563',
    },
    monthGridTextActive: {
        color: '#FFF',
        fontWeight: '700',
    },
    closePickerButton: {
        paddingVertical: 14,
        alignItems: 'center',
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
        marginTop: 10,
    },
    closePickerText: {
        fontSize: 15,
        color: '#374151',
        fontWeight: '600',
    },
});

export default AttendanceReportScreen;
