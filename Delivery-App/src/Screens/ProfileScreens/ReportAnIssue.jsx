import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import FeatherIcon from 'react-native-vector-icons/Feather';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'react-native-image-picker';
import axios from 'axios';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import PermissionModal from '../../Components/ExpenseClaims/PermissionModal';
import FeedbackModal from '../../Components/Common/FeedbackModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../../Config/api';
import { activityLogger } from '../../utils/activityLogger';

const MAX_IMAGES = 3;

const ReportAnIssue = ({ navigation }) => {
  const { t } = useTranslation();
  const [issueType, setIssueType] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [images, setImages] = useState([]);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState({
    visible: false,
    type: 'info',
    title: '',
    message: '',
    actions: [],
  });

  const okText = t('common.ok', { defaultValue: 'OK' });

  const closeFeedbackModal = () =>
    setFeedbackModal(prev => ({
      ...prev,
      visible: false,
    }));

  const showFeedbackModal = ({
    type = 'info',
    title = '',
    message = '',
    actions = [],
  }) => {
    setFeedbackModal({
      visible: true,
      type,
      title,
      message,
      actions:
        actions.length > 0
          ? actions
          : [
            {
              text: okText,
            },
          ],
    });
  };

  const issueTypes = [
    { id: 'appRelated', label: t('reportAnIssue.issueTypes.appRelated') },
    { id: 'salesAgent', label: t('reportAnIssue.issueTypes.salesAgent') },
    { id: 'customerRelated', label: t('reportAnIssue.issueTypes.customerRelated') },
    { id: 'other', label: t('reportAnIssue.issueTypes.other') },
  ];

  const requestCameraPermission = async () => {
    const permission =
      Platform.OS === 'ios'
        ? PERMISSIONS.IOS.CAMERA
        : PERMISSIONS.ANDROID.CAMERA;

    const result = await check(permission);
    if (result === RESULTS.GRANTED) return true;

    const requestResult = await request(permission);
    return requestResult === RESULTS.GRANTED;
  };

  const appendImages = newUris => {
    if (!newUris?.length) {
      return;
    }

    setImages(prev => {
      const remainingSlots = MAX_IMAGES - prev.length;
      if (remainingSlots <= 0) {
        showFeedbackModal({
          type: 'error',
          title: t('login.error'),
          message: t('reportAnIssue.errors.maxImages', {
            max: MAX_IMAGES,
            defaultValue: `You can upload up to ${MAX_IMAGES} images.`,
          }),
        });
        return prev;
      }

      const allowedUris = newUris.slice(0, remainingSlots);
      if (newUris.length > allowedUris.length) {
        showFeedbackModal({
          type: 'error',
          title: t('login.error'),
          message: t('reportAnIssue.errors.maxImages', {
            max: MAX_IMAGES,
            defaultValue: `You can upload up to ${MAX_IMAGES} images.`,
          }),
        });
      }

      return [...prev, ...allowedUris];
    });
  };

  const handleCameraPress = async () => {
    setPermissionModalVisible(false);
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      showFeedbackModal({
        type: 'error',
        title: t('reportAnIssue.permission.title'),
        message: t('reportAnIssue.permission.message'),
      });
      return;
    }
    ImagePicker.launchCamera({ mediaType: 'photo', saveToPhotos: true }, res => {
      if (!res.didCancel && res.assets) {
        const urls =
          res.assets?.map(img => img.uri).filter(uri => !!uri) ?? [];
        appendImages(urls);
      }
    });
  };

  const handleGalleryPress = async () => {
    setPermissionModalVisible(false);
    ImagePicker.launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 0 },
      res => {
        if (!res.didCancel && res.assets) {
          const urls =
            res.assets?.map(img => img.uri).filter(uri => !!uri) ?? [];
          appendImages(urls);
        }
      },
    );
  };

  const handleImagePick = () => {
    setPermissionModalVisible(true);
  };

  const handleRemoveImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!issueType) {
      showFeedbackModal({
        type: 'error',
        title: t('login.error'),
        message: t('reportAnIssue.errors.selectIssueType'),
      });
      return;
    }
    if (!subject.trim()) {
      showFeedbackModal({
        type: 'error',
        title: t('login.error'),
        message: t('reportAnIssue.errors.enterSubject'),
      });
      return;
    }
    if (!description.trim()) {
      showFeedbackModal({
        type: 'error',
        title: t('login.error'),
        message: t('reportAnIssue.errors.enterDescription'),
      });
      return;
    }

    setSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      const createdBy =
        (await AsyncStorage.getItem('userId')) ||
        (await AsyncStorage.getItem('userEmail')) ||
        null;

      const formData = new FormData();
      formData.append('issue_type', issueType);
      formData.append('subject', subject.trim());
      formData.append('description', description.trim());
      if (createdBy) {
        formData.append('created_by', createdBy);
      }
      images.forEach((uri, idx) => {
        if (!uri) {
          return;
        }
        const filename = uri.split('/').pop() || `issue-image-${idx}.jpg`;
        const match = /\.(\w+)$/.exec(filename ?? '');
        let extension = match ? match[1].toLowerCase() : 'jpg';
        if (extension === 'jpg') {
          extension = 'jpeg';
        }
        const type = `image/${extension}`;
        formData.append('issue_images', {
          uri,
          name: filename,
          type,
        });
      });

      const response = await axios.post(API.REPORT_AN_ISSUE, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      // Log activity after successful issue report
      activityLogger.logIssueReported(subject.trim());

      // Clear form fields immediately upon successful submission
      setIssueType('');
      setSubject('');
      setDescription('');
      setImages([]);

      const successMessage =
        response.data?.message || t('reportAnIssue.success.message');
      showFeedbackModal({
        type: 'success',
        title: t('reportAnIssue.success.title'),
        message: successMessage,
        actions: [
          {
            text: okText,
            onPress: () => {
              navigation.navigate('PreviousReports');
            },
          },
        ],
      });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        t('reportAnIssue.errors.submitFailed');
      showFeedbackModal({
        type: 'error',
        title: t('login.error'),
        message,
      });
      console.error('Error submitting issue:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>{t('reportAnIssue.title')}</Text>
            <TouchableOpacity
              style={styles.viewReportsButton}
              onPress={() => navigation.navigate('PreviousReports')}>
              <Icon name="document-text-outline" size={18} color="#E06C0E" />
              <Text style={styles.viewReportsText}>
                {t('reportAnIssue.viewPreviousReports')}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.headerSubtitle}>
            {t('reportAnIssue.subtitle')}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>
            {t('reportAnIssue.issueType')} <Text style={styles.asterisk}>*</Text>
          </Text>
          <View style={styles.issueTypeContainer}>
            {issueTypes.map(type => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.issueTypeButton,
                  issueType === type.id && styles.issueTypeButtonActive,
                ]}
                onPress={() => setIssueType(type.id)}>
                <Text
                  style={[
                    styles.issueTypeText,
                    issueType === type.id && styles.issueTypeTextActive,
                  ]}>
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>
            {t('reportAnIssue.subject')} <Text style={styles.asterisk}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder={t('reportAnIssue.subjectPlaceholder')}
            placeholderTextColor="#999"
            value={subject}
            onChangeText={setSubject}
            maxLength={100}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>
            {t('reportAnIssue.description')} <Text style={styles.asterisk}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={t('reportAnIssue.descriptionPlaceholder')}
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={8}
            textAlignVertical="top"
            maxLength={1000}
          />
          <Text style={styles.charCount}>
            {description.length}{t('reportAnIssue.charCount')}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('reportAnIssue.attachImages')}</Text>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleImagePick}>
            <Icon name="camera-outline" size={20} color="#E06C0E" />
            <Text style={styles.uploadButtonText}>{t('reportAnIssue.addImages')}</Text>
          </TouchableOpacity>

          {images.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.imageScroll}>
              {images.map((uri, idx) => (
                <View key={idx} style={styles.imageContainer}>
                  <Image source={{ uri }} style={styles.uploadedImage} />
                  <TouchableOpacity
                    onPress={() => handleRemoveImage(idx)}
                    style={styles.removeImageButton}>
                    <Icon name="close-circle" size={24} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <FeatherIcon name="send" size={18} color="#fff" />
              <Text style={styles.submitButtonText}>{t('reportAnIssue.submitReport')}</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Icon name="information-circle-outline" size={22} color="#E06C0E" />
          <Text style={styles.infoText}>
            {t('reportAnIssue.infoText')}
          </Text>
        </View>
      </ScrollView>

      <PermissionModal
        visible={permissionModalVisible}
        wantCameraUpload={false}
        onRequestCamera={handleCameraPress}
        onRequestGallery={handleGalleryPress}
        onCancel={() => setPermissionModalVisible(false)}
        title={t('reportAnIssue.uploadImage')}
        message={t('reportAnIssue.chooseOption')}
      />
      <FeedbackModal
        visible={feedbackModal.visible}
        type={feedbackModal.type}
        title={feedbackModal.title}
        message={feedbackModal.message}
        actions={feedbackModal.actions}
        onClose={closeFeedbackModal}
      />
    </View>
  );
};

export default ReportAnIssue;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 30,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
  },
  viewReportsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FFF9F5',
    borderWidth: 1,
    borderColor: '#E06C0E',
  },
  viewReportsText: {
    fontSize: 14,
    color: '#E06C0E',
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  asterisk: {
    color: '#FF8C00',
  },
  issueTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  issueTypeButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E06C0E',
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  issueTypeButtonActive: {
    backgroundColor: '#E06C0E',
    borderColor: '#E06C0E',
  },
  issueTypeText: {
    fontSize: 14,
    color: '#E06C0E',
    fontWeight: '500',
  },
  issueTypeTextActive: {
    color: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#000',
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    minHeight: 150,
    paddingTop: 16,
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    marginTop: 6,
    textAlign: 'right',
  },
  submitButton: {
    backgroundColor: '#E06C0E',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 20,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#FFF2E8',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#E06C0E',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 16,
    backgroundColor: '#FFF9F5',
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#E06C0E',
    fontWeight: '600',
  },
  imageScroll: {
    marginTop: 12,
  },
  imageContainer: {
    position: 'relative',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
  },
  uploadedImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  removeImageButton: {
    position: 'absolute',
    top: 0,
    right: -10,
    backgroundColor: '#E06C0E',
    borderRadius: 18,
    padding: 0,
  },
});

