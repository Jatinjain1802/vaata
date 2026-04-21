import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';

const PermissionModal = ({
  permissionBtn = true,
  visible,
  onRequestCamera,
  onRequestGallery,
  onCancel,
  title,
  message,
  wantCameraUpload = true
}) => {
  const { t } = useTranslation();
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onCancel}>
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContainer}>
              {/* Header Icon */}
              <View style={styles.iconContainer}>
                <Ionicons
                  name="receipt-outline"
                  size={38}
                  color="#E06C0E"
                  style={styles.sectionIcon}
                />
              </View>

              <Text style={styles.modalTitle}>
                {title || t('permissionModal.defaultTitle')}
              </Text>
              <Text style={styles.modalMessage}>
                {message || t('permissionModal.defaultMessage')}
              </Text>

              {/* Buttons */}
              {wantCameraUpload && <TouchableOpacity
                style={styles.optionButton}
                onPress={onRequestCamera}>
                <Ionicons name="camera-outline" size={22} color="#fff" />
                <Text style={styles.optionText}>{t('permissionModal.useCamera')}</Text>
              </TouchableOpacity>
              }

              {permissionBtn && <TouchableOpacity
                style={styles.optionButton}
                onPress={onRequestGallery}>
                <Ionicons name="image-outline" size={22} color="#fff" />
                <Text style={styles.optionText}>{t('permissionModal.chooseFromGallery')}</Text>
              </TouchableOpacity>}

              <TouchableOpacity
                style={[styles.optionButton, styles.cancelButton]}
                onPress={onCancel}>
                <Text style={[styles.optionText, { color: '#E06C0E' }]}>{t('permissionModal.cancel')}</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.73)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
  },
  iconContainer: {
    backgroundColor: '#FFF4E8',
    borderRadius: 50,
    padding: 14,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  optionButton: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E06C0E',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  cancelButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: "#E06C0E"
  },
  optionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
    flexWrap: 'wrap',
  },
});

export default PermissionModal;
