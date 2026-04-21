import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Dimensions,
    Platform,
    PermissionsAndroid,
    Modal,
    Text,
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

import { API, BASE_URL } from '../../../Config/api';
import CustomAlert from '../../../Components/Common/CustomAlert';
import DownloadModal from '../components/DownloadModal';
import ReportFilters from '../components/ReportFilters';
import LeadsSummary from './components/LeadsSummary';
import LeadsCharts from './components/LeadsCharts';
import ReportCalendar from '../components/ReportCalendar';
import { LeadCard } from './components/LeadsList';
import SuccessModal from '../components/SuccessModal';
import { LOGO_BASE64 } from '../../../Images/LogoBase64';

const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'converted':
            return '#2E7D32'; // Green
        case 'new':
            return '#1E88E5'; // Blue
        case 'contacted':
        case 'follow up':
        case 'followup':
            return '#F57C00'; // Orange
        case 'lost':
            return '#C62828'; // Red
        default:
            return '#666'; // Default color
    }
};

const formatCurrency = (amount) => {
    return `₹${(amount || 0).toLocaleString('en-IN')}`;
};

const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `${day} ${month}, ${year}`;
};

const LeadsReportScreen = ({ route, navigation }) => {
    const { report } = route.params || {};
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [selectedFilter, setSelectedFilter] = useState('All');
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

    const filters = ['All', 'Daily', 'Weekly', 'Monthly'];
    const statusFilters = ['All', 'New', 'Contacted', 'Converted', 'Lost'];
    const [selectedStatus, setSelectedStatus] = useState('All');

    useEffect(() => {
        navigation.setOptions({
            title: report?.title || 'Leads Report',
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
            const url = API.LEADS_BY_EMPLOYEE(agentId);
            const response = await axios.get(url, {
                params: {
                    limit: 100000, // Fetch all records for report
                    page: 1
                }
            });
            const rawData = Array.isArray(response.data)
                ? response.data
                : response.data.data && Array.isArray(response.data.data)
                    ? response.data.data
                    : [];

            const grouped = {};
            rawData.forEach((item) => {
                const dateStr = item.created_at || item.createdAt || '';
                const date = dateStr.includes('T')
                    ? dateStr.split('T')[0]
                    : dateStr.split(' ')[0];
                if (!date) return;

                // Status mapping to standard statuses
                let status = item.status?.toLowerCase() || 'new';
                // You can add logic here to normalize status strings if backend returns variations

                const key = `${date}_${status}`;

                if (!grouped[key])
                    grouped[key] = {
                        date,
                        count: 0,
                        status,
                        items: [],
                    };
                grouped[key].count += 1;
                grouped[key].items.push(item);
            });

            const processedData = Object.values(grouped);
            setDailyReports(processedData);
            updateMarkedDates(processedData);
        } catch (error) {
            console.error('Error loading leads report:', error);
            showAlert('Error', 'Failed to load leads report data', 'error');
        } finally {
            setLoading(false);
        }
    };

    const updateMarkedDates = (data) => {
        const marked = {};
        const isMonthly = selectedFilter === 'Monthly';

        data.forEach((item) => {
            const color = getStatusColor(item.status);
            marked[item.date] = {
                marked: true,
                dotColor: color,
                selected: !isMonthly && item.date === selectedDate,
                selectedColor: '#E06C0E',
            };
        });

        if (!isMonthly) {
            marked[selectedDate] = {
                ...marked[selectedDate],
                selected: true,
                selectedColor: '#E06C0E',
                marked: true,
            };
        }
        setMarkedDates(marked);
    };



    const handleDateSelect = (day) => {
        setSelectedDate(day.dateString);
        if (selectedFilter === 'Monthly') {
            setSelectedFilter('Daily');
        }
    };

    const handleFilterChange = (filter) => {
        setSelectedFilter(filter);
        if (filter === 'All') {
            setSelectedDate(new Date().toISOString().split('T')[0]);
        }
    };

    const processedData = useMemo(() => {
        // 1. Flatten and Date Filter
        let currentList = [];

        if (selectedFilter === 'All') {
            currentList = dailyReports.flatMap(group =>
                group.items.map(item => ({ ...item, _groupDate: group.date }))
            );
        } else {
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
                default:
                    currentList = dailyReports.flatMap(group =>
                        group.items.map(item => ({ ...item, _groupDate: group.date }))
                    );
            }

            if (!currentList.length && selectedFilter !== 'All') {
                currentList = dailyReports.filter((item) => {
                    const itemDate = new Date(item.date);
                    return itemDate >= startDate && itemDate <= endDate;
                }).flatMap(group =>
                    group.items.map(item => ({ ...item, _groupDate: group.date }))
                );
            }
        }

        // 2. Status Filter
        if (selectedStatus !== 'All') {
            currentList = currentList.filter(
                (item) => item.status?.toLowerCase() === selectedStatus.toLowerCase()
            );
        }

        // 3. Calculate Stats, Charts, Categories in one pass
        let converted = 0, newLeads = 0, contacted = 0, lost = 0, total = 0;
        const categories = {};
        const dateGroups = {};

        currentList.forEach(item => {
            // Stats
            const status = item.status?.toLowerCase();
            if (status === 'converted') converted++;
            else if (status === 'new') newLeads++;
            else if (status === 'contacted' || status === 'follow up' || status === 'followup') contacted++;
            else if (status === 'lost') lost++;
            total++;

            // Categories
            const source = item.source ? item.source.toLowerCase() : 'other';
            categories[source] = (categories[source] || 0) + 1;

            // Charts
            const d = item._groupDate || item.date || (item.created_at ? item.created_at.split('T')[0] : '');
            if (d) {
                if (!dateGroups[d]) dateGroups[d] = { new: 0, contacted: 0, converted: 0, lost: 0, total: 0 };
                dateGroups[d].total++;
                if (status === 'new') dateGroups[d].new++;
                else if (status === 'contacted' || status === 'follow up' || status === 'followup') dateGroups[d].contacted++;
                else if (status === 'converted') dateGroups[d].converted++;
                else if (status === 'lost') dateGroups[d].lost++;
            }
        });

        // Format Charts
        const sortedDates = Object.keys(dateGroups).sort((a, b) => new Date(a) - new Date(b));
        const labels = sortedDates.map(d => {
            const date = new Date(d);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const counts = sortedDates.map(d => dateGroups[d].total);
        const statusTrend = sortedDates.map(d => [
            dateGroups[d].new,
            dateGroups[d].contacted,
            dateGroups[d].converted,
            dateGroups[d].lost
        ]);

        // Format Categories
        const formattedCategories = Object.keys(categories).map((cat, idx) => ({
            name: cat.charAt(0).toUpperCase() + cat.slice(1),
            population: categories[cat],
            color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'][idx % 5],
            legendFontColor: '#666',
            legendFontSize: 12,
        }));

        return {
            filteredList: currentList,
            stats: { converted, new: newLeads, contacted, lost, total },
            chartData: { labels, counts, statusTrend },
            categoryData: formattedCategories
        };

    }, [dailyReports, selectedFilter, selectedDate, selectedStatus]);



    const handleDownload = async (type) => {
        try {
            const { stats } = processedData;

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
            const fileName = `Leads_Report_${selectedFilter}_${timestamp}`;

            // Define Headers
            const headers = [
                'Date',
                'Shop Name',
                'Owner Name',
                'Source',
                'Status',
                'Contact Details',
                'Location',
                'Notes'
            ];

            const dataForExport = [];

            processedData.filteredList.forEach((item) => {
                // 1. Contact Details Logic
                const contactDetails = `${item.phone || item.mobile || '-'} / ${item.email || '-'}`;

                // 2. Location Logic
                const location = [
                    item.address,
                    item.city,
                    item.state,
                    item.postal_code
                ].filter(Boolean).join(', ') || '-';

                // 3. Push Data Row
                dataForExport.push({
                    Date: formatDate(item.created_at || item.createdAt || item._groupDate),
                    'Shop Name': item.company_name || item.shop_name || 'N/A',
                    'Owner Name': item.contact_person || item.person_name || 'N/A',
                    Source: item.source || 'N/A',
                    Status: item.status?.toUpperCase(),
                    'Contact Details': contactDetails,
                    Location: location,
                    Notes: item.notes || '-'
                });
            });

            const downloadDir = Platform.OS === 'android'
                ? RNFS.DownloadDirectoryPath
                : RNFS.DocumentDirectoryPath;

            let filePath = '';
            let mimeType = '';

            if (type === 'pdf') {
                mimeType = 'application/pdf';
                // HTML Table Headers
                const tableHeaders = headers.map(h => `<th>${h}</th>`).join('');

                // HTML Table Rows
                const tableRows = dataForExport.map(row => {
                    const cells = headers.map(header => {
                        let val = row[header];

                        if (header === 'Status') {
                            const status = String(val).toLowerCase();
                            let bgColor = '#1E88E5'; // New
                            if (status === 'converted') bgColor = '#10B981';
                            if (status === 'contacted' || status === 'follow up' || status === 'followup') bgColor = '#F59E0B';
                            if (status === 'lost') bgColor = '#EF4444';
                            return `<td><span class="status-badge" style="background-color: ${bgColor}; color: white;">${val}</span></td>`;
                        }

                        if (header === 'Location' || header === 'Notes' || header === 'Contact Details') {
                            return `<td style="font-size:9px; color:#555; white-space: pre-wrap; word-break: break-word; min-width: 100px;">${val}</td>`;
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
                .stat-value { font-size: 15px; font-weight: 800; }
                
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
                th:nth-child(2) { width: 13%; } /* Shop Name */
                th:nth-child(3) { width: 12%; } /* Owner Name */
                th:nth-child(4) { width: 10%; } /* Source */
                th:nth-child(5) { width: 10%; } /* Status */
                th:nth-child(6) { width: 15%; } /* Contact Details */
                th:nth-child(7) { width: 15%; } /* Location */
                th:nth-child(8) { width: 15%; } /* Notes */

                .status-badge {
                  padding: 3px 6px;
                  border-radius: 4px;
                  font-size: 8px;
                  font-weight: 800;
                  display: inline-block;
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
                    <h1 style="margin-bottom: 4px;">Leads Report</h1>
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
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #3B82F6;">
                      <div class="stat-label">Total Leads</div>
                      <div class="stat-value" style="color: #1E40AF;">${stats.total}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #1E88E5;">
                      <div class="stat-label">New</div>
                      <div class="stat-value" style="color: #1E40AF;">${stats.new}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #F59E0B;">
                      <div class="stat-label">Contacted</div>
                      <div class="stat-value" style="color: #92400E;">${stats.contacted}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #10B981;">
                      <div class="stat-label">Converted</div>
                      <div class="stat-value" style="color: #065F46;">${stats.converted}</div>
                    </div>
                  </div>
                  <div style="display: table-cell; width: 20%;">
                    <div class="stat-box" style="border-left: 4px solid #EF4444;">
                      <div class="stat-label">Lost</div>
                      <div class="stat-value" style="color: #991B1B;">${stats.lost}</div>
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
                const ws = XLSX.utils.json_to_sheet(dataForExport);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Leads");
                const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
                filePath = `${downloadDir}/${fileName}.xlsx`;
                await RNFS.writeFile(filePath, wbout, 'base64');

            } else if (type === 'csv') {
                mimeType = 'text/csv';
                const csvRows = [headers.join(',')];

                dataForExport.forEach(row => {
                    const values = headers.map(header => {
                        let val = row[header];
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
            showAlert('Error', `Failed to download: ${error.message}`, 'error');
        }
    };

    const handleSuccessShare = () => {
        if (downloadedFile) {
            Share.open({
                url: `file://${downloadedFile.filePath}`,
                type: downloadedFile.mimeType,
                title: 'Share Leads Report'
            }).catch(err => console.log('Share dismissed', err));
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

    const renderItem = useCallback(({ item }) => (
        <LeadCard
            item={item}
            formatDate={formatDate}
            formatCurrency={formatCurrency}
            getStatusColor={getStatusColor}
        />
    ), []);

    const renderHeader = useCallback(() => (
        <>
            <ReportFilters
                filters={filters}
                selectedFilter={selectedFilter}
                onFilterChange={handleFilterChange}
                statusFilters={statusFilters}
                selectedStatus={selectedStatus}
                onStatusChange={setSelectedStatus}
                getStatusColor={getStatusColor}
            />

            {selectedFilter === 'Monthly' && (() => {
                const [y, m, d] = selectedDate.split('-').map(Number);
                const monthDisplay = new Date(y, m - 1, d).toLocaleDateString('en-US', {
                    month: 'long', year: 'numeric'
                });
                return (
                    <View style={styles.monthSelectorContainer}>
                        <Text style={styles.sectionTitle}>Select Month</Text>
                        <TouchableOpacity
                            style={styles.monthSelectorInput}
                            onPress={() => {
                                setPickerYear(y);
                                setMonthPickerVisible(true);
                            }}>
                            <View>
                                <Text style={styles.monthSelectorValue}>{monthDisplay}</Text>
                                <Text style={styles.monthSelectorHint}>Tap to change month</Text>
                            </View>
                            <Icon name="chevron-down" size={20} color="#64748B" />
                        </TouchableOpacity>
                    </View>
                );
            })()}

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

            <LeadsSummary
                stats={processedData.stats}
            />

            <LeadsCharts
                chartData={processedData.chartData}
                categoryData={processedData.categoryData}
            />

            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{selectedFilter} Leads</Text>
                <Text style={styles.sectionSubtitle}>{processedData.filteredList.length} records</Text>
            </View>
        </>
    ), [selectedFilter, selectedDate, markedDates, processedData, selectedStatus]);

    const renderEmpty = useCallback(() => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Icon name="user-x" size={48} color="#ccc" />
                <Text style={styles.emptyStateText}>No leads found</Text>
                <Text style={styles.emptyStateSubtext}>Try selecting a different date or filter</Text>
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
                message="File successfully created. You can now share it."
            />

            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onConfirm={alertConfig.onConfirm}
                onClose={hideAlert}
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
                    keyExtractor={(item, index) => (item.id || index).toString()}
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
                                const isSelected =
                                    new Date(selectedDate.replace(/-/g, '/')).getMonth() === index &&
                                    new Date(selectedDate.replace(/-/g, '/')).getFullYear() === pickerYear;
                                const monthName = new Date(pickerYear, index, 1).toLocaleString('default', {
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
                                            const formattedMonth = String(index + 1).padStart(2, '0');
                                            setSelectedDate(`${pickerYear}-${formattedMonth}-01`);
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
    scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 100 },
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

    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        marginTop: 16,
    },
    sectionSubtitle: { fontSize: 13, color: '#666' },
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
    emptyStateText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 16 },
    emptyStateSubtext: { fontSize: 13, color: '#999', marginTop: 4 },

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
        // elevation: 10,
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

export default LeadsReportScreen;
