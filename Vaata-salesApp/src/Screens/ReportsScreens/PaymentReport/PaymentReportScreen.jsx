import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Platform,
    PermissionsAndroid,
    Text,
    Modal,
    Pressable,
    FlatList,
    ActivityIndicator
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import * as XLSX from 'xlsx';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

import { API, BASE_URL } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import DownloadModal from '../components/DownloadModal'; // Shared component
import ReportFilters from '../components/ReportFilters'; // Shared component
import PaymentSummary from './components/PaymentSummary';
import PaymentCharts from './components/PaymentCharts';
import ReportCalendar from '../components/ReportCalendar'; // Shared component
import PaymentCard from './components/PaymentList'; // Renamed from PaymentList to PaymentCard as we changed the export
import SuccessModal from '../components/SuccessModal'; // Shared component
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'completed':
        case 'approved':
        case 'collected':
        case 'success':
            return '#2E7D32';
        case 'pending':
            return '#F57C00';
        case 'rejected':
        case 'cancelled':
        case 'danger':
            return '#C62828';
        default:
            return '#666';
    }
};

const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN')}`;
};

const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `${day} ${month}, ${year}`;
};

const PaymentReportScreen = ({ route, navigation }) => {
    const { t } = useTranslation();
    const { report } = route.params || {};

    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];

    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [selectedFilter, setSelectedFilter] = useState(filters[0]);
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

    const statusFilters = [
        'All',
        'Approved',
        'Pending',
        'Rejected'
    ];
    const [selectedStatus, setSelectedStatus] = useState(filters[0]);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Payment Report',
            headerBackTitleVisible: false,
            headerTitleStyle: {
                fontSize: 18,
                fontWeight: '600',
                color: '#000',
            },
            headerRight: () => (
                <TouchableOpacity
                    style={styles.downloadButton}
                    onPress={() => setShowDownloadDropdown(true)}>
                    <Icon name="share-2" size={20} color="#E06C0E" />
                </TouchableOpacity>
            ),
        });
    }, [report, navigation]);

    useEffect(() => {
        if (agentId) {
            loadReportData();
        }
    }, [selectedDate, selectedFilter, agentId]);

    const loadReportData = async () => {
        if (!agentId) return;
        setLoading(true);

        try {
            // Fetch both Collections and Requests with increased limit
            const [ordersRes, requestsRes] = await Promise.all([
                axios.get(API.ORDERS_BY_EMPLOYEE, { params: { limit: 2000 } }).catch(e => ({ data: [] })),
                axios.get(API.PAYMENT_REQUEST_GET_ALL, { params: { limit: 2000 } }).catch(e => ({ data: [] }))
            ]);

            const ordersData = Array.isArray(ordersRes.data) ? ordersRes.data : (ordersRes.data?.data || []);
            const requestsData = Array.isArray(requestsRes.data) ? requestsRes.data : (requestsRes.data?.data || []);

            console.log('[PaymentReport] Fetch Success - Orders:', ordersData.length, 'Requests:', requestsData.length);

            // Process Orders - removing the N+1 API call here to prevent lag/crash
            const orders = ordersData.map(item => ({
                ...item,
                type: 'Order',
                status: item.payment_status || item.status || 'Pending',
                date: item.created_at || '',
                amount: parseFloat(item.total || item.amount) || 0,
                payer_name: item.customer_name || item.payer_name || 'Customer',
                // Try to get order unique ID if available in list response, otherwise fallback to ID
                order_uid: item.order_uid || item.invoice_number || item.order_number || item.id
            }));

            // Process Requests - removing the N+1 API call here
            const requests = requestsData.map(item => ({
                ...item,
                type: 'Request',
                status: item.status || 'Pending',
                date: item.created_at || '',
                amount: parseFloat(item.amount) || 0,
                // Order ID for reference
                order_uid: item.order_uid || item.invoice_number || item.order_id
            }));

            // Combine
            const rawData = [...orders, ...requests];

            // Filter for current user if applicable
            const userFilteredData = rawData.filter(item => {
                if (item.employee_id && String(item.employee_id) !== String(agentId)) return false;
                return true;
            });

            const grouped = {};
            userFilteredData.forEach((item) => {
                const dateStr = item.date || '';
                const date = dateStr.includes('T')
                    ? dateStr.split('T')[0]
                    : dateStr.split(' ')[0];
                if (!date) return;

                let status = item.status?.toLowerCase() || 'pending';
                if (status === 'collected') status = 'approved';

                const amount = item.amount;
                const key = `${date}_${status}`;

                if (!grouped[key])
                    grouped[key] = {
                        date,
                        total: 0,
                        count: 0,
                        status, // normalized
                        items: [],
                    };
                grouped[key].total += amount;
                grouped[key].count += 1;
                grouped[key].items.push(item);
            });

            const processedData = Object.values(grouped);
            setDailyReports(processedData);
            updateMarkedDates(processedData);
        } catch (error) {
            console.error('Error loading payment report:', error);
            showAlert('Error', 'Failed to load payment report data.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const updateMarkedDates = (data) => {
        const marked = {};
        const isMonthly = selectedFilter === 'Monthly';

        data.forEach((item) => {
            marked[item.date] = {
                marked: true,
                dotColor: getStatusColor(item.status),
                selected: !isMonthly && item.date === selectedDate,
                selectedColor: '#E06C0E',
            };
        });

        if (!isMonthly) {
            marked[selectedDate] = {
                ...(marked[selectedDate] || {}),
                selected: true,
                selectedColor: '#E06C0E',
                marked: true,
            };
        }
        setMarkedDates(marked);
    };



    const handleDateSelect = useCallback((day) => {
        setSelectedDate(day.dateString);
        if (selectedFilter === 'Monthly') {
            setSelectedFilter('Daily');
        }
    }, [selectedFilter]);

    const handleFilterChange = useCallback((filter) => {
        setSelectedFilter(filter);
        if (filter === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    }, []);

    const dateFilteredReports = useMemo(() => {
        const filtersMap = {
            'All': 'All',
            'Daily': 'Daily',
            'Weekly': 'Weekly',
            'Monthly': 'Monthly'
        };
        const filterType = filtersMap[selectedFilter] || 'All';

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

        return dateFilteredReports.filter(
            (item) => {
                let s = item.status?.toLowerCase();
                return s === statusToMatch;
            }
        );
    }, [dateFilteredReports, selectedStatus]);

    // FLATTEN ITEMS FOR FLATLIST
    const flatListItems = useMemo(() => {
        // We need to verify if flattening preserves the sorting.
        // The dateFilteredReports are NOT explicitly sorted in useMemo, but dailyReports comes from Object.values(grouped).
        // Let's sort them by date desc first to be safe, then flatten.
        const sortedGroups = [...filteredReports].sort((a, b) => new Date(b.date) - new Date(a.date));
        return sortedGroups.flatMap(group => group.items || []);
    }, [filteredReports]);

    const stats = useMemo(() => {
        let approved = 0,
            pending = 0,
            rejected = 0,
            total = 0;
        dateFilteredReports.forEach((group) => {
            const status = group.status?.toLowerCase();
            if (status === 'approved' || status === 'collected') approved += group.total;
            else if (status === 'pending') pending += group.total;
            else if (status === 'rejected') rejected += group.total;
            total += group.total;
        });
        return { approved, pending, rejected, total };
    }, [dateFilteredReports]);

    const categoryData = useMemo(() => {
        const categories = {};
        filteredReports.forEach((group) => {
            group.items?.forEach((item) => {
                let cat = item.payment_mode || item.payment_method || item.mode || item.type || 'Others';

                if (typeof cat === 'string') {
                    const lower = cat.toLowerCase();
                    if (lower.includes('upi') || lower.includes('google') || lower.includes('phone') || lower.includes('gpay')) cat = 'UPI';
                    else if (lower.includes('cash')) cat = 'Cash';
                    else if (lower.includes('cheque') || lower.includes('check')) cat = 'Cheque';
                    else if (lower.includes('card') || lower.includes('credit') || lower.includes('debit')) cat = 'Card';
                    else if (lower.includes('bank') || lower.includes('transfer') || lower.includes('neft') || lower.includes('rtgs')) cat = 'Bank Transfer';
                    else {
                        cat = cat.charAt(0).toUpperCase() + cat.slice(1);
                    }
                }

                categories[cat] = (categories[cat] || 0) + parseFloat(item.amount);
            });
        });
        return Object.keys(categories).map((cat, idx) => ({
            name: cat,
            population: categories[cat],
            color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'][
                idx % 5
            ],
            legendFontColor: '#666',
            legendFontSize: 12,
        }));
    }, [filteredReports]);



    const chartData = useMemo(() => {
        if (filteredReports.length === 0) {
            return { labels: [], amounts: [], counts: [], statusTrend: [] };
        }
        const sortedData = [...filteredReports].sort(
            (a, b) => new Date(a.date) - new Date(b.date)
        );

        const dateGroups = {};
        sortedData.forEach(item => {
            if (!dateGroups[item.date]) {
                dateGroups[item.date] = { approved: 0, pending: 0, rejected: 0 };
            }
            const status = item.status?.toLowerCase();
            if (status === 'approved' || status === 'collected') dateGroups[item.date].approved += item.count;
            else if (status === 'pending') dateGroups[item.date].pending += item.count;
            else if (status === 'rejected') dateGroups[item.date].rejected += item.count;
        });

        const sortedDates = Object.keys(dateGroups).sort((a, b) => new Date(a) - new Date(b));

        const labels = sortedDates.map((d) => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });

        const amounts = sortedDates.map(d => {
            return filteredReports
                .filter(r => r.date === d)
                .reduce((sum, r) => sum + r.total, 0);
        });

        const counts = sortedDates.map(d => {
            return filteredReports
                .filter(r => r.date === d)
                .reduce((sum, r) => sum + r.count, 0);
        });

        const statusTrend = sortedDates.map(d => [
            dateGroups[d].approved,
            dateGroups[d].pending,
            dateGroups[d].rejected
        ]);

        return { labels, amounts, counts, statusTrend };
    }, [filteredReports]);

    const screenWidth = Dimensions.get('window').width - 32;
    const chartWidth = useMemo(
        () => Math.max(screenWidth, chartData.labels.length * 60),
        [chartData, screenWidth]
    );

    const handleDownload = async (type) => {
        try {
            if (flatListItems.length === 0) {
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
            const fileName = `Payment_Report_${selectedFilter}_${timestamp}`;

            // Define Headers
            const headers = [
                'Date',
                'Payer',
                'Method',
                'Order UID',
                'Description',
                'Status',
                'Status Details',
                'Amount',
                'Proof'
            ];

            const dataForExport = [];

            flatListItems.forEach((item, iIndex) => {
                // 1. Status Details Logic
                const formatStatusDate = (dateVal) => {
                    if (!dateVal) return '-';
                    const d = new Date(dateVal);
                    return d.toLocaleString('en-US', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                    });
                };

                let statusDetails = '-';
                if (item.status?.toLowerCase() === 'approved' || item.status?.toLowerCase() === 'collected') {
                    const date = formatStatusDate(item.approved_date || item.date);
                    statusDetails = `Approved\n${date}`;
                } else if (item.status?.toLowerCase() === 'rejected') {
                    const date = formatStatusDate(item.updated_at);
                    const reason = item.rejection_reason || item.reason || '-';
                    statusDetails = `Rejected\n${date}\nReason: ${reason}`;
                } else {
                    statusDetails = 'Pending Approval';
                }

                // 2. Attachments Logic
                let receiptUrls = [];
                if (item.proof_image) {
                    try {
                        const parsed = Array.isArray(item.proof_image) ? item.proof_image : JSON.parse(item.proof_image);
                        receiptUrls = Array.isArray(parsed) ? parsed : [parsed];
                    } catch (e) { receiptUrls = [item.proof_image]; }
                } else if (item.payment_proof || item.image || item.img_url) {
                    receiptUrls = [item.payment_proof || item.image || item.img_url];
                }

                const fullReceiptUrls = receiptUrls.map(url => {
                    if (!url || typeof url !== 'string') return '';
                    if (url.startsWith('http')) return url;
                    if (url.startsWith('/')) return `${BASE_URL}${url}`;
                    const basePath = API.PAYMENT_PROOF_IMAGES.endsWith('/') ? API.PAYMENT_PROOF_IMAGES : `${API.PAYMENT_PROOF_IMAGES}/`;
                    return `${basePath}${url}`;
                }).filter(u => u);

                // 3. Push Data Row
                dataForExport.push({
                    Date: formatDate(item.date),
                    Payer: item.customer_name || item.payer_name || 'Unknown',
                    Method: item.payment_mode || item.payment_method || item.mode || item.type || '-',
                    'Order UID': item.order_uid || item.order_id || item.order_number || '-',
                    Description: item.description || item.notes || '-',
                    Status: item.status,
                    'Status Details': statusDetails,
                    Amount: parseFloat(item.amount || 0),
                    Proof: fullReceiptUrls
                });
            });

            // Calculate Totals for Summary
            const totalClaimed = dataForExport.reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);
            const approvedSum = dataForExport.filter(item => item.Status?.toLowerCase() === 'approved' || item.Status?.toLowerCase() === 'collected').reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);
            const pendingSum = dataForExport.filter(item => item.Status?.toLowerCase() === 'pending').reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);
            const rejectedSum = dataForExport.filter(item => item.Status?.toLowerCase() === 'rejected').reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);

            const downloadDir = Platform.OS === 'android'
                ? RNFS.DownloadDirectoryPath
                : RNFS.DocumentDirectoryPath;

            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                // HTML Generation Logic ...
                // Simplified for brevity in thought but needs to be in code.
                // REUSING THE HTML GENERATION LOGIC FROM PREVIOUS FILE CONTENT but using dataForExport
                const tableHeaders = headers.map(h => `<th>${h}</th>`).join('');

                const tableRows = dataForExport.map(row => {
                    const cells = headers.map(header => {
                        let val = row[header];

                        if (header === 'Amount') return `<td style="font-weight:bold;">${formatCurrency(val)}</td>`;

                        if (header === 'Proof') {
                            if (Array.isArray(val) && val.length > 0) {
                                const links = val.map((url, idx) =>
                                    `<a href="${url}" target="_blank" style="display:block; margin-bottom:4px; color:#3B82F6; text-decoration:underline; font-size:7px;">Proof ${idx + 1}</a>`
                                ).join('');
                                return `<td style="word-break: break-all;">${links}</td>`;
                            }
                            return '<td>-</td>';
                        }
                        if (header === 'Status') {
                            return `<td><span class="status-badge" style="background-color: ${getStatusColor(val)}; color: white;">${val}</span></td>`;
                        }
                        if (header === 'Status Details' || header === 'Description') {
                            const formatted = String(val).replace(/\n/g, '<br/>');
                            return `<td style="font-size:10px; color:#555; white-space: pre-wrap; word-break: break-word; min-width: 120px;">${formatted}</td>`;
                        }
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

                let reportPeriod = 'All Time';
                if (selectedFilter === 'Daily') {
                    const date = new Date(selectedDate);
                    reportPeriod = `Daily (${date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })})`;
                } else if (selectedFilter === 'Weekly') {
                    const today = new Date();
                    const startDate = new Date(today);
                    startDate.setDate(today.getDate() - 6);
                    const options = { month: 'short', day: 'numeric' };
                    reportPeriod = `Weekly (${startDate.toLocaleDateString('en-US', options)} - ${today.toLocaleDateString('en-US', options)})`;
                } else if (selectedFilter === 'Monthly') {
                    const date = new Date(selectedDate);
                    reportPeriod = `Monthly (${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})`;
                }

                let htmlContent = `
          <html>
            <head>
              <style>
                @page { margin: 30px; }
                body { 
                  font-family: 'Helvetica', 'Arial', sans-serif; 
                  margin: 0; 
                  padding: 0; 
                  color: #1E293B; 
                  background-color: #FFFFFF;
                }
                .container { padding: 20px; }
                .header-container { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #E06C0E; padding-bottom: 15px; margin-bottom: 25px; }
                .logo-img { height: 45px; width: auto; }
                .report-title-box { text-align: right; }
                .report-title-box h1 { margin: 0; font-size: 24px; color: #0F172A; text-transform: uppercase; letter-spacing: 1px; }
                .report-meta { font-size: 11px; color: #64748B; margin-top: 4px; }
                .info-grid { display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 15px 0; margin-left: -15px; }
                .info-col { display: table-cell; width: 50%; vertical-align: top; }
                .card { background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 15px; }
                .card-header { font-size: 12px; font-weight: 800; color: #E06C0E; text-transform: uppercase; margin-bottom: 10px; border-bottom: 1px solid #CBD5E1; padding-bottom: 5px; letter-spacing: 0.5px; }
                .info-line { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; font-size: 13px; }
                .label { color: #64748B; font-weight: 500; }
                .value { color: #0F172A; font-weight: 700; text-align: right; }
                .stat-box { flex: 1; padding: 12px; border-radius: 10px; text-align: center; border: 1px solid #E2E8F0; }
                .stat-label { font-size: 10px; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; color: #64748B; }
                .stat-value { font-size: 16px; font-weight: 800; }
                
                /* Table Section */
                table { width: 100%; border-collapse: collapse; font-size: 8px; table-layout: fixed; }
                th { 
                  background-color: #0F172A; 
                  color: #FFFFFF; 
                  padding: 10px 6px; 
                  text-align: left; 
                  font-weight: 700; 
                  text-transform: uppercase;
                  font-size: 7px;
                  letter-spacing: 0.5px;
                  border: 1px solid #334155;
                }
                td { 
                  padding: 8px 6px; 
                  border: 1px solid #E2E8F0; 
                  vertical-align: top; 
                  word-wrap: break-word; 
                  color: #334155;
                }
                tr:nth-child(even) { background-color: #F8FAFC; }
                
                /* Column Widths */
                th:nth-child(1) { width: 9%; }  /* Date */
                th:nth-child(2) { width: 12%; } /* Payer */
                th:nth-child(3) { width: 9%; }  /* Method */
                th:nth-child(4) { width: 11%; } /* Order UID */
                th:nth-child(5) { width: 12%; } /* Description */
                th:nth-child(6) { width: 9%; }  /* Status */
                th:nth-child(7) { width: 16%; } /* Timeline/Reason */
                th:nth-child(8) { width: 11%; } /* Amount */
                th:nth-child(9) { width: 11%; } /* Proof */

                .status-badge {
                  padding: 3px 6px;
                  border-radius: 4px;
                  font-size: 7px;
                  font-weight: 800;
                  display: inline-block;
                  text-transform: uppercase;
                }
                
                .footer { 
                  margin-top: 40px; 
                  padding-top: 20px; 
                  border-top: 1px solid #E2E8F0;
                  text-align: center; 
                  font-size: 10px; 
                  color: #94A3B8; 
                  font-style: italic;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header-container" style="align-items: flex-start;">
                  <div class="logo-box">
                    <img src="${logoBase64}" class="logo-img" alt="Vaata" />
                    <div style="margin-top: 8px; font-size: 10px; color: #64748B; line-height: 1.4;">
                      4th floor Wescare Towers, 16, Cenotaph Road,<br/>Teynampet, Chennai - 600018<br/>Mobile: 73587 73277
                    </div>
                  </div>
                  <div class="report-title-box">
                    <h1 style="margin-bottom: 4px;">Payment Report</h1>
                    <div class="report-meta" style="font-weight: 700; color: #1E293B;">Generated on ${dateStr}</div>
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
                      <div class="info-line"><span class="label">Period:</span> <span class="value">${reportPeriod}</span></div>
                      <div class="info-line"><span class="label">Filter:</span> <span class="value">${selectedStatus}</span></div>
                      <div class="info-line"><span class="label">Exported:</span> <span class="value">PDF Document</span></div>
                    </div>
                  </div>
                </div>

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 12px 0; margin-left: -12px;">
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Volume</div>
                      <div class="stat-value" style="color: #1E40AF;">${formatCurrency(totalClaimed)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Approved</div>
                      <div class="stat-value" style="color: #065F46;">${formatCurrency(approvedSum)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Pending</div>
                      <div class="stat-value" style="color: #92400E;">${formatCurrency(pendingSum)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #EF4444;">
                      <div class="stat-label">Rejected</div>
                      <div class="stat-value" style="color: #991B1B;">${formatCurrency(rejectedSum)}</div>
                    </div>
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>${tableHeaders}</tr>
                  </thead>
                  <tbody>${tableRows}</tbody>
                </table>

                <div class="footer">This is a system-generated report from the Vaata Sales Application.</div>
              </div>
            </body>
          </html>
        `;

                const file = await generatePDF({ html: htmlContent, fileName: fileName, directory: 'Documents' });
                if (Platform.OS === 'android') {
                    const destPath = `${downloadDir}/${fileName}.pdf`;
                    await RNFS.copyFile(file.filePath, destPath);
                    filePath = destPath;
                } else {
                    filePath = file.filePath;
                }
            } else if (type === 'excel') {
                const excelData = dataForExport.map(row => {
                    const excelRow = { ...row };
                    if (Array.isArray(excelRow.Attachments)) {
                        excelRow.Attachments = excelRow.Attachments.join('\n');
                    }
                    return excelRow;
                });

                excelData.push({});
                excelData.push({ Description: 'SUMMARY' });
                excelData.push({ Description: 'Total', Amount: totalClaimed });
                excelData.push({ Description: 'Approved', Amount: approvedSum });
                excelData.push({ Description: 'Pending', Amount: pendingSum });
                excelData.push({ Description: 'Rejected', Amount: rejectedSum });

                const ws = XLSX.utils.json_to_sheet(excelData);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Payments");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');
            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const csvRows = [headers.join(',')];
                dataForExport.forEach(row => {
                    const values = headers.map(header => {
                        let val = row[header];
                        if (header === 'Attachments' && Array.isArray(val)) val = val.join(' | ');
                        const stringVal = String(val || '').replace(/"/g, '""');
                        return `"${stringVal}"`;
                    });
                    csvRows.push(values.join(','));
                });
                filePath = `${downloadDir}/${fileName}.csv`;
                await RNFS.writeFile(filePath, csvRows.join('\n'), 'utf8');
            }

            if (Platform.OS === 'android') {
                await RNFS.scanFile(filePath);
            }

            setDownloadedFile({ filePath, mimeType, type });
            setShowSuccessModal(true);

        } catch (error) {
            console.error('Download error:', error);
            showAlert('Error', `Download failed: ${error.message}`, 'error');
        }
    };

    const shareFile = async (filePath, mimeType) => {
        try {
            await Share.open({
                url: `file://${filePath}`,
                type: mimeType,
                title: `Share Payment Report`
            });
        } catch (error) {
            console.log('Share dismissed');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            shareFile(downloadedFile.filePath, downloadedFile.mimeType);
            setShowSuccessModal(false);
        }
    };

    const handleDownloadAction = () => {
        if (!downloadedFile?.filePath) return;
        if (Platform.OS === 'android') {
            showAlert(
                'Download Complete',
                `File saved to Downloads folder.`,
                'success',
                () => {
                    hideAlert();
                    setShowSuccessModal(false);
                }
            );
        } else {
            handleSuccessShare();
        }
    };

    const renderHeader = useCallback(() => (
        <View>
            <ReportFilters
                filters={filters}
                selectedFilter={selectedFilter}
                onFilterChange={handleFilterChange}
                statusFilters={statusFilters}
                selectedStatus={selectedStatus}
                onStatusChange={setSelectedStatus}
                getStatusColor={getStatusColor}
            />

            {selectedFilter === 'Monthly' && (
                <View style={styles.monthSelectorContainer}>
                    <Text style={styles.sectionTitle}>Select Month</Text>
                    <TouchableOpacity
                        style={styles.monthSelectorInput}
                        onPress={() => {
                            const currentYear = new Date(selectedDate).getFullYear();
                            setPickerYear(currentYear);
                            setMonthPickerVisible(true);
                        }}>
                        <View>
                            <Text style={styles.monthSelectorValue}>
                                {new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                            </Text>
                            <Text style={styles.monthSelectorHint}>Tap to change month</Text>
                        </View>
                        <Icon name="chevron-down" size={20} />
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
                        <Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500' }}>{range}</Text>
                    </View>
                );
            })()}

            {(selectedFilter === 'Daily' || selectedFilter === 'Monthly') && (
                <ReportCalendar
                    selectedDate={selectedDate}
                    onDateSelect={handleDateSelect}
                    markedDates={markedDates}
                    hideArrows={selectedFilter === 'Monthly'}
                    disableMonthChange={selectedFilter === 'Monthly'}
                    hideExtraDays={selectedFilter === 'Monthly'}
                />
            )}

            <PaymentSummary
                stats={stats}
                formatCurrency={formatCurrency}
            />

            <PaymentCharts
                chartData={chartData}
                chartWidth={chartWidth}
                categoryData={categoryData}
            />

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Reports</Text>
                <Text style={styles.sectionSubtitle}>
                    {flatListItems.length} Records
                </Text>
            </View>
        </View>
    ), [filters, selectedFilter, selectedStatus, markedDates, stats, chartData, categoryData, flatListItems, pickerYear, selectedDate, selectedStatus]);

    const renderItem = useCallback(({ item, index }) => (
        <PaymentCard
            item={item}
            formatDate={formatDate}
            formatCurrency={formatCurrency}
            getStatusColor={getStatusColor}
        />
    ), []);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="file" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No payment reports found</Text>
                <Text style={styles.emptyStateSubtext}>Try adjusting the filters</Text>
            </View>
        );
    }, [loading]);

    return (
        <View style={styles.container}>
            <DownloadModal
                visible={showDownloadDropdown}
                onClose={() => setShowDownloadDropdown(false)}
                onDownload={handleDownload}
            />

            <SuccessModal
                visible={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                onShare={handleSuccessShare}
                onDownload={handleDownloadAction}
                message="Report generated successfully!"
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

            {loading && flatListItems.length === 0 ? (
                <View style={styles.centerLoading}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : (
                <FlatList
                    data={flatListItems}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => `${item.id || item._id || 'item'}-${index}`}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={styles.scrollContent}
                    initialNumToRender={10}
                    maxToRenderPerBatch={20}
                    windowSize={15}
                    removeClippedSubviews={Platform.OS === 'android'}
                    showsVerticalScrollIndicator={false}
                />
            )}

            <Modal
                visible={isMonthPickerVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setMonthPickerVisible(false)}>
                <Pressable
                    style={styles.monthModalOverlay}
                    onPress={() => setMonthPickerVisible(false)}>
                    <View style={styles.monthModalCard}>
                        <View style={styles.pickerHeader}>
                            <Text style={styles.pickerTitle}>Select Month</Text>
                            <View style={styles.yearSelector}>
                                <TouchableOpacity
                                    onPress={() => setPickerYear((prev) => prev - 1)}
                                    style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-left" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                                <Text style={styles.yearText}>{pickerYear}</Text>
                                <TouchableOpacity
                                    onPress={() => setPickerYear((prev) => prev + 1)}
                                    style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-right" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.monthsGrid}>
                            {Array.from({ length: 12 }).map((_, index) => {
                                const monthNum = String(index + 1).padStart(2, '0');
                                const monthValue = `${pickerYear}-${monthNum}-01`;
                                const isSelected =
                                    new Date(selectedDate).getMonth() === index &&
                                    new Date(selectedDate).getFullYear() === pickerYear;
                                const date = new Date(pickerYear, index);
                                const monthName = date.toLocaleString('default', {
                                    month: 'short',
                                });

                                return (
                                    <TouchableOpacity
                                        key={index}
                                        style={[
                                            styles.monthGridItem,
                                            isSelected && styles.monthGridItemActive,
                                        ]}
                                        onPress={() => {
                                            setSelectedDate(monthValue);
                                            setMonthPickerVisible(false);
                                        }}>
                                        <Text
                                            style={[
                                                styles.monthGridText,
                                                isSelected && styles.monthGridTextActive,
                                            ]}>
                                            {monthName}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <TouchableOpacity
                            style={styles.closePickerButton}
                            onPress={() => setMonthPickerVisible(false)}>
                            <Text style={styles.closePickerText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 100,
    },
    downloadButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF2E8',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#FFE0B2',
    },
    monthSelectorContainer: {
        marginBottom: 16,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    monthSelectorInput: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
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
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 12,
        color: '#18181B',
    },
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
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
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
        paddingHorizontal: 12,
        paddingVertical: 8,
        width: 180,
    },
    yearArrow: {
        padding: 4,
        backgroundColor: '#FFF',
        borderRadius: 16,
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
        gap: 12,
        marginBottom: 24,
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
    },
    closePickerText: {
        fontSize: 15,
        color: '#374151',
        fontWeight: '600',
    },
    // New Styles
    centerLoading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyStateText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
    },
    emptyStateSubtext: {
        fontSize: 13,
        color: '#999',
        marginTop: 4,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 12,
    },
    sectionSubtitle: {
        fontSize: 13,
        color: '#666',
    },
});

export default PaymentReportScreen;
