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
    ActivityIndicator,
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
import DownloadModal from '../components/DownloadModal';
import ReportFilters from '../components/ReportFilters';
import ExpenseSummary from './components/ExpenseSummary';
import ExpenseCharts from './components/ExpenseCharts';
import ReportCalendar from '../components/ReportCalendar';
import { ExpenseCard } from './components/ExpenseList';
import SuccessModal from '../components/SuccessModal';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

const ExpenseReportScreen = ({ route, navigation }) => {
    const { t } = useTranslation();
    const { report } = route.params || {};

    // Define filters first so we can use them for initial state
    const filters = [t('expenseReportScreen.all'), t('expenseReportScreen.daily'), t('expenseReportScreen.weekly'), t('expenseReportScreen.monthly')];

    // Maps translated filter label → internal English key for logic comparisons
    const getFilterType = useCallback((filter) => {
        const filtersMap = {
            [t('expenseReportScreen.all')]: 'All',
            [t('expenseReportScreen.daily')]: 'Daily',
            [t('expenseReportScreen.weekly')]: 'Weekly',
            [t('expenseReportScreen.monthly')]: 'Monthly'
        };
        return filtersMap[filter] || 'All';
    }, [t]);

    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [selectedFilter, setSelectedFilter] = useState(filters[0]); // Use first filter element

    // --- ALL DATA (fetched once) ---
    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(false);

    // Download State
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

    // const statusFilters = ['All', 'Approved', 'Pending', 'Rejected'];
    const statusFilters = [
        t('expenseReportScreen.all'),
        t('expenseReportScreen.approved'),
        t('expenseReportScreen.pending'),
        t('expenseReportScreen.rejected')
    ];
    const [selectedStatus, setSelectedStatus] = useState(filters[0]); // Use first filter element

    // --- EFFECTS ---
    useEffect(() => {
        const getUserId = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (id) setAgentId(id);
        };
        getUserId();
    }, []);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || t('expenseReportScreen.title'),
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
    }, [report, navigation, t]);

    // Fetch ALL data ONCE when agentId is available
    useEffect(() => {
        if (agentId) {
            fetchAllData();
        }
    }, [agentId]);

    // Reset selectedDate when switching to 'All' filter
    useEffect(() => {
        if (getFilterType(selectedFilter) === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    }, [selectedFilter, getFilterType]);

    // --- DATA FETCHING (ONCE) ---
    const fetchAllData = async () => {
        if (!agentId) return;
        setLoading(true);

        try {
            const token = await AsyncStorage.getItem('token');
            const url = API.GET_ALL_EXPENSES(agentId);
            // Send limit: 2000 to fetch ALL records (server defaults to limit=10)
            const response = await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` },
                params: { limit: 2000 }
            });
            const rawData = Array.isArray(response.data)
                ? response.data
                : response.data.data && Array.isArray(response.data.data)
                    ? response.data.data
                    : [];

            // Store raw flat items directly (same as DemoHandoverReport)
            console.log('[EXPENSE_DEBUG] Raw data count:', rawData.length, 'First item:', JSON.stringify(rawData[0], null, 2));
            setAllData(rawData);
        } catch (error) {
            console.error('Error loading expense report:', error);
            showAlert(t('expenseReportScreen.error'), t('expenseReportScreen.loadError'), 'error');
        } finally {
            setLoading(false);
        }
    };

    // --- STATUS COLOR ---
    const getStatusColor = useCallback((status) => {
        switch (status?.toLowerCase()) {
            case 'completed':
            case 'approved':
            case 'success':
                return '#2E7D32';
            case 'pending':
                return '#F57C00';
            case 'rejected':
            case 'cancelled':
            case 'danger':
                return '#C62828';
            case 'in-progress':
                return '#1E88E5';
            default:
                return '#666';
        }
    }, []);

    // --- MARKED DATES (useMemo instead of useState) ---
    const markedDates = useMemo(() => {
        const marked = {};
        const isMonthly = getFilterType(selectedFilter) === 'Monthly';

        allData.forEach((item) => {
            const dateStr = item.expense_date || item.created_at || '';
            const date = dateStr.includes('T')
                ? dateStr.split('T')[0]
                : dateStr.split(' ')[0];
            if (!date) return;

            if (!marked[date]) {
                marked[date] = {
                    dots: [],
                    selected: !isMonthly && date === selectedDate,
                    selectedColor: '#E06C0E',
                };
            }

            const status = item.status?.toLowerCase() || 'pending';
            const color = getStatusColor(status);
            if (!marked[date].dots.find(d => d.color === color)) {
                marked[date].dots.push({ key: status, color: color, selectedDotColor: '#fff' });
            }
        });

        if (!isMonthly) {
            if (!marked[selectedDate]) {
                marked[selectedDate] = {
                    selected: true,
                    selectedColor: '#E06C0E',
                };
            } else {
                marked[selectedDate].selected = true;
                marked[selectedDate].selectedColor = '#E06C0E';
            }
        }
        return marked;
    }, [allData, selectedFilter, selectedDate, getStatusColor, getFilterType]);

    // --- DATE HANDLING ---
    const handleDateSelect = useCallback((day) => {
        setSelectedDate(day.dateString);
        if (getFilterType(selectedFilter) === 'Monthly') {
            setSelectedFilter(t('expenseReportScreen.daily'));
        }
    }, [selectedFilter, getFilterType, t]);

    const handleFilterChange = useCallback((filter) => {
        setSelectedFilter(filter);
    }, []);

    // --- SINGLE processedData useMemo (same pattern as DemoHandoverReport) ---
    const processedData = useMemo(() => {
        // 1. Date Filtering (on raw flat items, same as DemoHandover)
        let dateFiltered = allData;
        const filterType = getFilterType(selectedFilter);

        if (filterType !== 'All') {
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
            }

            if (startDate && endDate) {
                dateFiltered = allData.filter(item => {
                    const dateStr = item.expense_date || item.created_at || '';
                    const itemDate = new Date(dateStr);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // 2. Status Filtering
        const statusMap = {
            [t('expenseReportScreen.approved')]: 'approved',
            [t('expenseReportScreen.pending')]: 'pending',
            [t('expenseReportScreen.rejected')]: 'rejected'
        };
        const statusToMatch = statusMap[selectedStatus] || null;

        const filteredList = statusToMatch
            ? dateFiltered.filter(item => item.status?.toLowerCase() === statusToMatch)
            : dateFiltered;

        // 3. Summary Stats (from dateFiltered, before status filter)
        let approved = 0, pending = 0, rejected = 0, total = 0;
        dateFiltered.forEach(item => {
            const amount = parseFloat(item.amount) || 0;
            const status = item.status?.toLowerCase();
            if (status === 'approved') approved += amount;
            else if (status === 'pending') pending += amount;
            else if (status === 'rejected') rejected += amount;
            total += amount;
        });
        const stats = { approved, pending, rejected, total };

        // 4. Category Data (from filteredList after status filter)
        const categories = {};
        filteredList.forEach(item => {
            const cat = item.category || 'others';
            categories[cat] = (categories[cat] || 0) + (parseFloat(item.amount) || 0);
        });
        const categoryData = Object.keys(categories).map((cat, idx) => ({
            name: cat.charAt(0).toUpperCase() + cat.slice(1),
            population: categories[cat],
            color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'][idx % 5],
            legendFontColor: '#666',
            legendFontSize: 12,
        }));

        // 5. Chart Data (Group by Date from filteredList)
        const dateGroups = {};
        filteredList.forEach(item => {
            const dateStr = item.expense_date || item.created_at || '';
            const date = dateStr.includes('T')
                ? dateStr.split('T')[0]
                : dateStr.split(' ')[0];
            if (!date) return;

            if (!dateGroups[date]) {
                dateGroups[date] = { amount: 0, count: 0, approved: 0, pending: 0, rejected: 0 };
            }
            dateGroups[date].amount += (parseFloat(item.amount) || 0);
            dateGroups[date].count += 1;

            const status = item.status?.toLowerCase();
            if (status === 'approved') dateGroups[date].approved += 1;
            else if (status === 'pending') dateGroups[date].pending += 1;
            else if (status === 'rejected') dateGroups[date].rejected += 1;
        });

        const sortedDates = Object.keys(dateGroups).sort((a, b) => new Date(a) - new Date(b));
        const labels = sortedDates.map(d => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const amounts = sortedDates.map(d => dateGroups[d].amount);
        const counts = sortedDates.map(d => dateGroups[d].count);
        const statusTrend = sortedDates.map(d => [
            dateGroups[d].approved,
            dateGroups[d].pending,
            dateGroups[d].rejected
        ]);

        const chartData = { labels, amounts, counts, statusTrend };

        console.log('[EXPENSE_DEBUG] processedData - allData:', allData.length, 'dateFiltered:', dateFiltered.length, 'filteredList:', filteredList.length, 'filterType:', filterType, 'selectedStatus:', selectedStatus);
        return { filteredList, stats, chartData, categoryData };
    }, [allData, selectedFilter, selectedDate, selectedStatus, getFilterType, t]);

    const formatCurrency = useCallback((amount) => {
        return `₹${amount.toLocaleString('en-IN')}`;
    }, []);

    const formatDate = useCallback((dateString) => {
        const date = new Date(dateString);
        const day = date.getDate();
        const month = date.toLocaleString('en-US', { month: 'short' });
        const year = date.getFullYear();
        return `${day} ${month}, ${year}`;
    }, []);

    const screenWidth = Dimensions.get('window').width - 32;
    const chartWidth = useMemo(
        () => Math.max(screenWidth, processedData.chartData.labels.length * 60),
        [processedData.chartData, screenWidth]
    );

    // --- DOWNLOAD HANDLER ---
    const handleDownload = async (type) => {
        try {
            if (processedData.filteredList.length === 0) {
                showAlert(t('expenseReportScreen.noData'), t('expenseReportScreen.noRecords'), 'warning');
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
            const fileName = `Expense_Report_${selectedFilter}_${timestamp}`;

            // Define Headers
            const headers = [
                'Date',
                'Expense Code',
                'Category',
                'Description',
                'Status',
                'Status Details',
                'Amount',
                'Receipts'
            ];

            const dataForExport = [];

            // Iterate flat items directly (same as DemoHandoverReport pattern)
            processedData.filteredList.forEach((item) => {
                // 1. Status Details Logic
                let statusDetails = '-';
                if (item.status?.toLowerCase() === 'approved') {
                    const date = item.approved_date ? new Date(item.approved_date).toLocaleString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
                    const name = item.approved_by_name || 'Admin';
                    const role = item.approved_by_role || 'Admin';
                    statusDetails = `Approved by ${name} (${role})\n${date}`;
                } else if (item.status?.toLowerCase() === 'rejected') {
                    const date = item.approved_date ? new Date(item.approved_date).toLocaleString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
                    const name = item.rejected_by_name || 'Admin';
                    const role = item.rejected_by_role || 'Admin';
                    const reason = item.rejection_reason || item.reason || '-';
                    statusDetails = `Rejected by ${name} (${role})\n${date}\nReason: ${reason}`;
                }

                // 2. Receipts Logic and URL Construction
                let receiptUrls = [];
                if (item.receipt_image_urls) {
                    try {
                        const parsed = Array.isArray(item.receipt_image_urls)
                            ? item.receipt_image_urls
                            : JSON.parse(item.receipt_image_urls);
                        receiptUrls = Array.isArray(parsed) ? parsed : [parsed];
                    } catch (e) { receiptUrls = [item.receipt_image_urls]; }
                } else if (item.receipt_img || item.invoice_img || item.image || item.img_url) {
                    receiptUrls = [item.receipt_img || item.invoice_img || item.image || item.img_url];
                }

                const fullReceiptUrls = receiptUrls.map(url => {
                    if (!url || typeof url !== 'string') return '';
                    if (url.startsWith('http')) return url;
                    if (url.startsWith('/')) return `${BASE_URL}${url}`;
                    if (url.startsWith('uploads/')) return `${BASE_URL}/${url}`;
                    const basePath = API.EXPENSE_RECEIPTS.endsWith('/') ? API.EXPENSE_RECEIPTS : `${API.EXPENSE_RECEIPTS}/`;
                    return `${basePath}${url}`;
                }).filter(u => u);

                // 3. Push Data Row
                dataForExport.push({
                    Date: formatDate(item.expense_date || item.created_at),
                    'Expense Code': item.expense_code || '-',
                    Category: item.category || 'General',
                    Description: item.description || item.remarks || item.note || '-',
                    Status: item.status,
                    'Status Details': statusDetails,
                    Amount: parseFloat(item.amount || 0),
                    Receipts: fullReceiptUrls
                });
            });

            // Calculate Totals for Summary
            const totalClaimed = dataForExport.reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);
            const approvedSum = dataForExport.filter(item => item.Status?.toLowerCase() === 'approved').reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);
            const pendingSum = dataForExport.filter(item => item.Status?.toLowerCase() === 'pending').reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);
            const rejectedSum = dataForExport.filter(item => item.Status?.toLowerCase() === 'rejected').reduce((sum, item) => sum + (parseFloat(item.Amount) || 0), 0);

            const downloadDir = Platform.OS === 'android'
                ? RNFS.DownloadDirectoryPath
                : RNFS.DocumentDirectoryPath;

            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                // HTML Table Headers
                const tableHeaders = headers.map(h => `<th>${h}</th>`).join('');

                const tableRows = dataForExport.map(row => {
                    const statusColor = getStatusColor(row.Status);

                    const receiptLinks = Array.isArray(row.Receipts) && row.Receipts.length > 0
                        ? row.Receipts.map((url, idx) =>
                            `<a href="${url}" target="_blank" style="display:block; margin-bottom:4px; color:#E06C0E; text-decoration:none; font-size:7px; font-weight:bold;">View #${idx + 1}</a>`
                        ).join('')
                        : '-';

                    return `
                        <tr>
                            <td style="white-space: nowrap;">${row.Date}</td>
                            <td style="font-weight:bold; color:#0F172A; white-space: nowrap;">${row['Expense Code']}</td>
                            <td>${row.Category}</td>
                            <td style="font-size:7px; line-height:1.2;">${row.Description.replace(/\n/g, '<br/>')}</td>
                            <td><span class="status-badge" style="background-color: ${statusColor}; color: white;">${row.Status}</span></td>
                            <td style="font-size:7px; line-height:1.2; color:#64748B;">${row['Status Details'].replace(/\n/g, '<br/>')}</td>
                            <td style="font-weight:700; color:#0F172A;">${formatCurrency(row.Amount)}</td>
                            <td>${receiptLinks}</td>
                        </tr>
                    `;
                }).join('');

                const counts = { total: 0, approved: 0, pending: 0, rejected: 0 };
                processedData.filteredList.forEach(item => {
                    counts.total++;
                    const status = item.status?.toLowerCase();
                    if (status === 'approved') counts.approved++;
                    else if (status === 'pending') counts.pending++;
                    else if (status === 'rejected') counts.rejected++;
                });

                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'employee@vaata.com';
                const userId = agentId || 'N/A';
                const logoBase64 = LOGO_BASE64;
                const generationDate = new Date();
                const dateStr = generationDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = generationDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                const currentFilterType = getFilterType(selectedFilter);
                let reportPeriod = 'All Time';
                if (currentFilterType === 'Daily') {
                    const date = new Date(selectedDate);
                    reportPeriod = `Daily (${date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })})`;
                } else if (currentFilterType === 'Weekly') {
                    const today = new Date();
                    const startDate = new Date(today);
                    startDate.setDate(today.getDate() - 6);
                    const options = { month: 'short', day: 'numeric' };
                    reportPeriod = `Weekly (${startDate.toLocaleDateString('en-US', options)} - ${today.toLocaleDateString('en-US', options)})`;
                } else if (currentFilterType === 'Monthly') {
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
                
                /* Header Section */
                .header-container { 
                  display: flex; 
                  justify-content: space-between; 
                  align-items: center; 
                  border-bottom: 3px solid #E06C0E; 
                  padding-bottom: 15px; 
                  margin-bottom: 25px; 
                }
                .logo-img { height: 45px; width: auto; }
                .report-title-box { text-align: right; }
                .report-title-box h1 { 
                  margin: 0; 
                  font-size: 24px; 
                  color: #0F172A; 
                  text-transform: uppercase;
                  letter-spacing: 1px;
                }
                .report-meta { font-size: 11px; color: #64748B; margin-top: 4px; }

                /* Info Grid */
                .info-grid { 
                  display: table; 
                  width: 100%; 
                  margin-bottom: 25px; 
                  border-collapse: separate; 
                  border-spacing: 15px 0;
                  margin-left: -15px;
                }
                .info-col { display: table-cell; width: 50%; vertical-align: top; }
                .card { 
                  background-color: #F8FAFC; 
                  border: 1px solid #E2E8F0; 
                  border-radius: 12px; 
                  padding: 15px; 
                }
                .card-header { 
                  font-size: 12px; 
                  font-weight: 800; 
                  color: #E06C0E; 
                  text-transform: uppercase; 
                  margin-bottom: 10px; 
                  border-bottom: 1px solid #CBD5E1;
                  padding-bottom: 5px;
                  letter-spacing: 0.5px;
                }
                .info-line { 
                  display: flex; 
                  justify-content: space-between; 
                  align-items: center;
                  margin-bottom: 6px; 
                  font-size: 13px; 
                }
                .label { color: #64748B; font-weight: 500; }
                .value { color: #0F172A; font-weight: 700; text-align: right; }

                /* Summary Badges */
                .stat-box { 
                   padding: 12px; 
                   border-radius: 10px; 
                   text-align: center;
                   border: 1px solid #E2E8F0;
                }
                .stat-label { font-size: 9px; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; color: #64748B; }
                .stat-value { font-size: 14px; font-weight: 800; }
                
                /* Table Section */
                table { width: 100%; border-collapse: collapse; font-size: 9px; table-layout: fixed; }
                th { 
                  background-color: #0F172A; 
                  color: #FFFFFF; 
                  padding: 10px 6px; 
                  text-align: left; 
                  font-weight: 700; 
                  text-transform: uppercase;
                  font-size: 8px;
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
                th:nth-child(1) { width: 10%; } /* Date */
                th:nth-child(2) { width: 10%; } /* Code */
                th:nth-child(3) { width: 12%; } /* Category */
                th:nth-child(4) { width: 22%; } /* Description */
                th:nth-child(5) { width: 10%; } /* Status */
                th:nth-child(6) { width: 15%; } /* Details */
                th:nth-child(7) { width: 11%; } /* Amount */
                th:nth-child(8) { width: 10%; } /* Proof */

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
                      4th floor Wescare Towers, 16, Cenotaph Road,<br/>
                      Teynampet, Chennai - 600018<br/>
                      Mobile: 73587 73277
                    </div>
                  </div>
                  <div class="report-title-box">
                    <h1 style="margin-bottom: 4px;">Expense Report</h1>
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

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 10px 0; margin-left: -10px;">
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Claims</div>
                      <div class="stat-value" style="color: #1E40AF;">${counts.total}</div>
                      <div style="font-size:10px; color:#1E40AF; margin-top:2px;">${formatCurrency(totalClaimed)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Approved</div>
                      <div class="stat-value" style="color: #065F46;">${counts.approved}</div>
                      <div style="font-size:10px; color:#065F46; margin-top:2px;">${formatCurrency(approvedSum)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Pending</div>
                      <div class="stat-value" style="color: #92400E;">${counts.pending}</div>
                      <div style="font-size:10px; color:#92400E; margin-top:2px;">${formatCurrency(pendingSum)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #EF4444;">
                      <div class="stat-label">Rejected</div>
                      <div class="stat-value" style="color: #991B1B;">${counts.rejected}</div>
                      <div style="font-size:10px; color:#991B1B; margin-top:2px;">${formatCurrency(rejectedSum)}</div>
                    </div>
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>${tableHeaders}</tr>
                  </thead>
                  <tbody>${tableRows}</tbody>
                </table>

                <div class="footer">
                  This is a system-generated report from the Vaata Sales Application.
                </div>
              </div>
            </body>
          </html>
        `;

                const options = {
                    html: htmlContent,
                    fileName: fileName,
                    directory: 'Documents',
                };

                const file = await generatePDF(options);
                if (Platform.OS === 'android') {
                    const destPath = `${downloadDir}/${fileName}.pdf`;
                    await RNFS.copyFile(file.filePath, destPath);
                    filePath = destPath;
                } else {
                    filePath = file.filePath;
                }

            } else if (type === 'excel') {
                mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

                // Prepare Excel-Specific Data (Flatten Arrays)
                const excelData = dataForExport.map(row => {
                    const excelRow = { ...row };
                    // Join receipts with newlines
                    if (Array.isArray(excelRow.Receipts)) {
                        excelRow.Receipts = excelRow.Receipts.join('\n');
                    }
                    return excelRow;
                });

                // Add Summary Rows to Excel
                excelData.push({}); // Empty row
                excelData.push({ Category: 'REPORT SUMMARY', Description: '' });
                excelData.push({ Category: 'Total Expense Claimed', Amount: totalClaimed });
                excelData.push({ Category: 'Approved Amount', Amount: approvedSum });
                excelData.push({ Category: 'Pending Amount', Amount: pendingSum });
                excelData.push({ Category: 'Rejected Amount', Amount: rejectedSum });
                excelData.push({ Category: 'NET TOTAL', Amount: totalClaimed });

                const ws = XLSX.utils.json_to_sheet(excelData);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Expenses");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');

            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const csvRows = [headers.join(',')];

                dataForExport.forEach(row => {
                    const values = headers.map(header => {
                        let val = row[header];

                        // Handle Receipts Array
                        if (header === 'Receipts' && Array.isArray(val)) {
                            val = val.join(' | ');
                        }

                        // Escape quotes
                        const stringVal = String(val || '').replace(/"/g, '""');
                        // Wrap in quotes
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
            showAlert(t('expenseReportScreen.error'), `${t('expenseReportScreen.downloadError')}: ${error.message}`, 'error');
        }
    };

    const shareFile = async (filePath, mimeType, type) => {
        try {
            await Share.open({
                url: `file://${filePath}`,
                type: mimeType,
                title: `Share Expense Report`
            });
        } catch (error) {
            console.log('Share dismissed');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            shareFile(downloadedFile.filePath, downloadedFile.mimeType, downloadedFile.type);
            setShowSuccessModal(false);
        }
    };

    const handleDownloadAction = async () => {
        if (!downloadedFile?.filePath) return;

        if (Platform.OS === 'android') {
            showAlert(
                'Download Complete',
                `File saved to Downloads folder:\n${downloadedFile.filePath.split('/').pop()}`,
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

    // --- FLATLIST RENDER FUNCTIONS (useCallback for performance) ---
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

            {getFilterType(selectedFilter) === 'Monthly' && (
                <View style={styles.monthSelectorContainer}>
                    <Text style={styles.sectionTitle}>{t('expenseReportScreen.selectMonth')}</Text>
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
                            <Text style={styles.monthSelectorHint}>{t('expenseReportScreen.tapToChange')}</Text>
                        </View>
                        <Icon name="chevron-down" size={20} />
                    </TouchableOpacity>
                </View>
            )}

            {getFilterType(selectedFilter) === 'Weekly' && (() => {
                const today = new Date();
                const startDate = new Date(today);
                startDate.setDate(today.getDate() - 6);

                const options = { month: 'short', day: 'numeric' };
                const range = `${startDate.toLocaleDateString('en-US', options)} to ${today.toLocaleDateString('en-US', options)}`;

                return (
                    <View style={styles.monthSelectorContainer}>
                        <Text style={styles.sectionTitle}>{t('expenseReportScreen.weeklyBreakdown')}</Text>
                        <Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500' }}>
                            {range}
                        </Text>
                    </View>
                );
            })()}

            {(getFilterType(selectedFilter) === 'Daily' || getFilterType(selectedFilter) === 'Monthly') && (
                <ReportCalendar
                    selectedDate={selectedDate}
                    onDateSelect={handleDateSelect}
                    markedDates={markedDates}
                    hideArrows={getFilterType(selectedFilter) === 'Monthly'}
                    disableMonthChange={getFilterType(selectedFilter) === 'Monthly'}
                    hideExtraDays={getFilterType(selectedFilter) === 'Monthly'}
                />
            )}

            <ExpenseSummary
                stats={processedData.stats}
                formatCurrency={formatCurrency}
            />

            <ExpenseCharts
                chartData={processedData.chartData}
                chartWidth={chartWidth}
                screenWidth={screenWidth}
                categoryData={processedData.categoryData}
            />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter} {t('expenseReportScreen.list.reports')}</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.filteredList.length} {t('expenseReportScreen.list.records')}</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, selectedStatus, processedData, chartWidth, markedDates,
        handleDateSelect, handleFilterChange, filters, statusFilters, getStatusColor, getFilterType, formatCurrency,
        pickerYear, t, screenWidth]);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="file" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>{t('expenseReportScreen.list.noReports')}</Text>
                <Text style={styles.emptyStateSubtext}>{t('expenseReportScreen.list.tryDifferent')}</Text>
            </View>
        );
    }, [loading, t]);

    const renderItem = useCallback(({ item }) => (
        <ExpenseCard
            item={item}
            formatDate={formatDate}
            formatCurrency={formatCurrency}
            getStatusColor={getStatusColor}
        />
    ), [formatDate, formatCurrency, getStatusColor]);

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
                message={t('expenseReportScreen.successMessage')}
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

            {loading && !processedData.filteredList.length ? (
                <View style={styles.centerLoading}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : (
                <FlatList
                    data={processedData.filteredList}
                    renderItem={renderItem}
                    keyExtractor={(item, index) => `${item.id || item.expense_code}-${index}`}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={styles.scrollContent}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                    removeClippedSubviews={Platform.OS === 'android'}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* MONTH PICKER MODAL */}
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
                            <Text style={styles.pickerTitle}>{t('expenseReportScreen.selectMonth')}</Text>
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
                            <Text style={styles.closePickerText}>{t('expenseReportScreen.cancel')}</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F6' },
    scrollContent: {
        padding: 16,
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
    listHeaderSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    listHeaderTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
    },
    listHeaderSubtitle: {
        fontSize: 13,
        color: '#6B7280',
    },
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
});

export default ExpenseReportScreen;
