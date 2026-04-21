import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Dimensions,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API, BASE_URL } from '../../Config/api';
import DeleteModal from '../../Components/ExpenseClaims/DeleteModal';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const PreviousReports = ({ navigation }) => {
  const { t } = useTranslation();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  }, [loadReports]);

  const buildImageUri = filename => {
    if (!filename) {
      return null;
    }
    if (/^https?:\/\//i.test(filename)) {
      return filename;
    }
    const basePath = API?.REPORT_ISSUES_IMAGES || `${API?.BASE_URL || ''}/uploads/report_issues/`;
    const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
    return `${normalizedBase}${filename}`;
  };

  const parseImages = rawImages => {
    if (!rawImages) {
      return [];
    }
    if (Array.isArray(rawImages)) {
      return rawImages;
    }
    if (typeof rawImages === 'string') {
      try {
        const parsed = JSON.parse(rawImages);
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        console.warn('Failed to parse issue images:', err);
        return [];
      }
    }
    return [];
  };

  const normalizeReports = reportsData =>
    (reportsData ?? []).map(report => {
      const images = parseImages(report?.images).map(buildImageUri).filter(Boolean);
      return {
        id: report?.id ?? report?._id ?? String(Math.random()),
        issueType: report?.issue_type ?? report?.issueType ?? 'other',
        subject: report?.subject ?? '',
        description: report?.description ?? '',
        status: report?.status ?? 'pending',
        createdAt: report?.created_at ?? report?.createdAt ?? null,
        reviewedAt: report?.reviewed_date ?? report?.reviewedAt ?? null,
        reviewed_by: report?.reviewed_by ?? report?.reviewedBy ?? '',
        reviewed_by_role: report?.reviewed_by_role ?? report?.reviewedByRole ?? '',
        images,
      };
    });

  const loadReports = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const employeeId = await AsyncStorage.getItem('userId');
      if (!employeeId) {
        setReports([]);
        setError(
          t('previousReports.errors.noEmployeeId', {
            defaultValue: 'Unable to find your employee ID.',
          }),
        );
        return;
      }

      const response = await axios.get(API.GET_ALL_ISSUES_OF_USER(employeeId));
      const payload = Array.isArray(response?.data?.data)
        ? response.data.data
        : Array.isArray(response?.data)
          ? response.data
          : [];
      const normalized = normalizeReports(payload).sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
      setReports(normalized);
    } catch (err) {
      console.error('Error loading reports:', err);
      setError(
        t('previousReports.errors.loadFailed', {
          defaultValue: 'Could not load reports. Please try again.',
        }),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    React.useCallback(() => {
      loadReports();
    }, [loadReports]),
  );

  React.useEffect(() => {
    let socket;
    const connectSocket = async () => {
      const userId = await AsyncStorage.getItem('userId');
      if (userId) {
        socket = io(BASE_URL);
        socket.on(`device_notification_${userId}`, (data) => {
          if (data?.entity_type === 'issue') {
            loadReports();
          }
        });
      }
    };
    connectSocket();

    return () => {
      if (socket) socket.disconnect();
    };
  }, [loadReports]);

  const formatDate = dateString => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getIssueTypeLabel = type => {
    const issueTypes = {
      appRelated: t('reportAnIssue.issueTypes.appRelated'),
      salesAgent: t('reportAnIssue.issueTypes.salesAgent'),
      customerRelated: t('reportAnIssue.issueTypes.customerRelated'),
      other: t('reportAnIssue.issueTypes.other'),
    };
    return issueTypes[type] || type;
  };

  const getIssueTypeIcon = type => {
    const issueIcons = {
      appRelated: 'apps-outline',
      salesAgent: 'people-outline',
      customerRelated: 'person-circle-outline',
      other: 'ellipsis-horizontal-outline',
    };
    return issueIcons[type] || 'help-circle-outline';
  };

  const getStatusColor = status => {
    return status === 'reviewed' ? '#4CAF50' : '#FF9800';
  };

  const getStatusBgColor = status => {
    return status === 'reviewed' ? '#E8F5E9' : '#FFF3E0';
  };

  const openImagePreview = imageUri => {
    setPreviewImage(imageUri);
    setModalVisible(true);
  };

  const closeImagePreview = () => {
    setModalVisible(false);
    setPreviewImage(null);
  };

  const openDeleteModal = reportId => {
    setSelectedReportId(reportId);
    setDeleteModalVisible(true);
  };

  const closeDeleteModal = () => {
    setDeleteModalVisible(false);
    setSelectedReportId(null);
  };

  const handleIssueDeleteSuccess = deletedId => {
    setReports(prevReports => prevReports.filter(report => report.id !== deletedId));
    loadReports();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E06C0E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E06C0E']} />
        }>
        {error && (
          <View style={styles.errorBox}>
            <Icon name="warning-outline" size={18} color="#B3261E" />
            <Text style={styles.errorText}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={loadReports}>
              <Text style={styles.retryText}>
                {t('previousReports.retry', { defaultValue: 'Retry' })}
              </Text>
            </Pressable>
          </View>
        )}
        {reports.length === 0 && !loading && !error ? (
          <View style={styles.emptyContainer}>
            <Icon name="document-text-outline" size={80} color="#ddd" />
            <Text style={styles.emptyText}>
              {t('previousReports.noReports')}
            </Text>
            <Text style={styles.emptySubtext}>
              {t('previousReports.noReportsSubtext')}
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>
                {t('previousReports.title')}
              </Text>
              <Text style={styles.headerSubtitle}>
                {t('previousReports.subtitle', { count: reports.length })}
              </Text>
            </View>

            {reports.map((report, index) => (
              <View key={index} style={styles.reportCard}>
                <View style={styles.reportHeader}>
                  <View style={styles.reportHeaderLeft}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusBgColor(report.status) },
                      ]}>
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: getStatusColor(report.status) },
                        ]}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(report.status) },
                        ]}>
                        {report.status === 'reviewed'
                          ? t('previousReports.reviewed')
                          : t('previousReports.pending')}
                      </Text>
                    </View>
                    <View style={styles.issueTypeContainer}>
                      <Icon
                        name={getIssueTypeIcon(report.issueType)}
                        size={14}
                        color="#E06C0E"
                      />
                      <Text style={styles.issueType}>
                        {getIssueTypeLabel(report.issueType)}
                      </Text>
                    </View>
                  </View>
                  {report.status === 'pending' && (
                    <Pressable
                      style={styles.deleteAction}
                      onPress={() => openDeleteModal(report.id)}>
                      <Icon name="trash-outline" size={18} color="#F44336" />
                      <Text style={styles.deleteActionText}>
                        {t('previousReports.delete')}
                      </Text>
                    </Pressable>
                  )}
                </View>

                <Text style={styles.subject}>{report.subject}</Text>
                <Text style={styles.description} numberOfLines={5}>
                  {report.description}
                </Text>

                <View style={styles.reportFooter}>
                  <View style={styles.dateContainer}>
                    <Icon name="calendar-outline" size={14} color="#999" />
                    <Text style={styles.dateText}>
                      {t('previousReports.submittedOn')}: {formatDate(report.createdAt)}
                    </Text>
                  </View>
                  {report.status === 'reviewed' && report.reviewedAt && (
                    <View style={styles.dateContainer}>
                      <Icon name="checkmark-circle-outline" size={14} color="#4CAF50" />
                      <Text style={styles.reviewedDateText}>
                        {t('previousReports.reviewedOn')}: {formatDate(report.reviewedAt)}
                      </Text>
                    </View>
                  )}
                  {report.status === 'reviewed' && (report.reviewed_by || report.reviewed_by_role) && (
                    <View style={styles.reviewerContainer}>
                      <Icon name="person-circle-outline" size={14} color="#4CAF50" />
                      <View style={styles.reviewerTextWrapper}>
                        <View style={styles.reviewerRow}>
                          {report.reviewed_by ? (
                            <Text style={styles.reviewerName}>
                              {t('previousReports.reviewedBy', { defaultValue: 'Reviewed by' })}: {report.reviewed_by}
                            </Text>
                          ) : null}
                          {report.reviewed_by_role ? (
                            <View style={styles.reviewerRoleBadge}>
                              <Text style={styles.reviewerRoleBadgeText}>
                                {report.reviewed_by_role}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  )}
                </View>

                {report.images && report.images.length > 0 && (
                  <View style={styles.imagesContainer}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {report.images.map((uri, idx) => (
                        <Pressable
                          key={idx}
                          onPress={() => openImagePreview(uri)}
                          style={styles.imagePressable}>
                          <Image
                            source={{ uri }}
                            style={styles.reportImage}
                            resizeMode="cover"
                          />
                        </Pressable>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeImagePreview}>
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeImagePreview}
          />
          <View style={styles.modalContent}>
            <Pressable
              style={styles.closeButton}
              onPress={closeImagePreview}>
              <Icon name="close" size={28} color="#fff" />
            </Pressable>
            {previewImage && (
              <Image
                source={{ uri: previewImage }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            )}
          </View>
        </View>
      </Modal>

      <DeleteModal
        visible={deleteModalVisible}
        onClose={closeDeleteModal}
        claimId={selectedReportId}
        onDeleteSuccess={handleIssueDeleteSuccess}
        Api={
          selectedReportId ? API.DELETE_ISSUE(selectedReportId) : undefined
        }
      />
    </View>
  );
};

export default PreviousReports;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  header: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginTop: 20,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FDECEA',
    borderWidth: 1,
    borderColor: '#F5C2C0',
    marginBottom: 16,
    gap: 8,
    flexWrap: 'wrap',
  },
  errorText: {
    flex: 1,
    color: '#B3261E',
    fontSize: 13,
  },
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#B3261E',
  },
  retryText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  reportCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  reportHeaderLeft: {
    flex: 1,
  },
  deleteAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(244, 67, 54, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.3)',
  },
  deleteActionText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#F44336',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  issueTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  issueType: {
    fontSize: 12,
    color: '#E06C0E',
    fontWeight: '500',
    marginLeft: 6,
  },
  subject: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  reportFooter: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 6,
  },
  reviewedDateText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 6,
    fontWeight: '500',
  },
  reviewerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  reviewerTextWrapper: {
    marginLeft: 6,
    flex: 1,
  },
  reviewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  reviewerName: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '500',
  },
  reviewerRoleBadge: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  reviewerRoleBadgeText: {
    fontSize: 8,
    color: '#1B5E20',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  imagesContainer: {
    marginTop: 12,
    paddingVertical: 8,
  },
  reportImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#f0f0f0',
  },
  imagePressable: {
    marginRight: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
  previewImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
});

