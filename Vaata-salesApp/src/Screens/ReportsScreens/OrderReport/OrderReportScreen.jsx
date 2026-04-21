import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Dimensions,
    Alert,
    Platform,
    PermissionsAndroid,
    Text,
    Modal,
    Pressable,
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

import { API, BASE_URL } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import DownloadModal from '../components/DownloadModal';
import ReportFilters from '../components/ReportFilters';
import OrderSummary from './components/OrderSummary';
import OrderCharts from './components/OrderCharts';
import ReportCalendar from '../components/ReportCalendar';
import { OrderCard } from './components/OrderList';
import SuccessModal from '../components/SuccessModal';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'completed':
        case 'delivered':
        case 'success':
        case 'paid':
            return '#2E7D32';
        case 'pending':
        case 'processing':
        case 'in-progress':
            return '#F57C00';
        case 'cancelled':
        case 'failed':
        case 'returned':
        case 'unpaid':
            return '#C62828';
        default:
            return '#666';
    }
};

const formatCurrency = (amount) => `₹${amount.toLocaleString('en-IN')}`;

const formatDate = (dateString) => {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return `${date.getDate()} ${date.toLocaleString('en-US', { month: 'short' })}, ${date.getFullYear()}`;
};

const OrderReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [selectedFilter, setSelectedFilter] = useState('All');
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [allOrders, setAllOrders] = useState([]);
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
    });

    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];
    const statusFilters = ['All', 'Paid', 'Unpaid'];

    useEffect(() => {
        const getUserId = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (id) {
                setAgentId(id);
                loadAllReportData(id);
            }
        };
        getUserId();
    }, []);

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Order Report',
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

    const loadAllReportData = async (id) => {
        if (!id) return;
        setLoading(true);

        try {
            const token = await AsyncStorage.getItem('authToken');
            const response = await axios.post(
                API.ORDERS_BY_EMPLOYEE,
                { employeeId: id },
                {
                    headers: { Authorization: `Bearer ${token}` },
                    params: { limit: 10000, page: 1 },
                }
            );

            if (response.data.success) {
                const rawOrders = response.data.data || [];
                // Data is already normalized on server or we normalize it here once
                const normalized = rawOrders.map(order => ({
                    ...order,
                    id: order.id?.toString(),
                    order_uid: order.order_uid || order.order_no || order.order_number || `ORD-${order.id}`,
                    customerName: order.customer_name || order.shop_name,
                    customerPhone: order.customer_phone || order.wa_phone,
                    address: order.customer_address || order.shipping_address,
                    amount: parseFloat(order.total || order.total_amount || order.amount || 0),
                    order_items: order.items || order.order_items || []
                }));
                setAllOrders(normalized);
            }
        } catch (error) {
            console.error('Error loading order report:', error);
            Alert.alert('Error', 'Failed to load order report data');
        } finally {
            setLoading(false);
        }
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

    const processedData = useMemo(() => {
        // 1. Date Filtering
        let filtered = allOrders;
        if (selectedFilter !== 'All') {
            const today = new Date();
            let startDate, endDate;
            switch (selectedFilter) {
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
                filtered = allOrders.filter(item => {
                    const itemDate = new Date(item.order_date || item.created_at);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // 2. Status Filtering
        if (selectedStatus !== 'All') {
            filtered = filtered.filter(item => {
                const pStatus = (item.payment_status || 'unpaid').toLowerCase();
                const isPaid = pStatus === 'paid' || pStatus === 'success' || pStatus === 'completed';
                return selectedStatus === 'Paid' ? isPaid : !isPaid;
            });
        }

        // 3. Marked Dates
        const marked = {};
        const isMonthly = selectedFilter === 'Monthly';
        allOrders.forEach((item) => {
            const dateStr = (item.order_date || item.created_at || '').split('T')[0];
            if (dateStr) {
                if (!marked[dateStr]) {
                    marked[dateStr] = {
                        dots: [],
                        selected: !isMonthly && dateStr === selectedDate,
                        selectedColor: '#E06C0E',
                    };
                }
                const status = item.status?.toLowerCase() || 'pending';
                const color = getStatusColor(status);
                if (!marked[dateStr].dots.find(d => d.color === color)) {
                    marked[dateStr].dots.push({ key: status, color: color, selectedDotColor: '#fff' });
                }
            }
        });
        if (!isMonthly && !marked[selectedDate]) {
            marked[selectedDate] = { selected: true, selectedColor: '#E06C0E' };
        } else if (!isMonthly) {
            marked[selectedDate].selected = true;
            marked[selectedDate].selectedColor = '#E06C0E';
        }

        // 4. Stats
        const stats = { completed: 0, pending: 0, cancelled: 0, total: 0 };
        filtered.forEach(item => {
            const status = item.status?.toLowerCase();
            const amount = parseFloat(item.total_amount || item.total || 0);
            if (status === 'completed' || status === 'delivered') stats.completed += amount;
            else if (status === 'pending' || status === 'processing') stats.pending += amount;
            else if (status === 'cancelled') stats.cancelled += amount;
            stats.total += amount;
        });

        // 5. Chart Data
        const sortedForCharts = [...filtered].sort((a, b) => new Date(a.order_date || a.created_at) - new Date(b.order_date || b.created_at));
        const dateGroups = {};
        sortedForCharts.forEach(item => {
            const date = (item.order_date || item.created_at || '').split('T')[0];
            if (!date) return;
            if (!dateGroups[date]) dateGroups[date] = { amount: 0, completed: 0, pending: 0, cancelled: 0 };
            const amount = parseFloat(item.total_amount || item.total || 0);
            dateGroups[date].amount += amount;
            const status = item.status?.toLowerCase();
            if (status === 'completed' || status === 'delivered') dateGroups[date].completed++;
            else if (status === 'pending' || status === 'processing') dateGroups[date].pending++;
            else if (status === 'cancelled') dateGroups[date].cancelled++;
        });

        const sortedDates = Object.keys(dateGroups).sort();
        const chartData = {
            labels: sortedDates.map(d => `${new Date(d).getDate()}/${new Date(d).getMonth() + 1}`),
            amounts: sortedDates.map(d => dateGroups[d].amount),
            statusTrend: sortedDates.map(d => [dateGroups[d].completed, dateGroups[d].pending, dateGroups[d].cancelled])
        };

        // 6. Payment Distribution
        let paidCount = 0, unpaidCount = 0;
        filtered.forEach(item => {
            const pStatus = (item.payment_status || 'unpaid').toLowerCase();
            if (pStatus === 'paid' || pStatus === 'success' || pStatus === 'completed') paidCount++;
            else unpaidCount++;
        });
        const paymentData = [
            { name: 'Paid', population: paidCount, color: '#10B981', legendFontColor: '#64748B', legendFontSize: 12 },
            { name: 'Unpaid', population: unpaidCount, color: '#EF4444', legendFontColor: '#64748B', legendFontSize: 12 },
        ];

        return { filteredList: filtered, markedDates: marked, stats, chartData, paymentData };
    }, [allOrders, selectedFilter, selectedDate, selectedStatus]);

    const handleDownload = async (type) => {
        try {
            if (processedData.filteredList.length === 0) {
                Alert.alert('No Data', 'There are no records to download.');
                return;
            }

            if (Platform.OS === 'android' && Platform.Version < 33) {
                const granted = await PermissionsAndroid.requestMultiple([
                    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
                ]);
                if (granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] !== PermissionsAndroid.RESULTS.GRANTED) return;
            }

            const timestamp = new Date().getTime();
            const fileName = `Order_Report_${selectedFilter}_${timestamp}`;
            const downloadDir = Platform.OS === 'android' ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
            let filePath = '';
            let mimeType = '';

            const dataForExport = processedData.filteredList.map(item => {
                const orderItems = item.order_items || item.items || [];
                const itemDetails = orderItems.map(oi => `${oi.product_name || oi.name} (x${oi.quantity || oi.qty}): ${formatCurrency(oi.price || oi.unit_price || 0)}`).join('\n');
                const pStatus = (item.payment_status || 'unpaid').toLowerCase();
                const isPaid = pStatus === 'paid' || pStatus === 'success' || pStatus === 'completed';

                return {
                    Date: formatDate(item.order_date || item.created_at),
                    'Order Code': item.order_uid || item.order_number,
                    Customer: item.customerName || 'Individual Customer',
                    Status: item.status?.toUpperCase(),
                    'Payment Status': isPaid ? 'PAID' : 'UNPAID',
                    'Total Items': orderItems.length,
                    'Total Amount': parseFloat(item.total_amount || item.total || 0),
                    'Items Details': itemDetails
                };
            });

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                const userName = await AsyncStorage.getItem('userName') || 'Employee Name';
                const userEmail = await AsyncStorage.getItem('userEmail') || 'employee@vaata.com';
                const userId = agentId || 'N/A';
                const dateStr = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                const tableHeaders = ['Date', 'Order UID', 'Customer', 'Status', 'Payment', 'Items', 'Amount', 'Details'].map(h => `<th>${h}</th>`).join('');

                const tableRows = dataForExport.map(row => {
                    const statusColor = getStatusColor(row.Status);
                    const paymentColor = row['Payment Status'] === 'PAID' ? '#10B981' : '#EF4444';

                    return `
                        <tr>
                            <td>${row.Date}</td>
                            <td style="font-weight:bold; color:#0F172A; white-space: nowrap;">${row['Order Code']}</td>
                            <td>${row.Customer}</td>
                            <td><span class="status-badge" style="background-color: ${statusColor}; color: white;">${row.Status}</span></td>
                            <td><span class="status-badge" style="background-color: ${paymentColor}; color: white;">${row['Payment Status']}</span></td>
                            <td style="text-align:center;">${row['Total Items']}</td>
                            <td style="font-weight:700; color:#0F172A;">${formatCurrency(row['Total Amount'])}</td>
                            <td style="font-size:7px; line-height:1.2;">${row['Items Details'].replace(/\n/g, '<br/>')}</td>
                        </tr>
                    `;
                }).join('');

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

                const counts = { total: 0, completed: 0, pending: 0, cancelled: 0, paid: 0 };
                processedData.filteredList.forEach(item => {
                    counts.total++;
                    const status = item.status?.toLowerCase();
                    if (status === 'completed' || status === 'delivered') counts.completed++;
                    else if (status === 'pending' || status === 'processing') counts.pending++;
                    else if (status === 'cancelled') counts.cancelled++;

                    const pStatus = (item.payment_status || 'unpaid').toLowerCase();
                    if (pStatus === 'paid' || pStatus === 'success' || pStatus === 'completed') counts.paid++;
                });

                const htmlContent = `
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
                th:nth-child(2) { width: 15%; } /* Order UID */
                th:nth-child(3) { width: 13%; } /* Customer */
                th:nth-child(4) { width: 9%; }  /* Status */
                th:nth-child(5) { width: 9%; }  /* Payment */
                th:nth-child(6) { width: 7%; }  /* Items */
                th:nth-child(7) { width: 12%; } /* Amount */
                th:nth-child(8) { width: 25%; } /* Details */

                .status-badge {
                  padding: 3px 6px;
                  border-radius: 4px;
                  font-size: 8px;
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
                    <img src="${LOGO_BASE64}" class="logo-img" alt="Vaata" />
                    <div style="margin-top: 8px; font-size: 10px; color: #64748B; line-height: 1.4;">
                      4th floor Wescare Towers, 16, Cenotaph Road,<br/>
                      Teynampet, Chennai - 600018<br/>
                      Mobile: 73587 73277
                    </div>
                  </div>
                  <div class="report-title-box">
                    <h1 style="margin-bottom: 4px;">Order Report</h1>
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
                      <div class="info-line"><span class="label">Status:</span> <span class="value">${selectedStatus}</span></div>
                      <div class="info-line"><span class="label">Exported:</span> <span class="value">PDF Document</span></div>
                    </div>
                  </div>
                </div>

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 10px 0; margin-left: -10px;">
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Orders</div>
                      <div class="stat-value" style="color: #1E40AF;">${counts.total}</div>
                      <div style="font-size:10px; color:#1E40AF; margin-top:2px;">${formatCurrency(processedData.stats.total)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Delivered</div>
                      <div class="stat-value" style="color: #065F46;">${counts.completed}</div>
                      <div style="font-size:10px; color:#065F46; margin-top:2px;">${formatCurrency(processedData.stats.completed)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Pending</div>
                      <div class="stat-value" style="color: #92400E;">${counts.pending}</div>
                      <div style="font-size:10px; color:#92400E; margin-top:2px;">${formatCurrency(processedData.stats.pending)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #EF4444;">
                      <div class="stat-label">Cancelled</div>
                      <div class="stat-value" style="color: #991B1B;">${counts.cancelled}</div>
                      <div style="font-size:10px; color:#991B1B; margin-top:2px;">${formatCurrency(processedData.stats.cancelled)}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #6366F1;">
                      <div class="stat-label">Paid Records</div>
                      <div class="stat-value" style="color: #3730A3;">${counts.paid}</div>
                      <div style="font-size:10px; color:#3730A3; margin-top:2px;">${Math.round((counts.paid / (counts.total || 1)) * 100)}% Conversion</div>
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

                const file = await generatePDF({ html: htmlContent, fileName, directory: 'Documents' });
                if (Platform.OS === 'android') {
                    const destPath = `${downloadDir}/${fileName}.pdf`;
                    await RNFS.copyFile(file.filePath, destPath);
                    filePath = destPath;
                } else filePath = file.filePath;

            } else if (type === 'excel') {
                mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                const ws = XLSX.utils.json_to_sheet(dataForExport);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Orders");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');
            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const headers = Object.keys(dataForExport[0]).join(',');
                const rows = dataForExport.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
                filePath = `${downloadDir}/${fileName}.csv`;
                await RNFS.writeFile(filePath, `${headers}\n${rows}`, 'utf8');
            }

            if (Platform.OS === 'android') await RNFS.scanFile(filePath);
            setDownloadedFile({ filePath, mimeType, type });
            setShowSuccessModal(true);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Download failed');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            Share.open({ url: `file://${downloadedFile.filePath}`, type: downloadedFile.mimeType })
                .catch(err => console.log(err));
        }
        setShowSuccessModal(false);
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
        } else handleSuccessShare();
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
                        <Icon name="chevron-down" size={20} color="#64748B" />
                    </TouchableOpacity>
                </View>
            )}

            {selectedFilter === 'Weekly' && (() => {
                const today = new Date();
                const startDate = new Date(today);
                startDate.setDate(today.getDate() - 6);
                const range = `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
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
                    markedDates={processedData.markedDates}
                    hideArrows={selectedFilter === 'Monthly'}
                    disableMonthChange={selectedFilter === 'Monthly'}
                    hideExtraDays={selectedFilter === 'Monthly'}
                />
            )}

            <OrderSummary stats={processedData.stats} formatCurrency={formatCurrency} />
            <OrderCharts chartData={processedData.chartData} categoryData={processedData.paymentData} />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter} Orders</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.filteredList.length} records</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, selectedStatus, processedData, handleDateSelect, handleFilterChange, filters, statusFilters, pickerYear]);

    const renderItem = useCallback(({ item }) => (
        <OrderCard
            item={item}
            formatDate={formatDate}
            formatCurrency={formatCurrency}
            getStatusColor={getStatusColor}
        />
    ), []);

    const renderEmpty = useCallback(() => (
        <View style={styles.emptyState}>
            <Icon name="shopping-bag" size={48} color="#ccc" />
            <Text style={styles.emptyStateText}>No orders found</Text>
            <Text style={styles.emptyStateSubtext}>Try adjusting filters or date range</Text>
        </View>
    ), []);

    return (
        <View style={styles.container}>
            <DownloadModal visible={showDownloadDropdown} onClose={() => setShowDownloadDropdown(false)} onDownload={handleDownload} />
            <SuccessModal visible={showSuccessModal} onClose={() => setShowSuccessModal(false)} onShare={handleSuccessShare} onDownload={handleDownloadAction} message="Report generated successfully" />
            <CustomAlert visible={alertConfig.visible} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))} onConfirm={alertConfig.onConfirm} />

            {loading && allOrders.length === 0 ? (
                <View style={styles.centerLoading}>
                    <ActivityIndicator size="large" color="#E06C0E" />
                </View>
            ) : (
                <FlatList
                    data={processedData.filteredList}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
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

            <Modal visible={isMonthPickerVisible} transparent animationType="fade" onRequestClose={() => setMonthPickerVisible(false)}>
                <Pressable style={styles.monthModalOverlay} onPress={() => setMonthPickerVisible(false)}>
                    <View style={styles.monthModalCard}>
                        <View style={styles.pickerHeader}>
                            <Text style={styles.pickerTitle}>Select Month</Text>
                            <View style={styles.yearSelector}>
                                <TouchableOpacity onPress={() => setPickerYear(prev => prev - 1)} style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-left" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                                <Text style={styles.yearText}>{pickerYear}</Text>
                                <TouchableOpacity onPress={() => setPickerYear(prev => prev + 1)} style={styles.yearArrow}>
                                    <MaterialCommunityIcons name="chevron-right" size={24} color="#E06C0E" />
                                </TouchableOpacity>
                            </View>
                        </View>
                        <View style={styles.monthsGrid}>
                            {Array.from({ length: 12 }).map((_, index) => {
                                const isSelected = new Date(selectedDate).getMonth() === index && new Date(selectedDate).getFullYear() === pickerYear;
                                return (
                                    <TouchableOpacity
                                        key={index}
                                        style={[styles.monthGridItem, isSelected && styles.monthGridItemActive]}
                                        onPress={() => {
                                            setSelectedDate(`${pickerYear}-${String(index + 1).padStart(2, '0')}-01`);
                                            setMonthPickerVisible(false);
                                        }}>
                                        <Text style={[styles.monthGridText, isSelected && styles.monthGridTextActive]}>
                                            {new Date(pickerYear, index).toLocaleString('default', { month: 'short' })}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        <TouchableOpacity style={styles.closePickerButton} onPress={() => setMonthPickerVisible(false)}>
                            <Text style={styles.closePickerText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F6' },
    scrollContent: { padding: 16, paddingBottom: 100 },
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
    monthSelectorValue: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
    monthSelectorHint: { fontSize: 12, color: '#64748B', marginTop: 2 },
    sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: '#18181B' },
    listHeaderSection: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 12, paddingHorizontal: 4 },
    listHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
    listHeaderSubtitle: { fontSize: 13, color: '#6B7280' },
    centerLoading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyStateText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 16 },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },
    monthModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    monthModalCard: { backgroundColor: '#fff', borderRadius: 24, padding: 24, width: '100%', maxWidth: 340, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12 },
    pickerHeader: { alignItems: 'center', marginBottom: 24 },
    pickerTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
    yearSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF7ED', borderRadius: 30, paddingHorizontal: 12, paddingVertical: 8, width: 180 },
    yearArrow: { padding: 4, backgroundColor: '#FFF', borderRadius: 16 },
    yearText: { fontSize: 18, fontWeight: '700', color: '#E06C0E', textAlign: 'center' },
    monthsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 24 },
    monthGridItem: { width: '30%', height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#fff' },
    monthGridItemActive: { backgroundColor: '#E06C0E', borderColor: '#E06C0E' },
    monthGridText: { fontSize: 14, fontWeight: '500', color: '#4B5563' },
    monthGridTextActive: { color: '#FFF', fontWeight: '700' },
    closePickerButton: { paddingVertical: 14, alignItems: 'center', borderRadius: 12, backgroundColor: '#F3F4F6' },
    closePickerText: { fontSize: 15, color: '#374151', fontWeight: '600' },
});

export default OrderReportScreen;
