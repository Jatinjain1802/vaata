import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Dimensions,
    Platform,
    PermissionsAndroid,
    Text,
    Modal,
    Pressable,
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
import { API } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

// Components
import DownloadModal from '../components/DownloadModal';
import SuccessModal from '../components/SuccessModal';
import ReportFilters from '../components/ReportFilters';
import ReportCalendar from '../components/ReportCalendar';
import StockSummary from './components/StockSummary';
import StockCharts from './components/StockCharts';
import { StockCard } from './components/StockList';

const StockReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};

    // --- REPORT STATE ---
    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedFilter, setSelectedFilter] = useState('All');

    // All raw data - fetched ONCE on mount
    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [agentId, setAgentId] = useState(null);

    // Download State
    const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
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

    // Month Picker States
    const [isMonthPickerVisible, setMonthPickerVisible] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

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
            title: report?.title || 'Stock Report',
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

    // Fetch ALL data ONCE when agentId is available
    useEffect(() => {
        if (agentId) fetchAllData();
    }, [agentId]);

    // Reset date when switching to 'All' filter
    useEffect(() => {
        if (selectedFilter === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    }, [selectedFilter]);

    // --- DATA FETCHING (ONE-TIME) ---
    const fetchAllData = async () => {
        if (!agentId) return;
        setLoading(true);
        try {
            const response = await axios.get(API.STOCK_BY_SALES_AGENT(agentId));
            const rawData = Array.isArray(response.data) ? response.data :
                (response.data.data && Array.isArray(response.data.data) ? response.data.data : []);

            // Process data: Normalize fields
            const processedData = rawData.map(item => {
                const dateRaw = item.transaction_date || item.created_at || new Date().toISOString();
                let qty = parseFloat(item.quantity) || 0;
                let type = item.type || '';
                let transactionType = item.transaction_type || '';

                // Determine direction
                // "Out" means receiving stock (Debit/Sale/Out) -> Negative
                // "In" means returning stock (Credit/In) -> Positive
                let isOut = false;
                if (type.toLowerCase().includes('out') || type.toLowerCase().includes('sale') || type.toLowerCase().includes('debit')) isOut = true;
                else if (transactionType.toLowerCase() === 'debit') isOut = true;
                else if (qty < 0) isOut = true;

                // Normalize quantity sign
                if (isOut && qty > 0) qty = -qty;
                if (!isOut && qty < 0) qty = Math.abs(qty);

                // Set final type label if missing
                // Now: Out = Received, In = Returned
                if (!type) type = isOut ? 'Stock Received' : 'Stock Returned';

                return {
                    ...item,
                    date: dateRaw.split('T')[0],
                    quantity: qty,
                    status: item.status || 'completed',
                    type: type,
                    direction: isOut ? 'out' : 'in',
                    product_name: item.product_name || item.name || 'Unknown Product',
                    approved_by: item.approved_by || null,
                    approved_at: item.approved_at || item.approved_date || null,
                    rejected_at: item.rejected_at || null,
                    reject_reason: item.reject_reason || item.rejection_reason || null
                };
            });

            // Group by Transaction ID
            const groupedMap = new Map();
            processedData.forEach(item => {
                if (item.transaction_id) {
                    if (groupedMap.has(item.transaction_id)) {
                        const existing = groupedMap.get(item.transaction_id);
                        existing.quantity += item.quantity;
                        existing.subItems.push(item);
                        existing.product_name = `${existing.subItems.length} Products`;
                    } else {
                        groupedMap.set(item.transaction_id, { ...item, subItems: [item] });
                    }
                } else {
                    // Unique fallback key for items without transaction ID
                    const uniqueKey = `no-id-${Math.random().toString(36).substr(2, 9)}`;
                    groupedMap.set(uniqueKey, { ...item, subItems: [item] });
                }
            });

            const groupedTransactions = Array.from(groupedMap.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
            setAllData(groupedTransactions);
        } catch (error) {
            console.error('Error loading stock report:', error);
            showAlert('Error', 'Failed to load stock report', 'error');
        } finally {
            setLoading(false);
        }
    };

    // --- MARKED DATES (useMemo instead of setState) ---
    const markedDates = useMemo(() => {
        const marked = {};
        const isMonthly = selectedFilter === 'Monthly';

        allData.forEach((item) => {
            if (!marked[item.date]) {
                marked[item.date] = {
                    dots: [],
                    selected: !isMonthly && item.date === selectedDate,
                    selectedColor: '#E06C0E',
                };
            }

            const color = item.direction === 'out' ? '#EF4444' : '#10B981';
            if (!marked[item.date].dots.find(d => d.color === color)) {
                marked[item.date].dots.push({ key: item.direction, color: color, selectedDotColor: '#fff' });
            }
        });

        if (!isMonthly) {
            marked[selectedDate] = {
                ...marked[selectedDate],
                selected: true,
                selectedColor: '#E06C0E',
                marked: marked[selectedDate]?.marked || false,
            };
        }
        return marked;
    }, [allData, selectedFilter, selectedDate]);

    // --- DATE HANDLER ---
    const handleDateSelect = useCallback((day) => {
        setSelectedDate(day.dateString);
        if (selectedFilter === 'Monthly') {
            setSelectedFilter('Daily');
        }
    }, [selectedFilter]);

    // --- DATA PROCESSING (all filtering + stats + charts in one useMemo) ---
    const processedData = useMemo(() => {
        // 1. Date Filtering
        let dateFiltered = allData;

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
                dateFiltered = allData.filter(item => {
                    const itemDate = new Date(item.date);
                    return itemDate >= startDate && itemDate <= endDate;
                });
            }
        }

        // 2. Stats
        let totalQuantity = 0;
        let stockIn = 0;
        let stockOut = 0;
        const uniqueTransactionIds = new Set();
        let nonIdCount = 0;

        dateFiltered.forEach(item => {
            const qty = item.quantity;
            totalQuantity += qty;

            if (item.direction === 'out') {
                stockOut += Math.abs(qty);
            } else {
                stockIn += qty;
            }

            if (item.transaction_id) {
                uniqueTransactionIds.add(item.transaction_id);
            } else {
                nonIdCount++;
            }
        });

        const transactionCount = uniqueTransactionIds.size + nonIdCount;

        // 3. Chart Data (Group by Date)
        const groupedByDate = {};
        dateFiltered.forEach(item => {
            const d = item.date;
            if (!groupedByDate[d]) groupedByDate[d] = { net: 0, received: 0, returned: 0 };

            groupedByDate[d].net += item.quantity;

            if (item.quantity > 0) groupedByDate[d].returned += item.quantity;
            else groupedByDate[d].received += Math.abs(item.quantity);
        });

        const sortedDates = Object.keys(groupedByDate).sort((a, b) => new Date(a) - new Date(b));

        const labels = sortedDates.map(dateStr => {
            const d = new Date(dateStr);
            return `${d.getDate()}/${d.getMonth() + 1}`;
        });

        const netQuantities = sortedDates.map(d => groupedByDate[d].net);
        const inOutTrend = sortedDates.map(d => [groupedByDate[d].returned, groupedByDate[d].received]);

        // 4. Category Data (Pie Chart)
        const categoryData = [
            { name: 'Stock Returned', population: stockIn, color: '#10B981', legendFontColor: '#64748B', legendFontSize: 12 },
            { name: 'Stock Received', population: stockOut, color: '#EF4444', legendFontColor: '#64748B', legendFontSize: 12 },
        ].filter(item => item.population > 0);

        return {
            filteredList: dateFiltered,
            stats: { totalQuantity, stockIn, stockOut, transactionCount },
            chartData: { labels, netQuantities, inOutTrend },
            categoryData,
        };
    }, [allData, selectedFilter, selectedDate]);

    const screenWidth = Dimensions.get('window').width - 32;
    const chartWidth = Math.max(screenWidth, processedData.chartData.labels.length * 50);

    const formatCurrency = useCallback((amount) => `${Number(amount).toFixed(0)} units`, []);
    const formatDate = useCallback((dateString) => new Date(dateString).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }), []);

    const getStatusColor = useCallback((status) => {
        switch (status?.toLowerCase()) {
            case 'completed':
            case 'approved': return '#2E7D32';
            case 'pending': return '#F59E0B';
            case 'rejected': return '#C62828';
            default: return '#666';
        }
    }, []);

    // --- DOWNLOAD HANDLER ---
    const handleDownload = async (type) => {
        try {
            if (processedData.filteredList.length === 0) {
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
            const fileName = `Stock_Report_${selectedFilter}_${timestamp}`;
            const headers = ['Date', 'Product', 'Type', 'Txn ID', 'Status', 'Details', 'Quantity'];

            const dataForExport = processedData.filteredList.map(item => {
                let details = '-';
                if (item.status?.toLowerCase() === 'approved') {
                    const by = item.approved_by_name || item.approved_by || 'Admin';
                    const at = item.approved_at ? new Date(item.approved_at).toLocaleDateString() : '';
                    details = `By: ${by} ${at ? `on ${at}` : ''}`;
                } else if (item.status?.toLowerCase() === 'rejected') {
                    const reason = item.rejection_reason || 'No reason provided';
                    const at = item.rejected_at ? new Date(item.rejected_at).toLocaleDateString() : '';
                    details = `Reason: ${reason} ${at ? `on ${at}` : ''}`;
                }

                return {
                    Date: formatDate(item.date),
                    Product: item.product_name,
                    Type: item.type,
                    'Txn ID': item.transaction_id || '-',
                    Status: (item.status || '-').toUpperCase(),
                    Details: details,
                    Quantity: item.quantity,
                };
            });

            const downloadDir = Platform.OS === 'android' ? RNFS.DownloadDirectoryPath : RNFS.DocumentDirectoryPath;
            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                const tableHeadersHtml = headers.map(h => `<th>${h}</th>`).join('');

                // Enhanced PDF Rows
                const tableRows = dataForExport.map(row => {
                    const statusColor = getStatusColor(row.Status);
                    const qty = parseFloat(row.Quantity);
                    const qtyColor = qty >= 0 ? '#10B981' : '#EF4444';

                    return `
                        <tr>
                            <td style="white-space: nowrap;">${row.Date}</td>
                            <td style="font-weight:bold; color:#0F172A;">${row.Product}</td>
                            <td>${row.Type}</td>
                            <td style="font-size:7px; color:#64748B;">${row['Txn ID']}</td>
                            <td><span class="status-badge" style="background-color: ${statusColor}; color: white;">${row.Status}</span></td>
                            <td style="font-size:7px; line-height:1.2; color:#475569;">${row.Details.replace(/\n/g, '<br/>')}</td>
                            <td style="font-weight:700; color:${qtyColor}; text-align: right; font-size: 10px;">${Math.abs(qty)}</td>
                        </tr>
                    `;
                }).join('');

                // User Details
                const userName = await AsyncStorage.getItem('userName') || 'Sales Agent';
                const userEmail = await AsyncStorage.getItem('userEmail') || '';
                const userId = await AsyncStorage.getItem('userId') || 'N/A';

                // Report Period Logic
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

                const logoBase64 = LOGO_BASE64;
                const generationDate = new Date();
                const dateStr = generationDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = generationDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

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
                th:nth-child(2) { width: 18%; } /* Product */
                th:nth-child(3) { width: 12%; } /* Type */
                th:nth-child(4) { width: 10%; } /* ID */
                th:nth-child(5) { width: 10%; } /* Status */
                th:nth-child(6) { width: 20%; } /* Details */
                th:nth-child(7) { width: 10%; } /* Qty */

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
                    <h1 style="margin-bottom: 4px;">Stock Report</h1>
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
                      <div class="info-line"><span class="label">Filter:</span> <span class="value">${selectedFilter}</span></div>
                      <div class="info-line"><span class="label">Exported:</span> <span class="value">PDF Document</span></div>
                    </div>
                  </div>
                </div>

                <div style="display: table; width: 100%; margin-bottom: 25px; border-collapse: separate; border-spacing: 12px 0; margin-left: -12px;">
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Transactions</div>
                      <div class="stat-value" style="color: #1E40AF;">${processedData.stats.transactionCount}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Stock Returned</div>
                      <div class="stat-value" style="color: #065F46;">${processedData.stats.stockIn} units</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #EF4444;">
                      <div class="stat-label">Stock Received</div>
                      <div class="stat-value" style="color: #991B1B;">${processedData.stats.stockOut} units</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 25%;">
                    <div class="stat-box" style="border-left: 4px solid #8B5CF6;">
                      <div class="stat-label">Net Change</div>
                      <div class="stat-value" style="color: #5B21B6;">${Math.abs(processedData.stats.totalQuantity)} units</div>
                    </div>
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>${tableHeadersHtml}</tr>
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

                const options = { html: htmlContent, fileName: fileName, directory: 'Documents' };
                const file = await generatePDF(options);
                filePath = Platform.OS === 'android' ? `${downloadDir}/${fileName}.pdf` : file.filePath;
                if (Platform.OS === 'android') await RNFS.copyFile(file.filePath, filePath);

            } else if (type === 'excel') {
                mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                const ws = XLSX.utils.json_to_sheet(dataForExport);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Stock");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');
            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const csvRows = [headers.join(',')];
                dataForExport.forEach(row => {
                    const values = headers.map(header => `"${row[header]}"`);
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
            showAlert('Error', 'Download failed', 'error');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            Share.open({
                url: `file://${downloadedFile.filePath}`,
                type: downloadedFile.mimeType,
                title: `Share Stock Report`
            }).catch(() => { });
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

    // --- RENDER HEADER (useCallback for FlatList's ListHeaderComponent) ---
    const renderHeader = useCallback(() => (
        <View>
            <ReportFilters
                filters={filters}
                selectedFilter={selectedFilter}
                onFilterChange={setSelectedFilter}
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
                        <Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500' }}>
                            {range}
                        </Text>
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

            <StockSummary stats={processedData.stats} formatCurrency={formatCurrency} />

            <StockCharts
                chartData={processedData.chartData}
                chartWidth={chartWidth}
                categoryData={processedData.categoryData}
            />

            <View style={styles.listHeaderSection}>
                <Text style={styles.listHeaderTitle}>{selectedFilter || 'All'} Records</Text>
                <Text style={styles.listHeaderSubtitle}>{processedData.filteredList.length} Records</Text>
            </View>
        </View>
    ), [selectedFilter, selectedDate, processedData, markedDates, handleDateSelect, filters, pickerYear, chartWidth, formatCurrency]);

    // --- RENDER EMPTY STATE ---
    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="package" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No stock records found</Text>
                <Text style={styles.emptyStateSubtext}>Try selecting a different filter</Text>
            </View>
        );
    }, [loading]);

    // --- RENDER ITEM (useCallback for FlatList) ---
    const renderItem = useCallback(({ item }) => (
        <StockCard
            item={item}
            formatDate={formatDate}
            getStatusColor={getStatusColor}
        />
    ), [formatDate, getStatusColor]);

    return (
        <View style={styles.container}>
            <DownloadModal visible={showDownloadDropdown} onClose={() => setShowDownloadDropdown(false)} onDownload={handleDownload} />
            <SuccessModal
                visible={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                onShare={handleSuccessShare}
                onDownload={handleDownloadAction}
                message="Report generated successfully"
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
                    keyExtractor={(item, index) => `${item.transaction_id || item.id}-${index}`}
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

    // Month/Date Selector Styles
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

export default StockReportScreen;
