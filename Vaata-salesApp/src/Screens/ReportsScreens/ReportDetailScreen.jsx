import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import RNFS from 'react-native-fs';
import * as XLSX from 'xlsx';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';

// Components
import DownloadModal from './components/DownloadModal';
import ReportFilters from './components/ReportFilters';
import ReportSummary from './components/ReportSummary';
import ReportCharts from './components/ReportCharts';
import ReportCalendar from './components/ReportCalendar';
import ReportList from './components/ReportList';
import CustomAlert from '../../Components/Common/CustomAlert';

const ReportDetailScreen = ({ route, navigation }) => {
  const { report } = route.params || {};
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [selectedFilter, setSelectedFilter] = useState('Weekly');
  const [markedDates, setMarkedDates] = useState({});
  const [dailyReports, setDailyReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDownloadDropdown, setShowDownloadDropdown] = useState(false);
  const [agentId, setAgentId] = useState(null);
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

  const filters = ['Weekly', 'Monthly', 'Daily', 'All'];
  const statusFilters = ['All', 'Approved', 'Pending', 'Rejected'];
  const [selectedStatus, setSelectedStatus] = useState('All');

  useEffect(() => {
    if (report) {
      navigation.setOptions({
        title: report.title,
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
            <Icon name="download" size={20} color="#E06C0E" />
          </TouchableOpacity>
        ),
      });
    }
  }, [report, navigation]);

  useEffect(() => {
    if (agentId) {
      loadReportData();
    }
  }, [selectedDate, selectedFilter, agentId]);

  const loadReportData = async () => {
    if (!report || !agentId) return;
    setLoading(true);

    try {
      let data = [];
      let url = '';
      let transformFn = null;

      switch (report.id) {
        case 5: // Expense Report
          url = API.GET_ALL_EXPENSES(agentId);
          transformFn = (resData) => {
            const grouped = {};
            resData.forEach((item) => {
              const date = item.expense_date
                ? item.expense_date.split('T')[0]
                : item.created_at?.split('T')[0];
              if (!date) return;
              const status = item.status?.toLowerCase() || 'pending';
              const amount = parseFloat(item.amount) || 0;
              const key = `${date}_${status}`;

              if (!grouped[key])
                grouped[key] = {
                  date,
                  total: 0,
                  count: 0,
                  status,
                  items: [],
                };
              grouped[key].total += amount;
              grouped[key].count += 1;
              grouped[key].items.push(item);
            });
            return Object.values(grouped);
          };
          break;
        case 4: // Attendance Report
          url = API.ATTENDANCE_BY_EMPLOYEE(agentId);
          transformFn = (resData) => {
            return resData.map((item) => ({
              date: item.date?.split('T')[0],
              total: item.work_hours || 0, // Using work hours as 'total' for attendance
              count: 1,
              status: item.status === 'Present' ? 'completed' : 'pending',
            }));
          };
          break;
        case 7: // Stock Report
          url = API.STOCK_BY_SALES_AGENT(agentId);
          transformFn = (resData) => {
            const grouped = {};
            resData.forEach((item) => {
              const date =
                item.transaction_date?.split('T')[0] ||
                item.created_at?.split('T')[0];
              if (!date) return;
              const status = item.status?.toLowerCase() || 'completed';
              const key = `${date}_${status}`;
              if (!grouped[key])
                grouped[key] = { date, total: 0, count: 0, status };
              grouped[key].total += parseFloat(item.quantity) || 0;
              grouped[key].count += 1;
            });
            return Object.values(grouped);
          };
          break;
        case 2: // Order Report
          url = `${API.ORDERS_BY_EMPLOYEE}?employee_id=${agentId}`;
          transformFn = (resData) => {
            const grouped = {};
            resData.forEach((item) => {
              const date =
                item.order_date?.split('T')[0] ||
                item.created_at?.split('T')[0];
              if (!date) return;
              const status = item.status?.toLowerCase() || 'pending';
              const key = `${date}_${status}`;
              if (!grouped[key])
                grouped[key] = { date, total: 0, count: 0, status };
              grouped[key].total += parseFloat(item.total_amount) || 0;
              grouped[key].count += 1;
            });
            return Object.values(grouped);
          };
          break;
        case 1: // Sales Report (Mapping to Targets if available, else Orders)
          url = API.SALES_TARGET_EMPLOYEE(new Date().getMonth() + 1, agentId);
          transformFn = (resData) => {
            return resData.map((item) => ({
              date: item.date || new Date().toISOString().split('T')[0],
              total: item.achieved_amount || item.amount || 0,
              count: 1,
              status: 'completed',
            }));
          };
          break;
        default:
          setTimeout(() => {
            const mockData = generateMockReportData();
            setDailyReports(mockData);
            updateMarkedDates(mockData);
            setLoading(false);
          }, 500);
          return;
      }

      if (url) {
        const response = await axios.get(url);
        const rawData = Array.isArray(response.data)
          ? response.data
          : response.data.data && Array.isArray(response.data.data)
            ? response.data.data
            : [];
        const processedData = transformFn ? transformFn(rawData) : rawData;
        setDailyReports(processedData);
        updateMarkedDates(processedData);
      }
    } catch (error) {
      console.error(`Error loading ${report.title}:`, error);
      const mockData = generateMockReportData();
      setDailyReports(mockData);
      updateMarkedDates(mockData);
    } finally {
      setLoading(false);
    }
  };

  const generateMockReportData = () => {
    const data = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      data.push({
        date: dateStr,
        total: Math.floor(Math.random() * 10000) + 1000,
        count: Math.floor(Math.random() * 100) + 10,
        status:
          i % 3 === 0 ? 'completed' : i % 3 === 1 ? 'pending' : 'in-progress',
      });
    }
    return data;
  };

  const updateMarkedDates = (data) => {
    const marked = {};
    data.forEach((item) => {
      marked[item.date] = {
        marked: true,
        dotColor: getStatusColor(item.status),
        selected: item.date === selectedDate,
        selectedColor: '#E06C0E',
      };
    });
    marked[selectedDate] = {
      ...marked[selectedDate],
      selected: true,
      selectedColor: '#E06C0E',
      marked: true,
    };
    setMarkedDates(marked);
  };

  const getStatusColor = (status) => {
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
  };

  const handleDateSelect = (day) => {
    setSelectedDate(day.dateString);
  };

  const handleFilterChange = (filter) => {
    setSelectedFilter(filter);
    if (filter === 'All') {
      setSelectedDate(new Date().toISOString().split('T')[0]);
    }
  };

  const dateFilteredReports = useMemo(() => {
    if (selectedFilter === 'All') return dailyReports;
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
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        weekStart.setHours(0, 0, 0, 0);
        startDate = weekStart;
        endDate = new Date(weekStart);
        endDate.setDate(weekStart.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'Monthly':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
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
    return dateFilteredReports.filter(
      (item) => item.status?.toLowerCase() === selectedStatus.toLowerCase()
    );
  }, [dateFilteredReports, selectedStatus]);

  const totalAmount = useMemo(
    () => filteredReports.reduce((sum, item) => sum + item.total, 0),
    [filteredReports]
  );
  const totalCount = useMemo(
    () => filteredReports.reduce((sum, item) => sum + item.count, 0),
    [filteredReports]
  );

  const stats = useMemo(() => {
    let approved = 0,
      pending = 0,
      rejected = 0,
      total = 0;
    dateFilteredReports.forEach((group) => {
      if (group.status === 'approved') approved += group.total;
      else if (group.status === 'pending') pending += group.total;
      else if (group.status === 'rejected') rejected += group.total;
      total += group.total;
    });
    return { approved, pending, rejected, total };
  }, [dateFilteredReports]);

  const categoryData = useMemo(() => {
    if (report?.id !== 5) return [];
    const categories = {};
    filteredReports.forEach((group) => {
      group.items?.forEach((item) => {
        const cat = item.category || 'others';
        categories[cat] = (categories[cat] || 0) + parseFloat(item.amount);
      });
    });
    return Object.keys(categories).map((cat, idx) => ({
      name: cat.charAt(0).toUpperCase() + cat.slice(1),
      population: categories[cat],
      color: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'][
        idx % 5
      ],
      legendFontColor: '#666',
      legendFontSize: 12,
    }));
  }, [filteredReports, report]);

  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const chartData = useMemo(() => {
    if (filteredReports.length === 0) {
      return { labels: [], amounts: [], counts: [] };
    }
    const sortedData = [...filteredReports].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
    const labels = sortedData.map((item) => {
      const date = new Date(item.date);
      return `${date.getDate()}/${date.getMonth() + 1}`;
    });
    const amounts = sortedData.map((item) => item.total);
    const counts = sortedData.map((item) => item.count);
    return { labels, amounts, counts };
  }, [filteredReports]);

  const screenWidth = Dimensions.get('window').width - 32;
  const chartWidth = useMemo(
    () => Math.max(screenWidth, chartData.labels.length * 60),
    [chartData, screenWidth]
  );

  const handleDownload = async (type) => {
    try {
      if (filteredReports.length === 0) {
        showAlert('No Data', 'There are no records to download.', 'warning');
        return;
      }

      if (Platform.OS === 'android') {
        // For Android 12 and below (API < 33), we explicitly request storage permissions.
        // For Android 13+ (API >= 33), writing to public Downloads is allowed without permission,
        // so we skip the request to avoid a misleading 'denied' or silent failure.
        if (Platform.Version < 33) {
          try {
            const permissions = [
              PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
              PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
            ];

            const granted = await PermissionsAndroid.requestMultiple(permissions);

            const writeGranted = granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED;
            const readGranted = granted[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED;

            if (!writeGranted || !readGranted) {
              console.log('Storage permissions denied by user.');
              // We flag this but try to proceed as some vendors handle permissions differently.
              // Ideally, you might want to stop here:
              // Alert.alert('Permission Denied', 'Storage permissions are required to save reports.');
              // return; 
            }
          } catch (err) {
            console.warn('Permission request error:', err);
          }
        }
      }

      const timestamp = new Date().getTime();
      const fileName = `${report.title.replace(/\s+/g, '_')}_${selectedFilter}_${timestamp}`;

      let headers = ['Date', 'Status', 'Total Amount', 'Count'];
      let dataForExport = [];

      // Check if it's an Expense Report to show details
      if (report.id === 5) {
        headers = ['Date', 'Category', 'Description', 'Status', 'Amount'];

        filteredReports.forEach(group => {
          if (group.items && group.items.length > 0) {
            group.items.forEach(item => {
              dataForExport.push({
                Date: formatDate(item.expense_date || item.created_at || group.date),
                Category: item.category || 'General',
                Description: item.description || item.remarks || item.note || '-',
                Status: item.status,
                Amount: parseFloat(item.amount || 0)
              });
            });
          } else {
            // Fallback for mock data or missing items
            dataForExport.push({
              Date: formatDate(group.date),
              Category: 'Summary',
              Description: '-',
              Status: group.status,
              Amount: group.total
            });
          }
        });
      } else {
        // Standard Summary Report
        dataForExport = filteredReports.map(item => ({
          Date: formatDate(item.date),
          Status: item.status,
          'Total Amount': item.total,
          Count: item.count
        }));
      }

      const downloadDir = Platform.OS === 'android'
        ? RNFS.DownloadDirectoryPath
        : RNFS.DocumentDirectoryPath;

      let filePath = '';
      let mimeType = '';

      if (type === 'pdf') {
        mimeType = 'application/pdf';

        // Dynamic Table Headers
        const tableHeaders = headers.map(h => `<th>${h}</th>`).join('');

        // Dynamic Table Rows
        const tableRows = dataForExport.map(row => {
          const cells = headers.map(header => {
            const val = row[header];
            if (header.includes('Amount')) {
              return `<td>${formatCurrency(val)}</td>`;
            }
            return `<td>${val}</td>`;
          }).join('');
          return `<tr>${cells}</tr>`;
        }).join('');

        let htmlContent = `
          <html>
            <head>
              <style>
                body { font-family: 'Helvetica'; padding: 20px; }
                h1 { text-align: center; color: #333; }
                h2 { text-align: center; color: #666; font-size: 16px; margin-top: 5px;}
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #E06C0E; color: white; }
                tr:nth-child(even) { background-color: #f2f2f2; }
              </style>
            </head>
            <body>
              <h1>${report.title}</h1>
              <h2>${selectedFilter} Report</h2>
              <p>Generated on: ${new Date().toLocaleDateString()}</p>
              <table>
                <thead>
                  <tr>
                    ${tableHeaders}
                  </tr>
                </thead>
                <tbody>
                  ${tableRows}
                </tbody>
              </table>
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
        XLSX.utils.book_append_sheet(wb, ws, "Report");
        const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

        filePath = `${downloadDir}/${fileName}.xlsx`;
        await RNFS.writeFile(filePath, wbout, 'base64');

      } else if (type === 'csv') {
        mimeType = 'text/csv';
        const csvRows = [];
        csvRows.push(headers.join(','));

        dataForExport.forEach(item => {
          const rowValues = headers.map(header => {
            const val = item[header];
            // Check if modification is needed (e.g. escaping commas)
            if (typeof val === 'string' && val.includes(',')) {
              return `"${val}"`;
            }
            return val;
          });
          csvRows.push(rowValues.join(','));
        });

        const csvString = csvRows.join('\n');
        filePath = `${downloadDir}/${fileName}.csv`;

        await RNFS.writeFile(filePath, csvString, 'utf8');
      }

      if (Platform.OS === 'android') {
        // Trigger media scan to make the file immediately visible in Gallery/File Manager
        try {
          await RNFS.scanFile(filePath);
        } catch (scanErr) {
          console.log('Media scan error:', scanErr);
        }

        showAlert(
          'Download Successful',
          `File saved to Downloads folder.\n\nFile: ${fileName}.${type === 'excel' ? 'xlsx' : type}`,
          'success',
          () => {
            hideAlert();
            shareFile(filePath, mimeType, type);
          },
          'Share',
          'Dismiss'
        );
      } else {
        await shareFile(filePath, mimeType, type);
      }

    } catch (error) {
      console.error('Download error:', error);
      showAlert('Error', `Failed to download ${type.toUpperCase()}: ${error.message}`, 'error');
    }
  };

  const shareFile = async (filePath, mimeType, type) => {
    try {
      await Share.open({
        url: `file://${filePath}`,
        type: mimeType,
        title: `Share ${type.toUpperCase()} Report`
      });
    } catch (error) {
      console.log('Share dismissed');
    }
  };

  return (
    <View style={styles.container}>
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
      <DownloadModal
        visible={showDownloadDropdown}
        onClose={() => setShowDownloadDropdown(false)}
        onDownload={handleDownload}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <ReportFilters
          filters={filters}
          selectedFilter={selectedFilter}
          onFilterChange={handleFilterChange}
          statusFilters={statusFilters}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          getStatusColor={getStatusColor}
        />

        <ReportSummary
          report={report}
          stats={stats}
          totalAmount={totalAmount}
          totalCount={totalCount}
          formatCurrency={formatCurrency}
        />

        <ReportCharts
          report={report}
          filteredReports={filteredReports}
          chartData={chartData}
          chartWidth={chartWidth}
          screenWidth={screenWidth}
          categoryData={categoryData}
        />

        <ReportCalendar
          selectedDate={selectedDate}
          onDateSelect={handleDateSelect}
          markedDates={markedDates}
        />

        <ReportList
          loading={loading}
          filteredReports={filteredReports}
          report={report}
          selectedFilter={selectedFilter}
          formatDate={formatDate}
          formatCurrency={formatCurrency}
          getStatusColor={getStatusColor}
        />
      </ScrollView>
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
});

export default ReportDetailScreen;
